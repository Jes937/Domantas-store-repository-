using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using API.Controllers;
using Infrastructure;
using Infrastructure.Enums;
using Service;

namespace Tests.Integration;

public class HolidayObstacleTests : IClassFixture<ApiFactory>
{
    private readonly HttpClient _client;

    public HolidayObstacleTests(ApiFactory factory)
    {
        _client = factory.CreateClient();
    }

    private async Task LoginAs(string email)
    {
        var response = await _client.PostAsJsonAsync("/api/Auth/Login",
            new LoginRequest(email, "Password123"));

        var body = await response.Content.ReadFromJsonAsync<LoginResponse>();
        _client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", body!.Token);
    }

    [Fact]
    public async Task ObstacleClaim_CanBeSubmittedAndApproved()
    {
        var monday = DateOnly.FromDateTime(DateTime.Today).AddDays(35);
        while (monday.DayOfWeek != DayOfWeek.Monday)
            monday = monday.AddDays(1);

        await LoginAs("employee@businessesbjerg.com");
        var holidayResponse = await _client.PostAsJsonAsync("/api/holiday-requests",
            new CreateHolidayRequest(monday, monday.AddDays(13), HolidayAccount.Week1To5));
        Assert.Equal(HttpStatusCode.OK, holidayResponse.StatusCode);
        var holiday = await holidayResponse.Content.ReadFromJsonAsync<HolidayRequestSummary>();

        await LoginAs("accountant@businessesbjerg.com");
        var approveHoliday = await _client.PostAsync($"/api/holiday-requests/{holiday!.RequestId}/approve", null);
        Assert.Equal(HttpStatusCode.NoContent, approveHoliday.StatusCode);

        await LoginAs("employee@businessesbjerg.com");
        var balanceBeforeObstacle = await _client.GetFromJsonAsync<List<AccountBalance>>("/api/balance");
        var hoursBeforeObstacle = balanceBeforeObstacle!.Single(x => x.Account == HolidayAccount.Week1To5).Hours;
        var claimResponse = await _client.PostAsJsonAsync("/api/holiday-obstacles",
            new CreateHolidayObstacleRequest(holiday.RequestId, HolidayObstacleEnum.Illness, monday, monday.AddDays(7)));
        Assert.Equal(HttpStatusCode.OK, claimResponse.StatusCode);
        var claim = await claimResponse.Content.ReadFromJsonAsync<HolidayObstacleSummary>();
        Assert.Equal(RequestStatus.Pending, claim!.Status);

        await LoginAs("accountant@businessesbjerg.com");
        var pending = await _client.GetFromJsonAsync<List<PendingHolidayObstacle>>("/api/holiday-obstacles/pending");
        Assert.Contains(pending!, x => x.HolidayObstacleId == claim.HolidayObstacleId);

        var approveClaim = await _client.PostAsync($"/api/holiday-obstacles/{claim.HolidayObstacleId}/approve", null);
        Assert.Equal(HttpStatusCode.NoContent, approveClaim.StatusCode);
        var approveClaimAgain = await _client.PostAsync($"/api/holiday-obstacles/{claim.HolidayObstacleId}/approve", null);
        Assert.Equal(HttpStatusCode.BadRequest, approveClaimAgain.StatusCode);

        await LoginAs("employee@businessesbjerg.com");
        var mine = await _client.GetFromJsonAsync<List<HolidayObstacleSummary>>("/api/holiday-obstacles/mine");
        Assert.Contains(mine!, x => x.HolidayObstacleId == claim.HolidayObstacleId && x.Status == RequestStatus.Approved);
        var balanceAfterObstacle = await _client.GetFromJsonAsync<List<AccountBalance>>("/api/balance");
        Assert.Equal(7.5m, balanceAfterObstacle!.Single(x => x.Account == HolidayAccount.Week1To5).Hours - hoursBeforeObstacle);
    }

    [Fact]
    public async Task ObstacleClaim_RequiresAnApprovedHolidayOwnedByEmployee()
    {
        await LoginAs("employee@businessesbjerg.com");

        var response = await _client.PostAsJsonAsync("/api/holiday-obstacles",
            new CreateHolidayObstacleRequest(Guid.NewGuid().ToString(), HolidayObstacleEnum.Illness,
                DateOnly.FromDateTime(DateTime.Today), DateOnly.FromDateTime(DateTime.Today)));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}