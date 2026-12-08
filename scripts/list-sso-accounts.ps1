# Lists AWS accounts and roles available to the "thinkfirst" SSO session.
# Reads the short-lived SSO token from the CLI cache; never prints or stores it.
param([string]$Session = "thinkfirst", [string]$SsoRegion = "ap-southeast-1", [string]$OutFile)
$ErrorActionPreference = "Stop"
$env:AWS_PAGER = ""
$aws = "C:\Program Files\Amazon\AWSCLIV2\aws.exe"
$sha = [System.Security.Cryptography.SHA1]::Create()
$hash = ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($Session))) -replace '-', '').ToLower()
$tok = (Get-Content "$HOME\.aws\sso\cache\$hash.json" -Raw | ConvertFrom-Json).accessToken
$lines = @()
try {
  $accts = (& $aws sso list-accounts --access-token $tok --region $SsoRegion --output json | Out-String | ConvertFrom-Json).accountList
  foreach ($a in $accts) {
    $roles = (& $aws sso list-account-roles --access-token $tok --account-id $a.accountId --region $SsoRegion --output json | Out-String | ConvertFrom-Json).roleList.roleName -join ", "
    $lines += "$($a.accountId) | $($a.accountName) | $roles"
  }
} catch { $lines += "ERROR: $($_.Exception.Message)" }
finally { $tok = $null }
$lines | Set-Content $OutFile
