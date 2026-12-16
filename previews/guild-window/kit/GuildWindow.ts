// Presentation only. Supply trusted asset URLs and server-authorized actions.
// The server owns role ids, revisions, membership and permission decisions.
export const permissions = [
  ["invite","เชิญสมาชิก","team"], ["approve","อนุมัติคำขอเข้ากิลด์","letter"],
  ["post","เขียนประกาศ","scroll"], ["event","จัดกิจกรรม","date"],
  ["rank","เปลี่ยนตำแหน่งสมาชิก","shield"], ["remove","นำสมาชิกออก","out"],
  ["roles","จัดการตำแหน่งและสิทธิ์","cog"], ["edit","แก้ข้อมูลกิลด์","book"]
] as const
export type Permission = typeof permissions[number][0]
export type Role = {
  id: string; name: string; grants: Permission[]
  kind: "leader" | "base" | "custom"; editable: boolean; assignable: boolean
}
const commands = { profile:"ดูโปรไฟล์", whisper:"กระซิบ", party:"เชิญเข้าปาร์ตี้",
  rank:"เปลี่ยนตำแหน่ง", transfer:"โอนหัวหน้ากิลด์", remove:"นำออกจากกิลด์" } as const
type Command = keyof typeof commands
export type Member = {
  id: string; name: string; job: string; level: number; roleId: string
  avatar: string; crop?: number; actions: Command[]
  area?: string; server?: string; channel?: string; online: boolean; lastSeen?: string
}
export type GuildData = {
  id:string; revision:string; viewerId:string; name:string; level:number
  fame:number; nextFame:number; capacity:number; roles:Role[]; members:Member[]
  canInvite:boolean; canCreate:boolean; canGrant:Permission[]
  announcement:{title:string; text:string; authorId:string; time:string}
  event:{day:string; time:string; title:string; location:string}
}
export type GuildIntent =
  | {type:"saveRole"; roleId:string|null; name:string; grants:Permission[]}
  | {type:"rank"; targetId:string; roleId:string}
  | {type:"remove"|"transfer"|"profile"|"party"|"whisper"; targetId:string}
  | {type:"invite"|"chat"|"news"|"events"}
export type GuildRequest = GuildIntent & {guildId:string; revision:string}
export type Page = "overview" | "members" | "settings"
export interface GuildOptions {
  assets:string; data:GuildData; page?:Page; percent?:number; onClose:()=>void
  dispatch:(request:GuildRequest)=>Promise<GuildData|void>
}
const esc=(v:unknown)=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")
const ic=(k:string)=>'<i aria-hidden="true" class="ic '+k+'"></i>'
const btn=(act:string,label:string,c="",disabled=false)=>'<button type="button" data-do="'+esc(act)+'" class="'+c+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
const close=(act="close")=>btn(act,'<span aria-label="ปิด">×</span>',"close")
const count=(n:number)=>n.toLocaleString("en-US")
const dot='<i class="dot"></i>'
const check='<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="m4 10 4 4 8-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
const lock='<svg viewBox="0 0 20 22" width="18" height="18" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.5"/><rect x="2" y="9" width="16" height="12" rx="3" fill="currentColor"/><circle cx="10" cy="14" r="2" fill="#fff1c9"/></svg>'
const roleIcons=["trophy","shield","sword","date","team"]
const norm=(s:string)=>s.trim().normalize("NFC").toLocaleLowerCase()
const thumb=(m:Member)=>'<div class="face"><img alt="" class="u'+esc(m.crop??1)+'" src="'+esc(m.avatar)+'"></div>'
const dialog=(title:string,content:string,ok:string,kind="shield",danger=false)=>
  '<section class="window confirm"><header>'+ic(kind)+esc(title)+close("cancel")+'</header><main>'+content+'</main><footer>'+
  btn("cancel","ยกเลิก","button invite")+btn("confirm",esc(ok),"button gold"+(danger?' red':''))+'</footer></section>'

export function mountGuild(host:HTMLElement,opts:GuildOptions){
 const previous=document.activeElement
 const outer=document.createElement("div")
 outer.style.cssText="position:absolute;inset:0;z-index:30;pointer-events:auto;overflow:hidden"
 host.append(outer)
 const root=outer.attachShadow({mode:"open"})
 const base=new URL(opts.assets,document.baseURI).href.replace(/\/?$/,"/")
 const link=document.createElement("link")
 link.rel="stylesheet";link.href=base+"theme.css"
 const box=document.createElement("div")
 box.className="stage";box.lang="th";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true")
 box.setAttribute("aria-label","กิลด์");box.style.visibility="hidden"
 const fontReady=[500,600].map(weight=>{
   const style={weight:String(weight)}
   const family="GuildPrompt"
   const prior=[...document.fonts].find(f=>f.family===family&&f.weight===style.weight)
   const f=prior??new FontFace(family,'url("'+base+(weight===500?"Prompt-Medium":"Prompt-SemiBold")+'.ttf")',style)
   if(!prior)document.fonts.add(f)
   return f.load()
 })
 const cssReady=new Promise<void>((resolve,reject)=>{link.onload=()=>resolve();link.onerror=()=>reject(Error("guild CSS"))})
 root.append(link,box)
 let data=opts.data, page:Page=opts.page??"overview", percent=opts.percent??85
 let search="",filter="",onlineFirst=true,index=0,menu:Member|undefined
 let draft:Role|undefined,original:Role|undefined,modal="",pending:GuildIntent|undefined
 let busy=false, notice="", dead=false, returnTo="", discard:(()=>void)|undefined
 const find=(id:string)=>data.roles.find(r=>r.id===id)
 const leader=()=>data.members.find(m=>find(m.roleId)?.kind==="leader")
 const defaultRole=()=>data.roles.find(r=>r.kind==="custom"&&r.editable)??data.roles[0]
 function pick(r?:Role){
   original=r
   draft=r?{...r,grants:[...r.grants]}:{id:"",name:"",kind:"custom",editable:true,assignable:true,grants:[]}
 }
 pick(defaultRole())
 function dirty(){
   if(!draft||page!=="settings")return false
   return !original||draft.name.trim()!==original.name||draft.grants.length!==original.grants.length||
     draft.grants.some(p=>!original!.grants.includes(p))
 }
 function invalid(){
   if(!draft?.name.trim())return "กรุณาตั้งชื่อตำแหน่ง"
   if(data.roles.some(r=>r.id!==draft!.id&&norm(r.name)===norm(draft!.name)))return "มีชื่อตำแหน่งนี้แล้ว"
   return ""
 }
 const crest=()=>'<img alt="" class="crest" src="'+esc(base)+'guild-crest.png">'
 const rep=()=>'<div class="rep"><div>ชื่อเสียงกิลด์ <b>'+count(data.fame)+'</b></div><div class="track"><i style="width:'+Math.min(100,100*data.fame/Math.max(1,data.nextFame))+'%"></i></div><small>อีก '+count(Math.max(0,data.nextFame-data.fame))+' ถึงระดับถัดไป</small></div>'
 const nav=()=>'<nav>'+["ภาพรวม","สมาชิก","ประกาศ","กิจกรรม","ตั้งค่า"].map((t,i)=>{
   const k=["overview","members","news","events","settings"][i]!
   return btn(k,ic(["shield","team","scroll","date","cog"][i]!)+t,k===page?"current":"")
 }).join("")+'</nav>'
 const header=()=>'<header>'+ic("shield")+'กิลด์'+nav()+close()+'</header>'
 const knobs=()=>btn("invite","<b>＋</b>เชิญสมาชิก","button invite",!data.canInvite)+btn("chat","<i class=\"chat\"></i>แชตกิลด์","button gold")
 const on=()=>'<span class="on">'+dot+'ออนไลน์ '+data.members.filter(m=>m.online).length+' คน</span>'
 const identity=(m:Member)=>'<strong><span class="cut">'+esc(m.name)+'</span>'+(m.id===data.viewerId?'<small>คุณ</small>':'')+'</strong><small>'+esc(m.job)+' · Lv. '+esc(m.level)+'</small>'
 function overview(){
   const a=data.announcement, e=data.event, author=data.members.find(m=>m.id===a.authorId)
   const list=data.members.filter(m=>m.online).slice(0,4).map(m=>'<div class="ally">'+thumb(m)+'<div>'+identity(m)+'</div><div class="where">'+esc(m.area)+'<small>'+esc([m.server&&"เซิร์ฟ "+m.server,m.channel&&"CH "+m.channel].filter(Boolean).join(" · "))+'</small></div></div>').join("")
   return '<section class="window overview">'+header()+'<div class="hero"><span class="hallCrop"><img class="hall" alt="" src="'+esc(base)+'guild-hall.png"></span><div class="flag">'+crest()+'</div><div><h1>'+esc(data.name)+'</h1><div class="sub"><b>กิลด์ Lv. '+data.level+'</b> หัวหน้ากิลด์　'+esc(leader()?.name)+'</div></div>'+rep()+'</div>'+
    '<main><div class="news"><h2>'+ic("scroll")+'ประกาศกิลด์'+btn("news","ดูทั้งหมด　›","more")+'</h2><div class="paper"><h3>'+esc(a.title)+'</h3><p>'+esc(a.text)+'</p><div class="by">'+(author?thumb(author)+'<b>'+esc(author.name)+'</b> · '+esc(find(author.roleId)?.name):"")+'<time>'+esc(a.time)+'</time></div></div>'+
    btn("events",'<span class="day">'+esc(e.day)+'<b>'+esc(e.time)+'</b></span><span><strong>'+esc(e.title)+'</strong>'+esc(e.location)+'</span><b class="arrow">›</b>',"meet")+'</div>'+
    '<div class="roster"><h2>'+ic("team")+'สมาชิกออนไลน์ <b>'+data.members.filter(m=>m.online).length+'</b>'+btn("members","ดูทั้งหมด　›","more")+'</h2>'+list+'</div></main><footer>'+ic("team")+'สมาชิก '+data.members.length+' / '+data.capacity+' คน <i class="pipe"></i>'+on()+'<div class="grow"></div>'+knobs()+'</footer></section>'
 }
 function members(){
   const all=data.members.filter(m=>(!filter||m.roleId===filter)&&norm(m.name).includes(norm(search)))
   if(onlineFirst)all.sort((a,b)=>Number(b.online)-Number(a.online))
   const pages=Math.max(1,Math.ceil(all.length/6))
   index=Math.min(pages-1,Math.max(0,index))
   const first=Math.max(0,Math.min(index-2,pages-5))
   const numbers=Array.from({length:Math.min(pages,5)},(_,n)=>btn("page:"+(first+n),String(first+n+1),"pageIndex"+(index===first+n?" current":""))).join("")
   const rows=all.slice(index*6,index*6+6).map(m=>{
     const r=find(m.roleId),pos=data.roles.indexOf(r!)
     const act="member:"+m.id
     return '<div class="tr '+(menu===m?"sel":m.online?"":"off")+'"><div>'+thumb(m)+'<div>'+identity(m)+'</div></div><span class="role r'+pos+'">'+esc(r?.name)+'</span><div class="place">'+(m.online?dot+esc(m.area):esc(m.lastSeen))+'</div><span>'+esc(m.online?[m.server&&"S"+m.server,m.channel&&"CH "+m.channel].filter(Boolean).join(" · "):"ออฟไลน์")+'</span>'+btn(act,'<span aria-label="เมนูของ '+esc(m.name)+'">•••</span>',"dots",!m.actions.length)+'</div>'
   }).join("")
   const cmd=menu&&!modal?'<div class="drop">'+menu.actions.map(k=>btn("action:"+k,ic(({profile:"book",whisper:"letter",party:"team",rank:"shield",transfer:"trophy",remove:"out"})[k])+commands[k],"cmd "+k)).join("")+'</div>':""
   return '<section class="window directory"><aside><div class="seal">'+crest()+'</div><h1>'+esc(data.name)+'</h1><span>กิลด์ Lv. '+data.level+'</span>'+rep()+nav()+'</aside><main><h2>สมาชิกกิลด์ <span>'+data.members.length+' / '+data.capacity+' คน</span>'+on()+close()+'</h2>'+
    '<div class="search"><input aria-label="ค้นหาชื่อสมาชิก" placeholder="ค้นหาชื่อสมาชิก" value="'+esc(search)+'"><select aria-label="กรองตำแหน่ง"><option value="">ทุกตำแหน่ง</option>'+data.roles.map(r=>'<option value="'+esc(r.id)+'" '+(filter===r.id?"selected":"")+'>'+esc(r.name)+'</option>').join("")+'</select>'+btn("sort",onlineFirst?"ออนไลน์ก่อน　⌄":"ตามรายชื่อ　⌄")+'</div>'+
    '<div class="table"><div class="thead"><span>ตัวละคร</span><span>ตำแหน่ง</span><span>พื้นที่ / เข้าเกมล่าสุด</span><span>เซิร์ฟ / ช่อง</span><span></span></div>'+(rows||'<p>ไม่พบสมาชิก</p>')+'</div>'+
    '<div class="pages">'+btn("prev","‹","",!index)+numbers+btn("next","›","",index+1>=pages)+'</div><footer>'+knobs()+'</footer>'+cmd+'</main></section>'
 }
 function settings(){
   const r=draft!,locked=!r.editable||r.kind==="leader"
   const size=(id:string)=>data.members.filter(m=>m.roleId===id).length
   const items=data.roles.map((o,i)=>btn("pick:"+o.id,ic(roleIcons[i]??"team")+'<span class="cut">'+esc(o.name)+'</span><small>'+size(o.id)+' คน</small>'+(o.kind==="leader"?lock:""),o===original?"rankItem selected":"rankItem")).join("")
   const checks=permissions.map(([key,title,image])=>{
     const yes=r.grants.includes(key), disabled=locked||!data.canGrant.includes(key)
     return '<label class="perm '+(yes?"yes":"")+(disabled?" fixed":"")+'">'+ic(image)+'<span>'+title+'</span><input type="checkbox" data-key="'+key+'" '+(yes?"checked ":"")+(disabled?"disabled":"")+'><b>'+(disabled?lock:yes?check:"")+'</b></label>'
   }).join("")
   return '<section class="window settings">'+header()+'<main><div class="rankList"><h2>'+ic("shield")+'ตำแหน่งในกิลด์ <b>'+data.roles.length+'</b></h2><div class="ranks">'+items+'</div>'+
    btn("create","＋　เพิ่มตำแหน่ง","button invite",!data.canCreate)+'</div>'+
    '<div class="editor"><h2>'+ic("cog")+'จัดการตำแหน่งและสิทธิ์<span class="affected">'+ic("team")+'สมาชิก '+size(r.id)+' คน</span></h2>'+
    '<label class="caption" for="roleName">ชื่อตำแหน่ง</label><div class="field"><input id="roleName" value="'+esc(r.name)+'" maxlength="24" placeholder="กรอกชื่อตำแหน่ง" '+(locked?"disabled":"")+'><span>'+r.name.length+' / 24</span></div>'+
    '<h4>สิทธิ์การจัดการ <span>เปิดใช้ '+r.grants.length+' / '+permissions.length+'</span></h4><div class="checks">'+checks+'</div>'+
    '<div class="hint">'+lock+' เฉพาะหัวหน้ากิลด์เท่านั้นที่โอนตำแหน่งหัวหน้าได้</div></div></main>'+
    '<footer><span class="status" role="status"></span><div class="grow"></div>'+btn("reset","ยกเลิกการแก้ไข","button invite")+btn("save",check+" บันทึกการเปลี่ยนแปลง","button gold")+'</footer></section>'
 }
 function status(){
   if(page!=="settings")return
   const invalidName=invalid()
   q(".status").textContent=invalidName||notice||(dirty()?"มีการแก้ไขที่ยังไม่บันทึก":"เลือกตำแหน่งเพื่อดูสิทธิ์")
   q<HTMLButtonElement>('[data-do="save"]').disabled=!!invalidName||!dirty()||!draft?.editable||draft.kind==="leader"||busy
   q<HTMLButtonElement>('[data-do="reset"]').disabled=!dirty()||busy
   q(".field span").textContent=draft!.name.length+" / 24"
 }
 function memberDialog(k:Command,m:Member){
   const target='<div class="target">'+thumb(m)+'<div>'+identity(m)+'</div><span class="role r1">'+esc(find(m.roleId)?.name)+'</span></div>'
   if(k==="rank"){
     const rows=data.roles.filter(r=>r.assignable&&r.kind!=="leader"&&r.id!==m.roleId)
       .map(r=>btn("assign:"+r.id,ic("shield")+'<span>'+esc(r.name)+'</span><small>'+r.grants.length+' สิทธิ์</small>',"assignment")).join("")
     modal=dialog("เปลี่ยนตำแหน่ง",target+'<div class="options">'+(rows||"ไม่มีตำแหน่งที่เลือกได้")+'</div>',"ยืนยันตำแหน่ง")
   }else if(k==="transfer"||k==="remove"){
     pending={type:k,targetId:m.id}
     const who=(person:Member,title:string)=>'<div>'+thumb(person)+'<strong>'+esc(person.name)+'</strong><small>'+title+'</small></div>'
     modal=k==="transfer"?dialog("โอนหัวหน้ากิลด์",'<div class="swap">'+who(leader()!,"หัวหน้าปัจจุบัน")+'<b>→</b>'+who(m,"หัวหน้าคนใหม่")+'</div><h3>มอบตำแหน่งหัวหน้ากิลด์ให้ '+esc(m.name)+'?</h3><p>เมื่อโอนแล้ว คุณจะเป็นสมาชิกทั่วไป<br>และเสียสิทธิ์จัดการกิลด์ทันที</p>',"โอนให้ "+m.name,"trophy"):
       dialog("นำออกจากกิลด์",target+'<h3>นำ '+esc(m.name)+' ออกจากกิลด์'+esc(data.name)+'?</h3><p>สมาชิกจะออกจากกิลด์ทันที<br>และจะอ่านหรือส่งข้อความในแชตกิลด์ไม่ได้</p>',"นำ "+m.name+" ออก","team",true)
   }else{void send({type:k,targetId:m.id});return}
   draw()
 }
 function review(){
   const r=draft!
   if(!dirty()||!r.editable||r.kind==="leader"||invalid())return
   const deltas=permissions.filter(([k])=>r.grants.includes(k)!==!!original?.grants.includes(k))
   const details=deltas.map(([key,name])=>'<div class="delta"><span>'+name+'</span><b class="'+(r.grants.includes(key)?"plus":"minus")+'">'+(r.grants.includes(key)?"เพิ่มสิทธิ์":"ถอนสิทธิ์")+'</b></div>').join("")
   pending={type:"saveRole",roleId:original?.id??null,name:r.name.trim(),grants:[...r.grants]}
   modal=dialog("ยืนยันการเปลี่ยนแปลง",'<div class="review">'+ic("shield")+'<div><strong>'+esc(r.name.trim())+'</strong><small>มีผลกับสมาชิก '+data.members.filter(m=>m.roleId===r.id).length+' คน</small></div></div><div class="diff">'+
    (original&&original.name!==r.name.trim()?'<div class="delta">ชื่อเดิม <b>'+esc(original.name)+'</b></div>':"")+details+'</div>',"ยืนยันและบันทึก")
   draw()
 }
 function cancel(){
   pending=undefined;modal="";discard=undefined;menu=undefined;notice=""
 }
 function protect(fn:()=>void){
   if(!dirty()){fn();return}
   discard=fn
   modal=dialog("ยังไม่ได้บันทึก","<p>ทิ้งการแก้ไขตำแหน่งนี้หรือไม่?</p>","ทิ้งการแก้ไข","cog",true)
   draw()
 }
 async function send(intent:GuildIntent){
   if(busy)return
   const before=data
   const mutation=["saveRole","rank","transfer","remove"].includes(intent.type)
   busy=true;box.inert=true
   try{
     const next=await opts.dispatch({...intent,guildId:data.id,revision:data.revision})
     if(dead||before!==data)return
     if(mutation&&(!next||next.id!==before.id))throw Error("snapshot required")
     cancel()
     if(next){
       data=next
       pick(find(draft?.id??"")??data.roles.find(r=>intent.type==="saveRole"&&r.name===intent.name)??defaultRole())
     }
     if(mutation)notice="บันทึกแล้ว"
   }catch{
     if(!dead&&before===data){cancel();notice="ดำเนินการไม่สำเร็จ โปรดตรวจสอบสิทธิ์และลองใหม่"}
   }finally{
     busy=false
     if(!dead){box.inert=false;draw()}
   }
 }
 function action(a:string){
   if(busy)return
   const id=a.slice(a.indexOf(":")+1)
   if(a==="cancel"){cancel();draw();return}
   if(a==="confirm"){
     if(discard){const fn=discard;cancel();fn()}
     else if(pending)void send(pending)
     return
   }
   if(a.startsWith("assign:")&&menu){
     const role=find(id)
     if(!role?.assignable||role.kind==="leader")return
     pending={type:"rank",targetId:menu.id,roleId:id}
     root.querySelectorAll(".assignment").forEach(el=>el.classList.toggle("selected",el.getAttribute("data-do")===a))
     q<HTMLButtonElement>('[data-do="confirm"]').disabled=false
     return
   }
   if(a.startsWith("action:")&&menu){
     const cmd=id as Command
     if(menu.actions.includes(cmd))memberDialog(cmd,menu)
     return
   }
   notice=""
   if(a==="close"){protect(()=>{destroy();opts.onClose()});return}
   if(a==="overview"||a==="members"||a==="settings"){
     if(a!==page)protect(()=>{cancel();pick(defaultRole());page=a;draw()})
     return
   }
   if(a==="create"||a.startsWith("pick:")){
     if(a==="create"&&!data.canCreate||a.startsWith("pick:")&&original?.id===id)return
     protect(()=>{pick(a==="create"?undefined:find(id));draw();q<HTMLInputElement>("#roleName").focus()})
     return
   }
   if(a==="save"){review();return}
   if(a==="reset"){pick(original??defaultRole());draw();return}
   if(a==="invite"||a==="news"||a==="events"||a==="chat"){void send({type:a});return}
   if(a.startsWith("member:")){menu=menu?.id===id?undefined:data.members.find(m=>m.id===id)}
   else{menu=undefined;if(a.startsWith("page:"))index=Number(id);if(a==="prev")index--;if(a==="next")index++;if(a==="sort"){onlineFirst=!onlineFirst;index=0}}
   draw()
 }
 function q<T extends HTMLElement=HTMLElement>(s:string){return box.querySelector<T>(s)!}
 const focusable=()=>[...box.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select')].filter(el=>!el.closest("[inert]"))
 function draw(){
   if(dead)return
   const scroll=q(".ranks")?.scrollTop??0
   const last=(root.activeElement as HTMLElement|null)?.dataset.do
   if(last&&!modal&&!["confirm","cancel"].includes(last))returnTo=last
   box.innerHTML=(page==="overview"?overview():page==="members"?members():settings())+
     (modal?'<div class="veil" role="dialog" aria-modal="true">'+modal+'</div>':"")+
     (notice&&page!=="settings"?'<div class="toast" role="status">'+esc(notice)+'</div>':"")
   if(modal){q(".window").inert=true;q<HTMLButtonElement>('[data-do="confirm"]').disabled=!pending&&!discard}
   status()
   if(menu&&!modal){
     const row=q(".tr.sel"),drop=q(".drop")
     drop.style.top=Math.max(6,Math.min(row.offsetTop+row.offsetHeight+4,box.offsetHeight-drop.offsetHeight-8))+"px"
     if(drop.offsetTop<row.offsetTop+row.offsetHeight)drop.style.top=(row.offsetTop-drop.offsetHeight-4)+"px"
   }
   if(page==="settings")q(".ranks").scrollTop=scroll
   fit()
   const nodes=focusable()
   const el=modal?q(".veil footer button"):menu?q(".cmd"):nodes.find(n=>n.dataset.do===last)??nodes.find(n=>n.dataset.do===returnTo)??nodes[0]
   el?.focus({preventScroll:true})
 }
 function fit(){
   const size=outer.getBoundingClientRect()
   const scale=Math.min(Math.max(.5,Math.min(1.1,percent/100))/.85*Math.max(1,Math.min(size.width/1920,size.height/1080)),(size.width-24)/box.offsetWidth,(size.height-24)/box.offsetHeight)
   box.style.transform="translate(-50%,-50%) scale("+Math.max(.01,scale)+")"
 }
 const resize=new ResizeObserver(fit)
 resize.observe(outer)
 for(const e of ["pointerdown","mousedown","pointerup","wheel","keyup","contextmenu"])outer.addEventListener(e,event=>event.stopPropagation())
 box.addEventListener("click",e=>{
   e.stopPropagation()
   const t=e.target as HTMLElement,button=t.closest<HTMLButtonElement>("button")
   if(button&&!button.disabled)action(button.dataset.do!)
   else if(menu&&!modal&&!t.closest('.search')){menu=undefined;draw()}
 })
 box.addEventListener("input",e=>{
   const t=e.target as HTMLInputElement
   if(t.id==="roleName"){draft!.name=t.value;notice="";status()}
   else if(t.matches(".search input")){
     search=t.value;index=0;menu=undefined;const pos=t.selectionStart;draw()
     const el=q<HTMLInputElement>(".search input");el.focus();el.setSelectionRange(pos,pos)
   }
 })
 box.addEventListener("change",e=>{
   const t=e.target as HTMLInputElement
   if(t.matches("select")){filter=t.value;menu=undefined;index=0;draw();q("select").focus();return}
   const key=t.dataset.key as Permission
   if(!key||!draft?.editable||draft.kind==="leader"||!data.canGrant.includes(key))return
   draft.grants=t.checked?[...new Set([...draft.grants,key])]:draft.grants.filter(k=>k!==key)
   notice="";draw();q('[data-key="'+key+'"]').focus()
 })
 outer.addEventListener("keydown",e=>{
   e.stopPropagation()
   if(e.key==="Escape"&&!e.isComposing){e.preventDefault();action(modal||menu?"cancel":"close")}
   if(e.key==="Tab"){
     const nodes=focusable(),i=nodes.indexOf(root.activeElement as HTMLElement)
     e.preventDefault();nodes[(i+nodes.length+(e.shiftKey?-1:1))%nodes.length]?.focus()
   }
 })
 function destroy(){dead=true;resize.disconnect();outer.remove();if(previous instanceof HTMLElement)previous.focus()}
 draw()
 const ready=Promise.all([cssReady,...fontReady]).then(()=>{if(!dead){box.style.visibility="visible";draw()}})
 return {ready,destroy,setPercent(p:number){percent=p;fit()},update(next:GuildData){
   if(next.id!==data.id)throw Error("Remount when changing guild")
   const lost=dirty()||!!modal
   data=next;cancel();pick(find(draft?.id??"")??defaultRole())
   if(lost)notice="ข้อมูลกิลด์เปลี่ยนแล้ว กรุณาตรวจสอบอีกครั้ง"
   draw()
 }}
}
