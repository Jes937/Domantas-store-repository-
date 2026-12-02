using Infrastructure;
using Infrastructure.Enums;
using Service.Holiday;

namespace Tests.Unit;

public class HolidayExpiryTests
{
    private static RuleSet CreateRules()
    {
        return new RuleSet(new List<RuleParameterDB>
        {
            new()
            {
                ParameterId = "1",
                RuleKey = "Week6UsableFromYearsAfter",
                Value = 1,
                EffectiveFrom = new DateOnly(2020, 1, 1)
            }
        });
    }

    [Fact]
    public void Weeks1To5_EarnedInNovember_ExpiresEndOfNextYear()
    {
        var rules = CreateRules();

        Assert.Equal(
            new DateOnly(2027, 12, 31),
            HolidayExpiry.ExpiresOn(
                HolidayAccount.Week1To5,
                new DateOnly(2026, 11, 30),
                rules));
    }

    [Fact]
    public void Weeks1To5_EarnedInMarch_ExpiresEndOfSameYear()
    {
        var rules = CreateRules();

        Assert.Equal(
            new DateOnly(2027, 12, 31),
            HolidayExpiry.ExpiresOn(
                HolidayAccount.Week1To5,
                new DateOnly(2027, 3, 31),
                rules));
    }

    [Fact]
    public void Week6_ExpiresApril30TwoYearsLater()
    {
        var rules = CreateRules();

        Assert.Equal(
            new DateOnly(2028, 4, 30),
            HolidayExpiry.ExpiresOn(
                HolidayAccount.Week6,
                new DateOnly(2026, 11, 30),
                rules));
    }

    [Fact]
    public void Week6_CanBeUsedFrom1MayTheYearAfter()
    {
        var rules = CreateRules();

        Assert.Equal(
            new DateOnly(2027, 5, 1),
            HolidayExpiry.UsableFrom(
                HolidayAccount.Week6,
                new DateOnly(2026, 11, 30),
                rules));
    }
}