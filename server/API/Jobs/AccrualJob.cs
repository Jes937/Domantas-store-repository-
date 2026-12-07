using Service;

namespace API.Jobs;

public class AccrualJob(IServiceScopeFactory scopes, ILogger<AccrualJob> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromDays(1));

        do
        {
            try
            {
                using var scope = scopes.CreateScope();
                var today = DateOnly.FromDateTime(DateTime.Today);
                
                var accrual = scope.ServiceProvider.GetRequiredService<AccrualService>();
                await accrual.EarnForMonthAsync(today.AddMonths(-1));
                
                var scheduleChange = scope.ServiceProvider.GetRequiredService<ScheduleChangeService>();
                await scheduleChange.ConvertDueAsync(today);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Holiday accrual failed");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}