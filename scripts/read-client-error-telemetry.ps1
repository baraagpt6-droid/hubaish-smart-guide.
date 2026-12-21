[CmdletBinding()]
param(
  [ValidatePattern('^\d{4}-\d{2}-\d{2}$')]
  [string]$Date = [DateTime]::UtcNow.ToString('yyyy-MM-dd')
)

$ErrorActionPreference = 'Stop'
$namespaceId = 'c34ad73bd79444119bd6884856516cf2'
$prefix = "client-error:event:v1:$Date"
$config = 'cloudflare-worker/wrangler.toml'
$wrangler = if ($env:OS -eq 'Windows_NT') { 'npx.cmd' } else { 'npx' }
$baseArgs = @('--yes', 'wrangler@4')

function Invoke-WranglerText([string[]]$Arguments) {
  $output = & $wrangler @baseArgs @Arguments 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw 'Wrangler KV read failed. Check Cloudflare authentication and the ADMINS namespace.'
  }
  return ($output -join [Environment]::NewLine)
}

$rawKeys = Invoke-WranglerText @(
  'kv', 'key', 'list',
  '--namespace-id', $namespaceId,
  '--prefix', $prefix,
  '--remote',
  '--config', $config
)

try { $keys = @($rawKeys | ConvertFrom-Json -ErrorAction Stop) }
catch { throw 'Wrangler returned an unreadable KV key-list response.' }

if (-not $keys.Count) {
  Write-Output "No client-error telemetry found for UTC date $Date."
  exit 0
}
if ($keys.Count -gt 500) {
  throw 'The daily telemetry key count exceeds the configured 500-event cap. Refusing an unbounded read.'
}

$events = foreach ($entry in $keys) {
  $keyName = [string]$entry.name
  if (-not $keyName.StartsWith($prefix + ':', [StringComparison]::Ordinal)) { continue }
  $recordText = Invoke-WranglerText @(
    'kv', 'key', 'get', $keyName,
    '--namespace-id', $namespaceId,
    '--remote',
    '--text',
    '--config', $config
  )
  try { $record = $recordText | ConvertFrom-Json -ErrorAction Stop }
  catch { continue }

  if ($record.kind -notin @('javascript', 'promise', 'resource')) { continue }
  if ($record.code -notin @('JS_RUNTIME_ERROR', 'PROMISE_REJECTION', 'RESOURCE_LOAD_ERROR')) { continue }
  if ($record.platform -notin @('android', 'ios', 'web')) { continue }
  if ([string]$record.appVersion -notmatch '^\d{1,3}\.\d{1,3}\.\d{1,5}$') { continue }

  [pscustomobject]@{
    kind = [string]$record.kind
    code = [string]$record.code
    appVersion = [string]$record.appVersion
    platform = [string]$record.platform
  }
}

Write-Output "Anonymous client-error summary for UTC date $Date"
Write-Output "Events read: $(@($events).Count)"
$events |
  Group-Object kind, code, appVersion, platform |
  Sort-Object Count -Descending |
  ForEach-Object {
    [pscustomobject]@{
      kind = $_.Group[0].kind
      code = $_.Group[0].code
      appVersion = $_.Group[0].appVersion
      platform = $_.Group[0].platform
      count = $_.Count
    }
  } |
  Format-Table -AutoSize
