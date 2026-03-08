FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY src/ShortForge.Contracts/ShortForge.Contracts.csproj src/ShortForge.Contracts/
COPY src/ShortForge.Api/ShortForge.Api.csproj src/ShortForge.Api/

RUN dotnet restore src/ShortForge.Api/ShortForge.Api.csproj

COPY src/ ./src/

RUN dotnet publish src/ShortForge.Api/ShortForge.Api.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "ShortForge.Api.dll"]
