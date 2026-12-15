import {createRequire} from 'node:module';
import fs from 'node:fs';
const {PNG} = createRequire(import.meta.url)('pngjs');
const sheet = PNG.sync.read(fs.readFileSync(new URL('./atlas.png',import.meta.url)));
const regions = {east:[10,2,776,480], south:[38,564,784,440], tent:[916,540,536,448]};
for(const [name,[x,y,width,height]] of Object.entries(regions)){
  const frame = new PNG({width,height});
  PNG.bitblt(sheet,frame,x,y,width,height,0,0);
  for(let i=3;i<frame.data.length;i+=4) if(frame.data[i]<=5)frame.data[i]=0;
  fs.writeFileSync(new URL('../../final/village-gates-live/'+name+'.png',import.meta.url),PNG.sync.write(frame));
}

// G9.22 west replacement. The exported source has a faint matte outside
// the stone silhouette. Restore edge alpha and keep the original RGB.
const west = PNG.sync.read(fs.readFileSync(new URL("./west-stairs.png",import.meta.url)));
if (west.width!==1509 || west.height!==1042) throw Error("Unexpected west source");
for(let i=3;i<west.data.length;i+=4){
  const a=west.data[i];
  west.data[i]=Math.round(255*Math.min(1,Math.max(0,(a-221)/25)));
}
fs.writeFileSync(new URL("../../final/village-gates-live/west.png",import.meta.url), PNG.sync.write(west));
