using  System.ComponentModel.DataAnnotations;
using Infrastructure.Enums;

namespace Infrastructure;

//What the employee sends: how many hours to move to the next holiday period
public record CreateTransferRequest(
    [Required, Range(0.01, 100)] decimal Hours);
    
//What the employee sees about their own transfer requests
public record TransferRequestSummary(
    string RequestId,
    decimal Hours,
    RequestStatus Status,
    DateTime SubmittedOn,
    string? Reason = null);
    
//What the accountant sees in the list of transfers waiting for a decision
public record PendingTransfer(
    string RequestId,
    string UserName,
    decimal Hours,
    DateTime Submitted);   