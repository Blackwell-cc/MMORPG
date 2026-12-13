import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync,readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const {createCanvas,loadImage,GlobalFonts}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))('@napi-rs/canvas');
const root=fileURLToPath(new URL('../../',import.meta.url));
const dir=root+'art/proposals/bag-shop-v97/';
const m=JSON.parse(readFileSync(dir+'manifest.json','utf8'));
assert.equal(m.status,'proposal');
const all=Object.entries(m.assets);
assert.equal(all.length,31);
assert.equal(readdirSync(dir).filter(f=>f.endsWith('.png')).length,31);
const hashes=new Set();
for(const [id,a] of all){
  const raw=readFileSync(dir+a.file);
  assert.equal(a.file,id+'.png');
  assert.equal(createHash('sha256').update(raw).digest('hex'),a.sha256);
  assert.ok(a.source&&a.rights&&a.status==='proposal'&&a.frames===1&&a.worldHeight===null);
  hashes.add(a.sha256);
  const im=await loadImage(raw);
  assert.deepEqual([im.width,im.height],a.cell);
  assert.deepEqual(a.cell,a.screenSize.map(n=>n*2));
  const c=createCanvas(im.width,im.height).getContext('2d');
  c.drawImage(im,0,0);
  const alpha=c.getImageData(0,0,im.width,im.height).data.filter((_,n)=>n%4===3);
  assert.ok(alpha.includes(0)&&alpha.some(n=>n>=250),id+' transparency');
  if(a.category){
    const size=id.startsWith('bag-')?60:44;
    assert.deepEqual(a.cell,[size,size]);
    for(let i=0;i<size;i++)for(const j of [i,i*size,i*size+size-1,size*(size-1)+i])assert.ok(alpha[j]<90,id+' clipped');
  }
  if(a.slot)assert.deepEqual(a.cell,[116,116]);
}
assert.equal(hashes.size,31);
assert.equal(all.filter(([,a])=>a.category).length,12);
const slots=all.filter(([,a])=>a.slot);
assert.equal(slots.length,7);
assert.equal(new Set(slots.map(([,a])=>a.panelPosition.join(','))).size,7);
assert.equal(slots.some(([,a])=>a.panelPosition.join(',')==='296,200'),false);
for(const [,s] of slots) {
  const [x,y]=s.panelPosition;
  assert.ok(x+58<=106||x>=264);
  assert.ok(y>=0 && y+78<=392);
}
const hero=JSON.parse(readFileSync(root+'art/final/warrior-v8/manifest.json','utf8')).idle;
const [x,y,w,h]=m.assets.glade.heroRect;
const target=m.assets.glade.footAnchor;
for(const [i,q] of [x+w*hero.anchor[0]/hero.size[0],y+h*hero.anchor[1]/hero.size[1]].entries())assert.ok(Math.abs(q-target[i]/2)<.5);
const pics=root+'coord/screens-v97/';
const shots=readdirSync(pics).filter(f=>f.endsWith('.png'));
assert.equal(shots.length,6);
for(const f of shots){
  const pic=await loadImage(pics+f);
  assert.deepEqual([pic.width,pic.height],f.endsWith('1366.png')?[1366,768]:[1920,1080]);
}
assert.ok(GlobalFonts.registerFromPath(root+'previews/field-hud/prompt/Prompt-SemiBold.ttf','Probe'));
const ctx=createCanvas(1,1).getContext('2d');
ctx.font='22px Probe';
for(const amount of ['137','1,248','999,999','9,999,999']) {
  const width=Math.ceil(ctx.measureText(amount).width);
  for(const [key,right,limit] of [['shop',875,480],['bag',522,260]]){
    const actual=Math.max(m.assets['wallet-'+key].screenSize[0],width+58);
    assert.ok(right-actual>limit);
    console.log(amount,key,'width',actual,'left',right-actual);
  }
}
console.log('OK: 31 files @2x, SHA-256, transparent edges, slot layout, actor feet, 6 proof screens.');
