import { apostateFull } from "@upclass/shared/data/cleric-ii.ts";
import { graveHands } from "./cleric-ii/grave-hands.ts";
import { ROOT_GUARD } from "@upclass/shared/data/archer.ts";
import { windSeal } from "./archer-wind.ts";
import { UNIT } from "./units.ts";

type Ctx=CanvasRenderingContext2D;
type Point={x:number;y:number};
type Captive=Point & {id?:string;alive:boolean;bodyHeight():number};
type Caster=Point & {life:{kind:string};disconnected:boolean};
type Guard={end:number;amount:number;hit:number};
const tau=Math.PI*2;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>1-(1-clamp(n))**3;
const hold=ROOT_GUARD.holdMs/1000, shield=ROOT_GUARD.shieldMs/1000;

function aura(c:Ctx,r:number,color:string) {
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color+"ce"); g.addColorStop(.42,color+"60"); g.addColorStop(1,color+"00");
  c.fillStyle=g;
  c.fillRect(-r,-r,r*2,r*2);
}

function leaf(c:Ctx,x:number,y:number,angle:number,len:number,bright=false) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(len/20,len/20);
  const g=c.createLinearGradient(0,5,13,-6);
  g.addColorStop(0,"#187041"); g.addColorStop(.56,bright?"#ddff50":"#64d83e"); g.addColorStop(1,"#faffb1");
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(3,-10,21,-4); c.quadraticCurveTo(13,8,0,0);
  c.lineWidth=1.7; c.strokeStyle="#0c4925"; c.stroke(); c.fillStyle=g; c.fill();
  c.beginPath(); c.moveTo(0,0); c.lineTo(17,-3); c.strokeStyle="#eaff93"; c.lineWidth=1.2; c.stroke();
  c.restore();
}

// Each tendril grows from the soil along its own bent stem. Taper the tip,
// shading the bark from the same side as the character art.
type Stem=readonly (readonly [number,number])[];
function stem(c:Ctx,path:Stem,growth:number,w:number,gold=false) {
  const reach=clamp(growth)*(path.length-1);
  if(reach<=0) return;
  c.lineCap=c.lineJoin="round";
  for(const [color,offset,scale] of [
    ["#352317",0,1.12], [gold?"#917323":"#754525",0,.82],
    [gold?"#ffeb7a":"#cb8844",-w*.14,.4], [gold?"#ffffc6":"#ffd774",-w*.24,.12]
  ] as const) {
    c.strokeStyle=color;
    for(let i=0;i<reach;i++){
      const [x,y]=path[i]!, [ex,ey]=path[i+1]!;
      const f=Math.min(1,reach-i);
      c.lineWidth=w*scale*(1-.72*i/(path.length-1));
      c.beginPath(); c.moveTo(x,y+offset);
      c.lineTo(x+(ex-x)*f,y+(ey-y)*f+offset); c.stroke();
    }
  }
}

const spire:Stem=[[32,2],[30,-5],[32,-15],[39,-23],[40,-32],[34,-39],[31,-47],[33,-54],[40,-60]];
const fork:Stem=[[38,-24],[46,-26],[51,-31],[52,-40],[50,-46]];
const clasp:Stem=[[-29,4],[-20,4],[-8,2],[5,-2],[18,-5],[26,-8],[31,-14],[31,-20],[27,-26],[27,-31]];
const band:Stem=[[28,5],[22,2],[11,0],[0,-4],[-13,-5],[-23,-8],[-29,-13],[-29,-21],[-24,-27]];
const feeder:Stem=[[26,-2],[33,2],[41,1],[46,5],[51,6]];
const tendril:Stem=[[34,1],[25,6],[13,7],[5,5],[7,1],[13,-1]];

function bind(c:Ctx,age:number,calm:boolean,front:boolean) {
  const open=calm ? 1 : ease(age/.31)*ease((hold-age)/.23);
  const wrap=calm ? 1 : ease((age-.085)/.32);
  const unfurl=calm ? 1 : ease((age-.2)/.22);
  c.globalAlpha*=Math.min(1,age*25,(hold-age)*9);
  if(!front){
    c.save(); c.scale(1,.35); aura(c,70,"#b9ff38"); c.restore();
    for(const side of [-1,1]){
      c.save(); c.scale(side,open*(side===1 ? .83 : 1));
      stem(c,spire,open,13);
      stem(c,fork,wrap,7);
      stem(c,feeder,open,7);
      if(unfurl>0){
        leaf(c,33,-49,-1.83,15*unfurl,true);
        leaf(c,34,-52,-.58,16*unfurl);
        leaf(c,50,-33,-.33,12*unfurl,true);
      }
      c.restore();
    }
    return;
  }
  c.scale(1,open);
  stem(c,clasp,wrap,12);
  stem(c,band,wrap,9);
  stem(c,tendril,wrap,6);
  if(unfurl>0){
    leaf(c,-28,-13,-2.36,17*unfurl,true);
    leaf(c,-26,-11,-1.35,12*unfurl);
    leaf(c,30,-15,-.86,14*unfurl,true);
    leaf(c,30,-12,.33,16*unfurl);
    leaf(c,-12,2,3,14*unfurl);
    leaf(c,-11,2,2.17,11*unfurl,true);
    c.save(); c.translate(2,-1); aura(c,14,"#a2ff16"); c.restore();
    glint(c,2,-1,calm ? 3 : 3+Math.sin(age*9));
  }
  if(!calm){
    for(let i=0;i<12;i++){
      const p=clamp((age-i%3*.034)/.55);
      if(p<=0 || p>=1) continue;
      const x=(i%2?1:-1)*(22+p*(16+i%5*6));
      const y=5-p*(1-p)*(98+17*(i%5));
      c.save(); c.translate(x,y); c.rotate(i+p*6);
      c.globalAlpha*=1-p*p;
      if(i%3===0) leaf(c,0,0,0,11,true);
      else {c.fillStyle=i%3===1?"#ffdc67":"#955d35"; c.fillRect(-2,-3,5,6);}
      c.restore();
    }
  }
}

function glint(c:Ctx,x:number,y:number,r:number) {
  c.save(); c.translate(x,y); aura(c,2*r,"#fff465");
  c.fillStyle="#ffffed";
  c.beginPath(); c.moveTo(0,-r*1.5); c.lineTo(r*.23,-r*.19); c.lineTo(r,0);
  c.lineTo(r*.23,r*.19); c.lineTo(0,r*1.5); c.lineTo(-r*.23,r*.19);
  c.lineTo(-r,0); c.lineTo(-r*.23,-r*.19); c.fill(); c.restore();
}

const arch:Stem=[[0,6],[25,0],[44,-11],[58,-30],[64,-49],[63,-67],[58,-82],[48,-94]];
function ward(c:Ctx,age:number,hitAge:number,calm:boolean,front:boolean,broken:boolean) {
  const pop=calm?1:ease(age/.23);
  const flash=calm?0:clamp(1-hitAge/.32);
  const k=pop*(1+(broken ? .12 : .038)*Math.sin(Math.PI*flash));
  if(!front && age<.61){
    c.save(); c.scale(1/UNIT,1/UNIT); windSeal(c,age,false,calm,false,true); c.restore();
  }
  c.globalAlpha*=broken?flash:clamp((shield-age)/.36);
  c.translate(0,-53);
  c.scale(k,k);
  if(!front){
    const g=c.createRadialGradient(0,0,24,0,0,69);
    g.addColorStop(0,"#17463400"); g.addColorStop(.65,"#0e805c44");
    g.addColorStop(.93,"#93ffa6b0"); g.addColorStop(1,"#edffae00");
    c.fillStyle=g; c.fillRect(-72,-72,144,144);
    return;
  }
  // A see-through centre keeps the face and bow readable inside the shell.
  const g=c.createRadialGradient(0,0,25,0,0,66);
  g.addColorStop(0,"#9dffcd00"); g.addColorStop(.74,"#59fab21c");
  g.addColorStop(.94,"#66fca271"); g.addColorStop(1,"#ccff7ebd");
  c.beginPath(); c.arc(0,0,65,0,tau); c.fillStyle=g; c.fill();
  c.lineWidth=2.3; c.strokeStyle="#bcffae"; c.stroke();
  c.save(); c.globalAlpha*=.3; c.lineWidth=5; c.strokeStyle="#82ffb1"; c.stroke(); c.restore();
  if(flash>0){
    c.save(); c.globalAlpha*=flash;
    c.lineWidth=7; c.strokeStyle="#ffffb6"; c.stroke();
    c.restore();
  }
  for(const side of [-1,1]){
    c.save(); c.scale(side,1);
    c.beginPath(); c.arc(0,0,60,-1.37,-.68); c.lineWidth=2; c.strokeStyle="#f5ffca"; c.stroke();
    c.translate(0,56);
    stem(c,arch,pop,6,true);
    if(pop>.75){
      leaf(c,55,-26,-1.24,19,true); leaf(c,54,-25,-.4,16);
      leaf(c,18,1,-.22,21); leaf(c,10,2,.45,15,true);
    }
    c.restore();
  }
  // Leaf crest, just below the boots.
  c.save(); c.translate(0,58);
  c.beginPath(); c.moveTo(0,-14); c.lineTo(13,-8); c.quadraticCurveTo(12,7,0,14);
  c.quadraticCurveTo(-12,7,-13,-8); c.closePath();
  c.fillStyle="#0a704b"; c.fill(); c.lineWidth=3; c.strokeStyle="#ffe18b"; c.stroke();
  leaf(c,-4,6,-.88,15,true); c.restore();
  if(!calm){
    for(let i=0;i<7;i++){
      const a=i*tau/7+age*.67;
      const r=64+Math.sin(4*age+i)*4+(broken?(1-flash)*23:0);
      glint(c,Math.cos(a)*r,Math.sin(a)*r,3.8+2*Math.sin(age*7+i));
    }
  }
}

// Weak keys follow the current rig and cannot carry a status to a new spawn.
// Remaining times come directly from the replicated server clock.
export class RootArt {
  private readonly holds=new WeakMap<Captive,number>();
  private readonly guards=new WeakMap<Caster,Guard>();

  setRoot(m:Captive,remainingMs:number,now:number) {
    if(remainingMs>0) this.holds.set(m,now+remainingMs/1000);
    else this.holds.delete(m);
  }

  setShield(p:Caster,remainingMs:number,amount:number,now:number) {
    if(remainingMs<=0){ this.guards.delete(p); return; }
    const prev=this.guards.get(p);
    if(!prev && !amount) return;
    const guard=prev ?? {amount,hit:-Infinity,end:0};
    if(amount<guard.amount) guard.hit=now;
    guard.amount=amount;
    guard.end=now+remainingMs/1000;
    if(!amount && now-guard.hit>.32) this.guards.delete(p);
    else this.guards.set(p,guard);
  }

  monster(c:Ctx,m:Captive,now:number,calm:boolean,front:boolean) {
    const end=this.holds.get(m);
    if(!end || now>=end || !m.alive) return;
    const k=Math.max(.83,Math.min(1.16,m.bodyHeight()/58));
    c.save(); c.translate(m.x,m.y); c.scale(k*.93,k*.91);
    if(!apostateFull || !graveHands(c,m.id,end-now,calm,front))
      bind(c,Math.max(0,hold+now-end),calm,front);
    c.restore();
  }

  player(c:Ctx,p:Caster,now:number,calm:boolean,front:boolean) {
    const guard=this.guards.get(p);
    if(!guard || guard.end<=now || p.life.kind!=="alive" || p.disconnected) return;
    if(!guard.amount && (calm || now-guard.hit>.32)) return;
    c.save(); c.translate(p.x,p.y);
    ward(c,Math.max(0,shield+now-guard.end),now-guard.hit,calm,front,!guard.amount);
    c.restore();
  }
}
