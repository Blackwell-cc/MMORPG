import type {Rig,Joint} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import type {cutOutfit} from "./outfit03.mjs";

type Ctx=CanvasRenderingContext2D;
type Piece={image:HTMLImageElement;id:string};
type Base=ReturnType<typeof cutOutfit>;
type Role="warrior"|"mage"|"archer"|"assassin"|"cleric";
const roleOf=(p:Piece)=>p.id.split("-")[1] as Role;
const ink="#33251e";
const cloth:Record<Role,string>={warrior:"#534031",mage:"#244b3a",archer:"#405238",assassin:"#542c28",cleric:"#dfcba3"};

function at(c:Ctx,j:Joint,offset=0){
  c.save();c.translate(j.x,j.y);c.rotate((j.a-offset)*Math.PI/180);
}
function shape(c:Ctx,d:string,color:string){
  const p=new Path2D(d);c.fillStyle=color;c.fill(p);c.strokeStyle=ink;c.lineWidth=2.5;c.stroke(p);
}
// Four independently cut cells from the approved gear art. They may be
// resized independently as the linked joints move; no full actor is baked in.
function piece(c:Ctx,p:Piece,cell:number,x:number,y:number,w:number,h:number){
  c.drawImage(p.image,(cell%2)*256+2,Math.floor(cell/2)*256+2,252,252,x,y,w,h);
}

export function plumHead(c:Ctx,p:Piece,back=false){
  const role=roleOf(p);
  c.save();
  if(back){
    if(role==="archer")shape(c,"M-87 -65 Q-90 -153 0 -158 Q85 -150 92 -38 L94 5 Q53 41 -28 28 Q-83 17 -87 -65Z","#23362b");
    if(role==="mage")shape(c,"M-145 -42 Q-102 -115 58 -106 Q156 -103 155 -50 Q70 3 -95 -5Z","#162c23");
    c.restore();return;
  }
  if(role==="warrior")c.drawImage(p.image,-125,-209,250,232);
  else if(role==="mage")c.drawImage(p.image,-157,-246,314,235);
  else if(role==="archer")c.drawImage(p.image,-130,-205,260,238);
  // The mask is a lower-face cloth, so keep the eyes and eyebrows above it.
  else if(role==="assassin")c.drawImage(p.image,-91,-49,182,128);
  else c.drawImage(p.image,-124,-214,248,232);
  c.restore();
}

const torsoSizes:Record<Role,readonly [number,number]>={
  warrior:[132,180],mage:[162,207],archer:[135,169],assassin:[147,181],cleric:[166,207]
};
export function plumJacket(p:Piece,base:Base){
  const role=roleOf(p);
  const color=cloth[role];
  const [width,height]=torsoSizes[role];
  return {
    chest(c:Ctx,r:Rig){
      at(c,r.chest);
      shape(c,"M-42 -84 Q-34 -112 0 -112 Q35 -112 44 -85 L37 -28 L42 12 H-42 L-38 -28Z",color);
      piece(c,p,0,-width/2,-118,width,height);
      c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){
      const b=r[side];
      const far=side==="left";
      const loose=role==="mage"||role==="cleric";
      // Let the shared arm supply skin and the correctly attached fist. Paint
      // fabric between joints so a deep bend never exposes a gap in the elbow.
      base.arm(c,b,far?1:0,false,false);
      const upper=Math.hypot(b.elbow.x-b.shoulder.x,b.elbow.y-b.shoulder.y);
      const lower=Math.hypot(b.hand.x-b.elbow.x,b.hand.y-b.elbow.y);
      c.save();
      c.lineCap="round";c.lineJoin="round";c.strokeStyle=ink;c.lineWidth=36;
      const arm=new Path2D();
      arm.moveTo(b.shoulder.x,b.shoulder.y);arm.lineTo(b.elbow.x,b.elbow.y);
      if(!("cover" in b&&b.cover))arm.lineTo(b.hand.x,b.hand.y);
      c.stroke(arm);c.strokeStyle=color;c.lineWidth=30;c.stroke(arm);
      c.restore();
      at(c,b.shoulder);
      piece(c,p,1,-8,-24,upper+16,48);
      c.restore();
      if(!("cover" in b&&b.cover)){
        at(c,b.elbow);
        piece(c,p,2,-9,loose?-29:-22,Math.max(26,lower+8),loose?58:44);
        c.restore();
      }
      c.save();c.translate(b.shoulder.x,b.shoulder.y);c.rotate(r.chest.a*Math.PI/180);
      if(far)c.scale(-.86,.92);
      piece(c,p,3,-33,-31,66,58);
      c.restore();
    }
  };
}

export function plumLegs(p:Piece,top:boolean){
  const color=cloth[roleOf(p)];
  return (c:Ctx,r:Rig)=>{
    for(const [leg,far] of [[r.far,true],[r.near,false]] as const){
      at(c,leg.hip,90);
      shape(c,"M-24 -8 H24 L27 62 Q0 94 -26 62Z",color);
      if(far)c.scale(-1,1);
      piece(c,p,1,-29,-9,58,86);
      c.restore();
      at(c,leg.knee,90);
      shape(c,"M-23 -13 H23 L25 62 Q0 80 -25 62Z",color);
      if(far)c.scale(-1,1);
      piece(c,p,2,-26,-11,52,79);
      c.restore();
      at(c,leg.ankle);
      if(far)c.scale(-1,1);
      piece(c,p,3,-32,-29,76,64);
      c.restore();
    }
    at(c,r.root);shape(c,"M-44 -10 Q0 -22 44 -10 L45 21 H-45Z",color);
    if(!top)piece(c,p,0,-53,-10,106,34);
    c.restore();
  };
}

export function plumQuiver(c:Ctx,image:HTMLImageElement){
  c.save();c.translate(-80,-93);c.rotate(-.94);
  c.drawImage(image,-90,-87,180,180);c.restore();
}
