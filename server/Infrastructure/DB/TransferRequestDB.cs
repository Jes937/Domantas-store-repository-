using Infrastructure.Enums;
using LinqToDB.Mapping;

namespace Infrastructure;

//Request to move unused holiday (max 1week) to next holiday period
[Table("TransferRequest")]
public sealed class TransferRequestDB
{
    [PrimaryKey] 
    public string RequestId { get; set; } = null!;
    
    [Column("UserId"), NotNull]
    public string UserId { get; set; } = null!;

    [Association(ThisKey = nameof(UserId), OtherKey = nameof(UserDB.UserId))]
    public UserDB User { get; set; } = null!;
    
    [Column("Hours"), NotNull]
    public decimal Hours { get; set; }
    
    [Column("Status"), NotNull]
    public RequestStatus Status { get; set; }
    
    [Column("Submitted"), NotNull]
    public DateTime Submitted { get; set; }
    
    [Column("DecidedBy"), Nullable]
    public string? DecidedBy { get; set; }
    
    [Column("Decided"), Nullable]
    public DateTime? Decided { get; set; }
    
    [Column("DecisionNote"), Nullable]
    public string? DecisionNote { get; set; }
}