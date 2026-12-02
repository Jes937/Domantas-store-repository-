using Infrastructure;
using Infrastructure.DTOS;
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
    
    public async Task<List<AuditEntry>> GetLatestAsync() =>
        await (from a in db.GetTable<AuditLogDB>()
                join u in db.GetTable<UserDB>() on a.UserId equals u.UserId
                orderby a.Time descending
                select new AuditEntry(a.Time, u.UserName, a.Action, a.Details))
            .Take(200)
            .ToListAsync();
}