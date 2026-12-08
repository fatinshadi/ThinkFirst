# Grabs a few still frames from the finished video so it can be checked without playing it.
Set-Location (Join-Path $PSScriptRoot "out")
$ff = (Get-ChildItem (Join-Path $PSScriptRoot "tools") -Recurse -Filter ffmpeg.exe | Select-Object -First 1).FullName
foreach ($t in 5, 70, 118) {
  & $ff -nostdin -y -hide_banner -loglevel error -ss $t -i "CA26_She++_UNIMAS_Demo.mp4" -frames:v 1 -vf "scale=960:-1" ("check_" + $t + ".png")
}
"done" | Set-Content "check-done.txt"
