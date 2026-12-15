// Local UI fixtures only. A game adapter should supply server-confirmed snapshots.
export const steps=['ตั้งชื่อ','ล่าสไลม์','เก็บของ','เข้าประตู','ขายของ','ซื้อยา','สวมอุปกรณ์','จบบทสอน']
export const guide=[
  null,
  ['กำจัดสไลม์ใบไม้','ทุ่งใบอ่อน','warrior-preview/slime.png','ช่วยกำจัดสไลม์ใบไม้ 3 ตัวนะคะ','เริ่มจากตัวที่มีวงสีทองได้เลยค่ะ'],
  ['เก็บเยลลี่สไลม์','ทุ่งใบอ่อน','items-v93/png/jelly.png','เก็บเยลลี่ที่สไลม์ทำตกไว้สิคะ','เอาไปขายที่ตลาดในหมู่บ้านได้ค่ะ'],
  ['กลับหมู่บ้าน','ประตูเมืองนักผจญภัย','quest-ui-v71/guild-crest.png','ถึงประตูเมืองแล้วค่ะ','เดินผ่านประตูนี้เพื่อไปตลาดกลางนะคะ'],
  ['คุยกับร้านรับซื้อ','ตลาดกลาง','npc-lite-v81/portraits/merchant.webp','พ่อค้าคนนี้รับซื้อเยลลี่ค่ะ','เปิดร้านแล้วเลือกของที่จะขายได้เลยค่ะ'],
  ['ซื้อยาฟื้นพลัง','ตลาดกลาง','items-v93/png/hp-s.png','ขายของได้แล้วค่ะ','ไปหาแม่ค้าน้ำยา ซื้อยาขวดเล็กติดตัวไว้นะคะ'],
  ['สวมดาบนักเดินทาง','กระเป๋า','items-v93/png/traveler-sword.png','ลองสวมดาบในกระเป๋าดูนะคะ','กด I แล้วเลือกดาบนักเดินทางค่ะ']
]
export const funds=s=>s.stage===5?s.sold*2:s.stage>5?s.sold*2-12:0
export const items=s=>[
  ['jelly',s.stage>=3?7-s.sold:0,'เยลลี่สไลม์','ของดรอป · เก็บจากสไลม์ใบไม้'],
  ['traveler-sword',Number(!s.equipped),'ดาบนักเดินทาง','อาวุธ · มือขวา · ต้องการ Lv. 1'],
  ['hp-s',Number(s.stage>=6),'ยาฟื้นพลังขวดเล็ก','ของใช้ · ซื้อจากแม่ค้าน้ำยา']
].filter(([,n])=>n)
export function initial(stage=0,name='Aster'){
  return {stage,name,kills:stage>=2?3:0,sold:stage>=5?6:0,equipped:stage===7}
}
export function next(s,event,value){
  switch(event){
    case 'name': if(!s.stage && value.trim()) return initial(1,Array.from(value.trim()).slice(0,16).join(''));break
    case 'hit': if(s.stage===1)return {...s,kills:s.kills+1,stage:s.kills===2?2:1};break
    case 'take': if(s.stage===2)return {...s,stage:3};break
    case 'enter': if(s.stage===3)return {...s,stage:4};break
    case 'sell': if(s.stage===4 && [6,7].includes(value))return {...s,sold:value,stage:5};break
    case 'buy': if(s.stage===5 && value===1 && funds(s)>=12)return {...s,stage:6};break
    case 'equip': if(s.stage===6 && !s.equipped)return {...s,equipped:true};break
    case 'close': if(s.stage===6 && s.equipped)return {...s,stage:7};break
  }
  return s
}
