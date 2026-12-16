// Offline design checks. Run with Node 24 from the repo root.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const P=require('./model.cjs');
const W=require('../../packages/shared/src/data/warrior.ts');
const B=require('../../packages/shared/src/data/warrior-bonuses.ts');
const G=require('../../packages/shared/src/data/growth.ts');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r\n/g,'\n');
assert.ok(read('index.html').includes(read('model.cjs')));
assert.deepEqual(W.WARRIOR_BASIC_COMBO.map(m=>[m.durationMs,m.beats[0].atMs,m.beats[0].damage]),[[225,105,18],[295,105,24],[410,105,36]]);
assert.equal(G.GROWTH.mp.max,120);
assert.equal(G.GROWTH.mp.regenPerSecond,2);
assert.deepEqual([G.GROWTH.skillPoints.start,G.GROWTH.skillPoints.perJobLevel],[0,1]);
assert.equal(G.SKILLS.filter(s=>s.id.startsWith('warrior.')).reduce((a,s)=>a+s.startRank,0),5);
assert.deepEqual(B.WARRIOR_BONUS_RULES.edge,{extra:1,interval:2});
assert.equal(B.WARRIOR_BONUS_RULES.thrust.mp,4);
assert.equal(B.WARRIOR_BONUS_RULES.thrust.contacts,3);
for(let spent=0;spent<=49;spent++){
  const w=P.warrior(spent,1);
  assert.equal(Object.values(w.ranks).reduce((a,b)=>a+b)-5,spent);
  for(const [name,k] of Object.entries(w.ranks)){
    const id='warrior.'+(name==='sweep'?'skill1':name);
    const row=G.SKILLS.find(s=>s.id===id);
    assert.ok(row && k>=row.startRank && k<=row.maxRank);
    if(k&&row.needs)assert.ok(w.ranks[row.needs.skillId.split('.')[1].replace('skill1','sweep')]>=row.needs.rank);
    const s=w.skills.find(x=>x.name===name);
    if(!k||!s)continue;
    const m=B.bonusMove(W.WARRIOR_SKILLS[id],k);
    assert.deepEqual([s.mp,s.cd,s.len],[row.mpCost,m.cooldownMs,m.durationMs]);
    assert.deepEqual(s.events,m.beats.map(b=>[b.atMs,W.warriorSkillDamage(id,k,b.damage)]));
    if(name==='cleave')assert.equal(P.warrior(spent,3).skills.find(x=>x.name===name).events[0][1],
       s.events[0][1]+2*Math.round(s.events[0][1]*m.beats[0].sideFactor));
  }
}
const full=[10,10,10,10,5,5,5,5,5,5,5];
assert.equal(P.cost(full),70);
assert.ok(!P.valid(full,50));
assert.ok(P.valid(P.start(),1));
assert.deepEqual(P.mage(full,1).map(s=>s.hit),[156,143,143,170]);
assert.deepEqual(P.mage(full,4).map(s=>s.events.reduce((a,b)=>a+b[1],0)),[375,1028,515,170]);
assert.deepEqual(P.mage(full,1).map(s=>s.mp),[7,8,7,9]);
for(let i=0;i<4;i++) for(let k=1;k<=10;k++)for(let p=0;p<=5;p++){
  const r=P.start(); r[i]=k;r[i+4]=p;
  assert.equal(P.valid(r,50),2*p<=k);
  if(!P.valid(r,50))continue;
  assert.equal(P.mage(r,1)[i].mp,P.spells[i].mp+Math.floor((k-1)/3));
  for(let j=0;j<4;j++)if(i!==j)assert.deepEqual(P.mage(r,3)[j],P.mage(P.start(),3)[j]);
}
const samples=[['เริ่มคลาส',P.start()],...P.builds,['เน้นไฟช่วงต้น',[8,1,1,1,2,0,0,0,0,1,0]]];
const rows=['แผน,Job,แต้มที่ลง,เป้า,วินาที,Mage DPS,Warrior DPS,ส่วนต่าง %,Mage MP เหลือ,Warrior MP เหลือ,Mage DPS ครึ่งหลัง,Warrior DPS ครึ่งหลัง'];
const f=x=>x.toFixed(1);
for(const [title,r] of samples){
  assert.ok(P.valid(r,P.cost(r)+1));
  assert.ok(!P.valid(r,P.cost(r)));
  for(const n of [1,3,4])for(const t of [10,30,90]){
    const [m,w]=[false,true].map(isWarrior=>{
      const a=P.run(r,n,t,isWarrior);
      assert.ok(a.mp>=-1e-6 && a.mp<=120 && a.log.every(e=>e.mp>=-1e-6));
      assert.ok(Math.abs(a.damage-(a.early+a.late)*t/2)<1e-6);
      const next={};
      for(const e of a.log) if(e.move!=='ปกติ'){
        const skill=(isWarrior?P.warrior(P.cost(r),n).skills:P.mage(r,n)).find(s=>s.name===e.move);
        assert.ok(e.time*1000+.001>=(next[e.move]||0));next[e.move]=e.time*1000+skill.cd;
      }
      return a;
    });
    rows.push([title,P.cost(r)+1,P.cost(r),n,t,f(m.dps),f(w.dps),f(100*(m.dps/w.dps-1)),f(m.mp),f(w.mp),f(m.late),f(w.late)].join(','));
  }
}
const csv='\ufeff'+rows.join('\n')+'\n';
if(process.argv.includes('--write'))fs.writeFileSync(path.join(__dirname,'comparison.csv'),csv);
assert.equal(csv,read('comparison.csv'));
console.log('Verified Warrior levels, mana, cooldowns, 240 rank pairs and '+(rows.length-1)+' comparisons.');
console.log(rows.filter(x=>/^(ล่าตัวเดียว,50,49,1|ฟาร์มกลุ่ม,50,49,3|เริ่มคลาส,1,0,1|เริ่มล่า,10,9,1),(30|90),/.test(x)).join('\n'));
