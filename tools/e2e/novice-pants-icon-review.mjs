// Compose the approved separate pants layers; no boot art is drawn.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT || "playwright");
const folder="packages/client/public/art/novice-b-items";
const destination=resolve(process.argv[2]);
if(!existsSync(resolve(destination,"icon-before.png"))){
  copyFileSync(folder+"/novice-b-pants.png",resolve(destination,"icon-before.png"));
}
const browser=await chromium.launch({channel:"msedge",headless:true});
try {
  const page=await browser.newPage();
  await page.route("**/fit-review", route=>route.fulfill({contentType:"text/html",body:"<body></body>"}));
  await page.goto("http://127.0.0.1:18217/fit-review");
  const encoded=await page.evaluate(async()=>{
    const cvs=document.createElement("canvas");cvs.width=cvs.height=256;
    const c=cvs.getContext("2d");c.imageSmoothingQuality="high";
    const get=async n=>{const img=new Image();img.src="/art/novice-b-items/"+n+".png";await img.decode();return img};
    const [pelvis,near,far]=await Promise.all([get("pelvis"),get("thighNear"),get("thighFar")]);
    c.drawImage(far,124,62,103,168);
    c.drawImage(near,29,62,103,168);
    const upper=document.createElement("canvas");upper.width=upper.height=256;
    const u=upper.getContext("2d");u.imageSmoothingQuality="high";
    u.drawImage(pelvis,26,19,204,138);
    // Fade the hidden overlap of the separate hip layer into the thighs.
    // The source outline remains visible at the waist and lateral edges.
    u.globalCompositeOperation="destination-in";
    const blend=u.createLinearGradient(0,79,0,133);
    blend.addColorStop(0,"#fff");blend.addColorStop(1,"#fff0");
    u.fillStyle=blend;u.fillRect(0,0,256,256);
    c.drawImage(upper,0,0);
    return cvs.toDataURL("image/png").split(",")[1];
  });
  const png=Buffer.from(encoded,"base64");
  writeFileSync(resolve(destination,"icon-after.png"),png);
  if(process.argv.includes("--apply")){
    writeFileSync(folder+"/novice-b-pants.png",png);
    const source=JSON.parse(readFileSync(folder+"/SOURCE.json","utf8"));
    const hash=createHash("sha256").update(png).digest("hex");
    const record=Object.values(source).filter(Array.isArray).flat().find(r=>r.file==="novice-b-pants.png");
    if(!record)throw Error("Missing icon provenance");
    record.sha256=hash;record.method="G7.97 composite of approved pelvis and thighs; no boots";
    writeFileSync(folder+"/SOURCE.json",JSON.stringify(source,null,2)+"\n");
  }
} finally{await browser.close()}
