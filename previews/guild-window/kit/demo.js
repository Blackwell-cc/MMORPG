// Offline fixture, intentionally separate from the portable component.
const allKeys=exports.permissions.map(p=>p[0])
const roles=[
 ["owner","หัวหน้ากิลด์",allKeys,"leader"],
 ["vice","รองหัวหน้า",allKeys.slice(0,5),"custom"],
 ["guide","หัวหน้าหน่วย",["invite","event"],"custom"],
 ["host","ผู้จัดกิจกรรม",["post","event"],"custom"],
 ["normal","สมาชิก",[],"base"]
].map(([id,name,grants,kind])=>({id,name,grants,kind,assignable:kind!=="leader",editable:kind!=="leader"}))
const names=["Aster","Rin","Mali","Luna","Theo","Ivy","Finn","Mira","Nori","Bran","Mei","Sol","Yuri","Yuna","Pim","Leo","Fern","Sky"]
const members=names.map((name,i)=>({
 name,id:"m"+i,job:["นักรบ","นักธนู","นักเวท","ผู้รักษา","นักรบ","นักปรุงยา"][i%6],level:[12,13,14,12,15,11][i%6],
 avatar:"sample/"+["idle","hunter","A","healer","gate-guard","potion-seller"][i%6]+".png",crop:i%6,
 online:i<4,area:i===2?"หมู่บ้านนักผจญภัย":"ทุ่งใบอ่อน",server:i===3?"2":"1",channel:i===2?"3":"1",
 lastSeen:i===4?"2 ชม. ที่แล้ว":"เมื่อวาน",roleId:i===0?"owner":i===1?"vice":i===2||i===6?"guide":i===3?"host":"normal",
 actions:i===0?[]:i<4?["profile","whisper","party","rank","transfer","remove"]:["profile","rank","remove"]
}))
const data={id:"leaf",revision:"1",viewerId:"m0",name:"ใบไม้พเนจร",level:5,fame:12840,nextFame:15000,capacity:30,
 roles,members,canInvite:true,canCreate:true,canGrant:allKeys,
 announcement:{title:"คืนนี้เจอกันที่สะพานตะวันออก",text:"ใครยังเก็บเควสสไลม์ไม่ครบ มารวมทีมกันได้เลย\nมือใหม่มาด้วยกันได้ เดี๋ยวพาเดินจากหมู่บ้าน",authorId:"m0",time:"วันนี้ 16:30"},
 event:{day:"วันนี้",time:"19:30",title:"ออกล่าที่ทุ่งใบอ่อน",location:"เซิร์ฟ 1　·　CH 1"}}
const historyLog=[]
let snapshot=data
function dispatch(req){
 historyLog.push(req)
 const next=structuredClone(snapshot)
 const target=next.members.find(m=>m.id===req.targetId)
 if(req.type==="saveRole"){
  const r=next.roles.find(r=>r.id===req.roleId)
  if(r)Object.assign(r,{name:req.name,grants:req.grants})
  else next.roles.push({id:"new"+next.revision,name:req.name,grants:req.grants,editable:true,kind:"custom",assignable:true})
 }else if(req.type==="rank")target.roleId=req.roleId
 else if(req.type==="remove")next.members=next.members.filter(m=>m.id!==target.id)
 else if(req.type==="transfer"){
   next.members.find(m=>m.roleId==="owner").roleId="normal"
   target.roleId="owner"
   next.canCreate=false;next.canGrant=[];next.canInvite=false
   next.roles.forEach(r=>{r.editable=false;r.assignable=false})
   next.members.forEach(m=>m.actions=m.actions.filter(a=>["profile","party","whisper"].includes(a)))
 }else{
   window.alert("ตัวอย่างออฟไลน์ · ส่งต่อคำสั่ง "+req.type+" ให้เกม")
   return
 }
 next.revision=String(Number(next.revision)+1)
 snapshot=next
 return next
}
const openDemo=()=>{
 const host=document.querySelector("#host")
 host.innerHTML=""
 window.panel=exports.mountGuild(host,{data:snapshot,assets:"public/art/guild/",page:location.hash==="#overview"?"overview":"settings",
   onClose:()=>{const b=document.createElement("button");b.textContent="เปิดกิลด์";b.onclick=openDemo;host.append(b)},
   dispatch:async req=>dispatch(req)})
}
openDemo()
