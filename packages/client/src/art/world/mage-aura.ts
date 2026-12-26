import {MAGE_BUFF_DURATION} from "@upclass/shared/data/mage-541.ts";
import {type C,type Point,tones,line,oval,glow,star,tau,sat,out} from "./mage-glyphs.ts";

type Affinity="fire"|"ice"|"lightning"|"earth";
type Buff="cooldown"|"haste"|"mana";

// Small emblems echo the heart, winged crystal, spark and stone in the skill tree.
function crest(c:C,kind:Affinity) {
  const [light,edge,mid,dark]=tones[kind];
  if(kind==="ice"){
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let i=0;i<3;i++)line(c,[4,-3+i*3,17-i*2,-11+i*6,13-i*2,-1+i*4,5,6+i],i%2?edge:light);
      c.restore();
    }
    line(c,[-8,0,0,-15,8,0,0,14],light);
    line(c,[-6,0,0,-10,6,0,0,12],mid);
    line(c,[-6,0,0,-10,0,6],edge);
  }else if(kind==="lightning"){
    oval(c,0,0,11,11,edge,2);
    for(let i=0;i<6;i++){
      c.rotate(tau/6);line(c,[0,0,-4,-8,1,-7,-1,-17],light,1.8);
    }
    star(c,0,0,7,light);
  }else{
    if(kind==="fire"){
      line(c,[-11,1,-14,-12,-8,-8,-6,-18,0,-12,5,-21,7,-10,13,-14,11,0],edge);
      c.beginPath();c.moveTo(0,12);c.bezierCurveTo(-24,-3,-9,-16,0,-6);
      c.bezierCurveTo(9,-16,24,-3,0,12);c.fillStyle=mid;c.fill();c.strokeStyle=light;c.lineWidth=2;c.stroke();
      line(c,[-6,-6,-2,-3,-7,-1],light);
    }else{
      line(c,[-13,-5,-8,-11,0,-7,8,-11,13,-5,11,3,0,13,-11,3],dark);
      line(c,[-12,-5,-8,-10,0,-6,-4,0,-10,2],edge);
      line(c,[0,-6,8,-10,12,-5,5,2,-1,0],mid);
      line(c,[-10,2,-2,0,5,3,0,11],mid);
      line(c,[-12,-5,-8,-10,0,-6,8,-10,12,-5,11,3,0,12,-10,2,-12,-5],light,1.7);
      line(c,[0,-6,-3,0,3,2,0,11],light,1.5);
    }
  }
}

export function affinity(c:C,id:string,rank:number,p:Point,ms:number,impact:number,calm:boolean){
  if(!rank || ms<0 || ms>=impact+320)return;
  const kind=id.split(".")[1] as Affinity, tone=tones[kind];
  if(!tone)return;
  const t=sat(ms/impact),u=sat((ms-impact)/320);
  // Keep the head, target and spellbook clear; no extra projectile or hit event.
  c.save();c.translate(p.x-57,p.y-72-(calm?0:8*t+12*u));
  c.globalAlpha=out(t*3)*(1-u);
  const k=calm ? .82:.64+.35*out(t*4)+.15*Math.sin(u*Math.PI);
  c.scale(k,k);
  glow(c,0,0,33,tone[2]);oval(c,0,0,18,18,tone[3]+"cc");
  oval(c,0,0,19,19,tone[1],1.6);
  c.lineJoin="round";crest(c,kind);
  if(!calm){
    for(let i=0;i<rank;i++){
      const a=t*2.1+i*tau/rank;
      star(c,Math.cos(a)*(23+u*13),Math.sin(a)*(23+u*13),3,tone[0]);
    }
  }
  c.restore();
}

function glyph(c:C,kind:Buff){
  const [light,edge,mid,dark]=tones[kind];
  if(kind==="cooldown"){
    line(c,[-8,-10,8,-10,8,-6,2,0,8,6,8,10,-8,10,-8,6,-2,0,-8,-6],dark);
    line(c,[-9,-10,9,-10,9,-7,1,0,8,6,8,10,-8,10,-8,6,-1,0,-9,-7,-9,-10],light,1.9);
    line(c,[-5,-6,5,-6,0,-1],"#ffb229");line(c,[-6,8,0,3,6,8],"#ffbe35");
    oval(c,0,0,15,15,edge,2,.1,3.4);line(c,[-19,2,-15,-7,-10,2],edge);
  }else if(kind==="haste"){
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      line(c,[0,9,13,6,11,-8,0,-4],dark);
      line(c,[0,9,13,6,11,-8,0,-4,0,9],"#ffd173",2);
      line(c,[1,6,11,2,10,-10,1,-5],light);
      line(c,[1,5,7,-1,8,-8,1,-4],edge);
      c.restore();
    }
    star(c,0,-8,5,light);
  }else{
    c.beginPath();c.moveTo(0,-14);c.bezierCurveTo(4,-7,11,-3,9,5);c.bezierCurveTo(7,15,-9,14,-9,3);
    c.quadraticCurveTo(-9,-3,0,-14);c.fillStyle=mid;c.fill();c.strokeStyle=light;c.lineWidth=2;c.stroke();
    line(c,[-6,3,-3,7,5,7,1,10,-4,9],edge);
    line(c,[7,-9,15,-9],light,2.6);line(c,[11,-13,11,-5],light,2.6);
  }
}

export function buffCharge(c:C,kind:Buff,u:number,calm:boolean) {
  const tone=tones[kind];
  c.save();c.globalAlpha=out(u*3)*sat((1.09-u)/.09);
  glow(c,0,0,16+24*u,tone[2]);
  c.rotate(calm?0:u*1.6);star(c,0,0,6+7*u,tone[0]);
  c.restore();
}

// Synchronized to world time so separately cast buffs keep a third of an orbit apart.
export function buffAura(c:C,kind:Buff,p:Point,age:number,clock:number,back:boolean,calm:boolean) {
  if(age<0||age>=MAGE_BUFF_DURATION)return;
  const tone=tones[kind],slot=kind==="cooldown"?0:kind==="haste"?1:2;
  const angle=slot*tau/3+(calm ? .47:clock*1.74);
  const appear=sat(age/820),fade=sat((MAGE_BUFF_DURATION-age)/420);
  c.save();c.translate(p.x,p.y-32);c.lineJoin="round";c.lineCap="round";
  if(back && appear<1){
    c.save();c.globalAlpha=(1-appear)*.8;
    glow(c,0,0,86,tone[2]);
    if(!calm){
      for(let i=0;i<9;i++){
        const a=i*tau/9;
        const x=Math.cos(a)*53,y=27+Math.sin(a)*15-appear*(87+i%3*18);
        line(c,[x,y+46,x-2,y,x,y-6,x+2,y],tone[1]);
        star(c,x,y,4,tone[0]);
      }
    }
    c.restore();
  }
  const r=54+6*(1-appear);
  c.globalAlpha=fade;
  if(!calm){
    for(let i=0;i<14;i++){
      const a=angle-i*.082;
      if((Math.sin(a)<0)!==back)continue;
      const x=Math.cos(a)*r,y=Math.sin(a)*17;
      c.globalAlpha=fade*(1-i/14)*.74;
      line(c,[x,y,r*Math.cos(a-.092),17*Math.sin(a-.092)],tone[1],3-i*.16);
      if(i===6 || i===11)star(c,x,y,2.8,tone[0]);
    }
  }
  if((Math.sin(angle)<0)===back) {
    c.translate(Math.cos(angle)*r,Math.sin(angle)*17);
    c.globalAlpha=fade;
    const k=(back ? .72:.91)+(calm?0:.4*(1-appear));
    c.scale(k,k);glow(c,0,0,25,tone[2]);oval(c,0,0,14,14,tone[3]+"b8");glyph(c,kind);
  }
  c.restore();
}
