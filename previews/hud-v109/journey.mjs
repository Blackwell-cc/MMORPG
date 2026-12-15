// Quest goals and town purchases are local examples. Only FieldRoom awards count outside town.
export const huntGoal=9
export const jellyId='mat.slime-jelly'
export const jellyCount=s=>s.loot[jellyId]?.qty||0
export function objective(s){
  if(s.stage===5)return [s.kills,huntGoal]
  if(s.stage===6)return [Math.min(1,jellyCount(s)),1]
  return [Number(s.stage===2&&s.equipped),1]
}
export const steps=['สร้างตัวละคร','สมัครที่กิลด์','สวมดาบ','ซื้อยา','ออกจากเมือง','ล่าสไลม์','เก็บของดรอป','กลับหมู่บ้าน','ขายของ','ส่งเควส','จบบทสอน']
const clerk='npc-lite-v81/portraits/guild-clerk.webp',crest='quest-ui-v71/guild-crest.png'
export const guide=[
  null,
  ['สมัครสมาชิกกิลด์','หน้ากิลด์นักผจญภัย',clerk,'ยินดีต้อนรับสู่หมู่บ้านค่ะ','กดนำทางแล้วมาคุยกับฉันที่หน้ากิลด์นะคะ'],
  ['สวมดาบนักเดินทาง','กระเป๋า','items-v93/png/traveler-sword.png','ได้รับดาบและเงิน 12 เหรียญแล้วค่ะ','เปิดกระเป๋าด้วยปุ่ม I เลือกดาบแล้วกดสวมใส่'],
  ['ซื้อยาฟื้นพลัง','ขวดเล็ก 1 ขวด','items-v93/png/hp-s.png','เตรียมยาไว้ก่อนออกล่านะคะ','พาไปหาแม่ค้าน้ำยา แล้วซื้อยาขวดเล็ก 1 ขวดค่ะ'],
  ['ไปทุ่งใบอ่อน','ประตูทิศเหนือ',crest,'พร้อมออกล่าแล้วค่ะ','เดินเข้าวงแสงที่ประตู เพื่อออกไปทุ่งใบอ่อน'],
  ['กำจัดสไลม์ใบไม้','ทุ่งใบอ่อน · 9 ตัว','warrior-preview/slime.png','คลิกซ้ายค้างที่สไลม์เพื่อโจมตี','หลบด้วย Shift · กด F เก็บของที่ตก'],
  ['เก็บเยลลี่สไลม์','ทุ่งใบอ่อน','items-v93/png/jelly.png','อย่าลืมเก็บของที่ดรอปนะคะ','กด F เก็บเยลลี่อย่างน้อย 1 ชิ้นไปขายค่ะ'],
  ['กลับหมู่บ้าน','ประตูเมืองนักผจญภัย',crest,'ได้ของครบแล้ว กลับเมืองกันค่ะ','เดินผ่านประตูเดิมเพื่อกลับไปที่ตลาดกลาง'],
  ['ขายเยลลี่สไลม์','อย่างน้อย 1 ชิ้น','npc-lite-v81/portraits/merchant.webp','พ่อค้าคนนี้รับซื้อเยลลี่ค่ะ','เลือกจำนวนที่ต้องการขาย แล้วตรวจยอดเงินก่อนยืนยัน'],
  ['ส่งเควสที่กิลด์','หน้ากิลด์นักผจญภัย',clerk,'ขายของสำเร็จแล้วค่ะ','กลับมารายงานผลการล่ากับฉันที่กิลด์นะคะ']
]
export const inTown=stage=>stage<5||stage>7
export const funds=s=>s.stage<2?0:s.stage<4?12:s.sold*2
export const items=s=>[
  ['traveler-sword',Number(s.stage>=2&&!s.equipped),'ดาบนักเดินทาง','อาวุธ · มือขวา · ได้รับจากกิลด์'],
  ['hp-s',Number(s.stage>=4),'ยาฟื้นพลังขวดเล็ก','ของใช้ · ซื้อจากแม่ค้าน้ำยา'],
  ...Object.entries(s.loot).map(([id,item])=>[item.icon,item.qty-(id===jellyId?s.sold:0),item.name,'ของดรอป · เก็บจากสไลม์ใบไม้'])
].filter(([,n])=>n)
export function initial(stage=0,name='Aster'){
  const loot=stage>=7?{[jellyId]:{name:'เยลลี่สไลม์',qty:3,icon:'jelly'}}:{}
  return {stage,name,kills:stage>=6?huntGoal:0,loot,sold:stage>=9?3:0,equipped:stage>=3}
}
export function next(s,event,value){
  const advance=()=>({...s,stage:s.stage+1})
  switch(event){
    case 'name': if(!s.stage&&value.trim())return initial(1,Array.from(value.trim()).slice(0,16).join(''));break
    case 'join': if(s.stage===1)return advance();break
    case 'equip': if(s.stage===2&&!s.equipped)return {...s,equipped:true};break
    case 'close': if(s.stage===2&&s.equipped)return advance();break
    case 'buy': if(s.stage===3&&value===1&&funds(s)>=12)return advance();break
    case 'depart': if(s.stage===4)return advance();break
    case 'reward': {
      if(s.stage!==5||!value?.monsterId?.startsWith('slime-'))break
      const kills=Math.min(huntGoal,s.kills+1)
      return {...s,kills,stage:kills<huntGoal?5:jellyCount(s)?7:6}
    }
    case 'pickup': {
      if(inTown(s.stage)||!value?.id||!Number.isInteger(value.qty)||value.qty<1)break
      const item={...value,qty:value.qty+(s.loot[value.id]?.qty||0)}
      return {...s,loot:{...s.loot,[value.id]:item},stage:s.stage===6&&value.id===jellyId?7:s.stage}
    }
    case 'return': if(s.stage===7)return advance();break
    case 'sell': if(s.stage===8&&Number.isInteger(value)&&value>=1&&value<=jellyCount(s))return {...advance(),sold:value};break
    case 'report': if(s.stage===9)return advance();break
  }
  return s
}
