// หน้าต่างสกิลแบบ B (G4.6 · แชมป์ 15 ธ.ค. 2026) เปิดจากปุ่ม "สกิล" ในเมนู
// ผังตาม previews/skills/design/outputs/v47-skill-layout-B-lv5.png (เจ้าของอนุมัติแบบ B 10 ธ.ค.) · วางบนผัง D2 1440 × 810
// ข้อมูลจริงเท่านั้น: ระดับ แต้มสกิล มาจาก S2C.growth · G4.12 ลองจัดแต้มในเครื่องก่อน ส่งระดับเป้าหมายเป็นชุดเมื่อยืนยัน
// G4.11 · ภาพ V109 · ค่าเวลาอ่านจากตารางท่าจริงเท่านั้น ไม่มีท่าไม่แสดงตัวเลข
// ลากสกิลที่เรียนแล้วไปแถบลัด: เรียก deps.beginSkillDrag (API ของทีมแถบลัดใน ui/hotbar-drag.ts) ไม่มีระบบลากของตัวเอง

import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { skillArt, skillChrome, skillLock, v109Art } from "../art/ui/v109-art.ts";
import { D2_BOARD_IMAGE, D2_CLOSE, D2_COLORS as C, D2_CONFIRM_IMAGE, D2_CREST, D2_TYPE as T, d2Fit } from "../art/ui/v86-art.ts";
import {
  learnBlock,
  lineCount,
  needChain,
  nodeState,
  rankOf,
  SKILL_LINES,
  SKILL_NODES,
  SKILL_WINDOW as W,
  skillLinks,
  type SkillLineId,
} from "../logic/skill-tree.ts";
import { changeRank, dependent, previewPlan, validPlan, type SkillPlan } from "../logic/skill-plan.ts";
import { skillDetails } from "../logic/skill-details.ts";
import { TH } from "../logic/text-th.ts";
import type { GrowthOutcome, GrowthView, ShopActions } from "../view/renderer.ts";
import { boxOf, ensureStyle as ensureD2Style, keepInside, place, skin } from "./shop-d2.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-skill-window-style";
const seconds = (ms?: number) => ms === undefined ? "—" : `${Number((ms / 1000).toFixed(2))} วินาที`;

// ผลหลักในเกม และคำอธิบายสกิลติดตัวที่ยังอยู่ในขั้นออกแบบ
const effects: Readonly<Record<string, string>> = {
  "warrior.thrust": "พุ่งตรงผ่านศัตรู โจมตีทุกตัวในเส้นทาง",
  "warrior.skill1": "กวาดศัตรูเป็นวงกว้างด้านหน้าแล้วผลักให้ถอย",
  "warrior.cleave": "ฟันหนักใส่เป้าหลัก ศัตรูใกล้เคียงโดนดาเมจครึ่งหนึ่ง",
  "warrior.bash": "กระแทกโล่ ขัดท่า ผลักศัตรูและทำให้มึนงง",
  "warrior.guard": "เพิ่ม DEF ชั่วคราว ยังใช้สกิลและพุ่งหลบได้",
  "warrior.rally": "ล่อศัตรูรอบตัวให้ไล่ตาม โดยไม่สร้างดาเมจ",
  "warrior.steadfast": "เมื่อสวมโล่ จะฟื้นจากอาการเซเร็วขึ้น",
  "warrior.riposte": "ขัดท่าสำเร็จแล้วโจมตีปกติครั้งถัดไปแรงขึ้น",
  "warrior.breather": "ฟื้น HP เมื่อออกจากการต่อสู้",
  "warrior.pace": "คืนความเร็วเคลื่อนที่ไวขึ้นหลังใช้โล่",
  "warrior.hunt": "ฟื้น MP เมื่อกำจัดศัตรู",
};

export interface SkillWindowDeps {
  onArtLoad?(): void;
  /** เริ่มลากสกิลไปแถบลัด (ทีมแถบลัด) · ไม่มี = ลากไม่ได้ */
  beginSkillDrag?(skillId: string, e: PointerEvent): void;
}

interface NodeUi {
  id: string;
  btn: HTMLButtonElement;
  tag: HTMLElement;
  lv: HTMLElement;
}

export class SkillWindow {
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly frame: HTMLElement;
  private readonly board: HTMLElement;
  private readonly links: HTMLElement;
  private readonly points: HTMLElement;
  private readonly levels: HTMLElement;
  private plan: SkillPlan = {};
  private readonly summary: HTMLElement;
  private readonly changes: HTMLElement;
  private readonly minus: HTMLButtonElement;
  private readonly reset: HTMLButtonElement;
  private readonly confirm: HTMLButtonElement;
  private feedback = "";
  private readonly lineCounts = new Map<SkillLineId, HTMLElement>();
  private readonly nodes: NodeUi[] = [];
  private readonly dt: {
    ico: HTMLElement;
    line: HTMLElement;
    kind: HTMLElement;
    name: HTMLElement;
    lv: HTMLElement;
    pips: HTMLElement;
    effect: HTMLElement;
    status: HTMLElement;
    related: HTMLElement;
    relatedTitle: HTMLElement;
    mana: HTMLElement;
    cooldown: HTMLElement;
    cast: HTMLElement;
    chain: HTMLElement;
    btn: HTMLButtonElement;
    btnMain: HTMLElement;
    btnCost: HTMLElement;
  };
  private readonly images = new Map<string, HTMLImageElement>();

  /** ใช้ภาพสีต้นฉบับเดียวกันใน Canvas ของช่องลัดและระหว่างลาก */
  skillImage(id: string): HTMLImageElement | undefined {
    return this.images.get(id);
  }

  private readonly preload: HTMLImageElement[];
  private opened = false;
  private growth: GrowthView | undefined;
  private actions: ShopActions | undefined;
  private selected = "warrior.skill1";
  /** ส่งอัปแล้ว รอผล */
  private pending = false;
  private fit = d2Fit(1440, 810);

  constructor(
    host: HTMLElement,
    private readonly deps: SkillWindowDeps = {},
  ) {
    ensureD2Style();
    ensureStyle();
    this.preload = [D2_CREST, D2_CLOSE, v109Art("btn-primary"), v109Art("btn-secondary"), skillLock, ...skillChrome.map(v109Art)].map((url) => {
      const i = new Image();
      i.src = url;
      return i;
    });
    this.root = el("div", "d2 skw", host);
    this.root.hidden = true;
    this.stage = el("div", "d2-stage", this.root);
    const [fx, fy, fw, fh] = W.frame;
    this.frame = el("section", "d2-panel skw-frame", this.stage);
    place(this.frame, fx, fy, fw, fh);
    this.frame.style.setProperty("--d2-board", D2_BOARD_IMAGE());
    this.frame.setAttribute("role", "dialog");
    this.frame.setAttribute("aria-label", TH.skills.title);
    keepInside(this.frame);

    // หัวหน้าต่าง: ตรา ชื่อ อาชีพ · ป้ายแต้มสกิล · ปุ่มปิด
    const head = el("div", "skw-head d2-abs", this.frame);
    place(head, 0, 0, fw, W.head);
    place(img(D2_CREST, "d2-abs", head), 26, 13, 40, 40);
    const title = el("span", "d2-title d2-abs", head);
    place(title, 78, 14, 190, 36);
    title.textContent = TH.skills.title;
    const sub = el("span", "skw-sub d2-abs", head);
    place(sub, 272, 14, 220, 36);
    sub.textContent = TH.skills.sub;
    const pill = el("div", "skw-points d2-abs", head);
    place(pill, 904, 12, 230, 40);
    img(v109Art("icon-skill-point"), "skw-star", pill);
    this.points = el("span", "", pill);
    const close = el("button", "d2-close d2-abs", head);
    close.type = "button";
    close.setAttribute("aria-label", TH.skills.close);
    img(D2_CLOSE, "", close);
    place(close, fw - 54, 16);
    close.addEventListener("click", () => this.close());

    // กระดานผัง (ซ้าย)
    const [bx, by, bw, bh] = W.board;
    this.board = el("div", "skw-board d2-abs", this.frame);
    place(this.board, bx, by, bw, bh);
    skin(this.board, "cart");
    this.links = el("div", "skw-links d2-abs", this.board);
    place(this.links, 0, 0, bw, bh);
    for (const line of SKILL_LINES) {
      const h = el("div", "skw-line d2-abs", this.board);
      h.dataset.line = line.id;
      place(h, 30, line.y - 14, 220, 28);
      el("span", "skw-line-name", h).textContent = TH.skills.lines[line.id] ?? line.id;
      this.lineCounts.set(line.id, el("span", "skw-line-count", h));
    }
    for (const [id, n] of Object.entries(SKILL_NODES)) this.nodes.push(this.buildNode(id, n.x, n.y));
    const panel = el("section", "skw-plan d2-abs", this.board);
    place(panel, 545, 19, 181, 506);
    el("b", "skw-plan-title", panel).textContent = "แผนอัปสกิล";
    this.summary = el("div", "skw-summary", panel);
    this.summary.setAttribute("aria-live", "polite");
    this.changes = el("div", "skw-changes", panel);
    el("div", "skw-plan-note", panel).textContent = "ใช้แต้มเมื่อยืนยันเท่านั้น\nปิดหน้าต่างเพื่อล้างแผน";
    const legend = el("div", "skw-legend d2-abs", this.board);
    place(legend, 22, W.legend, bw - 44, 36);
    const item = (cls: string, text: string) => {
      const s = el("span", `skw-legend-item ${cls}`, legend);
      el("i", "", s);
      el("span", "", s).textContent = text;
    };
    item("learned", TH.skills.legendLearned);
    item("ready", TH.skills.legendReady);
    item("locked", TH.skills.legendLocked);
    item("soon", TH.skills.legendSoon);
    el("span", "skw-legend-note", legend).textContent = TH.skills.legendNote;

    // แผงรายละเอียด (ขวา)
    const [dx, dy, dw, dh] = W.detail;
    const d = el("div", "skw-detail d2-abs", this.frame);
    place(d, dx, dy, dw, dh);
    const ico = el("div", "skw-detail-ico skw-art d2-abs", d);
    place(ico, 20, 17, 56, 56);
    const line = el("span", "skw-detail-line d2-abs", d);
    place(line, 88, 16, 60, 22);
    const kind = el("span", "skw-tag d2-abs", d);
    place(kind, 150, 16, 56, 22);
    const name = el("b", "skw-detail-name d2-abs", d);
    place(name, 88, 40, 230, 42);
    const lv = el("span", "skw-detail-lv d2-abs", d);
    place(lv, 318, 26, 130, 30);
    const pips = el("div", "skw-pips d2-abs", d);
    place(pips, 338, 60, 110, 8);
    const effect = el("p", "skw-status d2-abs", d);
    place(effect, 21, 77, 426, 24);
    const status = el("p", "skw-status skw-tip d2-abs", d);
    place(status, 21, 416, 426, 40);
    status.setAttribute("aria-live", "polite");
    const info = (x: number, icon: "icon-mp" | "icon-cooldown" | "icon-cast", label: string) => {
      const box = el("div", "skw-info d2-abs", d);
      place(box, x, 105, 137, 44);
      img(v109Art(icon), "skw-info-icon", box);
      el("span", "skw-info-label", box).textContent = label;
      return el("b", "skw-info-value", box);
    };
    const mana = info(21, "icon-mp", TH.skills.mana);
    const cooldown = info(165, "icon-cooldown", "คูลดาวน์");
    const cast = info(309, "icon-cast", "ออกท่า");
    this.levels = el("section", "skw-levels d2-abs", d);
    this.levels.setAttribute("aria-label", "เปรียบเทียบระดับและโบนัสสกิล");
    place(this.levels, 21, 153, 426, 179);
    const chain = el("div", "skw-chain d2-abs", d);
    chain.setAttribute("aria-label", TH.skills.needsTitle);
    place(chain, 21, 337, 426, 32);
    const relatedTitle = el("span", "skw-section d2-abs", d);
    place(relatedTitle, 21, 382, 109, 22);
    const related = el("div", "skw-related d2-abs", d);
    place(related, 129, 374, 318, 42);
    this.minus = el("button", "skw-minus d2-abs", d);
    this.minus.type = "button";
    this.minus.textContent = "−";
    this.minus.setAttribute("aria-label", "คืน 1 แต้มจากสกิลนี้");
    place(this.minus, 21, 463, 50, 43);
    this.minus.addEventListener("click", () => this.adjust(-1));
    const btn = el("button", "d2-confirm d2-abs skw-up", d);
    btn.type = "button";
    place(btn, 79, 463, 368, 43);
    btn.style.setProperty("--d2-next", D2_CONFIRM_IMAGE("next.png"));
    btn.style.setProperty("--d2-next-hover", D2_CONFIRM_IMAGE("next-hover.png"));
    btn.style.setProperty("--d2-next-pressed", D2_CONFIRM_IMAGE("next-pressed.png"));
    const btnMain = el("span", "skw-up-main", btn);
    const btnCost = el("span", "skw-up-cost", btn);
    btn.addEventListener("click", () => this.adjust(1));
    this.reset = el("button", "skw-reset d2-abs", d);
    this.reset.type = "button";
    this.reset.textContent = "ล้างแผน";
    place(this.reset, 21, 522, 135, 43);
    this.reset.addEventListener("click", () => {
      if (this.pending) return;
      this.plan = {};
      this.feedback = "คืนแต้มที่วางไว้ทั้งหมดแล้ว";
      this.render();
    });
    this.confirm = el("button", "skw-confirm d2-abs", d);
    this.confirm.type = "button";
    place(this.confirm, 166, 522, 281, 43);
    this.confirm.addEventListener("click", () => this.confirmPlan());
    this.dt = { ico, line, kind, name, lv, pips, effect, status, related, relatedTitle, mana, cooldown, cast, chain, btn, btnMain, btnCost };
    this.render();
  }

  // ---------- เปิด ปิด ----------

  get isOpen(): boolean {
    return this.opened;
  }

  toggle(): void {
    if (this.opened) this.close();
    else this.open();
  }

  open(): void {
    if (this.opened) return;
    this.opened = true;
    this.root.hidden = false;
    document.addEventListener("keydown", this.onKey);
    window.addEventListener("resize", this.onResize);
    this.layout();
    this.render();
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    if (!this.pending) this.plan = {};
    this.feedback = "";
    this.root.hidden = true;
    document.removeEventListener("keydown", this.onKey);
    window.removeEventListener("resize", this.onResize);
  }

  destroy(): void {
    this.close();
    for (const image of this.images.values()) image.onload = null;
    this.root.remove();
  }

  // ---------- ข้อมูลจากฉาก ----------

  setGrowth(g: GrowthView): void {
    this.growth = { ...g, ...(g.skillRanks ? { skillRanks: { ...g.skillRanks } } : {}) };
    if (!this.pending && Object.keys(this.plan).length && !validPlan(g, this.plan)) {
      this.plan = {};
      this.feedback = "ข้อมูลสกิลเปลี่ยนแล้ว กรุณาวางแผนอีกครั้ง";
    }
    if (this.opened) this.render();
  }

  setActions(a: ShopActions): void {
    this.actions = a;
    if (this.opened) this.render();
  }

  growthOutcome(o: GrowthOutcome): void {
    if (o.kind !== "skills") return;
    if (!this.pending) return;
    this.pending = false;
    this.feedback = o.ok ? "บันทึกการอัปสกิลแล้ว" : "ยังไม่ยืนยัน ตรวจสอบแต้มอีกครั้ง";
    if (o.ok && this.opened) {
      for (const { id, btn } of this.nodes) {
        if (this.plan[id] && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          btn.animate([{ filter: "brightness(1.9)", scale: "1.12" }, { filter: "brightness(1)", scale: "1" }], { duration: 320 });
        }
      }
    }
    if (o.ok || !this.opened || !validPlan(this.growth, this.plan)) this.plan = {};
    if (this.opened) this.render();
  }

  // ---------- สร้าง ----------

  private buildNode(id: string, x: number, y: number): NodeUi {
    const def = SKILL_BY_ID.get(id);
    const half = W.node / 2;
    const btn = el("button", "skw-node skw-art d2-abs", this.board);
    btn.type = "button";
    place(btn, x - half, y - half, W.node, W.node);
    btn.dataset.skill = id;
    const url = skillArt(id);
    if (url) {
      const image = img(url, "skw-node-ico", btn);
      image.onload = () => this.deps.onArtLoad?.();
      this.images.set(id, image);
      this.preload.push(image);
    }
    btn.addEventListener("click", () => {
      this.feedback = "";
      this.selected = id;
      this.render();
    });
    // เรียนแล้วและมีท่าในเกม: กดค้างแล้วลากไปแถบลัด (คลิกเฉย ๆ ยังเลือกดูรายละเอียดได้)
    btn.addEventListener("pointerdown", (e) => {
      if (nodeState(id, this.growth?.skillRanks, this.growth?.skillPoints) === "learned") this.deps.beginSkillDrag?.(id, e);
    });
    const label = el("span", "skw-node-name d2-abs", this.board);
    place(label, x - 70, y + half + 1, 140, 18);
    label.textContent = def?.name ?? id;
    const row = el("div", "skw-node-row d2-abs", this.board);
    place(row, x - 70, y + half + 20, 140, 18);
    const tag = el("span", `skw-tag ${def?.kind ?? ""}`, row);
    tag.textContent = TH.skills.kinds[def?.kind ?? ""] ?? "";
    const lv = el("span", "skw-node-lv", row);
    return { id, btn, tag, lv };
  }

  // ---------- จัดวาง ----------

  private layout(): void {
    const host = this.root.parentElement;
    if (!host) return;
    const r = host.getBoundingClientRect();
    this.fit = d2Fit(r.width || window.innerWidth, r.height || window.innerHeight);
    this.stage.style.transform = `translate(${this.fit.x}px, ${this.fit.y}px) scale(${this.fit.scale})`;
  }

  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !this.opened) return;
    e.stopPropagation();
    this.close();
  };

  private readonly onResize = () => this.layout();

  // ---------- วาด ----------

  private render(): void {
    const g = this.growth;
    const { ranks, spent, left: points } = previewPlan(g, this.plan);
    this.renderPlan(spent);
    this.points.textContent = typeof points === "number" ? TH.skills.points(points) : TH.skills.pointsUnknown;
    for (const [line, node] of this.lineCounts) {
      const c = lineCount(line, ranks);
      node.textContent = `${c.learned}/${c.total}`;
    }
    this.renderLinks(ranks);
    for (const n of this.nodes) {
      const state = nodeState(n.id, ranks, points);
      const rank = rankOf(ranks, n.id);
      n.btn.dataset.state = state;
      const added = rank - rankOf(g?.skillRanks, n.id);
      n.btn.classList.toggle("planned", added > 0);
      n.btn.classList.toggle("preview-only", added > 0 && added === rank);
      n.lv.classList.toggle("planned", added > 0);
      n.btn.classList.toggle("selected", n.id === this.selected);
      n.btn.setAttribute("aria-pressed", String(n.id === this.selected));
      n.btn.setAttribute("aria-label", `${SKILL_BY_ID.get(n.id)?.name ?? n.id} ${TH.skills.lv(rank)}`);
      n.lv.textContent = added ? `Lv. ${rank} (+${added})` : state === "ready" ? TH.skills.learnable : rank > 0 ? TH.skills.lv(rank) : "";
    }
    this.renderDetail(ranks, points);
  }

  private renderPlan(spent: number): void {
    const ids = Object.keys(this.plan);
    const disabled = this.pending || !ids.length;
    this.reset.disabled = disabled;
    this.confirm.disabled = disabled || !this.actions?.learnSkills || !validPlan(this.growth, this.plan);
    this.confirm.textContent = this.pending ? TH.skills.sending : spent ? `ยืนยันอัปสกิล · ${spent} แต้ม` : "ยืนยันอัปสกิล";
    this.summary.textContent = `${ids.length} สกิล · ${spent} แต้ม`;
    // รักษาโฟกัสเมื่อข้อมูลมานาหรือค่าอื่นเปลี่ยนระหว่างเลือกแผน
    const key = JSON.stringify(this.plan);
    if (this.changes.dataset.plan !== key) {
      this.changes.dataset.plan = key;
      this.changes.replaceChildren();
      if (!ids.length) {
        el("span", "skw-placeholder", this.changes).textContent = "เลือกสกิลจากผัง\nแล้วกดวางแต้ม";
      }
      for (const id of ids) {
        const item = el("button", "skw-change", this.changes);
        item.type = "button";
        item.dataset.skill = id;
        const url = skillArt(id);
        if (url) img(url, "", item);
        el("b", "", item).textContent = SKILL_BY_ID.get(id)?.name ?? id;
        el("span", "", item).textContent = `Lv. ${rankOf(this.growth?.skillRanks, id)} → ${this.plan[id]}`;
        item.addEventListener("click", () => {
          this.feedback = "";
          this.selected = id;
          this.render();
        });
      }
    }
    for (const b of this.changes.querySelectorAll<HTMLButtonElement>("button")) {
      b.setAttribute("aria-pressed", String(b.dataset.skill === this.selected));
    }
  }

  /** เส้นหักฉากจากขอบขวาของสกิลก่อนหน้าไปขอบซ้ายของสกิลนี้ + ป้าย Lv. ที่ต้องมี · ครบแล้ว = เส้นทึบ ยังไม่ครบ = เส้นประ */
  private renderLinks(ranks: Readonly<Record<string, number>> | undefined): void {
    this.links.replaceChildren();
    const half = W.node / 2;
    for (const l of skillLinks(ranks)) {
      const a = SKILL_NODES[l.from]!;
      const b = SKILL_NODES[l.to]!;
      const x0 = a.x + half;
      const x1 = b.x - half;
      const mid = Math.round((x0 + x1) / 2) - 26;
      const cls = `skw-link ${l.met ? "met" : ""}`;
      const seg = (x: number, y: number, w: number, h: number) => place(el("i", cls, this.links), x, y, w, h);
      seg(x0, a.y - 1, mid - x0, 2);
      if (a.y !== b.y) seg(mid - 1, Math.min(a.y, b.y), 2, Math.abs(b.y - a.y));
      seg(mid, b.y - 1, x1 - mid, 2);
      const tag = el("span", `skw-link-lv ${l.met ? "met" : ""}`, this.links);
      place(tag, mid + 6, b.y - 11, 44, 22);
      tag.textContent = TH.skills.lv(l.rank);
      tag.dataset.link = `${l.from}>${l.to}`;
    }
  }

  private renderLevels(id: string, actual: number, rank: number): void {
    const panel = this.levels;
    const key = `${id}/${actual}/${rank}`;
    if (panel.dataset.key === key) return;
    panel.dataset.key = key;
    panel.replaceChildren();
    const info = skillDetails(id, actual, rank);
    if (!info) return;
    const heading = el("div", "skw-level-head", panel);
    el("b", "", heading).textContent = info.label;
    el("span", "skw-delta", heading).textContent = info.delta;
    const values = el("div", "skw-values", panel);
    for (const column of info.columns) {
      const cell = el("div", "skw-value " + column.kind, values);
      el("span", "", cell).textContent = `${column.title} · Lv. ${column.rank}`;
      el("b", "", cell).textContent = column.value;
    }
    const title = el("div", "skw-level-head", panel);
    el("b", "", title).textContent = "โบนัสตามระดับ";
    if (info.bonuses.some(b => b.state === "preview")) {
      el("small", "", title).textContent = "ตัวอย่างยังไม่มีผลในการต่อสู้";
    }
    const labels = { active: "ปลดแล้ว", planned: "ในแผน", next: "ถัดไป", locked: "ยังล็อก", preview: "ตัวอย่าง" };
    const rows = [...info.bonuses];
    if (info.unlock) {
      const { name, rank: level } = info.unlock;
      rows.unshift({ level, text: `เปิดให้เรียน${name}`,
        state: actual >= level ? "active" : rank >= level ? "planned" : rank + 1 === level ? "next" : "locked" });
    }
    const list = el("div", "skw-bonus-list", panel);
    for (const row of rows) {
      const line = el("div", "skw-bonus", list);
      line.dataset.state = row.state;
      const mark = el("i", "", line);
      mark.setAttribute("aria-hidden", "true");
      if (row.state === "locked") img(skillLock, "", mark);
      else mark.textContent = row.state === "active" ? "✓" : row.state === "planned" ? "+" : row.state === "next" ? "↑" : "·";
      el("b", "", line).textContent = `Lv. ${row.level}`;
      el("span", "", line).textContent = row.text;
      el("small", "", line).textContent = labels[row.state];
    }
  }

  private renderDetail(ranks: SkillPlan | undefined, points: number | undefined): void {
    const id = this.selected;
    const def = SKILL_BY_ID.get(id);
    const g = this.growth;
    const actual = rankOf(g?.skillRanks, id);
    const rank = rankOf(ranks, id);
    const dt = this.dt;
    if (dt.ico.dataset.skill !== id) {
      dt.ico.dataset.skill = id;
      dt.ico.replaceChildren();
      const url = skillArt(id);
      if (url) img(url, "skw-node-ico", dt.ico);
    }
    dt.ico.dataset.state = nodeState(id, ranks, points);
    const node = SKILL_NODES[id];
    dt.line.textContent = node ? (TH.skills.lines[node.line] ?? "") : "";
    dt.kind.className = `skw-tag d2-abs ${def?.kind ?? ""}`;
    dt.kind.textContent = TH.skills.kinds[def?.kind ?? ""] ?? "";
    dt.name.textContent = def?.name ?? id;
    dt.lv.textContent = def ? TH.skills.lvOf(rank, def.maxRank) : "";
    this.renderLevels(id, actual, rank);
    dt.pips.replaceChildren();
    for (let i = 0; i < (def?.maxRank ?? 0); i++) el("i", i < actual ? "on" : i < rank ? "planned" : "", dt.pips);
    const block = learnBlock(id, ranks, points);
    const required = dependent(this.plan, id);
    dt.effect.textContent = effects[id] ?? "สกิลติดตัวของนักรบ ไม่ต้องวางลงแถบลัด";
    dt.status.textContent = this.feedback || (required ? `คืนแต้มของ “${required.name}” ก่อนลดระดับนี้`
      : block ? (TH.skills.block[block] ?? "")
      : rank > actual ? `วางไว้ Lv. ${actual} → ${rank} · ยังไม่ใช้แต้มจริง`
      : actual > 0 ? TH.skills.dragTip : "วางแต้มได้แล้ว ยืนยันก่อนลากลงแถบลัด");
    if (node) {
      dt.relatedTitle.textContent = "สกิลสาย" + dt.line.textContent;
      const siblings = this.nodes.filter(n => SKILL_NODES[n.id]?.line === node.line);
      // คงปุ่มเดิมไว้เมื่อได้รับข้อมูลซ้ำ เพื่อรักษาโฟกัสแป้นพิมพ์
      if (dt.related.dataset.line !== node.line) {
        dt.related.dataset.line = node.line;
        dt.related.replaceChildren();
        for (const n of siblings) {
          const shortcut = el("button", "skw-shortcut", dt.related);
          shortcut.type = "button";
          shortcut.addEventListener("click", () => n.btn.click());
          const art = el("span", "skw-art", shortcut);
          const url = skillArt(n.id);
          if (url) img(url, "skw-node-ico", art);
          shortcut.title = SKILL_BY_ID.get(n.id)?.name ?? n.id;
          shortcut.setAttribute("aria-label", shortcut.title);
        }
      }
      siblings.forEach((n, index) => {
        const shortcut = dt.related.children[index]!;
        shortcut.setAttribute("aria-pressed", String(n.id === id));
        shortcut.firstElementChild!.setAttribute("data-state", n.btn.dataset.state!);
      });
    }
    dt.status.dataset.block = this.feedback ? "" : block ?? "";
    const move = def?.inGame ? getMove(id) : undefined;
    dt.cooldown.textContent = seconds(move?.cooldownMs);
    dt.cast.textContent = seconds(move?.beats[0]?.swingAtMs);
    dt.mana.textContent = TH.skills.manaValue(def?.mpCost ?? 0);
    // ห่วงโซ่เงื่อนไข: ผ่านแล้ว (ทึบ) / ยังไม่ผ่าน (จาง)
    dt.chain.replaceChildren();
    const chain = needChain(id);
    if (chain.length === 0) el("span", "skw-chain-item done", dt.chain).textContent = TH.skills.noNeeds;
    for (const c of chain) {
      const done = rankOf(ranks, c.skillId) >= c.rank;
      const name = SKILL_BY_ID.get(c.skillId)?.name ?? c.skillId;
      const live = rankOf(g?.skillRanks, c.skillId) >= c.rank;
      const item = el("span", `skw-chain-item ${live ? "done" : done ? "draft" : ""}`, dt.chain);
      item.textContent = `${live ? "✓" : done ? "ในแผน" : "ต้องมี"} ${name} Lv. ${c.rank}`;
    }
    dt.btnMain.textContent = block === "max" ? TH.skills.block.max! : block ? "วางแต้ม" : `+ วางแต้ม Lv. ${rank + 1}`;
    dt.btnCost.textContent = block ? "" : "ใช้ 1 แต้ม";
    dt.btn.disabled = this.pending || block !== undefined;
    this.minus.disabled = this.pending || actual >= rank || !!required;
  }

  private adjust(delta: 1 | -1): void {
    if (this.pending) return;
    this.feedback = "";
    this.plan = changeRank(this.growth, this.plan, this.selected, delta);
    this.render();
  }

  private confirmPlan(): void {
    if (this.pending || !validPlan(this.growth, this.plan)) return;
    this.pending = true;
    this.feedback = "กำลังบันทึกการอัปสกิล…";
    if (!this.actions?.learnSkills?.({ ...this.plan })) {
      this.pending = false;
      this.feedback = "ยังไม่ได้ส่งแผน ลองยืนยันอีกครั้ง";
    }
    this.render();
  }

  // ---------- ทดสอบ ----------

  read() {
    const g = this.growth;
    return {
      open: this.opened,
      artReady: this.preload.every((i) => i.complete && i.naturalWidth > 0),
      fit: { ...this.fit },
      frame: boxOf(this.frame),
      points: this.points.textContent ?? "",
      pending: this.pending,
      plan: { ...this.plan },
      confirm: { disabled: this.confirm.disabled, box: boxOf(this.confirm) },
      selected: this.selected,
      lines: SKILL_LINES.map((l) => ({ id: l.id, count: this.lineCounts.get(l.id)?.textContent ?? "" })),
      nodes: this.nodes.map((n) => ({
        id: n.id,
        state: n.btn.dataset.state ?? "",
        rank: rankOf(g?.skillRanks, n.id),
        lv: n.lv.textContent ?? "",
        tag: n.tag.textContent ?? "",
        selected: n.btn.classList.contains("selected"),
        box: boxOf(n.btn),
      })),
      links: [...this.links.querySelectorAll<HTMLElement>(".skw-link-lv")].map((t) => ({ link: t.dataset.link ?? "", text: t.textContent ?? "", met: t.classList.contains("met") })),
      detail: {
        name: this.dt.name.textContent ?? "",
        lv: this.dt.lv.textContent ?? "",
        status: this.dt.status.textContent ?? "",
        block: this.dt.status.dataset.block ?? "",
        mana: this.dt.mana.textContent ?? "",
        chain: [...this.dt.chain.children].map((c) => c.textContent ?? ""),
        button: { text: `${this.dt.btnMain.textContent ?? ""} ${this.dt.btnCost.textContent ?? ""}`.trim(), disabled: this.dt.btn.disabled, box: boxOf(this.dt.btn) },
      },
    };
  }
}

export function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  const font = `${T.font},Tahoma,sans-serif`;
  style.textContent = `
.skw-head{color:${C.text}}
.skw-sub{font:${T.emphasis} 17px/36px ${font};color:#e9dcae;white-space:nowrap;border-left:1px solid #c8a26188;padding-left:14px}
.skw-points{display:flex;align-items:center;gap:8px;justify-content:center;border-image:url("${v109Art("skill-points")}") 0 80 fill / 0 40px stretch;font:${T.emphasis} 16px/34px ${font};color:#fff4d6;white-space:nowrap;box-sizing:border-box}
.skw-star{width:20px;height:20px}
.skw-board,.skw-detail{box-sizing:border-box}
.skw-links{pointer-events:none}
.skw-link{position:absolute;display:block;background:repeating-linear-gradient(90deg,#9b7a48 0 5px,transparent 5px 9px)}
.skw-link[style*="width: 2px"]{background:repeating-linear-gradient(180deg,#9b7a48 0 5px,transparent 5px 9px)}
.skw-link.met{background:#c06a2c}
.skw-link-lv{position:absolute;display:grid;place-items:center;border-radius:5px;border:1px solid #b99868;background:${C.card};font:${T.emphasis} 13px/20px ${font};color:${C.sub};white-space:nowrap}
.skw-link-lv.met{background:#c0612a;border-color:#8a3f17;color:#fff4d6}
.skw-line{display:flex;align-items:baseline;gap:8px;font:${T.emphasis} 20px/28px ${font};color:#b5532a;white-space:nowrap}
.skw-line-count{font-size:15px;color:${C.sub}}
.skw-line[data-line=shield]{color:#32638b}
.skw-line[data-line=heart]{color:#22735b}
.skw-node{cursor:pointer;border:0;padding:0}
.skw-art{background:#233331;border-radius:10px;box-shadow:0 2px 4px #3d231a44}
.skw-art .skw-node-ico{position:absolute;inset:4px;width:calc(100% - 8px);height:calc(100% - 8px);border-radius:7px;pointer-events:none}
.skw-art::before,.skw-art::after{content:"";position:absolute;pointer-events:none}
.skw-art::after{inset:0;background:url("${v109Art("skill-node-locked")}") center/100% 100% no-repeat}
.skw-art[data-state=learned]::after{background-image:url("${v109Art("skill-node")}")}
.skw-art[data-state=ready]::after{background-image:url("${v109Art("skill-node-ready")}")}
.skw-art[data-state=ready] .skw-node-ico{filter:grayscale(1)}
.skw-art:is([data-state=locked],[data-state=not-in-game]) .skw-node-ico{filter:grayscale(1) brightness(.65)}
.skw-art[data-state=locked]::before{z-index:1;right:-4px;bottom:-1px;width:22px;height:22px;border-radius:50%;background:#252726 url("${skillLock}") center/contain no-repeat}
.skw-art[data-state=not-in-game]::before{content:"…";z-index:1;bottom:3px;right:3px;color:white;background:#404040;border-radius:6px;font:700 14px/12px sans-serif;padding:0 3px 4px}
.skw-node[data-state=learned]{cursor:grab}
.skw-node:hover{filter:brightness(1.12)}
.skw-node.selected{outline:2px solid #11765b;outline-offset:2px;box-shadow:0 0 10px #33887399}
.skw-node:active{transform:translateY(1px)}
.skw-node-name{font:${T.emphasis} 15px/18px ${font};color:${C.ink};text-align:center;white-space:nowrap}
.skw-node-row{display:flex;justify-content:center;align-items:center;gap:6px}
.skw-node-lv{font:${T.emphasis} 13px/18px ${font};color:${C.sub};white-space:nowrap}
.skw-tag{display:inline-grid;place-items:center;padding:0 9px;border-radius:9px;font:${T.emphasis} 12.5px/18px ${font};color:#fff;white-space:nowrap;background:#2f6db4}
.skw-tag.buff{background:#2f8a3e}
.skw-tag.passive{background:#7c3fa8}
.skw-legend{display:flex;align-items:center;gap:18px;border-top:1px solid #d9bf8f;font:${T.emphasis} 14px/36px ${font};color:${C.ink};white-space:nowrap}
.skw-legend-item{display:flex;align-items:center;gap:6px}
.skw-legend-item i{width:11px;height:11px;border-radius:3px;background:#e0892f}
.skw-legend-item.ready i{background:#f2c66d;border:1px solid #b07d2a}
.skw-legend-item.locked i{background:#b7a58a}
.skw-legend-item.soon i{background:#8f8f8f}
.skw-legend-note{margin-left:auto;font-size:13px;color:${C.sub}}
.skw-detail{border-radius:12px;border:1px solid #997440;background:#142c2e;color:#fff1cd;box-shadow:inset 0 0 28px #0002}
.skw-detail-line{font:${T.emphasis} 14px/22px ${font};color:#cfddda;white-space:nowrap}
.skw-detail-name{font:${T.emphasis} 28px/38px ${font};color:#ffdc95;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.skw-detail-lv{font:${T.emphasis} 20px/30px ${font};text-align:right;white-space:nowrap}
.skw-pips{display:flex;gap:3px}
.skw-pips i{flex:1;border-radius:2px;background:#425a57}
.skw-pips i.on{background:#ffd581}
.skw-status{margin:0;font:${T.regular} 16px/22px ${font}}
.skw-status[data-block="not-in-game"],.skw-status[data-block="needs"],.skw-status[data-block="no-points"]{color:#ffc79b}
.skw-info,.skw-chain{border-radius:8px;background:#213d3d;border:1px solid #45605a;box-sizing:border-box}
.skw-info{display:grid;grid-template-columns:18px 1fr;column-gap:8px;align-content:center;padding:0 10px}
.skw-info-icon{grid-row:1/3;align-self:center;width:18px;height:18px}
.skw-info-label{font:${T.regular} 13px/16px ${font};color:#c7dddb}
.skw-info-value{font:${T.emphasis} 16px/22px ${font};white-space:nowrap}
.skw-chain{display:flex;align-items:center;flex-wrap:wrap;gap:0 8px;padding:0 10px}
.skw-chain-item{font:${T.emphasis} 13px/18px ${font};color:#ffc79b;white-space:nowrap}
.skw-chain-item.done{color:#89e4bc}
.skw-chain-item+.skw-chain-item::before{content:"→";margin-right:8px;color:#b6cac6}
.skw-levels{display:grid;grid-template-rows:25px 51px 28px 1fr}
.skw-level-head{display:flex;align-items:center;justify-content:space-between;font:${T.emphasis} 15px/21px ${font};color:#ffdc95}
.skw-level-head small{font:${T.regular} 12px/17px ${font};color:#c0d1cf}
.skw-delta{color:#8cebbf;font-size:14px}
.skw-values{display:flex;align-items:center;border-radius:8px;background:#223f3d;border:1px solid #47665d}
.skw-value{flex:1;display:grid;height:48px;align-content:center;position:relative;text-align:center;white-space:nowrap;color:#fff1cf;font:${T.regular} 13px/18px ${font}}
.skw-value b{font:${T.emphasis} 18px/23px ${font}}
.skw-value.plan{color:#ffcf78}
.skw-value.next{color:#8cebbf}
.skw-value+.skw-value::before{content:"→";position:absolute;left:-9px;top:14px;font-size:18px;color:#d8e0d9}
.skw-bonus-list{display:grid;grid-auto-rows:1fr}
.skw-bonus{display:grid;grid-template-columns:18px 43px 1fr auto;align-items:center;gap:5px;color:#ffeac7;border-top:1px solid #47615b99;white-space:nowrap;font:${T.regular} 13.5px/20px ${font}}
.skw-bonus i{display:grid;place-items:center;width:15px;height:15px;border:1px solid #829690;border-radius:4px;font:700 14px/15px Arial}
.skw-bonus img{width:14px;height:14px}
.skw-bonus small{padding:1px 7px;border-radius:5px;background:#315454;font:${T.emphasis} 12px/17px ${font}}
.skw-bonus[data-state=preview]{color:#c3d2ce}
.skw-bonus[data-state=active]{color:#8cebbf}
.skw-bonus[data-state=active] i{color:#11382c;background:#8cebbf}
.skw-bonus:is([data-state=planned],[data-state=next]){color:#ffcf78}
.skw-bonus:is([data-state=planned],[data-state=next]) small{background:#59462b}
.skw-bonus[data-state=planned] i{color:#453219;background:#ffcf78}
.skw-chain-item.draft{color:#ffcf78}
.skw-section{font:${T.emphasis} 14px/22px ${font};color:#ffdc95}
.skw-related{display:flex;gap:6px;align-items:center}
.skw-shortcut{flex:1;display:grid;place-items:center;cursor:pointer;border-radius:7px;border:1px solid transparent;background:transparent;height:42px;padding:0}
.skw-shortcut .skw-art{position:relative;width:38px;height:38px}
.skw-shortcut:hover{background:#335353}
.skw-shortcut[aria-pressed=true]{color:#ffdf97;background:#304946;border-color:#ad8f56}
.skw-tip{font-size:15px;display:grid;align-content:center;text-align:center;color:#c9e7dc}
.skw-plan{box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;color:#452f23;background:#fff2d4;border:1px solid #bb9255;border-radius:11px;box-shadow:0 2px 3px #63461722;text-align:center}
.skw-plan-title{background:#1b4841;color:#fff0cb;font:${T.emphasis} 18px/42px ${font}}
.skw-summary{font:${T.emphasis} 15px/35px ${font};color:#70421a;background:#f4dca7}
.skw-changes{display:flex;flex:1;flex-direction:column;gap:5px;padding:8px;min-height:0;overflow-y:auto}
.skw-placeholder,.skw-plan-note{white-space:pre-line;font:${T.regular} 14px/22px ${font};color:#715135}
.skw-placeholder{margin:auto}
.skw-plan-note{padding:8px 0;border-top:1px solid #dec393;font-size:13px;line-height:19px}
.skw-change{display:grid;grid-template-columns:35px 1fr;text-align:left;column-gap:8px;align-items:center;cursor:pointer;border:1px solid #d2b678;border-radius:7px;background:#fff9e9;color:#38261c;padding:6px;font:${T.emphasis} 14px/19px ${font};white-space:nowrap}
.skw-change img{width:35px;height:35px;grid-row:1/3;border-radius:6px}
.skw-change span{color:#146655;font-size:13px}
.skw-change:hover,.skw-change[aria-pressed=true]{background:#ffedb7;border-color:#9e6318}
.skw-node.planned::before{content:"+";z-index:1;right:-6px;top:-5px;width:18px;height:18px;background:#146958;color:#fff9da;font:bold 17px/17px sans-serif;border:1px solid #ffdf93;border-radius:50%}
.skw-node.preview-only{cursor:pointer}
.skw-node-lv.planned{color:#106451}
.skw-pips i.planned{background:#68e2be}
.skw-minus,.skw-reset,.skw-confirm{border:0;padding:0;cursor:pointer;font:${T.emphasis} 17px/1.35 ${font};color:${C.ink};background:transparent}
.skw-minus{font-size:25px;border-radius:8px;background:#294846;color:#ffdf9d;border:1px solid #b69765}
.skw-reset{border-image:url("${v109Art("btn-secondary")}") 0 36 fill / 0 18px stretch}
.skw-confirm{border-image:url("${v109Art("btn-primary")}") 0 36 fill / 0 18px stretch;color:#fff2c3;font-size:18px}
:is(.skw-minus,.skw-reset,.skw-confirm):enabled:hover{filter:brightness(1.15)}
:is(.skw-minus,.skw-reset,.skw-confirm):enabled:active{transform:translateY(1px)}
:is(.skw-minus,.skw-reset,.skw-confirm):disabled{cursor:default;opacity:.54;filter:saturate(.55)}
.skw-up{padding:0 24px;justify-content:space-between;gap:12px}
.skw-up span:last-child{flex:0 0 auto}
.skw-up-main{font:${T.emphasis} 18px ${font}}
.skw-up-cost{font:${T.emphasis} 14px ${font};color:${C.sub}}
`;
  document.head.appendChild(style);
}
