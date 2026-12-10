using LinqToDB.Mapping;

namespace Infrastructure;

[Table("WorkDates")]
public class DatesDB
{
    [PrimaryKey(0), Column("UserId")]
    public string UserId { get; set; } = null!;

    [PrimaryKey(1), Column("EffectiveFrom")]
    public DateOnly EffectiveFrom { get; set; }

    [Column("BalanceConverted"), NotNull]
    public bool BalanceConverted { get; set; }
    
    // Start and end per weekday as "HH:mm". Both null = day off

    [Column("MondayStart"), Nullable]
    public string? MondayStart { get; set; }

    [Column("MondayEnd"), Nullable]
    public string? MondayEnd { get; set; }

    [Column("TuesdayStart"), Nullable]
    public string? TuesdayStart { get; set; }

    [Column("TuesdayEnd"), Nullable]
    public string? TuesdayEnd { get; set; }

    [Column("WednesdayStart"), Nullable]
    public string? WednesdayStart { get; set; }

    [Column("WednesdayEnd"), Nullable]
    public string? WednesdayEnd { get; set; }

    [Column("ThursdayStart"), Nullable]
    public string? ThursdayStart { get; set; }

    [Column("ThursdayEnd"), Nullable]
    public string? ThursdayEnd { get; set; }

    [Column("FridayStart"), Nullable]
    public string? FridayStart { get; set; }

    [Column("FridayEnd"), Nullable]
    public string? FridayEnd { get; set; }

    [Column("SaturdayStart"), Nullable]
    public string? SaturdayStart { get; set; }

    [Column("SaturdayEnd"), Nullable]
    public string? SaturdayEnd { get; set; }

    [Column("SundayStart"), Nullable]
    public string? SundayStart { get; set; }

    [Column("SundayEnd"), Nullable]
    public string? SundayEnd { get; set; }



    [NotColumn] public decimal Monday => HoursBetween(MondayStart, MondayEnd);
    [NotColumn] public decimal Tuesday => HoursBetween(TuesdayStart, TuesdayEnd);
    [NotColumn] public decimal Wednesday => HoursBetween(WednesdayStart, WednesdayEnd);
    [NotColumn] public decimal Thursday => HoursBetween(ThursdayStart, ThursdayEnd);
    [NotColumn] public decimal Friday => HoursBetween(FridayStart, FridayEnd);
    [NotColumn] public decimal Saturday => HoursBetween(SaturdayStart, SaturdayEnd);
    [NotColumn] public decimal Sunday => HoursBetween(SundayStart, SundayEnd);
    [NotColumn] public decimal WeeklyHours => Monday + Tuesday + Wednesday + Thursday + Friday + Saturday + Sunday;

    private static decimal HoursBetween(string? start, string? end)
    {
        if (!TimeOnly.TryParseExact(start, "HH:mm", out var s) ||
            !TimeOnly.TryParseExact(end, "HH:mm", out var e) ||
            e <= s)
        {
            return 0;
        }

        return (decimal)(e - s).TotalHours;
    }
}