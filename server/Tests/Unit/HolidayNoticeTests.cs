using Infrastructure.Enums;
using Service.Holiday;

namespace Tests.Unit;

public class HolidayNoticeTests
{
    private static readonly DateOnly Today = new(2026, 11, 30);

    [Fact]
    public void OtherHoliday_NeedsOneMonthNotice()
    {
        Assert.Equal(new DateOnly(2026, 12, 30),
            HolidayNotice.EarliestStart(HolidayAccount.Week1To5, new DateOnly(2026, 12, 14), new DateOnly(2026, 12, 15), Today));
    }

    [Fact]
    public void MainHoliday_NeedsThreeMonthsNotice()
    {
        Assert.Equal(new DateOnly(2027, 2, 28),
            HolidayNotice.EarliestStart(HolidayAccount.Week1To5, new DateOnly(2027, 7, 5), new DateOnly(2027, 7, 23), Today));
    }
}