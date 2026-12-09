using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;
using Service.Holiday;

namespace Service;

public class HolidayRequestService(UserDataBase db, BalanceService balanceService, RuleParameterService ruleService)
{
    public async Task<HolidayRequestSummary> CreateAsync(string userId, CreateHolidayRequest request)
    {
        var list = db.GetTable<HolidaysDB>().Where(e => e.HolidayDate.Between(request.StartDate, request.EndDate)).ToList();
        if (request.EndDate < request.StartDate)
            throw new ArgumentException("End date must be on or after start date");

        var rules = await ruleService.LoadAsync();
        var today = DateOnly.FromDateTime(DateTime.Today);

        if (request.StartDate < HolidayNotice.EarliestStart(request.Account, request.StartDate, request.EndDate, today, rules))
            throw new ArgumentException(
                $"Too short notice. Main holiday needs {rules.GetInt(RuleKeys.NoticeMonthsMainHoliday, today)} months notice, " +
                $"other holiday {rules.GetInt(RuleKeys.NoticeMonthsOtherHoliday, today)} month(s).");

        var schedules = await db.GetTable<DatesDB>()
            .Where(x => x.UserId == userId)
            .ToListAsync();

        if (schedules.Count == 0)
            throw new InvalidOperationException("You don't have a work schedule yet");

        var daysOff = new List<DateOnly>();

        var hours = HolidayCalculator.HoursFor(request.StartDate, request.EndDate, schedules, daysOff, list);

        if (hours == 0)
            throw new ArgumentException("The chosen days are not working days");

        var requests = await db.GetTable<HolidayRequestDB>()
            .Where(x => x.UserId == userId)
            .ToListAsync();

        if (requests.Any(r => (r.Status == RequestStatus.Pending || r.Status == RequestStatus.Approved)
                              && r.StartDate <= request.EndDate && request.StartDate <= r.EndDate))
            throw new ArgumentException("You have already applied for some of these days");

        async Task<decimal> BalanceOn(DateOnly date) =>
            (await balanceService.GetAsync(userId, date)).Single(b => b.Account == request.Account).Hours;

        var afterAtStart = await BalanceOn(request.StartDate) - hours;

        if (request.Account == HolidayAccount.Week1To5)
        {
            // 1 week = this employee's own week
            var weeklyHours = HolidayCalculator.HoursFor(
                request.StartDate, request.StartDate.AddDays(6), schedules, daysOff,list);

            // Holiday debt is allowed
            if (afterAtStart < -weeklyHours)
                throw new ArgumentException(
                    $"Holiday debt cannot exceed 1 week ({weeklyHours:0.##} hours). " +
                    $"This request would leave you at {afterAtStart:0.##} hours.");


            var yearEnd = HolidayYear.EndOf(request.StartDate);
            var afterAtYearEnd = await BalanceOn(yearEnd) - hours;

            if (afterAtYearEnd < 0)
                throw new ArgumentException(
                    $"Holiday balance must be 0 or higher on {yearEnd:d MMM yyyy}. " +
                    $"After this request you would have {afterAtYearEnd:0.##} hours.");
        }
        else if (afterAtStart < 0)
        {

            throw new ArgumentException(
                $"Not enough holiday on this account. You have {afterAtStart + hours:0.##} hours, this costs {hours:0.##}.");
        }

        var row = new HolidayRequestDB
        {
            RequestId = Guid.NewGuid().ToString(),
            UserId = userId,
            Account = request.Account,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            Hours = hours,
            Status = RequestStatus.Pending,
            Submitted = DateTime.UtcNow
        };

        await db.InsertAsync(row);

        return new HolidayRequestSummary(
            row.RequestId, row.StartDate, row.EndDate, row.Account, row.Hours, row.Status);
    }

    public async Task<List<PendingRequest>> GetPendingAsync()
    {
        return await (
                from r in db.GetTable<HolidayRequestDB>()
                join u in db.GetTable<UserDB>() on r.UserId equals u.UserId
                where r.Status == RequestStatus.Pending
                orderby r.StartDate
                select new PendingRequest(r.RequestId, u.UserName, r.StartDate, r.EndDate, r.Account, r.Hours, r.CancelRequested))
            .ToListAsync();
    }

    public async Task ApproveAsync(string requestId, string accountantId)
    {
        var request = await GetPendingRequest(requestId);

        await using var transaction = await db.BeginTransactionAsync();

        var updated = await db.GetTable<HolidayRequestDB>()
            .Where(x => x.RequestId == requestId && x.Status == RequestStatus.Pending)
            .Set(x => x.Status, RequestStatus.Approved)
            .Set(x => x.DecidedBy, accountantId)
            .Set(x => x.Decided, DateTime.UtcNow)
            .UpdateAsync();

        if (updated == 0)
            throw new ArgumentException("Request not found or already decided");

        await db.InsertAsync(new LedgerEntriesDB
        {
            EntryId = Guid.NewGuid().ToString(),
            UserId = request.UserId,
            Account = request.Account,
            EntryType = LedgerEntryType.Taken,
            Hours = -request.Hours,
            EntryDate = DateOnly.FromDateTime(DateTime.Today),
            RequestId = request.RequestId
        });

        await transaction.CommitAsync();
    }

    public async Task RejectAsync(string requestId, string accountantId, string reason)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(reason);

        if (reason.Trim().Length > 500)
            throw new ArgumentException("The reason can be at most 500 characters.");

        var updated = await db.GetTable<HolidayRequestDB>()
            .Where(x => x.RequestId == requestId && x.Status == RequestStatus.Pending)
            .Set(x => x.Status, RequestStatus.Rejected)
            .Set(x => x.DecidedBy, accountantId)
            .Set(x => x.Decided, DateTime.UtcNow)
            .Set(x => x.DecisionNote, reason.Trim())
            .UpdateAsync();

        if (updated == 0)
            throw new ArgumentException("Request not found or already decided");
    }

    private async Task<HolidayRequestDB> GetPendingRequest(string requestId)
    {
        var request = await db.GetTable<HolidayRequestDB>()
            .FirstOrDefaultAsync(x => x.RequestId == requestId);

        if (request == null || request.Status != RequestStatus.Pending)
            throw new ArgumentException("Request not found or already decided");

        return request;
    }

    public async Task<List<HolidayRequestSummary>> GetOwnAsync(string userId)
    {
        var rows = await db.GetTable<HolidayRequestDB>()
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.StartDate)
            .ToListAsync();

        return rows
            .Select(x => new HolidayRequestSummary(
                x.RequestId,
                x.StartDate,
                x.EndDate,
                x.Account,
                x.Hours,
                x.Status,
                x.Status == RequestStatus.Rejected ? x.DecisionNote : null, x.CancelRequested))
            .ToList();
    }

    public async Task CancelAsync(string requestId, string userId)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        var updated = await db.GetTable<HolidayRequestDB>()
            .Where(x => x.RequestId == requestId
                        && x.UserId == userId
                        && x.Status == RequestStatus.Pending
                        && x.StartDate > today)
            .Set(x => x.Status, RequestStatus.Cancelled)
            .UpdateAsync();

        if (updated > 0)
            return;

        var request = await db.GetTable<HolidayRequestDB>()
            .FirstOrDefaultAsync(x => x.RequestId == requestId && x.UserId == userId);

        if (request == null)
            throw new ArgumentException("Request not found");

        if (request.Status == RequestStatus.Pending && request.StartDate <= today)
            throw new InvalidOperationException("This holiday has already started and can't be cancelled.");

        throw new InvalidOperationException(request.Status switch
        {
            RequestStatus.Approved => "Approved holiday can't be cancelled here. Ask the accountant to cancel it.",
            RequestStatus.Cancelled => "This request is already cancelled.",
            _ => "This request has already been decided."
        });
    }

    public async Task CancelApprovedAsync(string requestId)
    {
        var request = await db.GetTable<HolidayRequestDB>()
            .FirstOrDefaultAsync(x => x.RequestId == requestId);

        if (request == null)
            throw new ArgumentException("Request not found");

        if (request.Status != RequestStatus.Approved)
            throw new ArgumentException(
                "Only approved requests can be cancelled.");
        
        if (await db.GetTable<HolidayObstacleDB>().AnyAsync(x => x.HolidayRequestId == requestId
                                                                 && (x.Status == RequestStatus.Pending || x.Status == RequestStatus.Approved)))
            throw new ArgumentException("This holiday has a holiday obstacle and can't be cancelled.");

        var today = DateOnly.FromDateTime(DateTime.Today);


        if (request.StartDate <= today)
            throw new ArgumentException(
                "This holiday has already started and can't be cancelled.");

        await using var transaction = await db.BeginTransactionAsync();


        var updated = await db.GetTable<HolidayRequestDB>()
            .Where(x => x.RequestId == requestId
                        && x.Status == RequestStatus.Approved
                        && x.StartDate > today)
            .Set(x => x.Status, RequestStatus.Cancelled)
            .UpdateAsync();

        if (updated == 0)
            throw new ArgumentException("Request not found or already cancelled");

        await db.InsertAsync(new LedgerEntriesDB
        {
            EntryId = Guid.NewGuid().ToString(),
            UserId = request.UserId,
            Account = request.Account,
            EntryType = LedgerEntryType.Adjustment,
            Hours = request.Hours,
            EntryDate = DateOnly.FromDateTime(DateTime.Today),
            RequestId = request.RequestId
        });

        await transaction.CommitAsync();
    }
    
    public async Task RequestCancelAsync(string requestId, string userId)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        var request = await db.GetTable<HolidayRequestDB>()
                          .FirstOrDefaultAsync(x => x.RequestId == requestId && x.UserId == userId)
                      ?? throw new ArgumentException("Request not found");

        if (request.Status != RequestStatus.Approved)
            throw new InvalidOperationException("You can only ask to cancel approved holiday.");

        if (request.StartDate <= today)
            throw new InvalidOperationException("This holiday has already started and can't be cancelled.");

        if (request.CancelRequested)
            throw new InvalidOperationException("You have already asked to cancel this holiday.");

        if (await db.GetTable<HolidayObstacleDB>().AnyAsync(x => x.HolidayRequestId == requestId
                                                                 && (x.Status == RequestStatus.Pending || x.Status == RequestStatus.Approved)))
            throw new InvalidOperationException("This holiday has a holiday obstacle and can't be cancelled.");

        await db.GetTable<HolidayRequestDB>()
            .Where(x => x.RequestId == requestId)
            .Set(x => x.CancelRequested, true)
            .UpdateAsync();
    }
    
    public async Task RejectCancelAsync(string requestId)
    {
        var updated = await db.GetTable<HolidayRequestDB>()
            .Where(x => x.RequestId == requestId && x.Status == RequestStatus.Approved && x.CancelRequested)
            .Set(x => x.CancelRequested, false)
            .UpdateAsync();

        if (updated == 0)
            throw new ArgumentException("No cancel request found for this holiday.");
    }

    public async Task<List<PendingRequest>> GetApprovedAsync()
    {
        return await (
                from r in db.GetTable<HolidayRequestDB>()
                join u in db.GetTable<UserDB>()
                    on r.UserId equals u.UserId
                where r.Status == RequestStatus.Approved
                orderby r.StartDate
                select new PendingRequest(
                    r.RequestId,
                    u.UserName,
                    r.StartDate,
                    r.EndDate,
                    r.Account,
                    r.Hours,
                    r.CancelRequested))
            .ToListAsync();
    }

    public async Task<List<TeamHolidayCalendarItem>> GetCalendarAsync()
    {
        return await (
                from r in db.GetTable<HolidayRequestDB>()
                join u in db.GetTable<UserDB>()
                    on r.UserId equals u.UserId
                where r.Status == RequestStatus.Approved
                orderby r.StartDate
                select new TeamHolidayCalendarItem(
                    u.UserName,
                    r.StartDate,
                    r.EndDate
                ))
            .ToListAsync();
    }

    public async Task<MainHolidayStatus> GetMainHolidayAsync(string userId)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);
        var year = today.Month > 9 ? today.Year + 1 : today.Year;

        var requests = await db.GetTable<HolidayRequestDB>()
            .Where(x => x.UserId == userId)
            .ToListAsync();

        return new MainHolidayStatus(year, HolidayNotice.MainHolidayPlanned(requests, year));
    }
}