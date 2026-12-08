# Makes one WAV per narration line with the built-in Windows voice (offline, nothing is uploaded).
$ErrorActionPreference = "Stop"
$dir = $PSScriptRoot
$out = Join-Path $dir "out\tts"
New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$female = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Gender -eq "Female" -and $_.Enabled } | Select-Object -First 1
if ($female) { $s.SelectVoice($female.VoiceInfo.Name) }
$s.Rate = 0
$lines = Get-Content (Join-Path $dir "narration.json") -Raw | ConvertFrom-Json
foreach ($l in $lines) {
  $s.SetOutputToWaveFile((Join-Path $out ($l.id + ".wav")))
  $s.Speak($l.say)
}
$s.SetOutputToNull()
$s.Dispose()
"tts-done " + $lines.Count
