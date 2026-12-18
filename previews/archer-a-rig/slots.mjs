export const ids=['warrior','archer','mage']
export const names={warrior:'Warrior',archer:'Archer',mage:'Mage'}
export const defaults={
 archer:{head:'none',body:'forest',legs:'grove',feet:'trail',wrists:'bark','right-hand':'none','left-hand':'bow',shoulders:'moss',back:'arrows',fashion:'none'},
 warrior:{head:'none',body:'armor',legs:'linen',feet:'leather',wrists:'steel','right-hand':'blade','left-hand':'shield',shoulders:'none',back:'none',fashion:'none'},
 mage:{head:'atlas',body:'robe',legs:'dusk',feet:'inkboot',wrists:'ink','right-hand':'staff','left-hand':'book',shoulders:'indigo',back:'none',fashion:'none'}
}
export const sets=()=>Object.fromEntries(ids.map(id=>[id,{...defaults[id]}]))
export const slots={
 head:['หมวก',{atlas:'หมวกดาวเหนือ',none:'ถอด'}],
 body:['เสื้อ',{forest:'เสื้อนักล่า',armor:'เกราะนักรบ',robe:'เสื้อนักปราชญ์',none:'เสื้อพื้นฐาน'}],
 shoulders:['ผ้าคลุม',{moss:'เขียวมอส',indigo:'คราม',none:'ถอด'}],
 legs:['กางเกง',{grove:'เขียวมะกอก',linen:'ผ้าลินิน',dusk:'ผ้าสีคราม',none:'พื้นฐาน'}],
 feet:['รองเท้า',{trail:'บูตเดินป่า',leather:'บูตนักรบ',inkboot:'บูตหนังเกาลัด',none:'พื้นฐาน'}],
 wrists:['ถุงมือ',{bark:'หนังน้ำตาล',steel:'เกราะเหล็ก',ink:'ครามขลิบงาช้าง',none:'ถอด'}],
 'right-hand':['มือขวา',{staff:'คทาดาวเหนือ',blade:'ดาบ',none:'มือเปล่า'}],
 'left-hand':['มือซ้าย',{bow:'ธนูไม้ลายใบ',book:'ตำราดวงดาว',shield:'โล่',none:'มือเปล่า'}],
 back:['หลัง',{arrows:'กระบอกลูกธนู',none:'ถอด'}],
 fashion:['แฟชั่น',{glass:'แว่นกลม',none:'ถอด'}]
}
export const swap=(kits,x,y,key='all')=>{
 for(const k of key==='all'?Object.keys(slots):[key])[kits[x][k],kits[y][k]]=[kits[y][k],kits[x][k]]
}
