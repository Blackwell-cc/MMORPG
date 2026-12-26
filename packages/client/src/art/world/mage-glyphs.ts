// Mage class 1 · world-pixel ornaments. Motion is a function of spell time,
// never frame count. Every transform and composite mode stays inside its layer.
export type C = CanvasRenderingContext2D;
export type Point = {x:number;y:number};
export const tau=Math.PI*2;
export const sat=(v:number)=>Math.max(0,Math.min(1,v));
export const out=(v:number)=>1-(1-sat(v))**3;
export const seed=(i:number)=>{const v=Math.sin(3.1+i*87.131)*817.201;return v-Math.floor(v)};
export const tones={
  fire:["#fff7b0","#ffaf23","#ff4512","#791330"],
  ice:["#efffff","#84f6ff","#2797f8","#093e90"],
  lightning:["#fff8ff","#e0aeff","#954aff","#3c1989"],
  earth:["#fff4b3","#ffbd4c","#cf6a28","#552830"],
  cooldown:["#fff6ba","#77ffe0","#27b8aa","#16404f"],
  haste:["#fff8c4","#99d6ff","#5a7aff","#26366c"],
  mana:["#edffff","#58efff","#1585f9","#193e9c"],
} as const;
export type Tone=typeof tones[keyof typeof tones];
export function line(c:C,points:number[],color:string,width=0){
  c.beginPath();c.moveTo(points[0]!,points[1]!);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i]!,points[i+1]!);
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  else {c.closePath();c.fillStyle=color;c.fill()}
}
export function oval(c:C,x:number,y:number,w:number,h:number,color:string,width=0,start=0,end=tau) {
  if(w<=0 || h<=0)return;
  c.beginPath();c.ellipse(x,y,w,h,0,start,end);
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  else {c.fillStyle=color;c.fill()}
}
export function glow(c:C,x:number,y:number,r:number,color:string) {
  if(r<=0)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.35,color+"99");g.addColorStop(1,color+"00");
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
export function star(c:C,x:number,y:number,r:number,color:string){
  line(c,[x-r,y,x-r*.21,y-r*.21,x,y-1.54*r,x+r*.21,y-r*.21,x+r,y,x+r*.21,y+r*.21,x,y+1.54*r,x-r*.21,y+r*.21],color);
}

// Double inset ring and the eight gilded compass points from the class board.
export function sigil(c:C,p:Point,tone:Tone,ms:number,impact:number,calm:boolean,large:boolean){
  if(ms<0||ms>impact+230)return;
  const t=sat(ms/impact), fade=sat((impact+230-ms)/230);
  const size=(large?1.13:.86)*(calm?1:.4+.6*out(t*2.6))*(1+(1-fade)*.12);
  const spin=calm?0:t*1.03;
  c.save();c.translate(p.x,p.y);c.scale(size,size*.56);
  c.globalAlpha=sat(ms/90)*fade*(calm ? .7:1);c.lineJoin="round";
  oval(c,0,0,91,91,tone[3]+"8c");
  c.globalCompositeOperation="lighter";
  glow(c,0,0,119,tone[2]);
  for(const r of [49,67,84,91]){
    oval(c,0,0,r,r,tone[2]+"a0",5);
    oval(c,0,0,r,r,r===84?tone[0]:tone[1],1.65);
  }
  c.rotate(spin);
  for(let i=0;i<8;i++){
    c.rotate(tau/8);
    line(c,[-18,-46,0,-82,18,-46,0,-18,-18,-46],tone[1],1.8);
    line(c,[-6,-54,0,-72,6,-54,0,-60],tone[0]);
    line(c,[0,-103,6,-91,0,-80,-6,-91],i%2?tone[1]:tone[0]);
    oval(c,0,0,101,101,tone[1],2.5,.11,.67);
  }
  c.rotate(-2.6*spin);
  for(let i=0;i<32;i++){
    c.rotate(tau/32);
    line(c,[-4,-71,-1,-79,4,-71,4,-77],tone[0],1.55);
  }
  c.restore();
}
