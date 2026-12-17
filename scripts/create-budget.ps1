# Checklist C1: a whole-account monthly cost budget with email alerts at 50% and 75% (actual) and 100% (forecast).
# Credits are left out, so usage paid by the sandbox credit still counts. Emails are passed in, never stored here.
# Usage: .\scripts\create-budget.ps1 -Emails "a@example.com","b@example.com" [-Usd 20]
# Safe to re-run: if the budget already exists, nothing is changed.
param(
  [Parameter(Mandatory = $true)][string[]]$Emails,
  [double]$Usd = 20,
  [string]$Name = "thinkfirst-monthly-usd"
)
$env:AWS_PAGER = ""
$env:AWS_PROFILE = "thinkfirst"
$aws = "C:\Program Files\Amazon\AWSCLIV2\aws.exe"
$account = (& $aws sts get-caller-identity --query Account --output text).Trim()
if ($LASTEXITCODE -ne 0) { Write-Output "ERROR: not logged in (run aws sso login --profile thinkfirst)"; exit 1 }

$existing = & $aws budgets describe-budgets --account-id $account --query "Budgets[?BudgetName=='$Name'].BudgetName" --output text 2>&1
if ($existing -match $Name) { Write-Output "Budget $Name already exists. Nothing changed."; exit 0 }

$subs = @($Emails | Where-Object { $_ } | ForEach-Object { @{ SubscriptionType = "EMAIL"; Address = $_ } })
$notes = @(
  @{ Notification = @{ NotificationType = "ACTUAL"; ComparisonOperator = "GREATER_THAN"; Threshold = 50; ThresholdType = "PERCENTAGE" }; Subscribers = $subs },
  @{ Notification = @{ NotificationType = "ACTUAL"; ComparisonOperator = "GREATER_THAN"; Threshold = 75; ThresholdType = "PERCENTAGE" }; Subscribers = $subs },
  @{ Notification = @{ NotificationType = "FORECASTED"; ComparisonOperator = "GREATER_THAN"; Threshold = 100; ThresholdType = "PERCENTAGE" }; Subscribers = $subs }
)
$budget = @{
  BudgetName = $Name; BudgetType = "COST"; TimeUnit = "MONTHLY"
  BudgetLimit = @{ Amount = "$Usd"; Unit = "USD" }
  CostTypes = @{ IncludeCredit = $false; IncludeRefund = $false }
}
# Write the JSON to temporary files (the CLI reads them with file://) so quoting cannot break, then delete them.
$b = New-TemporaryFile; $n = New-TemporaryFile
try {
  $budget | ConvertTo-Json -Depth 5 | Set-Content $b -Encoding ascii
  ConvertTo-Json -InputObject $notes -Depth 6 | Set-Content $n -Encoding ascii
  & $aws budgets create-budget --account-id $account --budget "file://$b" --notifications-with-subscribers "file://$n" 2>&1 | Write-Output
  if ($LASTEXITCODE -ne 0) { Write-Output "ERROR: create-budget failed (exit $LASTEXITCODE)"; exit 1 }
  Write-Output "Created budget ${Name}: USD $Usd per month, alerts at 50%, 75% (actual) and 100% (forecast) to $($subs.Count) email(s)."
} finally { Remove-Item $b, $n -ErrorAction SilentlyContinue }
