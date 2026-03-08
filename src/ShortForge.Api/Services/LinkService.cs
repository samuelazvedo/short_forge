using Amazon.DynamoDBv2.Model;
using ShortForge.Api.Infrastructure;
using ShortForge.Api.Models;
using ShortForge.Contracts;

namespace ShortForge.Api.Services;

public sealed class LinkService
{
    private const int DefaultCodeLength = 7;
    private const int MaxCreateAttempts = 5;
    private readonly IDynamoDbRepository _repository;

    public LinkService(IDynamoDbRepository repository)
    {
        _repository = repository;
    }

    public async Task<ShortLink> CreateAsync(CreateLinkRequest request, CancellationToken ct)
    {
        if (!Uri.TryCreate(request.OriginalUrl, UriKind.Absolute, out _))
        {
            throw new ArgumentException("OriginalUrl must be a valid absolute URL.");
        }

        if (request.ExpiresAt is not null && request.ExpiresAt <= DateTimeOffset.UtcNow)
        {
            throw new ArgumentException("ExpiresAt must be in the future.");
        }

        var code = string.IsNullOrWhiteSpace(request.CustomCode)
            ? GenerateCode(DefaultCodeLength)
            : request.CustomCode.Trim();

        var link = new ShortLink
        {
            Code = code,
            OriginalUrl = request.OriginalUrl.Trim(),
            CreatedAt = DateTimeOffset.UtcNow,
            ExpiresAt = request.ExpiresAt,
            IsActive = request.IsActive ?? true,
            Clicks = 0,
            CreatedBy = request.CreatedBy,
            LastAccessedAt = null
        };

        if (!string.IsNullOrWhiteSpace(request.CustomCode))
        {
            await TryPutAsync(link, ct);
            return link;
        }

        for (var attempt = 0; attempt < MaxCreateAttempts; attempt++)
        {
            try
            {
                await _repository.PutAsync(link, ct);
                return link;
            }
            catch (ConditionalCheckFailedException)
            {
                link = link with { Code = GenerateCode(DefaultCodeLength) };
            }
        }

        throw new LinkConflictException("Failed to allocate a unique short code.");
    }

    public Task<ShortLink?> GetAsync(string code, CancellationToken ct)
        => _repository.GetAsync(code, ct);

    public Task<IReadOnlyList<ShortLink>> ListAsync(int limit, CancellationToken ct)
        => _repository.ListAsync(limit, ct);

    public Task<bool> DisableAsync(string code, CancellationToken ct)
        => _repository.DisableAsync(code, ct);

    public Task<bool> ExpireNowAsync(string code, CancellationToken ct)
        => _repository.UpdateExpirationAsync(code, DateTimeOffset.UtcNow, ct);

    public LinkDto ToDto(ShortLink link)
        => new(link.Code, link.OriginalUrl, link.CreatedAt, link.ExpiresAt, link.IsActive, link.Clicks, link.CreatedBy, link.LastAccessedAt);

    public LinkDetailsDto ToDetailsDto(ShortLink link)
        => new(link.Code, link.OriginalUrl, link.CreatedAt, link.ExpiresAt, link.IsActive, link.Clicks, link.CreatedBy, link.LastAccessedAt);

    private async Task TryPutAsync(ShortLink link, CancellationToken ct)
    {
        try
        {
            await _repository.PutAsync(link, ct);
        }
        catch (ConditionalCheckFailedException)
        {
            throw new LinkConflictException($"The code '{link.Code}' is already taken.");
        }
    }

    private static string GenerateCode(int length)
    {
        const string alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        var bytes = new byte[length];
        Random.Shared.NextBytes(bytes);
        var chars = new char[length];

        for (var i = 0; i < length; i++)
        {
            chars[i] = alphabet[bytes[i] % alphabet.Length];
        }

        return new string(chars);
    }
}
