import { jobNameOf } from "@upclass/shared/avatar.ts";
import type { SparFighter, SparState } from "@upclass/shared/sparring.ts";
import { sparClock, sparLeave, sparTone, sparWhy, type SparTone } from "../logic/spar-result.ts";
import { portraitInto } from "./class-portrait.ts";
import { el, keepFromGame } from "./town-panels.ts";
import "./sparring.css";

const TITLE: Record<SparTone, string> = { win: "ชนะ!", lose: "แพ้", draw: "เสมอ" };
const GAIN_MS = 900;
const LEAVE_MS = 220;

function side(parent: HTMLElement, rival: boolean, avatar: string | undefined) {
  const box = el("div", rival ? "spar-side spar-rival" : "spar-side", parent);
  // (G11.61) ภาพตัวจริงและชื่ออาชีพของทั้งสองฝ่าย
  portraitInto(el("div", "spar-face", box), avatar);
  const wrap = el("div", "spar-life", box);
  const row = el("div", "spar-name", wrap);
  const name = el("b", "", row),
    // (G11.97) โล่ที่เหลือ และเลือดที่เพิ่งฟื้น
    guard = el("i", "spar-guard", row),
    value = el("span", "", row);
  const track = el("div", "spar-track", wrap);
  const fill = el("div", "", track);
  const gain = el("em", "spar-gain", wrap);
  const job = jobNameOf(avatar);
  if (job) el("small", "spar-job", wrap).textContent = job;
  let last: number | undefined,
    healed = 0,
    until = 0;
  return (title: string, f: SparFighter, shield: number) => {
    if (name.textContent !== title) name.textContent = title;
    const mark = shield ? "โล่ " + shield : "";
    if (guard.textContent !== mark) {
      guard.textContent = mark;
      track.style.setProperty("--guard", Math.min(100, (100 * shield) / f.maxHp) + "%");
    }
    const at = performance.now();
    if (last !== undefined && f.hp > last) {
      // ฟื้นถี่ ๆ รวมเป็นเลขเดียว
      healed = (at < until ? healed : 0) + f.hp - last;
      until = at + GAIN_MS;
      gain.textContent = "+" + Math.round(healed);
      gain.classList.remove("on");
      void gain.offsetWidth;
      gain.classList.add("on");
    } else if (healed && at >= until) {
      healed = 0;
      gain.classList.remove("on");
    }
    last = f.hp;
    const label = f.hp + " / " + f.maxHp;
    if (value.textContent === label) return;
    value.textContent = label;
    fill.style.width = (100 * f.hp) / f.maxHp + "%";
  };
}

/** No modal or key capture. The normal map, character and hotbar stay live. */
export class Sparring {
  private root: HTMLElement;
  private clock: HTMLElement;
  private count: HTMLElement;
  private quit: HTMLElement;
  private own: ReturnType<typeof side>;
  private rival: ReturnType<typeof side>;
  private card: HTMLElement | undefined;
  private timer: number | undefined;
  /** avatars = [เรา, คู่ประลอง] */
  constructor(private parent: HTMLElement, surrender: () => void, private avatars?: [string, string]) {
    const root = (this.root = el("div", "spar-ring", parent));
    const strip = el("div", "spar-strip", root);
    this.own = side(strip, false, avatars?.[0]);
    this.clock = el("b", "spar-clock", strip);
    this.rival = side(strip, true, avatars?.[1]);
    const foot = el("div", "spar-foot", root);
    el("span", "", foot).textContent = "ประลอง 1v1  ·  รัศมี 15 ม.";
    const quit = (this.quit = el("button", "", foot));
    quit.textContent = "ยอมแพ้";
    quit.dataset.spar = "leave";
    quit.type = "button";
    keepFromGame(quit);
    quit.onclick = surrender;
    this.count = el("div", "spar-count", root);
  }
  /** คืน true ครั้งเดียว ตอนป้ายผลเพิ่งขึ้น */
  update(s: SparState, me: 0 | 1, names: [string, string], now: number, shieldOf?: (sid: string) => number): boolean {
    const other = me === 0 ? 1 : 0;
    this.own(names[me], s.fighters[me], shieldOf?.(s.fighters[me].sid) ?? 0);
    this.rival(names[other], s.fighters[other], shieldOf?.(s.fighters[other].sid) ?? 0);
    const tone = sparTone(s.winner, me);
    const time = sparClock(s, tone ? (s.done ?? now) : now);
    if (this.clock.textContent !== time) this.clock.textContent = time;
    const count = tone ? "" : now < s.start ? "เตรียมพร้อม  " + Math.ceil((s.start - now) / 1000) : now < s.start + 700 ? "เริ่ม!" : "";
    if (this.count.textContent !== count) this.count.textContent = count;
    this.root.dataset.ready = String(now >= s.start);
    if (!tone || this.card) return false;
    this.quit.hidden = true;
    this.showResult(tone, tone === "win" ? 0 : 1, [names[me], names[other]], sparWhy(s.by, tone), s.done ?? now, now);
    return true;
  }
  /** (G11.99) ป้ายผล · ฉากและวงประลองยังอยู่ข้างหลัง ไม่รับคลิก */
  private showResult(tone: SparTone, winner: 0 | 1, names: [string, string], why: string, done: number, now: number) {
    const slot = (this.card = el("div", "spar-result", this.parent));
    slot.dataset.tone = tone;
    slot.setAttribute("role", "status");
    const card = el("div", "spar-card", slot);
    el("strong", "spar-title", card).textContent = TITLE[tone];
    const who = el("div", "spar-who", card);
    const people: (0 | 1)[] = tone === "draw" ? [0, 1] : [winner];
    for (const i of people) {
      const one = el("div", "spar-one", who);
      portraitInto(el("div", "spar-face", one), this.avatars?.[i]);
      const text = el("div", "spar-text", one);
      if (tone !== "draw") el("small", "", text).textContent = ["ผู้ชนะ", why].filter(Boolean).join(" · ");
      el("b", "", text).textContent = names[i];
      const job = jobNameOf(this.avatars?.[i]);
      if (job) el("small", "", text).textContent = job;
    }
    const back = el("div", "spar-back", card);
    el("span", "", back).textContent = "กลับฉากปกติใน";
    const left = el("b", "", back);
    // นับต่อเองระหว่างข้อความจากเซิร์ฟเวอร์ โดยอิงเวลาเซิร์ฟเวอร์ตอนได้ผล
    const ahead = now - performance.now();
    const tick = () => {
      const n = String(sparLeave(done, performance.now() + ahead));
      if (left.textContent === n) return;
      left.textContent = n;
      // ขอบล่างของป้ายจริง: จอมือถือแนวนอนวางข้อความแจ้งต่อจากป้าย (mobile.css)
      document.documentElement.style.setProperty("--spar-end", Math.ceil(card.getBoundingClientRect().bottom) + "px");
    };
    tick();
    this.timer = window.setInterval(tick, 100);
  }
  /** soft = จบตามปกติ: จางออกสั้น ๆ */
  destroy(soft = false) {
    window.clearInterval(this.timer);
    const parts = [this.root, this.card].filter((n) => n !== undefined);
    if (!soft || !this.card) return parts.forEach((n) => n.remove());
    for (const n of parts) n.classList.add("spar-leave");
    window.setTimeout(() => parts.forEach((n) => n.remove()), LEAVE_MS);
  }
}
