/**
 * (G5.91 แชมป์ 25 ธ.ค. 2026) ข้อความใหญ่กลางจอหลังเปลี่ยนอาชีพ: "เปลี่ยนอาชีพสำเร็จ" กับชื่ออาชีพ (ชื่อเดียวกับหน้าเส้นทางอาชีพ)
 * ตัวเราเท่านั้น · ขึ้นตอนแสงสว่างสุด (สลับชุด) จางใน CLASS_FX.titleS วินาที · ไม่รับเมาส์ ไม่บังการกดเล่น
 * ชั้น DOM แยก (ไม่แตะ HUD ของทีม E) · ความทึบจาก titleAlpha ทุกเฟรม
 * พื้นมืดนุ่มคลุมครบทั้งสามบรรทัด: อ่านออกแม้มีป้ายชื่อมอนอยู่ข้างหลัง (ในแมพ) ขอบจางหมดก่อนขอบกล่อง
 * วางใต้เท้าตัวเรา (ตัวเราอยู่กลางจอเสมอ): ไม่ทับลำแสง ตัวละคร ป้ายชื่อ และจบก่อนแถบลัด · ขนาดตามความสูงจอ
 */
import { titleAlpha, type JobKey } from "../../logic/class-change.ts";

const STYLE = `
.cct-host{position:absolute;left:0;right:0;top:50.5%;display:flex;flex-direction:column;align-items:center;pointer-events:none;z-index:40;opacity:0;
  font-family:Prompt,Tahoma,sans-serif;text-align:center;user-select:none;padding:5.1vh 0 5.5vh;
  background:radial-gradient(ellipse 27% 50% at 50% 50%,rgba(20,12,4,.74) 0%,rgba(20,12,4,.7) 55%,rgba(20,12,4,.34) 78%,rgba(20,12,4,0) 100%)}
.cct-host small{font-size:clamp(15px,3.1vh,32px);line-height:1.4;font-weight:600;color:#fff4d4;letter-spacing:.06em;text-shadow:0 2px 0 #3b2412,0 0 12px rgba(0,0,0,.55)}
.cct-host b{font-size:clamp(34px,8.3vh,84px);line-height:1.32;padding:0 .2em;font-weight:800;letter-spacing:.02em;
  background:linear-gradient(#fffef1 0%,#fff0a0 52%,#ffbb45 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 3px 0 #4a2a10) drop-shadow(0 0 16px rgba(255,214,120,.7))}
.cct-host i{font-style:normal;font-size:clamp(13px,2.5vh,26px);line-height:1.3;font-weight:600;color:#ffe7b0;letter-spacing:.18em;text-shadow:0 2px 0 #3b2412,0 0 6px #1a0f05,0 0 12px #1a0f05}
.cct-host.archer b{background:linear-gradient(#f4ffe8 0%,#c8ff9e 52%,#5fc56a 100%);-webkit-background-clip:text;background-clip:text;
  filter:drop-shadow(0 3px 0 #1d3d16) drop-shadow(0 0 16px rgba(150,255,140,.6))}
.cct-host.mage b{background:linear-gradient(#f3f3ff 0%,#c9c8ff 52%,#8a8cff 100%);-webkit-background-clip:text;background-clip:text;
  filter:drop-shadow(0 3px 0 #23204a) drop-shadow(0 0 16px rgba(170,170,255,.65))}
`;

/** ชื่อไทยเมื่อข้อมูลหน้าเส้นทางอาชีพยังมีแค่ชื่ออังกฤษ (Mage ยังไม่มีข้อมูลสาย · ชื่อตามที่หัวหน้าให้ใน G5.91) */
const THAI_FALLBACK: Partial<Record<JobKey, string>> = { mage: "นักเวท", assassin: "นักฆ่า" };

export class ClassChangeTitle {
  private readonly host: HTMLDivElement;
  private shownAt: number | undefined;

  constructor(parent: HTMLElement) {
    if (!document.getElementById("cct-style")) {
      const s = document.createElement("style");
      s.id = "cct-style";
      s.textContent = STYLE;
      document.head.appendChild(s);
    }
    this.host = document.createElement("div");
    this.host.className = "cct-host";
    this.host.hidden = true;
    this.host.setAttribute("aria-live", "polite");
    parent.appendChild(this.host);
  }

  /** เริ่มแสดง (เวลาเดียวกับ now ใน frame) · name = ชื่ออาชีพ · english = ชื่ออังกฤษ (ซ้ำกับ name = ไม่แสดง) */
  show(job: JobKey, name: string, english: string, now: number): void {
    if (name === english && THAI_FALLBACK[job]) name = THAI_FALLBACK[job];
    this.host.className = `cct-host ${job}`;
    this.host.replaceChildren();
    const top = document.createElement("small");
    top.textContent = "เปลี่ยนอาชีพสำเร็จ";
    const big = document.createElement("b");
    big.textContent = name;
    this.host.append(top, big);
    if (english && english !== name) {
      const en = document.createElement("i");
      en.textContent = english.toUpperCase();
      this.host.append(en);
    }
    this.shownAt = now;
    this.host.hidden = false;
    this.frame(now);
  }

  /** ทุกเฟรม: ความทึบตามเวลา · หมดเวลา = ซ่อน */
  frame(now: number): void {
    if (this.shownAt === undefined) return;
    const a = titleAlpha(now - this.shownAt);
    if (a <= 0 && now - this.shownAt > 0) {
      this.shownAt = undefined;
      this.host.hidden = true;
      this.host.style.opacity = "0";
      return;
    }
    this.host.style.opacity = a.toFixed(3);
    this.host.style.transform = `scale(${(1 + 0.08 * (1 - Math.min(1, (now - this.shownAt) / 0.3))).toFixed(3)})`;
  }

  get visible(): boolean {
    return this.shownAt !== undefined;
  }

  destroy(): void {
    this.host.remove();
  }
}
