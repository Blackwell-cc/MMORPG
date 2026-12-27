import { DAGGERS as D, type KnifeMove } from "@upclass/shared/data/assassin.ts";
import { UNIT } from "./units.ts";
type Ctx=CanvasRenderingContext2D;
const tau=Math.PI*2;
const clamp=(x:number)=>Math.max(0,Math.min(x,1));
const palettes={
  wind:["#048fac","#54f5ee","#d6ffb0"],
  poison:["#135950","#64f89d","#e1ff65"],
  dark:["#341252","#af64ff","#ff538a"],
} as const;

function glow(c:Ctx,x:number,y:number,r:number,color:string) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+"af");g.addColorStop(.48,color+"56");g.addColorStop(1,color+"00");
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function shard(c:Ctx,x:number,y:number,a:number,size:number,color:string) {
  c.save();c.translate(x,y);c.rotate(a);
  c.fillStyle=color;c.beginPath();c.moveTo(-size,0);c.lineTo(0,-size*.27);c.lineTo(size,0);c.lineTo(0,size*.27);c.fill();
  c.restore();
}
// Both halves use the same helix, clipped in depth so it wraps the hands.
function cyclone(c:Ctx,front:boolean,ms:number,r:number,storm:boolean,hit:number,calm:boolean) {
  const n=storm?5:3, turn=calm?0:ms*.0148;
  for(let i=0;i<n;i++) {
    const phase=turn+tau*i/n;
    const rad=r*(.8+.17*i/(n-1));
    const h=(storm?98:68)*i/n;
    const path=(u:number)=>{
      const a=phase-u*3.9;
      return {x:rad*Math.cos(a)*(1-u*.21),y:rad*.39*Math.sin(a)-h-14-u*32,z:Math.sin(a)};
    };
    const segments: {x:number;y:number;weight:number}[][]=[];
    let segment:typeof segments[number] | undefined;
    for(let j=0;j<=56;j++){
      const u=j/56,p=path(u);
      if((p.z>=0)!==front){segment=undefined;continue;}
      if(!segment){segment=[];segments.push(segment);}
      segment.push({x:p.x,y:p.y,weight:Math.sin(Math.PI*u)*(1-u*.6)});
    }
    const ribbon=(w:number,col:string,offset:number)=>{
      c.fillStyle=col;c.beginPath();
      for(const strip of segments){
        c.moveTo(strip[0]!.x,strip[0]!.y+offset);
        for(const p of strip)c.lineTo(p.x,p.y+offset+w*p.weight);
        for(let j=strip.length-1;j>=0;j--){
          const p=strip[j]!;
          c.lineTo(p.x,p.y+offset-w*p.weight);
        }
        c.closePath();
      }
      c.fill();
    };
    c.save();
    if(front)c.globalAlpha*=.74;
    ribbon(17+hit*5,"#008ace55",3);
    ribbon(11+hit*4,i%2?"#73ffc599":"#32e8ffb0",0);
    ribbon(4+hit*2,"#edffff",-2);
    ribbon(1.7,"#beffb5",13);
    c.restore();
    const tip=path(.065);
    if((tip.z>=0)===front){
      glow(c,tip.x,tip.y,23,"#61ffed");
      shard(c,tip.x,tip.y,Math.atan2(.39*Math.cos(phase),-Math.sin(phase)),15,"#ffffff");
    }
  }
  if(calm)return;
  for(let i=0;i<(storm?42:24);i++){
    const a=turn*.72+i*2.4;
    if((Math.sin(a)>=0)!==front)continue;
    const u=(i*.37+ms/780)%1, radius=r*(.55+u*.5);
    shard(c,radius*Math.cos(a),radius*.37*Math.sin(a)-u*(storm?146:95),a+1.3,2+5*Math.sin(u*Math.PI),i%2?"#cfff9a":"#d5ffff");
  }
}

export function technique(c:Ctx,m:KnifeMove,ms:number,angle:number,front:boolean,calm:boolean){
  if(ms<=0||ms>=m.durationMs)return;
  const [edge,light,spark]=palettes[m.element],id=m.moveId;
  const t=ms/m.durationMs, r=(m.beats[0]!.reach||80)/UNIT;
  const hit=Math.max(...m.beats.map(b=>clamp(1-Math.abs(ms-b.atMs)/120)));
  const scale=.55+.45*clamp(ms/135);
  c.save();
  c.globalAlpha*=clamp(ms/78)*clamp((m.durationMs-ms)/148)*(calm?.66:1);
  if(!front){
    c.save();c.scale(scale,.48*scale);
    glow(c,0,0,r,edge);
    c.rotate(calm?0:t*1.8);
    for(let i=0;i<8;i++){
      c.rotate(tau/8);
      c.beginPath();c.arc(0,0,50,0,.64);c.lineWidth=4;c.strokeStyle=edge;c.stroke();
      c.lineWidth=1.6;c.strokeStyle=light;c.stroke();
      c.beginPath();c.moveTo(40,0);c.lineTo(28,27);c.lineTo(0,40);
      c.strokeStyle=spark;c.lineWidth=1;c.stroke();
      shard(c,50,0,0,i%2?6:12,"#ffffff");
    }
    c.restore();
  }
  if(m.element==="wind"){
    if(id===D.step.id) {
      for(let i=0;i<7;i++){
        const a=t*5+i*tau/7;
        if((Math.sin(a)>0)===front)shard(c,Math.cos(a)*45,Math.sin(a)*20-96*t,-1.1,13,i%2?light:spark);
      }
    } else cyclone(c,front,ms,r*scale,id===D.storm.id,hit,calm);
  } else if(m.element==="poison"){
    const venom=id===D.venom.id,maze=id===D.maze.id;
    for(let i=0;i<(calm?9:23);i++){
      const a=venom ? angle+(i/23-.5)*m.spread! : i*2.4;
      if((Math.sin(a)>0)!==front)continue;
      const u=(i*.37+t*(maze?2:1))%1;
      const x=Math.cos(a)*r*scale*(.55+.4*u),y=Math.sin(a)*r*scale*.62*(.55+.4*u);
      glow(c,x,y-30*u,venom?12:24, i%3 ? edge : light);
      if(maze)shard(c,x,y-22*hit,-1.58+.26*Math.cos(a),4+29*hit, i%2?light:spark);
      else {
        c.strokeStyle=i%2?light:spark;c.lineWidth=1.5;
        c.beginPath();c.arc(x,y-u*60,1+4*(1-u),0,tau);c.stroke();
      }
    }
  }
  if(front && (m.element==="dark"||id===D.venom.id)){
    for(const [i,b] of m.beats.entries()){
      const u=(ms-b.atMs+82)/ (id===D.cross.id?349:248);
      if(u<0||u>1)continue;
      const night=id===D.night.id;
      const a=night?angle+i*1.68:angle;
      const x=(night?.15:.49)*Math.cos(a)*r, y=(night?.15:.49)*Math.sin(a)*r-29;
      c.save();c.globalAlpha*=Math.sin(Math.PI*u);
      c.translate(x,y);c.rotate(a+(i%2?.82:-.82));
      const w=night?r*1.14:Math.min(84,r*.83);
      for(const [width,col] of [[22,edge],[12,light],[5,spark],[2.5,"#ffffff"]] as const){
        c.fillStyle=col;c.beginPath();c.moveTo(-w,6);
        c.quadraticCurveTo(0,-16-width,w,-2);c.quadraticCurveTo(0,-16+width,-w,6);c.fill();
      }
      glow(c,(2*u-1)*w,-6,24,spark);c.restore();
    }
  }
  c.restore();
}

export function statusGlyph(c:Ctx,x:number,y:number,mark:boolean,age:number,remaining:number){
  c.save();c.translate(x,y-56+2*Math.sin(age*4));
  c.globalAlpha*=clamp(remaining*4);
  const color=mark?"#df75ff":"#a6fd60";
  glow(c,0,0,17,color);
  c.fillStyle=mark?"#351743":"#104731";c.strokeStyle=color;c.lineWidth=1.7;
  c.beginPath();c.moveTo(0,-10);c.lineTo(8,0);c.lineTo(0,10);c.lineTo(-8,0);c.closePath();c.fill();c.stroke();
  if(mark)for(const a of [-.75,.75])shard(c,0,0,a,8,"#ffd4fa");
  else {c.fillStyle=color;c.beginPath();c.arc(0,1,3.5,0,tau);c.fill();shard(c,0,-2,1.57,4,color);}
  c.restore();
}
