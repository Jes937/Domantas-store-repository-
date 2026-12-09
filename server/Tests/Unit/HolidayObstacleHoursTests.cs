using Infrastructure;
using Infrastructure.Enums;
using Service.Holiday;

namespace Tests.Unit;

public class HolidayObstacleHoursTests
{
    private static readonly DateOnly Monday = new(2026, 11, 23);
    private static readonly DateOnly Friday = Monday.AddDays(4);

    private static readonly DatesDB FullTime = new()
    {
        UserId = "test",
        EffectiveFrom = Monday.AddYears(-1),
        MondayStart = "08:00", MondayEnd = "15:30",
        TuesdayStart = "08:00", TuesdayEnd = "15:30",
        WednesdayStart = "08:00", WednesdayEnd = "15:30",
        ThursdayStart = "08:00", ThursdayEnd = "15:30",
        FridayStart = "08:00", FridayEnd = "15:00"
    };

    private static HolidayRequestDB Request(HolidayAccount account = HolidayAccount.Week1To5) => new()
    {
        RequestId = "request",
        UserId = "test",
        Account = account,
        StartDate = Monday,
        EndDate = Friday,
        Hours = 37m
    };

    private static HolidayObstacleDB Obstacle(
        HolidayObstacleEnum type,
        DateOnly start,
        DateOnly end) => new()
    {
        HolidayObstacleId = "obstacle",
        UserId = "test",
        HolidayRequestId = "request",
        Type = type,
        StartDate = start,
        EndDate = end
    };

    [Fact]
    public void IllnessDuringWeeksOneToFive_FirstFiveScheduledDaysAreNotReplaced()
    {
        var hours = HolidayObstacleHours.ReplacementHours(
            Obstacle(HolidayObstacleEnum.Illness, Monday, Friday),
            Request(),
            [FullTime],
            []);

        Assert.Equal(0m, hours);
    }

    [Fact]
    public void IllnessBeforeHolidayStarts_ReplacesWholeHolidayRequest()
    {
        var hours = HolidayObstacleHours.ReplacementHours(
            Obstacle(HolidayObstacleEnum.Illness, Monday.AddDays(-3), Monday),
            Request(),
            [FullTime],
            []);

        Assert.Equal(37m, hours);
    }

    [Fact]
    public void WeekSixIllness_DoesNotApplyFiveDayWaitingPeriod()
    {
        var hours = HolidayObstacleHours.ReplacementHours(
            Obstacle(HolidayObstacleEnum.Illness, Monday, Friday),
            Request(HolidayAccount.Week6),
            [FullTime],
            []);

        Assert.Equal(37m, hours);
    }

    [Fact]
    public void OtherObstacle_ReplacesOverlappingScheduledHoursWithoutIllnessWaitingPeriod()
    {
        var hours = HolidayObstacleHours.ReplacementHours(
            Obstacle(HolidayObstacleEnum.Other, Monday, Monday),
            Request(),
            [FullTime],
            []);

        Assert.Equal(7.5m, hours);
    }

    [Fact]
    public void IllnessEarlierInSameHolidayYear_CountsTowardFiveDays()
    {
        var hours = HolidayObstacleHours.ReplacementHours(
            Obstacle(HolidayObstacleEnum.Illness, Monday, Friday),
            Request(),
            [FullTime],
            [],
            sickDaysUsed: 3);

        Assert.Equal(22m, hours);
    }
}