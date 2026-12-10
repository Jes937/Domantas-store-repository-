using Infrastructure;
using Infrastructure.Enums;
using Service.Holiday;

namespace Tests.Unit;

public class HolidayNoticeTests
{
    private static readonly DateOnly Today = new(2026, 11, 30);

    private static RuleSet CreateRules()
    {
        return new RuleSet(new List<RuleParameterDB>
        {
            new()
            {
                ParameterId = "1",
                RuleKey = RuleKeys.NoticeMonthsMainHoliday,
                Value = 3,
                EffectiveFrom = new DateOnly(2020, 1, 1)
            },
            new()
            {
                ParameterId = "2",
                RuleKey = RuleKeys.NoticeMonthsOtherHoliday,
                Value = 1,
                EffectiveFrom = new DateOnly(2020, 1, 1)
            }
        });
    }

    [Fact]
    public void OtherHoliday_NeedsOneMonthNotice()
    {
        Assert.Equal(
            new DateOnly(2026, 12, 30),
            HolidayNotice.EarliestStart(
                HolidayAccount.Week1To5,
                new DateOnly(2026, 12, 14),
                new DateOnly(2026, 12, 15),
                Today,
                CreateRules()));
    }

    [Fact]
    public void MainHoliday_NeedsThreeMonthsNotice()
    {
        Assert.Equal(
            new DateOnly(2027, 2, 28),
            HolidayNotice.EarliestStart(
                HolidayAccount.Week1To5,
                new DateOnly(2027, 7, 5),
                new DateOnly(2027, 7, 23),
                Today,
                CreateRules()));
    }
}