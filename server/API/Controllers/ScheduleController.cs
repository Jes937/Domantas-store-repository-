using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/users/{userId}/schedule")]
[Authorize]
public class ScheduleController : ControllerBase
{
    private readonly WorkScheduleService _scheduleService;
    private readonly UserService _userService;
    private readonly AuditService _auditService;
    private readonly ScheduleChangeService _scheduleChangeService;


    public ScheduleController(WorkScheduleService scheduleService, UserService userService, AuditService auditService, ScheduleChangeService scheduleChangeService)
    {
        _scheduleService = scheduleService;
        _userService = userService;
        _auditService = auditService;
        _scheduleChangeService = scheduleChangeService;
    }
    
    private string CurrentUserId => User.FindFirst(ClaimTypes.NameIdentifier)!.Value;

    private bool CanSee(string userId) =>
        User.IsInRole("Accountant") || User.IsInRole("SystemOwner")
        || User.FindFirst(ClaimTypes.NameIdentifier)?.Value == userId;

    // Schedule for a given date
    [HttpGet]
    public async Task<ActionResult<ScheduleVersion>> Get(string userId, DateOnly? date)
    {
        if (!CanSee(userId))
            return Forbid();

        var user = await _userService.GetUserAsync(userId);
        if (user is null)
            return NotFound();

        var day = date ?? DateOnly.FromDateTime(DateTime.Today);
        var schedule = await _scheduleService.GetScheduleAsync(userId, day);

        return Ok(schedule);
    }

    // All saved versions
    [HttpGet("history")]
    public async Task<ActionResult<List<ScheduleVersion>>> GetHistory(string userId)
    {
        if (!CanSee(userId))
            return Forbid();

        var user = await _userService.GetUserAsync(userId);
        if (user is null)
            return NotFound();

        var history = await _scheduleService.GetHistoryAsync(userId);

        return Ok(history);
    }

    // Save a new version with start and end times per weekday
    [HttpPut("{effectiveFrom}")]
    [Authorize(Roles = "Accountant,SystemOwner")]
    public async Task<IActionResult> Save(string userId, DateOnly effectiveFrom, ScheduleTimes times)
    {
        var user = await _userService.GetUserAsync(userId);
        if (user is null)
            return NotFound();

        try
        {
            await _scheduleService.SaveAsync(userId, effectiveFrom, times);
            
            await _auditService.LogAsync(CurrentUserId, "Saved work schedule",
                $"{user.Email} from {effectiveFrom:yyyy-MM-dd}");
            
            var today = DateOnly.FromDateTime(DateTime.Today);
            if (effectiveFrom <= today)
                await _scheduleChangeService.ConvertDueAsync(today, userId);
        }
        catch (ArgumentException ex)
        {
            // Bad times, for example a missing end or an end before the start
            return BadRequest(ex.Message);
        }

        return NoContent();
    }

    // Delete a week
    [HttpDelete("{effectiveFrom}")]
    [Authorize(Roles = "Accountant,SystemOwner")]
    public async Task<IActionResult> Delete(string userId, DateOnly effectiveFrom)
    {
        var user = await _userService.GetUserAsync(userId);
        if (user is null)
            return NotFound();
        
        try
        {
            var deleted = await _scheduleService.DeleteAsync(userId, effectiveFrom);

            if (!deleted)
                return NotFound();

            await _auditService.LogAsync(CurrentUserId, "Deleted work schedule",
                $"{user.Email} version from {effectiveFrom:yyyy-MM-dd}");
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
        return NoContent();
    }
}