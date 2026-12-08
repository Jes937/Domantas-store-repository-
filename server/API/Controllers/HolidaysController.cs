using System.Security.Claims;
using Infrastructure;
using Infrastructure.DTOS;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/holidays")]
[Authorize]
public class HolidaysController(HolidaysService holidaysService, AuditService auditService) : ControllerBase
{
   private string CurrentUserId => User.FindFirst(ClaimTypes.NameIdentifier)!.Value;

    [HttpPost]
    [Authorize(Roles = "SystemOwner")]
    public async Task<ActionResult<HolidaysDB>> create([FromBody] CreateHolidaysRequest request)
    {
        try
        {
            var holidays = await holidaysService.CreateHolidays(
                request.Name,
                request.date);
            
            await auditService.LogAsync(CurrentUserId, "Created holiday",
            $"{holidays.HolidayDate:yyyy-MM-dd} {holidays.HolidayName}");
            
            return Ok(holidays);
        }
        catch (ArgumentException e)
        {
            return BadRequest(e.Message);
        }
    }
    
    [HttpDelete("{id}")]
    [Authorize(Roles = "SystemOwner")]
    public async Task<IActionResult> Delete(string id)
    {
        try
        {
            var holiday = await holidaysService.DeleteHoliday(id);

            await auditService.LogAsync(CurrentUserId, "Deleted holiday",
                $"{holiday.HolidayDate:yyyy-MM-dd} {holiday.HolidayName}");

            return NoContent();
        }
        catch (ArgumentException e)
        {
            return BadRequest(e.Message);
        }
    }

    [HttpGet]
    [Authorize(Roles = "SystemOwner")]
    public async Task<ActionResult<List<HolidaysDB>>> GetHolidays()
    {
        var holidays = await holidaysService.GetHolidays();
        return Ok(holidays);
    }

    [HttpGet("Range")]
    [Authorize(Roles = "SystemOwner")]
    public async Task<ActionResult<List<HolidaysDB>>> GetHolidaysInRange( DateOnly from, DateOnly to)
    {
        var holidays = await holidaysService.GetHolidaysInRange(from, to);
        return Ok(holidays);
    }
}