# Read-only IAM check: can the SSO role create/pass a Lambda execution role and the other stack resources?
# Uses the IAM policy simulator. Creates nothing. Writes results line by line to $OutFile.
param([string]$OutFile = "$PSScriptRoot\..\.check-iam.txt")
$env:AWS_PAGER = ""
$env:AWS_PROFILE = "thinkfirst"
$aws = "C:\Program Files\Amazon\AWSCLIV2\aws.exe"
# Account ID is looked up at run time from the signed-in SSO session (never hard-coded).
$acct = (& $aws sts get-caller-identity --query Account --output text 2>$null | Out-String).Trim()
if ($acct -notmatch '^\d{12}$') { Write-Error "Could not read the AWS account ID. Run: aws sso login --profile thinkfirst"; exit 1 }
$R = "ap-southeast-5"
Set-Content $OutFile "started $(Get-Date -Format s)"
function Log([string]$s) { Add-Content $OutFile $s }

# 1. The SSO role ARN (list-roles worked in preflight; get-role may be blocked).
$roleArn = (& $aws iam list-roles --path-prefix /aws-reserved/sso.amazonaws.com/ `
  --query "Roles[?contains(RoleName,'myisb_IsbUsersPS')].Arn | [0]" --output text 2>&1 | Out-String).Trim()
Log "SSO role ARN: $roleArn"

# 2. Simulate each action the deploy needs, against the resource it would touch.
$checks = @(
  @("iam:CreateRole",        "arn:aws:iam::${acct}:role/thinkfirst-lambda-role"),
  @("iam:PutRolePolicy",     "arn:aws:iam::${acct}:role/thinkfirst-lambda-role"),
  @("iam:AttachRolePolicy",  "arn:aws:iam::${acct}:role/thinkfirst-lambda-role"),
  @("iam:PassRole",          "arn:aws:iam::${acct}:role/thinkfirst-lambda-role"),
  @("iam:DeleteRole",        "arn:aws:iam::${acct}:role/thinkfirst-lambda-role"),
  @("lambda:CreateFunction", "arn:aws:lambda:${R}:${acct}:function:thinkfirst-api"),
  @("lambda:AddPermission",  "arn:aws:lambda:${R}:${acct}:function:thinkfirst-api"),
  @("apigateway:POST",       "arn:aws:apigateway:${R}::/apis"),
  @("s3:CreateBucket",       "arn:aws:s3:::thinkfirst-site-${acct}"),
  @("s3:PutBucketPolicy",    "arn:aws:s3:::thinkfirst-site-${acct}"),
  @("s3:PutObject",          "arn:aws:s3:::thinkfirst-site-${acct}/index.html"),
  @("cloudfront:CreateDistribution", "*"),
  @("cloudfront:CreateOriginAccessControl", "*"),
  @("cloudformation:CreateStack", "arn:aws:cloudformation:${R}:${acct}:stack/thinkfirst/*"),
  @("logs:CreateLogGroup",   "arn:aws:logs:${R}:${acct}:log-group:/aws/lambda/thinkfirst-api")
)
$regionCtx = "ContextKeyName=aws:RequestedRegion,ContextKeyValues=$R,ContextKeyType=string"
foreach ($c in $checks) {
  $ctx = if ($c[0] -like "cloudfront:*" -or $c[0] -like "iam:*") { "ContextKeyName=aws:RequestedRegion,ContextKeyValues=us-east-1,ContextKeyType=string" } else { $regionCtx }
  $out = & $aws iam simulate-principal-policy --policy-source-arn $roleArn --action-names $c[0] `
    --resource-arns $c[1] --context-entries $ctx `
    --query "EvaluationResults[0].[EvalDecision,join(',',MatchedStatements[].SourcePolicyId || [''])]" --output text 2>&1 | Out-String
  Log ("{0,-38} {1}" -f $c[0], ($out.Trim() -replace "\s+", " "))
}

# 3. Which services trust the existing sandbox roles (could one be reused as a Lambda role?).
$trust = & $aws iam list-roles --query "Roles[?!starts_with(Path,'/aws-service-role/') && !starts_with(Path,'/aws-reserved/')].{n:RoleName,p:AssumeRolePolicyDocument.Statement[].Principal}" --output json --no-cli-pager 2>&1 | Out-String
Log "--- Existing roles and who may assume them"
Log $trust.Trim()
Log "finished $(Get-Date -Format s)"
