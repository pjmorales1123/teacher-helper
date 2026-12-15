# Run from a T3-registered teacher-helper checkout. Start T3 Code first.
[CmdletBinding()]
param(
  [string]$Project = (Get-Location).Path,
  [string]$Provider,
  [string]$Model,
  [switch]$Preview
)
$ErrorActionPreference = 'Stop'
$source = 'claude/levels-grammar-foundations'
$taskBranch = 'levels/t3-foundations-core'
$prompt = @'
Build LEVELS v2 in the new levels/t3-foundations-core worktree only. Verify the branch before editing. Read AGENTS.md if present, docs/levels-v2/README.md, PROGRESS.md and TICKETS.md. Work through tickets 01 to 07 in order. First reproduce the guessing problem in memory, then implement the content validator, opt-in schema, independent mastery reducer, prerequisites, session picker and student endpoints. Follow CONTRACT.md. Use synthetic data only. Preserve all legacy ranks, grades and APIs. Run tests for each ticket, record evidence and remaining issues in PROGRESS.md, commit locally by ticket and continue. If blocked, report the exact problem. Never deploy, push, force, inspect secrets or touch other worktrees. Finish with commit IDs, tests, changed paths and any gaps for Codex review.
'@
if ($Preview) { Write-Output $prompt; return }
if (!$Provider -or !$Model) { throw 'Pass -Provider and -Model using the exact T3 instance ID and model slug for Sonnet or Antigravity.' }
if ($Provider -notmatch '^[a-zA-Z0-9._:-]+$' -or $Model -notmatch '^[a-zA-Z0-9._:/-]+$') { throw 'Invalid provider or model ID.' }
$null = Get-Command t3 -ErrorAction Stop
Push-Location -LiteralPath $Project
try {
  $remote = git remote get-url origin
  if ($LASTEXITCODE -ne 0 -or $remote -notmatch 'github\.com[:/]pjmorales1123/teacher-helper(\.git)?/?$') { throw 'Expected origin pjmorales1123/teacher-helper.' }
  git fetch --no-tags origin "refs/heads/${source}:refs/remotes/origin/${source}"
  if ($LASTEXITCODE -ne 0) { throw 'Could not fetch source branch.' }
  $base = git rev-parse --verify "refs/remotes/origin/$source"
  if ($LASTEXITCODE -ne 0) { throw 'No source commit.' }
  git cat-file -e "${base}:docs/levels-v2/TICKETS.md"
  if ($LASTEXITCODE -ne 0) { throw 'Missing task plan.' }
  git show-ref --verify --quiet "refs/heads/$taskBranch"
  if ($LASTEXITCODE -eq 0) { throw 'Work branch already exists. Resume its thread in T3 instead of creating a duplicate.' }
  t3 thread list --project . --json | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Open this project in T3 Code and check server access.' }
  $prompt | t3 thread start --provider $Provider --model $Model --title 'LEVELS v2 - tickets 01 to 07' --worktree $base --branch $taskBranch . -
  if ($LASTEXITCODE -ne 0) { throw 'Check T3 thread list before retrying.' }
} finally { Pop-Location }
