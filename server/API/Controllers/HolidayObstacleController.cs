using System.Security.Claims;
using Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/holiday-obstacles")]
[Authorize]
public class HolidayObstacleController(
    HolidayObstacleService holidayObstacleService,
    AuditService auditService) : ControllerBase
{
    private string CurrentUserId => User.FindFirst(ClaimTypes.NameIdentifier)!.Value;

    [HttpPost]
    public async Task<ActionResult<HolidayObstacleSummary>> Create(CreateHolidayObstacleRequest request)
    {
        try
        {
            var created = await holidayObstacleService.CreateAsync(CurrentUserId, request);
            await auditService.LogAsync(CurrentUserId, "Applied for holiday obstacle",
                $"Claim {created.HolidayObstacleId} for holiday request {created.HolidayRequestId}: " +
                $"{created.Type}, {created.StartDate:yyyy-MM-dd} - {created.EndDate:yyyy-MM-dd}");
            return Ok(created);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("mine")]
    public async Task<ActionResult<List<HolidayObstacleSummary>>> GetMine()
    {
        return Ok(await holidayObstacleService.GetMineAsync(CurrentUserId));
    }

    [HttpGet("pending")]
    [Authorize(Roles = "Accountant")]
    public async Task<ActionResult<List<PendingHolidayObstacle>>> GetPending()
    {
        return Ok(await holidayObstacleService.GetPendingAsync());
    }

    [HttpGet("all")]
    [Authorize(Roles = "Accountant")]
    public async Task<ActionResult<List<HolidayObstacleSummary>>> GetAll()
    {
        return Ok(await holidayObstacleService.GetAllAsync());
    }

    [HttpPost("{id}/approve")]
    [Authorize(Roles = "Accountant")]
    public async Task<IActionResult> Approve(string id)
    {
        try
        {
            var replacementHours = await holidayObstacleService.ApproveAsync(id, CurrentUserId);
            await auditService.LogAsync(CurrentUserId, "Approved holiday obstacle",
                $"Claim {id}. Replacement hours: {replacementHours:0.##}");
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost("{id}/reject")]
    [Authorize(Roles = "Accountant")]
    public async Task<IActionResult> Reject(string id, RejectHolidayRequest request)
    {
        try
        {
            await holidayObstacleService.RejectAsync(id, CurrentUserId, request.Reason);
            await auditService.LogAsync(CurrentUserId, "Rejected holiday obstacle",
                $"Claim {id}. Reason: {request.Reason.Trim()}");
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }
}