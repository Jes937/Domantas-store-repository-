namespace Service.Holiday;

public static class HolidayYear
{
    // Holiday year runs 1 Sep - 31 Aug.
    public static DateOnly EndOf(DateOnly date) =>
        new(date.Month >= 9 ? date.Year + 1 : date.Year, 8, 31);
}