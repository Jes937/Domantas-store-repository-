using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;
using Service.Holiday;

namespace Service;

public class HolidayObstacleService(UserDataBase db)
{
    public async Task<HolidayObstacleSummary> CreateAsync(string userId, CreateHolidayObstacleRequest request)
    {
        if (request.EndDate < request.StartDate)
            throw new ArgumentException("End date must be on or after start date.");

        if (!Enum.IsDefined(request.Type))
            throw new ArgumentException("Invalid holiday obstacle type.");

        var holiday = await db.GetTable<HolidayRequestDB>()
            .FirstOrDefaultAsync(x => x.RequestId == request.HolidayRequestId && x.UserId == userId);

        if (holiday == null)
            throw new ArgumentException("Approved holiday request not found.");

        if (holiday.Status != RequestStatus.Approved)
            throw new InvalidOperationException("An obstacle can only be reported for an approved holiday.");

        if (request.StartDate > holiday.EndDate || request.EndDate < holiday.StartDate)
            throw new ArgumentException("Obstacle dates must overlap the approved holiday.");

        var existing = await db.GetTable<HolidayObstacleDB>()
            .Where(x => x.HolidayRequestId == request.HolidayRequestId
                        && (x.Status == RequestStatus.Pending || x.Status == RequestStatus.Approved))
            .ToListAsync();

        if (existing.Any(x => x.StartDate <= request.EndDate && request.StartDate <= x.EndDate))
            throw new ArgumentException("An active obstacle claim already covers some of these dates.");

        var row = new HolidayObstacleDB
        {
            HolidayObstacleId = Guid.NewGuid().ToString(),
            UserId = userId,
            HolidayRequestId = request.HolidayRequestId,
            Type = request.Type,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            Status = RequestStatus.Pending,
            Submitted = DateTime.UtcNow
        };

        await db.InsertAsync(row);
        return ToSummary(row);
    }

    public async Task<List<HolidayObstacleSummary>> GetMineAsync(string userId)
    {
        var rows = await db.GetTable<HolidayObstacleDB>()
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.Submitted)
            .ToListAsync();

        return rows.Select(ToSummary).ToList();
    }

    public async Task<List<HolidayObstacleSummary>> GetAllAsync()
    {
        var rows = await db.GetTable<HolidayObstacleDB>()
            .OrderByDescending(x => x.Submitted)
            .ToListAsync();

        return rows.Select(ToSummary).ToList();
    }

    public async Task<List<PendingHolidayObstacle>> GetPendingAsync()
    {
        return await (
                from obstacle in db.GetTable<HolidayObstacleDB>()
                join user in db.GetTable<UserDB>() on obstacle.UserId equals user.UserId
                join holiday in db.GetTable<HolidayRequestDB>() on obstacle.HolidayRequestId equals holiday.RequestId
                where obstacle.Status == RequestStatus.Pending
                orderby obstacle.Submitted
                select new PendingHolidayObstacle(
                    obstacle.HolidayObstacleId,
                    user.UserName,
                    obstacle.HolidayRequestId,
                    holiday.StartDate,
                    holiday.EndDate,
                    obstacle.Type,
                    obstacle.StartDate,
                    obstacle.EndDate,
                    obstacle.Submitted))
            .ToListAsync();
    }

    public async Task<decimal> ApproveAsync(string obstacleId, string accountantId)
    {
        var obstacle = await db.GetTable<HolidayObstacleDB>()
            .FirstOrDefaultAsync(x => x.HolidayObstacleId == obstacleId && x.Status == RequestStatus.Pending)
            ?? throw new ArgumentException("Obstacle claim not found or already decided.");

        var holiday = await db.GetTable<HolidayRequestDB>()
            .FirstOrDefaultAsync(x => x.RequestId == obstacle.HolidayRequestId && x.Status == RequestStatus.Approved);

        if (holiday == null)
            throw new InvalidOperationException("The linked holiday is no longer approved.");

        var schedules = await db.GetTable<DatesDB>()
            .Where(x => x.UserId == obstacle.UserId)
            .ToListAsync();
        var holidays = await db.GetTable<HolidaysDB>()
            .Where(x => x.HolidayDate.Between(obstacle.StartDate, obstacle.EndDate))
            .ToListAsync();
        
        var yearEnd = HolidayYear.EndOf(obstacle.StartDate);
        var earlier = await (from o in db.GetTable<HolidayObstacleDB>()
                join h in db.GetTable<HolidayRequestDB>() on o.HolidayRequestId equals h.RequestId
                where o.UserId == obstacle.UserId && o.Status == RequestStatus.Approved
                select new { Obstacle = o, Holiday = h })
            .ToListAsync();
        var allHolidays = await db.GetTable<HolidaysDB>().ToListAsync();

        var sickDaysUsed = earlier
            .Where(x => HolidayYear.EndOf(x.Obstacle.StartDate) == yearEnd)
            .Sum(x => HolidayObstacleHours.SickDays(x.Obstacle, x.Holiday, schedules, allHolidays));

        var replacementHours = HolidayObstacleHours.ReplacementHours(obstacle, holiday, schedules, holidays, sickDaysUsed);

        await using var transaction = await db.BeginTransactionAsync();

        var updated = await db.GetTable<HolidayObstacleDB>()
            .Where(x => x.HolidayObstacleId == obstacleId && x.Status == RequestStatus.Pending)
            .Set(x => x.Status, RequestStatus.Approved)
            .Set(x => x.DecidedBy, accountantId)
            .Set(x => x.Decided, DateTime.UtcNow)
            .UpdateAsync();

        if (updated == 0)
            throw new ArgumentException("Obstacle claim not found or already decided.");

        if (replacementHours > 0)
        {
            await db.InsertAsync(new LedgerEntriesDB
            {
                EntryId = Guid.NewGuid().ToString(),
                UserId = obstacle.UserId,
                Account = holiday.Account,
                EntryType = LedgerEntryType.Adjustment,
                Hours = replacementHours,
                EntryDate = DateOnly.FromDateTime(DateTime.Today),
                RequestId = obstacle.HolidayObstacleId,
                Note = $"Holiday obstacle replacement for holiday request {holiday.RequestId}"
            });
        }

        await transaction.CommitAsync();
        return replacementHours;
    }

    public async Task RejectAsync(string obstacleId, string accountantId, string reason)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(reason);

        if (reason.Trim().Length > 500)
            throw new ArgumentException("The reason can be at most 500 characters.");

        var updated = await db.GetTable<HolidayObstacleDB>()
            .Where(x => x.HolidayObstacleId == obstacleId && x.Status == RequestStatus.Pending)
            .Set(x => x.Status, RequestStatus.Rejected)
            .Set(x => x.DecidedBy, accountantId)
            .Set(x => x.Decided, DateTime.UtcNow)
            .Set(x => x.DecisionNote, reason.Trim())
            .UpdateAsync();

        if (updated == 0)
            throw new ArgumentException("Obstacle claim not found or already decided.");
    }

    private static HolidayObstacleSummary ToSummary(HolidayObstacleDB obstacle) =>
        new(obstacle.HolidayObstacleId, obstacle.HolidayRequestId, obstacle.Type, obstacle.StartDate,
            obstacle.EndDate, obstacle.Status, obstacle.Submitted,
            obstacle.Status == RequestStatus.Rejected ? obstacle.DecisionNote : null);
}