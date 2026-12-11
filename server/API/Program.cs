using Infrastructure;
using Infrastructure.Enums;
using LinqToDB;
using LinqToDB.Data;
using Security.Services.Security;
using Service;
using LoginApi.Services;
using API.Jobs;

var builder = WebApplication.CreateBuilder(args);

// Database
DataOptions dbOptions;
if (builder.Configuration["DB"] != null)
{
    dbOptions = new DataOptions().UsePostgreSQL(builder.Configuration["DB"]);
}
else
{
    dbOptions = new DataOptions().UseSQLite(
        builder.Configuration["DB"] ?? "Data Source=holiday.db");
}


builder.Services.AddSingleton(new DataOptions<UserDataBase>(dbOptions));
builder.Services.AddScoped<UserDataBase>();
builder.Services.AddScoped<DataConnection>(sp => sp.GetRequiredService<UserDataBase>());

// Services
builder.Services.AddScoped<Argon2PasswordHasher>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<TokenServices>();
builder.Services.AddScoped<UserService>();
builder.Services.AddScoped<AuditService>();
builder.Services.AddScoped<WorkScheduleService>();
builder.Services.AddScoped<ScheduleChangeService>();
builder.Services.AddScoped<HolidayRequestService>();
builder.Services.AddScoped<HolidayObstacleService>();
builder.Services.AddScoped<HolidaysService>();
builder.Services.AddScoped<AccrualService>();
builder.Services.AddScoped<BalanceService>();
builder.Services.AddScoped<TransferService>();
builder.Services.AddScoped<RuleParameterService>();
builder.Services.AddHostedService<AccrualJob>();

// Authentication (JWT)
builder.Services.AddAuthentication("Bearer").AddJwtBearer(o =>
{
    o.MapInboundClaims = false;
    o.TokenValidationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
    {
        ValidateIssuer = false,
        ValidateAudience = false,
        IssuerSigningKey = new Microsoft.IdentityModel.Tokens.SymmetricSecurityKey(
            System.Text.Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!)),
        RoleClaimType = "role"
    };
});
builder.Services.AddAuthorization();

// Enable controllers
builder.Services.AddControllers();

// Swagger documentation
builder.Services.AddOpenApiDocument(config =>
{
    config.Title = "Business Esbjerg Holiday API";
    config.AddSecurity("JWT", Enumerable.Empty<string>(), new NSwag.OpenApiSecurityScheme
    {
        Type = NSwag.OpenApiSecuritySchemeType.ApiKey,
        Name = "Authorization",
        In = NSwag.OpenApiSecurityApiKeyLocation.Header,
        Description = "Type: Bearer {token}"
    });
    config.OperationProcessors.Add(
        new NSwag.Generation.Processors.Security.AspNetCoreOperationSecurityScopeProcessor("JWT"));
});

// Allow the React client to call the API
var clientOrigin = builder.Configuration["ClientOrigin"] ?? "http://localhost:3000";
builder.Services.AddCors(corsOptions =>
{
    corsOptions.AddDefaultPolicy(policy =>
        policy.WithOrigins(clientOrigin)
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

// Create the tables on startup
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<UserDataBase>();
    Seeder.Seed(db);

    // Rule values must exist before anything calculates holiday (the accrual below reads them)
    await scope.ServiceProvider.GetRequiredService<RuleParameterService>().EnsureDefaultsAsync();

    // Development only: one test user of each role, so there is someone to log in as
    if (app.Environment.IsDevelopment() && !db.GetTable<UserDB>().Any())
    {
        var hasher = scope.ServiceProvider.GetRequiredService<Argon2PasswordHasher>();

        var testUsers = new[]
        {
            ("Test Employee", "employee@businessesbjerg.com", Roles.Employee),
            ("Test Accountant", "accountant@businessesbjerg.com", Roles.Accountant),
            ("Test System Owner", "owner@businessesbjerg.com", Roles.SystemOwner),
        };

        var today = DateOnly.FromDateTime(DateTime.Today);
        var holidayYearStart = today.Month >= 9 ? today.Year : today.Year - 1;
        var startDate = new DateOnly(holidayYearStart - 1, 9, 1);

        foreach (var (name, email, role) in testUsers)
        {
            var userId = Guid.NewGuid().ToString();

            db.Insert(new UserDB
            {
                UserId = userId,
                UserName = name,
                Email = email,
                Password = hasher.HashAndSaltPassword("Password123"),
                Role = role,
                IsActive = true,
                StartDate = startDate
            });

            // Work schedule, so accrual and holiday requests have hours to work with
    db.Insert(new DatesDB
    {
        UserId = userId,
        EffectiveFrom = startDate,
        MondayStart = "08:00",    MondayEnd = "15:30",
        TuesdayStart = "08:00",   TuesdayEnd = "15:30",
        WednesdayStart = "08:00", WednesdayEnd = "15:30",
        ThursdayStart = "08:00",  ThursdayEnd = "15:30",
        FridayStart = "08:00",    FridayEnd = "15:00"
    });
        }

        var accrual = scope.ServiceProvider.GetRequiredService<AccrualService>();
        for (var month = startDate; month < new DateOnly(today.Year, today.Month, 1); month = month.AddMonths(1))
            await accrual.EarnForMonthAsync(month);
    }
}

// Swagger UI
app.UseOpenApi();
app.UseSwaggerUi();

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

// Needed for integration tests
public partial class Program { }