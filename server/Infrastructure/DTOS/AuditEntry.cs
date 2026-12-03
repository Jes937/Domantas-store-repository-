namespace Infrastructure.DTOS;

public record AuditEntry(DateTime Time, string UserName, string Action, string Details);