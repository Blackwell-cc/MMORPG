import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const file = name => new URL(name, import.meta.url);
const require = createRequire(file('../npc-motion-v71/package.json'));
const {chromium} = require(process.env.UPCLASS_PLAYWRIGHT || 'playwright');
const read = async name => JSON.parse(await readFile(file('../../data/Monster/'+name+'.json'),'utf8'));
const keys = ['leaf-slime','puffcap','sprout-bun','pebble-crab','acorn-beetle','rookie-goblin'];
const records = await Promise.all(keys.map(read));
const v2 = process.argv.includes('--v2');
const output = name => file(v2 ? '../monster-scale-v2/'+name : name);
// The catalog now stores V2 directly. Only reconstruct the old sizes for V1.
const legacy = {'sprout-bun':0.5, 'pebble-crab':0.4};
if (!v2) for (const record of records) {
  if (record.key in legacy) record.design.visual.heightVsWarrior = legacy[record.key];
}
const sheet = 'data:image/png;base64,' + (await readFile(file('concepts.png'))).toString('base64');
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  const page = await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1});
  const errors = [];
  page.on('console', msg=>{if(msg.text().startsWith('canvas scale'))console.log(msg.text())});
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message) });
  await page.goto('http://127.0.0.1:'+(process.env.V99G_PORT||5202)+'/?solo=1&mute=1');
  await page.waitForFunction(() => {
    if(!window.__walkReview?.ready) return false;
    const stats=window.__upclassGame.scene.scenes[0].world.mapArtStats();
    return stats.ready && stats.tilesShown>0 && stats.tilesPending===0 && stats.tilesFallback===0;
  },null,{timeout:45000});
  assert((await page.title()).endsWith('V99g'));
  await page.addStyleTag({content:'#gait-review{display:none!important}'});
  await page.mouse.move(1040,512);
  const report = await page.evaluate(async ({sheet,records,v2}) => {
    const scene = window.__upclassGame.scene.scenes[0], world=scene.world;
    const hero=[...world.players.values()].find(p=>p.isSelf);
    const unit=hero.wx/hero.x, cam=scene.cameras.main;
    if(world.monsters.size || !hero || !Number.isFinite(unit)) throw Error('Expected the empty V99g solo scene');
    const atlas=new Image(); atlas.src=sheet; await atlas.decode();
    function bounds(ctx) {
      const {width:w,height:h}=ctx.canvas;
      const pixels=ctx.getImageData(0,0,w,h).data;
      let a=w,b=h,c=0,d=0;
      for(let i=3;i<pixels.length;i+=4){
        if(pixels[i]<128)continue;
        const x=(i>>2)%w,y=Math.floor((i>>2)/w);
        a=Math.min(a,x); b=Math.min(b,y); c=Math.max(c,x); d=Math.max(d,y);
      }
      return [a,b,c-a+1,d-b+1];
    }
    function context(size) {
      const cv=document.createElement('canvas'); cv.width=cv.height=size;
      return cv.getContext('2d',{willReadFrequently:true});
    }
    const heroCtx=context(320);
    heroCtx.translate(160-hero.x*unit,250-hero.y*unit); heroCtx.scale(unit,unit);
    world.drawWarrior(heroCtx,world.ensureArt(),hero,window.__walkReview.now);
    const heroBox=bounds(heroCtx);
    // The saved V1 frame measured 125 world pixels. Avoid idle breathing changing the comparison.
    const base=(v2 ? 125 : heroBox[3])/unit;
    if(!(base>65&&base<150))throw Error('Check Warrior '+heroBox);
    const measured=[];
    const locations=[[-174,-36],[-296,114],[166,-74],[297,-18],[-76,142],[122,136]];
    const line=[-321,-216,-114,110,217,330];
    // Use the monster layer for real depth sorting, rings and shadows.
    const views=records.map((record,i)=>{
      const id='review-'+record.key;
      const sprite=world.createMonster({id,typeId:record.runtimeSnapshot?.monster.typeId??id});
      const m=world.monsters.get(id);
      sprite.setHp(record.design.combat.maxHp,record.design.combat.maxHp);
      const x=(record.concept.column-1)*512,y=(record.concept.row-1)*512;
      const cell=context(512);
      cell.drawImage(atlas,x,y,512,512,0,0,512,512);
      const box=bounds(cell);
      const [sx,sy,w,h]=box;
      // Ears reach above the crown at cell y=211. Keep their full height.
      const bodyH=record.design.visual.excludeEars ? sy+h-211 : h;
      const k=base*record.design.visual.heightVsWarrior/bodyH;
      let top=k*h;
      if(i){
        if(sx<=0||sy<=0||w>=510||h>=510)throw Error(record.key+' bounds '+box);
        m.draw=ctx=>{
          ctx.save();ctx.translate(m.x,m.y);
          if(m.x<hero.x && i!==4)ctx.scale(-1,1);
          ctx.imageSmoothingQuality='high';
          ctx.drawImage(cell.canvas,sx-2,sy-2,w+4,h+4,-(w+4)*k/2,-top-2*k,(w+4)*k,(h+4)*k);
          ctx.restore();
        };
      }else{
        sprite.setPosition(hero.wx,hero.wy);sprite.setFacing(0);
        const test=context(320);test.translate(160-m.x*unit,250-m.y*unit);test.scale(unit,unit);
        m.draw(test,world.ensureArt(),window.__walkReview.now);
        top=bounds(test)[3]/unit;
      }
      measured.push([record.key,box,Math.round(top*unit*cam.zoom)]);
      const bar=m.drawBar.bind(m);
      m.drawBar=(ctx,now)=>{
        if(window.inLine)return;
        ctx.save();ctx.translate(0,Math.min(0,59-top));bar(ctx,now);ctx.restore();
      };
      return sprite;
    });
    window.layoutReview=row=>{
      window.inLine=row;
      views.forEach((v,i)=>{
        const [dx,dy]=row?[line[i],0]:locations[i];
        v.setPosition(hero.wx+dx*unit,hero.wy+dy*unit);
      });
    };
    window.layoutReview(false);
    return {heroBox,unit,zoom:cam.zoom,measured};
  },{sheet,records,v2});
  console.log(JSON.stringify(report));
  // A position change marks a slime as moving for 150 ms. Capture the resting silhouette.
  const settle=()=>page.waitForFunction(()=> {
    const world=window.__upclassGame.scene.scenes[0].world;
    return world.monsters.size===6 && !world.monsters.get('review-leaf-slime').moving;
  });
  await settle();
  await page.screenshot({path:fileURLToPath(output('field.png'))});
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:2,mobile:false});
  await page.evaluate(()=>window.layoutReview(true));
  await settle();
  const png=await page.evaluate(()=>{
    const world=window.__upclassGame.scene.scenes[0].world;
    const canvas=document.createElement('canvas');
    canvas.width=1980;canvas.height=530;
    const ctx=canvas.getContext('2d');
    const dpr=world.canvas.width/1366;
    console.log('canvas scale',dpr);
    ctx.drawImage(world.canvas,188*dpr,179*dpr,990*dpr,265*dpr,0,0,1980,530);
    return canvas.toDataURL();
  });
  await writeFile(output('line.png'),Buffer.from(png.split(',')[1],'base64'));
  assert.deepEqual(errors,[]);
} finally { await browser.close() }
