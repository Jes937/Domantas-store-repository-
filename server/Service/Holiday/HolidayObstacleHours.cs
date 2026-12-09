using Infrastructure;
using Infrastructure.Enums;

namespace Service.Holiday;

public static class HolidayObstacleHours
{
    public static decimal ReplacementHours(
        HolidayObstacleDB obstacle,
        HolidayRequestDB holiday,
        IEnumerable<DatesDB> schedules,
        List<HolidaysDB> holidays,
        int sickDaysUsed = 0)
    {
        if (obstacle.StartDate < holiday.StartDate && obstacle.EndDate >= holiday.StartDate)
            return holiday.Hours;

        var start = obstacle.StartDate > holiday.StartDate ? obstacle.StartDate : holiday.StartDate;
        var end = obstacle.EndDate < holiday.EndDate ? obstacle.EndDate : holiday.EndDate;

        if (end < start)
            return 0;

        var replacementHours = 0m;
        var sickWorkdays = sickDaysUsed;

        for (var day = obstacle.StartDate; day <= end; day = day.AddDays(1))
        {
            var dayHours = HolidayCalculator.HoursFor(day, day, schedules, [], holidays);
            if (dayHours <= 0)
                continue;

            sickWorkdays++;

            if (day < start)
                continue;

            if (obstacle.Type == HolidayObstacleEnum.Illness
                && holiday.Account == HolidayAccount.Week1To5
                && sickWorkdays <= 5)
                continue;

            replacementHours += dayHours;
        }

        return Math.Round(replacementHours, 2);
    }
    
    public static int SickDays(
        HolidayObstacleDB obstacle,
        HolidayRequestDB holiday,
        IEnumerable<DatesDB> schedules,
        List<HolidaysDB> holidays)
    {
        if (obstacle.Type != HolidayObstacleEnum.Illness
            || holiday.Account != HolidayAccount.Week1To5
            || obstacle.StartDate < holiday.StartDate)
            return 0;

        var end = obstacle.EndDate < holiday.EndDate ? obstacle.EndDate : holiday.EndDate;
        var days = 0;

        for (var day = obstacle.StartDate; day <= end; day = day.AddDays(1))
            if (HolidayCalculator.HoursFor(day, day, schedules, [], holidays) > 0)
                days++;

        return days;
    }
}