// (G15.79 · แชมป์ 2 ม.ค. 2027 · เจ้าของสั่งทำเกม 2 ภาษา) ภาษาของหน้าที่เปิดอยู่ และการสลับภาษา
// หน้าไทยกับหน้าอังกฤษเป็นคนละไฟล์ (packages/client/i18n/README.md) เซิร์ฟเวอร์เลือกหน้าจากคุกกี้ สลับ = ตั้งคุกกี้แล้วโหลดหน้าใหม่
export type Language = "th" | "en";
declare const __UPCLASS_LANG__: Language | undefined;
export const LANGUAGE: Language = typeof __UPCLASS_LANG__ === "string" ? __UPCLASS_LANG__ : "th";
/** เปิดให้เลือกสองภาษาไหม (สวิตช์ตอน build UPCLASS_ENGLISH=1) · ปิด = ไม่มีปุ่ม ไม่ตั้งคุกกี้ หน้าไทยเหมือนเดิม */
export const TWO_LANGUAGES: boolean = LANGUAGE === "en" || process.env.UPCLASS_ENGLISH === "1";
/** ชื่อภาษาเขียนด้วยภาษานั้นเอง ไม่แปล */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = { th: "\u0E44\u0E17\u0E22", en: "English" };
export const LANGUAGE_COOKIE = "upclass_lang";

/** คุกกี้ภาษา: picked = ผู้เล่นกดเลือกเอง · ไม่เคยตั้ง = undefined */
export function readLanguage(cookie: string): { language: Language; picked: boolean } | undefined {
  const value = cookie.split(";").map((p) => p.trim()).find((p) => p.startsWith(LANGUAGE_COOKIE + "="))?.slice(LANGUAGE_COOKIE.length + 1);
  const m = /^(th|en)(\.auto)?$/.exec(value ?? "");
  return m ? { language: m[1] as Language, picked: !m[2] } : undefined;
}

/**
 * ครั้งแรกที่เข้ามา: เบราว์เซอร์มีภาษาไทย หรืออยู่เวลาไทย = ไทย · นอกนั้น = อังกฤษ
 * คนไทยจำนวนมากใช้เครื่องภาษาอังกฤษ จึงดูเขตเวลาด้วย · ตั้งเครื่องเป็นภาษาอื่นที่ไม่ใช่อังกฤษ = อังกฤษแม้อยู่เวลาไทย
 */
export function guessLanguage(languages: readonly string[], timeZone: string | undefined): Language {
  const base = languages.map((l) => l.toLowerCase().split(/[-_]/)).filter((p) => p[0]);
  if (!base.length || base.some((p) => p[0] === "th" || p.includes("th"))) return "th";
  return timeZone === "Asia/Bangkok" && base.every((p) => p[0] === "en") ? "th" : "en";
}

function writeLanguage(language: Language, picked: boolean): void {
  document.cookie = `${LANGUAGE_COOKIE}=${language}${picked ? "" : ".auto"}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
}

/** ผู้เล่นกดเลือกภาษา */
export function chooseLanguage(language: Language): void {
  writeLanguage(language, true);
  if (language !== LANGUAGE) location.reload();
}

/**
 * เรียกตอนหน้าเริ่ม: ยังไม่เคยตั้งภาษา → เดาแล้วจำไว้ · true = กำลังโหลดหน้าใหม่ในอีกภาษา
 * เซิร์ฟเวอร์ที่ไม่มีหน้าอังกฤษ (ตอนพัฒนา) ส่งหน้าไทยกลับมา คุกกี้มีแล้วจึงไม่วนโหลดซ้ำ
 */
export function startLanguage(): boolean {
  if (!TWO_LANGUAGES || readLanguage(document.cookie)) return false;
  // เคยกด EN ในหน้าเลือกตัวละครเดิม = เลือกอังกฤษไว้แล้ว
  const language = localStorage.getItem(ENTRY_KEY) === "en" ? "en" : guessLanguage(navigator.languages ?? [navigator.language], Intl.DateTimeFormat().resolvedOptions().timeZone);
  writeLanguage(language, false);
  if (!readLanguage(document.cookie) || language === LANGUAGE) return false;
  location.reload();
  return true;
}

/** ภาษาที่บัญชีจำไว้ (shared/player-settings.ts language) */
export const ACCOUNT_LANGUAGE_KEY = "upclass.language";

/**
 * หลังได้การตั้งค่าของบัญชี: เครื่องนี้กดเลือกเอง = จำให้บัญชี · เครื่องนี้ยังเดาอยู่ = ใช้ภาษาที่บัญชีเลือกไว้
 */
export function followLanguage(store: Pick<Storage, "getItem" | "setItem">, here = readLanguage(document.cookie), open = TWO_LANGUAGES): void {
  if (!open) return;
  const kept = store.getItem(ACCOUNT_LANGUAGE_KEY), account = kept === '"en"' ? "en" : kept === '"th"' ? "th" : undefined;
  if (here?.picked) {
    if (account !== here.language) store.setItem(ACCOUNT_LANGUAGE_KEY, JSON.stringify(here.language));
  } else if (account && account !== LANGUAGE) chooseLanguage(account);
}

/** (G1.27) ปุ่ม ไทย | EN เดิมของหน้าเลือกตัวละครจำไว้เฉพาะหน้านั้น */
const ENTRY_KEY = "upclass.entry.language";
const online = TWO_LANGUAGES && import.meta.env?.PROD === true;

/** หน้าเลือกตัวละครเป็นภาษาอังกฤษไหม */
export function entryEnglish(): boolean {
  return online ? LANGUAGE === "en" : LANGUAGE === "en" || localStorage.getItem(ENTRY_KEY) === "en";
}

/** กดเลือกภาษาในหน้าเลือกตัวละคร · true = ทั้งเกมเปลี่ยนภาษาและกำลังโหลดหน้าใหม่ */
export function chooseEntryLanguage(language: Language): boolean {
  localStorage.setItem(ENTRY_KEY, language);
  if (!online) return false;
  chooseLanguage(language);
  return language !== LANGUAGE;
}
