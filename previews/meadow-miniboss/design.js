// G6.163 — local design data. No server state or player inventory.
globalThis.meadowMini = {
  id:'meadow-dewdrop', map:'meadow-01', name:'เจ้าชายสไลม์หยดน้ำค้าง', level:10, element:'water',
  home:{x:4010,y:2680}, scale:2, scaleBase:'slime.leaf', respawnAfterDefeatSec:3600,
  hp:12500, defense:14, shield:1500, refillAt:0.5, breakSec:3, breakBonus:0.30,
  baseExp:420, jobExp:210, attack:16, period:2, moveSpeed:86,
  skills:[
    {name:'บ่อวุ้นกระเพื่อม', shape:'circle', radius:155, windup:1.35, damage:67, hint:'ถอยออกนอกวง'},
    {name:'พุ่งหยดน้ำ', shape:'capsule', length:320, radius:44, windup:1.15, duration:0.48, damage:88, hint:'หลบออกด้านข้าง'}
  ],
  // Percent per personal reward. One exclusive hand pool and five independent rows.
  hands:[
    ['weapon.tracker-sword','ดาบยาวพรานป่า','Warrior',4],
    ['weapon.leaf-staff','คทาหยดใบอ่อน','Mage · Cleric',4],
    ['weapon.acorn-bow','ธนูปีกด้วงลูกโอ๊ก','Archer',4],
    ['yl-oak-dagger','มีดหน่อโอ๊ก','Assassin',4],
    ['offhand.tracker-shield','โล่พรานป่า','Warrior',2],
    ['offhand.puffcap-book','ตำราสปอร์ปุ๊กปิ๊ก','Mage · Cleric',2],
    ['offhand.oakwing-quiver','ซองลูกธนูปีกโอ๊ก','Archer',2],
    ['yl-oak-dagger-off','มีดหน่อโอ๊ก (รอง)','Assassin',2]
  ],
  extras:[
    ['ring.amber','แหวนอำพัน',0.5,1,1],
    ['meadow.jelly-pearl','ไข่มุกวุ้น',12,1,1],
    ['meadow.dew','หยดน้ำค้าง',30,1,1],
    ['herb.hibiscus','กลีบชบาแดง',65,1,2],
    ['mat.slime-jelly','เยลลี่สไลม์',100,3,5]
  ]
};
globalThis.rollMini = function(rng=Math.random){
  const {hands,extras}=meadowMini;
  const won=[];
  let draw=rng()*100;
  for(const [id,name,role,pct] of hands){
    if(draw<pct){
      const g=rng()*100;
      const [base,rare]=id.startsWith('yl-')?[60,85]:id.startsWith('weapon.')?[55,80]:[65,90];
      won.push({id,name,qty:1,role,grade:g<base?1:g<rare?2:3});
      break;
    }
    draw-=pct;
  }
  for(const [id,name,pct,lo,hi] of extras){
    if(pct===100 || rng()*100<pct)won.push({id,name,qty:lo+Math.floor(rng()*(1+hi-lo))});
  }
  return won;
};
