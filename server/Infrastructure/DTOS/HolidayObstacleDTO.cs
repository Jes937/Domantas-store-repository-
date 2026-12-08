using System.ComponentModel.DataAnnotations;
using Infrastructure.Enums;

namespace Infrastructure;

public record CreateHolidayObstacleRequest(
    [Required] string HolidayRequestId,
    [Required] HolidayObstacleEnum Type,
    [Required] DateOnly StartDate,
    [Required] DateOnly EndDate);

public record HolidayObstacleSummary(
    string HolidayObstacleId,
    string HolidayRequestId,
    HolidayObstacleEnum Type,
    DateOnly StartDate,
    DateOnly EndDate,
    RequestStatus Status,
    DateTime Submitted,
    string? DecisionNote = null);

public record PendingHolidayObstacle(
    string HolidayObstacleId,
    string UserName,
    string HolidayRequestId,
    DateOnly HolidayStartDate,
    DateOnly HolidayEndDate,
    HolidayObstacleEnum Type,
    DateOnly StartDate,
    DateOnly EndDate,
    DateTime Submitted);