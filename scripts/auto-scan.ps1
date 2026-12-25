# Unattended scan: reads Upwork in his everyday Chrome and emails him the shortlist.
#   powershell -File scripts\auto-scan.ps1             run one now
#   powershell -File scripts\auto-scan.ps1 -Install    schedule 08:00, 17:00 and 22:00 every day
#   powershell -File scripts\auto-scan.ps1 -Uninstall  remove the schedule
param([switch]$Install, [switch]$Uninstall)
$task = 'Upwork Job Scout'

if ($Uninstall) { Unregister-ScheduledTask -TaskName $task -Confirm:$false; return }
if ($Install) {
  $run = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`""
  $times = '08:00', '17:00', '22:00' | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ }
  # StartWhenAvailable: a run missed while the PC was off or asleep starts once it is back.
  $opts = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
  Register-ScheduledTask -TaskName $task -Action $run -Trigger $times -Settings $opts -Force | Out-Null
  Get-ScheduledTaskInfo -TaskName $task | Select-Object TaskName, NextRunTime
  return
}

Set-Location (Split-Path $PSScriptRoot)
if (-not $env:SCOUT_BROWSER) { $env:SCOUT_BROWSER = 'everyday' }
$hour = (Get-Date).Hour
$slot = if ($hour -lt 12) { 'morning' } elseif ($hour -lt 20) { 'evening' } else { 'night' }
$log = 'data\auto-scan.log'
"=== $(Get-Date -Format 'yyyy-MM-dd HH:mm') $slot" | Out-File $log -Append -Encoding utf8

# Only these tools can run; anything else is denied without a prompt.
$allow = 'Bash(node scripts/fetch.js *)', 'Bash(node scripts/store.js *)', 'Edit(data/tmp/**)', 'mcp__claude_ai_Gmail__send_message'
try {
  # The empty pipe closes stdin, which claude -p would otherwise wait on.
  '' | & claude -p "/scan auto $slot" --permission-mode dontAsk --tools 'Bash,Read,Write,ToolSearch' --allowedTools $allow |
    Out-File $log -Append -Encoding utf8
  "exit code $LASTEXITCODE" | Out-File $log -Append -Encoding utf8
} finally {
  node scripts\fetch.js detach | Out-File $log -Append -Encoding utf8
  node scripts\cleanup.js
}
