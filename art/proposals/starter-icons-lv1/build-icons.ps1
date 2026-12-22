$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$assetRoot = Join-Path $projectRoot 'packages/client/public/art/novice-b-items'
$records = @()
foreach ($entry in @(
  @{ Name = 'starter-sword'; Source = 'starterSword.png'; Rotate = $true },
  @{ Name = 'starter-shield'; Source = 'starterShield.png'; Rotate = $false }
)) {
  $sourcePath = Join-Path $assetRoot $entry.Source
  $source = [System.Drawing.Bitmap]::FromFile($sourcePath)
  if ($entry.Rotate) { $source.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
  $canvas = New-Object System.Drawing.Bitmap(256, 256, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($canvas)
  try {
    $graphics.Clear([System.Drawing.Color]::Transparent)
    $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $scale = 216.0 / [Math]::Max($source.Width, $source.Height)
    $width = [int][Math]::Round($source.Width * $scale)
    $height = [int][Math]::Round($source.Height * $scale)
    $graphics.DrawImage($source, [System.Drawing.Rectangle]::new([int][Math]::Floor((256-$width)/2), [int][Math]::Floor((256-$height)/2), $width, $height))
    $outputPath = Join-Path $assetRoot ($entry.Name + '.png')
    $canvas.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $top = 256; $bottom = -1; $pixels = 0
    for ($y=0; $y -lt 256; $y++) { for ($x=0; $x -lt 256; $x++) {
      if ($canvas.GetPixel($x,$y).A -gt 8) { $top=[Math]::Min($top,$y); $bottom=[Math]::Max($bottom,$y); $pixels++ }
    } }
    $records += [ordered]@{
      itemTypeId = $(if ($entry.Rotate) {'weapon.starter-sword'} else {'offhand.starter-shield'})
      source = ('packages/client/public/art/novice-b-items/' + $entry.Source)
      sourceSha256 = (Get-FileHash -LiteralPath $sourcePath -Algorithm SHA256).Hash.ToLower()
      output = ('packages/client/public/art/novice-b-items/' + $entry.Name + '.png')
      outputSha256 = (Get-FileHash -LiteralPath $outputPath -Algorithm SHA256).Hash.ToLower()
      width = 256; height = 256; alpha = $true
      content = [Math]::Round(($bottom-$top+1)/256.0, 3)
      visiblePixels = $pixels
      transform = $(if ($entry.Rotate) {'rotate 270 degrees; contain 216px; center'} else {'contain 216px; center'})
    }
  } finally { $graphics.Dispose(); $canvas.Dispose(); $source.Dispose() }
}
$manifest = [ordered]@{
  task = 'G7.105'
  status = 'Uses approved Novice B weapon artwork; prepared for lead integration review'
  method = 'Deterministic icon export; original weapon paintings preserved; no image generation or redraw'
  level = 1
  badges = 'Game UI supplies rarity and level; no baked-in frame or text'
  icons = $records
}
$json = ($manifest | ConvertTo-Json -Depth 8) + "`n"
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot 'manifest.json'), $json, [System.Text.UTF8Encoding]::new($false))
$records | ForEach-Object { Write-Output ($_.itemTypeId + ': 256x256 RGBA, content ' + $_.content) }
