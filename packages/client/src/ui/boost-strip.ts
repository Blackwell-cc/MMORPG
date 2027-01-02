import { boostTime } from "../logic/buff-time.ts";
import type { TouchHud } from "../logic/touch-hud.ts";
import { BOOST_KINDS, BOOSTS, type BoostState } from "@upclass/shared/boosts.ts";
import { setPack } from "../logic/bag-room.ts";
import { bonusTip } from "../logic/party-bonus.ts";
import { townRestBadge, townRestTip } from "../logic/town-rest.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import "./boost-strip.css";

function clock(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n, i) => (i ? String(n).padStart(2, "0") : n))
    .join(":");
}

export class BoostStrip {
  readonly row = document.createElement("div");
  private giftSlot: HTMLDivElement;
  private timer?: ReturnType<typeof setInterval>;
  private claim?: () => void;
  constructor(parent: HTMLElement, bar?: {parent:HTMLElement;x:number;y:number}) {
    this.row.className = "boost-strip";
    this.giftSlot = bar ? document.createElement("div") : this.row;
    if(bar){
      this.giftSlot.className="boost-strip";
      this.giftSlot.style.top="226px";
      parent.append(this.giftSlot);
      this.row.classList.add("boost-hotbar");
      this.row.style.top=bar.y+"px";
      this.row.style.left=bar.x+"px";
    }
    (bar?.parent ?? parent).append(this.row);
  }
  touch(layout: TouchHud) {
    const at = layout.boosts;
    this.row.classList.add("boost-touch");
    // (G15.59) จอนอนเตี้ยมาก: แถวบนไม่พอ = ซ่อนไว้ก่อน
    this.row.style.display = at ? "" : "none";
    if (!at) return;
    this.row.classList.toggle("vertical", at.down);
    this.row.style.top = Math.round(at.y) + "px";
    this.row.style.left = Math.round(at.right) + "px";
  }
  /** (G11.118) บัฟปาร์ตี้: ไอคอนเดียวท้ายแถว เลข = สมาชิกที่ออนไลน์ · ไม่มีเวลานับถอยหลัง */
  private partyIcon?: HTMLButtonElement;
  private partyOnline = 0;
  party(online: number) {
    if (online === this.partyOnline && this.partyIcon?.parentNode === this.row) return;
    this.partyOnline = online;
    this.partyIcon?.remove();
    const tip = bonusTip(online);
    if (tip) this.partyIcon = this.steady("party", ICON.party, String(online), tip);
  }
  /** (G4.62) พักในเมือง: ไอคอนหัวใจ ไม่มีเวลานับถอยหลัง · 0 = ไม่ได้อยู่ในเมือง */
  private restIcon?: HTMLButtonElement;
  private restMax: [number, number] = [0, 0];
  rest(maxHp: number, maxMp: number) {
    if (this.restMax[0] === maxHp && this.restMax[1] === maxMp && (this.restIcon?.parentNode === this.row || !maxHp)) return;
    this.restMax = [maxHp, maxMp];
    const tip = townRestTip(maxHp, maxMp);
    const help = this.restIcon?.parentNode === this.row && tip ? this.restIcon.querySelector("span") : undefined;
    if (help) {
      // ค่าสูงสุดเปลี่ยน (ใส่ของ ลงแต้ม): เปลี่ยนแค่ตัวเลข กล่องที่เปิดอ่านอยู่ไม่หาย
      help.textContent = tip!;
      this.restIcon!.setAttribute("aria-label", tip!);
      return;
    }
    this.restIcon?.remove();
    if (tip) this.restIcon = this.steady("rest", ICON.heart, townRestBadge, tip);
  }
  /** ไอคอนจากแผ่น HUD ที่อยู่ตลอดเท่าที่เงื่อนไขยังจริง */
  private steady(kind: string, icon: number, badge: string, tip: string) {
    const el = document.createElement("button");
    el.type = "button";
    el.dataset.boost = kind;
    el.setAttribute("aria-label", tip);
    el.onclick = () => el.focus({ preventScroll: true });
    const art = document.createElement("i");
    art.style.backgroundImage = `url(${HUD_ASSETS.icons.url})`;
    art.style.backgroundPosition = iconBackground(icon);
    const count = document.createElement("b"), help = document.createElement("span");
    count.textContent = badge;
    help.textContent = tip;
    el.append(art, count, help);
    this.row.append(el);
    return el;
  }
  gift() {
    this.claim?.();
  }
  update(state: BoostState, claim: () => void, refresh: () => void, openDaily?: () => void) {
    const start = performance.now();
    clearInterval(this.timer);
    this.row.replaceChildren();
    if(this.giftSlot!==this.row)this.giftSlot.replaceChildren();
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
      this.giftSlot.append(gift);
      gift.className = "boost-gift";
      gift.insertAdjacentHTML("afterbegin", '<img src="/art/boosts/base.png?v=137" alt="">รับชุดบัฟ');
      gift.onclick = claim;
    }
    // Mobile hides the desktop reward shortcut, so keep a compact daily reward entry here.
    if (this.giftSlot === this.row && state.daily && openDaily) {
      const daily = button("รางวัลล็อกอินรายวัน", state.daily.claimDay ? "มีรางวัลพร้อมรับ" : "รับรางวัลวันนี้แล้ว");
      daily.className = "boost-daily";
      daily.dataset.ready = String(state.daily.claimDay !== null);
      const art = document.createElement("i");
      art.className = "boost-daily-art";
      art.style.backgroundImage = `url(${HUD_ASSETS.icons.url})`;
      art.style.backgroundPosition = iconBackground(ICON.gift);
      art.setAttribute("aria-hidden", "true");
      daily.prepend(art);
      daily.onclick = openDaily;
    }
    const icons = BOOST_KINDS.flatMap((k) => {
      const duration = state.remaining[k] ?? 0;
      if (!duration) return [];
      const { name, effect } = BOOSTS[k];
      const el = button(name, "กำลังใช้ " + name + "\n" + effect);
      el.dataset.boost = k;
      const art = document.createElement("img");
      art.src = "/art/boosts/" + k + "-buff.png?v=136";
      art.alt = name;
      const time = document.createElement("b");
      el.prepend(art, time);
      return [{ el, time, k, duration, help: el.querySelector("span")!, title:name+"\n"+effect }];
    });
    const tick = () => {
      let pack = false,
        active = false;
      const elapsed = performance.now() - start;
      for (const { el, time, k, duration, help, title } of icons) {
        const left = duration - elapsed;
        if (left <= 0) {
          if (el.isConnected) el.remove();
          continue;
        }
        active = true;
        if (k === "pack") pack = true;
        const text = boostTime(left);
        const detail = title+"\nเหลือ "+clock(left)+" · เฉพาะเวลาออนไลน์";
        if(help.textContent!==detail){
          help.textContent=detail;
          el.setAttribute("aria-label",detail);
          el.dataset.expiring=String(left<=3000);
        }
        if (time.textContent !== text) time.textContent = text;
      }
      if (setPack(pack)) refresh();
      if (!active) clearInterval(this.timer);
    };
    this.party(this.partyOnline);
    this.rest(...this.restMax);
    if (icons.length) this.timer = setInterval(tick, 500);
    tick();
  }
  destroy() {
    clearInterval(this.timer);
    this.giftSlot.remove();
    this.row.remove();
    setPack(false);
  }
}
