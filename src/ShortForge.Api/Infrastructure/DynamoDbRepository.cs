using Amazon.DynamoDBv2;
using Amazon.DynamoDBv2.Model;
using ShortForge.Api.Models;

namespace ShortForge.Api.Infrastructure;

public sealed class DynamoDbRepository : IDynamoDbRepository
{
    private readonly IAmazonDynamoDB _client;
    private readonly string _tableName;

    public DynamoDbRepository(IAmazonDynamoDB client, IConfiguration configuration)
    {
        _client = client;
        _tableName = configuration["DynamoDb:TableName"] ?? "ShortLinks";
    }

    public async Task<ShortLink?> GetAsync(string code, CancellationToken ct)
    {
        var response = await _client.GetItemAsync(new GetItemRequest
        {
            TableName = _tableName,
            Key = new Dictionary<string, AttributeValue>
            {
                ["Code"] = new AttributeValue { S = code }
            }
        }, ct);

        if (response.Item is null || response.Item.Count == 0)
        {
            return null;
        }

        return FromAttributes(response.Item);
    }

    public async Task<IReadOnlyList<ShortLink>> ListAsync(int limit, CancellationToken ct)
    {
        var response = await _client.ScanAsync(new ScanRequest
        {
            TableName = _tableName,
            Limit = limit
        }, ct);

        return response.Items.Select(FromAttributes).ToList();
    }

    public async Task PutAsync(ShortLink link, CancellationToken ct)
    {
        var item = ToAttributes(link);

        await _client.PutItemAsync(new PutItemRequest
        {
            TableName = _tableName,
            Item = item,
            ConditionExpression = "attribute_not_exists(Code)"
        }, ct);
    }

    public async Task<bool> DisableAsync(string code, CancellationToken ct)
    {
        try
        {
            await _client.UpdateItemAsync(new UpdateItemRequest
            {
                TableName = _tableName,
                Key = new Dictionary<string, AttributeValue>
                {
                    ["Code"] = new AttributeValue { S = code }
                },
                UpdateExpression = "SET IsActive = :inactive",
                ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                {
                    [":inactive"] = new AttributeValue { BOOL = false }
                },
                ConditionExpression = "attribute_exists(Code)"
            }, ct);

            return true;
        }
        catch (ConditionalCheckFailedException)
        {
            return false;
        }
    }

    public async Task<bool> UpdateClicksAsync(string code, long newClicks, DateTimeOffset accessedAt, CancellationToken ct)
    {
        try
        {
            await _client.UpdateItemAsync(new UpdateItemRequest
            {
                TableName = _tableName,
                Key = new Dictionary<string, AttributeValue>
                {
                    ["Code"] = new AttributeValue { S = code }
                },
                UpdateExpression = "SET Clicks = :clicks, LastAccessedAt = :accessedAt",
                ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                {
                    [":clicks"] = new AttributeValue { N = newClicks.ToString() },
                    [":accessedAt"] = new AttributeValue { S = accessedAt.ToString("o") }
                },
                ConditionExpression = "attribute_exists(Code)"
            }, ct);

            return true;
        }
        catch (ConditionalCheckFailedException)
        {
            return false;
        }
    }

    public async Task<bool> UpdateExpirationAsync(string code, DateTimeOffset expiresAt, CancellationToken ct)
    {
        try
        {
            await _client.UpdateItemAsync(new UpdateItemRequest
            {
                TableName = _tableName,
                Key = new Dictionary<string, AttributeValue>
                {
                    ["Code"] = new AttributeValue { S = code }
                },
                UpdateExpression = "SET ExpiresAt = :expiresAt, #ttl = :ttl",
                ExpressionAttributeNames = new Dictionary<string, string>
                {
                    ["#ttl"] = "Ttl"
                },
                ExpressionAttributeValues = new Dictionary<string, AttributeValue>
                {
                    [":expiresAt"] = new AttributeValue { S = expiresAt.ToString("o") },
                    [":ttl"] = new AttributeValue { N = expiresAt.ToUnixTimeSeconds().ToString() }
                },
                ConditionExpression = "attribute_exists(Code)"
            }, ct);

            return true;
        }
        catch (ConditionalCheckFailedException)
        {
            return false;
        }
    }

    private static Dictionary<string, AttributeValue> ToAttributes(ShortLink link)
    {
        var item = new Dictionary<string, AttributeValue>
        {
            ["Code"] = new AttributeValue { S = link.Code },
            ["OriginalUrl"] = new AttributeValue { S = link.OriginalUrl },
            ["CreatedAt"] = new AttributeValue { S = link.CreatedAt.ToString("o") },
            ["IsActive"] = new AttributeValue { BOOL = link.IsActive },
            ["Clicks"] = new AttributeValue { N = link.Clicks.ToString() }
        };

        if (!string.IsNullOrWhiteSpace(link.CreatedBy))
        {
            item["CreatedBy"] = new AttributeValue { S = link.CreatedBy };
        }

        if (link.ExpiresAt is not null)
        {
            item["ExpiresAt"] = new AttributeValue { S = link.ExpiresAt.Value.ToString("o") };
            item["Ttl"] = new AttributeValue { N = link.ExpiresAt.Value.ToUnixTimeSeconds().ToString() };
        }

        if (link.LastAccessedAt is not null)
        {
            item["LastAccessedAt"] = new AttributeValue { S = link.LastAccessedAt.Value.ToString("o") };
        }

        return item;
    }

    private static ShortLink FromAttributes(Dictionary<string, AttributeValue> item)
    {
        return new ShortLink
        {
            Code = item.TryGetValue("Code", out var code) ? code.S ?? string.Empty : string.Empty,
            OriginalUrl = item.TryGetValue("OriginalUrl", out var url) ? url.S ?? string.Empty : string.Empty,
            CreatedAt = ParseDate(item, "CreatedAt") ?? DateTimeOffset.UtcNow,
            ExpiresAt = ParseDate(item, "ExpiresAt"),
            IsActive = item.TryGetValue("IsActive", out var active) && active.BOOL,
            Clicks = item.TryGetValue("Clicks", out var clicks) && long.TryParse(clicks.N, out var value) ? value : 0,
            CreatedBy = item.TryGetValue("CreatedBy", out var createdBy) ? createdBy.S : null,
            LastAccessedAt = ParseDate(item, "LastAccessedAt")
        };
    }

    private static DateTimeOffset? ParseDate(Dictionary<string, AttributeValue> item, string key)
    {
        if (!item.TryGetValue(key, out var value))
        {
            return null;
        }

        if (value.S is null)
        {
            return null;
        }

        return DateTimeOffset.TryParse(value.S, out var parsed) ? parsed : null;
    }
}
