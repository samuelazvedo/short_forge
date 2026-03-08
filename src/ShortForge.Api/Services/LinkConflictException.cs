namespace ShortForge.Api.Services;

public sealed class LinkConflictException : Exception
{
    public LinkConflictException(string message) : base(message)
    {
    }
}
