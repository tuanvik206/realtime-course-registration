$ErrorActionPreference = 'Stop'

$repositoryRoot = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $repositoryRoot '.env'
$projectPath = Join-Path $repositoryRoot 'backend/CourseRegistration.Api/CourseRegistration.Api.csproj'

if (-not (Test-Path -LiteralPath $envPath)) {
    throw 'Missing .env. Run .\scripts\setup.ps1 first.'
}

$settings = @{}
foreach ($line in Get-Content -LiteralPath $envPath) {
    if ([string]::IsNullOrWhiteSpace($line) -or $line.TrimStart().StartsWith('#')) {
        continue
    }

    $separator = $line.IndexOf('=')
    if ($separator -lt 1) {
        continue
    }

    $name = $line.Substring(0, $separator).Trim()
    $value = $line.Substring($separator + 1).Trim()
    if ($value.Length -ge 2 -and $value.StartsWith('"') -and $value.EndsWith('"')) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    $settings[$name] = $value
}

$databasePassword = $settings['COURSE_REGISTRATION_DB_PASSWORD']
if ([string]::IsNullOrWhiteSpace($databasePassword)) {
    $databasePassword = $settings['IDENTITY_DB_PASSWORD']
}
if ([string]::IsNullOrWhiteSpace($databasePassword)) {
    throw '.env must contain COURSE_REGISTRATION_DB_PASSWORD or IDENTITY_DB_PASSWORD.'
}

$jwtKey = $settings['JWT_SIGNING_KEY']
if ([string]::IsNullOrWhiteSpace($jwtKey) -or [Text.Encoding]::UTF8.GetByteCount($jwtKey) -lt 32) {
    throw '.env must contain a JWT_SIGNING_KEY of at least 32 bytes. Run .\scripts\setup.ps1 to generate one.'
}

$dbPort = 5433
if (-not [string]::IsNullOrWhiteSpace($settings['DB_PORT'])) {
    if (-not [int]::TryParse($settings['DB_PORT'], [ref]$dbPort) -or $dbPort -lt 1 -or $dbPort -gt 65535) {
        throw 'DB_PORT must be an integer between 1 and 65535.'
    }
}

$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__DefaultConnection = "Host=127.0.0.1;Port=$dbPort;Database=course_registration;Username=course_admin;Password=$databasePassword;Timeout=5;Command Timeout=10"
$env:Jwt__Key = $jwtKey
$env:Jwt__Issuer = if ($settings['JWT_ISSUER']) { $settings['JWT_ISSUER'] } else { 'course-registration' }
$env:Jwt__Audience = if ($settings['JWT_AUDIENCE']) { $settings['JWT_AUDIENCE'] } else { 'course-web' }
$env:Jwt__ExpiryMinutes = '120'
$env:Migrations__ApplyOnStartup = 'true'
$env:Seed__Enabled = if ($settings['DEMO_SEED_ENABLED']) { $settings['DEMO_SEED_ENABLED'] } else { 'true' }
$env:Seed__AdminPassword = $settings['DEMO_ADMIN_PASSWORD']
$env:Seed__StudentPassword = $settings['DEMO_STUDENT_PASSWORD']

if ([string]::IsNullOrWhiteSpace($env:Seed__AdminPassword) -or [string]::IsNullOrWhiteSpace($env:Seed__StudentPassword)) {
    throw '.env must contain DEMO_ADMIN_PASSWORD and DEMO_STUDENT_PASSWORD.'
}

Push-Location $repositoryRoot
try {
    & dotnet run --project $projectPath --launch-profile http
    $dotnetExitCode = $LASTEXITCODE
}
finally {
    Pop-Location
}

exit $dotnetExitCode
