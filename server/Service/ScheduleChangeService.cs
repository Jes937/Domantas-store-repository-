using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;
using Service.Holiday;

namespace Service;

public class ScheduleChangeService(UserDataBase db)
{
    public async Task ConvertDueAsync(DateOnly today, string? userId = null)
    {
        var due = await db.GetTable<DatesDB>()
            .Where(s => s.EffectiveFrom <= today && !s.BalanceConverted && (userId == null || s.UserId == userId))
            .OrderBy(s => s.EffectiveFrom)
            .ToListAsync();
        
        foreach (var change in due)
            await ConvertAsync(change);
    }

    private async Task ConvertAsync(DatesDB change)
    {
        var schedules = await db.GetTable<DatesDB>().Where(s => s.UserId == change.UserId).ToListAsync();
        var previous = schedules.Where(s => s.EffectiveFrom < change.EffectiveFrom).MaxBy(s => s.EffectiveFrom);

        await using var transaction = await db.BeginTransactionAsync();

        if (previous != null && WeeklyHours(previous) > 0 && WeeklyHours(previous) != WeeklyHours(change))
        {
            var day = change.EffectiveFrom;
            var oldWeek = WeeklyHours(previous);
            var newWeek = WeeklyHours(change);
            var note = $"Schedule change {day:yyyy-MM-dd}: {oldWeek:0.##} -> {newWeek:0.##} h/week";

            var entries = await db.GetTable<LedgerEntriesDB>().Where(e => e.UserId == change.UserId).ToListAsync();
            var requests = await db.GetTable<HolidayRequestDB>().Where(r => r.UserId == change.UserId).ToListAsync();
            
            var booked = requests
                    .Where(r => (r.Status == RequestStatus.Pending || r.Status == RequestStatus.Approved) && r.EndDate >= day)
                    .ToList();
            var bookedIds = booked.Select(r => r.RequestId).ToHashSet();

            foreach (var account in new[] { HolidayAccount.Week1To5, HolidayAccount.Week6 })
            {
                var mine = entries.Where(e => e.Account == account && e.EntryDate < day).ToList();
                var earned = mine.Where(HolidayBalance.IsEarned);
                var used = -mine.Where(e =>
                        !HolidayBalance.IsEarned(e) && (e.RequestId == null || !bookedIds.Contains(e.RequestId)))
                    .Sum(e => e.Hours);

                foreach (var (portion, left) in HolidayConversion.Remaining(earned, used))
                {
                    if (portion.ExpiresOn < day)
                        continue;

                    var difference = HolidayConversion.ConvertedHours(left, oldWeek, newWeek) - left;
                    if (difference == 0)
                        continue;

                    await db.InsertAsync(new LedgerEntriesDB
                    {
                        EntryId = Guid.NewGuid().ToString(),
                        UserId = change.UserId,
                        Account = account,
                        EntryType = LedgerEntryType.Conversion,
                        Hours = difference,
                        EntryDate = portion.EntryDate,
                        ExpiresOn = portion.ExpiresOn,
                        Note = note
                    });
                }
            }

            var publicHolidays = await db.GetTable<HolidaysDB>().ToListAsync();

            foreach (var request in booked)
            {
                var hours = HolidayCalculator.HoursFor(request.StartDate, request.EndDate, schedules, [], publicHolidays);

                await db.GetTable<HolidayRequestDB>()
                    .Where(r => r.RequestId == request.RequestId)
                    .Set(r => r.Hours, hours)
                    .UpdateAsync();
                
                await db.GetTable<LedgerEntriesDB>()
                    .Where(e => e.RequestId == request.RequestId && e.EntryType == LedgerEntryType.Taken)
                    .Set(e => e.Hours, -hours)
                    .UpdateAsync();
            }
        }

        await db.GetTable<DatesDB>()
            .Where(s => s.UserId == change.UserId && s.EffectiveFrom == change.EffectiveFrom)
            .Set(s => s.BalanceConverted, true)
            .UpdateAsync();
        
        await transaction.CommitAsync();
    }

    private static decimal WeeklyHours(DatesDB s) =>
        s.Monday + s.Tuesday + s.Wednesday + s.Thursday + s.Friday + s.Saturday + s.Sunday;
}