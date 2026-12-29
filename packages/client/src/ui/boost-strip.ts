import type { TouchHud } from "../logic/touch-hud.ts";
import { BOOST_KINDS, BOOSTS, type BoostState } from "@upclass/shared/boosts.ts";
import { setPack } from "../logic/bag-room.ts";
import "./boost-strip.css";

function clock(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n, i) => (i ? String(n).padStart(2, "0") : n))
    .join(":");
}

export class BoostStrip {
  private row = document.createElement("div");
  private timer?: ReturnType<typeof setInterval>;
  private claim?: () => void;
  constructor(parent: HTMLElement, top: number) {
    this.row.className = "boost-strip";
    this.row.style.top = top + "px";
    parent.append(this.row);
  }
  touch(layout: TouchHud) {
    const { minimap, buttons, buffDown } = layout;
    const bottom = buffDown ? buttons : minimap;
    this.row.classList.add("boost-touch");
    this.row.classList.toggle("vertical", buffDown);
    this.row.style.top = Math.round(bottom.y + bottom.h + 5) + "px";
    this.row.style.left = Math.round(minimap.x + minimap.w) + "px";
  }
  gift() {
    this.claim?.();
  }
  update(state: BoostState, claim: () => void, refresh: () => void) {
    const start = performance.now();
    clearInterval(this.timer);
    this.row.replaceChildren();
    const button = (label: string, tip: string) => {
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", label);
      const help = document.createElement("span");
      el.onclick = () => el.focus({ preventScroll: true });
      help.textContent = tip;
      el.append(help);
      this.row.append(el);
      return el;
    };
    this.claim = claim;
    if (!state.claimed) {
      const gift = button("รับชุดบัฟ", "รับไอเทมบัฟ 4 ชิ้น ติดตัวละคร รับได้ครั้งเดียว เวลาเริ่มเมื่อกดใช้ในกระเป๋า");
      gift.className = "boost-gift";
      gift.insertAdjacentHTML("afterbegin", '<img src="/art/boosts/base-buff.png" alt="">รับชุดบัฟ');
      gift.onclick = claim;
    }
    const icons = BOOST_KINDS.flatMap((k) => {
      const duration = state.remaining[k] ?? 0;
      if (!duration) return [];
      const { name, effect } = BOOSTS[k];
      const el = button(name, "กำลังใช้ " + name + "\n" + effect);
      el.dataset.boost = k;
      const art = document.createElement("img");
      art.src = "/art/boosts/" + k + "-buff.png";
      art.alt = name;
      const time = document.createElement("b");
      el.prepend(art, time);
      return [{ el, time, k, duration }];
    });
    const tick = () => {
      let pack = false,
        active = false;
      const elapsed = performance.now() - start;
      for (const { el, time, k, duration } of icons) {
        const left = duration - elapsed;
        if (left <= 0) {
          if (el.isConnected) el.remove();
          continue;
        }
        active = true;
        if (k === "pack") pack = true;
        const text =
          this.row.classList.contains("boost-touch") && left > 60000
            ? Math.ceil(left / 60000) + " นาที"
            : left <= 60000
              ? clock(left).slice(-5)
              : clock(left);
        if (time.textContent !== text) time.textContent = text;
      }
      if (setPack(pack)) refresh();
      if (!active) clearInterval(this.timer);
    };
    if (icons.length) this.timer = setInterval(tick, 500);
    tick();
  }
  destroy() {
    clearInterval(this.timer);
    this.row.remove();
    setPack(false);
  }
}
