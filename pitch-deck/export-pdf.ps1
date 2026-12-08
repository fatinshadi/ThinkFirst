# Exports the latest deck (the "Repaired" copy) to PDF with PowerPoint. Writes export-pdf.log.
$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$src = Join-Path $dir "CA26_She++_UNIMAS_Deck  -  Repaired.pptx"
$out = Join-Path $dir "CA26_She++_UNIMAS_Deck.pdf"
$log = Join-Path $dir "export-pdf.log"
"start $(Get-Date -Format s)" | Out-File $log -Encoding utf8
$app = $null; $pres = $null
try {
  $app = New-Object -ComObject PowerPoint.Application
  # Open(FileName, ReadOnly, Untitled, WithWindow)
  $pres = $app.Presentations.Open($src, -1, 0, 0)
  "slides=$($pres.Slides.Count) w=$($pres.PageSetup.SlideWidth) h=$($pres.PageSetup.SlideHeight)" | Out-File $log -Append -Encoding utf8
  $pres.SaveAs($out, 32)   # 32 = ppSaveAsPDF
  "OK $((Get-Item $out).Length) bytes" | Out-File $log -Append -Encoding utf8
} catch {
  "FAILED $($_.Exception.Message)" | Out-File $log -Append -Encoding utf8
} finally {
  if ($pres) { $pres.Close() }
  if ($app -and $app.Presentations.Count -eq 0) { $app.Quit() }
}
