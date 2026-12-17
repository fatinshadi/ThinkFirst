# Full deploy of ThinkFirst to ap-southeast-5 using the "thinkfirst" SSO profile. Safe to re-run.
param(
  [string]$OutFile = "$PSScriptRoot\..\.deploy-full.txt",
  # Alarm emails go here. Never written to the repo: pass it, or set THINKFIRST_ALERT_EMAIL. Empty = no subscription.
  [string]$AlertEmail = $env:THINKFIRST_ALERT_EMAIL,
  [string]$AlertEmail2 = $env:THINKFIRST_ALERT_EMAIL2,
  [string]$AlertEmail3 = $env:THINKFIRST_ALERT_EMAIL3,
  # "false" turns the guardrail off for the Lambda only; the guardrail resource is kept.
  [ValidateSet("true", "false")][string]$GuardrailEnabled = "true"
)
$env:AWS_PAGER = ""
$env:AWS_PROFILE = "thinkfirst"
$aws = "C:\Program Files\Amazon\AWSCLIV2\aws.exe"
$R = "ap-southeast-5"
$stack = "thinkfirst"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$tpl = Join-Path $root "infra\template.yaml"
Set-Content $OutFile "started $(Get-Date -Format s)"
function Log([string]$s) { Add-Content $OutFile "[$(Get-Date -Format HH:mm:ss)] $s" }
function Fail([string]$s) { Log "ERROR: $s"; Log "DONE FAIL"; exit 1 }
function Output([string]$key) {
  (& $aws cloudformation describe-stacks --stack-name $stack --region $R `
    --query "Stacks[0].Outputs[?OutputKey=='$key'].OutputValue | [0]" --output text 2>&1 | Out-String).Trim()
}
function Deploy([string]$origin) {
  Log "cloudformation deploy (Phase=full, AllowedOrigin='$origin', GuardrailEnabled=$GuardrailEnabled) ..."
  $o = & $aws cloudformation deploy --template-file $tpl --stack-name $stack --region $R `
    --capabilities CAPABILITY_NAMED_IAM --parameter-overrides Phase=full "AllowedOrigin=$origin" "AlertEmail=$AlertEmail" "AlertEmail2=$AlertEmail2" "AlertEmail3=$AlertEmail3" "GuardrailEnabled=$GuardrailEnabled" `
    --tags project=thinkfirst --no-fail-on-empty-changeset 2>&1 | Out-String
  $c = $LASTEXITCODE
  Log "deploy exit=$c $($o.Trim())"
  if ($c -ne 0) {
    $ev = & $aws cloudformation describe-stack-events --stack-name $stack --region $R `
      --query "StackEvents[?contains(ResourceStatus,'FAILED')] | [0:8].[LogicalResourceId,ResourceStatus,ResourceStatusReason]" --output text 2>&1 | Out-String
    Fail "stack deploy failed. Recent failures:`n$($ev.Trim())"
  }
}

# 1. Stack (pass 1 creates everything; CloudFront takes several minutes).
$existing = Output "SiteUrl"
if ($existing -notmatch "^https://") { $existing = "" }
Deploy $existing
$site = Output "SiteUrl"
if ($site -notmatch "^https://") { Fail "no SiteUrl output: $site" }

# 2. Pass 2: lock CORS + Lambda ALLOWED_ORIGIN to the CloudFront origin.
if ($existing -ne $site) { Deploy $site }
$bucket = Output "SiteBucketName"
$distId = Output "DistributionId"
Log "site=$site bucket=$bucket dist=$distId"

# 3. Lambda code.
$build = Join-Path $root "build"
New-Item -ItemType Directory -Force $build | Out-Null
$zip = Join-Path $build "lambda.zip"
Remove-Item $zip -ErrorAction SilentlyContinue
Compress-Archive -Path (Join-Path $root "backend\index.mjs") -DestinationPath $zip
$u = & $aws lambda update-function-code --function-name thinkfirst-api --zip-file "fileb://$zip" --region $R `
  --query "LastUpdateStatus" --output text 2>&1 | Out-String
Log "lambda update exit=$LASTEXITCODE $($u.Trim())"
if ($LASTEXITCODE -ne 0) { Fail "lambda code upload failed" }
& $aws lambda wait function-updated-v2 --function-name thinkfirst-api --region $R 2>&1 | Out-Null
Log "lambda wait exit=$LASTEXITCODE"

# 4. Frontend files.
$s = & $aws s3 sync (Join-Path $root "frontend") "s3://$bucket" --delete --region $R `
  --cache-control "no-cache" --exclude "*" --include "index.html" --include "style.css" --include "app.js" 2>&1 | Out-String
Log "s3 sync exit=$LASTEXITCODE $($s.Trim())"
if ($LASTEXITCODE -ne 0) { Fail "s3 sync failed" }

# 5. CloudFront cache.
$inv = & $aws cloudfront create-invalidation --distribution-id $distId --paths "/*" --query "Invalidation.Id" --output text 2>&1 | Out-String
Log "invalidation exit=$LASTEXITCODE $($inv.Trim())"

# 6. Smoke tests through CloudFront.
Start-Sleep 10
try {
  $page = Invoke-WebRequest -Uri $site -UseBasicParsing -TimeoutSec 30
  Log "GET / -> $($page.StatusCode), has title: $($page.Content -match '<title>ThinkFirst\b'), has AI notice: $($page.Content -match 'ThinkFirst uses AI\. Answers may be wrong')"
} catch { Log "GET / failed: $($_.Exception.Message)" }
$body = @{ action = "scaffold"; topic = "Should schools ban phones?"; audience = "school board"; stance = "Yes, mostly during class." } | ConvertTo-Json
for ($i = 1; $i -le 3; $i++) {
  try {
    $r = Invoke-RestMethod -Uri "$site/api" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 40
    Log "POST /api scaffold OK:`n$($r.text)"
    break
  } catch {
    Log "POST /api attempt $i failed: $($_.Exception.Message)"
    Start-Sleep 15
  }
}
Log "SITE_URL $site"
Log "DONE OK"
