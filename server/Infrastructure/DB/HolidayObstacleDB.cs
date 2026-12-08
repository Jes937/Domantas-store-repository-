using Infrastructure.Enums;
using LinqToDB.Mapping;

namespace Infrastructure;

[Table("HolidayObstacleDB")]
public class HolidayObstacleDB
{
    [PrimaryKey]
    public string HolidayObstacleId { get; set; } = null!;
    [Column("UserId"), NotNull]
    public string UserId { get; set; } = null!;
    [Association(ThisKey = nameof(UserId), OtherKey = nameof(UserDB.UserId))]
    public UserDB User { get; set; } = null!;
    [Column("HolidayRequestId"), NotNull]
    public string HolidayRequestId { get; set; } = null!;
    [Association(ThisKey = nameof(HolidayRequestId), OtherKey = nameof(HolidayRequestDB.RequestId))]
    public HolidayRequestDB HolidayRequest { get; set; } = null!;
    [Column ("Type"), NotNull]
    public HolidayObstacleEnum Type { get; set; }
    [Column ("StartDate"), NotNull]
    public DateOnly StartDate { get; set; }
    [Column ("EndDate"), NotNull]
    public DateOnly EndDate { get; set; }
    [Column ("Status"), NotNull]
    public RequestStatus Status { get; set; }
    [Column ("Submitted"), NotNull]
    public DateTime Submitted { get; set; }
    [Column ("DecidedBy"), Nullable]
    public string? DecidedBy { get; set; }
    [Column ("Decided"), Nullable]
    public DateTime? Decided { get; set; }
    [Column ("DecisionNote"), Nullable]
    public string? DecisionNote { get; set; }
}