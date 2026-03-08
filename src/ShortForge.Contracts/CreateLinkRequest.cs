namespace ShortForge.Contracts;

public sealed record CreateLinkRequest(
    string OriginalUrl,
    string? CustomCode,
    DateTimeOffset? ExpiresAt,
    bool? IsActive,
    string? CreatedBy
);
