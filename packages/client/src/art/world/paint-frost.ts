type Context=CanvasRenderingContext2D;
type View={x:number;y:number;width:number;height:number};
export function glint(seed:number,seconds:number){return Math.pow(Math.max(0,Math.sin(seconds*1.23+seed*.017)),10)}
export function saltMote(i:number,seconds:number){
 return {x:((i*347+seconds*35)%1640)+12,y:((i*197-seconds*9)%850+850)%850+45};
}
export function paintFrost(c:Context,file:string,seed:number,w:number,h:number,ax:number,ay:number,t:number){
 if(file!=="props/bell.webp"&&file!=="props/crystal.webp"&&file!=="props/ice.webp")return;
 c.save();c.translate(-ax,-ay);c.globalCompositeOperation="lighter";
 for(let i=0;i<5;i++){
  const a=glint(seed+i*269,t);if(a<.03)continue;
  const x=w*(.18+(i*.173)% .69),y=h*(.12+(i*.217)%.68),r=4+a*12;
  c.globalAlpha*=a;
  c.strokeStyle="#ebfffe";c.lineWidth=1.3;
  c.beginPath();c.moveTo(x-r,y);c.lineTo(x+r,y);c.moveTo(x,y-r);c.lineTo(x,y+r);c.stroke();
  c.globalAlpha/=a;
 }
 c.restore();
}
export function saltWind(c:Context,v:View,t:number){
 c.save();c.strokeStyle="#e4f5ff";c.lineWidth=1.2;
 for(let i=0;i<48;i++){
  const p=saltMote(i,t),x=p.x*7840/1672,y=p.y*4410/941;
  if(x<v.x-20||x>v.x+v.width+20||y<v.y-20||y>v.y+v.height+20)continue;
  c.globalAlpha=.1+glint(i*87,t)*.28;
  c.beginPath();c.moveTo(x-7,y+1.5);c.lineTo(x+7,y-1.5);c.stroke();
 }
 c.restore();
}
