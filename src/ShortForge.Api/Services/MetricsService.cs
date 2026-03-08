namespace ShortForge.Api.Services;

public sealed class MetricsService
{
    public Task TrackAsync(string code, HttpContext httpContext, CancellationToken ct)
    {
        // Placeholder for click analytics collection.
        return Task.CompletedTask;
    }
}
