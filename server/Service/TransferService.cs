using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;

namespace Service;

//Requests to move up to one week of unused weeks 1-5 holiday to the next holiday period
public class TransferService(UserDataBase db, BalanceService balanceService)
{
    public async Task<TransferRequestSummary> CreateAsync(string userId, CreateTransferRequest request)
    {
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

        if (request.Hours > oneWeek)
            throw new ArgumentException($"You can transfer at most one week ({oneWeek:0.00} hours).");
        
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

    private static TransferRequestSummary ToSummary(TransferRequestDB t) =>
        new(t.RequestId, t.Hours, t.Status, t.Submitted, t.DecisionNote);
}