# Step 1: deploy only the Lambda execution role (Phase=role) to test whether the sandbox allows it.
param([string]$OutFile = "$PSScriptRoot\..\.deploy-role.txt")
$env:AWS_PAGER = ""
$env:AWS_PROFILE = "thinkfirst"
$aws = "C:\Program Files\Amazon\AWSCLIV2\aws.exe"
$R = "ap-southeast-5"
$stack = "thinkfirst"
$tpl = Join-Path $PSScriptRoot "..\infra\template.yaml"
Set-Content $OutFile "started $(Get-Date -Format s)"
function Log([string]$s) { Add-Content $OutFile $s }

$v = & $aws cloudformation validate-template --template-body "file://$tpl" --region $R --query "Description" --output text 2>&1 | Out-String
Log "validate exit=$LASTEXITCODE $($v.Trim())"
if ($LASTEXITCODE -ne 0) { Log "DONE FAIL"; exit 1 }

$d = & $aws cloudformation deploy --template-file $tpl --stack-name $stack --region $R `
  --capabilities CAPABILITY_NAMED_IAM --parameter-overrides Phase=role `
  --tags project=thinkfirst --no-fail-on-empty-changeset 2>&1 | Out-String
$code = $LASTEXITCODE
Log "deploy exit=$code"
Log $d.Trim()

$ev = & $aws cloudformation describe-stack-events --stack-name $stack --region $R `
  --query "StackEvents[?contains(ResourceStatus,'FAILED')].[LogicalResourceId,ResourceStatus,ResourceStatusReason]" --output text 2>&1 | Out-String
Log "--- failed events"
Log $ev.Trim()
$st = & $aws cloudformation describe-stacks --stack-name $stack --region $R --query "Stacks[0].[StackStatus,Outputs[0].OutputValue]" --output text 2>&1 | Out-String
Log "--- stack: $($st.Trim())"
Log $(if ($code -eq 0) { "DONE OK" } else { "DONE FAIL" })
