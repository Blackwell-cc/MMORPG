// (G17.34 แชมป์ ทีม E 24 ธ.ค. 2026) ไฟล์บอกรุ่นล่าสุดที่เปิดออนไลน์ สำหรับ tools/open-online.cmd (ดับเบิลคลิกเปิดเกมเอง)
// beta-update เขียนหลัง go / start ผ่าน (และ remember ตอนจดรุ่นที่เปิดอยู่ครั้งแรก) · open-online อ่านอย่างเดียว
// อยู่นอกคลัง (ค่าตั้งต้น %USERPROFILE%\.upclass\online-state.json ไม่ใช่ AppData: โปรแกรมผู้ช่วยกับ Explorer เห็นไฟล์เดียวกัน)
// เก็บแค่ รุ่น โฟลเดอร์ ที่อยู่ไฟล์ค่าตั้ง สวิตช์ พอร์ต · ไม่มีรหัสเชิญ รหัสลับ หรือลิงก์ (ลิงก์ = ชื่อค่าตั้งอย่างเดียวใน origins)
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export const STATE_KIND = "upclass-online-state";
export const STATE_V = 1;
/** ค่าตั้งที่ต้องเป็นลิงก์ที่เปิดอยู่: open-online ใส่ลิงก์ใหม่ให้ทุกครั้ง (ไฟล์เก็บแค่ชื่อ) */
export const ORIGIN_SETTINGS = ["UPCLASS_PUBLIC_ORIGIN", "UPCLASS_ACCOUNT_ORIGIN"];
const SECRET_NAME = /INVITE|SECRET|TOKEN|PASS|KEY|CODE/;
// Map Pass is a public on/off feature flag, never a password.
const PUBLIC_BOOLEAN_FLAGS = new Set(["UPCLASS_WINTERSTORM_PASS"]);

export function defaultStateFile(env = process.env) {
  return env.UPCLASS_ONLINE_STATE || join(homedir(), ".upclass", "online-state.json");
}

/**
 * ค่าที่จะเขียนจากผลของ beta-update · คืน { state } หรือ { problem } (ไม่เขียน)
 * sets = --set ทั้งหมด: ชื่อใน ORIGIN_SETTINGS เก็บแค่ชื่อ · ค่าที่เป็นลิงก์หรือชื่อแบบรหัสลับ = ไม่เขียนทั้งไฟล์
 */
export function stateFrom({ version, folder, env, sets = {}, tmp, port, tunnelMetrics, by, at = new Date() }) {
  const keep = {};
  const origins = [];
  for (const [name, value] of Object.entries(sets)) {
    if (ORIGIN_SETTINGS.includes(name)) origins.push(name);
    else if (SECRET_NAME.test(name) && !(PUBLIC_BOOLEAN_FLAGS.has(name) && /^[01]$/.test(String(value)))) return { problem: `--set ${name} ดูเป็นรหัสลับ ไม่จดลงไฟล์` };
    else if (/:\/\//.test(String(value))) return { problem: `--set ${name} เป็นลิงก์ ไม่จดลงไฟล์ (ลิงก์จดได้แค่ ${ORIGIN_SETTINGS.join(" ")})` };
    else keep[name] = String(value);
  }
  if (!version || version === "dev" || /-dirty$/.test(version)) return { problem: `รุ่น ${version ?? "?"} ไม่ใช่รุ่นที่ build จาก commit` };
  return {
    state: { kind: STATE_KIND, v: STATE_V, writtenAt: at.toISOString(), writtenBy: by, version, folder, env, sets: keep, origins: origins.sort(), tmp, port, tunnelMetrics },
  };
}

/** ตรวจรูปไฟล์ (อ่านจากดิสก์ = ข้อมูลภายนอก) · คืน { state } หรือ { problem } */
export function checkState(raw) {
  const s = raw && typeof raw === "object" ? raw : null;
  if (!s || s.kind !== STATE_KIND || s.v !== STATE_V) return { problem: "ไฟล์รุ่นล่าสุดไม่ใช่รูปแบบที่รู้จัก" };
  const str = (k) => typeof s[k] === "string" && s[k].length > 0;
  for (const k of ["version", "folder", "env", "tmp", "tunnelMetrics"]) if (!str(k)) return { problem: `ไฟล์รุ่นล่าสุดไม่มี ${k}` };
  if (!Number.isInteger(s.port) || s.port <= 0 || s.port > 65535) return { problem: "ไฟล์รุ่นล่าสุดไม่มีพอร์ต" };
  if (!/^127\.0\.0\.1:\d+$/.test(s.tunnelMetrics)) return { problem: `ตัววัดลิงก์ ${s.tunnelMetrics} ต้องเป็น 127.0.0.1:<พอร์ต>` };
  if (!s.sets || typeof s.sets !== "object" || Array.isArray(s.sets)) return { problem: "ไฟล์รุ่นล่าสุดไม่มีสวิตช์" };
  for (const [k, v] of Object.entries(s.sets)) {
    if (!/^UPCLASS_[A-Z0-9_]+$/.test(k) || typeof v !== "string" || !/^[A-Za-z0-9_.,:/\\-]*$/.test(v) || /:\/\//.test(v)) return { problem: `สวิตช์ ${k} ในไฟล์รุ่นล่าสุดใช้ไม่ได้` };
  }
  if (!Array.isArray(s.origins) || s.origins.some((o) => !ORIGIN_SETTINGS.includes(o))) return { problem: "ไฟล์รุ่นล่าสุดมีชื่อค่าลิงก์ที่ไม่รู้จัก" };
  return { state: s };
}

export function readState(file) {
  if (!existsSync(file)) return { problem: "ยังไม่มีไฟล์บอกรุ่นล่าสุด", missing: true };
  try {
    return checkState(JSON.parse(readFileSync(file, "utf8")));
  } catch {
    return { problem: "อ่านไฟล์รุ่นล่าสุดไม่ได้" };
  }
}

/** เขียนทั้งไฟล์ครั้งเดียว (ไฟล์ชั่วคราวแล้วเปลี่ยนชื่อ: ไฟล์ไม่ขาดครึ่ง) */
/**
 * (G17.38) ค่าตั้งเสริมตอนถอยกลับ: ชุดที่จดไว้ตอนเปิดรุ่นเดิม + ที่อยู่ลิงก์ของรอบนี้
 * ไฟล์ที่จดเป็นรุ่นอื่นหรืออ่านไม่ได้ = ใช้ชุดเดียวกับรุ่นใหม่ (ดีกว่าไม่ใส่: แมพจะหายและด่านเข้าสู่ระบบไม่รับลิงก์)
 */
export function rollbackSets(remembered, oldVersion, sets) {
  const state = remembered?.state;
  if (state?.version !== oldVersion) return { ...sets };
  const links = ORIGIN_SETTINGS.filter((name) => name in sets).map((name) => [name, sets[name]]);
  return { ...state.sets, ...Object.fromEntries(links) };
}

const QUICK_LINK = /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/;
/**
 * (G17.41) ที่อยู่เว็บที่ต้องแก้ให้ตรงลิงก์ที่เปิดอยู่ · ไฟล์ค่าตั้งหรือ --set เป็นลิงก์ชั่วคราวเก่า = หน้าเว็บเปิดได้แต่เข้าสู่ระบบไม่ได้ (403)
 * แตะเฉพาะลิงก์ชั่วคราวของ Cloudflare · เว็บถาวรหรือที่อยู่ในเครื่องไม่แตะ · ไม่มีลิงก์ = ไม่แก้
 */
export function liveOrigins(fileEnv, sets, hostname) {
  const link = `https://${hostname}`;
  if (!hostname || !QUICK_LINK.test(link)) return {};
  const wrong = ORIGIN_SETTINGS.filter((name) => {
    const value = String(sets[name] ?? fileEnv[name] ?? "").trim().replace(/\/$/, "");
    return QUICK_LINK.test(value) && value !== link;
  });
  return Object.fromEntries(wrong.map((name) => [name, link]));
}

/** (G17.61) ชื่อเว็บถาวรจากค่าตั้ง (https ที่ไม่ใช่ลิงก์ชั่วคราวหรือในเครื่อง) · ยังไม่มี = undefined */
export function siteHost(fileEnv, sets = {}) {
  const value = String(sets.UPCLASS_PUBLIC_ORIGIN ?? fileEnv.UPCLASS_PUBLIC_ORIGIN ?? "").trim().replace(/\/$/, "");
  const host = /^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/.exec(value)?.[1];
  return host && !QUICK_LINK.test(value) && !/^127\./.test(host) ? host : undefined;
}

export function writeState(file, state) {
  mkdirSync(dirname(file), { recursive: true });
  const part = `${file}.part`;
  writeFileSync(part, `${JSON.stringify(state, null, 2)}\n`);
  renameSync(part, file);
}
