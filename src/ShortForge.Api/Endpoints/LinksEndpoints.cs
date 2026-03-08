using ShortForge.Api.Services;
using ShortForge.Contracts;

namespace ShortForge.Api.Endpoints;

public static class LinksEndpoints
{
    public static IEndpointRouteBuilder MapLinksEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/links");

        group.MapPost("/", async (CreateLinkRequest request, LinkService service, CancellationToken ct) =>
        {
            try
            {
                var link = await service.CreateAsync(request, ct);
                var dto = service.ToDto(link);
                return Results.Created($"/api/links/{dto.Code}", dto);
            }
            catch (LinkConflictException ex)
            {
                return Results.Conflict(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return Results.BadRequest(new { message = ex.Message });
            }
        });

        group.MapGet("/{code}", async (string code, LinkService service, CancellationToken ct) =>
        {
            var link = await service.GetAsync(code, ct);
            return link is null ? Results.NotFound() : Results.Ok(service.ToDetailsDto(link));
        });

        group.MapGet("/", async (int? limit, LinkService service, CancellationToken ct) =>
        {
            var links = await service.ListAsync(limit ?? 50, ct);
            return Results.Ok(links.Select(service.ToDto));
        });

        group.MapDelete("/{code}", async (string code, LinkService service, CancellationToken ct) =>
        {
            var disabled = await service.DisableAsync(code, ct);
            return disabled ? Results.NoContent() : Results.NotFound();
        });

        group.MapPost("/{code}/expire", async (string code, LinkService service, CancellationToken ct) =>
        {
            var expired = await service.ExpireNowAsync(code, ct);
            return expired ? Results.NoContent() : Results.NotFound();
        });

        return app;
    }
}
