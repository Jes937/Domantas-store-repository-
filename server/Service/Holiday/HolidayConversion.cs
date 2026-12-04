using Infrastructure;

namespace Service.Holiday;

public class HolidayConversion
{
    public static decimal ConvertedHours(decimal hours, decimal oldWeekly, decimal newWeekly) =>
        oldWeekly <= 0 ? hours : Math.Round(hours * newWeekly / oldWeekly, 2);

    public static List<(LedgerEntriesDB Entry, decimal Left)> Remaining(IEnumerable<LedgerEntriesDB> earned, decimal used)
    {
        var result = new List<(LedgerEntriesDB Entry, decimal Left)>();

        foreach (var portion in earned.GroupBy(e => e.ExpiresOn).OrderBy(g => g.Key))
        {
            var hours = portion.Sum(e => e.Hours);

            var taken = Math.Max(0, Math.Min(hours, used));
            used -= taken;
            
            if (hours - taken > 0)
                result.Add((portion.MaxBy(e => e.EntryDate)!, hours - taken));
        }

        return result;
    }
}