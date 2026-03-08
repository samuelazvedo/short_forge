namespace ShortForge.Api.Models;

public sealed record ShortLink
{
    public string Code { get; init; } = string.Empty;
    public string OriginalUrl { get; init; } = string.Empty;
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ExpiresAt { get; init; }
    public bool IsActive { get; init; } = true;
    public long Clicks { get; init; }
    public string? CreatedBy { get; init; }
    public DateTimeOffset? LastAccessedAt { get; init; }

    public long? GetTtlEpochSeconds()
    {
        if (ExpiresAt is null)
        {
            return null;
        }

        return ExpiresAt.Value.ToUnixTimeSeconds();
    }
}
