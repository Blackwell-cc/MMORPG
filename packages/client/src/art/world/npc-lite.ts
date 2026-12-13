// ท่าพักย่อและภาพคุยแยกของคนในหมู่บ้าน V81 (Codex art/final/npc-lite-v81) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 9)
// สเปก: coord/visual-handoff-v81.md ข้อ 1–5 (สาขา codex/visual-team-v71) · ตัวอย่างวาด art/final/npc-motion-v71/paint-npc.mjs
//
// - ท่าพัก: 8 แผ่น WebP 24 เฟรม 6 × 4 ช่อง ช่องสูง ~260 พิกเซล (v71 PNG ~494) · จังหวะ frameMs เท้า ทิศ worldHeight เท่าเดิม
//   ตัววาดเดิมใน map-art.ts คิดกรอบจาก cell/anchor ของ manifest อยู่แล้ว ไฟล์นี้แค่เลือกชุดและตรวจ manifest
// - ภาพคุย: ไฟล์แยก 254 × 292 ที่ Codex จัดวางจากเฟรม 0 ของต้นฉบับเต็มแล้ว วาดทั้งภาพ กลับแนวนอนตาม actor.flip ครั้งเดียว
//   ห้ามตัดจากแผ่นย่อ (stillRect / portraitPlacement ใช้ขอบของแผ่น v71 เท่านั้น)
// - ใช้ V81 เมื่อ manifest ท่าพักและภาพคุยอ่านได้ ผ่านการตรวจ และมีคนครบคู่กันเท่านั้น ไม่งั้นใช้ชุด v71 เดิมทั้งหมด (ไม่ผสม)
//   ตอนใช้ V81 ไม่โหลดแผ่น PNG v71 เลย (ทั้งท่าพักและภาพคุย)
// - ชุดในเกม (public/art/v81/npc/) ใช้ได้เมื่อ manifest และทุกคนเป็น "approved" หรือเมื่อบันทึกการคัด SOURCE.json บอกว่า
//   เจ้าของอนุมัติแล้ว และ sha256 ของทุกภาพใน manifest ตรงกับที่บันทึก (manifest ของ Codex ยังเป็น proposal ได้ เราไม่แก้สถานะเอง)
//   tools/sync-visual-v81.mjs คัดเฉพาะชุดที่อนุมัติและเขียนบันทึกนี้ · เจ้าของอนุมัติ V81 ในแชต 13 ธ.ค. 2026
// - ทางลัดตอนพัฒนาเท่านั้น (vite dev · import.meta.env.DEV): ชี้ไปโฟลเดอร์ที่มี idle/ และ portraits/ ของชุดที่ยังเป็นข้อเสนอได้
//     VITE_NPC_LITE=/@fs/D:/…/npc-lite-v81/ npx vite      หรือ   ?npclite=/@fs/D:/…/npc-lite-v81/
//   ?npclite=off = ใช้ v71 (ไว้เทียบก่อน/หลังในเซิร์ฟเวอร์เดียวกัน) · build จริงไม่อ่านค่าเหล่านี้
//   ที่อยู่ต้องขึ้นต้นด้วย / (โดเมนเดียวกับเกม) และลงท้ายด้วย /
import type { IdleSheet } from "../../logic/npc-idle.ts";

type Env = { BASE_URL?: string; DEV?: boolean; VITE_NPC_LITE?: string };
// import.meta.env มีเฉพาะตอนรันผ่าน Vite (เทสต์ node ไม่มี)
const ENV: Env | undefined = (import.meta as { env?: Env }).env;

/** โฟลเดอร์ชุด V81 ในเกม (tools/sync-visual-v81.mjs เขียนที่นี่) */
export const NPC_LITE_ROOT = `${ENV?.BASE_URL ?? "/"}art/v81/npc/`;
/** ขนาดผืนภาพคุยของ V81 (แสดง 127 × 146) เท่าผืน v72 */
export const LITE_PORTRAIT_CELL = [254, 292] as const;

export type LiteStatus = "approved" | "proposal";

export interface LitePortrait {
  id: string;
  file: string;
  /** ทิศในไฟล์ (แม่ค้าน้ำยาหันซ้าย อีก 7 คนหันขวา) */
  faces: "left" | "right";
}

/** ชุด V81 ที่ตรวจแล้ว พร้อมใช้ */
export interface NpcLite {
  idleBase: string;
  portraitBase: string;
  idle: Record<string, IdleSheet>;
  portraits: Record<string, LitePortrait>;
  status: LiteStatus;
  /** ข้อความอนุมัติจากบันทึกการคัด (manifest ยังเป็น proposal แต่เจ้าของอนุมัติแล้ว) · อนุมัติใน manifest เอง/ทางลัด = null */
  ownerApproval: string | null;
}

/** บันทึกการคัดเข้าเกมที่ tools/sync-visual-v81.mjs เขียนไว้ข้าง idle/ และ portraits/ */
export const LITE_RECORD = "SOURCE.json";

/** ที่มาของชุด V81: โฟลเดอร์ + ยอมรับข้อเสนอไหม (เฉพาะทางลัดตอนพัฒนา) · null = บังคับใช้ v71 */
export interface LiteSource {
  root: string;
  allowProposal: boolean;
}

type Parsed<T> = { ok: true; value: T; status: LiteStatus } | { ok: false; reason: string };

const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|png)$/;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const posInt = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const posNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
const pair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && Number.isFinite(n));

function statusOf(v: unknown, allowProposal: boolean): LiteStatus | undefined {
  if (v === "approved") return "approved";
  if (v === "proposal" && allowProposal) return "proposal";
  return undefined;
}

/** ตรวจหัว manifest และคืนรายชื่อคน · สถานะที่ไม่รับ = ไม่ผ่าน */
function castOf(json: unknown, allowProposal: boolean, what: string): Parsed<Record<string, Record<string, unknown>>> {
  if (!isObj(json) || !isObj(json.cast)) return { ok: false, reason: `${what}: ไม่มี cast` };
  const status = statusOf(json.status, allowProposal);
  if (!status) return { ok: false, reason: `${what}: สถานะ ${String(json.status)} ยังไม่อนุมัติ` };
  const cast: Record<string, Record<string, unknown>> = {};
  for (const [id, e] of Object.entries(json.cast)) {
    if (!isObj(e)) return { ok: false, reason: `${what} ${id}: ไม่ใช่ข้อมูลคน` };
    if (!statusOf(e.status, allowProposal)) return { ok: false, reason: `${what} ${id}: สถานะ ${String(e.status)} ยังไม่อนุมัติ` };
    if (e.id !== undefined && e.id !== id) return { ok: false, reason: `${what} ${id}: id ไม่ตรง (${String(e.id)})` };
    if (typeof e.file !== "string" || !FILE_NAME.test(e.file)) return { ok: false, reason: `${what} ${id}: ชื่อไฟล์ไม่ถูกต้อง` };
    cast[id] = e;
  }
  if (Object.keys(cast).length === 0) return { ok: false, reason: `${what}: ไม่มีคน` };
  return { ok: true, value: cast, status };
}

/**
 * ความกว้างที่วาดในโลก = ช่อง × (worldHeight / ความสูงช่อง) แบบ paint-npc.mjs ของ Codex
 * manifest V81 เก็บ worldWidth ของ v71 ไว้ แต่ช่องใหม่สัดส่วนต่างเล็กน้อย (≤ 0.5%) ถ้าวาดกว้างเท่า worldWidth เดิม
 * ภาพจะยืด/หดแนวนอนและเท้าเลื่อนจากจุดยึดได้ถึง 0.2 หน่วยโลก · v71 สองค่านี้เท่ากันอยู่แล้ว
 */
export function liteWorldWidth(cell: readonly [number, number], worldHeight: number): number {
  return (cell[0] * worldHeight) / cell[1];
}

/**
 * manifest ท่าพัก V81 → แผ่นท่าพักตามแบบ (รูปเดียวกับ IdleSheet ของ v71 ตัววาดเดิมใช้ต่อได้)
 * ตรวจ: ช่องเป็นจำนวนเต็มบวก จุดยึดอยู่ในช่อง จำนวนเฟรม/คอลัมน์ frameMs ครบทุกเฟรม รวมเท่า durationS (คลาด ≤ 1 ms) ขนาดในโลกบวก
 */
export function parseLiteIdle(json: unknown, allowProposal = false): Parsed<Record<string, IdleSheet>> {
  const head = castOf(json, allowProposal, "ท่าพัก V81");
  if (!head.ok) return head;
  const out: Record<string, IdleSheet> = {};
  for (const [id, e] of Object.entries(head.value)) {
    const bad = (why: string): Parsed<never> => ({ ok: false, reason: `ท่าพัก V81 ${id}: ${why}` });
    if (!pair(e.cell) || !posInt(e.cell[0]) || !posInt(e.cell[1])) return bad("cell ไม่ถูกต้อง");
    if (!pair(e.anchor) || e.anchor[0] < 0 || e.anchor[0] > e.cell[0] || e.anchor[1] < 0 || e.anchor[1] > e.cell[1]) return bad("anchor อยู่นอกช่อง");
    if (!posInt(e.columns) || !posInt(e.frames)) return bad("columns/frames ไม่ถูกต้อง");
    const frameMs = e.frameMs;
    if (!Array.isArray(frameMs) || frameMs.length !== e.frames || !frameMs.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0)) {
      return bad("frameMs ไม่ครบทุกเฟรม");
    }
    if (!posNum(e.durationS)) return bad("durationS ไม่ถูกต้อง");
    const sum = (frameMs as number[]).reduce((a, b) => a + b, 0);
    if (Math.abs(sum - e.durationS * 1000) > 1) return bad(`frameMs รวม ${sum} ms ไม่เท่า durationS ${e.durationS} วินาที`);
    if (!posNum(e.worldWidth) || !posNum(e.worldHeight)) return bad("ขนาดในโลกไม่ถูกต้อง");
    out[id] = {
      id,
      file: e.file as string,
      cell: [e.cell[0], e.cell[1]],
      anchor: [e.anchor[0], e.anchor[1]],
      worldWidth: liteWorldWidth(e.cell, e.worldHeight),
      worldHeight: e.worldHeight,
      columns: e.columns,
      frames: e.frames,
      frameMs: [...(frameMs as number[])],
      durationS: e.durationS,
    };
  }
  return { ok: true, value: out, status: head.status };
}

/** manifest ภาพคุย V81 → ไฟล์ตามแบบ · ทุกภาพต้องเป็นผืน 254 × 292 ภาพเดียว และบอกทิศในไฟล์ */
export function parseLitePortraits(json: unknown, allowProposal = false): Parsed<Record<string, LitePortrait>> {
  const head = castOf(json, allowProposal, "ภาพคุย V81");
  if (!head.ok) return head;
  const out: Record<string, LitePortrait> = {};
  for (const [id, e] of Object.entries(head.value)) {
    const bad = (why: string): Parsed<never> => ({ ok: false, reason: `ภาพคุย V81 ${id}: ${why}` });
    if (!pair(e.cell) || e.cell[0] !== LITE_PORTRAIT_CELL[0] || e.cell[1] !== LITE_PORTRAIT_CELL[1]) return bad(`ผืนต้องเป็น ${LITE_PORTRAIT_CELL.join(" × ")}`);
    if (e.frames !== undefined && e.frames !== 1) return bad("ต้องเป็นภาพเดียว");
    if (e.faces !== "left" && e.faces !== "right") return bad("ไม่บอกทิศ (faces)");
    out[id] = { id, file: e.file as string, faces: e.faces };
  }
  return { ok: true, value: out, status: head.status };
}

/** manifest นี้ยังมีสถานะ proposal (ทั้งชุดหรือบางคน) */
export function hasProposal(json: unknown): boolean {
  if (!isObj(json)) return false;
  if (json.status === "proposal") return true;
  return isObj(json.cast) && Object.values(json.cast).some((e) => isObj(e) && e.status === "proposal");
}

/**
 * บันทึกการคัดบอกว่าเจ้าของอนุมัติชุดนี้ไหม: approval.by = "owner" มีข้อความ และทุกภาพใน manifest ทั้งสองชุด
 * มีใน files ของบันทึกด้วย sha256 เดียวกับ manifest (กันบันทึกเก่าหรือของชุดอื่นมาปลดสถานะของชุดใหม่)
 */
export function ownerApprovalOf(
  record: unknown,
  manifests: Record<"idle" | "portraits", unknown>,
): { ok: true; note: string } | { ok: false; reason: string } {
  if (!isObj(record)) return { ok: false, reason: `ไม่มีบันทึกการคัด ${LITE_RECORD}` };
  const a = record.approval;
  if (!isObj(a) || a.by !== "owner" || typeof a.note !== "string" || !a.note.trim()) {
    return { ok: false, reason: "บันทึกการคัดไม่มีการอนุมัติของเจ้าของ" };
  }
  if (!Array.isArray(record.files)) return { ok: false, reason: "บันทึกการคัดไม่มีรายการไฟล์" };
  const recorded = new Map<string, unknown>();
  for (const f of record.files) if (isObj(f) && typeof f.path === "string") recorded.set(f.path, f.sha256);
  for (const [set, json] of Object.entries(manifests)) {
    if (!isObj(json) || !isObj(json.cast)) return { ok: false, reason: `${set}: ไม่มี cast` };
    for (const [id, e] of Object.entries(json.cast)) {
      const file = isObj(e) ? e.file : undefined;
      const sha = isObj(e) ? e.sha256 : undefined;
      if (typeof file !== "string" || typeof sha !== "string") return { ok: false, reason: `${set} ${id}: manifest ไม่มี sha256` };
      if (recorded.get(`${set}/${file}`) !== sha) return { ok: false, reason: `${set}/${file} ไม่ตรงกับบันทึกการคัด` };
    }
  }
  return { ok: true, note: a.note.trim() };
}

/** ท่าพักกับภาพคุยต้องมีคนชุดเดียวกัน (ไม่งั้นบางคนจะไม่มีภาพคุย หรือต้องตัดจากแผ่นย่อ) */
export function pairLite(
  idle: Record<string, IdleSheet>,
  portraits: Record<string, LitePortrait>,
): { ok: true } | { ok: false; reason: string } {
  const a = Object.keys(idle).sort();
  const b = Object.keys(portraits).sort();
  const onlyIdle = a.filter((id) => !(id in portraits));
  const onlyFace = b.filter((id) => !(id in idle));
  if (onlyIdle.length || onlyFace.length) {
    return { ok: false, reason: `คนไม่ครบคู่: มีแต่ท่าพัก [${onlyIdle.join(", ")}] มีแต่ภาพคุย [${onlyFace.join(", ")}]` };
  }
  return { ok: true };
}

/** ทางลัดตอนพัฒนา (null = ไม่ได้ตั้ง) · "off" = บังคับ v71 · ที่อยู่ที่ไม่ขึ้นต้นด้วย / ถูกปฏิเสธ */
export function overrideOf(dev: boolean, envValue: string | undefined, query: string | null | undefined): string | "off" | null {
  if (!dev) return null;
  const raw = (query ?? envValue ?? "").trim();
  if (!raw) return null;
  if (raw === "off") return "off";
  if (!raw.startsWith("/") || raw.startsWith("//")) {
    console.warn("[npc-lite] ทางลัด V81 ต้องเป็นที่อยู่โดเมนเดียวกัน ขึ้นต้นด้วย / ไม่ใช้", raw);
    return null;
  }
  return raw.endsWith("/") ? raw : `${raw}/`;
}

/** ที่มาของชุด V81 ตอนนี้ (อ่านทางลัดตอนพัฒนาครั้งเดียว) · null = ใช้ v71 */
export function liteSource(): LiteSource | null {
  const query = typeof location !== "undefined" ? new URLSearchParams(location.search).get("npclite") : null;
  const o = overrideOf(ENV?.DEV === true, ENV?.VITE_NPC_LITE, query);
  if (o === "off") return null;
  if (o) return { root: o, allowProposal: true };
  return { root: NPC_LITE_ROOT, allowProposal: false };
}

/** อ่าน JSON · ไม่มีไฟล์/ไม่ใช่ JSON (เช่นเซิร์ฟเวอร์ตอบหน้า index.html แทนไฟล์ที่ไม่มี) = undefined */
export async function fetchJson(url: string): Promise<unknown> {
  try {
    const res = await fetch(url);
    if (!res.ok) return undefined;
    const type = res.headers.get("content-type") ?? "";
    if (type.includes("text/html")) return undefined;
    return await res.json();
  } catch {
    return undefined;
  }
}

/**
 * เตรียมชุด V81: manifest ท่าพักก่อน (ไม่มี = จบ ไม่ขอภาพคุย) แล้วภาพคุย แล้วบันทึกการคัด (เฉพาะเมื่อ manifest ยังเป็น proposal)
 * ไม่ผ่านข้อไหน = null (ใช้ v71) · ไม่โหลดภาพใด ๆ ที่นี่ (ภาพโหลดตามคิวของ map-art เมื่ออยู่ในกล้อง)
 */
export async function loadNpcLite(source: LiteSource | null = liteSource(), get: (url: string) => Promise<unknown> = fetchJson): Promise<NpcLite | null> {
  if (!source) return null;
  const idleBase = `${source.root}idle/`;
  const portraitBase = `${source.root}portraits/`;
  const idleJson = await get(`${idleBase}manifest.json`);
  if (idleJson === undefined) return null;
  const facesJson = await get(`${portraitBase}manifest.json`);
  let allowProposal = source.allowProposal;
  let ownerApproval: string | null = null;
  if (!allowProposal && (hasProposal(idleJson) || hasProposal(facesJson))) {
    // manifest ของ Codex ยังเป็นข้อเสนอ: ใช้ได้เมื่อบันทึกการคัดบอกว่าเจ้าของอนุมัติ และภาพตรงกับที่บันทึก
    const approved = ownerApprovalOf(await get(`${source.root}${LITE_RECORD}`), { idle: idleJson, portraits: facesJson });
    if (!approved.ok) {
      console.warn("[npc-lite] ชุด V81 ยังเป็นข้อเสนอ ใช้ v71:", approved.reason);
      return null;
    }
    allowProposal = true;
    ownerApproval = approved.note;
  }
  const idle = parseLiteIdle(idleJson, allowProposal);
  if (!idle.ok) {
    console.warn("[npc-lite] ไม่ใช้ท่าพัก V81 ใช้ v71:", idle.reason);
    return null;
  }
  const faces = parseLitePortraits(facesJson, allowProposal);
  if (!faces.ok) {
    console.warn("[npc-lite] ไม่ใช้ V81 (ภาพคุย) ใช้ v71:", faces.reason);
    return null;
  }
  const paired = pairLite(idle.value, faces.value);
  if (!paired.ok) {
    console.warn("[npc-lite] ไม่ใช้ V81 ใช้ v71:", paired.reason);
    return null;
  }
  const status: LiteStatus = ownerApproval !== null || (idle.status === "approved" && faces.status === "approved") ? "approved" : "proposal";
  if (status === "proposal") console.info("[npc-lite] ใช้ชุด V81 ที่ยังเป็นข้อเสนอผ่านทางลัดตอนพัฒนา:", source.root);
  return { idleBase, portraitBase, idle: idle.value, portraits: faces.value, status, ownerApproval };
}

// ---------- ภาพคุย ----------

/** ภาพคุย V81 ที่โหลดแล้ว (ตัววาดกล่องคุยใช้แยกจากภาพนิ่ง v71 ที่ต้องตัด) */
const litePortraits = new WeakSet<object>();

export function isLitePortrait(image: unknown): boolean {
  return typeof image === "object" && image !== null && litePortraits.has(image);
}

/** โหลดภาพคุยของแบบนี้ทั้งภาพ (ถอดรหัสนอกเธรดหลัก) · ไม่มีในชุด = undefined (ไม่มีภาพคุย ไม่ตัดจากแผ่นย่อ) */
export async function litePortraitBitmap(lite: NpcLite, sprite: string): Promise<ImageBitmap | undefined> {
  const p = lite.portraits[sprite];
  if (!p) return undefined;
  const res = await fetch(lite.portraitBase + p.file);
  if (!res.ok) throw new Error(`${p.file} ${res.status}`);
  const bitmap = await createImageBitmap(await res.blob());
  if (bitmap.width !== LITE_PORTRAIT_CELL[0] || bitmap.height !== LITE_PORTRAIT_CELL[1]) {
    bitmap.close();
    throw new Error(`${p.file} ขนาด ${bitmap.width}×${bitmap.height} ไม่ใช่ ${LITE_PORTRAIT_CELL.join("×")}`);
  }
  litePortraits.add(bitmap);
  return bitmap;
}

/** ส่วนของ canvas ที่ตัววาดภาพคุยใช้ (ทดสอบด้วยตัวปลอมได้) */
export interface PortraitCtx {
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  scale(x: number, y: number): void;
  drawImage(image: CanvasImageSource, dx: number, dy: number, dw: number, dh: number): void;
  imageSmoothingEnabled: boolean;
  imageSmoothingQuality: ImageSmoothingQuality;
}

/**
 * วาดภาพคุย V81 ทั้งภาพเต็มผืน (ไม่ตัด ไม่จัดวางซ้ำ) กลับแนวนอนตาม flip ครั้งเดียว · ไม่ใช่ภาพ V81 = false
 * (ตัววาดกล่องคุยใช้วิธีตัดแบบ v71 ต่อ) · ผืนล้างแล้วโดยผู้เรียก
 */
export function paintLitePortrait(ctx: PortraitCtx, art: { flip: boolean; image: unknown }, width: number, height: number): boolean {
  if (!isLitePortrait(art.image)) return false;
  ctx.save();
  if (art.flip) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(art.image as CanvasImageSource, 0, 0, width, height);
  ctx.restore();
  return true;
}

/** ทดสอบเท่านั้น: ทำให้ภาพปลอมนับเป็นภาพคุย V81 */
export function markLitePortraitForTest(image: object): void {
  litePortraits.add(image);
}
