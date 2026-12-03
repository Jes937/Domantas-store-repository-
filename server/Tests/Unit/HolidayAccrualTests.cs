using Infrastructure;
using Infrastructure.Enums;
using Service.Holiday;

namespace Tests.Unit;

public class HolidayAccrualTests
{
    private static RuleSet CreateRules()
    {
        return new RuleSet(new List<RuleParameterDB>
        {
            new()
            {
                ParameterId = "1",
                RuleKey = "Week1To5WeeksPerYear",
                Value = 5,
                EffectiveFrom = new DateOnly(2020, 1, 1)
            },
            new()
            {
                ParameterId = "2",
                RuleKey = "Week6WeeksPerYear",
                Value = 1,
                EffectiveFrom = new DateOnly(2020, 1, 1)
            }
        });
    }

    private static readonly DatesDB FullTime = new()
    {
        UserId = "test",
        EffectiveFrom = new DateOnly(2026, 1, 1),
        MondayStart = "08:00",
        MondayEnd = "15:30",
        TuesdayStart = "08:00",
        TuesdayEnd = "15:30",
        WednesdayStart = "08:00",
        WednesdayEnd = "15:30",
        ThursdayStart = "08:00",
        ThursdayEnd = "15:30",
        FridayStart = "08:00",
        FridayEnd = "15:00"
    };

    private static readonly DatesDB PartTime = new()
    {
        UserId = "test",
        EffectiveFrom = new DateOnly(2026, 1, 1),
        MondayStart = "08:00",
        MondayEnd = "15:30",
        TuesdayStart = "08:00",
        TuesdayEnd = "15:30",
        WednesdayStart = "08:00",
        WednesdayEnd = "15:30",
        ThursdayStart = "08:00",
        ThursdayEnd = "15:30"
    };

    private static readonly DateOnly Today = new(2026, 11, 24);

    [Fact]
    public void FullTime_Earns15_42_OnWeeks1To5()
    {
        var rules = CreateRules();

        Assert.Equal(
            15.42m,
            HolidayAccrual.MonthlyHours(
                FullTime,
                HolidayAccount.Week1To5,
                rules,
                Today));
    }

    [Fact]
    public void FullTime_Earns3_08_OnWeek6()
    {
        var rules = CreateRules();

        Assert.Equal(
            3.08m,
            HolidayAccrual.MonthlyHours(
                FullTime,
                HolidayAccount.Week6,
                rules,
                Today));
    }

    [Fact]
    public void PartTime_EarnsLess()
    {
        var rules = CreateRules();

        Assert.Equal(
            12.5m,
            HolidayAccrual.MonthlyHours(
                PartTime,
                HolidayAccount.Week1To5,
                rules,
                Today));
    }

    [Fact]
    public void EarnedUntil_BeforeMonthEnd_IsZero()
    {
        var rules = CreateRules();

        Assert.Equal(
            0m,
            HolidayAccrual.EarnedBetween(
                [FullTime],
                HolidayAccount.Week1To5,
                Today,
                new DateOnly(2026, 11, 29),
                rules));
    }

    [Fact]
    public void EarnedUntil_EndOfMonth_IsOneMonth()
    {
        var rules = CreateRules();

        Assert.Equal(
            15.42m,
            HolidayAccrual.EarnedBetween(
                [FullTime],
                HolidayAccount.Week1To5,
                Today,
                new DateOnly(2026, 11, 30),
                rules));
    }

    [Fact]
    public void EarnedUntil_December_IsTwoMonths()
    {
        var rules = CreateRules();

        Assert.Equal(
            30.84m,
            HolidayAccrual.EarnedBetween(
                [FullTime],
                HolidayAccount.Week1To5,
                Today,
                new DateOnly(2026, 12, 31),
                rules));
    }

    [Fact]
    public void StartedMidMonth_GetsTheDaysWorked()
    {
        Assert.Equal(0.5m, HolidayAccrual.ShareOfMonth(new DateOnly(2026, 11, 1), new DateOnly(2026, 11, 16), null));
    }

    [Fact]
    public void LeftMidMonth_GetsTheDaysWorked()
    {
        Assert.Equal(0.5m, HolidayAccrual.ShareOfMonth(new DateOnly(2026, 11, 1), new DateOnly(2025, 9, 1), new DateOnly(2026, 11, 15)));
    }
}