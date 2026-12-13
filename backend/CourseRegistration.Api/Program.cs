using System.Text;
using CourseRegistration.Api.Data;
using CourseRegistration.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException(
        "ConnectionStrings:DefaultConnection is required. Run the API with scripts/run-api.ps1 or configure it in the environment.");
}

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IEnrollmentService, EnrollmentService>();

const string FrontendCorsPolicy = "Frontend";
builder.Services.AddCors(options =>
{
    options.AddPolicy(FrontendCorsPolicy, policy =>
    {
        // The Vite dev server's default port. Add the deployed frontend's origin here too once it's hosted.
        policy.WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var jwtSection = builder.Configuration.GetSection("Jwt");
var jwtKey = jwtSection["Key"];
var jwtIssuer = jwtSection["Issuer"];
var jwtAudience = jwtSection["Audience"];
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException("Jwt:Key must be configured with a secret of at least 32 bytes.");
}
if (string.IsNullOrWhiteSpace(jwtIssuer) || string.IsNullOrWhiteSpace(jwtAudience))
{
    throw new InvalidOperationException("Jwt:Issuer and Jwt:Audience must be configured.");
}
if (!int.TryParse(jwtSection["ExpiryMinutes"] ?? "120", out var jwtExpiryMinutes) || jwtExpiryMinutes < 1)
{
    throw new InvalidOperationException("Jwt:ExpiryMinutes must be a positive integer.");
}

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddControllers().ConfigureApiBehaviorOptions(options =>
{
    options.InvalidModelStateResponseFactory = _ => new BadRequestObjectResult(new
    {
        message = "Dữ liệu gửi lên không hợp lệ. Hãy kiểm tra lại các thông tin đã nhập."
    });
});
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "Course Registration API",
        Version = "v1"
    });

    // Auto-detects the JWT Bearer scheme from AddJwtBearer() above and adds the
    // "Authorize" button to Swagger UI so endpoints can be tested with a token.
    options.InferSecuritySchemes();
});

var app = builder.Build();

await using (var startupScope = app.Services.CreateAsyncScope())
{
    var startupConfiguration = startupScope.ServiceProvider.GetRequiredService<IConfiguration>();
    var database = startupScope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (startupConfiguration.GetValue<bool>("Migrations:ApplyOnStartup"))
    {
        await database.Database.MigrateAsync();
    }

    if (startupConfiguration.GetValue<bool>("Seed:Enabled"))
    {
        var adminPassword = startupConfiguration["Seed:AdminPassword"]
            ?? throw new InvalidOperationException("Seed:AdminPassword is required when seeding is enabled.");
        var studentPassword = startupConfiguration["Seed:StudentPassword"]
            ?? throw new InvalidOperationException("Seed:StudentPassword is required when seeding is enabled.");
        await AppDbSeeder.SeedAsync(database, adminPassword, studentPassword);
    }
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// TLS is terminated at the hosting proxy. Enable this only when Kestrel itself
// is configured with an HTTPS endpoint.
if (builder.Configuration.GetValue<bool>("HttpsRedirection:Enabled"))
{
    app.UseHttpsRedirection();
}

app.UseCors(FrontendCorsPolicy);

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health/live", () => Results.Ok(new { status = "live" }));
app.MapGet("/health/ready", async (AppDbContext db, CancellationToken cancellationToken) =>
    await db.Database.CanConnectAsync(cancellationToken)
        ? Results.Ok(new { status = "ready" })
        : Results.StatusCode(StatusCodes.Status503ServiceUnavailable));

app.MapControllers();

app.Run();
