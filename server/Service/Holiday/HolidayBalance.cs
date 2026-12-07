using Infrastructure;
using Infrastructure.Enums;

namespace Service.Holiday;

public static class HolidayBalance
{
    public static decimal Available(
        HolidayAccount account,
        IEnumerable<LedgerEntriesDB> entries,
        IEnumerable<HolidayRequestDB> requests,
        RuleSet rules,
        DateOnly? onDate = null)
    {
        var mine = entries.Where(e => e.Account == account).ToList();

        var earned = mine.Where(e => IsEarned(e) 
                                     && (onDate == null || HolidayExpiry.UsableFrom(account, e.EntryDate, rules) <= onDate)).ToList();

        var used = -mine.Where(e => !IsEarned(e)).Sum(e => e.Hours)
                   + requests.Where(r => r.Account == account && r.Status == RequestStatus.Pending).Sum(r => r.Hours);

        var expired = onDate == null ? 0 : earned.Where(e => e.ExpiresOn < onDate).Sum(e => e.Hours);

        return earned.Sum(e => e.Hours) - used - Math.Max(0, expired - used);
    }
    
    // Earned monthly accrual, or hours put back by an approved transfer
    public static bool IsEarned(LedgerEntriesDB e) => 
        e.EntryType == LedgerEntryType.Accrual
        || e.EntryType == LedgerEntryType.Conversion
        || (e.EntryType == LedgerEntryType.Transfer && e.Hours > 0);
}