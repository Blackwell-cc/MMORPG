// Node 24, offline. Run at repository root with node coord/thunder-plateau-48/balance.mjs
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {PLUM_TYPES} from '../../packages/shared/src/data/plum-ridge-monsters.ts';
import {SHIELD_FLOW} from '../../packages/shared/src/data/group-combat.ts';
import {expAfterLevelGap} from '../../packages/shared/src/data/progression.ts';
import {monsterArmorFactor} from '../../packages/shared/src/rules/novice.ts';
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts';
import {applyShieldHit} from '../../packages/shared/src/rules/monster-shield.ts';

const file=n=>new URL(n,import.meta.url);
const read=n=>readFileSync(file(n),'utf8'), write=(n,s)=>writeFileSync(file(n),s);
const thunder=JSON.parse(read('profiles.json'));
const trials=[[100,500],[160,550],[245,700]];
const types={fire:'ไฟ',plant:'พืช',water:'น้ำ',normal:'ปกติ',wind:'ลม',earth:'ดิน'};
const definition=m=>({max:m.shield,stunMs:m.stun,bonusPct:m.bonus});
function duel(m,power,interval) {
  const def=definition(m);
  const log=[];
  let target={hp:m.hp,shield:m.shield,stunUntil:0},refill=Infinity,breaks=[],bonusHits=0;
  for(let n=1;n<=500;n++){
    const now=(n-1)*interval;
    const filled=now>=refill;
    if(filled){target.shield=def.max;refill=Infinity}
    const result=applyShieldHit(target,def,power,now);
    if(result.bonusPct)bonusHits++;
    if(result.broke&&!result.killed){
      breaks.push(n);
      refill=result.stunUntil+SHIELD_FLOW.refillAfterStunMs;
    }
    log.push({hp:result.hpAfter,shield:result.shieldAfter,bonus:result.bonusPct,broken:result.broke&&!result.killed,filled});
    if(result.killed)return {log,hits:n,breaks,bonusHits,seconds:now/1000,rate:m.base*1000/(n*interval)};
    target={hp:result.hpAfter,shield:result.shieldAfter,stunUntil:result.stunUntil};
  }
  throw Error(m.key);
}
function flatten(list){
  return list.flatMap(({profiles,key,name,element,ratio,skill,period,stun,bonus,details})=>
    profiles.filter(p=>p.level>=38).map(p=>{
      const job=jobExpFromBaseExp(p.exp),net=x=>expAfterLevelGap(x,p.level,p.level);
      const row={key,name,element:types[element],ratio,skill,period,stun,bonus,details,...p,
        job,base:net(p.exp),netJob:net(job),armor:p.level,total:p.hit+(p.echo||0)};
      row.dps=row.total*1000/period;
      row.samples=trials.map(t=>duel(row,...t));
      return row;
    }));
}

const rows=flatten(thunder)
assert.equal(rows.length,17)
assert.deepEqual([...new Set(rows.map(v=>v.level))],Array.from({length:10},(_,i)=>i+39))
assert.deepEqual([SHIELD_FLOW.splitPct,SHIELD_FLOW.refillAfterStunMs],[65,5000])
const fields=['มอนสเตอร์','Lv.','HP','เกราะ','Shield','ดาเมจก่อน DEF','Base EXP','Job EXP','Base สุทธิ','Job สุทธิ','ฮิตแรกที่ BREAK','ฮิตจนล้ม','เวลาสตัน (วิ)','โบนัส %','รอบพิเศษ (วิ)']
const matrix=rows.map(v=>{
 assert.equal(monsterArmorFactor(v.level,0,v.armor),1)
 const {breaks,hits}=v.samples[1]
 assert.ok(breaks.length>0 && v.period>thunder.find(t=>t.key===v.key).beats.at(-1))
 return [v.name,v.level,v.hp,v.armor,v.shield,v.hit+(v.echo?' + '+v.echo:''),v.exp,v.job,v.base,v.netJob,breaks[0],hits,v.stun/1000,v.bonus,v.period/1000]
})
write('balance.csv','\ufeff'+[fields,...matrix].map(row=>row.join(',')).join('\r\n')+'\r\n')
const ref=PLUM_TYPES.filter(t=>t.level>=40&&t.level<=48)
const check=Array.from({length:9},(_,i)=>i+40).map(l=>{
 const set=rows.filter(v=>v.level===l), peers=ref.filter(t=>t.level===l);
 const avg=(a,f)=>a.reduce((sum,j)=>sum+f(j),0)/a.length
 const pct=(a,b)=>Math.round(100*(a/b-1))
 return [l,pct(avg(set,v=>v.hp),avg(peers,v=>v.maxHp)),pct(avg(set,v=>v.exp),avg(peers,v=>v.exp))]
})
console.table(check)
write('balance.md','# ที่ราบอัสนีบาต · ข้อเสนอ G6.104\n\n'+[fields,fields.map(()=> '---'),...matrix].map(row=>'| '+row.join(' | ')+' |').join('\n')+'\n\nดาเมจรวมของท่าพิเศษแยกฮิตก่อน DEF คอลัมน์สุทธิใช้สูตร EXP ของเกมที่เลเวลเท่ากัน ไม่มีโบนัสปาร์ตี้ จำลองตีมอนทีละ 160 หลังเกราะ ทุก 550 มิลลิวินาทีต่อเนื่องด้วย applyShieldHit ของเกม ไม่รวมเวลาหลบ สกิล หรือยา ทดสอบซ้ำจากรากโปรเจกต์ด้วย node --experimental-transform-types coord/thunder-plateau-48/balance.mjs\n\n## ค่าต่างจากเนินเหมยชายสน ณ เลเวลเดียวกัน (เฉลี่ยรายโปรไฟล์)\n\n|Lv.| HP ต่าง (%) | Base EXP ต่าง (%) |\n|---|---|---|\n'+check.map(a=>'| '+a.join(' | ')+' |').join('\n')+'\n')
