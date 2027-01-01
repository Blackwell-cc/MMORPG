import assert from "node:assert/strict";
import { test } from "node:test";
import { fashionPreviewPlacement, portraitFoot } from "../src/logic/fashion-preview.ts";
import { V97_GLADE } from "../src/art/ui/v97-art.ts";

test("G7.165 portrait soles sit on the V97 platform anchor after cover cropping at every viewport",()=>{
  const foot={x:213,y:506,width:388,height:524};
  for(const [width,height] of [[260,450],[300,520],[340,410],[410,320]]){
    const p=fashionPreviewPlacement(width!,height!,foot);
    const scale=p.width/foot.width;
    const cover=Math.max(width!/V97_GLADE.size[0],height!/V97_GLADE.size[1]);
    const groundY=(height!-V97_GLADE.size[1]*cover)/2+V97_GLADE.foot[1]*cover;
    assert.ok(Math.abs(p.left+foot.x*scale-width!/2)<.001);
    assert.ok(Math.abs(p.top+foot.y*scale-groundY)<.001);
    assert.ok(Math.abs(p.height/foot.height-scale)<1e-9);
  }
});

test("G7.165 transparent padding, offset boots and a stray pixel do not move the ground anchor",()=>{
  const width=100,height=140,rgba=new Uint8ClampedArray(width*height*4);
  const fill=(left:number,top:number,right:number,bottom:number)=>{
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)rgba[(y*width+x)*4+3]=255;
  };
  fill(27,116,43,131);fill(53,115,72,129);
  fill(4,105,12,139);fill(50,138,51,139);
  assert.deepEqual(portraitFoot(rgba,width,height),{x:49.5,y:131,width,height});
});
