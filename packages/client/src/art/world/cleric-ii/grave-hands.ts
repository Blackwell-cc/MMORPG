import {clamp,out,glow,path,line,type C} from "../cleric-runes.ts";

// The hit identifies the spell. RootArt still owns the actual lifetime and pose.
const contacts = new Map<string,number>();
export function graveContact(id:string){
  const now=performance.now();
  for(const [key,time] of contacts)if(now-time>2200)contacts.delete(key);
  contacts.set(id,now);
}
export function clearGraves(){ contacts.clear() }
const ink="#271329",bone="#ccc1a8";
function claw(c:C,grip:number,sway:number){
  c.lineJoin=c.lineCap="round";
  // Fingers bend from the knuckles in sequence, tips curling onto the ankle.
  for(let i=0;i<4;i++){
    const x=-10+6*i,y=-16-Math.sin(i)*3;
    const a=(i-1.5)*.36+.23+grip*.42+sway;
    const b=a+.35+grip*1.03;
    const l=9+3*Math.sin(i),u=x+l*Math.sin(a),v=y-l*Math.cos(a);
    const px=u+8*Math.sin(b),py=v-8*Math.cos(b);
    for(const [color,w] of [[ink,8.5],["#594c63",5.6],[bone,2.6]] as const){
      c.beginPath();c.moveTo(x,y+5);c.lineTo(u,v);c.lineTo(px,py);line(c,color,w);
    }
    path(c,"#f2dec1",px-2,py-2,px+3,py-1,px+2,py+5+3*grip);line(c,ink,1.1);
  }
  path(c,"#55435e",-10,18,-8,-1,-14,-11,-13,-17,-3,-21,9,-19,13,-10,7,1,11,16);
  line(c,ink,2.2);
  path(c,"#968898",-8,4,-11,-14,0,-18,8,-17,9,-11,1,1);
  for(let i=-1;i<=1;i++){
    c.beginPath();c.moveTo(i*7-2,-15);c.lineTo(i*4,-2);line(c,bone,1.9);
  }
  path(c,"#e84669",-7,-10,-1,-8,5,-12,0,-5);line(c,ink,1);
  c.save();c.translate(8,-4);c.rotate(.6*grip);
  path(c,"#b8a995",0,3,8,-3,10,-11,7,-13,4,-7,-1,-5);line(c,ink,2);c.restore();
  path(c,"#391e37",-12,0,2,4,9,0,12,12,1,17,-14,13);line(c,ink,2);
  path(c,"#ab5c48",-12,0,1,4,10,0,11,4,0,8,-12,4);line(c,"#ffc680",1.5);
}
export function graveHands(c:C,id:string|undefined,left:number,calm:boolean,front:boolean){
  const start=id ? contacts.get(id):undefined;
  if(start===undefined)return false;
  const age=performance.now()-start;
  if(age>2200)return false;
  const up=calm?1:out(age/220)*out(left/.19);
  const grip=calm?1:out((age-120)/200);
  if(!front){
    glow(c,0,1,62,"#d6284d",21);
    c.beginPath();c.ellipse(0,2,45,11,0,0,Math.PI*2);
    c.fillStyle="#271329";c.fill();line(c,"#ff976b",2);
  }else{
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.beginPath();c.rect(0,-80,62,89);c.clip();
      c.translate(38-11*grip,40-39*up);c.rotate(-.53+.25*grip);c.scale(-.76,.78);
      claw(c,grip,calm?0:.05*Math.sin(age/112+side));c.restore();
      const x=side*28;
      path(c,"#422039",x-13,9,x-7,1,x+3,6,x+9,2,x+15,9);line(c,"#a86152",1.4);
    }
  }
  return true;
}
