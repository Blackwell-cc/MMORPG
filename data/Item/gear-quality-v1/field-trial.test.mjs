import test from 'node:test';
import assert from 'node:assert/strict';
import './book.js';
import './route.js';
import './quality.js';
import './pacing.js';
import './field-grades.js';
import './field-trial.js';
import '../../Monster/loot/hollowwood-01/loot.js';
import '../../Monster/loot/hollowwood-01/data.js';
const {FieldTrial, GearBook,createGearQuality}=globalThis;
const quality=createGearQuality(FieldTrial.rules);
test('G7.24 trial applies to 14 normal items and keeps both relics',()=>{
  assert.equal(Object.keys(FieldTrial.rules.field).length,14);
  for(const item of FieldTrial.items){
    const grade=quality.table(item,{mapId:item.mapId,kind:'normal'});
    const relic=FieldTrial.rules.relics.includes(item.catalogKey);
    const sword=item.catalogKey==='weapon.tracker-sword';
    assert.equal(grade[2],relic?1500:sword?2000:item.mapId==='meadow-01'?1000:1500);
    assert.equal(grade[3]+grade[4],0);
    if(sword)assert.equal(item.chance*grade[2]/10000,.01);
  }
  assert.equal(GearBook.items.find(i=>i.catalogKey==='weapon.tracker-sword').chance,.005);
});
test('Hollowwood sources and adjusted economy reflect selected equipment odds only',()=>{
  const original=globalThis.book,copy=structuredClone(original);
  FieldTrial.forest(copy);
  assert.equal(copy.baseline,1068);
  for(const [i,m] of copy.monsters.entries()){
    const before=original.monsters[i];
    assert.ok(m.empty<before.empty);
    for(const [j,r] of m.drops.entries()){
      if(r.pool!=='equipment')assert.deepEqual(r,before.drops[j]);
      else{
        assert.equal(r.chance,FieldTrial.rules.field[r.catalogKey].chance);
        assert.equal(r.chance,copy.catalog[r.catalogKey].sources[0].chance);
      }
    }
  }
});
