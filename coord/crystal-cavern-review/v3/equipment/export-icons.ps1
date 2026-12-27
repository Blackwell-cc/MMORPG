$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$dir=(Resolve-Path 'coord/crystal-cavern-review/v3/equipment').Path
$catalog=Get-Content -Raw -LiteralPath (Join-Path $dir 'catalog.json') | ConvertFrom-Json
$iconDir=Join-Path $dir 'icons';New-Item -ItemType Directory -Path $iconDir -Force | Out-Null
foreach($item in $catalog.items){
  $src=[System.Drawing.Bitmap]::FromFile((Join-Path $dir $item.visual.sheet));$cols=if($item.role -eq 'all'){2}else{3};$rows=if($item.role -eq 'all'){1}else{3};$cw=[int][Math]::Floor($src.Width/$cols);$ch=[int][Math]::Floor($src.Height/$rows);$sx=$item.visual.column*$cw;$sy=$item.visual.row*$ch
  # The approved 9-cell painting has two uneven row gaps. Use actual artwork gaps to avoid clipping bow tips or collecting their pixels in the previous row.
  if($item.role -ne "all"){$bounds=@(0,418,807,1254);$sy=$bounds[$item.visual.row];$ch=$bounds[($item.visual.row+1)]-$sy}
  $minX=$cw;$minY=$ch;$maxX=-1;$maxY=-1
  for($y=0;$y -lt $ch;$y++){for($x=0;$x -lt $cw;$x++){if($src.GetPixel($sx+$x,$sy+$y).A -gt 100){$minX=[Math]::Min($minX,$x);$maxX=[Math]::Max($maxX,$x);$minY=[Math]::Min($minY,$y);$maxY=[Math]::Max($maxY,$y)}}}
  if($maxX -lt $minX){throw "No object in $($item.id)"}
  $w=$maxX-$minX+1;$h=$maxY-$minY+1;$scale=224.0/[Math]::Max($w,$h);$tw=[int][Math]::Round($w*$scale);$th=[int][Math]::Round($h*$scale);$canvas=New-Object System.Drawing.Bitmap(256,256,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb);$g=[System.Drawing.Graphics]::FromImage($canvas)
  try{$g.Clear([System.Drawing.Color]::Transparent);$g.CompositingMode=[System.Drawing.Drawing2D.CompositingMode]::SourceCopy;$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality;$g.DrawImage($src,[System.Drawing.Rectangle]::new([int][Math]::Floor((256-$tw)/2),[int][Math]::Floor((256-$th)/2),$tw,$th),[System.Drawing.Rectangle]::new($sx+$minX,$sy+$minY,$w,$h),[System.Drawing.GraphicsUnit]::Pixel);$canvas.Save((Join-Path $iconDir ($item.id+'.png')),[System.Drawing.Imaging.ImageFormat]::Png);Write-Output "$($item.id) $w x $h"}finally{$g.Dispose();$canvas.Dispose();$src.Dispose()}
}
