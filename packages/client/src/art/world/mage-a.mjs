// Appearance only. The production actor still owns occlusion order, the poses and facing.
const rad=Math.PI/180;
function joint(c,p,draw){c.save();c.translate(p.x,p.y);c.rotate(p.a*rad);draw();c.restore()}
function ink(c,d,fill,line="#27171d",w=3){
  const path=new Path2D(d);c.fillStyle=fill;c.fill(path);
  if(w){c.strokeStyle=line;c.lineWidth=w;c.stroke(path)}
}
function blend(c,x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
// Shared by portraits, the field and town. Decode once per page.
export function makeMageA(sheet){
  function piece(x,y,w,h){
    return (c,px,py,pw,ph)=>c.drawImage(sheet,x,y,w,h,px,py,pw,ph);
  }
  const face=piece(0,0,439,350);
  const crystal=piece(444,0,134,155);
  const fist=piece(928,0,95,97);
  const book=piece(584,0,130,188);
  const coat=piece(0,355,414,575);
  const cape=piece(420,355,520,607);
  const upper=piece(720,0,201,243);
  const lower=piece(946,278,219,271);
  const shoulder=piece(940,556,246,125);
  function back(c,r){
    // actor calls this under the legs, both sleeves and equipment in neck coordinates.
    c.save();
    c.rotate((r.cape*1.15-r.neck.a+r.chest.a*.27)*rad);
    cape(c,-141,24,240,187);
    c.restore();
    ink(c,'M-29 24 L-23 -18 Q-20 -28 21 -15 L36 5 L27 35Z',blend(c,-44,-10,12,-3,'#272344','#483f80','#191730'));
  }
  function head(c){
    c.save();c.scale(.697,.697);c.translate(-290,-385);face(c,60,47,439,350);
    c.restore()
  }
  function neckline(c,r){
    joint(c,r.neck,()=>{
      c.scale(.697,.697);
      ink(c,'M-102 61 Q-96 16 -44 11 L-5 18 L7 52Z','#393879','#251831',3);
      shoulder(c,-130,-35,246,125)
    })
  }
  function arm(c,r,id){
    const b=r[id],near=id==='right';
    for(const [a,z,src,w] of [[b.shoulder,b.elbow,upper,58],[b.elbow,b.hand,lower,54]]){
      joint(c,a,()=>{
        c.rotate(-Math.PI/2);
        const len=Math.hypot(z.x-a.x,z.y-a.y);
        ink(c,'M-16 0 Q0 -21 16 0 L15 '+len+' L-15 '+len+'Z',near?'#292952':'#211f40');
        const pad=src===upper?19:16;
        src(c,-w/2,-pad,w,len+pad+(near?2:-7));
        if(near&&src===lower){
          c.translate(0,len);
          ink(c,'M-21 -23 Q-3 -34 20 -21 L20 0 L-20 0Z',blend(c,-21,0,21,0,'#422121','#ae6342','#6d3428'),'#27171d',2.5);
          ink(c,'M-20 -23 Q-3 -34 20 -21 L20 -17 Q0 -27 -20 -18Z',blend(c,-20,0,20,0,'#925128','#ffdc86','#ab5c31'),'#47251d',1.6)
        }
      })
      if(near&&src===upper)neckline(c,r)
    }
  }
  function staff(c,r){
    joint(c,r.right.hand,()=>{
      c.save();c.scale(1,r.projection??1);
      const wood=blend(c,-6,0,6,0,'#522a23','#c98858','#905340','#62362e');
      const brass=blend(c,-10,0,10,0,'#824623','#dfa043','#fff5ad','#f6bd4f','#914f1a');
      ink(c,'M-6 -85 L6 -85 L6 181 L-6 181Z',wood);
      for(const y of [39,164,181]){
        c.save();c.translate(0,y);ink(c,'M-8 -6 Q0 -8 8 -6 L9 5 Q0 8 -9 5Z',brass,'#40211c',2.6);c.restore()
      }
      c.translate(0,-111);c.rotate(.174);c.scale(.64,.64);crystal(c,-68,-70,134,155);c.restore();
      c.rotate(.16);fist(c,-26,-31,61,62);
    })
  }
  const layers={
    arm,
    chest(c,r){
      joint(c,r.chest,()=>{
        coat(c,-77,-121,154,184);
        // Sew the sleeve into the opening on the coat. This panel stays at the seam.
        ink(c,'M-61 -82 Q-47 -96 -34 -80 Q-21 -62 -44 -44 Q-55 -46 -61 -82Z',
          blend(c,-58,-61,-32,-58,'#252344','#464383','#312e62','#211d42'),'#231929',2.4)
      })
    },
    book(c,b){joint(c,b.hand,()=>{c.rotate(-.119);book(c,-51,-83,75,108)})}
  };
  return {back,head,staff,...layers};
}
