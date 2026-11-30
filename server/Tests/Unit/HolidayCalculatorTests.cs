using Infrastructure;
using Service.Holiday;

namespace Tests.Unit;

public class HolidayCalculatorTests
{
    private static readonly DateOnly Monday = new(2026, 11, 23);
    private static readonly DateOnly Friday = new(2026, 11, 27);
    
    private static readonly DatesDB FullTime = new()
    {
        UserId = "test",
        EffectiveFrom = Monday,
        MondayStart = "08:00", MondayEnd = "15:30",
        TuesdayStart = "08:00", TuesdayEnd = "15:30",
        WednesdayStart = "08:00", WednesdayEnd = "15:30",
        ThursdayStart = "08:00", ThursdayEnd = "15:30",
        FridayStart = "08:00", FridayEnd = "15:00"
    };
    
    [Fact]
    public void FullWeek_Costs37Hours()
    {
        var hours = HolidayCalculator.HoursFor(Monday, Friday, [FullTime], []);

        Assert.Equal(37m, hours);
    }

    [Fact]
    public void Weekend_CostsZero()
    {
        var saturday = Friday.AddDays(1);
        var sunday = Friday.AddDays(2);
        
        var hours = HolidayCalculator.HoursFor(saturday, sunday, [FullTime], []);
        
        Assert.Equal(0m, hours);
    }

    [Fact]
    public void PublicHoliday_CostsZero()
    {
        var wednesday = Monday.AddDays(2);
        
        var hours = HolidayCalculator.HoursFor(Monday, Friday, [FullTime], [wednesday]);
        
        Assert.Equal(29.5m, hours);
    }

    [Fact]
    public void PartTime_OnlyWorkdaysCost()
    {
        var partTime = new DatesDB
        {
            UserId = "test",
            EffectiveFrom = Monday,
            MondayStart = "08:00", MondayEnd = "15:30",
            TuesdayStart = "08:00", TuesdayEnd = "15:30",
            WednesdayStart = "08:00", WednesdayEnd = "15:30"
        };
        
        var hours = HolidayCalculator.HoursFor(Monday, Friday, [partTime], []);
        
        Assert.Equal(22.5m, hours);
    }
}