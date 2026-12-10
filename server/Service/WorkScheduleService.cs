using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Async;

namespace Service;

public class WorkScheduleService
{
    private readonly UserDataBase _db;

    public WorkScheduleService(UserDataBase db)
    {
        _db = db;
    }

    public async Task<ScheduleVersion> GetScheduleAsync(string userId, DateOnly date)
    {
        var versions = await GetVersionsAsync(userId);

        DatesDB? current = null;
        DatesDB? next = null;

        foreach (var version in versions)
        {
            if (version.EffectiveFrom <= date)
                current = version;
            else if (next == null)
                next = version;
        }

        return MakeVersion(current, next);
    }

    // Get all saved periods
    public async Task<List<ScheduleVersion>> GetHistoryAsync(string userId)
    {
        var versions = await GetVersionsAsync(userId);
        var result = new List<ScheduleVersion>();

        for (int i = 0; i < versions.Count; i++)
        {
            DatesDB? next = null;
            if (i + 1 < versions.Count)
                next = versions[i + 1];

            result.Add(MakeVersion(versions[i], next));
        }

        return result;
    }

    // Create a new period
    public async Task SaveAsync(string userId, DateOnly effectiveFrom, ScheduleTimes times)
    {
        if (effectiveFrom < DateOnly.FromDateTime(DateTime.Today))
            throw new ArgumentException("A work schedule can only be changed from today and forward.");
        
        if (await _db.GetTable<DatesDB>().AnyAsync(x =>
                x.UserId == userId && x.EffectiveFrom == effectiveFrom && x.BalanceConverted))
            throw new ArgumentException("This schedule is already in use. Add a new one from tomorrow.");
        
        var error = times.Validate();
        if (error != null)
            throw new ArgumentException(error);

        var row = new DatesDB
        {
            UserId = userId,
            EffectiveFrom = effectiveFrom,
            MondayStart = Clean(times.Monday.Start),
            MondayEnd = Clean(times.Monday.End),
            TuesdayStart = Clean(times.Tuesday.Start),
            TuesdayEnd = Clean(times.Tuesday.End),
            WednesdayStart = Clean(times.Wednesday.Start),
            WednesdayEnd = Clean(times.Wednesday.End),
            ThursdayStart = Clean(times.Thursday.Start),
            ThursdayEnd = Clean(times.Thursday.End),
            FridayStart = Clean(times.Friday.Start),
            FridayEnd = Clean(times.Friday.End),
            SaturdayStart = Clean(times.Saturday.Start),
            SaturdayEnd = Clean(times.Saturday.End),
            SundayStart = Clean(times.Sunday.Start),
            SundayEnd = Clean(times.Sunday.End)
        };

        await _db.InsertOrReplaceAsync(row);
    }

    // Delete one period
    public async Task<bool> DeleteAsync(string userId, DateOnly effectiveFrom)
    {
        if (effectiveFrom < DateOnly.FromDateTime(DateTime.Today))
            throw new ArgumentException("A work schedule can only be changed from today and forward.");
        
        if (await _db.GetTable<DatesDB>().AnyAsync(x =>
                x.UserId == userId && x.EffectiveFrom == effectiveFrom && x.BalanceConverted))
            throw new ArgumentException("This schedule is already in use. Add a new one from tomorrow.");
        
        var deleted = await _db.GetTable<DatesDB>()
            .Where(x => x.UserId == userId && x.EffectiveFrom == effectiveFrom)
            .DeleteAsync();

        return deleted > 0;
    }

    // All employees with their schedule and holiday for one month
    public async Task<List<TeamCalendarEmployee>> GetTeamCalendarAsync(int year, int month)
    {
        var first = new DateOnly(year, month, 1);
        var last = first.AddMonths(1).AddDays(-1);

        var users = await _db.GetTable<UserDB>()
            .Where(u => u.StartDate <= last && (u.EndDate == null || u.EndDate >= first))
            .ToListAsync();

        var holidays = await _db.GetTable<HolidayRequestDB>()
            .Where(r => r.Status == RequestStatus.Approved
                        && r.StartDate <= last
                        && r.EndDate >= first)
            .ToListAsync();

        var result = new List<TeamCalendarEmployee>();

        foreach (var user in users)
        {
            // Load the user's schedule
            var versions = (await GetHistoryAsync(user.UserId))
                .Where(v => v.EffectiveFrom != null)
                .OrderBy(v => v.EffectiveFrom)
                .ToList();

            var userHolidays = holidays.Where(h => h.UserId == user.UserId).ToList();

            var employee = new TeamCalendarEmployee
            {
                UserId = user.UserId,
                UserName = user.UserName
            };

            for (var day = first; day <= last; day = day.AddDays(1))
            {
                var version = versions.LastOrDefault(v => v.EffectiveFrom <= day);
                var times = version?.Times.ForDay(day.DayOfWeek);

                employee.Days.Add(new TeamCalendarDay
                {
                    Date = day,
                    Start = times?.Start,
                    End = times?.End,
                    IsHoliday = userHolidays.Any(h => day >= h.StartDate && day <= h.EndDate)
                });
            }

            result.Add(employee);
        }

        return result.OrderBy(e => e.UserName).ToList();
    }

    private async Task<List<DatesDB>> GetVersionsAsync(string userId)
    {
        return await _db.GetTable<DatesDB>()
            .Where(x => x.UserId == userId)
            .OrderBy(x => x.EffectiveFrom)
            .ToListAsync();
    }

    private static string? Clean(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static ScheduleVersion MakeVersion(DatesDB? row, DatesDB? next)
    {
        var result = new ScheduleVersion();

        if (row != null)
        {
            result.EffectiveFrom = row.EffectiveFrom;
            result.Times = new ScheduleTimes
            {
                Monday = new DayTimes { Start = row.MondayStart, End = row.MondayEnd },
                Tuesday = new DayTimes { Start = row.TuesdayStart, End = row.TuesdayEnd },
                Wednesday = new DayTimes { Start = row.WednesdayStart, End = row.WednesdayEnd },
                Thursday = new DayTimes { Start = row.ThursdayStart, End = row.ThursdayEnd },
                Friday = new DayTimes { Start = row.FridayStart, End = row.FridayEnd },
                Saturday = new DayTimes { Start = row.SaturdayStart, End = row.SaturdayEnd },
                Sunday = new DayTimes { Start = row.SundayStart, End = row.SundayEnd }
            };
        }

        // Valid until the day before
        if (next != null)
            result.ValidUntil = next.EffectiveFrom.AddDays(-1);

        return result;
    }
}

// Calendar
public class TeamCalendarDay
{
    public DateOnly Date { get; set; }
    public string? Start { get; set; }   // "HH:mm", null = not working
    public string? End { get; set; }
    public bool IsHoliday { get; set; }
}

public class TeamCalendarEmployee
{
    public string UserId { get; set; } = "";
    public string UserName { get; set; } = "";
    public List<TeamCalendarDay> Days { get; set; } = new();
}