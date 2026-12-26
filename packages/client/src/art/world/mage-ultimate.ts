import {type C,type Point,tau,sat,out,seed,line,oval,glow,star,tones,sigil} from "./mage-glyphs.ts";
import {fireSeal} from "./mage-fire.ts";

type School="fire"|"ice"|"lightning"|"earth";

// The ground layer is painted before the mobs. Soft edges mark heat, frost,
// electricity and broken rock without drawing an opaque targeting circle.
export function ultimateGround(c:C,school:School,origin:Point,p:Point,ms:number,impact:number,r:number,beats:readonly number[],calm:boolean) {
  const tone=tones[school],last=beats.at(-1)??impact;
  if(ms<0 || ms>=last+950)return;
  if(school==="fire")fireSeal(c,origin,ms,impact,calm,true);
  else sigil(c,origin,tone,ms,impact,calm,true);
  const fade=sat((last+950-ms)/610), charge=sat(ms/impact),age=ms-impact;
  c.save();c.translate(p.x,p.y);c.lineJoin="round";c.lineCap="round";
  c.globalAlpha=fade*out(charge)*.72;
  glow(c,0,0,r*1.17,tone[3]);
  c.globalAlpha=fade*charge*.62;
  glow(c,0,0,r*1.12,tone[2]);
  for(let i=0;i<12;i++){
    const a=i*tau/12+seed(i)*.21;
    c.save();c.rotate(a);
    const d=r*(.6+seed(i+16)*.38);
    if(school==="earth"||school==="fire"){
      const l=d*(.49*charge+.51*out(age/220));
      const points=[0,0,.31*l,9,.47*l,-2,.61*l,3,.8*l,-12,l,0];
      c.globalAlpha=fade*charge;
      line(c,points,tone[3],school==="earth"?11:5);
      line(c,[l*.61,3,l*.74,13,l*.87,16],tone[3],3);
      line(c,points,tone[1],school==="earth"?4:1.7);
      if(school==="earth")line(c,points,tone[0],1.25);
    }else{
      c.globalAlpha=fade*charge*(.35+seed(i)*.31);
      glow(c,d*.76,0,r*.44,tone[2]);
      if(school==="ice"){
        line(c,[0,0,d,0],tone[0],2.5);
        for(const side of [-1,1])line(c,[.57*d,0,.78*d,side*17],tone[1],2);
      }else line(c,[0,0,d*.33,11,d*.54,-8,d*.61,4,d,0],tone[1],2);
    }
    c.restore();
  }
  if(!calm)for(const beat of beats){
    const u=(ms-beat)/480;
    if(u<0||u>=1)continue;
    for(let i=0;i<9;i++){
      const a=i*tau/9+u*.28;
      const d=r*(.18+.82*out(u))*(.87+seed(i)*.13);
      c.globalAlpha=fade*(1-u)*.85;
      oval(c,0,0,d,d,tone[1],7*(1-u),a,a+.52);
      oval(c,0,0,d-3,d-3,tone[0],2.4*(1-u),a+.08,a+.42);
    }
  }
  c.restore();
}

// A glowing nucleus with angular basalt plates. The tail points back along
// the flight vector, and its leading edge meets the ground on the damage tick.
function meteor(c:C,age:number,i:number,calm:boolean) {
  const u=sat((age+500)/500),v=1-u*u;
  const x=[-23,38,-4][i]!,y=[5,-10,12][i]!;
  const dir=i===1?1:-1;
  if(age<0){
    if(age< -500)return;
    c.save();c.translate(x+dir*v*(calm?24:191),y-32-v*(calm?33:248));
    c.rotate(-dir*.66);c.globalAlpha=out(u*4);
    const k=(i===2?1.22:.94)*(.67+.33*u);
    c.scale(k,k);
    glow(c,0,0,79,"#ff4616");
    const trail=calm?38:143+u*68;
    for(let j=0;j<11;j++){
      const off=(j-5)*6;
      const l=trail*(1-Math.abs(off)*.012)*(.72+.3*seed(j));
      const bend=off*1.48+Math.sin(age/64+j)*7;
      const w=8+seed(j)*9;
      c.beginPath();c.moveTo(off-w,4);c.quadraticCurveTo(off-w,-l*.43,bend,-l);
      c.quadraticCurveTo(off+5,-l*.23,off+w,0);c.closePath();
      c.fillStyle=j%3===0?"#ff4b13":j%3===1?"#ff9419":"#fff295";c.fill();
    }
    oval(c,0,0,35,37,"#fff8ad");oval(c,0,0,31,32,"#ff8717");
    if(!calm)c.rotate(age*.004);
    for(let j=0;j<7;j++){
      c.rotate(tau/7);
      const h=19+seed(j)*11;
      line(c,[0,-6,-9,-14,-12,-22,-1,-h,10,-23,9,-15],"#67242b");
      line(c,[-12,-22,-1,-h,10,-23,3,-18],"#c64a1c");
      line(c,[-9,-14,-12,-22,-1,-h],"#ffcc4a",2);
    }
    star(c,0,1,10,"#fffbd8");c.restore();
    return;
  }
  if(age>=640)return;
  const t=age/640;
  c.save();c.translate(x,y);c.globalAlpha=(1-t)**1.4;
  glow(c,0,-16,104,"#ff6319");
  for(let j=0;j<(calm?5:15);j++){
    const a=tau*j/(calm?5:15), d=(21+seed(j)*87)*(calm?.42:out(t)),px=d*Math.cos(a),py=d*Math.sin(a)*.5;
    const h=(33+seed(j+i)*87)*Math.sin(Math.PI*(.14+t*.86))*(1-t*.63);
    const w=(10+seed(j*5)*12)*(1-t);
    c.save();c.translate(px,py);
    c.rotate(Math.cos(a)*.62);
    for(let m=0;m<3;m++){
      const size=1-.25*m;
      c.beginPath();c.moveTo(-w*size,0);c.quadraticCurveTo(-w,-h*.34,w*.43,-h*size);
      c.quadraticCurveTo(0,-h*.44,w*size,-h*.21);c.quadraticCurveTo(w*.8,6,-w*size,0);
      c.fillStyle=["#ee350d","#ff9518","#fff3a2"][m]!;c.fill();
    }
    c.restore();
    if(!calm)star(c,px*1.27,py-127*t*(.6+seed(j)),4,"#fff4a3");
  }
  c.restore();
}

function flake(c:C,x:number,y:number,r:number,a:number){
  c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);
  for(let j=0;j<6;j++){
    c.rotate(tau/6);line(c,[0,0,0,-1],"#f3ffff",.12);
    line(c,[-.27,-.78,0,-.55,.27,-.78],"#aff8ff",.11);
  }
  c.restore();
}

function blizzard(c:C,ms:number,r:number,beats:readonly number[],calm:boolean) {
  const age=ms-beats[0]!,fade=sat((age+460)/330)*sat((beats.at(-1)!+740-ms)/600);
  if(!fade)return;
  const spin=calm?0:age*.005;
  c.save();c.globalAlpha=fade;
  // Wind ribbons curl up in opposing directions with tapered tips.
  for(let j=0;j<6;j++){
    const a=spin+j*2.3,rad=r*(.76+.035*j);
    c.beginPath();
    for(let k=0;k<=32;k++){
      const t=k/32,q=a+t*4,x=rad*Math.cos(q),y=rad*.32*Math.sin(q)-j*19-48*t;
      if(!k)c.moveTo(x,y);else c.lineTo(x,y);
    }
    for(let k=32;k>=0;k--){
      const t=k/32,q=a+t*4;
      c.lineTo(rad*Math.cos(q),rad*.32*Math.sin(q)-j*19-48*t-10*Math.sin(t*Math.PI));
    }
    c.fillStyle=j%2?"#bcfcffb0":"#43adffb3";c.fill();
  }
  for(let i=0;i<(calm?10:40);i++){
    const a=i*2.4+spin*(.4+.66*seed(i)),d=r*(.25+.76*seed(i+8));
    const x=d*Math.cos(a),y=d*.41*Math.sin(a)-138*((seed(i+5)+4+(calm?0:age*.0012))%1);
    if(i%5===0)flake(c,x,y,9+seed(i)*9,a);
    else star(c,x,y,1+seed(i)*4,"#e3ffff");
  }
  for(const [i,at] of beats.entries()){
    const t=(ms-at)/522;
    if(t<-.47||t>=1)continue;
    for(let j=0;j<8;j++){
      const a=j*2.4+i*1.17,d=r*(.32+.51*seed(i+j)),x=Math.cos(a)*d;
      const y=Math.sin(a)*d*.48-(t<0&&!calm?(-t)*410:0);
      const h=(44+seed(i*9+j)*52)*(1-sat(t)**2);
      c.save();c.globalAlpha=fade*sat(1+t*2.1)*sat(1.4-t*1.4);
      c.translate(x,y);c.rotate(.26+.24*Math.cos(a));
      line(c,[0,0,-11,-h*.63,0,-h,10,-h*.75],"#e4ffff");
      line(c,[0,-3,0,-h+3,9,-h*.74],"#2389f5");
      line(c,[0,-5,-10,-h*.62,0,-h*.86],"#64e6ff");
      if(t>=0)glow(c,0,-3,27,"#92edff");
      c.restore();
    }
  }
  c.restore();
}

function bolt(c:C,x:number,y:number,x2:number,y2:number,width:number,key:number){
  const points=[x,y];
  for(let k=1;k<10;k++)points.push(x+(x2-x)*k/10+(seed(key+3*k)-.5)*width*7,y+(y2-y)*k/10);
  points.push(x2,y2);
  line(c,points,"#7935ed88",width*4);
  line(c,points,"#be78ff",width*2.1);
  line(c,points,"#fffaff",width);
  for(const k of [6,12]){
    const px=points[k]!,py=points[k+1]!,dx=k===6?1:-1;
    line(c,[px,py,px+dx*25,py+7,px+dx*18,py+15,px+dx*42,py+32],"#eebeff",width*.42);
  }
}
function thunder(c:C,ms:number,r:number,beats:readonly number[],calm:boolean){
  const age=ms-beats[0]!,fade=sat((age+555)/300)*sat((beats.at(-1)!+560-ms)/460);
  if(!fade)return;
  c.save();c.globalAlpha=fade;
  const high=-174;
  // Inked lobes with silver rims and a violet underglow.
  c.save();c.translate(0,high);c.scale(.7+.3*fade,.54+.46*fade);
  for(let i=0;i<11;i++){
    const x=(i-5)*21,y=-Math.sin(i*Math.PI/10)*30+(calm?0:5*Math.sin(ms*.006+i));
    const size=26+12*seed(i);
    oval(c,x,y,size+3,size*.82+3,"#52279a");
    oval(c,x,y-2,size,size*.82,"#b28bfa");
    oval(c,x+1,y+4,size,size*.78,"#61459d");
    oval(c,x,y+11,size,size*.65,"#322862");
  }
  oval(c,0,8,108,26,"#322862");
  for(let i=0;i<6;i++)glow(c,i*35-88,17+Math.sin(i*1.5)*8,29,"#884dce");
  c.restore();
  for(let i=0;i<(calm?0:18);i++){
    const x=(seed(i)-.5)*r*1.8,y=high+28+(seed(i+8)*132+ms*.4)%124;
    line(c,[x,y,x-4,y+13],"#d9beff99",1.8);
  }
  for(const [i,at] of beats.entries()){
    const t=(ms-at)/355;
    if(t<-.4 || t>=1)continue;
    const x=[-68,67,0][i]!,y=[-8,9,0][i]!;
    const phase=calm?0:Math.floor(Math.max(0,t)*4);
    c.globalAlpha=fade*sat((.99-t)*1.9);
    glow(c,x*.64,high+18,46,"#d2a0ff");
    if(t<0){star(c,x*.64,high+18,10*(1+t*2),"#fff1ff");continue;}
    if(calm)c.globalAlpha*=.55;
    bolt(c,x*.64,high+12,x,y,i===2?7:5,phase+i*43);
    for(const sign of [-1,1])bolt(c,x*.64,high+24,x+sign*52,y-5,2,sign*34+phase);
    glow(c,x,y-7,74,"#d497ff");star(c,x,y-8,21,"#fff5ff");
    for(let j=0;j<7;j++){
      const a=tau*j/7;
      bolt(c,x,y,x+Math.cos(a)*57,y+Math.sin(a)*35,1.3,j+phase);
    }
  }
  c.restore();
}

function quake(c:C,ms:number,r:number,beats:readonly number[],calm:boolean){
  // A moving fault lifts irregular stone slabs in three bands.
  for(const [i,at] of beats.entries()){
    const age=ms-at;
    if(age<0||age>=760)continue;
    const u=age/760;
    const rise=calm ? .73:out((age+24)/150)*(1-sat((age-327)/420)**2);
    for(let j=0;j<8;j++){
      const a=tau*(j+.44*i)/8,d=r*(.31+.25*i);
      const x=Math.cos(a)*d,y=Math.sin(a)*d*.55;
      const h=(35+seed(i*13+j)*49)*(1-.32*Math.sin(a))*rise;
      const w=13+seed(j*2)*11;
      c.save();c.translate(x,y);c.rotate(Math.cos(a)*.31);
      c.globalAlpha=sat((1-u)*2.8);
      glow(c,0,0,w*2.1,"#ffae24");
      line(c,[-w,0,-w,-h,w,-h,w*.74,-3,0,3],"#452932");
      line(c,[-w+2,0,-w+1,-h,2,-h+9,0,1],"#ba6937");
      line(c,[1,1,3,-h+9,w-1,-h,w*.7,-4],"#673939");
      line(c,[-w,-h,-5,-h-10,w*.8,-h-8,w,-h,2,-h+9],"#f1ad56");
      line(c,[-w,-h,2,-h+9,w,-h],"#ffed9b",2.3);
      line(c,[-w,-h*.45,-4,-h*.33,6,-h*.52,w*.81,-h*.42],"#4f2821",5);
      line(c,[-w,-h*.45,-4,-h*.33,6,-h*.52,w*.81,-h*.42],"#ffb124",2);
      if(!calm){
        const b=Math.sin(u*Math.PI);
        c.translate(w*1.22*b,-b*(75+60*seed(i+j)));
        c.rotate(j+u*5);
        line(c,[-7,0,-2,-8,7,-3,4,7,-3,5],"#603124");
        line(c,[-7,0,-2,-8,7,-3,0,1],"#ffcb72");
      }
      c.restore();
    }
    for(let j=0;j<16;j++){
      const a=j*tau/16,d=r*(.3+.24*i+.23*u);
      c.save();c.globalAlpha=(1-u)*.67;
      glow(c,d*Math.cos(a),d*Math.sin(a)*.55-17*u,22+18*u,"#ffce91");
      c.restore();
    }
  }
}

export function ultimate(c:C,school:School,p:Point,ms:number,r:number,beats:readonly number[],calm:boolean){
  if(ms<0||ms>beats.at(-1)!+800)return;
  c.save();c.translate(p.x,p.y);
  c.lineCap="round";c.lineJoin="round";
  if(school==="fire")beats.forEach((at,i)=>meteor(c,ms-at,i,calm));
  else if(school==="ice")blizzard(c,ms,r,beats,calm);
  else if(school==="lightning")thunder(c,ms,r,beats,calm);
  else quake(c,ms,r,beats,calm);
  c.restore();
}
