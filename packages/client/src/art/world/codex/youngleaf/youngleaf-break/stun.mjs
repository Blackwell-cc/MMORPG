// คัดจาก previews/youngleaf-break/stun.mjs @ c2d4bbc (Codex · ทดลองเล่นตามที่เจ้าของขอ 15 ธ.ค. 2026 ยังไม่อนุมัติ) · tools/sync-visual-youngleaf.mjs · ห้ามแก้มือ
// Stun lives in each V2 actor's 512px cell. Pose values drive the existing
// articulated rig; the eye sockets then inherit the matching head transform.
export function drawStun(ctx,img,key,t,draw,calm=false) {
  const smooth=x=>{x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x)};
  const a=smooth(t/.13)*smooth((1-t)/.21);
  if(!a){ draw(ctx,img,key,'idle',0); return; }
  const phase=2*Math.PI*t;
  const sway=(cycles,delay=0)=>calm?0:Math.sin(phase*cycles+delay);
  const swayX=sway(1.65);
  const ring=calm?0:Math.exp(-5*t)*Math.sin(phase*4.8);

  // Local transforms use the actor's foot plane. No displacement of the world
  // position, change of collision shape, or change of the approved idle scale.
  function bend(x,y,shear,squash=0,spread=0) {
    ctx.translate(x,y);
    ctx.transform(1+spread*a,0,shear*a,1-squash*a,0,0);
    ctx.translate(-x,-y);
  }
  function pivot(x,y,angle,dx=0,dy=0) {
    ctx.translate(x+dx,y+dy);
    ctx.rotate(angle);
    ctx.translate(-x,-y);
  }
  function pose(state,u) {draw(ctx,img,key,state,u)}
  // Cream eye with a bold ink spiral, counter-rotating between sockets.
  function eye(x,y,rx,ry,side,tilt=0) {
    ctx.save();
    ctx.globalAlpha*=smooth(a*2);
    ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(rx,ry);
    ctx.beginPath();ctx.arc(0,0,1,0,2*Math.PI);
    ctx.fillStyle='#fff6dc';ctx.fill();
    ctx.lineWidth=.18;ctx.strokeStyle='#472318';ctx.stroke();
    ctx.rotate(side*(calm?0:phase*1.12));
    ctx.beginPath();
    for(let i=0;i<=32;i++){
      const u=i/32, r=.04+.67*u;
      const arc=side*u*Math.PI*2.53;
      ctx.lineTo(r*Math.cos(arc),r*Math.sin(arc));
    }
    ctx.lineCap='round';ctx.lineWidth=.235;ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  switch(key){
    case 'leaf-slime': {
      // Jelly settles into a puddle. The stem in the glade rig follows the wave.
      const u=a*(.67+.13*sway(2.6)+.26*ring), wind=smooth(u);
      const press=.285*wind;
      bend(258,422,.09*swayX+.19*ring,.02);
      pose('windup',u);
      ctx.translate(258+33*wind,422);
      ctx.transform(1+.56*press,0,-.07*wind,1-press,0,0);
      ctx.translate(-258,-422);
      eye(144,294,19,31,-1,.26);
      eye(240,298,28,35,1,.2);
      break;
    }
    case 'puffcap': {
      // A top-heavy, listing cap slowly nods forward onto the stem.
      const u=a*(.57+.2*sway(1.8,.8)+.22*ring), wind=smooth(u);
      bend(254,432,.09+.11*sway(1.2,.5),.13+.03*sway(2.1),.035);
      pose('windup',u);
      pivot(254,432,.19*wind,22*wind);
      ctx.translate(254,432);ctx.scale(1,1-.12*wind);ctx.translate(-254,-432);
      eye(226,303,23,19,-1,-.31);
      eye(303,282,18,16,1,-.31);
      break;
    }
    case 'sprout-bun': {
      // Fold both leaf ears, then let their tips flop as the rabbit slumps.
      const u=a*(.82+.112*sway(2.45)+.18*ring), tuck=smooth(u);
      bend(238,439,.08+.08*swayX,.10+.035*sway(2.3),.035);
      pose('windup',u);
      ctx.translate(24*tuck,21*tuck);
      eye(135,252,15,23,-1,.49);eye(201,271,20,24,1,.45);
      break;
    }
    case 'pebble-crab': {
      // Unequal pincers shudder while the stalks cant sideways.
      const u=a*(.28+.09*sway(3.1)+.1*ring), pull=smooth(1.38*u);
      bend(258,395,.065*sway(2.5)+.09*ring,.14+.03*sway(3),.05);
      pose('windup',u);
      ctx.translate(-10*pull,8*pull);
      eye(289,211,18,20,-1);eye(370,207,18,20,1);
      break;
    }
    case 'acorn-beetle': {
      // Knees buckle inward. Counter the raised toes of the recoil pose so
      // the legs bear the weight while the acorn cup bobs above the horn.
      const u=a*(.42+.09*sway(2.1)+.11*ring);
      const hurt=Math.sin(Math.PI*u)**2;
      ctx.translate(0,32.2*hurt);
      bend(225,436,-.12+.07*sway(2.1),.22+.03*sway(1.45),.015);
      pose('hurt',u);
      pivot(227,320,-.15*hurt,-18*hurt,-10*hurt);
      pivot(274,297,.14*hurt*Math.sin(4*Math.PI*u));
      eye(327,316,19,23,-1,-.3);eye(397,322,12,17,1,.3);
      break;
    }
    case 'rookie-goblin': {
      // Sample only the first seated pose, before the dust or fade starts.
      const u=Math.min(.315,a*(.277+.027*sway(1.8)+.038*ring));
      const sit=smooth((u-.14)/.33);
      ctx.translate(0,-20*sit);
      bend(254,461,.13*sway(1.52)+.11*ring,.06,.025);
      pose('death',u);
      ctx.translate(0,61*sit);
      pivot(249,245,.15*sit,0,4);
      eye(251,168,22,25,-1,-.2);eye(332,175,15,22,1,.2);
      break;
    }
    default: pose('idle',0);
  }
  ctx.restore();
}
