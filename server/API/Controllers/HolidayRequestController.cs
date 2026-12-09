using System.Security.Claims;
using Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/holiday-requests")]
[Authorize]
public class HolidayRequestController(
    HolidayRequestService holidayRequestService,
    WorkScheduleService workScheduleService,
    AuditService auditService) : ControllerBase
{
    private string CurrentUserId => User.FindFirst(ClaimTypes.NameIdentifier)!.Value;

    [HttpPost]
    public async Task<ActionResult<HolidayRequestSummary>> Create(CreateHolidayRequest request)
    {
        try
        {
            var created = await holidayRequestService.CreateAsync(CurrentUserId, request);
            
            await auditService.LogAsync(CurrentUserId, "Applied for holiday",
                await auditService.DescribeRequestAsync(created.RequestId));
            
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

    [HttpGet("pending")]
    [Authorize(Roles = "Accountant")]
    public async Task<ActionResult<List<PendingRequest>>> GetPending()
    {
        return Ok(await holidayRequestService.GetPendingAsync());
    }

    [HttpPost("{id}/approve")]
    [Authorize(Roles = "Accountant")]
    public async Task<IActionResult> Approve(string id)
    {
        try
        {
            await holidayRequestService.ApproveAsync(id, CurrentUserId);
            
            await auditService.LogAsync(CurrentUserId, "Approved holiday",
                await auditService.DescribeRequestAsync(id));
            
            return NoContent();
        }
        catch (ArgumentException ex)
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
            await holidayRequestService.RejectAsync(id, CurrentUserId, request.Reason);
            
            await auditService.LogAsync(CurrentUserId, "Rejected holiday",
                $"{await auditService.DescribeRequestAsync(id)}. Reason: {request.Reason}");
            
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("mine")]
    public async Task<ActionResult<List<HolidayRequestSummary>>> GetMine()
    {
        return Ok(await holidayRequestService.GetOwnAsync(CurrentUserId));
    }
    
    [HttpGet("main-holiday")]
    public async Task<ActionResult<MainHolidayStatus>> GetMainHoliday()
    {
        return Ok(await holidayRequestService.GetMainHolidayAsync(CurrentUserId));
    }

    [HttpPost("{id}/cancel")]
    public async Task<IActionResult> Cancel(string id)
    {
        try
        {
            await holidayRequestService.CancelAsync(id, CurrentUserId);
            
            await auditService.LogAsync(CurrentUserId, "Cancelled holiday request",
                await auditService.DescribeRequestAsync(id));
            
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("approved")]
    [Authorize(Roles = "Accountant")]
    public async Task<ActionResult<List<PendingRequest>>> GetApproved()
    {
        return Ok(await holidayRequestService.GetApprovedAsync());
    }

    [HttpPost("{id}/cancel-approved")]
    [Authorize(Roles = "Accountant")]
    public async Task<IActionResult> CancelApproved(string id, RejectHolidayRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Reason))
            return BadRequest("Write a reason for cancelling the holiday");
        try
        {
            await holidayRequestService.CancelApprovedAsync(id);

            await auditService.LogAsync(CurrentUserId, "Cancelled approved holiday",
                $"{await auditService.DescribeRequestAsync(id)}. Reason: {request.Reason.Trim()}");
            
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }
    
    [HttpPost("{id}/request-cancel")]
    public async Task<IActionResult> RequestCancel(string id)
    {
        try
        {
            await holidayRequestService.RequestCancelAsync(id, CurrentUserId);

            await auditService.LogAsync(CurrentUserId, "Asked to cancel holiday",
                await auditService.DescribeRequestAsync(id));

            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return NotFound(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }
    
    [HttpPost("{id}/reject-cancel")]
    [Authorize(Roles = "Accountant")]
    public async Task<IActionResult> RejectCancel(string id, RejectHolidayRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Reason))
            return BadRequest("Write a reason for keeping the holiday");
        try
        {
            await holidayRequestService.RejectCancelAsync(id);

            await auditService.LogAsync(CurrentUserId, "Rejected cancel request",
                $"{await auditService.DescribeRequestAsync(id)}. Reason: {request.Reason.Trim()}");

            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("calendar")]
    public async Task<ActionResult<List<TeamCalendarEmployee>>> GetCalendar(
        [FromQuery] int year, [FromQuery] int month)
    {
        if (year < 2000 || year > 2100 || month < 1 || month > 12)
            return BadRequest("Invalid year or month.");

        return Ok(await workScheduleService.GetTeamCalendarAsync(year, month));
    }
}