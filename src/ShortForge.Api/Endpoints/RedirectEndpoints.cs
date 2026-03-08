using ShortForge.Api.Services;

namespace ShortForge.Api.Endpoints;

public static class RedirectEndpoints
{
    public static IEndpointRouteBuilder MapRedirectEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/{code}", async (string code, RedirectService service, HttpContext httpContext, CancellationToken ct) =>
        {
            var result = await service.ResolveAsync(code, httpContext, ct);
            return result is null ? Results.NotFound() : Results.Redirect(result, permanent: false);
        });

        return app;
    }
}
