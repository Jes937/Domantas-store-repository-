using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/balance")]
[Authorize]
public class BalanceController(BalanceService balanceService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<AccountBalance>>> Get(DateOnly? date)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
        return Ok(await balanceService.GetAsync(userId, date));
    }

    [HttpGet("all")]
    [Authorize(Roles = "Accountant,SystemOwner")]
    public async Task<ActionResult<List<EmployeeBalance>>> GetAll()
    {
        return Ok(await balanceService.GetAllAsync());
    }
}