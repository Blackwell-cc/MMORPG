// (G17.2 G17.6 แชมป์ ทีม F 16 ธ.ค. 2026) หน้าใส่รหัสเชิญ (ก่อนเปิดเกมและก่อนหน้าตั้งชื่อ) และป้าย "BETA · กำลังพัฒนา"
// ไม่มีภาพที่อนุมัติสำหรับเรื่องนี้: ใช้สี ตัวอักษร และกรอบแบบหน้าตั้งชื่อ (สไตล์ HUD เดิม) ไม่เพิ่มภาพใหม่
// ขอภาพจริงจาก Codex ภายหลัง (ดูรายการใน docs/beta-deploy.md หัวข้อ "ภาพที่ขอ")
// หน้าใส่รหัสขึ้นเฉพาะเมื่อเซิร์ฟเวอร์บอกว่าต้องใช้รหัส · ป้ายมุมจอแสดงในไฟล์ build จริง (หรือ ?beta=1 ตอนพัฒนา)
import { INVITE_TEXT, normalizeInviteCode } from "@upclass/shared/beta.ts";
import { BETA_TEXT, checkInviteCode, fetchBetaInfo, forgetInviteCode, loadInviteCode, saveInviteCode } from "../logic/invite-code.ts";

/**
 * ด่านรหัสเชิญ: คืนรหัสที่ใช้เข้าห้อง (ไม่ต้องใช้ = undefined)
 * - ถามเซิร์ฟเวอร์ไม่ได้: ใช้รหัสที่จำไว้ (ถ้ามี) แล้วให้เซิร์ฟเวอร์ตัดสินตอนเข้าห้อง
 * - รหัสที่จำไว้ยังใช้ได้: ไม่ต้องถามซ้ำ · ใช้ไม่ได้แล้ว: ลบทิ้งแล้วขึ้นหน้าใส่รหัสพร้อมเหตุ
 */
export async function runBetaGate(base: string, host: HTMLElement = document.body): Promise<string | undefined> {
  const info = await fetchBetaInfo(base);
  const stored = loadInviteCode();
  if (!info) return stored || undefined;
  if (!info.inviteRequired) return undefined;
  let reason = "";
  if (stored) {
    const r = await checkInviteCode(base, stored);
    if (!r || r.ok) return stored;
    forgetInviteCode();
    reason = r.message;
  }
  return askForCode(base, host, reason);
}

function askForCode(base: string, host: HTMLElement, firstError: string): Promise<string> {
  ensureStyle();
  const root = document.createElement("div");
  root.className = "bg-root";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-labelledby", "bg-heading");
  root.innerHTML = `<form class="bg-panel" novalidate>
<header><span class="bg-title">${BETA_TEXT.title}</span><span class="bg-badge">${BETA_TEXT.tag}</span></header>
<h1 id="bg-heading">${BETA_TEXT.heading}</h1>
<p class="bg-reset">${BETA_TEXT.reset}</p>
<label for="bg-input">${BETA_TEXT.label}</label>
<input id="bg-input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" maxlength="80" placeholder="${BETA_TEXT.placeholder}" aria-describedby="bg-error">
<p id="bg-error" class="bg-error" role="alert"></p>
<button type="submit" class="bg-submit">${BETA_TEXT.submit}</button>
</form>`;
  host.appendChild(root);
  const form = root.querySelector("form")!;
  const input = root.querySelector("input")!;
  const error = root.querySelector(".bg-error")!;
  const submit = root.querySelector("button")!;
  error.textContent = firstError;
  input.focus();
  return new Promise((done) => {
    let busy = false;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (busy) return;
      const code = normalizeInviteCode(input.value);
      if (!code) {
        error.textContent = "พิมพ์รหัสเชิญก่อน";
        input.focus();
        return;
      }
      busy = true;
      submit.disabled = true;
      submit.textContent = BETA_TEXT.checking;
      error.textContent = "";
      void checkInviteCode(base, code).then((r) => {
        busy = false;
        submit.disabled = false;
        submit.textContent = BETA_TEXT.submit;
        if (r?.ok) {
          saveInviteCode(code);
          root.remove();
          done(code);
          return;
        }
        error.textContent = r ? INVITE_TEXT[r.reason] ?? r.message : BETA_TEXT.offline; // (G15.81) คำของหน้านี้เอง ได้ภาษาที่เลือก
        input.focus();
        input.select();
      });
    });
  });
}

/** ป้ายเล็กกลางขอบล่าง (ใต้แถบลัด) ไม่รับคลิก จึงไม่บังการเล่น */
export function showBetaTag(host: HTMLElement = document.body): HTMLElement {
  ensureStyle();
  const tag = document.createElement("div");
  tag.className = "bg-tag";
  tag.setAttribute("aria-label", `${BETA_TEXT.tag} · ${BETA_TEXT.reset}`);
  tag.innerHTML = `<b>${BETA_TEXT.tag}</b><span> · ข้อมูลอาจถูกรีเซ็ต</span><i>BETA</i>`; // (G15.58) <i> = ป้ายสั้นบนมือถือ (ui/mobile.css)
  host.appendChild(tag);
  return tag;
}

let styled = false;
function ensureStyle(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement("style");
  s.dataset.upclass = "beta-gate";
  // สีและตัวอักษรเดียวกับหน้าตั้งชื่อ (ui/name-screen.ts แบบ A ของ Codex)
  s.textContent = `
.bg-root{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(ellipse,#132621,#061c20);font:500 17px/1.55 Prompt,Tahoma,sans-serif;color:#37291e}
.bg-root *{box-sizing:border-box}
.bg-panel{width:min(480px,calc(100vw - 32px));background:#fff8e6;border:3px solid #80542b;border-radius:14px;box-shadow:inset 0 0 0 3px #ebc377,0 6px 0 #130e0b59,0 15px 27px #0d151990;padding:20px 26px 24px}
.bg-panel header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:-20px -26px 14px;padding:10px 18px;background:#173e38;border-radius:11px 11px 0 0;color:#ffefc6;text-shadow:0 2px #113030;font-weight:600}
.bg-title{font-size:20px}
.bg-badge{font-size:12px;padding:2px 9px;border-radius:999px;background:#e8ab44;color:#442911;text-shadow:none;white-space:nowrap}
.bg-panel h1{margin:0;font-size:21px;color:#173e38;font-weight:600}
.bg-reset{margin:4px 0 14px;font-size:14px;color:#745337}
.bg-panel label{display:block;font-weight:600;font-size:15px;margin-bottom:6px}
.bg-panel input{width:100%;height:48px;border-radius:10px;background:#fffdf4;border:2px solid #80542b;box-shadow:inset 0 3px 4px #8b501620;padding:0 14px;font:600 20px Prompt,Tahoma,sans-serif;color:#2f261f;letter-spacing:.06em;text-transform:uppercase;outline:0}
.bg-panel input::placeholder{color:#b49a7c;letter-spacing:0;text-transform:none;font-weight:500;font-size:16px}
.bg-panel input:focus{border-color:#2c745e;box-shadow:0 0 0 3px #2c745e40,inset 0 3px 4px #8b501620}
.bg-error{min-height:24px;margin:6px 2px 4px;font-size:14px;color:#a3301f}
.bg-submit{width:100%;height:50px;border-radius:10px;border:2px solid #825325;box-shadow:inset 0 0 0 2px #fff4cd,0 3px 0 #805331;background:linear-gradient(#ffeaa1,#e8ab44);font:600 19px Prompt,Tahoma,sans-serif;color:#442911;cursor:pointer}
.bg-submit:disabled{cursor:progress;filter:saturate(.5);opacity:.8}
.bg-submit:focus-visible{outline:3px solid #2c745e;outline-offset:2px}
.bg-tag{position:fixed;left:50%;bottom:3px;transform:translateX(-50%);z-index:45;pointer-events:none;padding:1px 10px;border-radius:999px;background:#0b1f1ccc;color:#ffefc6;font:500 11px/1.6 Prompt,Tahoma,sans-serif;white-space:nowrap;opacity:.85}
.bg-tag b{color:#ffd27a;font-weight:600}
.bg-tag i{display:none;color:#ffd27a;font-weight:600;font-style:normal}
`;
  document.head.appendChild(s);
}
