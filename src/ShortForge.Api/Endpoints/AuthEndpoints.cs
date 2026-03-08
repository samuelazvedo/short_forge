using ShortForge.Api.Auth;

namespace ShortForge.Api.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this WebApplication app)
    {
        app.MapPost("/auth/login", (LoginRequest request, TokenService tokenService) =>
        {
            var token = tokenService.GenerateToken(request.Username, request.Password);
            if (token is null)
                return Results.Unauthorized();

            return Results.Ok(new { token });
        })
        .WithName("Login")
        .WithTags("Auth")
        .AllowAnonymous();
    }
}

public sealed record LoginRequest(string Username, string Password);
