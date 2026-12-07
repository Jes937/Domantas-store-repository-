using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;
using Service.Holiday;

namespace Service;

public class AccrualService(UserDataBase db, RuleParameterService ruleService)
{
    public async Task EarnForMonthAsync(DateOnly month)
    {
        var lastDay = new DateOnly(month.Year, month.Month, 1).AddMonths(1).AddDays(-1);
        var firstDay = new DateOnly(month.Year, month.Month, 1);
        var rules = await ruleService.LoadAsync();

        var users = await db.GetTable<UserDB>()
            .Where(u => u.StartDate <= lastDay && (u.EndDate == null || u.EndDate >= firstDay))
            .ToListAsync();

        foreach (var user in users)
        {
            var alreadyEarned = await db.GetTable<LedgerEntriesDB>().AnyAsync(e =>
                e.UserId == user.UserId && e.EntryType == LedgerEntryType.Accrual && e.EntryDate == lastDay);

            var schedules = await db.GetTable<DatesDB>()
                .Where(s => s.UserId == user.UserId && s.EffectiveFrom <= lastDay)
                .ToListAsync();

            if (alreadyEarned || schedules.Count == 0)
                continue;

            await using var transaction = await db.BeginTransactionAsync();
            await Earn(user, schedules, HolidayAccount.Week1To5, lastDay, rules);
            await Earn(user, schedules, HolidayAccount.Week6, lastDay, rules);
            await transaction.CommitAsync();
        }
    }

    private Task Earn(UserDB user, List<DatesDB> schedules, HolidayAccount account, DateOnly lastDay, RuleSet rules) =>
        db.InsertAsync(new LedgerEntriesDB
        {
            EntryId = Guid.NewGuid().ToString(),
            UserId = user.UserId,
            Account = account,
            EntryType = LedgerEntryType.Accrual,
            Hours = HolidayAccrual.EarnedInMonth(schedules, account, rules, lastDay, user.StartDate, user.EndDate),
            EntryDate = lastDay,
            ExpiresOn = HolidayExpiry.ExpiresOn(account, lastDay, rules)
        });
}