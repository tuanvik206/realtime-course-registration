FROM mcr.microsoft.com/dotnet/sdk:10.0.405 AS build
WORKDIR /src
COPY Directory.Packages.props ./
COPY backend/CourseRegistration.Api/CourseRegistration.Api.csproj CourseRegistration.Api/
RUN dotnet restore CourseRegistration.Api/CourseRegistration.Api.csproj
COPY backend/CourseRegistration.Api CourseRegistration.Api
RUN dotnet publish CourseRegistration.Api/CourseRegistration.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0.16 AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/publish .
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER 1654
HEALTHCHECK --interval=10s --timeout=3s --start-period=45s --retries=6 \
    CMD curl --fail --silent http://127.0.0.1:8080/health/ready || exit 1
ENTRYPOINT ["dotnet", "CourseRegistration.Api.dll"]
