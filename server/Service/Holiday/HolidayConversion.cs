using Infrastructure;

namespace Service.Holiday;

public class HolidayConversion
{
    public static decimal ConvertedHours(decimal hours, decimal oldWeekly, decimal newWeekly) => hours;

    public static List<(LedgerEntriesDB Entry, decimal Left)> Remaining(IEnumerable<LedgerEntriesDB> earned,
        decimal used) => [];
}