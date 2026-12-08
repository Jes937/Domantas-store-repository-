
using Infrastructure;
using Infrastructure.DTOS;
using LinqToDB;
using LinqToDB.Async;
using Service.Holiday;

namespace Service;

public class RuleParameterService(UserDataBase db)
{
    private static DateOnly Today() =>
        DateOnly.FromDateTime(DateTime.Today);

    public async Task<RuleSet> LoadAsync()
    {
        var rows = await db.GetTable<RuleParameterDB>()
            .ToListAsync();

        return new RuleSet(rows);
    }

    public async Task<List<RuleParameterDto>> GetAllAsync()
    {
        var today = Today();

        var rows = await db.GetTable<RuleParameterDB>()
            .ToListAsync();
        
        var names = await db.GetTable<UserDB>().ToDictionaryAsync(u => u.UserId, u => u.UserName);

        return RuleCatalog.All.Select(def =>
        {
            var versions = rows
                .Where(r => r.RuleKey == def.Key)
                .OrderByDescending(r => r.EffectiveFrom)
                .ToList();

            var current = versions
                .FirstOrDefault(r => r.EffectiveFrom <= today);

            return new RuleParameterDto(
                def.Key,
                def.Label,
                def.Unit,
                current?.Value ?? def.InitialValue,
                versions.Select(r => new RuleVersionDto(
                    r.ParameterId,
                    r.Value,
                    r.EffectiveFrom,
                    r.CreatedAt,
                    names.GetValueOrDefault(r.CreatedBy, r.CreatedBy),
                    r.Note,
                    r.EffectiveFrom > today
                        ? "Scheduled"
                        : r.ParameterId == current?.ParameterId
                            ? "Current"
                            : "Past"
                )).ToList()
            );
        }).ToList();
    }

    public async Task EnsureDefaultsAsync()
    {
        var table = db.GetTable<RuleParameterDB>();

        foreach (var def in RuleCatalog.All)
        {
            var hasInitialValue = await table.AnyAsync(r =>
                r.RuleKey == def.Key &&
                r.EffectiveFrom <= RuleCatalog.Beginning);

            if (hasInitialValue)
                continue;

            await db.InsertAsync(new RuleParameterDB
            {
                ParameterId = Guid.NewGuid().ToString(),
                RuleKey = def.Key,
                Value = def.InitialValue,
                EffectiveFrom = RuleCatalog.Beginning,
                CreatedAt = DateTime.UtcNow,
                CreatedBy = "system",
                Note = "Initial value"
            });
        }
    }

    public async Task<RuleVersionDto> CreateAsync(
        RuleChangeRequest request,
        string userId)
    {
        var def = RuleCatalog.Find(request.RuleKey)
            ?? throw new ArgumentException(
                $"Unknown rule '{request.RuleKey}'.");

        if (request.Value < 0)
            throw new ArgumentException(
                "Value can't be negative.");

        if (def.Whole &&
            request.Value != decimal.Truncate(request.Value))
        {
            throw new ArgumentException(
                $"'{def.Label}' must be a whole number.");
        }

        if (request.EffectiveFrom <= Today())
        {
            throw new ArgumentException(
                "Effective-from must be a future date. " +
                "Values already in effect are locked.");
        }

        var table = db.GetTable<RuleParameterDB>();

        var row = await table.FirstOrDefaultAsync(r =>
            r.RuleKey == def.Key &&
            r.EffectiveFrom == request.EffectiveFrom);

        if (row is null)
        {
            row = new RuleParameterDB
            {
                ParameterId = Guid.NewGuid().ToString(),
                RuleKey = def.Key,
                EffectiveFrom = request.EffectiveFrom,
                Value = request.Value,
                CreatedAt = DateTime.UtcNow,
                CreatedBy = userId,
                Note = request.Note
            };

            await db.InsertAsync(row);
        }
        else
        {
            row.Value = request.Value;
            row.CreatedAt = DateTime.UtcNow;
            row.CreatedBy = userId;
            row.Note = request.Note;

            await db.UpdateAsync(row);
        }

        return new RuleVersionDto(
            row.ParameterId,
            row.Value,
            row.EffectiveFrom,
            row.CreatedAt,
            row.CreatedBy,
            row.Note,
            "Scheduled"
        );
    }
    
    public async Task<RuleParameterDB?> GetByIdAsync(string id) =>
        await db.GetTable<RuleParameterDB>().FirstOrDefaultAsync(r => r.ParameterId == id);

    public async Task DeleteScheduledAsync(string id)
    {
        var row = await db.GetTable<RuleParameterDB>()
            .FirstOrDefaultAsync(r => r.ParameterId == id)
            ?? throw new ArgumentException(
                "Rule value not found.");

        if (row.EffectiveFrom <= Today())
        {
            throw new ArgumentException(
                "This value is already in effect and can't be removed.");
        }

        await db.DeleteAsync(row);
    }
}
