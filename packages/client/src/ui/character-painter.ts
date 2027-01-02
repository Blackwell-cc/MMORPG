import { noviceReady } from "../art/world/novice-outfit.mjs";
// (G11.61 · แชมป์ 30 ธ.ค. 2026) ตัววาดตัวละครเต็มตัวตามอาชีพ ทรง และชุดจริง (388×524)
// ย้ายมาจากหน้าเลือกตัวละคร (playtest/character-stages.ts G18.67 G18.78) โดยไม่เปลี่ยนวิธีวาด
// ใช้ร่วมกัน: หน้าเลือกตัวละคร และภาพคนในหน้าเพื่อน โปรไฟล์ ปาร์ตี้ คำเชิญ แลกของ ประลอง (class-portrait.ts)
import type { AvatarJob } from "@upclass/shared/avatar.ts";
import { loadNovicePreview, Portrait, sheet } from "./creator-art.ts";
import { PORTRAIT_ART, worldArtUrl, type PortraitImages } from "../art/world/assets.ts";
import { MageArt } from "../art/world/mage-art.ts";
import { ArcherArt } from "../art/world/archer-art.ts";
import { outfitReady } from "../art/world/outfit-layers.ts";
import { roomForAntlers } from "../art/world/character-look.ts";
import { lookBits, trainingCapOn, type WornGear } from "../logic/warrior-look.ts";

// (G18.67) โหลดเฉพาะภาพที่ภาพตัวละครอ่าน (PORTRAIT_ART 1.7 MB) ไม่ใช่ทั้ง WORLD_ART (10.9 MB)
let portraitArt:Promise<PortraitImages>|undefined;
const mageArt=new MageArt(), archerArt=new ArcherArt();
function loadPortraitArt() {
  return portraitArt ??= Promise.all(PORTRAIT_ART.map(async key=>{
    const img=new Image();img.src=worldArtUrl(key);
    await img.decode();return [key,img] as const;
  })).then(entries=>Object.fromEntries(entries) as PortraitImages).catch(error=>{portraitArt=undefined;throw error;});
}

// (G7.146 แชมป์ ทีม G 30 ธ.ค. 2026) Cleric กับ Assassin รอภาพชุดได้นานเท่านี้ (เดิม 12 วินาที) · ครบแล้วยังไม่มา = throw
// ผู้เรียกทุกหน้าไม่ลองวาดใหม่เอง: เห็นแค่เงาหรือชื่อ · worn.png 2.8 MB ใช้ 14–19 วินาทีที่ 1.6 Mbps
// นับใหม่ตามความคืบหน้าไม่ได้: ไฟล์ใหญ่ไฟล์เดียวไม่บอกว่ามาถึงไหนแล้ว · ไม่วาดเท่าที่มี: class-portrait.ts จำภาพไว้ใช้ซ้ำ
const OUTFIT_WAIT_MS=45_000;

export async function paintCharacter(canvas: HTMLCanvasElement, character: {job:AvatarJob;appearance:string;gear:WornGear}) {
  const [style="M01", dye="3", skin="0"] = character.appearance.split(":");
  const [atlas, art, {createFitting}] = await Promise.all([sheet(style.startsWith("F"),style),loadPortraitArt(),import("../art/world/headwear.ts"),loadNovicePreview()]);
  const portrait = new Portrait(style,atlas);
  portrait.tint(Number(dye),Number(skin));
  const head=await createFitting(character.appearance,portrait);
  const bits=lookBits(character.gear);
  const archer=character.job==="archer",mage=character.job==="mage";
  if(archer)archerArt.set("picker",true);else if(mage)mageArt.set("picker",true);
  canvas.width=388;canvas.height=524;
  const c=canvas.getContext("2d")!;
  roomForAntlers(c,bits);
  if (character.job === "cleric") {
    const cleric = await import("../art/world/cleric-art.ts");
    await cleric.ready();
    const deadline=performance.now()+OUTFIT_WAIT_MS;
    while(!outfitReady(bits) || !noviceReady(bits) || (trainingCapOn(bits) && !head.hatSheet?.())) {
      if(performance.now()>=deadline) throw new Error("Cleric equipment images unavailable");
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    cleric.drawPortrait(c,bits,head);
    return;
  }
  // (G7.220 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) เดิมไม่มีทางของ Soul Binder ภาพในทุกหน้าจึงออกเป็น Warrior
  if (character.job === "soul-binder") {
    const soul = await import("../art/world/soul-look.ts");
    await soul.ready();
    const deadline=performance.now()+OUTFIT_WAIT_MS;
    while(!outfitReady(bits) || !noviceReady(bits) || (trainingCapOn(bits) && !head.hatSheet?.())) {
      if(performance.now()>=deadline) throw new Error("Soul Binder equipment images unavailable");
      await new Promise<void>(resolve=>setTimeout(resolve,60));
    }
    soul.portrait(c,character.gear,head);
    return;
  }
  if (character.job === "assassin") {
    const assassin = await import("../art/world/assassin-art.ts");
    await assassin.ready();
    const deadline=performance.now()+OUTFIT_WAIT_MS;
    while(!outfitReady(bits)){
      if(performance.now()>=deadline) throw new Error("Assassin gear unavailable");
      await new Promise<void>(resolve=>setTimeout(resolve,60));
    }
    if (!assassin.portrait(c,bits,true,head)) throw new Error("Assassin portrait unavailable");
    return;
  }
  // Use the same equipment, hair fitting and class painters as the live HUD.
  // (G18.78 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) Archer: รอภาพของตัวเองจนมาครบไม่ว่าเน็ตช้าแค่ไหน (เดิมเลิกที่ 12 วินาที เห็นแต่ชื่อ
  // ที่ 1.6 Mbps) · ภาพไหนโหลดไม่ได้ = เลิกทันที · 12 วินาทีนับหลังภาพของตัวเองครบ (เหลือรอแค่ภาพชุดที่สวม) · Mage/Novice เหมือนเดิม
  let deadline=performance.now()+12000;
  for(;;){
    if(archer){
      const own=archerArt.portraitPictures();
      if(own==="failed")break;
      if(own==="loading"){
        deadline=performance.now()+12000;
        await new Promise<void>(resolve=>setTimeout(resolve,60));
        continue;
      }
    }
    if(performance.now()>=deadline)break;
    if(outfitReady(bits)){
      c.clearRect(0,0,canvas.width,canvas.height);
      const drawn=archer?archerArt.drawPortrait(c,art,bits,head,true):mageArt.drawPortrait(c,art,bits,mage,head,true,character.job==="novice");
      if(drawn)return;
    }
    await new Promise<void>(resolve=>setTimeout(resolve,60));
  }
  throw new Error("Character art unavailable");
}
