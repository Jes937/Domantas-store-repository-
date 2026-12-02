using LinqToDB.Mapping;

namespace Infrastructure;

[Table("AuditLog")]
public class AuditLogDB
{
    [PrimaryKey] public string AuditId { get; set; } = null!;
    [Column] public DateTime Time { get; set; }
    [Column] public string UserId { get; set; } = null!;
    [Column] public string Action { get; set; } = null!;
    [Column] public string Details { get; set; } = null!;
}