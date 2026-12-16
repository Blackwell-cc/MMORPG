// Run against an exported folder only. No live game or writes to the repository.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const {pathToFileURL}=require("node:url")
const {chromium}=require("playwright")
async function test(){
 const dir=path.resolve(process.argv[2])
 const js=require("node:module").stripTypeScriptTypes(fs.readFileSync(path.join(dir,"src/ui/GuildBulletin.ts"),"utf8")).replace(/^export /gm,"")
 const browser=await chromium.launch({channel:"chrome"})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  page.on("pageerror",e=>errors.push(e.message))
  page.on("requestfailed",r=>errors.push(r.url()))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(path.join(dir,"reference/bulletin/notices.html")).href)
  await page.addScriptTag({content:js+"\nwindow.mountBulletin=mountBulletin"})
  const calls=await page.evaluate(async()=>{
    const host=document.createElement("div")
    document.body.replaceChildren(host)
    const src="../../sample/",user={src:src+"idle.png",crop:0},rin={src:src+"hunter.png",crop:1}
    const shared={guild:"ใบไม้พเนจร",level:5,selected:"n",alternate:false,body:"นัดเจอกันที่สะพาน\n<em>ทุ่งใบอ่อน</em>"}
    const news={...shared,page:"news",rows:[{id:"n",title:"ข่าวใหม่",meta:"วันนี้",avatar:user,pinned:true},{id:"a",title:"ข่าวเก่า",meta:"เมื่อวาน",avatar:rin,unread:true}],unread:1,author:user,name:"Aster",role:"หัวหน้า",time:"16:30",reads:"อ่านแล้ว 12 คน",pinned:true,canEdit:false,canPost:true,linked:{id:"e",title:"ล่า",day:"วันนี้",time:"19:30",location:"สะพาน"}}
    const log=[]
    const mount=window.mountBulletin(host,{assets:"../../public/art/guild/",data:news,dispatch:(key,id)=>log.push([key,id??""])})
    await mount.ready
    await document.fonts.ready
    const root=host.firstChild.shadowRoot,q=s=>root.querySelector(s)
    if(!q(".edit").hidden||q("p em")||!q("p").textContent.includes("<em>"))throw Error("permissions/text")
    q("footer .gold").click();q(".outing").click();q(".entry:last-child").click()
    const activity={...shared,page:"events",selected:"e",rows:[{id:"e",title:"ออกล่าที่ทุ่งใบอ่อน",day:"16",month:"ธ.ค.",capacity:"8 / 12",meta:"19:30 น."}],total:1,openLabel:"เปิดรับสมาชิก",when:"คืนนี้",spot:"สะพาน",location:"ทุ่งใบอ่อน",art:[user,rin],attendees:[rin],totalJoined:1,seats:"1 / 12 คน",organizer:"Rin",canCreate:false,canRespond:true,joinLabel:"เข้าร่วม"}
    mount.update(activity)
    if(!q("footer .invite").hidden||q(".attendees>b")||q(".attendees").children.length!==2)throw Error("attendees")
    q(".destination .button").click();q("footer .gold").click()
    mount.update({...activity,canRespond:false})
    q("footer .gold").click()
    mount.update({...news,rows:[],canPost:false})
    if(!q("footer .gold").hidden||q("article").textContent!=="ยังไม่มีรายการ")throw Error("empty")
    mount.destroy()
    if(host.childElementCount)throw Error("destroy")
    return log
  })
  assert.deepEqual(calls,[["compose",""],["events","e"],["select","a"],["map","e"],["respond","e"]])
  assert.deepEqual(errors,[])
  console.log("G11.27 offline component checks passed")
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
