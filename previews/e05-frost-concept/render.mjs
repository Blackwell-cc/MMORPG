
import fs from"node:fs";import assert from"node:assert/strict";import{render,url}from"../six-fields/common.mjs";import{geometry as g}from"../../packages/client/src/ui/atlas-geometry.ts";
const root="art/final/e05-frost-concept/",out="previews/e05-frost-concept/";
await render(async page=>{
const result=await page.evaluate(async({base,raw,d})=>{
const load=async src=>{const i=new Image();i.src=src;await i.decode();return i};
const [b,n]=await Promise.all([load(base),load(raw)]),make=()=>{const c=document.createElement("canvas");c.width=1672;c.height=941;return c};
const world=make(),mask=make(),soft=make(),layer=make(),path=new Path2D(d),m=mask.getContext("2d");
m.fillStyle="white";m.fill(path);
const s=soft.getContext("2d");s.filter="blur(9px)";s.drawImage(mask,0,0);s.filter="none";s.globalCompositeOperation="destination-in";s.drawImage(mask,0,0);
const l=layer.getContext("2d");l.drawImage(n,0,0,1672,941);l.globalCompositeOperation="destination-in";l.drawImage(soft,0,0);
const c=world.getContext("2d");c.drawImage(b,0,0,1672,941);const before=c.getImageData(0,0,1672,941).data;c.drawImage(layer,0,0);const after=c.getImageData(0,0,1672,941).data,check=mask.getContext("2d").getImageData(0,0,1672,941).data;let outside=0;
for(let i=0;i<check.length;i+=4)if(check[i+3]===0)for(let j=0;j<4;j++)if(before[i+j]!==after[i+j])outside++;
return {outside,data:world.toDataURL("image/png").split(",")[1]};
},{base:url("art/final/world-atlas-match/world-v2.webp"),raw:url(root+"world-proposal-raw.png"),d:g.outer.find(z=>z.id==="e-05").d});
assert.equal(result.outside,0);fs.writeFileSync(root+"world-proposal.png",Buffer.from(result.data,"base64"));
const base=url(root+"world-proposal.png"),field=url(root+"field-concept.png"),d=g.outer.find(o=>o.id==="e-05").d;
const html='<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:25px;background:#10282d;color:#f7eccc;font-family:Tahoma,sans-serif}h1{font-size:27px;margin:0 0 10px}p{font-size:17px;color:#c7dcdc;line-height:1.5;margin:6px 0 20px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:20px}article{background:#193c42;border-radius:12px;overflow:hidden;border:1px solid #5d8b91}b{display:block;font-size:19px;padding:14px 17px}img,svg{display:block;width:100%;aspect-ratio:16/9}footer{padding-top:18px;color:#b6d4d5;font-size:16px}</style><h1>ข้อเสนอ E-05 · แอ่งเกลือเหมันต์ · ธาตุน้ำแข็ง</h1><p>ทางตะวันออกเฉียงเหนือของสุสานเรือวิญญาณ · พื้นที่เสนอ 7,840 × 4,410 หน่วย · ยังรอเลือกแบบ</p><div class="grid"><article><b>ภาพบน World Map · แนวสีฟ้าคือ E-05</b><svg viewBox="850 450 680 350"><image href="'+base+'" width="1672" height="941"/><path d="'+d+'" fill="none" stroke="#8cf0ff" stroke-width="2" stroke-dasharray="6 5"/><text x="975" y="765" fill="#f4e3bb" font-size="12">สุสานเรือวิญญาณเดิม</text><text x="1188" y="540" fill="#e5fbff" font-size="15">E-05 แอ่งเกลือเหมันต์</text></svg></article><article><b>ภาพภายใน · ระฆังผลึก ลานเกลือและถังพักน้ำ</b><img src="'+field+'"></article></div><footer>ทรายทะเลแห้ง → แอ่งเกลือ → พื้นเย็นจับน้ำค้างแข็ง · ข้อเสนอเชื่อมสุสานเรือทางตะวันตก · ยังไม่เปลี่ยนแมปในเกม</footer>';
fs.writeFileSync(out+"proposal.html",html);await page.setViewportSize({width:1800,height:760});await page.setContent(html);await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.screenshot({path:out+"proposal.jpg",fullPage:true,quality:96});
console.log("Proposal rendered; zero altered pixels outside E-05");
});
