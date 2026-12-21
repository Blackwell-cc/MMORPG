
import fs from "node:fs";import{render,url}from "../six-fields/common.mjs";
const items=[
["แอ่งจันทร์สะท้อน","moon-mirror-01",[228,506,310,170]],
["ที่ราบอัสนีบาต","thunder-plateau-01",[397,590,335,200]],
["เหมืองเกลียวเหล็ก","ironwhorl-quarry-01",[578,630,420,185]],
["สุสานเรือวิญญาณ","spirit-wreck-01",[925,590,340,200]]];
const src=url("art/final/world-atlas-match/world-v2.webp");
const html='<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#0d2224;color:#ffebc6;font-family:Tahoma,sans-serif}h1{margin:0;padding:30px;font-size:27px}main{padding:0 25px 25px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px}article{border:1px solid #54716e;background:#173537;border-radius:12px;overflow:hidden}b{display:block;padding:18px 14px;font-size:20px}p{margin:0;padding:11px 14px;color:#c7dad3}svg,img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}footer{padding:14px 28px 26px;color:#c7dad3}</style><h1>ภาพโลกและฉากภายใน · ใช้ธีมและแลนด์มาร์คชุดเดียวกัน</h1><main>'+items.map(([name,id,box])=>'<article><b>'+name+'</b><p>ภาพย่อบน World Map</p><svg viewBox="'+box.join(" ")+'"><image width="1672" height="941" href="'+src+'"/></svg><p>ฉากภายในที่เลือกแล้ว</p><img src="'+url("packages/client/public/art/v71/map/"+id+".webp")+'"></article>').join('')+'</main><footer>ภาพ World Map ฉบับปรับแก้รอตรวจรับ · คงขอบเขตและเส้นทางเดิม</footer>';
fs.writeFileSync("previews/world-atlas-match/compare.html",html);
await render(async p=>{await p.setViewportSize({width:1800,height:800});await p.setContent(html);await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await p.screenshot({path:"previews/world-atlas-match/compare.jpg",fullPage:true,quality:95});});
