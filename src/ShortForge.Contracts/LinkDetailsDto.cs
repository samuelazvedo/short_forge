namespace ShortForge.Contracts;

public sealed record LinkDetailsDto(
    string Code,
    string OriginalUrl,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ExpiresAt,
    bool IsActive,
    long Clicks,
    string? CreatedBy,
    DateTimeOffset? LastAccessedAt
);
