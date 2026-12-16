// G11.27 · Presentation only. The caller supplies authorized records, trusted art URLs and actions.
type Portrait = {src:string; crop?:number}
type Row = {id:string; title:string; meta:string; avatar?:Portrait; pinned?:boolean; unread?:boolean; day?:string; month?:string; capacity?:string}
type Notice = {
 page:"news"; unread:number; author:Portrait; name:string; role:string; time:string; reads:string
 pinned:boolean; canEdit:boolean; canPost:boolean
 linked?:{id:string; title:string; day:string; time:string; location:string}
}
type Activity = {
 page:"events"; total:number; openLabel:string; when:string; spot:string; location:string
 art:[Portrait,Portrait]; attendees:Portrait[]; totalJoined:number; seats:string; organizer:string
 canCreate:boolean; joinLabel:string; canRespond:boolean
}
export type Bulletin = (Notice|Activity) & {
 guild:string; level:number; rows:Row[]; selected:string; body:string; alternate:boolean
}
export type BulletinAction = "overview"|"members"|"news"|"events"|"settings"|"close"|"primary"|"alternate"|
 "select"|"edit"|"options"|"chat"|"compose"|"map"|"attendees"|"create"|"respond"
export type BulletinOptions = {
 assets:string; percent?:number; data:Bulletin
 dispatch:(action:BulletinAction,id?:string)=>void
}
// pack.cjs injects the two approved templates. Player strings are assigned as text only.
const templates = {news:"",events:""}
export function mountBulletin(host:HTMLElement,opts:BulletinOptions){
 const base=new URL(opts.assets,document.baseURI).href.replace(/\/?$/,"/")
 const node=document.createElement("div")
 node.style.cssText="position:absolute;inset:0;display:grid;place-items:center;overflow:hidden"
 host.append(node)
 const shadow=node.attachShadow({mode:"open"})
 const style=document.createElement("link")
 style.rel="stylesheet";style.href=base+"bulletin.css"
 const ready=new Promise<void>((resolve,reject)=>{style.onload=()=>resolve();style.onerror=()=>reject(Error("bulletin.css"))})
 const box=document.createElement("div")
 box.lang="th";box.className="panel"
 shadow.append(style,box)
 const fit=()=>{box.style.transform="scale("+Math.min((opts.percent??85)/85,node.clientWidth/1020,node.clientHeight/680)+")"}
 const resize=new ResizeObserver(fit)
 resize.observe(node)
 function draw(d:Bulletin){
   const q=(sel:string,parent:ParentNode=box)=>parent.querySelector<HTMLElement>(sel)!
   const set=(sel:string,value:string,parent:ParentNode=box)=>{q(sel,parent).textContent=value}
   function bind(el:HTMLElement,key:BulletinAction,id?:string){
     el.setAttribute("role","button");el.tabIndex=0
     el.onclick=()=>opts.dispatch(key,id)
     el.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();el.click()}}
   }
   function portrait(el:HTMLElement,p:Portrait){
     const img=el.querySelector("img")!
     img.src=p.src;img.className="u"+(p.crop??1)
   }
   box.innerHTML=templates[d.page]
   q(".crest").setAttribute("src",base+"guild-crest.png")
   q(".crest").nextSibling!.textContent=d.guild
   q(".pipe").nextSibling!.textContent="กิลด์ Lv. "+d.level
   ;(["overview","members","news","events","settings"] as const).forEach((key,i)=>bind(q("nav div:nth-child("+(i+1)+")"),key))
   bind(q(".close"),"close")
   const primary=q(".segment>b"),alternate=q(".segment>span")
   bind(primary,"primary");bind(alternate,"alternate")
   q(".segment").classList.toggle("alternate",d.alternate)
   set(".segment em",String(d.page==="news"?d.unread:d.total))
   const list=q("aside"), rows=Array.from(list.querySelectorAll<HTMLElement>(".entry"))
   const selected=d.rows.find(r=>r.id===d.selected)
   rows.forEach(e=>e.remove())
   for(const row of d.rows){
     const item=rows[0].cloneNode(true) as HTMLElement
     item.classList.toggle("selected",row===selected)
     set("strong",row.title,item);set("small",row.meta,item)
     if(d.page==="news"){
       if(row.avatar)portrait(q(".face",item),row.avatar)
       else q(".face",item).remove()
       if(!row.pinned)q("svg",item).replaceWith(...(row.unread?[q(".unread",rows[1]).cloneNode(true)]:[]))
     }else{
       set(".sheet b",row.day??"",item)
       q(".sheet b",item).nextSibling!.textContent=row.month??""
       set(".count",row.capacity??"",item)
     }
     bind(item,"select",row.id);list.append(item)
   }
   const left=q("footer .invite"),right=q("footer .gold")
   if(d.page==="news"){
     bind(left,"chat");bind(right,"compose");right.hidden=!d.canPost
   }else{
     bind(left,"create");left.hidden=!d.canCreate
     right.hidden=!selected;right.lastChild!.textContent=d.joinLabel
     if(d.canRespond)bind(right,"respond",d.selected)
     else right.setAttribute("aria-disabled","true")
   }
   if(!selected){set("article",d.rows.length?"เลือกรายการ":"ยังไม่มีรายการ");return}
   set("article h3",selected.title);set("article p",d.body)
   if(d.page==="news"){
     portrait(q(".writer .face"),d.author)
     set(".writer b",d.name);q(".writer b").nextSibling!.textContent=" · "+d.role
     set(".writer time",d.time);q(".read").lastChild!.textContent=d.reads
     q(".tag").hidden=!d.pinned
     for(const key of ["edit","options"] as const){q("."+key).hidden=!d.canEdit;bind(q("."+key),key,d.selected)}
     if(d.linked){
       const ev=d.linked
       q(".day").firstChild!.textContent=ev.day;set(".day b",ev.time)
       set(".outing strong",ev.title);set(".outing small",ev.location);bind(q(".outing"),"events",ev.id)
     }else{q(".outing").remove();q("h4").remove()}
   }else{
     set(".tag",d.openLabel);q(".landscape .line").lastChild!.textContent=d.when
     q(".party").querySelectorAll("img").forEach((img,i)=>{img.src=d.art[i].src})
     set(".destination strong",d.spot);set(".destination small",d.location)
     bind(q(".destination .button"),"map",d.selected);bind(q(".more"),"attendees",d.selected)
     set("h2 b",d.seats);set(".attendees span b",d.organizer)
     const faces=q(".attendees").querySelectorAll<HTMLElement>(".face")
     faces.forEach((el,i)=>d.attendees[i]?portrait(el,d.attendees[i]):el.remove())
     const rest=d.totalJoined-Math.min(d.attendees.length,faces.length)
     if(rest>0)set(".attendees>b","+"+rest)
     else q(".attendees>b").remove()
   }
 }
 draw(opts.data);fit()
 return {ready,update:draw,destroy(){resize.disconnect();node.remove()}}
}
