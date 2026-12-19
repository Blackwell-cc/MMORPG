import type { Rig, Joint } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import type { cutOutfit } from "./outfit03.mjs";

type Ctx = CanvasRenderingContext2D;
type Base = ReturnType<typeof cutOutfit>;
type Sprite = { image: HTMLImageElement; id: string };
const deg = Math.PI / 180;

// G6.39. Anchors in the five equipment sheets packed by tools/hollowwood-fit.mjs.
// The waist buckle belongs to the jacket. Trousers end at the existing boot cuff.
const jacket = {
  "hw-fin-collar": { color:"#16444a", torso:[144,244], arms:[[99,50,115],[62,51,67]], pads:[[82,69],[51,66]] },
  "hw-scarlet-mantle": { color:"#6c2520", torso:[130,218], arms:[[86,36,115],[51,41,67]], pads:[[86,63],[81,58]] },
} as const;
const pants = {
  "hw-burr-knees": { color:"#633721", hip:[[109,1,101],[46,6,73]] },
  "hw-silk-knot": { color:"#dab893", hip:[[113,0,99],[47,0,75]] },
} as const;

export function forestFitUrl(id:string) {
  if (Object.hasOwn(jacket,id) || Object.hasOwn(pants,id) || id==="hw-moss-crown") {
    return (import.meta.env?.BASE_URL ?? "/")+"art/hollowwood-fit-v2/"+id+".png";
  }
}

function pivot(c:Ctx, joint:Joint, offset=0) {
  c.save();
  c.translate(joint.x,joint.y);
  c.rotate((joint.a-offset)*deg);
}
function fill(c:Ctx, shape:string, color:string, outline=true) {
  const p=new Path2D(shape);
  c.fillStyle=color;
  c.fill(p);
  if(outline){
    c.strokeStyle="#331b12";
    c.lineWidth=3;
    c.stroke(p);
  }
}
export function forestCrown(c:Ctx, crown:Sprite) {
  c.drawImage(crown.image,-112,-143,214,69);
}

export function forestJacket(top:Sprite, base:Base) {
  const fit=jacket[top.id as keyof typeof jacket];
  const image=top.image;
  function pad(c:Ctx,r:Rig,j:0|1) {
    const shoulder=j ? r.left.shoulder : r.right.shoulder;
    const [x,y]=fit.pads[j];
    const roll=shoulder.a-r.chest.a-fit.arms[j][2];
    c.save();
    c.translate(shoulder.x,shoulder.y);
    c.rotate(r.chest.a*deg + .32*Math.sin(roll*deg));
    c.scale(.51,.51);
    c.drawImage(image,j*160,464,160,128,-x,-y,160,128);
    c.restore();
  }
  return {
    chest(c:Ctx,r:Rig) {
      pivot(c,r.chest);
      fill(c,"M-24 -92 L-21 -130 H24 L26 -90Z","#ed9c73");
      fill(c,"M-52 -88 Q-36 -121 1 -109 Q43 -117 50 -77 L32 -36 L34 -14 H-35Z",fit.color);
      c.scale(.54,.57);
      c.drawImage(image,0,0,256,304,-fit.torso[0],-fit.torso[1],256,304);
      c.restore();
      pad(c,r,1);
    },
    arm(c:Ctx,r:Rig,side:"left"|"right") {
      const j=side==="left" ? 1 : 0;
      const b=r[side];
      const [x,y,angle]=fit.arms[j];
      base.arm(c,b,j,false);
      pivot(c,b.shoulder);
      c.scale(Math.max(.52,Math.hypot(b.elbow.x-b.shoulder.x,b.elbow.y-b.shoulder.y)/50),1);
      fill(c,"M-7 -17 Q-22 1 -7 17 L31 17 Q38 0 32 -17Z",fit.color);
      c.rotate(-angle*deg);
      c.scale(.51,.51);
      c.drawImage(image,128*j,304,128,160,-x,-y,128,160);
      c.restore();
      if(!j) pad(c,r,j);
    }
  };
}

export function forestTrousers(legs:Sprite,base:Base,top:boolean) {
  const fit=pants[legs.id as keyof typeof pants];
  return (c:Ctx,r:Rig) => {
    for (const j of [1,0] as const) {
      const b=j ? r.far : r.near;
      // Retain the shared ankle, boot and cuff, with no color filters.
      base.lower(c,b,j,false);
      pivot(c,b.hip,90);
      fill(c,"M-24 3 Q-20 -15 0 -15 Q22 -15 24 4 L27 60 Q21 74 1 75 Q-23 74 -27 59Z",fit.color);
      const [x,y,angle]=fit.hip[j];
      c.rotate((90-angle)*deg);
      c.scale(.51,.50);
      c.drawImage(legs.image,160*j,0,160,176,-x,-y,160,176);
      c.restore();
    }
    pivot(c,r.root);
    fill(c,"M-43 -10 Q0 -24 43 -11 L47 22 Q2 33 -47 20Z",fit.color,false);
    if(!top) fill(c,"M-48 -3 Q0 5 48 -4 L50 13 Q0 22 -50 13Z",fit.color);
    c.restore();
  };
}
