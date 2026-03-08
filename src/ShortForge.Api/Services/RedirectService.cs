using ShortForge.Api.Infrastructure;

namespace ShortForge.Api.Services;

public sealed class RedirectService
{
    private readonly IDynamoDbRepository _repository;

    public RedirectService(IDynamoDbRepository repository)
    {
        _repository = repository;
    }

    public async Task<string?> ResolveAsync(string code, HttpContext httpContext, CancellationToken ct)
    {
        var link = await _repository.GetAsync(code, ct);
        if (link is null)
        {
            return null;
        }

        if (!link.IsActive)
        {
            return null;
        }

        if (link.ExpiresAt is not null && link.ExpiresAt <= DateTimeOffset.UtcNow)
        {
            return null;
        }

        var newClicks = link.Clicks + 1;
        await _repository.UpdateClicksAsync(code, newClicks, DateTimeOffset.UtcNow, ct);

        return link.OriginalUrl;
    }
}
