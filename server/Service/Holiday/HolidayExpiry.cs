using Infrastructure.Enums;

namespace Service.Holiday;

public class HolidayExpiry
{
    public static DateOnly ExpiresOn(HolidayAccount account, DateOnly earnedOn, RuleSet rules)
    {
        if (account == HolidayAccount.Week6)
        {
            var years = rules.GetInt(RuleKeys.Week6ExpiryYearsAfter, earnedOn);
            return new DateOnly(earnedOn.Year + years, 4, 30);
        }

        var months = rules.GetInt(RuleKeys.Week1To5ExpiryMonthsAfterYearEnd, earnedOn);

        return HolidayYear.EndOf(earnedOn).AddMonths(months);
    }

    public static DateOnly UsableFrom(HolidayAccount account, DateOnly earnedOn, RuleSet rules)
    {
        if (account == HolidayAccount.Week6)
        {
            var years = rules.GetInt(RuleKeys.Week6UsableFromYearsAfter, earnedOn);
            return new DateOnly(earnedOn.Year + years, 5, 1);
        }

        return earnedOn;
    }
}