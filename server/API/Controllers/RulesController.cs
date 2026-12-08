using System.Security.Claims;
using Infrastructure;
using Infrastructure.DTOS;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/rules")]
[Authorize(Roles = "SystemOwner")]
public class RulesController : ControllerBase
{
    private readonly RuleParameterService _service;
    private readonly AuditService _auditService;

    public RulesController(RuleParameterService service, AuditService auditService)
    {
        _service = service;
        _auditService = auditService;
    }

    private string CurrentUserId => User.FindFirst(ClaimTypes.NameIdentifier)!.Value;

    [HttpGet]
    public async Task<ActionResult<List<RuleParameterDto>>> Get()
    {
        return Ok(await _service.GetAllAsync());
    }

    [HttpPost]
    public async Task<ActionResult<RuleVersionDto>> Create(
        [FromBody] RuleChangeRequest request)
    {
        try
        {
            var result = await _service.CreateAsync(request, CurrentUserId);
            
            await _auditService.LogAsync(CurrentUserId, "Changed rule",
                $"{request.RuleKey}: {request.Value} from {request.EffectiveFrom:yyyy-MM-dd}");
            
            return Ok(result);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        try
        {
            var rule = await _service.GetByIdAsync(id);
            
            await _service.DeleteScheduledAsync(id);

            await _auditService.LogAsync(CurrentUserId, "Deleted planned rule change",
                rule == null ? id : $"{rule.RuleKey}: {rule.Value} from {rule.EffectiveFrom:yyyy-MM-dd}");
            
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }
}