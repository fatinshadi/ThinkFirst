# Renders the Finale deck with PowerPoint: a PDF next to the .pptx and one PNG per slide in build\deckcheck (for checking).
$ErrorActionPreference = "Stop"
$deck = Join-Path $PSScriptRoot "CA26_She++_UNIMAS_Finale_Deck.pptx"
$pdf = Join-Path $PSScriptRoot "CA26_She++_UNIMAS_Finale_Deck.pdf"
$png = Join-Path (Resolve-Path (Join-Path $PSScriptRoot "..\..")) "build\deckcheck"
New-Item -ItemType Directory -Force $png | Out-Null
Get-ChildItem $png -Filter *.png -ErrorAction SilentlyContinue | Remove-Item
$app = New-Object -ComObject PowerPoint.Application
try {
  $p = $app.Presentations.Open($deck, $true, $false, $false)
  $p.SaveAs($pdf, 32)
  $i = 0
  foreach ($s in $p.Slides) { $i++; $s.Export((Join-Path $png ("slide{0:D2}.png" -f $i)), "PNG", 1600, 900) }
  $p.Close()
  [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($p)
  "RENDERED slides=$i"
} finally {
  $app.Quit()
  [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($app)
  [GC]::Collect(); [GC]::WaitForPendingFinalizers()
}
