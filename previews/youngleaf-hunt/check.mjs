import {mkdirSync} from 'node:fs';
mkdirSync(new URL('dist/',import.meta.url),{recursive:true});
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const art=JSON.parse(readFileSync(new URL('../../art/final/youngleaf-icons-v1/manifest.json',import.meta.url)));
const expected=new Map(art.items.map(row=>[row.label,row.sha256])),seen=new Set();
import {fileURLToPath} from 'node:url';
import {strict as assert} from 'node:assert';
const require=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[],events=[];let frame;
  p.on('pageerror',e=>{console.log(e.message.slice(0,200));errors.push(e.message)});
  p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,160))});
  p.on('websocket',ws=>{
    ws.on('framereceived',({payload})=>{frame=JSON.parse(payload);events.push(...frame.events)});
    ws.on('close',()=>console.log('WS closed'));
  });
  const snap=async name=>p.screenshot({path:fileURLToPath(new URL('dist/'+name+'.jpg',import.meta.url)),quality:92});
  await p.goto('http://127.0.0.1:'+(process.env.HUNT_PORT||5246)+'/');
  await p.waitForFunction(()=>window.__walkReview?.ready,null,{timeout:10000}).catch(()=>{});
  await p.waitForTimeout(850);
  await snap('field');
  console.log('Room population',frame?.monsters.length);
  assert.equal(frame?.monsters.length,32);
  assert.equal(new Set(frame.monsters.map(([,m])=>m.typeId)).size,6);
  const me=()=>frame.players[0][1],slime=()=>new Map(frame.monsters).get('m1');
  const until=async (fn,ms=2500)=>{
    const start=Date.now();
    while(!fn()&&Date.now()-start<ms)await p.waitForTimeout(18);
    if(!fn())throw Error('Timeout '+fn+' '+JSON.stringify([me(),slime(),events.map(([k])=>k)]));
  };
  await p.keyboard.down('a');await p.keyboard.down('w');
  await until(()=>me().x<5420);
  await p.keyboard.up('w');await p.keyboard.up('a');
  await p.mouse.move(602,325);await p.mouse.down();
  await until(()=>slime()?.until>frame.at);
  await p.mouse.up();await p.waitForTimeout(85);
  await snap('break');
  await until(()=>frame.at-slime().breakAt>=650);
  await p.keyboard.down('q');await p.waitForTimeout(100);await p.keyboard.up('q');
  await p.waitForTimeout(300);await p.mouse.down();
  await until(()=>!slime()?.hp);await p.mouse.up();
  await snap('win');
  assert(events.some(([k,e])=>k==='hit'&&e.broke));
  assert(events.some(([k,e])=>k==='hit'&&e.bonus));
  assert.equal(me().exp,12);
  await p.keyboard.press('l');
  const ledger=p.locator('#meadow-ledger');
  await ledger.waitFor({state:'visible'});
  assert.match(await ledger.innerText(),/0.05%/);
  await snap('rates');
  for(let n=0;n<6;n++){
    await ledger.locator('nav button').nth(n).click();
    assert.equal(await ledger.locator('tbody tr').count(),7);
    assert.equal(await ledger.locator('tbody img').evaluateAll(async list=>{
      await Promise.all(list.map(img=>img.decode()));return list.every(img=>img.naturalWidth>0);
    }),true);
    assert.doesNotMatch(await ledger.locator('tbody').innerText(),/ยาฟื้น/);
    const icons=await ledger.locator('tbody tr').evaluateAll(rows=>rows.map(r=>[r.cells[0].innerText.trim(),r.querySelector('img').src]));
    for(const [label,src] of icons){
      if(!expected.has(label))continue;
      const bytes=await (await p.request.get(src)).body();
      assert.equal(createHash('sha256').update(bytes).digest('hex'),expected.get(label),label);
      seen.add(label);
    }
  }
  assert.equal(seen.size,20);
  console.log('20 icons matched approved PNGs by label and SHA-256');
  await ledger.getByRole('button',{name:'ปรุงยา',exact:true}).click();
  assert.equal(await ledger.locator('.mix tbody tr').count(),3);
  await snap('recipes');
  await p.keyboard.press('l');
  if(frame.drops.length){
    const drop=frame.drops[0][1];
    const key=drop.x>=me().x?'d':'a';
    if(Math.abs(drop.x-me().x)>50){
      await p.keyboard.down(key);await until(()=>Math.abs(drop.x-me().x)<46);await p.keyboard.up(key);
    }
    await p.keyboard.down('f');await p.waitForTimeout(90);await p.keyboard.up('f');
    await until(()=>events.some(([k,e])=>k==='pickupResult'&&e.ok));
    await p.keyboard.press('l');
    await ledger.getByText('ขายของ',{exact:true}).click();
    const sale=ledger.locator('section button').first();
    await sale.waitFor({state:'visible',timeout:2000});
    await snap('sale');
    p.once('dialog',d=>d.accept());
    await sale.click();
    await until(()=>events.some(([k,e])=>k==='ledger'&&e.coins>0));
    console.log('F pickup and server-priced sale passed');
    await p.keyboard.press('l');
  }else console.log('No loot on this roll');

  await p.keyboard.down('a');
  await p.keyboard.down('Shift');await p.waitForTimeout(75);await p.keyboard.up('Shift');
  await p.waitForTimeout(430);await p.keyboard.up('a');
  assert(me().dashReadyAt>frame.at);
  assert(events.some(([k])=>k==='sweep'));
  const before=me().y;
  await p.mouse.click(685,510,{button:'right'});
  await until(()=>me().y>before+25);
  await until(()=>slime()?.hp===120&&slime().shield===42,10000);
  console.log('Right click and full respawn passed');
  console.log('Walk, attacks, break, bonus, kill, EXP and dash passed');
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
