# Pack the approved item atlas into 256x256 runtime sprite slots, like Crystal Explorer.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$source = [System.Drawing.Bitmap]::FromFile((Resolve-Path 'coord/crystal-15-art/icons.png').Path)
$dest = (Resolve-Path 'packages/client/public/art/crystal-cavern/items').Path
$catalog = Get-Content -Raw -Encoding UTF8 'coord/crystal-15-art/catalog.json' | ConvertFrom-Json
$names = 'helm','sword','shield','hat','staff','book','hood','bow','quiver','coat','legs'
# The ivory sheet has irregular gutters. Key only the matte connected to the outer edge
# plus the empty triangle between string and wood. Preserve highlights inside dark outlines.
Add-Type -ReferencedAssemblies @([System.Drawing.Bitmap].Assembly.Location,[System.Drawing.Color].Assembly.Location) -TypeDefinition @"
using System;
using System.Drawing;
public static class WardenAtlas {
 public static Bitmap Extract(Bitmap src,int cx,int cy,bool bow){
  var a=src.Clone(new Rectangle(cx-177,cy-177,354,354),System.Drawing.Imaging.PixelFormat.Format32bppArgb);
  var q=new int[354*354]; int start=0,end=0;
  Action<int,int> add=(x,y)=>{
    if(x<0||x>=354||y<0||y>=354)return;
    var p=a.GetPixel(x,y);
    if(p.A==0||p.G<164||p.R<170||p.B<145)return;
    a.SetPixel(x,y,Color.Transparent); q[end++]=y*354+x;
  };
  add(0,0);if(bow)add(169,188);
  while(start<end){int t=q[start++],x=t%354,y=t/354;add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1);}
  return a;
 }
}
"@
try {
  for($i=0;$i -lt $names.Count;$i++){
    $center=$catalog.items[$i].center
    if($i -eq 4){$center[0]=574}
    $tile=[WardenAtlas]::Extract($source,$center[0],$center[1],($i -eq 7))
    $canvas=[System.Drawing.Bitmap]::new(256,256)
    $g=[System.Drawing.Graphics]::FromImage($canvas)
    try{
      $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.DrawImage($tile,6,6,244,244)
      $canvas.Save((Join-Path $dest ('cv-warden-'+$names[$i]+'.png')),[System.Drawing.Imaging.ImageFormat]::Png)
    }finally{$g.Dispose();$canvas.Dispose();$tile.Dispose()}
  }
}finally{$source.Dispose()}
