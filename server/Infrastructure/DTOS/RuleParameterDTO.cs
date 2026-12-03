namespace Infrastructure.DTOS;

public record RuleChangeRequest(string RuleKey, decimal Value, DateOnly EffectiveFrom, string? Note);

public record RuleVersionDto(
    string Id,
    decimal Value,
    DateOnly EffectiveFrom,
    DateTime CreatedAt,
    string CreatedBy,
    string? Note,
    string Status);

public record RuleParameterDto(
    string Key,
    string Label,
    string Unit,
    decimal CurrentValue,
    List<RuleVersionDto> Versions);