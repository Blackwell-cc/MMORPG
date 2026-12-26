import {type C,type Point,tones,line,oval,glow,star,tau,sat,out} from "./mage-glyphs.ts";

type Affinity="fire"|"ice"|"lightning"|"earth";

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
