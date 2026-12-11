using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;
using Service.Holiday;

namespace Service;

public record AccountBalance(HolidayAccount Account, decimal Hours, DateOnly? ExpiresOn, decimal ExpiringHours);

public record EmployeeBalance(
    string UserId,
    string UserName,
    bool IsActive,
    DateOnly? EndDate,
    AccountBalance Week1To5,
    AccountBalance Week6);

public class BalanceService(UserDataBase db, RuleParameterService ruleService)
{
    public async Task<List<AccountBalance>> GetAsync(string userId, DateOnly? date = null)
    {
        var entries = await db.GetTable<LedgerEntriesDB>().Where(x => x.UserId == userId).ToListAsync();
        var request = await db.GetTable<HolidayRequestDB>().Where(x => x.UserId == userId).ToListAsync();
        var schedules = await db.GetTable<DatesDB>().Where(x => x.UserId == userId).ToListAsync();
        var rules = await ruleService.LoadAsync();
        var today = DateOnly.FromDateTime(DateTime.Today);
        var onDate = date ?? today;

        return [ForAccount(HolidayAccount.Week1To5), ForAccount(HolidayAccount.Week6)];

        AccountBalance ForAccount(HolidayAccount account)
        {
            var hours = HolidayBalance.Available(account, entries, request, rules, onDate);

            if (onDate > today)
                hours += HolidayAccrual.EarnedBetween(schedules, account, today, onDate, rules);

            var mine = entries.Where(e => e.Account == account).ToList();
            var used = -mine.Where(e => !HolidayBalance.IsEarned(e)).Sum(e => e.Hours)
                       + request.Where(r => r.Account == account && r.Status == RequestStatus.Pending).Sum(r => r.Hours);

            var next = HolidayConversion.Remaining(mine.Where(HolidayBalance.IsEarned), used)
                .FirstOrDefault(p => p.Entry.ExpiresOn >= onDate);

            return hours > 0
                ? new AccountBalance(account, hours, next.Entry?.ExpiresOn, next.Left)
                : new AccountBalance(account, hours, null, 0);
        }
    }

    public async Task<List<EmployeeBalance>> GetAllAsync()
    {
        var users = await db.GetTable<UserDB>().OrderBy(u => u.UserName).ToListAsync();
        var result = new List<EmployeeBalance>();

        foreach (var user in users)
        {
            var balance = await GetAsync(user.UserId);
            
            result.Add(new EmployeeBalance(
                user.UserId,
                user.UserName,
                user.IsActive,
                user.EndDate,
                balance.Single(b => b.Account == HolidayAccount.Week1To5),
                balance.Single(b => b.Account == HolidayAccount.Week6)));
        }

        return result;
    }
}