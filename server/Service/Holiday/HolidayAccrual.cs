using Infrastructure;
using Infrastructure.Enums;

namespace Service.Holiday;

public static class HolidayAccrual
{
    public static decimal MonthlyHours(DatesDB schedule, HolidayAccount account, RuleSet rules, DateOnly accrualDate)
    {
        var weeklyHours = schedule.Monday + schedule.Tuesday + schedule.Wednesday
                          + schedule.Thursday + schedule.Friday + schedule.Saturday + schedule.Sunday;

        var weeksPerYear = rules.Get(
            account == HolidayAccount.Week1To5 ? RuleKeys.Week1To5WeeksPerYear : RuleKeys.Week6WeeksPerYear,
            accrualDate);

        return Math.Round(weeklyHours * weeksPerYear / 12, 2);
    }

    public static decimal EarnedBetween(
        IEnumerable<DatesDB> schedules, HolidayAccount account, DateOnly from, DateOnly to, RuleSet rules)
    {
        decimal total = 0;
        var monthEnd = new DateOnly(from.Year, from.Month, 1).AddMonths(1).AddDays(-1);

        while (monthEnd <= to)
        {
            var schedule = schedules
                .Where(s => s.EffectiveFrom <= monthEnd)
                .MaxBy(s => s.EffectiveFrom);

            if (schedule != null && HolidayExpiry.UsableFrom(account, monthEnd, rules) <= to)
                total += MonthlyHours(schedule, account, rules, monthEnd);

            monthEnd = monthEnd.AddDays(1).AddMonths(1).AddDays(-1);
        }

        return total;
    }

    public static decimal ShareOfMonth(DateOnly month, DateOnly startDate, DateOnly? endDate)
    {
        var first = new DateOnly(month.Year, month.Month, 1);
        var last = first.AddMonths(1).AddDays(-1);

        var from = startDate > first ? startDate : first;
        var to = endDate.HasValue && endDate.Value < last ? endDate.Value : last;

        if (to < from)
            return 0;

        var daysEmployed = to.DayNumber - from.DayNumber + 1;
        var daysInMonth = last.DayNumber - first.DayNumber + 1;

        return (decimal)daysEmployed / daysInMonth;
    }
    
    public static decimal EarnedInMonth(IEnumerable<DatesDB> schedules, HolidayAccount account, RuleSet rules,
        DateOnly month, DateOnly startDate, DateOnly? endDate)
    {
        var lastDay = new DateOnly(month.Year, month.Month, 1).AddMonths(1).AddDays(-1);
        var ordered = schedules.OrderBy(s => s.EffectiveFrom).ToList();
        decimal total = 0;

        for (var i = 0; i < ordered.Count; i++)
        {
            var from = ordered[i].EffectiveFrom > startDate ? ordered[i].EffectiveFrom : startDate;
            
            DateOnly? to = endDate;
            if (i + 1 < ordered.Count)
            {
                var dayBeforeNext = ordered[i + 1].EffectiveFrom.AddDays(-1);
                to = endDate == null || dayBeforeNext < endDate ? dayBeforeNext : endDate;
            }
            total += MonthlyHours(ordered[i], account, rules, lastDay) * ShareOfMonth(month, from, to);
        }

        return Math.Round(total, 2);
    }
}