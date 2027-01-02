import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import type { Cover, Hat } from "./headwear.ts";
import { antlersOn, TRAINING_CAP } from "../../logic/warrior-look.ts";

type Context = CanvasRenderingContext2D;
export interface CharacterHead {
  key: string;
  fit?(cover: Cover): CharacterHead;
  /** (G9.80 ต่อ 2) หัวไม่สวมหมวกที่ใช้แทนระหว่างแผ่นหมวกยังไม่มา */
  waiting?: boolean;
  /** (G9.80 ต่อ 2) แผ่นหมวก (หมวกฝึก หมวกพ่อมด ฮู้ด) พร้อมหรือโหลดพลาดแล้ว · เรียกแล้วเริ่มโหลด */
  hatSheet?(): boolean;
  back(c: Context): void;
  front(c: Context): void;
  /** (G7.223) หัวเดียวกันตอนหันหลัง: ผมทรงและสีของผู้เล่นคลุมทั้งหัว ไม่เห็นหน้า (รวม back แล้ว) */
  behind?(c: Context): void;
}

/** (G7.222) ภาพตัวละคร 388×524 ของทุกอาชีพ: ใส่เขากวางแล้ววาดเล็กลงนิดเดียวรอบเท้า ปลายเขาจึงไม่โดนขอบบนตัด */
export function roomForAntlers(c: Context, bits: number): void {
  if (!antlersOn(bits)) return;
  const k = 0.91;
  c.translate(194 * (1 - k), 498 * (1 - k));
  c.scale(k, k);
}

/** (G7.223) ของที่หัวที่ปิดแค่ใบหน้า: ตอนหันหลังมองไม่เห็น · หมวก มงกุฎ ฮู้ด และหน้ากากที่ห้อยข้างหัว (tp-stormseal-assassin-0) ยังเห็น */
export const FACE_MASKS: ReadonlySet<string> = new Set(["wr-wind-mask", "wb-diadem", "ag-diadem", "bp-assassin-0", "pr-assassin-0", "mm-eclipse-assassin-0"]);

// Resolve the local or remote head slot at draw time. A cached face can
// be worn by several actors with different headgear at the same time.
export function fittedHead(head: CharacterHead | undefined, outfit?: { headId?: string; headBack?: (c: Context) => void }, training: Hat = "steel") {
  // W-02 uses the same hair masks as the accepted fitting rigs.
  const id = outfit?.headId==="pb40-mage-head"?"sw-mage-0":outfit?.headId==="pb40-archer-head"?"bp-archer-0":outfit?.headId==="sr-45-head"?"sw-mage-0":outfit?.headId==="sr-50-head"?"fg-warrior-0":outfit?.headId;
  const cover = id==="fg-warrior-0"?"hat.fg":id==="iq-warrior-0"?"hat.iq":id === TRAINING_CAP ? training :
    id==="pr-warrior-0" || id==="bp-warrior-0" || id==="mm-eclipse-warrior-0" || id==="tp-stormseal-warrior-0" || id==="wr-ram-helm" || id==="pb-sunbell-helm" || id==="cv-warden-helm" || id==="cv-explorer-helm" ? "hat.field-helm" :
    id==="hw-slate-helm" || id==="hw-maple-helm" || id==="fs-ember-helm" || id==="fs-solar-helm" || id==="wt-guard-helm" || id==="cc-guard-helm" ? "hat.hw-helm" :
    id==="cv-warden-hood" || id==="cv-cave-ranger-hood" || id==="pr-archer-0" || id==="bp-archer-0" || id==="mm-eclipse-archer-0" || id==="tp-stormseal-archer-0" || id==="wr-kite-hood" || id==="pb-pollen-hood" ? "hat.lined-hood" :
    id==="hw-slate-hood" || id==="hw-maple-hood" || id==="fs-ember-hood" || id==="fs-solar-hood" || id==="wt-guard-hood" || id==="cc-guard-hood" ? "hat.hw-hood" :
    id==="pr-mage-0" || id==="bp-mage-0" || id==="mm-eclipse-mage-0" || id==="sw-mage-0" || id==="tp-stormseal-mage-0" || id==="wr-oat-hat" || id==="pb-pollen-witch-hat" || id==="cv-warden-hat" || id==="cv-prism-witch-hat" ? "hat.field-brim" :
    id==="hw-slate-hat" || id==="hw-maple-hat" || id==="fs-ember-hat" || id==="fs-solar-hat" || id==="wt-guard-hat" || id==="cc-guard-hat" ? "hat.hw-mage" :
    id === "hat.oak-guard" || id === "hat.spore-sage" || id === "hat.ranger-leaf" || id === "ag-crest" || id === "wt-crest" || id === "wb-crest" || id === "fs-slate-helm" ? id : undefined;
  const base = cover && head?.fit ? head.fit(cover) : head;
  const clipHair=(fn:(c:Context)=>void)=>(c:Context)=>{
    c.save();c.clip(new Path2D("M-112 -32 L-73 -74 L-34 -130 H118 L128 -60 L108 14 L-69 12 L-77 -6 L-96 -3 L-93 -23Z"));fn(c);c.restore();
  };
  const fitted=base&&outfit?.headId==="pb40-mage-head"?{...base,front:clipHair(base.front),back:clipHair(base.back)}:base;
  const rear = outfit?.headBack;
  if (!rear || !fitted) return fitted;
  // (G7.223) หันหลัง: ผ้าซับในของฮู้ดและหมวกยังอยู่หลังผม
  const behind = fitted.behind && ((c: Context) => { rear(c); fitted.behind!(c); });
  if(id?.startsWith("mm-eclipse-"))return { ...fitted, behind, front(c:Context) {
  if(id==="mm-eclipse-warrior-0"){
   c.save();c.clip(new Path2D("M-88 -73 Q-55 -160 7 -159 Q93 -159 90 -46 L76 -7 L21 10 L-47 -25 Z"));fitted.front(c);c.restore();return;
  }
  if(id!=="mm-eclipse-archer-0" && id!=="mm-eclipse-mage-0")return fitted.front(c);
  c.save();c.clip(new Path2D(id==="mm-eclipse-archer-0"?"M-53 -33 Q-27 -111 54 -116 Q94 -102 84 -23 L46 13 L-28 9Z":"M-94 -43 L26 -119 L78 -106 L108 -83 L97 12 L-126 13Z"));fitted.front(c);c.restore();
 }, back(c: Context) { rear(c); fitted.back(c); } };
  if(id==="jc-seal45-0"||id==="sw-mage-0"||id?.startsWith("tp-stormseal-")||id?.startsWith("fg-")||id?.startsWith("iq-"))return { ...fitted, behind, front(c:Context) {
  if(id==="jc-seal45-0"||id==="tp-stormseal-cleric-0"||id==="iq-cleric-0"){c.save();c.clip(new Path2D("M-165 -71 Q29 -166 159 -72 L158 80 H-160Z"));fitted.front(c);c.restore();return;}
  if((id==="iq-warrior-0"||id==="fg-warrior-0")){
   c.save();c.clip(new Path2D("M-65 -70 Q-51 -138 7 -140 Q80 -140 74 -44 L75 24 L-42 24 Z"));fitted.front(c);c.restore();return;
  }
  if(id==="tp-stormseal-warrior-0"){
   c.save();c.clip(new Path2D("M-65 -70 Q-51 -138 7 -140 Q80 -140 74 -44 L66 -8 L21 10 L-47 -25 Z"));fitted.front(c);c.restore();return;
  }
  if(id!=="tp-stormseal-archer-0" && id!=="tp-stormseal-mage-0" && id!=="sw-mage-0")return fitted.front(c);
  c.save();c.clip(new Path2D(id==="tp-stormseal-archer-0"?"M-53 -33 Q-27 -111 54 -116 Q94 -102 84 -23 L46 13 L-28 9Z":"M-94 -43 L26 -119 L78 -106 L108 -83 L97 12 L-126 13Z"));fitted.front(c);c.restore();
 }, back(c: Context) { rear(c); if(id==="tp-stormseal-warrior-0"||(id==="iq-warrior-0"||id==="fg-warrior-0")){c.save();c.clip(new Path2D("M-59 -96 Q0 -175 65 -90 L67 -11 L-42 -20Z"));fitted.back(c);c.restore();}else fitted.back(c); } };
  return { ...fitted, behind, back(c: Context) { rear(c); fitted.back(c); } };
}

async function bake(key: string): Promise<CharacterHead> {
  const style = key.slice(0, 3);
  // (G18.52) creator-art pulls the hair part PNGs through Vite; load it with the head so
  // modules that only draw (warrior-rig, mage-art, archer-art) still import under node --test.
  const [{ Portrait, sheet }, { createFitting }] = await Promise.all([
    import("../../ui/creator-art.ts"), import("./headwear.ts"),
  ]);
  const assets = await sheet(key.startsWith("F"), style);
  const portrait = new Portrait(style, assets);
  portrait.tint(Number(key[4]), Number(key[6]));
  return createFitting(key, portrait);
}

const cache = new Map<string, Promise<CharacterHead>>();
function load(key: string) {
  const pending = cache.get(key) ?? bake(key);
  cache.delete(key);
  cache.set(key, pending);
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  return pending;
}

/**
 * (G9.80 ต่อ 2 · หัวหน้าสั่ง) ตัวเราบนจอแรกเป็นชิ้น (นับเป็นของในจอ ผู้เล่นไม่โผล่มาแบบไม่ครบ):
 * หัว (หน้า + ผมทรงของเรา) · แผ่นหมวกเมื่อสวมหมวกฝึก (cap · หมวกฝึก/พ่อมด/ฮู้ดมาจากแผ่นเดียวกัน) · ชิ้นที่สวม · ชุด Novice ตั้งต้น
 * หัวโหลดพลาด = ไม่รอ (ไม่ขังจอแรก) · เรียก hatSheet แล้วแผ่นหมวกเริ่มโหลด
 */
export function lookItems(look: Pick<CharacterLook, "loading" | "head">, cap: boolean, outfit: boolean, novice: boolean): { done: number; total: number } {
  const head = !look.loading;
  const hat = !cap || (look.head ? (look.head.hatSheet?.() ?? true) : head);
  const parts = [head, hat, outfit, novice];
  return { done: parts.filter(Boolean).length, total: parts.length };
}

export class CharacterLook {
  private key = "";
  private retryAt = 0;
  head?: CharacterHead;

  /** (G9.80 ต่อ 2) ยังโหลดหัว (หน้า + ผมทรงนี้) ไม่เสร็จ · โหลดพลาด (รอลองใหม่) ไม่นับว่ารอ: ไม่ขังจอแรก */
  get loading(): boolean {
    return !this.head && !this.retryAt && isAppearance(this.key);
  }

  set(value?: string) {
    const key = value ?? "";
    if (this.key === key && (!this.retryAt || performance.now() < this.retryAt)) return;
    this.key = key;
    this.head = undefined;
    this.retryAt = 0;
    if (!isAppearance(key)) return;
    const pending = load(key);
    pending.then((head) => {
      if (this.key === key) this.head = head;
    }, () => {
      if (cache.get(key) === pending) cache.delete(key);
      if (this.key === key) this.retryAt = performance.now() + 5000;
    });
  }
}
