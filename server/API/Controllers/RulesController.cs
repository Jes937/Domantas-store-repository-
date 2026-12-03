using Infrastructure;
using Infrastructure.DTOS;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("rules")]
[Authorize(Roles = "SystemOwner")]
public class RulesController : ControllerBase
{
    private readonly RuleParameterService _service;

    public RulesController(RuleParameterService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<List<RuleParameterDto>>> Get()
    {
        return Ok(await _service.GetAllAsync());
    }

    [HttpPost]
    public async Task<ActionResult<RuleVersionDto>> Create(
        [FromBody] RuleChangeRequest request)
    {
        var userId = User.Identity?.Name ?? "system";

        try
        {
            var result = await _service.CreateAsync(request, userId);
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
            await _service.DeleteScheduledAsync(id);
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }
}