import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import './book.js';
import './quality.js';
import './field-grades.js';
import './route.js';
import './pacing.js';
import './field-trial.js';

const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r','');
const base='../../Monster/loot/hollowwood-01/review-v2/';
const {items,report}=JSON.parse(read(base+'catalog.json'));
const forest=Object.values(items).filter(i=>i.slot);
const meadow=[
 ['weapon.tracker-sword','right-hand'],['weapon.acorn-bow','left-hand'],['weapon.leaf-staff','right-hand'],
 ['hat.leather-cap','head'],['top.traveler-outfit','body'],['bottom.traveler-pants','legs'],
 ['offhand.traveler-shield','left-hand'],['offhand.tracker-shield','left-hand'],['offhand.puffcap-book','left-hand']
].map(([catalogKey,slot])=>({catalogKey,slot,minLevel:slot.endsWith('hand')?10:5}));
const {rules}=globalThis.FieldTrial;
const api=globalThis.FieldGrades;
const engine=api.create(rules);
const book=globalThis.createGearQuality(rules);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-12);
for(const [map,gear] of [['meadow-01',meadow],['hollowwood-01',forest]]){
 test(map+' exact 10,000 grade ticks per item, base stats intact, unique options and caps',()=>{
  for(const [idx,i] of gear.entries()){
    const before=JSON.stringify(i),counts={common:0,uncommon:0,rare:0};
    const expected=map==='hollowwood-01'?[6000,2500,1500]:idx<3?[5500,2500,2000]:[6500,2500,1000];
    const keys=Object.keys(counts);
    for(let tick=0;tick<10000;tick++){
      let calls=0;
      const copy=engine.roll(map,i,()=>calls++===0?(tick+.5)/10000:((tick*17+calls*929)%10000)/10000);
      counts[copy.grade]++;
      assert.equal(copy.options.length,keys.indexOf(copy.grade));
      assert.equal(calls,1+2*copy.options.length);
      assert.equal(new Set(copy.options.map(o=>o.id)).size,copy.options.length);
      const slot=i.kind==='bow'||i.catalogKey==='weapon.acorn-bow'?'right-hand':i.slot;
      for(const o of copy.options){
        assert.ok(o.id in rules.slots[slot]);
        assert.ok(o.value>0&&o.value<=rules.caps[o.id]);
      }
    }
    assert.equal(JSON.stringify(i),before);
    assert.deepEqual(Object.values(counts),expected);
    if(i.grades){
      assert.deepEqual(book.table(i,{mapId:map,kind:'normal'}),[...expected,0,0]);
      assert.deepEqual(i.grades,api.probabilities(map,i));
      for(const s of i.sources)near(Object.values(i.grades).reduce((p,v)=>p+v*s.winnerChance,0),s.winnerChance);
    }
  }
 });
}
test('rare equipment gets all grades while retaining each map-wide drop rate',()=>{
 for(const [key,p] of [['hw-moss-crown',.0005],['hw-gate-lantern',.0001]]){
  assert.equal(items[key].sources.length,6);
  for(const s of items[key].sources){
    near(s.winnerChance,p);
    near(items[key].grades.common*s.winnerChance,.6*p);
  }
 }
 assert.deepEqual(api.weights('meadow-01','ring.amber'),[6500,2500,1000,0,0]);
 assert.throws(()=>engine.roll('meadow-01',{catalogKey:'ring.amber',slot:'head'},Math.random),/G7.14/);
 near(report.after.roles.mage.primary,report.after.roles.archer.primary);
});
test('preview and award reject invalid inputs and unrelated items',()=>{
 const a=items['hw-moss-crown'];
 for(const v of [-1,1,NaN])assert.throws(()=>engine.roll('hollowwood-01',a,()=>v));
 assert.throws(()=>engine.preview('hollowwood-01',a,3,Math.random));
 assert.throws(()=>engine.roll('hollowwood-01',items['hw-starbloom'],Math.random));
 assert.throws(()=>engine.roll('meadow-01',a,Math.random));
 assert.throws(()=>engine.roll('hollowwood-01',meadow[0],Math.random));
});
test('all 16 items including both relics are in the offline comparison',()=>{
 const page=read(base+'grades.html');
 const embedded=JSON.parse(page.match(/<script id="data" type="application\/json">(.+?)<\/script>/)[1]);
 assert.deepEqual(Object.values(embedded.items),forest);
 assert.equal(forest.length,16);
 assert.equal(read(base+'index.html').split('เทียบออปชัน 3 สี').length-1,16);
});
