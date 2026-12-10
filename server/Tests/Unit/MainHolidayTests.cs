using Infrastructure;
using Infrastructure.Enums;
using Service.Holiday;

namespace Tests.Unit;

public class MainHolidayTests
{
    private static HolidayRequestDB Request(DateOnly start, DateOnly end) => new()
    {
        StartDate = start, EndDate = end, Status = RequestStatus.Approved
    };

    [Fact]
    public void ThreeWeeksInJuly_IsPlanned()
    {
        var request = new[] { Request(new DateOnly(2027, 7, 5), new DateOnly(2027, 7, 23)) };
        Assert.True(HolidayNotice.MainHolidayPlanned(request, 2027));
    }

    [Fact]
    public void OnlyOneWeek_IsNotPlanned()
    {
        var request = new[] { Request(new DateOnly(2027, 7, 5), new DateOnly(2027, 7, 9)) };
        Assert.False(HolidayNotice.MainHolidayPlanned(request, 2027));
    }

    [Fact]
    public void TwoWeeksAndOneDay_IsNotMainHoliday()
    {
        var request = new[] { Request(new DateOnly(2027, 7, 5), new DateOnly(2027, 7, 19)) };
        Assert.False(HolidayNotice.MainHolidayPlanned(request, 2027));
    }
}