namespace Service.Holiday;

public static class HolidayDebt
{
    // Allowed but max one of the employee's own weeks
    // balance back at 0 or higher, when holiday year ends

    public static void Check(decimal afterAtStart, decimal weeklyHours, decimal afterAtYearEnd, DateOnly yearEnd)
    {
        if (afterAtStart < -weeklyHours)
            throw new ArgumentException(
            $"Holiday debt cannot exceed 1 week ({weeklyHours:0.##} hours). " +
            $"This request would leave you at {afterAtStart:0.##} hours.");
        
        if (afterAtYearEnd < 0)
            throw new ArgumentException(
                $"Holiday balance must be 0 or higher on {yearEnd:d MMM yyyy}. " +
                $"After this request you would have {afterAtYearEnd:0.##} hours.");
    }
 }