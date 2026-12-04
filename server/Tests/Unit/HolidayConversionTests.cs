using Infrastructure;
using Infrastructure.Enums;
using Service.Holiday;

namespace Tests.Unit;

public class HolidayConversionTests
{
    private static LedgerEntriesDB Earned(decimal hours, DateOnly expiresOn) => new()
    {
        EntryId = Guid.NewGuid().ToString(),
        UserId = "test",
        Account = HolidayAccount.Week1To5,
        EntryType = LedgerEntryType.Accrual,
        Hours = hours,
        EntryDate = expiresOn.AddYears(-1),
        ExpiresOn = expiresOn
    };

    [Fact]
    public void FullTimeToPartTime_KeepsTheDays()
    {
        Assert.Equal(112.5m, HolidayConversion.ConvertedHours(185m, 37m, 22.5m));
    }

    [Fact]
    public void PartTimeToFullTime_KeepsTheDays()
    {
        Assert.Equal(185m, HolidayConversion.ConvertedHours(112.5m, 22.5m, 37m));
    }

    [Fact]
    public void UsedHours_ComeFromTheOldestFirst()
    {
        var old = Earned(10m, new DateOnly(2026, 12, 31));
        var newer = Earned(20m, new DateOnly(2027, 12, 31));

        var left = HolidayConversion.Remaining([old, newer], 15m);
        
        Assert.Equal(15m, left.Single().Left);
        Assert.Same(newer, left.Single().Entry);
    }
}