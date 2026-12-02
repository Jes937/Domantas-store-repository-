using Infrastructure;
using Infrastructure.Enums;

namespace Service.Holiday;

public static class HolidayNotice
{
    public static DateOnly EarliestStart(
        HolidayAccount account, DateOnly start, DateOnly end, DateOnly today, RuleSet rules)
    {
        if (account == HolidayAccount.Week6)
            return today;

        var key = IsMainHoliday(start, end)
            ? RuleKeys.NoticeMonthsMainHoliday
            : RuleKeys.NoticeMonthsOtherHoliday;

        return today.AddMonths(rules.GetInt(key, today));
    }

    private static bool IsMainHoliday(DateOnly start, DateOnly end) =>
        start.Year == end.Year
        && start.Month >= 5
        && end.Month <= 9
        && end.DayNumber - start.DayNumber >= 14;

    public static bool MainHolidayPlanned(IEnumerable<HolidayRequestDB> requests, int year) =>
        requests.Any(r => (r.Status == RequestStatus.Pending || r.Status == RequestStatus.Approved)
                          && r.StartDate.Year == year
                          && IsMainHoliday(r.StartDate, r.EndDate));
}