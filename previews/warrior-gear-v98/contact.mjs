import {data,createCanvas,Path2D,sources} from './data.mjs';
import {createLook} from './gear.mjs';
import {writeFileSync} from 'node:fs';
globalThis.Path2D=Path2D;
const images=await sources(),figure=createLook(createCanvas,images,data);
const bits=Number(process.argv[2]||15);
const w=270,h=285,canvas=createCanvas(w*6,h*4),c=canvas.getContext('2d');
for(let i=0;i<24;i++){
  let x=(i%6)*w,y=Math.floor(i/6)*h;
  c.fillStyle=i%2?'#466455':'#56806d';c.fillRect(x,y,w,h);
  c.font='15px Arial';c.fillStyle='#f7d976';c.fillText(String(i<9?i:'a'+(i-9)),x+5,y+18);
  c.drawImage(images.shadow,x+42,y+211,162,37);
  figure.paint(c,i,bits,x+(i<9?142:121),y+229,1.6,1,0);
}
writeFileSync(process.argv[3],canvas.toBuffer('image/png'));
