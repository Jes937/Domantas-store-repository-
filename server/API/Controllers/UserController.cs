using Infrastructure;
using Infrastructure.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UserController(UserService userService, AuditService auditService) : ControllerBase
{
    // Role of the logged-in user from JWT token
    private Roles CurrentRole =>
        Enum.TryParse<Roles>(
            User.FindFirst("role")?.Value,
            true,
            out var role)
            ? role
            : Roles.Employee;

    // Admin can manage everyone
    private bool CanManage(Roles targetRole) =>
        CurrentRole == Roles.SystemOwner;
    
    private string CurrentUserId => User.FindFirst(ClaimTypes.NameIdentifier)!.Value;

    [HttpPost]
    [Authorize(Roles = "SystemOwner")]
    public async Task<ActionResult<UserSummary>> Create([FromBody] CreateUserRequest request)
    {
        if (!CanManage(request.Role))
            return Forbid();

        try
        {
            var user = await userService.CreateuserAsync(
                request.UserName,
                request.Password,
                request.Email,
                request.Role);
            
            await auditService.LogAsync(CurrentUserId, "Created user", $"{user.Email} ({user.Role})");
            
            return Ok(user);
        }
        catch (ArgumentException ex)
        {
            //e.g. password too short
            return BadRequest(ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            //e.g. there is already an accountant, or email in use
            return Conflict(ex.Message);
        }
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "SystemOwner")]
    public async Task<IActionResult> Delete(string id)
    {
        var target = await userService.GetUserAsync(id);
        if (target is null)
            return NotFound();
        
        if (id == CurrentUserId)
            return BadRequest("You can't deactivate your own account.");

        if (!CanManage(target.Role))
            return Forbid();

        await userService.DeleteUserAsync(id);
        await auditService.LogAsync(CurrentUserId, "Deactivated user", target.Email);
        return NoContent();

    }
    [HttpPost("{id}/activate")]
    [Authorize(Roles = "SystemOwner")]
    public async Task<IActionResult> Activate(string id)
    {
        var target = await userService.GetUserAsync(id);
        if (target is null)
            return NotFound();

        if (!CanManage(target.Role))
            return Forbid();

        try
        {
            if (!await userService.ActivateUserAsync(id))
                return BadRequest("This user is already active.");
        }
        catch (InvalidOperationException ex)
        {
            // e.g. there is already an active accountant
            return Conflict(ex.Message);
        }

        await auditService.LogAsync(CurrentUserId, "Activated user", target.Email);
        return NoContent();
    }
    
    // UPDATE 
    [HttpPut("{id}")]
    [Authorize(Roles = "SystemOwner")]
    public async Task<IActionResult> Update(
        string id,
        string userName,
        Roles role)
    {
        var target = await userService.GetUserAsync(id);
        if (target is null)
            return NotFound();
        
        if (id == CurrentUserId && role != target.Role)
            return BadRequest("You can't change your own role.");

        // Check both the current role and the new role
        if (!CanManage(target.Role) || !CanManage(role))
            return Forbid();

        try
        {
            var updated = await userService.UpdateUserAsync(id, userName, role);

            if (!updated)
                return NotFound();
            
            await auditService.LogAsync(CurrentUserId, "Updated user",
                $"{target.Email}: {target.UserName} → {userName}, {target.Role} → {role}");
        }
        catch (InvalidOperationException ex)
        {
            // e.g. there is already an accountant
            return Conflict(ex.Message);
        }

        return NoContent();
    }
    
    // READ all
    [HttpGet]
    [Authorize(Roles = "Accountant,SystemOwner")]
    public async Task<ActionResult<List<UserSummary>>> GetAll()
    {
        var users = await userService.GetAllUsersAsync();
        return Ok(users);
    }
}
