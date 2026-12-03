using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using API.Controllers;
using Infrastructure;
using Infrastructure.Enums;
using Service;

namespace Tests.Integration;

public class TransferTests : IClassFixture<ApiFactory>
{
    private readonly HttpClient _client;

    public TransferTests(ApiFactory factory)
    {
        _client = factory.CreateClient();
    }

    private async Task LoginAs(string email)
    {
        var response = await _client.PostAsJsonAsync("/api/Auth/Login", new LoginRequest(email, "Password123"));
        var body = await response.Content.ReadFromJsonAsync<LoginResponse>();
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body!.Token);
    }

    // Free hours in weeks 1-5 for whoever is logged in
    private async Task<decimal> FreeWeeks1To5()
    {
        var balance = await _client.GetFromJsonAsync<List<AccountBalance>>("/api/balance");
        return balance!.First(b => b.Account == HolidayAccount.Week1To5).Hours;
    }

    [Fact]
    public async Task Transfer_ApprovedByAccountant_IsApprovedAndKeepsBalance()
    {
        // Employee asks to transfer one day (7.5 hours)
        await LoginAs("employee@businessesbjerg.com");
        var created = await _client.PostAsJsonAsync("/api/transfers", new CreateTransferRequest(7.5m));
        Assert.Equal(HttpStatusCode.OK, created.StatusCode);
        var transfer = await created.Content.ReadFromJsonAsync<TransferRequestSummary>();
        var balanceBefore = await FreeWeeks1To5();

        // Accountant approves it
        await LoginAs("accountant@businessesbjerg.com");
        var approved = await _client.PostAsync($"/api/transfers/{transfer!.RequestId}/approve", null);
        Assert.Equal(HttpStatusCode.NoContent, approved.StatusCode);

        // Employee sees it as approved, and no hours were lost
        await LoginAs("employee@businessesbjerg.com");
        var mine = await _client.GetFromJsonAsync<List<TransferRequestSummary>>("/api/transfers/mine");
        Assert.Equal(RequestStatus.Approved, mine!.First(t => t.RequestId == transfer.RequestId).Status);
        Assert.Equal(balanceBefore, await FreeWeeks1To5());
    }

    [Fact]
    public async Task Approve_AsEmployee_Returns403()
    {
        await LoginAs("employee@businessesbjerg.com");

        var response = await _client.PostAsync($"/api/transfers/{Guid.NewGuid()}/approve", null);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Create_MoreThanOneWeek_Returns400()
    {
        await LoginAs("employee@businessesbjerg.com");

        var response = await _client.PostAsJsonAsync("/api/transfers", new CreateTransferRequest(100m));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}