using Amazon.DynamoDBv2;
using ShortForge.Api.Auth;
using ShortForge.Api.Endpoints;
using ShortForge.Api.Infrastructure;
using ShortForge.Api.Services;

var builder = WebApplication.CreateBuilder(args);

var dynamoServiceUrl = builder.Configuration["DynamoDb:ServiceUrl"];
if (!string.IsNullOrEmpty(dynamoServiceUrl))
{
    builder.Services.AddSingleton<IAmazonDynamoDB>(_ => new AmazonDynamoDBClient(
        new Amazon.Runtime.BasicAWSCredentials("local", "local"),
        new AmazonDynamoDBConfig { ServiceURL = dynamoServiceUrl }
    ));
}
else
{
    builder.Services.AddAWSService<IAmazonDynamoDB>();
}

builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));
builder.Services.AddSingleton<TokenService>();

builder.Services.AddSingleton<IDynamoDbRepository, DynamoDbRepository>();
builder.Services.AddSingleton<LinkService>();
builder.Services.AddSingleton<RedirectService>();
builder.Services.AddSingleton<MetricsService>();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseMiddleware<JwtMiddleware>();

app.MapGet("/", () => Results.Ok(new { status = "ok" }));

app.MapAuthEndpoints();
app.MapLinksEndpoints();
app.MapRedirectEndpoints();

app.Run();
