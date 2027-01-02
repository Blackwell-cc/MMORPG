const fs=require('node:fs');const path=require('node:path');const sharp=require(process.env.UPCLASS_SHARP_MODULE||'sharp');
// Source image is approved-review art only. These measured bounds are for a clean preview grid,
// so an adjacent sleeve never appears in the trousers icon. Source is retained unchanged.
const bounds=[[37,19,382,364],[459,15,819,388],[893,18,1132,375],[1224,14,1563,383],[1635,7,1941,388],[28,407,383,769],[446,404,808,773],[881,407,1125,776],[1225,391,1550,778],[1632,402,1892,779]];
const input=path.join(__dirname,'equipment-v1.png');
(async()=>{const cells=await Promise.all(bounds.map(async ([x0,y0,x1,y1],i)=>{const buf=await sharp(input).extract({left:x0-3,top:y0-3,width:x1-x0+7,height:y1-y0+7}).resize(236,236,{fit:'contain',background:'#faf5ec'}).extend({top:10,bottom:10,left:10,right:10,background:'#faf5ec'}).png().toBuffer();return {input:buf,left:(i%5)*256,top:Math.floor(i/5)*256};}));await sharp({create:{width:1280,height:512,channels:3,background:'#faf5ec'}}).composite(cells).png().toFile(path.join(__dirname,'equipment-preview.png'));console.log('10 complete isolated equipment preview cells');})().catch(e=>{console.error(e);process.exitCode=1});
