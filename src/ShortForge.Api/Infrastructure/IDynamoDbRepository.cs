using ShortForge.Api.Models;

namespace ShortForge.Api.Infrastructure;

public interface IDynamoDbRepository
{
    Task<ShortLink?> GetAsync(string code, CancellationToken ct);
    Task<IReadOnlyList<ShortLink>> ListAsync(int limit, CancellationToken ct);
    Task PutAsync(ShortLink link, CancellationToken ct);
    Task<bool> DisableAsync(string code, CancellationToken ct);
    Task<bool> UpdateClicksAsync(string code, long newClicks, DateTimeOffset accessedAt, CancellationToken ct);
    Task<bool> UpdateExpirationAsync(string code, DateTimeOffset expiresAt, CancellationToken ct);
}
