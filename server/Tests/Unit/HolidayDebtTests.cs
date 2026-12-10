using Service.Holiday;

namespace Tests.Unit;

public class HolidayDebtTests
{
    private static readonly DateOnly YearEnd = new(2027, 8, 31);

    [Fact]
    public void DebtWithinOneWeek_IsAllowed()
    {
        // 20 hours in debt, week is 37 hours, back to +5 by year end
        var ex = Record.Exception(() => HolidayDebt.Check(-20m, 37m, 5m, YearEnd));

        Assert.Null(ex);
    }

    [Fact]
    public void DebtMoreThanOneWeek_Throws()
    {
        // 40 hours in debt is more than one 37 hour week
        Assert.Throws<ArgumentException>(() => HolidayDebt.Check(-40m, 37m, 5m, YearEnd));
    }

    [Fact]
    public void DebtExactlyOneWeek_IsAllowed()
    {
        // The rule says debt can't EXCEED one week, so exactly one week is fine
        var ex = Record.Exception(() => HolidayDebt.Check(-37m, 37m, 5m, YearEnd));

        Assert.Null(ex);
    }

    [Fact]
    public void NegativeAtYearEnd_Throws()
    {
        // Debt is fine on the start date, but the balance is still -3 on 31 Aug
        Assert.Throws<ArgumentException>(() => HolidayDebt.Check(-10m, 37m, -3m, YearEnd));
    }
}