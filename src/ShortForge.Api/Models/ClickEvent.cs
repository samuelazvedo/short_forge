namespace ShortForge.Api.Models;

public sealed class ClickEvent
{
    public string Id { get; init; } = Guid.NewGuid().ToString("N");
    public string Code { get; init; } = string.Empty;
    public DateTimeOffset AccessedAt { get; init; } = DateTimeOffset.UtcNow;
    public string? Ip { get; init; }
    public string? UserAgent { get; init; }
    public string? Referer { get; init; }
    public string? Country { get; init; }
}
