using System.Security.Claims;
using Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/transfers")]
[Authorize]

public class TransferController(TransferService transferService, AuditService auditService) : ControllerBase
{
    // The logged-in user's id, read from the token
    private string CurrentUserId => User.FindFirst(ClaimTypes.NameIdentifier)!.Value;
    
    // Employee: ask to move holiday to the next period
    [HttpPost]
    public async Task<ActionResult<TransferRequestSummary>> Create(CreateTransferRequest request)
    {
        try
        {
            var created = await transferService.CreateAsync(CurrentUserId, request);
            
            await auditService.LogAsync(CurrentUserId, "Requested transfer",
                await auditService.DescribeTransferAsync(created.RequestId));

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
    
    // Employee: my own transfer request
    [HttpGet("mine")]
    public async Task<ActionResult<List<TransferRequestSummary>>> GetMine()
    {
        return Ok(await transferService.GetMineAsync(CurrentUserId));
    }
    
    //Accountant: transfers waiting for a decision
    [HttpGet("pending")]
    [Authorize(Roles = "Accountant")]
    public async Task<ActionResult<List<PendingTransfer>>> GetPending()
    {
        return Ok(await transferService.GetPendingAsync());
    }
    
    //Accountant: approve- the hours move to the next period
    [HttpPost("{id}/approve")]
    [Authorize(Roles = "Accountant")]
    public async Task<IActionResult> Approve(string id)
    {
        try
        {
            await transferService.ApproveAsync(id, CurrentUserId);
            
            await auditService.LogAsync(CurrentUserId, "Approved transfer",
                await auditService.DescribeTransferAsync(id));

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
    
    // Accountant: reject with a reason
    [HttpPost("{id}/reject")]
    [Authorize(Roles = "Accountant")]
    public async Task<IActionResult> Reject(string id, RejectHolidayRequest request)
    {
        try
        {
            await transferService.RejectAsync(id, CurrentUserId, request.Reason);
            
            await auditService.LogAsync(CurrentUserId, "Rejected transfer",
                $"{await auditService.DescribeTransferAsync(id)}. Reason: {request.Reason}");
            
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }
}