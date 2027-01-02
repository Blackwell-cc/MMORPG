import { BATTLE_PASS_LEVELS, BATTLE_PASS_TIERS, BATTLE_PASS_XP, PASS_MISSIONS, type BattlePassAction, type BattlePassState, type PassChoice, type PassReward, type PassTier } from "@upclass/shared/battle-pass.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { BOOST_KINDS, boostId } from "@upclass/shared/boosts.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { itemIcon } from "./item-icon.ts";
import { hoverItem, itemTip } from "./item-hover.ts";
import "./battle-pass-window.css";

const art = (import.meta.env?.BASE_URL ?? "/") + "art/battle-pass/";

function node<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, cls = "", text?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  el.className = cls;
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}

function btn(parent: HTMLElement, cls: string, text: string, click: () => void) {
  const b = node(parent, "button", cls, text);
  b.type = "button";
  b.onclick = click;
  return b;
}

function hudIcon(parent: HTMLElement, index: number) {
  const el = node(parent, "i", "bp-hud-icon");
  el.style.backgroundImage = "url(" + HUD_ASSETS.icons.url + ")";
  el.style.backgroundPosition = iconBackground(index);
  el.setAttribute("aria-hidden", "true");
  return el;
}

function rewardPicture(parent: HTMLElement, reward: PassReward, size: number) {
  if (reward.itemTypeId !== ITEM.giftChest) return itemIcon(reward.itemTypeId, parent, size);
  const image = node(parent, "img", "ui-item bp-reward-chest");
  image.src = art + "milestone-chest.webp";
  image.alt = "";
  image.draggable = false;
  image.style.width = image.style.height = size + "px";
  return image;
}

function rewardIcon(parent: HTMLElement, reward: PassReward, size = 62) {
  const box = node(parent, "div", "bp-item");
  rewardPicture(box, reward, size);
  node(box, "span", "bp-qty", "×" + reward.qty.toLocaleString("en-US"));
  const name = reward.name ?? ITEM_TYPES[reward.itemTypeId]?.name ?? reward.itemTypeId;
  box.tabIndex = 0;
  box.setAttribute("aria-label", name);
  hoverItem(box, () => ({ itemTypeId: reward.itemTypeId, name, qty: reward.qty }));
  box.onfocus = () => itemTip().show(box, { itemTypeId: reward.itemTypeId, name, qty: reward.qty });
  box.onblur = () => itemTip().hide(box);
  return box;
}

function lock(parent: HTMLElement) {
  const icon = node(parent, "i", "bp-lock-icon");
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

const resultText = {
  claimed: "รับรางวัลสำเร็จ",
  mailed: "ส่งรางวัลที่กระเป๋าไม่พอไปทางจดหมายแล้ว",
  "already-claimed": "ไม่มีรางวัลที่ยังรับได้",
  locked: "ยังไม่ถึงเงื่อนไขรับรางวัล",
  "choice-needed": "โปรดเลือกการ์ดที่ต้องการจากรางวัล Lv.15",
  "premium-locked": "Premium จะเปิดในอนาคต",
  unavailable: "ยังรับรางวัลไม่ได้ในตอนนี้",
};
const periodLabel = { daily: "รายวัน", weekly: "รายสัปดาห์", season: "ภารกิจซีซัน" };
const days = (end: number, now: number) => Math.max(0, Math.ceil((end - now) / 86_400_000));
const hours = (end: number, now: number) => Math.max(0, Math.ceil((end - now) / 3_600_000));

// A status poll should not rebuild the reward track while the player is scrolling or reading a tooltip.
function viewKey(state?: BattlePassState): string {
  if (!state) return "";
  const { now, result: _result, ...rest } = state;
  return JSON.stringify([rest, days(state.season?.endAt ?? now, now), hours(state.dailyEndsAt, now), hours(state.weeklyEndsAt, now), hours(state.season?.endAt ?? now, now)]);
}

export class BattlePassWindow {
  private dialog?: HTMLDialogElement;
  private state?: BattlePassState;
  private timer?: ReturnType<typeof setInterval>;
  private scrollObserver?: ResizeObserver;
  private tab: "rewards" | "missions" = "rewards";
  private selected?: PassTier;
  private choice?: PassChoice;
  private pending = false;
  private pendingAt = 0;
  private notice = "";
  private scroll = 0;
  private scrollPitch = 110;
  private activeMilestone = 10;

  constructor(private readonly host: HTMLElement, private readonly send: (action: BattlePassAction) => boolean) {}

  get isOpen() { return !!this.dialog?.open; }

  update(state: BattlePassState) {
    const changed = viewKey(this.state) !== viewKey(state);
    this.state = state;
    if (state.result) {
      this.pending = false;
      this.notice = resultText[state.result.status];
      if (state.result.levels.length) this.selected = undefined;
    }
    if (this.isOpen && (changed || state.result)) this.render();
  }

  open() {
    if (this.isOpen) return;
    this.scroll = 0;
    this.selected = undefined;
    this.choice = undefined;
    this.activeMilestone = Math.min(30, Math.max(10, Math.ceil((this.state?.level ?? 1) / 10) * 10));
    const d = this.dialog = node(this.host, "dialog", "battle-pass");
    d.setAttribute("aria-label", "Battle Pass");
    d.addEventListener("close", () => {
      clearInterval(this.timer);
      this.scrollObserver?.disconnect();
      itemTip().hide();
      d.remove();
      if (this.dialog === d) this.dialog = undefined;
    }, { once: true });
    d.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Escape" && this.selected) {
        e.preventDefault();
        this.selected = undefined;
        this.render();
      }
    });
    d.addEventListener("keyup", e => e.stopPropagation());
    this.render();
    d.showModal();
    if (this.tab === "rewards" && this.state?.level) this.centerLevel(this.state.level);
    this.send({ action: "status" });
    this.timer = setInterval(() => {
      if (this.pending && Date.now() - this.pendingAt > 8000) {
        this.pending = false;
        this.notice = "ลองรับรางวัลอีกครั้ง";
        this.render();
      }
      this.send({ action: "status" });
    }, 2500);
  }

  destroy() {
    clearInterval(this.timer);
    this.scrollObserver?.disconnect();
    this.dialog?.close();
    this.dialog?.remove();
    this.dialog = undefined;
  }

  private claim(action: BattlePassAction) {
    if (this.pending) return;
    this.pending = this.send(action);
    this.pendingAt = Date.now();
    if (!this.pending) this.notice = "ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์";
    this.render();
  }

  private canClaim(t: PassTier) {
    const s = this.state;
    return !!s && s.availability === "active" && s.unlocked && s.level >= t.level && !s.claimed.includes(t.level);
  }

  private centerLevel(level: number) {
    const el = this.dialog?.querySelector<HTMLElement>('[data-pass-level="' + level + '"]');
    const sc = this.dialog?.querySelector<HTMLElement>(".bp-scroll");
    if (el && sc) {
      const width = el.getBoundingClientRect().width + 6;
      const visible = Math.max(1, Math.floor((sc.clientWidth + 6) / width));
      const first = Math.max(0, level - 1 - Math.floor(visible / 2));
      this.scrollPitch = width;
      sc.scrollLeft = first * width;
      this.scroll = sc.scrollLeft;
    }
  }

  private jump(level: number) {
    this.tab = "rewards";
    this.selected = undefined;
    this.activeMilestone = level;
    this.render();
    this.centerLevel(level);
  }

  private inspect(tier: PassTier) {
    this.selected = tier;
    this.choice = undefined;
    this.render();
  }

  private renderTabs(parent: HTMLElement) {
    const tabs = node(parent, "nav", "bp-tabs");
    for (const [tab, label] of [["rewards", "รางวัล"], ["missions", "ภารกิจ"]] as const) {
      const b = btn(tabs, this.tab === tab ? "bp-active" : "", label, () => {
        this.tab = tab;
        this.render();
      });
      b.setAttribute("aria-pressed", String(this.tab === tab));
    }
  }

  private render() {
    const d = this.dialog;
    if (!d) return;
    const old = d.querySelector(".bp-scroll");
    if (old) this.scroll = old.scrollLeft;
    this.scrollObserver?.disconnect();
    itemTip().hide();
    d.replaceChildren();
    const s = this.state;

    const header = node(d, "header", "bp-header");
    const title = node(header, "span", "bp-title", "Battle Pass");
    title.prepend(hudIcon(title, ICON.guild));
    btn(header, "bp-close", "×", () => d.close()).ariaLabel = "ปิด Battle Pass";

    const paper = node(d, "section", "bp-paper");
    const banner = node(paper, "section", "bp-banner");
    const crest = node(banner, "div", "bp-season-crest");
    node(crest, "div", "bp-season", "Season 0");
    node(crest, "h2", "", "เส้นทางผู้บุกเบิก");
    const duration = node(banner, "span", "bp-duration", s?.season ? days(s.season.endAt, s.now) + " วัน" : "28 วัน");
    duration.prepend(hudIcon(duration, ICON.calendar));
    const prog = node(banner, "div", "bp-progress");
    node(prog, "strong", "bp-level", "Lv. " + (s?.level ?? 0) + " / " + BATTLE_PASS_LEVELS);
    const progress = node(prog, "div", "bp-progress-wrap");
    const xp = s?.level === BATTLE_PASS_LEVELS ? BATTLE_PASS_XP : (s?.xp ?? 0) % BATTLE_PASS_XP;
    node(progress, "span", "", xp.toLocaleString("en-US") + " / " + BATTLE_PASS_XP.toLocaleString("en-US") + " EXP");
    const bar = node(progress, "div", "bp-bar");
    node(bar, "i").style.width = (xp / BATTLE_PASS_XP * 100) + "%";

    if (!s || s.availability !== "active" || !s.unlocked) {
      node(paper, "div", "bp-gate", !s ? "กำลังโหลด Battle Pass…" : s.availability === "preview" ? "Season 0 เตรียมเปิด" : s.availability === "upcoming" ? "ซีซันยังไม่เริ่ม" : s.availability === "ended" ? "ซีซันสิ้นสุดแล้ว" : "ปลดล็อก Battle Pass เมื่อ Base Lv.10 และเปลี่ยนอาชีพแล้ว");
    }
    if (this.tab === "rewards") this.renderRewards(paper);
    else {
      this.renderTabs(paper);
      this.renderMissions(paper);
    }

    const footer = node(paper, "footer", "bp-footer");
    const all = btn(footer, "bp-gold", this.tab === "missions" ? "ไปรับรางวัล" : "รับทั้งหมด", () => {
      if (this.tab === "missions") {
        this.tab = "rewards";
        this.render();
      } else this.claim({ action: "claim-all" });
    });
    all.prepend(hudIcon(all, ICON.gift));
    all.disabled = this.tab !== "missions" && (this.pending || !BATTLE_PASS_TIERS.some(t => this.canClaim(t) && !t.choice));
    node(footer, "span", "bp-notice", this.notice).setAttribute("role", "status");
    if (this.selected) this.renderDetail(d, this.selected);
  }

  private renderRewards(paper: HTMLElement) {
    const content = node(paper, "div", "bp-content");
    const main = node(content, "section", "bp-track-area");
    this.renderTabs(main);
    const milestones = node(main, "div", "bp-milestones");
    node(milestones, "strong", "bp-milestone-title", "จุดหมายสำคัญของซีซัน");
    for (const n of [10, 20, 30]) {
      const reward = BATTLE_PASS_TIERS[n - 1]!.free[0]!;
      const b = btn(milestones, this.activeMilestone === n ? "bp-gold bp-milestone-active" : "", "Lv." + n, () => this.jump(n));
      b.prepend(rewardPicture(b, reward, 48));
      node(b, "span", "bp-milestone-arrow", "›");
    }

    const row = node(main, "div", "bp-row");
    const labels = node(row, "div", "bp-labels");
    const previous = btn(labels, "bp-rail-arrow bp-previous", "‹", () => move(-1));
    previous.ariaLabel = "เลื่อนไปทางซ้าย";
    const freeLabel = node(labels, "div", "bp-free-label");
    const freeEmblem = node(freeLabel, "img", "bp-track-emblem");
    freeEmblem.src = art + "free-emblem.webp";
    freeEmblem.alt = "";
    node(freeLabel, "strong", "", "ฟรี");
    const premiumLabel = node(labels, "div", "bp-premium-label");
    const premiumEmblem = node(premiumLabel, "img", "bp-track-emblem");
    premiumEmblem.src = art + "premium-emblem.webp";
    premiumEmblem.alt = "";
    node(premiumLabel, "strong", "", "Premium");
    const soon = node(premiumLabel, "small", "", "เร็ว ๆ นี้");
    soon.prepend(lock(soon));

    const sc = node(row, "div", "bp-scroll");
    sc.tabIndex = 0;
    sc.setAttribute("aria-label", "Lv. 1–30");
    const track = node(sc, "div", "bp-track");
    for (const tier of BATTLE_PASS_TIERS) {
      const col = node(track, "div", "bp-tier" + (tier.level % 10 === 0 ? " bp-major" : "") + (tier.level === this.state?.level ? " bp-current" : ""));
      col.dataset.passLevel = String(tier.level);
      const marker = node(col, "strong", "bp-tier-level");
      node(marker, "span", "", String(tier.level));
      const free = node(col, "div", "bp-slot bp-free");
      const premium = node(col, "div", "bp-slot bp-premium");
      const claimed = !!this.state?.claimed.includes(tier.level);
      const claimable = this.canClaim(tier);
      free.classList.toggle("bp-claimable", claimable);
      free.onclick = () => this.inspect(tier);
      free.tabIndex = 0;
      free.setAttribute("role", "button");
      free.setAttribute("aria-label", "รางวัลฟรี Lv." + tier.level);
      free.onkeydown = e => {
        if (e.target === free && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.inspect(tier);
        }
      };
      const items = node(free, "div", "bp-card-items");
      for (const reward of tier.free) rewardIcon(items, reward, tier.free.length > 1 ? 38 : 60);
      if (claimed) node(free, "span", "bp-badge bp-done", "✓").setAttribute("aria-hidden", "true");
      else if (claimable) {
        const b = btn(free, "bp-gold bp-claim", "รับรางวัล", () => this.inspect(tier));
        b.onclick = e => { e.stopPropagation(); this.inspect(tier); };
      } else lock(node(free, "span", "bp-badge bp-locked"));
      const paidItems = node(premium, "div", "bp-card-items");
      for (const reward of tier.premium) rewardIcon(paidItems, reward, 60);
      lock(node(premium, "span", "bp-badge bp-locked"));
    }

    const next = btn(row, "bp-rail-arrow bp-next", "›", () => move(1));
    next.ariaLabel = "เลื่อนไปทางขวา";
    const nav = node(main, "div", "bp-track-nav");
    const back = btn(nav, "bp-scroll-arrow", "‹", () => move(-1));
    back.ariaLabel = previous.ariaLabel;
    const slider = node(nav, "input", "bp-slider");
    slider.type = "range";
    slider.min = "0";
    slider.step = "1";
    slider.setAttribute("aria-label", "เลื่อนดูรางวัล Battle Pass");
    const forward = btn(nav, "bp-scroll-arrow", "›", () => move(1));
    forward.ariaLabel = next.ariaLabel;
    function move(direction: number) {
      const width = track.firstElementChild?.getBoundingClientRect().width ?? 110;
      sc.scrollBy({ left: direction * (width + 6) * 3, behavior: "smooth" });
    }
    const sync = () => {
      const max = Math.max(0, sc.scrollWidth - sc.clientWidth);
      this.scroll = sc.scrollLeft;
      slider.max = String(max);
      slider.value = String(Math.round(sc.scrollLeft));
      slider.disabled = max === 0;
      previous.disabled = back.disabled = sc.scrollLeft <= 1;
      next.disabled = forward.disabled = sc.scrollLeft >= max - 1;
    };
    sc.onscroll = sync;
    slider.oninput = () => {
      sc.scrollLeft = Number(slider.value);
      sync();
    };
    slider.onchange = () => {
      sc.scrollLeft = Math.round(sc.scrollLeft / this.scrollPitch) * this.scrollPitch;
      sync();
    };
    sc.addEventListener("wheel", e => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const max = sc.scrollWidth - sc.clientWidth;
      const delta = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? sc.clientWidth : 1);
      if (delta > 0 && sc.scrollLeft < max || delta < 0 && sc.scrollLeft > 0) {
        e.preventDefault();
        sc.scrollLeft += delta;
      }
    }, { passive: false });
    sc.addEventListener("keydown", e => {
      if (e.target !== sc) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }
    });
    const fitCells = () => {
      if (!sc.clientWidth) return;
      const gap = 6;
      const available = sc.clientWidth;
      const visible = Math.max(1, Math.floor((available + gap) / (98 + gap)));
      const cell = (available - (visible - 1) * gap) / visible;
      const first = Math.round(this.scroll / this.scrollPitch);
      this.scrollPitch = cell + gap;
      track.style.setProperty("--bp-cell", cell + "px");
      sc.scrollLeft = first * this.scrollPitch;
      sync();
    };
    fitCells();
    this.scrollObserver = new ResizeObserver(fitCells);
    this.scrollObserver.observe(sc);

    const showcase = node(content, "aside", "bp-showcase");
    node(showcase, "h3", "", "รางวัล Lv.30");
    const image = node(showcase, "img", "bp-costume");
    image.src = art + "season-preview.webp";
    image.alt = "ชุดผู้พิทักษ์ใบไม้";
    const premiumTitle = node(showcase, "strong", "bp-showcase-premium", "ชุดผู้พิทักษ์ใบไม้ (Premium)");
    premiumTitle.prepend(lock(premiumTitle));
    node(showcase, "small", "bp-showcase-soon", "เร็ว ๆ นี้");
    node(showcase, "div", "bp-showcase-divider");
    const hat = node(showcase, "div", "bp-showcase-hat");
    rewardIcon(hat, BATTLE_PASS_TIERS[29]!.free[0]!, 78);
    node(showcase, "strong", "bp-showcase-free", "หมวกผู้บุกเบิก (ฟรี Lv.30)");
  }

  private renderMissions(paper: HTMLElement) {
    const list = node(paper, "div", "bp-missions");
    for (const period of ["daily", "weekly", "season"] as const) {
      const section = node(list, "section", "bp-mission-group");
      const end = period === "daily" ? this.state?.dailyEndsAt : period === "weekly" ? this.state?.weeklyEndsAt : this.state?.season?.endAt;
      const h = node(section, "header");
      const title = node(h, "strong", "", periodLabel[period]);
      title.prepend(hudIcon(title, period === "daily" ? ICON.calendar : period === "weekly" ? ICON.scroll : ICON.trophy));
      if (end && this.state) node(h, "small", "", hours(end, this.state.now) + " ชม. เหลืออยู่");
      for (const m of this.state?.missions.filter(m => m.period === period) ?? []) {
        const r = node(section, "div", "bp-mission");
        const icon = hudIcon(r, m.metric === "kills" ? ICON.crossedSwords : m.metric === "loot" ? ICON.bag : m.metric === "species" ? ICON.huntBook : ICON.calendar);
        icon.classList.add("bp-mission-icon");
        const info = node(r, "div", "bp-mission-info");
        node(info, "strong", "", PASS_MISSIONS.find(rule => rule.id === m.id)?.title ?? m.title);
        node(info, "span", "", m.progress + " / " + m.goal);
        const bar = node(info, "div", "bp-bar");
        node(bar, "i").style.width = Math.min(100, m.progress / m.goal * 100) + "%";
        node(r, "strong", m.done ? "bp-complete" : "bp-mission-xp", m.done ? "✓" : "+" + m.xp + " BP EXP");
      }
    }
  }

  private renderDetail(d: HTMLDialogElement, t: PassTier) {
    const overlay = node(d, "div", "bp-overlay");
    const box = node(overlay, "section", "bp-detail");
    node(box, "h2", "", "รางวัล Lv." + t.level);
    if (t.level === 10 || t.level === 25) {
      const chest = node(box, "img", "bp-chest");
      chest.src = art + "milestone-chest.webp";
      chest.alt = "หีบเสบียงนักผจญภัย";
      node(box, "strong", "", chest.alt);
      node(box, "span", "", "คัมภีร์ทั้ง 4 ชนิด · 1 ชั่วโมง");
    }
    const rewards = node(box, "div", "bp-detail-items");
    if (t.level === 10 || t.level === 25) {
      for (const kind of BOOST_KINDS) rewardIcon(rewards, { itemTypeId: boostId(kind, true), qty: 1 }, 56);
    } else if (t.choice) {
      for (const [choice, id, label] of [["stat", "ticket.stat-reset-bound", "การ์ดรีสเตตัส"], ["skill", "ticket.skill-reset-bound", "การ์ดรีแต้มสกิล"]] as const) {
        const b = btn(rewards, this.choice === choice ? "bp-gold" : "", label, () => { this.choice = choice; this.render(); });
        itemIcon(id, b, 42);
      }
    } else {
      for (const reward of t.free) rewardIcon(rewards, reward, 56);
    }
    const actions = node(box, "div", "bp-actions");
    const claim = btn(actions, "bp-gold", "รับรางวัล", () => this.claim({ action: "claim", level: t.level, choice: this.choice }));
    claim.disabled = !this.canClaim(t) || this.pending || (t.choice === true && !this.choice);
    btn(actions, "", "ปิด", () => { this.selected = undefined; this.render(); });
  }
}
