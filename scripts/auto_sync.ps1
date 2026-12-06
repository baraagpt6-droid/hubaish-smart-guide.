[CmdletBinding()]
param(
    [switch]$Interactive
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$RepoRoot = 'C:\Projects\hubaish-smart-guide'
$ExpectedScriptsDir = 'C:\Projects\hubaish-smart-guide\scripts'
$ExpectedRemote = 'https://github.com/baraagpt6-droid/hubaish-smart-guide..git'
$ExpectedBranch = 'main'
$GitPath = 'C:\Program Files\Git\cmd\git.exe'
$GhPath = 'C:\Program Files\GitHub CLI\gh.exe'
$LogDirectory = Join-Path $env:LOCALAPPDATA 'HubaishSmartGuide'
$LogPath = Join-Path $LogDirectory 'auto-sync.log'
$MutexName = 'Local\HubaishSmartGuide_AutoSync'

$exitCode = 0
$syncSkippedDirty = $false
$mutex = $null
$ownsMutex = $false

function Write-Log {
    param([Parameter(Mandatory = $true)][string]$Message)

    $line = '[{0}] {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Add-Content -LiteralPath $LogPath -Value $line -Encoding UTF8
    if ($Interactive) {
        Write-Host $Message
    }
}

function Get-GitText {
    param([Parameter(Mandatory = $true)][string[]]$GitArguments)

    $result = & $GitPath -C $RepoRoot @GitArguments 2>&1
    $code = $LASTEXITCODE
    if ($code -ne 0) {
        throw ("Git command failed (exit {0}): {1}" -f $code, ($result -join ' '))
    }
    return (($result | Out-String).Trim())
}

try {
    if (-not (Test-Path -LiteralPath $RepoRoot -PathType Container)) {
        throw "Repository folder not found: $RepoRoot"
    }
    if (-not (Test-Path -LiteralPath $GitPath -PathType Leaf)) {
        throw "Git executable not found: $GitPath"
    }
    if (-not (Test-Path -LiteralPath $GhPath -PathType Leaf)) {
        throw "GitHub CLI not found: $GhPath"
    }

    $actualScriptDir = [System.IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path)).TrimEnd('\')
    $expectedScriptDir = [System.IO.Path]::GetFullPath($ExpectedScriptsDir).TrimEnd('\')
    if ($actualScriptDir -ine $expectedScriptDir) {
        throw 'Script is not running from the approved project scripts directory.'
    }

    New-Item -ItemType Directory -Path $LogDirectory -Force | Out-Null

    $mutex = New-Object System.Threading.Mutex($false, $MutexName)
    try {
        $ownsMutex = $mutex.WaitOne(0)
    }
    catch [System.Threading.AbandonedMutexException] {
        $ownsMutex = $true
    }

    if (-not $ownsMutex) {
        Write-Log 'Skipped: another Hubaish auto-sync process is already running.'
    }
    else {
        Write-Log 'Started Hubaish Smart Guide sync check.'

        $actualRoot = Get-GitText -GitArguments @('rev-parse', '--show-toplevel')
        $actualRoot = [System.IO.Path]::GetFullPath($actualRoot).TrimEnd('\')
        $expectedRoot = [System.IO.Path]::GetFullPath($RepoRoot).TrimEnd('\')
        if ($actualRoot -ine $expectedRoot) {
            throw "Git root mismatch. Expected $expectedRoot; received $actualRoot."
        }

        $branch = Get-GitText -GitArguments @('branch', '--show-current')
        if ($branch -cne $ExpectedBranch) {
            throw "Wrong branch '$branch'. Auto-sync is restricted to '$ExpectedBranch'."
        }

        $remote = Get-GitText -GitArguments @('remote', 'get-url', 'origin')
        if ($remote -cne $ExpectedRemote) {
            throw 'Remote origin mismatch. No pull was attempted.'
        }

        $statusLines = @(& $GitPath -C $RepoRoot status --porcelain=v1 --untracked-files=all 2>&1)
        $statusExit = $LASTEXITCODE
        if ($statusExit -ne 0) {
            throw ("Could not read Git status (exit {0})." -f $statusExit)
        }

        if ($statusLines.Count -gt 0) {
            Write-Log 'Skipped pull: the working tree is not clean. No local file was changed.'
            foreach ($line in $statusLines) {
                Write-Log ("Local change detected: {0}" -f [string]$line)
            }
            $syncSkippedDirty = $true
        }
        else {
            $authOutput = & $GhPath auth status --hostname github.com 2>&1
            $authExit = $LASTEXITCODE
            if ($authExit -ne 0) {
                throw 'GitHub CLI authentication is unavailable. No pull was attempted.'
            }

            $before = Get-GitText -GitArguments @('rev-parse', '--short', 'HEAD')
            Write-Log ("Working tree clean. Pulling origin/{0} with --ff-only." -f $ExpectedBranch)

            $previousErrorPreference = $ErrorActionPreference
            $ErrorActionPreference = 'Continue'
            $pullOutput = & $GitPath -C $RepoRoot -c 'credential.helper=' -c 'credential.helper=!C:/Program\ Files/GitHub\ CLI/gh.exe auth git-credential' pull --ff-only origin $ExpectedBranch 2>&1
            $pullExit = $LASTEXITCODE
            $ErrorActionPreference = $previousErrorPreference

            foreach ($line in $pullOutput) {
                Write-Log ([string]$line)
            }
            if ($pullExit -ne 0) {
                throw ("git pull failed with exit code {0}." -f $pullExit)
            }

            $after = Get-GitText -GitArguments @('rev-parse', '--short', 'HEAD')
            $postStatus = @(& $GitPath -C $RepoRoot status --porcelain=v1 --untracked-files=all 2>&1)
            $postStatusExit = $LASTEXITCODE
            if ($postStatusExit -ne 0) {
                throw 'Pull completed, but the final Git status could not be read.'
            }

            if ($postStatus.Count -gt 0) {
                Write-Log 'Pull completed, but the working tree is now not clean. Review it before the next sync.'
                foreach ($line in $postStatus) {
                    Write-Log ("Post-pull status: {0}" -f [string]$line)
                }
            }

            if ($before -ceq $after) {
                Write-Log ("No new commits. Local HEAD remains {0}." -f $after)
            }
            else {
                Write-Log ("Sync completed. HEAD advanced from {0} to {1}." -f $before, $after)
            }
            Write-Log 'Sync check finished.'
        }
    }
}
catch {
    $exitCode = 1
    try {
        Write-Log ("ERROR: {0}" -f $_.Exception.Message)
    }
    catch {
        if ($Interactive) {
            Write-Host ("ERROR: {0}" -f $_.Exception.Message) -ForegroundColor Red
        }
    }
}
finally {
    if ($ownsMutex -and $null -ne $mutex) {
        try { $mutex.ReleaseMutex() } catch { }
    }
    if ($null -ne $mutex) {
        $mutex.Dispose()
    }
}

if ($Interactive) {
    if ($exitCode -ne 0) {
        Write-Host 'SYNC ERROR: review the local log file.' -ForegroundColor Red
    }
    elseif ($syncSkippedDirty) {
        Write-Host 'SYNC SKIPPED: local files changed. No local file was changed or removed.' -ForegroundColor Yellow
    }
    else {
        Write-Host 'Sync check completed.' -ForegroundColor Green
    }
    Write-Host ("Log: {0}" -f $LogPath)
    Read-Host 'Press Enter to close this window' | Out-Null
}

exit $exitCode
