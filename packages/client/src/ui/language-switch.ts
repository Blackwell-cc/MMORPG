// (G15.79 · แชมป์ 2 ม.ค. 2027 · เจ้าของสั่งทำเกม 2 ภาษา) ปุ่มเลือกภาษา ไทย | English
// ใช้ที่หน้าเข้าสู่ระบบและหน้าตั้งค่า · หน้าเลือกตัวละครมีปุ่ม ไทย | EN อยู่แล้ว (character-stages.ts) ใช้ chooseLanguage ตัวเดียวกัน
import { chooseLanguage, LANGUAGE, LANGUAGE_NAMES, type Language } from "../logic/language.ts";
import "./language-switch.css";

export function languageSwitch(host: HTMLElement, cls = ""): HTMLElement {
  const box = document.createElement("div");
  box.className = `lang-switch ${cls}`.trim();
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "ภาษา");
  for (const language of ["th", "en"] as const satisfies readonly Language[]) {
    const b = document.createElement("button");
    b.type = "button";
    b.lang = language;
    b.dataset.language = language;
    b.textContent = LANGUAGE_NAMES[language];
    b.setAttribute("aria-pressed", String(language === LANGUAGE));
    b.onclick = () => chooseLanguage(language);
    box.append(b);
  }
  host.append(box);
  return box;
}
