import type { HitEvent } from "@upclass/shared";
import { MARK_SETS } from "@upclass/shared/data/archer.ts";
import type { SlimeView } from "./slime.ts";
import { toDemo, UNIT } from "./units.ts";

type Ctx = CanvasRenderingContext2D;
type Contact = NonNullable<HitEvent["huntMark"]>;
const tau = 2 * Math.PI;

function flare(c:Ctx, radius:number, intensity:number) {
  const g=c.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,"#fff69f");
  g.addColorStop(.3,"#ffad24ba");
  g.addColorStop(.68,"#ff472777");
  g.addColorStop(1,"#fa320000");
  c.save();
  c.globalAlpha*=intensity;
  c.fillStyle=g;
  c.fillRect(-radius,-radius,2*radius,2*radius);
  c.restore();
}

function diamond(c:Ctx, x:number, y:number, w:number, h:number, fill:string) {
  c.fillStyle=fill;
  c.beginPath();
  c.moveTo(x-w,y); c.lineTo(x,y-h); c.lineTo(x+w,y); c.lineTo(x,y+h);
  c.closePath(); c.fill();
}

// Four notches fill clockwise. The centre and the fletching turn scarlet at three.
function seal(c:Ctx,count:number,time:number,calm:boolean) {
  const primed=count>=MARK_SETS-1;
  if (primed) flare(c,30,calm ? .48 : .73+.2*Math.sin(time*8));
  c.lineJoin="round";
  c.lineCap="round";
  for(const sign of [-1,1]) {
    c.save();
    c.scale(sign,1);
    c.fillStyle=primed?"#ff5824":"#ffce63";
    c.strokeStyle="#38201b"; c.lineWidth=3;
    c.beginPath();
    c.moveTo(10,-5); c.lineTo(27,-10); c.lineTo(21,-2);
    c.lineTo(16,0); c.lineTo(21,0); c.lineTo(13,7); c.closePath();
    c.stroke(); c.fill();
    c.strokeStyle="#fff3af"; c.lineWidth=1.4;
    c.beginPath(); c.moveTo(11,-5); c.lineTo(26,-9); c.stroke();
    c.restore();
  }
  c.beginPath(); c.arc(0,0,14,0,tau);
  c.fillStyle=primed?"#6d181b":"#123536";
  c.fill(); c.lineWidth=4; c.strokeStyle="#301916"; c.stroke();
  for(let i=0;i<MARK_SETS;i++){
    const a=-Math.PI/2+i*tau/MARK_SETS;
    c.lineWidth=3;
    c.strokeStyle=i<count ? (primed?"#ffcf56":"#8affcf") : "#b08354";
    c.beginPath(); c.arc(0,0,13,a+.16,a+tau/MARK_SETS-.16); c.stroke();
    c.fillStyle="#fff3ba";
    c.fillRect(9*Math.cos(a)-1,9*Math.sin(a)-1,2,2);
  }
  c.fillStyle="#ffdb81";
  c.beginPath(); c.moveTo(-9,0); c.quadraticCurveTo(0,-11,9,0);
  c.quadraticCurveTo(0,11,-9,0); c.fill();
  diamond(c,0,0,4.8,6.8,primed?"#ff3512":"#0c856f");
  diamond(c,0,0,1.9,4,"#fffbd9");
  diamond(c,0,17,5.5,7.5,"#321c16");
  diamond(c,0,17,3.6,5.6,primed?"#ff832f":"#ffd676");
}

// Open segments snap inward, then split outwards around the monster.
// Kept separate from the label so the finishing hit can outlive a killing shot.
function breakSeal(c:Ctx,t:number,calm:boolean) {
  const fade=1-Math.max(0,(t-.45)/.55);
  const ease=calm ? .54 : 1-(1-t)**3;
  c.save();
  c.globalAlpha*=fade;
  flare(c,82,calm ? .38 : .8);
  c.lineCap="round";
  for(let i=0;i<4;i++) {
    c.save(); c.rotate(tau*i/4);
    const r=calm ? 37 : 25+31*ease;
    c.beginPath(); c.arc(0,0,r,.16,1.25);
    c.lineWidth=5; c.strokeStyle="#b8331bcb"; c.stroke();
    c.lineWidth=2; c.strokeStyle="#ffe598"; c.stroke();
    diamond(c,r,0,15,5,"#ea4f1d");
    diamond(c,r-1,0,11,2,"#fff9ad");
    if (!calm) {
      c.rotate(.36);
      diamond(c,14+70*ease,0,11*(1-t)+1,2.6,"#ffd851");
      c.rotate(.6);
      diamond(c,16+50*ease,0,5,2,"#fffaca");
    }
    c.restore();
  }
  c.rotate(-.72);
  const length=calm ? 30 : 88*Math.min(1,t*10)*(1-.56*t);
  for(let i=0;i<2;i++){
    diamond(c,0,0,length,8*(1-t),"#ff7b16cd");
    diamond(c,0,0,length*.9,3*(1-t),"#fff7b0");
    c.rotate(Math.PI/2);
  }
  c.restore();
}

export class MarkArt {
  private target?:string;
  private stacks=0;
  private contact?:Contact & {id:string; at:number; x0:number; y0:number};
  track(id:string|undefined, stacks:number) {
    this.target=id;
    this.stacks=stacks;
  }
  // Keep the centre lane clear for the badge, BREAK and the monster's name.
  numberLane(id:string|undefined, x:number, y:number, hero:{x:number;y:number}, zoom:number) {
    if (!id || id!==this.target) return;
    const scale=1/(UNIT*Math.max(.1,zoom));
    const side=x<hero.x ? -1 : 1;
    const offset=Math.abs(y-hero.y)<145 ? Math.max(Math.abs(x-hero.x),124*scale) : Math.abs(x-hero.x);
    return hero.x+side*(offset+112*scale);
  }

  confirm(id:string, e:Contact, m:SlimeView|undefined, now:number) {
    this.contact={...e,id,at:now,x0:m?.x ?? toDemo(e.x),y0:m?.y ?? toDemo(e.y)};
  }

  impact(c:Ctx, monsters:Map<string,SlimeView>, now:number, calm:boolean) {
    const hit=this.contact;
    if (!hit?.bonusPct) return;
    const t=(now-hit.at)/.62;
    if (t<0 || t>=1) return;
    const m=monsters.get(hit.id);
    const follow=m && !m.hidden && m.hp>0 ? m : undefined;
    c.save();
    c.translate(follow?.x ?? hit.x0,(follow?.y ?? hit.y0)-(m?.bodyHeight() ?? 58)*.48);
    breakSeal(c,t,calm);
    c.restore();
  }

  label(c:Ctx, monsters:Map<string,SlimeView>, now:number, calm:boolean, zoom:number,
    font:string, hero:{x:number;y:number}, showBonus:boolean) {
    const hit=this.contact;
    const age=hit ? now-hit.at : Infinity;
    const proc=hit?.bonusPct && age<.72 ? hit : undefined;
    const target=this.target && monsters.get(this.target);
    const active=target && !target.hidden && target.hp>0 ? target : undefined;
    if (!active && !proc) return;
    const scale=1/(UNIT*Math.max(.1,zoom));
    const m=active ?? (proc && monsters.get(proc.id));
    const x=active?.x ?? proc!.x0, y=active?.y ?? proc!.y0;
    const crowded=Math.abs(y-hero.y)<145;
    const side=x<hero.x ? -1 : 1;
    const offset=crowded ? side*Math.max(0,124-Math.abs(x-hero.x)/scale) : 0;
    const raised=y-(m?.barOffset() ?? 86)-15;
    c.save();
    c.translate(x,raised);
    c.scale(scale,scale);
    c.translate(offset,m?.stunLook(now) ? -82 : -43);
    c.textAlign="center"; c.textBaseline="middle"; c.lineJoin="round";
    const finishing=proc && (!active || proc.id===this.target);
    const count=finishing && age<.46 ? MARK_SETS : this.stacks;
    if(active || finishing) {
      c.save();
      if(!calm && hit?.id===this.target && age>=0 && age<.25) {
        const pop=1+.21*Math.sin(age/.25*Math.PI);
        c.scale(pop,pop);
      }
      seal(c,count,now,calm);
      c.restore();
      c.font=`700 15px ${font}`;
      c.strokeStyle="#29151a"; c.lineWidth=4;
      c.fillStyle=count>=3?"#ffdb66":"#fff6dd";
      const text=`${count}/${MARK_SETS}`;
      const countX=side*44;
      c.strokeText(text,countX,3); c.fillText(text,countX,3);
    }
    if (finishing) {
      c.globalAlpha*=Math.min(1,(.72-age)/.21);
      const text=showBonus ? `หมายหัว +${proc.bonusPct}%` : "หมายหัว";
      const top=calm ? -35 : -30-12*Math.min(1,age*4);
      c.font=`700 17px ${font}`;
      c.strokeStyle="#4d150c"; c.lineWidth=5;
      c.fillStyle="#ffe76b"; c.strokeText(text,0,top); c.fillText(text,0,top);
    }
    c.restore();
  }
}
