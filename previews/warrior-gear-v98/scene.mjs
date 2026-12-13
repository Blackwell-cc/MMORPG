// Review timeline only. All movements are sampled at an explicit time.
export function createStage(data,images,look){
  const moves=data.actions,walkMs=1000*data.distance/data.speed;
  const durations={idle:3700,walk:walkMs*4,combo:560+moves.slice(0,3).reduce((s,m)=>s+m.timesMs[3],0),
    sweep:610+moves[3].timesMs[3]};
  durations.all=2100+durations.walk+durations.combo+durations.sweep;
  const labels={idle:'ยืน',walk:'เดิน',combo:'คอมโบ',sweep:'ดาบกวาด',all:'ต่อเนื่อง'};
  function sample(mode,ms){
    ms=((ms%durations[mode])+durations[mode])%durations[mode];
    if(mode==='all'){
      if(ms<2100)return sample('idle',ms);
      ms-=2100;
      for(const m of ['walk','combo','sweep']){if(ms<durations[m])return sample(m,ms);ms-=durations[m]}
      return sample('idle',0);
    }
    const p={mode,ms,i:0,offset:0,hit:-9999,move:-1};
    if(mode==='idle')return p;
    if(mode==='walk'){
      p.i=1+Math.floor(ms/walkMs*8+1e-7)%8;
      return p;
    }
    let t=ms-240;
    const from=mode==='combo'?0:3;
    for(let ix=from;ix<(from?4:3);ix++){
      const a=moves[ix],time=a.timesMs,src=a.sourceMs;
      if(t>=time[2])p.hit=t-time[2];
      if(t>=time[3]){t-=time[3];continue}
      if(t<0)break;
      p.move=ix;
      const segment=t<time[1]?0:t<time[2]?1:2;
      const f=(t-time[segment])/(time[segment+1]-time[segment]);
      const stamp=t>=time[2]&&t<time[2]+a.holdMs?src[2]:
        src[segment]+(src[segment+1]-src[segment])*f;
      for(const [at,id] of a.poses)if(stamp+1e-7>=at)p.i=id;
      p.offset=a.reachOffset*(segment===0?-.15*f:segment===1?1.15*f-.15:.5+.5*Math.cos(Math.PI*f));
      break;
    }
    return p;
  }
  function target(c,p){
    const u=Math.max(0,Math.min(1,p.hit/200)),flinch=Math.sin(u*Math.PI),bounce=Math.sin(.009*p.ms)*.025;
    const width=72*(1+bounce+.16*flinch),height=72*(1-bounce-.18*flinch);
    c.drawImage(images.shadow,62,-10,80,20);
    c.drawImage(images.slime,100+5*flinch-width*.5,-height*.89,width,height);
  }
  function contact(c,p){
    if(p.hit<0||p.hit>=165)return;
    const t=p.hit/165;
    c.save();c.translate(77,-34);c.globalAlpha=(1-t)**.8;
    c.rotate(p.mode==='sweep'?-.65:-.26);
    for(let j=0;j<7;j++){
      c.rotate(2*Math.PI/7);
      const l=(j%2?18:31)*(1-.6*t),r=4+26*t;
      c.beginPath();c.moveTo(r,0);c.lineTo(r+4,-2);c.lineTo(r+l,0);c.lineTo(r+4,2);
      c.closePath();c.fillStyle=j%2?'#ffcf5c':'#fff9d7';c.fill();
    }
    c.restore();
  }
  function plaque(c,x,y,name,sub,active){
    c.save();c.translate(x,y);c.beginPath();c.roundRect(-153,-39,306,78,13);
    c.fillStyle=active?'#133a32f2':'#2c241cee';c.fill();
    c.strokeStyle=active?'#f6c772':'#c5a278';c.lineWidth=2;c.stroke();
    c.textAlign='center';c.font='600 27px Prompt';c.fillStyle='#fff5d7';c.fillText(name,0,-3);
    c.font='500 19px Prompt';c.fillStyle=active?'#fada93':'#e7d5b5';c.fillText(sub,0,25);
    c.restore();
  }
  function draw(c,{mode,ms,bits,compare=true,dir=1,title='',caption=''}){
    const p=sample(mode,ms);
    const battle=p.mode==='combo'||p.mode==='sweep';
    const zoom=battle?(compare?2.89:3.34):2560/(4*data.distance);
    c.save();c.scale(c.canvas.width/1280,c.canvas.height/720);
    c.imageSmoothingEnabled=true;
    const offset=p.mode==='walk'?p.ms/1000*data.speed*zoom*dir:0;
    const shift=(offset%1280+1280)%1280;
    c.drawImage(images.town,-shift,0,1280,720);
    if(shift)c.drawImage(images.town,1280-shift-.75,0,1281,720);
    const shade=c.createRadialGradient(640,380,140,640,380,735);
    shade.addColorStop(0,'rgba(47,35,20,.05)');shade.addColorStop(.69,'rgba(28,30,16,.11)');shade.addColorStop(1,'rgba(8,22,18,.61)');
    c.fillStyle=shade;c.fillRect(0,0,1280,720);
    const bottom=c.createLinearGradient(0,555,0,720);
    bottom.addColorStop(0,'rgba(14,25,17,0)');bottom.addColorStop(1,'rgba(8,19,16,.74)');
    c.fillStyle=bottom;c.fillRect(0,555,1280,165);
    if(compare){
      const stripe=c.createLinearGradient(0,70,0,668);
      for(const [t,v] of [[0,0],[.29,.6],[.73,.6],[1,0]])stripe.addColorStop(t,'rgba(255,237,179,'+v+')');
      c.fillStyle=stripe;c.fillRect(639,70,2,598);
    }
    for(const x of compare?[320,960]:[640]){
      const starter=x===320,gear=starter?0:bits;
      const x0=x-dir*(battle?zoom*33:0);
      const y0=compare?550:568;
      c.save();c.translate(x0,y0);c.scale(zoom*dir,zoom);
      if(battle)target(c,p);
      c.drawImage(images.shadow,p.offset-58,-15,116,30);
      look.paint(c,p.i,gear,p.offset,0,1,1,p.ms/1000);
      if(battle)contact(c,p);
      c.restore();
      const count=(gear&1)+((gear>>1)&1)+((gear>>2)&1)+((gear>>3)&1);
      const text=count===4?'หมาป่าคราม':count?'ชุดผสม':'ชุดเริ่มต้น';
      const slot=(gear&16)?'  +  หมวกหนัง':'';
      plaque(c,x,645,starter?'ชุดเริ่มต้น':text,starter?'Warrior':('ชิ้นส่วนเซ็ต  '+count+' / 4'+slot),!starter);
    }
    if(title){
      c.fillStyle='#112e27ed';c.fillRect(0,0,1280,77);
      c.fillStyle='#e1b864';c.fillRect(0,76,1280,2);
      c.textAlign='left';c.font='600 28px Prompt';c.fillStyle='#ffefc7';c.fillText(title,40,49);
      c.textAlign='right';c.font='500 25px Prompt';c.fillStyle='#fce6ad';c.fillText(caption,1240,49);
    }
    c.restore();return p;
  }
  return {durations,sample,draw,labels};
}
