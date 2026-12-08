# Read-only preflight checks for ThinkFirst. Creates no resources.
# Uses the "thinkfirst" SSO profile only.
param([string]$OutFile = "$PSScriptRoot\..\.preflight.txt")
$env:AWS_PAGER = ""
$env:AWS_PROFILE = "thinkfirst"
$R = "ap-southeast-5"
$aws = "C:\Program Files\Amazon\AWSCLIV2\aws.exe"
$log = New-Object System.Collections.Generic.List[string]

function Run([string]$label, [string[]]$a) {
  $out = & $aws @a 2>&1 | Out-String
  $log.Add("=== $label (exit $LASTEXITCODE)")
  $log.Add($out.Trim())
  return $out
}

$id = Run "Caller identity" @("sts", "get-caller-identity", "--region", $R, "--output", "json")
$acct = ($id | ConvertFrom-Json -ErrorAction SilentlyContinue).Account

Run "Region opt-in status" @("account", "get-region-opt-status", "--region-name", $R, "--region", "us-east-1", "--output", "text") | Out-Null
Run "Lambda read in $R" @("lambda", "list-functions", "--region", $R, "--max-items", "1", "--query", "length(Functions)", "--output", "text") | Out-Null
Run "API Gateway read in $R" @("apigatewayv2", "get-apis", "--region", $R, "--query", "length(Items)", "--output", "text") | Out-Null
Run "CloudFormation read in $R" @("cloudformation", "list-stacks", "--region", $R, "--query", "length(StackSummaries)", "--output", "text") | Out-Null
Run "S3 list buckets" @("s3api", "list-buckets", "--query", "length(Buckets)", "--output", "text") | Out-Null

# Find the SSO role behind the session and read its own policies.
$roleName = Run "SSO role lookup" @("iam", "list-roles", "--path-prefix", "/aws-reserved/sso.amazonaws.com/", "--query", "Roles[?contains(RoleName,'myisb_IsbUsersPS')].RoleName | [0]", "--output", "text")
$roleName = $roleName.Trim()
if ($roleName -and $roleName -ne "None" -and $roleName -notmatch "error") {
  Run "SSO role attached managed policies" @("iam", "list-attached-role-policies", "--role-name", $roleName, "--output", "json") | Out-Null
  $inline = Run "SSO role inline policy names" @("iam", "list-role-policies", "--role-name", $roleName, "--query", "PolicyNames", "--output", "text")
  $names = if ($inline -match "\[ERROR\]") { @() } else { $inline.Trim() -split "\s+" | Where-Object { $_ -and $_ -ne "None" } }
  foreach ($p in $names) {
    Run "Inline policy $p" @("iam", "get-role-policy", "--role-name", $roleName, "--policy-name", $p, "--query", "PolicyDocument", "--output", "json") | Out-Null
  }
  $roleArn = (& $aws iam get-role --role-name $roleName --query "Role.Arn" --output text 2>&1 | Out-String).Trim()
  $actions = @(
    "iam:CreateRole", "iam:PutRolePolicy", "iam:AttachRolePolicy", "iam:PassRole", "iam:DeleteRole",
    "lambda:CreateFunction", "lambda:AddPermission",
    "apigateway:POST", "s3:CreateBucket", "s3:PutBucketPolicy", "s3:PutObject",
    "cloudfront:CreateDistribution", "cloudfront:CreateOriginAccessControl",
    "cloudformation:CreateStack", "bedrock:InvokeModel", "logs:CreateLogGroup"
  )
  $simArgs = @("iam", "simulate-principal-policy", "--policy-source-arn", $roleArn, "--action-names") + $actions +
    @("--context-entries", "ContextKeyName=aws:RequestedRegion,ContextKeyValues=$R,ContextKeyType=string",
      "--query", "EvaluationResults[].[EvalActionName,EvalDecision]", "--output", "text")
  Run "IAM policy simulation (region $R)" $simArgs | Out-Null
}

# Existing roles that look like sandbox-provided Lambda roles or boundaries.
Run "Existing non-service roles" @("iam", "list-roles", "--query", "Roles[?!starts_with(Path,'/aws-service-role/') && !starts_with(Path,'/aws-reserved/')].[RoleName,PermissionsBoundary.PermissionsBoundaryArn]", "--output", "text") | Out-Null
Run "Customer managed policies" @("iam", "list-policies", "--scope", "Local", "--query", "Policies[].PolicyName", "--output", "text") | Out-Null

# Bedrock availability in ap-southeast-5.
Run "Bedrock Anthropic models in $R" @("bedrock", "list-foundation-models", "--region", $R, "--by-provider", "anthropic", "--query", "modelSummaries[].[modelId,join(',',inferenceTypesSupported)]", "--output", "text") | Out-Null
Run "Bedrock Amazon models in $R" @("bedrock", "list-foundation-models", "--region", $R, "--by-provider", "amazon", "--query", "modelSummaries[?contains(modelId,'nova')].[modelId,join(',',inferenceTypesSupported)]", "--output", "text") | Out-Null
$prof = Run "Bedrock inference profiles in $R" @("bedrock", "list-inference-profiles", "--region", $R, "--output", "json")
$log.Add("=== Profile routing (Haiku 4.5 / Nova 2 Lite)")
try {
  foreach ($p in ($prof | ConvertFrom-Json).inferenceProfileSummaries) {
    if ($p.inferenceProfileId -match "haiku-4-5|nova-2-lite") {
      $regions = ($p.models | ForEach-Object { ($_.modelArn -split ":")[3] }) -join ","
      $log.Add("$($p.inferenceProfileId) -> $regions")
    }
  }
} catch { $log.Add("Could not parse profiles") }

# One tiny invocation per candidate to see what actually works.
$msg = '[{"role":"user","content":[{"text":"Reply with the single word OK."}]}]'
$msgFile = Join-Path $PSScriptRoot "..\.preflight-msg.json"
Set-Content -Path $msgFile -Value $msg -Encoding ascii
foreach ($m in @(
    "anthropic.claude-haiku-4-5-20251001-v1:0", "apac.anthropic.claude-haiku-4-5-20251001-v1:0", "global.anthropic.claude-haiku-4-5-20251001-v1:0",
    "amazon.nova-2-lite-v1:0", "apac.amazon.nova-2-lite-v1:0", "global.amazon.nova-2-lite-v1:0")) {
  Run "Converse test $m" @("bedrock-runtime", "converse", "--region", $R, "--model-id", $m, "--messages", "file://$msgFile",
    "--inference-config", "maxTokens=5", "--query", "output.message.content[0].text", "--output", "text") | Out-Null
}
Remove-Item $msgFile -ErrorAction SilentlyContinue

$log | Set-Content $OutFile
