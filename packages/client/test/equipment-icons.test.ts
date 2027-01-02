// ภาพเดิมใช้ manifest V93 ยกเว้น 3 ชิ้นชุด 03 ที่ตรวจจากต้นฉบับที่เจ้าของเลือก
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { isPairedBlade } from "@upclass/shared/data/assassin-pairs.ts";
import { knifeIcons } from "../src/art/ui/knife-icons.ts";
import { soulGearIcons } from "../../../tools/soul-gear-icons.mjs";
import { EXTRA_ITEM_ICONS, ICONS_PENDING, equipmentIconFile, itemWorldArt, pickItemIcon } from "../src/art/ui/item-art.ts";

const approved: Record<string, [string, string]> = {
  "hat.leather-cap": ["ผ้าคาดหัวใบโอ๊ก", "oak-drop-icon/oak-headband"],
  "top.traveler-outfit": ["เสื้อนักเดินทาง", "trainee-drop-icons/traveler-outfit"],
  "bottom.traveler-pants": ["กางเกงนักเดินทาง", "trainee-drop-icons/traveler-pants"],
};
/** (G7.59) ไฟล์ชุด 03 ในเกมย่อจากต้นฉบับที่รับแล้ว: บันทึก sha256 ต้นฉบับ → ไฟล์ย่อ และขนาด */
type Shrunk = { file: string; source: string; sourceSha256: string; sourceSize: number[]; size: number[]; sha256: string };
const shrunk = (JSON.parse(readFileSync(new URL("../public/art/outfit03/SOURCE.json", import.meta.url), "utf8")) as { files: Shrunk[] }).files;
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const approved03 = JSON.parse(readFileSync(new URL("../../../art/final/outfit03/manifest.json", import.meta.url), "utf8")) as {
  status: string;
  files: { file: string; source: string; sha256: string; dimensions: number[] }[];
};
function checkShrunk(file: string, source: string, size?: number[]) {
  const row = shrunk.find((r) => r.file === file);
  assert.ok(row, file + " ไม่มีใน SOURCE.json");
  const original = approved03.files.find((item) => item.file === file);
  assert.ok(original, file);
  assert.equal(original.source, source, file);
  assert.equal(row.source, "art/final/outfit03/" + file);
  assert.equal(row.sourceSha256, original.sha256, file);
  assert.deepEqual(row.sourceSize, original.dimensions, file);
  const master = readFileSync(new URL("../../../" + row.source, import.meta.url));
  assert.deepEqual([master.readUInt32BE(16), master.readUInt32BE(20)], row.sourceSize, file);
  assert.equal(sha(master), original.sha256, file);
  assert.equal(sha(readFileSync(new URL("../../../" + source, import.meta.url))), row.sourceSha256, file + " ต้นฉบับเปลี่ยน");
  const png = readFileSync(new URL("../public/art/outfit03/" + file, import.meta.url));
  assert.equal(sha(png), row.sha256, file);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], row.size, file);
  if (size) assert.deepEqual(row.size, size, file);
  // ย่อ ไม่ขยาย และคงสัดส่วน (ต่างกันไม่เกิน 1 พิกเซลจากการปัดขึ้น)
  assert.ok(row.size[0]! <= row.sourceSize[0]! && row.size[1]! <= row.sourceSize[1]!, file);
  assert.ok(Math.abs(row.size[1]! - (row.size[0]! * row.sourceSize[1]!) / row.sourceSize[0]!) <= 1, file);
}
/** (G7.81) ขนาดใหญ่สุดที่ meadow-hands.mjs วาด (รูปมุมจอ 1 px ต่อหน่วย · ธนูคงแผ่นงอ 3 px ต่อหน่วย) */
const heldSize: Record<string, number[]> = { "acorn-bow": [328, 984], "leaf-staff": [134, 402], "puffcap-book": [104, 104] };
const held = (JSON.parse(readFileSync(new URL("../public/art/meadow-hands/held/SOURCE.json", import.meta.url), "utf8")) as { files: Shrunk[] }).files;
const manifestPath = fileURLToPath(new URL("../../../art/final/items-v93/manifest.json", import.meta.url));
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { items: { id: string; label: string; status: string; sha256: string; cell: number[] }[] };

const soulGear = soulGearIcons();
test("(อุปกรณ์ ขั้น B) ไอคอน 515 ชิ้น: ไบต์ตรง manifest (sha256) ขนาดตาม manifest ชื่อไทยตรง label · เลือกด้วยรหัสไอเทมจริง", () => {
  assert.equal(EQUIPMENT_ITEM_IDS.length, 515); // G5.243 +65 Soul Binder (ชุดเริ่มต้น 5) · G6.104 +10 ซากนครสุริยศิลา

  for (const type of EQUIPMENT_ITEM_IDS) {
    if(type.startsWith("sb-gear-")){
      const item=SOUL_GEAR.find(g=>g.id===type);
      const url="/art/soul-gear/"+type+".png";
      for(const size of [34,48,64,96]) assert.deepEqual(pickItemIcon(type,size),{kind:"art",url});
      assert.equal(itemWorldArt(type)?.url,url);
      const png=readFileSync(new URL("../public"+url,import.meta.url));
      assert.equal(png.toString("ascii",1,4),"PNG",type);
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[128,128],type);
      assert.ok(png.length<60_000,type);
      assert.equal(item?.name,ITEM_TYPES[type]?.name,type);
      const fromArt=(file:string)=>readFileSync(new URL("../src/art/soul/"+file,import.meta.url));
      const rig="rig/soul-binder-field/";
      if(type.startsWith("sb-gear-requiem-")){
        assert.ok(fromArt(rig+"wear.mjs").toString().includes("paint('"+type.slice(16)+"',"),type);
        for(const image of ["gear","souls"]) assert.equal(fromArt("images/"+image+".png").toString("ascii",1,4),"PNG");
      } else {
        assert.ok(fromArt(rig+"design.mjs").toString().includes('"id":"'+type+'"'),type);
      }
      continue;
    }
    if(type.startsWith("sr-")){
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/moon-storm/"+type+".png"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      assert.equal(readFileSync(new URL("../public"+icon.url,import.meta.url)).toString("ascii",1,4),"PNG");
      continue;
    }
    if(type==="ring.amber"){ // G7.14 ใช้ภาพเดิมของทุ่งใบอ่อน
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/youngleaf/icons/amber.png"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      assert.equal(readFileSync(new URL("../public"+icon.url,import.meta.url)).toString("ascii",1,4),"PNG");
      continue;
    }
    if(type.startsWith("sb-gear-")){ // G7.214 ตัดจากแผ่นภาพเดียวกับในกระเป๋า (tools/soul-gear-icons.mjs)
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/soul-gear/"+type+".png"});
      assert.deepEqual(itemWorldArt(type)?.url,icon.url);
      assert.ok(readFileSync(new URL("../public"+icon.url,import.meta.url)).equals(soulGear.get(type)!),type+": run node tools/soul-gear-icons.mjs");
      continue;
    }
    if(type.startsWith("sr-")){ // G6.104 ภาพของ Codex
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/moon-storm/"+type+".png"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      assert.equal(readFileSync(new URL("../public"+icon.url,import.meta.url)).toString("latin1",1,4),"PNG");
      continue;
    }
    if(type.startsWith("acc-")){ // G7.193 ภาพของ Codex G7.194
      const icon=pickItemIcon(type,48);
      assert.ok(icon.kind==="art",type);
      assert.equal(itemWorldArt(type)?.url,icon.url);
      const bytes=readFileSync(new URL(icon.url));
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[256,256],type);
      continue;
    }
    if(type.startsWith("bp-")){
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/pine-watch/items/"+type+".webp"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      const bytes=readFileSync(new URL("../public"+icon.url,import.meta.url));
      assert.equal(bytes.toString("ascii",8,12),"WEBP");
      continue;
    }
    if(type.startsWith("wc-")||type.startsWith("ec-")||type.startsWith("sv-")||type.startsWith("jc-")||type.startsWith("fg-")||type.startsWith("sw-")||type.startsWith("iq-")||type.startsWith("mm-eclipse-")||type.startsWith("tp-stormseal-")){
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/moon-storm/"+type+".webp"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      assert.equal(readFileSync(new URL("../public"+icon.url,import.meta.url)).toString("ascii",8,12),"WEBP");
      continue;
    }
    if(type.startsWith("pr-")){
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/plum-ridge/items/"+type+".png"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      const bytes=readFileSync(new URL("../public"+icon.url,import.meta.url));
      assert.equal(bytes.toString("ascii",1,4),"PNG");
      continue;
    }
    if(type.startsWith("wtfb-")){
      const icon=pickItemIcon(type,48);
      assert.ok(icon.kind==="art",type);
      assert.equal(itemWorldArt(type)?.url,icon.url);
      const bytes=readFileSync(new URL(icon.url));
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[256,256]);
      continue;
    }
    if(type.startsWith("wr-")){
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/wind-rise/items/"+type+".png"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      const bytes=readFileSync(new URL("../public"+icon.url,import.meta.url));
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[256,256]);
      continue;
    }
    // (G7.138) มีดคู่ 21 แบบ: ภาพ PNG 256 ของ Codex ใช้ภาพเดียวกันทั้งสองมือ ไม่อยู่ใน manifest ชุด v93
    if(isPairedBlade(type)){
      const icon=pickItemIcon(type,48);
      assert.ok(icon.kind==="art",type);
      assert.equal(icon.url,knifeIcons[type],type);
      assert.equal(icon.url,knifeIcons[type.replace(/-off$/,"")],type);
      assert.equal(itemWorldArt(type)?.url,icon.url);
      const bytes=readFileSync(new URL(icon.url));
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[256,256],type);
      continue;
    }
    if(type.startsWith("oakheart-") || type.startsWith("guardian-") || type.startsWith("fsq-")){
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/"+(type.startsWith("fsq-")?"queen-loot":type.split("-")[0])+"/"+type+".png"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      const bytes=readFileSync(new URL("../public"+icon.url,import.meta.url));
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[256,256]);
      continue;
    }
    if(type.startsWith("cv-") || type.startsWith("pb-")){
      const icon=pickItemIcon(type,48);
      assert.deepEqual(icon,{kind:"art",url:"/art/"+(type.startsWith("pb-")?"pollen-bells":"crystal-cavern")+"/items/"+type+".png"});
      assert.equal(itemWorldArt(type)?.url,icon.url);
      const bytes=readFileSync(new URL("../public"+icon.url,import.meta.url));
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[256,256]);
      continue;
    }
    if(type.startsWith("ag-")||type.startsWith("hw-")||type.startsWith("fs-")||type.startsWith("wt-")||type.startsWith("cc-")||type.startsWith("wb-")){
      const icon=pickItemIcon(type,48);
      assert.ok(icon.kind==="art");
      assert.equal(itemWorldArt(type)?.url,icon.url);
      assert.ok(readFileSync(new URL(icon.url)).length>512);
      continue;
    }
    const id = equipmentIconFile(type);
    // (G5.107) มีดคู่ของ Assassin: ภาพของ Codex ใน v93-extra ไม่อยู่ใน manifest ชุด v93
    if(id==="shade-dagger"||id==="shade-dagger-red"){
      const icon=pickItemIcon(type,48);
      assert.ok(icon.kind==="art",type);
      assert.match(icon.url,new RegExp("/"+id+"\\.png$"));
      const png=readFileSync(new URL("../public"+icon.url,import.meta.url));
      assert.deepEqual([...png.subarray(1,4)],[80,78,71],type);
      continue;
    }
    // G7.105 traces the starter icon files and their originals in starter-arms.test.ts.
    if(ICONS_PENDING.includes(type)){assert.equal(pickItemIcon(type,48).kind,'unknown');continue;}
    if(id==='starter-sword'||id==='starter-shield'){
      const url='/art/novice-b-items/'+id+'.png';
      for(const size of [48,64])assert.deepEqual(pickItemIcon(type,size),{kind:'art',url});
      assert.equal(itemWorldArt(type)?.url,url);
      const bytes=readFileSync(new URL('../public'+url,import.meta.url));
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes[25]],[256,256,6]);
      continue;
    }
    if(["oak-guard","spore-sage","ranger-leaf","oakwing-quiver"].includes(id)){
      const url="/art/meadow-kit/"+id+".png";
      assert.deepEqual(pickItemIcon(type,48),{kind:"art",url});
      assert.equal(itemWorldArt(type)?.url,url);
      const png=readFileSync(new URL("../public"+url,import.meta.url));
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[480,480,6]);
      continue;
    }
    if(id==='novice-b-shirt'||id==='novice-b-pants'){
      const url='/art/novice-b-items/'+id+'.png';
      for(const size of [48,64])assert.deepEqual(pickItemIcon(type,size),{kind:'art',url});
      const meta=JSON.parse(readFileSync(new URL('../public/art/novice-b-items/SOURCE.json',import.meta.url),'utf8')) as {source:string;sourceSha256:string;files:{file:string;sha256:string;size:number[]}[]};
      assert.equal(sha(readFileSync(new URL('../../../'+meta.source,import.meta.url))),meta.sourceSha256);
      const row=meta.files.find(f=>f.file===id+'.png');assert.ok(row);
      const bytes=readFileSync(new URL('../public'+url,import.meta.url));
      assert.equal(sha(bytes),row.sha256);assert.deepEqual(row.size,[256,256]);
      continue;
    }
    if (["acorn-bow", "leaf-staff", "puffcap-book"].includes(id)) {
      const url = "/art/meadow-hands/" + id + ".png";
      for (const size of [48, 64]) assert.deepEqual(pickItemIcon(type, size), { kind: "art", url });
      const root = new URL("../../../art/final/meadow-hands/", import.meta.url);
      const source = JSON.parse(readFileSync(new URL("manifest.json", root), "utf8")) as { files: {name: string; sha256: string}[] };
      const icon = readFileSync(new URL("../public/art/meadow-hands/" + id + ".png", import.meta.url));
      assert.ok(icon.equals(readFileSync(new URL(id + ".png", root))));
      assert.equal(sha(icon), source.files.find(f => f.name === id + ".png")?.sha256);
      // (G7.81) ภาพในมือย่อจากต้นฉบับ art/final ให้เท่าขนาดที่วาด: ต้นฉบับตรง manifest ไฟล์ในเกมตรง SOURCE.json
      const row = held.find((r) => r.file === id + ".png");
      assert.ok(row, id + " ไม่มีใน held/SOURCE.json");
      assert.equal(row.source, "art/final/meadow-hands/held/" + id + ".png");
      const master = readFileSync(new URL("held/" + id + ".png", root));
      assert.equal(sha(master), row.sourceSha256, id + " ต้นฉบับเปลี่ยน");
      assert.equal(source.files.find(f => f.name === "held/" + id + ".png")?.sha256, row.sourceSha256, id);
      assert.deepEqual([master.readUInt32BE(16), master.readUInt32BE(20)], row.sourceSize, id);
      const png = readFileSync(new URL("../public/art/meadow-hands/held/" + id + ".png", import.meta.url));
      assert.equal(sha(png), row.sha256, id);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], row.size, id);
      assert.deepEqual(row.size, heldSize[id], id);
      // ย่อ ไม่ขยาย และคงสัดส่วน (ต่างไม่เกิน 1 พิกเซล)
      assert.ok(row.size[0]! < row.sourceSize[0]! && row.size[1]! < row.sourceSize[1]!, id);
      assert.ok(Math.abs(row.size[1]! - (row.size[0]! * row.sourceSize[1]!) / row.sourceSize[0]!) <= 1, id);
      continue;
    }
    if (EXTRA_ITEM_ICONS[type]?.includes("/art/bron/")) {
      const url = "/art/bron/" + id + ".png";
      assert.deepEqual(pickItemIcon(type, 48), {kind: "art", url});
      const bytes = readFileSync(new URL("../public" + url, import.meta.url));
      assert.ok(bytes.readUInt32BE(16) >= 128);
      continue;
    }
    const selected = approved[type];
    if (selected) {
      const [name, source] = selected;
      const url = "/art/outfit03/" + id + ".png";
      assert.equal(ITEM_TYPES[type]?.name, name);
      for (const size of [48, 64]) assert.deepEqual(pickItemIcon(type, size), { kind: "art", url });
      checkShrunk(id + ".png", "art/proposals/" + source + ".png", [256, 256]);
      continue;
    }
    const item = manifest.items.find((i) => i.id === id);
    assert.ok(item, `${type} → ${id} ไม่มีใน manifest`);
    assert.equal(item.status, "approved", id);
    assert.equal(ITEM_TYPES[type]?.name, id==="tracker-sword"?"ดาบยาวพรานป่า":item.label, `${type} ชื่อต้องตรง label`);
    assert.deepEqual(pickItemIcon(type, 48), { kind: "art", url: EXTRA_ITEM_ICONS[type] });
    assert.ok(EXTRA_ITEM_ICONS[type]!.endsWith(`art/v93-extra/${id}.png`), type);
    const png = readFileSync(fileURLToPath(new URL(`../public/art/v93-extra/${id}.png`, import.meta.url)));
    assert.equal(createHash("sha256").update(png).digest("hex"), item.sha256, id);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], item.cell, id);
  }
});

test("outfit 03: each rig uses the approved transparent layers (G7.59 ย่อจากต้นฉบับ ไม่วาดใหม่)", () => {
  const sources = {
    oakBand: "trainee-headwear/oak",
    travelBody: "trainee-slots/body",
    travelLegs: "trainee-slots/legs",
    travelAtlas: "meadow-trailwear/03",
  };
  for (const [key, path] of Object.entries(sources)) checkShrunk(key + ".png", "previews/" + path + ".png", key === "oakBand" ? [250, 125] : [285, 328]);
  assert.equal(shrunk.length, 7);
  assert.equal(approved03.status, "approved");
  assert.equal(approved03.files.length, 7);
});
