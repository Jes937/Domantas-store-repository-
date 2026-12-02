using Infrastructure;
using Infrastructure.DTOS;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/audit-log")]
[Authorize(Roles = "Accountant,SystemOwner")]
public class AuditController(AuditService auditService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<AuditEntry>>> Get() =>
        Ok(await auditService.GetLatestAsync());
}