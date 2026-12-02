# Installs, updates or removes the Devran plugins for Claude Code (Windows).
# One command, safe to run again:
#   powershell -ExecutionPolicy Bypass -File install.ps1                        installs every plugin whose zip lies next to this script (all seven in the combined package)
#   powershell -ExecutionPolicy Bypass -File install.ps1 casework wiki-pages    installs (or updates) only those; other Devran plugins stay as they are
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall             removes the devran marketplace and all its plugins
# The SHA-256 check is required; -NoChecksum skips it (only for zips you built yourself).
# -Force skips the check that Claude is closed (only if you are sure no Claude app is open).
# -Dest <folder> (or the environment variable DEST) changes where the local marketplace folder is kept (default: ~\claude-plugins).
# PositionalBinding off: every bare argument is a plugin name; -Dest must be named (otherwise the first name would become -Dest).
[CmdletBinding(PositionalBinding = $false)]
param(
  [Parameter(ValueFromRemainingArguments = $true)][string[]]$Plugins,
  [string]$Dest = $(if ($env:DEST) { $env:DEST } else { "$HOME\claude-plugins" }),
  [switch]$Uninstall,
  [switch]$NoChecksum,
  [switch]$Force
)
$ErrorActionPreference = 'Stop'
$market = 'devran'
$all = @('casework', 'model-testing', 'test-port', 'wiki-pages', 'author-voice', 'aidd-orchestrator', 'production-readiness')
function Step($m) { Write-Host "==> $m" -ForegroundColor Cyan }

$descriptions = @{
  'casework'          = "Designs, builds and tests applications on Pega Platform and Pega Infinity through Pega's Infinity Authoring plugin. Independent; not affiliated with Pegasystems Inc."
  'model-testing'     = 'Works with Tricentis Tosca: failure analysis, TestCases, TCPs and ExecutionLists through Tosca Commander. Independent; not affiliated with Tricentis GmbH.'
  'test-port'         = 'Migrates Tricentis Tosca tests to Playwright Test (TypeScript) and proves each migrated test. Independent; not affiliated with Tricentis GmbH, Pegasystems Inc. or Microsoft Corporation.'
  'wiki-pages'        = 'Writes, updates and reviews pages for Confluence and other wikis. Independent; not affiliated with Atlassian Pty Ltd.'
  'author-voice'      = 'Drafts and reviews posts, articles and replies in your own voice, with an independent read-only reviewer. Never publishes.'
  'aidd-orchestrator' = 'Turns a Claude Code session into an AI-driven-development orchestrator: routes work to subagents and gates changes on re-run tests plus an independent review.'
  'production-readiness' = 'Assesses whether a codebase is ready for production: a weighted score across 10 audit domains, blocker rules for security and quality, evidence for every point and a human Go/No-Go.'
}
# Plugin folders (those with a plugin.json) in a local catalogue folder: the plugins of this package and any others in it.
function Get-CatalogueNames($root) { @(Get-ChildItem (Join-Path $root 'plugins') -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName '.claude-plugin\plugin.json') } | ForEach-Object { $_.Name }) }
# Every plugin this script may have installed: its own list plus whatever the catalogue folder holds, once each.
function Get-AllNames($root) { @(@($all) + (Get-CatalogueNames $root) | Select-Object -Unique) }
function Start-Command($p) { if ($p -eq 'test-port') { return '/test-port:migrate' } else { return "/${p}:${p}" } }

# Run claude without letting its stderr (warnings, "not found") stop the script; return the exit code too.
function Invoke-Claude {
  $old = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  # claude writes UTF-8; read it as UTF-8 whatever code page the console has (this can fail without a console).
  $oldEnc = $null
  try { $oldEnc = [Console]::OutputEncoding; [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch { $oldEnc = $null }
  try { $out = & $script:ClaudeExe @args 2>&1 | ForEach-Object { "$_" } } finally {
    $ErrorActionPreference = $old
    if ($oldEnc) { try { [Console]::OutputEncoding = $oldEnc } catch { } }
  }
  return [pscustomobject]@{ Out = $out; Code = $LASTEXITCODE }
}

# One line of claude's output as plain ASCII: the check mark, cross, pointer and dash become words or signs, any other
# character outside ASCII is dropped (a console with a legacy code page shows them as garbage).
function ConvertTo-AsciiLine($line) {
  $s = "$line".Replace([string][char]0x2714, 'ok').Replace([string][char]0x2718, 'FAILED').Replace([string][char]0x276F, '>').Replace([string][char]0x2014, '-')
  return ($s -replace '[^\x20-\x7E]', '').TrimEnd()
}

# ---- arguments ----
$sel = @()
foreach ($p in $Plugins) {
  if ($all -notcontains $p) { throw "Unknown plugin: $p. Plugins: $($all -join ', ')" }
  if ($sel -notcontains $p) { $sel += $p }
}
if ($Uninstall -and $sel.Count -gt 0) { throw "-Uninstall removes all Devran plugins; do not combine it with plugin names." }

function Find-Zip($p) {
  # Highest version by number (0.10.0 after 0.9.0), not by name.
  Get-ChildItem $PSScriptRoot -Filter "$p-*.zip" -ErrorAction SilentlyContinue |
    Where-Object { $_.BaseName -match ('^' + [regex]::Escape($p) + '-(\d+\.\d+\.\d+)$') } |
    Sort-Object { [version]($_.BaseName.Substring($p.Length + 1)) } | Select-Object -Last 1
}

# No names given: every plugin whose zip lies next to this script, in canonical order.
if ($sel.Count -eq 0 -and -not $Uninstall) {
  $sel = @($all | Where-Object { Find-Zip $_ })
  if ($sel.Count -eq 0) { throw "No plugin zip (<name>-<x.y.z>.zip) found next to this script. Use the complete install folder." }
}

# ---- the packages are checked before anything else happens ----
$zips = [ordered]@{}
if (-not $Uninstall) {
  $sums = Join-Path $PSScriptRoot 'SHA256SUMS.txt'
  if ($NoChecksum) { Write-Host "Note: the SHA-256 check is skipped (-NoChecksum)." -ForegroundColor Yellow }
  elseif (-not (Test-Path $sums)) { throw "SHA256SUMS.txt is missing next to the zips: the packages cannot be checked. Use the complete install folder (or -NoChecksum for zips you built yourself)." }
  foreach ($p in $sel) {
    $z = Find-Zip $p
    if (-not $z) { throw "No $p zip found next to this script." }
    if (-not $NoChecksum) {
      $name = $z.Name
      $line = Get-Content $sums | Where-Object { $_ -match ("\s" + [regex]::Escape($name) + "$") } | Select-Object -First 1
      if (-not $line) { throw "SHA256SUMS.txt has no line for $name." }
      $want = ($line -split '\s+')[0]
      $have = (Get-FileHash $z.FullName -Algorithm SHA256).Hash
      if ($have -ne $want.ToUpper()) { throw "SHA-256 mismatch for $name. Expected $want, got $have. Do not install this file." }
    }
    $zips[$p] = $z.FullName
  }
  if (-not $NoChecksum) { Step "SHA-256 OK for $($zips.Count) package(s)" }
}

# ---- Claude Code ----
$cmd = Get-Command claude -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $cmd) { throw "The 'claude' command was not found. Install Claude Code first: https://code.claude.com/docs/en/setup" }
$script:ClaudeExe = $cmd.Source

# ---- Claude must be closed: a running Claude app reloads plugins after the change and can open console windows again and again ----
if (-not $Force) {
  $running = @(Get-Process -Name claude -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne $PID })
  if ($running.Count -gt 0) {
    Write-Host "Claude is running (the Claude app or a Claude Code session)." -ForegroundColor Red
    Write-Host "Close every Claude window and session, then run this installer again. Reopen Claude afterwards."
    Write-Host "Only if you are sure no Claude app is open: run the installer with -Force to skip this check."
    exit 1
  }
}

# ---- uninstall ----
if ($Uninstall) {
  Step "Removing the Devran plugins"
  foreach ($p in (Get-AllNames (Join-Path $Dest $market))) { Invoke-Claude plugin uninstall "$p@$market" | Out-Null }
  Invoke-Claude plugin marketplace remove $market | Out-Null
  $t = Join-Path $Dest $market
  if (Test-Path $t) { Rename-Item $t ("$market.removed-" + (Get-Date -Format 'yyyyMMdd-HHmmss')) }
  Write-Host "Removed. The files are kept in $Dest (folders named $market.removed-*); delete them when you no longer need them." -ForegroundColor Green
  Write-Host "Claude Code also deleted the plugins' saved data (for example the author-voice posted log)."
  return
}

$node = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$major = 0
if ($node) {
  $oldEap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  try {
    $ver = "$(& $node.Source --version 2>$null | Select-Object -First 1)"
    if ($ver -match '^v(\d+)\.') { $major = [int]$Matches[1] }
  } catch { $major = 0 } finally { $ErrorActionPreference = $oldEap }
}
if (($sel -contains 'test-port') -and $major -lt 22) { Write-Host "Note: test-port needs Node.js 22 or later to run. Install it from https://nodejs.org before your first migration." -ForegroundColor Yellow }

# ---- earlier plugins with the old names: warn, never remove ----
$cfg = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $HOME '.claude' }
$listText = (Invoke-Claude plugin list).Out -join "`n"
function Test-Plugin($id) {
  $f = Join-Path $cfg 'plugins\installed_plugins.json'
  if ((Test-Path $f) -and ((Get-Content $f -Raw) -like ('*"' + $id + '"*'))) { return $true }
  return ($listText -like ('*' + $id + '*'))
}
$olds = @(
  @{ Id = 'pega-companion@qa-pega'; Folder = 'pega-companion-install'; New = 'casework' },
  @{ Id = 'tosca-companion@qa-tosca'; Folder = 'tosca-companion-install'; New = 'model-testing' },
  @{ Id = 'tosca-to-playwright@qa-migration'; Folder = 'tosca-to-playwright-install'; New = 'test-port' },
  @{ Id = 'author-voice-companion@qa-author-voice'; Folder = 'author-voice-companion-install'; New = 'author-voice' }
)
foreach ($o in $olds) {
  if (($sel -contains $o.New) -and (Test-Plugin $o.Id)) {
    Write-Host "NOTE: $($o.Id) does the same as $($o.New); with both installed Claude sees the same skill twice. To remove the old one: powershell -ExecutionPolicy Bypass -File install.ps1 -Uninstall (run it in the old package's $($o.Folder) folder; Mac: bash install.sh --uninstall). This installer removes nothing from it." -ForegroundColor Yellow
  }
}

# ---- read the packages ----
Step "Reading the packages"
$tmp = Join-Path $env:TEMP ("devran-" + [guid]::NewGuid())
$new = Join-Path $tmp 'market'
New-Item -ItemType Directory -Force (Join-Path $new '.claude-plugin'), (Join-Path $new 'plugins'), (Join-Path $tmp 'x') | Out-Null
$summary = ''
foreach ($p in $zips.Keys) {
  $x = Join-Path $tmp "x\$p"
  Expand-Archive $zips[$p] -DestinationPath $x -Force
  $pj = Join-Path $x "$p\.claude-plugin\plugin.json"
  if (-not (Test-Path $pj)) { throw "Unexpected zip layout in $(Split-Path $zips[$p] -Leaf): no $p\.claude-plugin\plugin.json inside." }
  $meta = Get-Content $pj -Raw | ConvertFrom-Json
  if ($meta.name -ne $p) { throw "$(Split-Path $zips[$p] -Leaf) holds the plugin '$($meta.name)', expected '$p'." }
  Move-Item (Join-Path $x $p) (Join-Path $new "plugins\$p")
  $summary += " $p $($meta.version);"
}
Step "Package '$market':$summary"

# ---- the new folder goes in next to the old one; the old one comes back if the install fails ----
New-Item -ItemType Directory -Force $Dest | Out-Null
$target = Join-Path $Dest $market
$old = $null
if (Test-Path $target) {
  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  $old = "$target.old-$stamp"; $n = 1
  while (Test-Path $old) { $old = "$target.old-$stamp-$n"; $n++ }
  Rename-Item $target (Split-Path $old -Leaf)
  # Devran plugins installed earlier and not named now stay as they are.
  foreach ($p in (Get-CatalogueNames $old)) {
    if (($sel -notcontains $p) -and (Test-Path (Join-Path $old "plugins\$p"))) { Copy-Item (Join-Path $old "plugins\$p") (Join-Path $new "plugins\$p") -Recurse }
  }
}

$entries = @()
foreach ($p in (Get-CatalogueNames $new)) {
  if (Test-Path (Join-Path $new "plugins\$p")) {
    $entries += [ordered]@{ name = $p; description = $(if ($descriptions.ContainsKey($p)) { $descriptions[$p] } else { 'Claude Code plugin.' }); source = "./plugins/$p" }
  }
}
$catalog = [ordered]@{
  name = 'devran'
  owner = [ordered]@{ name = 'Devran' }
  metadata = [ordered]@{ description = 'Independent Claude Code plugins for test engineering, wiki writing, author-voice drafting and AI-driven-development orchestration.' }
  allowCrossMarketplaceDependenciesOn = @('Pega')
  plugins = @($entries)
}
[System.IO.File]::WriteAllText((Join-Path $new '.claude-plugin\marketplace.json'), ($catalog | ConvertTo-Json -Depth 6), (New-Object System.Text.UTF8Encoding($false)))
# Guides: keep those of plugins installed earlier, then add (or refresh) the ones in this package.
$newGuides = Join-Path $new 'guides'
New-Item -ItemType Directory -Force $newGuides | Out-Null
if ($old -and (Test-Path (Join-Path $old 'guides'))) { Copy-Item (Join-Path $old 'guides\*') $newGuides -Recurse -Force }
$guides = Join-Path $PSScriptRoot 'guides'
if (Test-Path $guides) { Copy-Item (Join-Path $guides '*') $newGuides -Recurse -Force }
Move-Item $new $target
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue

function Get-InstalledNames { Get-CatalogueNames $target }

function Install-From {
  # Keep each plugin's saved data across an update.
  foreach ($p in (Get-AllNames $target)) { Invoke-Claude plugin uninstall "$p@$market" --keep-data | Out-Null }
  Invoke-Claude plugin marketplace remove $market | Out-Null
  $r = Invoke-Claude plugin marketplace add $target
  if ($r.Code -ne 0) { $r.Out | Select-Object -Last 8 | ForEach-Object { Write-Host (ConvertTo-AsciiLine $_) }; return $false }
  foreach ($p in (Get-InstalledNames)) {
    $r = Invoke-Claude plugin install "$p@$market"
    if ($r.Code -ne 0) { $r.Out | Select-Object -Last 8 | ForEach-Object { Write-Host (ConvertTo-AsciiLine $_) }; return $false }
  }
  return $true
}
Step "Installing"
if (-not (Install-From)) {
  Write-Host "The install failed." -ForegroundColor Red
  Remove-Item $target -Recurse -Force -ErrorAction SilentlyContinue
  if ($old) {
    Rename-Item $old (Split-Path $target -Leaf)
    if (Install-From) { Write-Host "The previous version is installed again; nothing changed." -ForegroundColor Yellow }
    else { Write-Host "The previous version could not be installed again either: run this script with the previous install folder." -ForegroundColor Red }
  }
  exit 1
}

# Keep the two most recent earlier versions, remove older ones.
Get-ChildItem $Dest -Directory -Filter "$market.old-*" -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -Skip 2 | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

Step "Result"
$after = (Invoke-Claude plugin list).Out
# Only the blocks of plugins from the devran marketplace: a header line (plugin@marketplace) opens a block, and the next
# header, of any marketplace, closes it, so other plugins' Version and Status lines are not attributed to ours.
$show = $false
foreach ($raw in $after) {
  $line = ConvertTo-AsciiLine $raw
  $t = $line.TrimStart()
  if ($t -match '^(>\s+)?\S+@\S+$') { $show = $t -like '*@devran' }
  if ($show -and ($t -match '^(>\s+)?\S+@devran$|^(Version|Status|Error):')) { Write-Host $line }
}
if (((Get-InstalledNames) -contains 'casework') -and (($after -join "`n") -like '*Dependency "infinity-authoring@Pega"*')) {
  Write-Host ""
  Write-Host "NOTE: casework is installed but cannot load yet. It needs Pega's Infinity Authoring plugin (infinity-authoring@Pega), which this package does not contain." -ForegroundColor Yellow
  Write-Host "      Install and configure that plugin by following Pega's instructions, then restart Claude. See guides\casework-user-guide.md (section 4)." -ForegroundColor Yellow
  Write-Host "      The other plugins are not affected." -ForegroundColor Yellow
}
Write-Host ""
Write-Host "Done. Restart Claude (or start a new Claude Code session), then start requests with:" -ForegroundColor Green
foreach ($p in $sel) { Write-Host "  $(Start-Command $p)" }
Write-Host "Guides: $target\guides"
