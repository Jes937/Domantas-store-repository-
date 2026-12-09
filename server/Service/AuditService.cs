using Infrastructure;
using Infrastructure.DTOS;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;

namespace Service;

public class AuditService(UserDataBase db)
{
    public Task LogAsync(string userId, string action, string details) =>
        db.InsertAsync(new AuditLogDB
        {
            AuditId = Guid.NewGuid().ToString(),
            Time = DateTime.UtcNow,
            UserId = userId,
            Action = action,
            Details = details
        });

    public async Task<List<AuditEntry>> GetLatestAsync()
    {
        var rows = await (from a in db.GetTable<AuditLogDB>()
                join u in db.GetTable<UserDB>() on a.UserId equals u.UserId
                orderby a.Time descending
                select new { a.Time, u.UserName, a.Action, a.Details })
            .Take(200)
            .ToListAsync();
        
        return rows
            .Select(r => new AuditEntry(DateTime.SpecifyKind(r.Time, DateTimeKind.Utc), r.UserName, r.Action, r.Details))
            .ToList();
    }

    public async Task<string> DescribeRequestAsync(string requestId)
    {
        var r = await (from h in db.GetTable<HolidayRequestDB>()
                join u in db.GetTable<UserDB>() on h.UserId equals u.UserId
                where h.RequestId == requestId
                select new { u.UserName, h.StartDate, h.EndDate, h.Account, h.Hours })
            .FirstOrDefaultAsync();

        return r == null
            ? requestId
            : $"{r.UserName}: {r.StartDate:yyyy-MM-dd} - {r.EndDate:yyyy-MM-dd}, " +
            $"{(r.Account == HolidayAccount.Week6 ? "Week 6" : "Weeks 1-5")}, {r.Hours:0.##} h";
    }
    
    public async Task<string> DescribeTransferAsync(string requestId)
    {
        var t = await (from x in db.GetTable<TransferRequestDB>()
                join u in db.GetTable<UserDB>() on x.UserId equals u.UserId
                where x.RequestId == requestId
                select new { u.UserName, x.Hours })
            .FirstOrDefaultAsync();

        return t == null ? requestId : $"{t.UserName}: {t.Hours:0.##} h to the next period";
    }
    
    public async Task<string> DescribeObstacleAsync(string obstacleId)
    {
        var o = await (from x in db.GetTable<HolidayObstacleDB>()
                join u in db.GetTable<UserDB>() on x.UserId equals u.UserId
                where x.HolidayObstacleId == obstacleId
                select new { u.UserName, x.Type, x.StartDate, x.EndDate })
            .FirstOrDefaultAsync();

        return o == null ? obstacleId : $"{o.UserName}: {o.Type} {o.StartDate:yyyy-MM-dd} - {o.EndDate:yyyy-MM-dd}";
    }
}