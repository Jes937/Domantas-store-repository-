using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;
using Service.Holiday;

namespace Service;

//Requests to move up to one week of unused weeks 1-5 holiday to the next holiday period
public class TransferService(UserDataBase db, BalanceService balanceService)
{
    public async Task<TransferRequestSummary> CreateAsync(string userId, CreateTransferRequest request)
    {
        // Rule 0: the number of hours must make sense
        if (request.Hours <= 0)
            throw new ArgumentException("Enter a number of hours above 0.");
        
        //Rule 1: only ONE transfer request waiting at a time
        var alreadyPending = await db.GetTable<TransferRequestDB>()
            .AnyAsync(x => x.UserId == userId && x.Status == RequestStatus.Pending);

        if (alreadyPending)
            throw new ArgumentException("You already have a transfer request waiting for a decision.");
        
        //Rule 2: at most one week, measured with your own work schedule
        var today = DateOnly.FromDateTime(DateTime.Today);
        
        var schedule = await db.GetTable<DatesDB>()
            .Where(s=> s.UserId == userId && s.EffectiveFrom <= today)
            .OrderByDescending(s => s.EffectiveFrom)
            .FirstOrDefaultAsync()
            ?? throw new InvalidOperationException("You don't have a work schedule yet");

        var oneWeek = schedule.Monday + schedule.Tuesday + schedule.Wednesday + schedule.Thursday + schedule.Friday;

        // Already approved transfers this holiday year (1 Sep - 31 Aug) count towards the one week
        var yearStart = new DateTime(today.Month >= 9 ? today.Year : today.Year - 1, 9, 1);

        var alreadyTransferred = await db.GetTable<TransferRequestDB>()
            .Where(x => x.UserId == userId
                        && x.Status == RequestStatus.Approved
                        && x.Submitted >= yearStart)
            .SumAsync(x => x.Hours);

        var left = oneWeek - alreadyTransferred;

        if (request.Hours > left)
            throw new ArgumentException(
                $"You can transfer at most one week ({oneWeek:0.00} hours) per year. You have {left:0.00} hours left to transfer.");
        
        //Rule 3: Never more than you have free in weeks 1-5
        var balance = await balanceService.GetAsync(userId);
        var free = balance.First(b => b.Account == HolidayAccount.Week1To5).Hours;

        if (request.Hours > free)
            throw new ArgumentException($"You only have {free:0.00} hours free in weeks 1-5.");

        var transfer = new TransferRequestDB
        {
            RequestId = Guid.NewGuid().ToString(),
            UserId = userId,
            Hours = Math.Round(request.Hours, 2),
            Status = RequestStatus.Pending,
            Submitted = DateTime.UtcNow
        };

        await db.InsertAsync(transfer);
        
        return ToSummary(transfer);
    }
    
    //The employee's own transfer requests (newest first)
    public async Task<List<TransferRequestSummary>> GetMineAsync(string userId)
    {
        var mine = await db.GetTable<TransferRequestDB>()
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.Submitted)
            .ToListAsync();

        return mine.Select(ToSummary).ToList();
    }
    
    //Transfers waiting for the accountant, with the employee's name
    public async Task<List<PendingTransfer>> GetPendingAsync()
    {
        return await (
                from t in  db.GetTable<TransferRequestDB>()
                join u in db.GetTable<UserDB>() on t.UserId equals u.UserId
                where t.Status == RequestStatus.Pending
                orderby t.Submitted
                select new PendingTransfer(t.RequestId, u.UserName, t.Hours, t.Submitted))
            .ToListAsync();
    }
    
    //Accountant approves: the hours move to the next holiday period
    public async Task ApproveAsync(string requestId, string accountantId)
    {
        //1. Find the request, it must still be waiting
        var transfer = await db.GetTable<TransferRequestDB>()
            .FirstOrDefaultAsync(x => x.RequestId == requestId && x.Status == RequestStatus.Pending)
            ?? throw new ArgumentException("Request not found or already decided.");
        
        var today = DateOnly.FromDateTime(DateTime.Today);
        
        //2. Find the oldest hours that are NOT used yet (the ones we save).
        //   Same "oldest first" as the balance, so used-up hours are skipped
        var entries = await db.GetTable<LedgerEntriesDB>()
            .Where(e => e.UserId == transfer.UserId && e.Account == HolidayAccount.Week1To5)
            .ToListAsync();
        var pending = await db.GetTable<HolidayRequestDB>()
            .Where(r => r.UserId == transfer.UserId && r.Account == HolidayAccount.Week1To5 && r.Status == RequestStatus.Pending)
            .SumAsync(r => r.Hours);
        var used = -entries.Where(e => !HolidayBalance.IsEarned(e)).Sum(e => e.Hours) + pending;

        var oldest = HolidayConversion.Remaining(entries.Where(HolidayBalance.IsEarned), used)
            .FirstOrDefault(p => p.Entry.ExpiresOn >= today);

        if (oldest.Entry?.ExpiresOn is not DateOnly oldExpiry)
            throw new InvalidOperationException("There is no holiday left to transfer");

        if (transfer.Hours > oldest.Left)
            throw new ArgumentException($"Only {oldest.Left:0.00} hours are left in the period that expires {oldExpiry:dd-MM-yyyy}.");
        
        var newExpiry = oldExpiry.AddYears(1);
        
        //3. Everything below happens together, or not at all
        await using var transaction = await db.BeginTransactionAsync();
        
        //4. Mark it approved - only if it is still pending
        var updated = await db.GetTable<TransferRequestDB>()
            .Where(x => x.RequestId == requestId && x.Status == RequestStatus.Pending)
            .Set(x => x.Status, RequestStatus.Approved)
            .Set(x => x.DecidedBy, accountantId)
            .Set(x => x.Decided, DateTime.UtcNow)
            .UpdateAsync();
        
        if (updated == 0)
            throw new ArgumentException("Request not found or already decided.");
        
        //5. Take the hours out of the period that is about to expire
        await db.InsertAsync(new LedgerEntriesDB
        {
            EntryId = Guid.NewGuid().ToString(),
            UserId = transfer.UserId,
            Account = HolidayAccount.Week1To5,
            EntryType = LedgerEntryType.Transfer,
            Hours = -transfer.Hours,
            EntryDate = today,
            ExpiresOn = oldExpiry,
            RequestId = transfer.RequestId,
            Note = $"Transferred to the period ending {newExpiry:dd-MM-yyyy}"
        });
        
        //6. Put the same hours back with one more year to use them
        await db.InsertAsync(new LedgerEntriesDB
        {
            EntryId = Guid.NewGuid().ToString(),
            UserId = transfer.UserId,
            Account = HolidayAccount.Week1To5,
            EntryType = LedgerEntryType.Transfer,
            Hours = transfer.Hours,
            EntryDate = today,
            ExpiresOn = newExpiry,
            RequestId = transfer.RequestId,
            Note = $"Transferred from the period ending {oldExpiry:dd-MM-yyyy}"
        });
        
        //7. Save it all
        await transaction.CommitAsync();
    }
    
    //Accountant rejects: nothing moves, the reason is saved
    public async Task RejectAsync(string requestId, string accountantId, string reason)
    {
        //1. A reason is required
        ArgumentException.ThrowIfNullOrWhiteSpace(reason);
        
        //2. Mark it rejected - only if it is still pending
        var updated = await db.GetTable<TransferRequestDB>()
            .Where(x => x.RequestId == requestId && x.Status == RequestStatus.Pending)
            .Set(x => x.Status, RequestStatus.Rejected)
            .Set(x => x.DecidedBy, accountantId)
            .Set(x => x.Decided, DateTime.UtcNow)
            .Set(x => x.DecisionNote, reason.Trim())
            .UpdateAsync();
        if (updated == 0)
                    throw new ArgumentException("Request not found or already decided.");
    }
    
    private static TransferRequestSummary ToSummary(TransferRequestDB t) =>
             new(t.RequestId, t.Hours, t.Status, t.Submitted, t.DecisionNote);
}