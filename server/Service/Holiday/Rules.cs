
using Infrastructure;

namespace Service.Holiday;

public static class RuleKeys
{
    public const string Week1To5WeeksPerYear =
        nameof(Week1To5WeeksPerYear);

    public const string Week6WeeksPerYear =
        nameof(Week6WeeksPerYear);

    public const string Week1To5ExpiryMonthsAfterYearEnd =
        nameof(Week1To5ExpiryMonthsAfterYearEnd);

    public const string Week6UsableFromYearsAfter =
        nameof(Week6UsableFromYearsAfter);

    public const string Week6ExpiryYearsAfter =
        nameof(Week6ExpiryYearsAfter);

    public const string NoticeMonthsMainHoliday =
        nameof(NoticeMonthsMainHoliday);

    public const string NoticeMonthsOtherHoliday =
        nameof(NoticeMonthsOtherHoliday);
}

public record RuleDefinition(
    string Key,
    string Label,
    string Unit,
    decimal InitialValue,
    bool Whole = false
);

public static class RuleCatalog
{
    public static readonly DateOnly Beginning =
        new(2000, 1, 1);

    public static readonly IReadOnlyList<RuleDefinition> All =
    [
        new(RuleKeys.Week1To5WeeksPerYear,
            "Holiday earned per year, weeks 1-5",
            "weeks", 5m),

        new(RuleKeys.Week6WeeksPerYear,
            "Holiday earned per year, week 6",
            "weeks", 1m),

        new(RuleKeys.Week1To5ExpiryMonthsAfterYearEnd,
            "Weeks 1-5 expire this long after the holiday year ends",
            "months", 4m, true),

        new(RuleKeys.Week6UsableFromYearsAfter,
            "Week 6 usable from 1 May, years after earned",
            "years", 1m, true),

        new(RuleKeys.Week6ExpiryYearsAfter,
            "Week 6 expires 30 April, years after earned",
            "years", 2m, true),

        new(RuleKeys.NoticeMonthsMainHoliday,
            "Notice for main holiday",
            "months", 3m, true),

        new(RuleKeys.NoticeMonthsOtherHoliday,
            "Notice for other holiday",
            "months", 1m, true)
    ];

    public static RuleDefinition? Find(string key) =>
        All.FirstOrDefault(d => d.Key == key);
}

public sealed class RuleSet
{
    private readonly Dictionary<string, RuleParameterDB[]> _byKey;

    public RuleSet(IEnumerable<RuleParameterDB> versions)
    {
        _byKey = versions
            .GroupBy(v => v.RuleKey)
            .ToDictionary(
                g => g.Key,
                g => g.OrderBy(v => v.EffectiveFrom).ToArray()
            );
    }

    public decimal Get(string key, DateOnly onDate)
    {
        var match = _byKey
            .GetValueOrDefault(key)?
            .LastOrDefault(v => v.EffectiveFrom <= onDate);

        return match?.Value
            ?? RuleCatalog.Find(key)?.InitialValue
            ?? throw new InvalidOperationException($"Unknown rule '{key}'.");
    }

    public int GetInt(string key, DateOnly onDate) =>
        decimal.ToInt32(Get(key, onDate));
}
