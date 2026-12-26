// Fire Ball I and II · world pixels, except the spellbook which is painted in rig space.
type C = CanvasRenderingContext2D;
type P = {x:number;y:number};
const tau = Math.PI*2;
const clamp = (n:number)=>Math.max(0,Math.min(1,n));
const amber="#ffb32d", gold="#ffea88", ivory="#fffde1", red="#fa300c";
function disk(c:C,x:number,y:number,r:number,color:string) {
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
function halo(c:C,x:number,y:number,r:number,color:string) {
  if (r<.1) return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.54,color+"7a");g.addColorStop(1,color+"00");
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function trace(c:C,color:string,width:number) {
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function star(c:C,x:number,y:number,r:number,color:string) {
  c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.21,y-r*.2);c.lineTo(x,y-r*1.45);
  c.lineTo(x+r*.21,y-r*.2);c.lineTo(x+r,y);c.lineTo(x+r*.21,y+r*.2);
  c.lineTo(x,y+r*1.45);c.lineTo(x-r*.21,y+r*.2);c.closePath();c.fillStyle=color;c.fill();
}

// The two arcs are ornaments on one cast. Each tap still releases a single bolt.
function flamePair(c:C,r:number,angle:number) {
  c.save();c.rotate(angle);c.scale(r,r);
  for (let j=0;j<2;j++) {
    c.beginPath();c.moveTo(-.92,.48);
    c.bezierCurveTo(-.27,1.17,.96,.91,1.19,-.38);
    c.quadraticCurveTo(1.05,-.22,.96,-.24);
    c.quadraticCurveTo(1.07,-.46,.95,-.8);
    c.bezierCurveTo(.65,.46,.18,.81,-.92,.48);
    c.fillStyle="#ff4d06";c.fill();
    c.beginPath();c.moveTo(-.67,.59);
    c.quadraticCurveTo(.54,1.07,1.01,-.13);
    c.quadraticCurveTo(.48,.77,-.67,.59);c.fillStyle=gold;c.fill();
    star(c,.86,.08,.15,ivory);c.rotate(Math.PI);
  }
  c.restore();
}

export function fireSeal(c:C,p:P,elapsed:number,release:number,calm:boolean,upgraded=false) {
  if(elapsed<0 || elapsed>release+220) return;
  const u=clamp(elapsed/release),fade=clamp(1-(elapsed-release)/220);
  const scale=.55+.45*(1-(1-clamp(u*3.6))**3)+.08*(1-fade);
  c.save();c.translate(p.x,p.y);c.scale(scale,scale*.55);
  c.globalAlpha=clamp(elapsed/88)*fade;
  disk(c,0,0,86,"#981d1470");
  c.globalCompositeOperation="lighter";
  halo(c,0,0,113,"#e13208");
  c.lineJoin="round";c.lineCap="round";
  for (const r of [53,63,83,88]) {
    c.beginPath();c.arc(0,0,r,0,tau);
    trace(c,"#ff310c99",5);trace(c,r===83||r===53?gold:"#ff7135",r===83?2.1:1.4);
  }
  const spin=calm?0:elapsed*.00115;
  if(upgraded) {
    c.save();c.rotate(-spin*1.4);
    for(let j=0;j<8;j++) {
      c.beginPath();c.arc(0,0,97,.1,.68);trace(c,"#ff5b20",3);
      c.beginPath();c.moveTo(87,0);c.lineTo(97,6);c.lineTo(109,0);c.lineTo(97,-6);c.closePath();
      trace(c,amber,2);star(c,97,0,4,ivory);c.rotate(tau/8);
    }
    c.restore();
  }
  c.rotate(spin);
  // Two opposed curved triangles, with an ember at each tip.
  for(let i=0;i<6;i++) {
    c.beginPath();c.moveTo(0,-60);c.quadraticCurveTo(12,-7,52,30);
    trace(c,"#ff351a",3.6);trace(c,amber,1.4);
    star(c,0,-57,4.5,ivory);c.rotate(tau/6);
  }
  c.rotate(-spin*1.75);
  for(let i=0;i<24;i++) {
    c.beginPath();
    if(i%4===0){
      star(c,0,-85,5,gold);
      c.moveTo(-6,-73);c.lineTo(0,-79);c.lineTo(6,-73);c.lineTo(0,-67);c.closePath();
    } else {
      c.moveTo(-4,-68);c.lineTo(-4,-77);c.lineTo(4,-70);c.lineTo(4,-78);
      c.moveTo(-4,-74);c.lineTo(0,i%3?-78:-69);
    }
    trace(c,i%4===0?gold:amber,1.7);c.rotate(tau/24);
  }
  c.restore();
  if(calm)return;
  c.save();c.globalAlpha=fade*u;
  for(let i=0;i<12;i++){
    const t=(i*.37+elapsed*.0017)%1,a=tau*i/12+spin*.5;
    star(c,p.x+Math.cos(a)*76,p.y+Math.sin(a)*42-t*46,2.6*(1-t)+.5,i%2?gold:amber);
  }
  c.restore();
}

// A hinged leaf unfolds over the equipped cover, retaining the original glove and binding.
export function firePages(c:C,b:P & {a:number},u:number) {
  const spread=clamp((u-.08)*4)*clamp((.95-u)*4);
  if(!spread)return;
  c.save();c.translate(b.x,b.y-14);c.rotate((b.a-9)*Math.PI/180);
  c.scale(spread,spread*.75);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    c.beginPath();c.moveTo(0,-14);c.quadraticCurveTo(15,-28,39,-24);c.lineTo(43,10);
    c.quadraticCurveTo(15,8,0,20);c.closePath();c.fillStyle="#ffe6aa";c.fill();trace(c,"#743112",4);
    for (let i=0;i<3;i++) {
      c.beginPath();c.moveTo(6,-8+i*8);c.quadraticCurveTo(19,-15+i*8,33,-14+i*8);trace(c,"#cf4716",2.6);
    }
    c.restore();
  }
  c.globalCompositeOperation="lighter";halo(c,0,0,51,"#ff600e");star(c,0,-12,9,ivory);c.restore();
}

function core(c:C,r:number,t:number) {
  c.save();c.globalCompositeOperation="lighter";halo(c,0,0,r*2.5,"#ff4905");c.restore();
  disk(c,0,0,r,red);
  c.save();c.rotate(t*.009);
  for(let i=0;i<3;i++){
    c.beginPath();c.arc(0,0,r*.91,0,1.68);trace(c,i?amber:gold,r*.16);
    star(c,r*.88,0,r*.23,gold);c.rotate(tau/3);
  }
  c.restore();
  disk(c,0,0,r*.79,"#ff8b05");disk(c,r*.06,0,r*.63,"#ffdf35");
  disk(c,r*.13,-r*.05,r*.47,ivory);
}

export function fireCharge(c:C,p:P,u:number,calm:boolean,upgraded=false) {
  if(u<=0||u>1.12)return;
  c.save();c.translate(p.x,p.y);
  const r=3+(upgraded?21:16)*clamp((u-.20)/.72);
  c.globalAlpha=clamp(u*5)*clamp((1.12-u)/.12);
  if(!calm)for(let i=0;i<10;i++) {
    const a=i*2.4+u*5,t=(i*.37+u*1.7)%1,d=r+(1-t)*33;
    star(c,Math.cos(a)*d,Math.sin(a)*d,1+2.2*t,i%2?gold:amber);
  }
  if(upgraded) {
    c.save();
    // Wait until the staff has cleared the face before the two flames sweep in.
    c.globalAlpha*=clamp((u-.24)/.12);
    const angle=calm ? .5 : u*tau*1.16;
    const gather=clamp((u-.14)/.8);
    flamePair(c,33-6*gather,angle);
    if(!calm)for (const sign of [-1,1]) {
      const orbit=36-31*gather*gather;
      const x=sign*orbit*Math.cos(angle),y=sign*orbit*Math.sin(angle);
      halo(c,x,y,17,"#ff530c");disk(c,x,y,5,amber);star(c,x,y,5,ivory);
    }
    c.restore();
  }
  core(c,r,calm?0:u*800);c.restore();
}

export function fireFlight(c:C,p:P & {angle:number;d:number},age:number,calm:boolean,upgraded=false) {
  const t=calm?0:age;
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);
  const length=Math.min(calm?38:upgraded?142:101,p.d+12);
  c.save();c.globalCompositeOperation="lighter";c.scale(1,.5);
  halo(c,-length*.34,0,length*.58,"#f53c06");c.restore();
  for(let i=0;i<7;i++){
    const y=(i-3)*4.7,x=-length*(.78+.2*Math.cos(i*4+t*.022)-.07*Math.abs(i-3));
    const wobble=6*Math.sin(t*.023+i*2);
    c.beginPath();c.moveTo(9,y*.66);c.quadraticCurveTo(x*.57,y*1.55+wobble,x,y+wobble);
    c.quadraticCurveTo(x*.52,y*.55+wobble*.4,4,y*.28+10);c.closePath();
    c.fillStyle=["#f4300990","#ff5016","#ff9d11","#fff7aa","#ffe54a","#ff670b","#fa321394"][i]!;c.fill();
  }
  if(!calm)for(let i=0;i<12;i++){
    const k=(i*.29+t*.004)%1;
    star(c,-length*k,(i%2?1:-1)*(12+Math.sin(i*23)*6+10*k),3*(1-k)+.6,i%3?amber:gold);
  }
  if(upgraded){
    // Follow the direction of travel, tapering each helix towards the launch point.
    for(const sign of [-1,1]){
      c.beginPath();
      for(let j=0;j<=24;j++){
        const u=j/24;
        const y=sign*(1-u*.72)*(calm?20:26*Math.sin(8*u-t*.021+.9));
        if(!j)c.moveTo(0,y);else c.lineTo(-length*u,y);
      }
      trace(c,"#ef3506c0",8);trace(c,amber,4.5);trace(c,ivory,1.5);
    }
  }
  core(c,(upgraded?24:19)+Math.sin(t*.04),t);
  if(upgraded) flamePair(c,31,t*.012);
  c.restore();
}

export function fireBlast(c:C,p:P,age:number,radius:number,calm:boolean,upgraded=false) {
  if(age<0||age>620)return;
  const t=age/620,open=1-(1-clamp(age/240))**3;
  c.save();c.translate(p.x,p.y);
  c.globalAlpha=(calm ? .64 : .94)*clamp((1-t)*1.65);
  c.save();c.globalCompositeOperation="lighter";c.scale(1,.68);
  halo(c,0,0,radius*(.66+.85*open),"#ff4709");c.restore();
  // Broken arcs of pressure spread along the ground and disperse into sparks.
  c.save();c.scale(1,.58);c.globalCompositeOperation="lighter";
  for(let j=0;j<5;j++){
    const a=j*tau/5+t*.8;
    c.beginPath();c.arc(0,0,radius*(.20+.92*open),a,a+.88*(1-t));
    trace(c,j%2?amber:"#ff5b14",5*(1-t));
  }
  c.restore();
  for(let i=0;i<(calm?5:9);i++){
    const a=i*2.4,d=radius*open*(.68+.21*Math.sin(i*41)),s=1-t;
    const x=d*Math.cos(a),y=d*Math.sin(a)*.63-30*t;
    c.save();c.translate(x,y);c.rotate((a+Math.PI/2)*(1-t*.35)+.18*Math.cos(i*4+t*4));
    const h=(20+10*Math.sin(i*19)+open*13)*s;
    for(const [color,k] of [[red,1],[amber,.73],[gold,.42]] as const){
      c.save();c.scale(k,k);
      c.beginPath();c.moveTo(-h*.43,h*.42);
      c.bezierCurveTo(-h*.69,-h*.25,h*.23,-h*.58,-h*.17,-h*1.28);
      c.quadraticCurveTo(h*.26,-h*.83,h*.23,-h*.36);
      c.lineTo(h*.54,-h*.77);c.quadraticCurveTo(h*.5,h*.13,0,h*.78);
      c.fillStyle=color;c.fill();c.restore();
    }
    c.restore();
  }
  if(!calm)for(let i=0;i<25;i++) {
    const a=i*2.399,d=(.7+.35*Math.cos(5*i))*radius*(1-(1-t)**4)*1.35;
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.85-125*t*(1-t);
    star(c,x,y,1+3.5*(1-t),i%2?gold:amber);
  }
  if(upgraded){
    // Lift the fire upwards, keeping its footprint within the existing damage radius.
    c.save();c.translate(0,-24*open);c.scale(1,.86);
    flamePair(c,radius*(.28+.55*open),calm ? .35 : open*2.3+t);
    if(!calm)for(let i=0;i<12;i++){
      const a=i*2.4, k=clamp(age/440);
      const x=Math.sin(a)*radius*.85*open, y=-k*(36+44*Math.sin(a)**2);
      c.beginPath();c.moveTo(x*.88,y+18*(1-k));c.lineTo(x,y);
      trace(c,amber,3*(1-k)+.2);star(c,x,y,5*(1-t),gold);
    }
    c.restore();
  }
  const flash=clamp(1-age/200);
  if(flash>0){
    c.globalAlpha*=flash;
    halo(c,0,0,61,"#ffbb32");star(c,0,0,40,ivory);
  }
  c.restore();
}
