import { jobNameOf } from "@upclass/shared/avatar.ts";
import type { SparState } from "@upclass/shared/sparring.ts";
import { portraitInto } from "./class-portrait.ts";
import { el, keepFromGame } from "./town-panels.ts";
import "./sparring.css";

function side(parent: HTMLElement, rival: boolean, avatar: string | undefined) {
  const box = el("div", rival ? "spar-side spar-rival" : "spar-side", parent);
  // (G11.61) ภาพตัวจริงและชื่ออาชีพของทั้งสองฝ่าย
  portraitInto(el("div", "spar-face", box), avatar);
  const wrap = el("div", "spar-life", box);
  const row = el("div", "spar-name", wrap);
  const name = el("b", "", row),
    value = el("span", "", row);
  const fill = el("div", "", el("div", "spar-track", wrap));
  const job = jobNameOf(avatar);
  if (job) el("small", "spar-job", wrap).textContent = job;
  return (title: string, hp: number, max: number) => {
    if (name.textContent !== title) name.textContent = title;
    const label = hp + " / " + max;
    if (value.textContent === label) return;
    value.textContent = label;
    fill.style.width = (100 * hp) / max + "%";
  };
}

/** No modal or key capture. The normal map, character and hotbar stay live. */
export class Sparring {
  private root: HTMLElement;
  private clock: HTMLElement;
  private count: HTMLElement;
  private own: ReturnType<typeof side>;
  private rival: ReturnType<typeof side>;
  /** avatars = [เรา, คู่ประลอง] */
  constructor(parent: HTMLElement, surrender: () => void, avatars?: [string, string]) {
    const root = (this.root = el("div", "spar-ring", parent));
    const strip = el("div", "spar-strip", root);
    this.own = side(strip, false, avatars?.[0]);
    this.clock = el("b", "spar-clock", strip);
    this.rival = side(strip, true, avatars?.[1]);
    const foot = el("div", "spar-foot", root);
    el("span", "", foot).textContent = "ประลอง 1v1  ·  รัศมี 15 ม.";
    const quit = el("button", "", foot);
    quit.textContent = "ยอมแพ้";
    quit.dataset.spar = "leave";
    quit.type = "button";
    keepFromGame(quit);
    quit.onclick = surrender;
    this.count = el("div", "spar-count", root);
  }
  update(s: SparState, me: 0 | 1, names: [string, string], now: number) {
    const other = me === 0 ? 1 : 0;
    const a = s.fighters[me],
      b = s.fighters[other];
    this.own(names[me], a.hp, a.maxHp);
    this.rival(names[other], b.hp, b.maxHp);
    const left = Math.max(0, Math.ceil((s.end - Math.max(now, s.start)) / 1000));
    const time = left === 60 ? "1:00" : "0:" + String(left).padStart(2, "0");
    if (this.clock.textContent !== time) this.clock.textContent = time;
    const count = now < s.start ? "เตรียมพร้อม  " + Math.ceil((s.start - now) / 1000) : now < s.start + 700 ? "เริ่ม!" : "";
    if (this.count.textContent !== count) this.count.textContent = count;
    this.root.dataset.ready = String(now >= s.start);
  }
  destroy() {
    this.root.remove();
  }
}
