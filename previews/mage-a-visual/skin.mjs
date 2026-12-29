// Appearance only. The production actor still owns occlusion order, the poses and facing.
import * as studio from "../../packages/client/src/art/world/codex/archer/archer.mjs";
import {at} from "../../packages/client/src/art/world/meadow-hands.mjs";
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
// Atlas outlines are in original texture coordinates. No frame images or motion data are baked.
function piece(img,box,d){
  const [x,y,w,h]=box,buf=document.createElement('canvas');buf.width=w;buf.height=h;
  const g=buf.getContext("2d");g.translate(-x,-y);
  if(d)g.clip(new Path2D(d));
  g.drawImage(img,0,0);
  return (c,px,py,pw,ph=pw*h/w)=>c.drawImage(buf,px,py,pw,ph);
}
export function costume(src,cloth,shadow){
  const face=piece(src,[60,47,439,350],
   'M71 199 C56 189 69 148 86 135 Q92 130 115 140 C153 82 186 32 258 59 Q299 70 349 105 L353 105 L373 127 L398 138 L390 145 L408 169 C451 165 488 179 494 201 Q496 231 447 257 Q475 298 441 326 Q445 309 438 299 Q438 335 402 345 Q406 363 387 376 Q371 388 348 390 Q324 391 282 370 L259 372 Q236 388 224 382 Q231 376 231 366 Q210 370 200 364 Q213 353 212 346 Q187 354 168 335 Q186 335 199 317 L179 322 L179 318 L162 307 Q104 303 99 277 Q95 249 159 231 L170 222 C171 188 183 170 184 154 Q178 149 150 168 Q133 184 112 175 Q94 164 78 188 L74 198Z');
  const crystal=piece(src,[29,268,134,155],
   'M82 273 L107 296 Q126 297 134 320 L159 331 L141 353 Q140 369 124 381 L121 399 Q133 407 124 416 L98 421 Q86 415 93 405 L79 383 Q59 383 51 355 L33 345 L54 327 Q60 311 76 303Z');
  const fist=piece(src,[87,447,95,97],
   'M91 480 Q91 460 127 456 Q135 446 148 454 L158 470 Q165 477 165 498 Q163 531 144 533 L120 538 Q103 537 101 523 L96 510 L97 505 Q90 497 95 488Z');
  const book=piece(src,[372,405,130,188],
   'M383 454 Q381 437 394 433 L461 410 Q473 408 476 422 L489 428 Q498 428 496 438 L481 507 Q505 512 489 540 Q489 550 480 559 Q476 570 464 574 Q437 594 411 566 L392 569 Q375 568 377 550Z');
  const coat=piece(cloth,[61,238,414,575],
   'M69 722 L157 599 L162 552 L152 523 L121 485 C103 472 74 371 99 346 Q111 322 175 307 Q239 289 344 326 Q408 350 408 395 L395 450 L393 533 L401 556 L402 602 L469 726 L444 766 L382 800 L363 766 L336 773 L330 811 L202 790 L187 787 L88 760Z');
  const cape=piece(cloth,[452,361,520,607],
    'M455 912 L460 832 L632 397 L623 367 L826 362 L823 397 L967 836 L967 914 L915 966 L533 966Z');
  const upper=piece(cloth,[1020,107,201,243]),lower=piece(cloth,[1255,133,219,271]);
  // Original neckline, including the neck and clasp, registered with the jaw.
  const shoulder=piece(src,[160,350,246,125],
    'M169 461 Q167 447 184 436 C194 411 210 405 222 406 Q231 397 255 395 L250 379 L270 355 L361 385 L357 398 Q381 403 397 429 L389 458 Q371 453 356 440 L344 457 L316 437 Q274 488 210 454 Q185 446 169 461Z');
  function back(c,r){
    // actor calls this under the legs, both sleeves and equipment in neck coordinates.
    c.save();
    c.rotate((r.cape*1.15-r.neck.a+r.chest.a*.27)*rad);
    cape(c,-141,24,240,187);
    c.restore();
    ink(c,'M-29 24 L-23 -18 Q-20 -28 21 -15 L36 5 L27 35Z',blend(c,-44,-10,12,-3,'#272344','#483f80','#191730'));
  }
  function head(c,r){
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
    // Default Mage trousers and articulated boots are drawn together by actor.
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
  return (c,r,kit,side,shade=true)=>{
    const img={tailor:{},shadow,outfit03:layers,customHead:{back:g=>back(g,r),front:g=>head(g,r)}};
    const pose={...r,left:{...r.left,cover:r.left.hand}};
    studio.actor(c,img,'mage',{...kit,head:'none'},0,0,1,side,shade,{pose,drawHand:staff});
  }
}
export const gem=r=>at(r.right.hand,0,-111*(r.projection??1));
