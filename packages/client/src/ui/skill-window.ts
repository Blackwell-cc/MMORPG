// หน้าต่างสกิลแบบ B (G4.6 · แชมป์ 15 ธ.ค. 2026) เปิดจากปุ่ม "สกิล" ในเมนู
// ผังตาม previews/skills/design/outputs/v47-skill-layout-B-lv5.png (เจ้าของอนุมัติแบบ B 10 ธ.ค.) · วางบนผัง D2 1440 × 810
// ข้อมูลจริงเท่านั้น: ระดับ แต้มสกิล มาจาก S2C.growth · ปุ่มอัปส่ง C2S.learnSkills ครั้งละ 1 ระดับ (ระดับเป้าหมาย) แล้วรอผล
// ไม่แสดงสิ่งที่เกมยังไม่มีข้อมูล: คำอธิบาย ความเสียหาย คูลดาวน์ โบนัสตามระดับ ปุ่มเส้นทางอาชีพ และ 5 สกิลในภาพที่ไม่มีในตารางเกม
// ภาพ: ใช้ของที่มีอยู่ (กรอบ D2 ไอคอนแผ่น HUD ปุ่มยืนยันทอง) · ไอคอนสกิลของ Codex ยังไม่ส่งเข้าเกม สกิลอื่นนอกจากดาบกวาดใช้ไอคอนดาบไขว้ชั่วคราว
// ลากสกิลที่เรียนแล้วไปแถบลัด: เรียก deps.beginSkillDrag (API ของทีมแถบลัดใน ui/hotbar-drag.ts) ไม่มีระบบลากของตัวเอง

import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { ICON } from "../art/hud/paint.ts";
import { D2_BOARD_IMAGE, D2_CLOSE, D2_COLORS as C, D2_CONFIRM_IMAGE, D2_CREST, D2_TYPE as T, d2BorderImage, d2Fit } from "../art/ui/v86-art.ts";
import {
  learnBlock,
  lineCount,
  needChain,
  nextRankRequest,
  nodeState,
  rankOf,
  SKILL_LINES,
  SKILL_NODES,
  SKILL_WINDOW as W,
  skillLinks,
  type NodeState,
  type SkillLineId,
} from "../logic/skill-tree.ts";
import { TH } from "../logic/text-th.ts";
import type { GrowthOutcome, GrowthView, ShopActions } from "../view/renderer.ts";
import { boxOf, ensureStyle as ensureD2Style, hudIcon, keepInside, place, skin } from "./shop-d2.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-skill-window-style";
/** ไอคอนสกิลจากแผ่นไอคอน HUD (ชั่วคราว จนกว่าภาพสกิล V44 ของ Codex จะเข้าเกม) */
const SKILL_ICON: Readonly<Record<string, number>> = { "warrior.skill1": ICON.flameSword };
const iconOf = (id: string): number => SKILL_ICON[id] ?? ICON.crossedSwords;

export interface SkillWindowDeps {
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
  private readonly lineCounts = new Map<SkillLineId, HTMLElement>();
  private readonly nodes: NodeUi[] = [];
  private readonly dt: {
    ico: HTMLElement;
    line: HTMLElement;
    kind: HTMLElement;
    name: HTMLElement;
    lv: HTMLElement;
    pips: HTMLElement;
    status: HTMLElement;
    mana: HTMLElement;
    chain: HTMLElement;
    btn: HTMLButtonElement;
    btnMain: HTMLElement;
    btnCost: HTMLElement;
  };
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
    this.preload = [D2_CREST, D2_CLOSE].map((url) => {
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
    place(pill, 904, 14, 230, 36);
    el("span", "skw-star", pill).textContent = "✦";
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
      place(h, 30, line.y - 14, 220, 28);
      el("span", "skw-line-name", h).textContent = TH.skills.lines[line.id] ?? line.id;
      this.lineCounts.set(line.id, el("span", "skw-line-count", h));
    }
    for (const [id, n] of Object.entries(SKILL_NODES)) this.nodes.push(this.buildNode(id, n.x, n.y));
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
    skin(d, "cart");
    const ico = el("div", "skw-detail-ico d2-skin d2-abs", d);
    place(ico, 20, 17, 56, 56);
    skin(ico, "slot-selected");
    const line = el("span", "skw-detail-line d2-abs", d);
    place(line, 88, 16, 60, 22);
    const kind = el("span", "skw-tag d2-abs", d);
    place(kind, 150, 16, 56, 22);
    const name = el("b", "skw-detail-name d2-abs", d);
    place(name, 88, 40, 230, 38);
    const lv = el("span", "skw-detail-lv d2-abs", d);
    place(lv, 318, 26, 130, 30);
    const pips = el("div", "skw-pips d2-abs", d);
    place(pips, 338, 60, 110, 8);
    const status = el("p", "skw-status d2-abs", d);
    place(status, 21, 92, 426, 44);
    const manaBox = el("div", "skw-info d2-abs", d);
    place(manaBox, 21, 141, 137, 50);
    el("span", "skw-info-label", manaBox).textContent = TH.skills.mana;
    const mana = el("b", "skw-info-value", manaBox);
    const needsTitle = el("span", "skw-section d2-abs", d);
    place(needsTitle, 21, 206, 200, 26);
    needsTitle.textContent = TH.skills.needsTitle;
    const chain = el("div", "skw-chain d2-abs", d);
    place(chain, 21, 238, 426, 50);
    const btn = el("button", "d2-confirm d2-abs skw-up", d);
    btn.type = "button";
    place(btn, 21, 527, 426, 41);
    btn.style.setProperty("--d2-next", D2_CONFIRM_IMAGE("next.png"));
    btn.style.setProperty("--d2-next-hover", D2_CONFIRM_IMAGE("next-hover.png"));
    btn.style.setProperty("--d2-next-pressed", D2_CONFIRM_IMAGE("next-pressed.png"));
    const btnMain = el("span", "skw-up-main", btn);
    const btnCost = el("span", "skw-up-cost", btn);
    btn.addEventListener("click", () => this.learnSelected());
    this.dt = { ico, line, kind, name, lv, pips, status, mana, chain, btn, btnMain, btnCost };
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
    this.root.hidden = true;
    document.removeEventListener("keydown", this.onKey);
    window.removeEventListener("resize", this.onResize);
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  // ---------- ข้อมูลจากฉาก ----------

  setGrowth(g: GrowthView): void {
    this.growth = { ...g, ...(g.skillRanks ? { skillRanks: { ...g.skillRanks } } : {}) };
    if (this.opened) this.render();
  }

  setActions(a: ShopActions): void {
    this.actions = a;
    if (this.opened) this.render();
  }

  growthOutcome(o: GrowthOutcome): void {
    if (o.kind !== "skills") return;
    this.pending = false;
    if (this.opened) this.render();
  }

  // ---------- สร้าง ----------

  private buildNode(id: string, x: number, y: number): NodeUi {
    const def = SKILL_BY_ID.get(id);
    const half = W.node / 2;
    const btn = el("button", "skw-node d2-skin d2-abs", this.board);
    btn.type = "button";
    place(btn, x - half, y - half, W.node, W.node);
    btn.dataset.skill = id;
    hudIcon(iconOf(id), btn, W.icon, "skw-node-ico");
    btn.addEventListener("click", () => {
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
    const ranks = g?.skillRanks;
    const points = g?.skillPoints;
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
      n.btn.classList.toggle("selected", n.id === this.selected);
      n.btn.style.setProperty("--d2-skin", skinVar(state, n.id === this.selected));
      n.btn.setAttribute("aria-label", `${SKILL_BY_ID.get(n.id)?.name ?? n.id} ${TH.skills.lv(rank)}`);
      n.lv.textContent = state === "ready" ? TH.skills.learnable : rank > 0 ? TH.skills.lv(rank) : "";
    }
    this.renderDetail();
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

  private renderDetail(): void {
    const id = this.selected;
    const def = SKILL_BY_ID.get(id);
    const g = this.growth;
    const ranks = g?.skillRanks;
    const rank = rankOf(ranks, id);
    const dt = this.dt;
    dt.ico.replaceChildren();
    hudIcon(iconOf(id), dt.ico, 48, "skw-node-ico");
    dt.ico.dataset.state = nodeState(id, ranks, g?.skillPoints);
    const node = SKILL_NODES[id];
    dt.line.textContent = node ? (TH.skills.lines[node.line] ?? "") : "";
    dt.kind.className = `skw-tag d2-abs ${def?.kind ?? ""}`;
    dt.kind.textContent = TH.skills.kinds[def?.kind ?? ""] ?? "";
    dt.name.textContent = def?.name ?? id;
    dt.lv.textContent = def ? TH.skills.lvOf(rank, def.maxRank) : "";
    dt.pips.replaceChildren();
    for (let i = 0; i < (def?.maxRank ?? 0); i++) el("i", i < rank ? "on" : "", dt.pips);
    const block = learnBlock(id, ranks, g?.skillPoints);
    dt.status.textContent = block ? (TH.skills.block[block] ?? "") : TH.skills.dragTip;
    dt.status.dataset.block = block ?? "";
    dt.mana.textContent = TH.skills.manaValue(def?.mpCost ?? 0);
    // ห่วงโซ่เงื่อนไข: ผ่านแล้ว (ทึบ) / ยังไม่ผ่าน (จาง)
    dt.chain.replaceChildren();
    const chain = needChain(id);
    if (chain.length === 0) el("span", "skw-chain-item done", dt.chain).textContent = TH.skills.noNeeds;
    for (const c of chain) {
      const done = rankOf(ranks, c.skillId) >= c.rank;
      const name = SKILL_BY_ID.get(c.skillId)?.name ?? c.skillId;
      el("span", `skw-chain-item ${done ? "done" : ""}`, dt.chain).textContent = done ? TH.skills.needDone(name, c.rank) : TH.skills.needTodo(name, c.rank);
    }
    const left = Math.max(0, (g?.skillPoints ?? 0) - 1);
    dt.btnMain.textContent = this.pending ? TH.skills.sending : def && rank >= def.maxRank ? TH.skills.block.max! : TH.skills.up(rank + 1);
    dt.btnCost.textContent = this.pending || block ? "" : TH.skills.upCost(left);
    dt.btn.disabled = this.pending || block !== undefined || !this.actions?.learnSkills;
    dt.btn.classList.toggle("busy", this.pending);
  }

  private learnSelected(): void {
    const g = this.growth;
    if (this.pending || learnBlock(this.selected, g?.skillRanks, g?.skillPoints) !== undefined) return;
    if (this.actions?.learnSkills?.(nextRankRequest(this.selected, g?.skillRanks))) this.pending = true;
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

/** กรอบช่องสกิลตามสถานะ: เรียนแล้ว/เลือกอยู่ = slot-selected · เรียนได้ = slot-item · อื่น ๆ = slot-empty (ภาพเทาทำด้วยโค้ด) */
function skinVar(state: NodeState, selected: boolean): string {
  return d2BorderImage(selected || state === "learned" ? "slot-selected" : state === "ready" ? "slot-item" : "slot-empty");
}

export function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  const font = `${T.font},Tahoma,sans-serif`;
  style.textContent = `
.skw-head{color:${C.text}}
.skw-sub{font:${T.emphasis} 17px/36px ${font};color:#e9dcae;white-space:nowrap;border-left:1px solid #c8a26188;padding-left:14px}
.skw-points{display:flex;align-items:center;gap:8px;padding:0 14px;border-radius:8px;border:1px solid #c8a261;background:#0f2f27;font:${T.emphasis} 16px/34px ${font};color:#fff4d6;white-space:nowrap;box-sizing:border-box}
.skw-star{color:#f2c66d;font-size:18px}
.skw-board,.skw-detail{box-sizing:border-box}
.skw-links{pointer-events:none}
.skw-link{position:absolute;display:block;background:repeating-linear-gradient(90deg,#9b7a48 0 5px,transparent 5px 9px)}
.skw-link[style*="width: 2px"]{background:repeating-linear-gradient(180deg,#9b7a48 0 5px,transparent 5px 9px)}
.skw-link.met{background:#c06a2c}
.skw-link-lv{position:absolute;display:grid;place-items:center;border-radius:5px;border:1px solid #b99868;background:${C.card};font:${T.emphasis} 13px/20px ${font};color:${C.sub};white-space:nowrap}
.skw-link-lv.met{background:#c0612a;border-color:#8a3f17;color:#fff4d6}
.skw-line{display:flex;align-items:baseline;gap:8px;font:${T.emphasis} 20px/28px ${font};color:#b5532a;white-space:nowrap}
.skw-line-count{font-size:15px;color:${C.sub}}
.skw-node{cursor:pointer;border:0;background:none;padding:0;display:grid;place-items:center}
.skw-node[data-state="locked"] .skw-node-ico,.skw-node[data-state="not-in-game"] .skw-node-ico,.skw-detail-ico[data-state="locked"] .skw-node-ico,.skw-detail-ico[data-state="not-in-game"] .skw-node-ico{filter:grayscale(1) brightness(.85);opacity:.7}
.skw-node[data-state="learned"]{cursor:grab}
.skw-node:active{transform:translateY(1px)}
.skw-node-ico{pointer-events:none}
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
.skw-detail-ico{display:grid;place-items:center}
.skw-detail-line{font:${T.emphasis} 14px/22px ${font};color:${C.sub};white-space:nowrap}
.skw-detail-name{font:${T.emphasis} 28px/38px ${font};color:#b5532a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.skw-detail-lv{font:${T.emphasis} 20px/30px ${font};color:${C.ink};text-align:right;white-space:nowrap}
.skw-pips{display:flex;gap:3px}
.skw-pips i{flex:1;border-radius:2px;background:#d8c7a3}
.skw-pips i.on{background:#e0892f}
.skw-status{margin:0;font:${T.regular} 15px/22px ${font};color:${C.ink}}
.skw-status[data-block="not-in-game"],.skw-status[data-block="needs"],.skw-status[data-block="no-points"]{color:#a4472a}
.skw-info{display:flex;flex-direction:column;justify-content:center;padding:0 12px;border-radius:8px;background:#f3e4c2;border:1px solid #d9bf8f;box-sizing:border-box}
.skw-info-label{font:${T.regular} 13px/18px ${font};color:${C.sub}}
.skw-info-value{font:${T.emphasis} 17px/22px ${font};color:${C.ink}}
.skw-section{font:${T.emphasis} 17px/26px ${font};color:#b5532a}
.skw-chain{display:flex;align-items:center;gap:10px;padding:0 12px;border-radius:8px;background:#f3e4c2;border:1px solid #d9bf8f;box-sizing:border-box;overflow:hidden}
.skw-chain-item{font:${T.emphasis} 13.5px/18px ${font};color:#a4472a;white-space:nowrap}
.skw-chain-item.done{color:#2f8a3e}
.skw-chain-item+.skw-chain-item::before{content:"→";margin-right:10px;color:${C.sub}}
.skw-up{padding:0 18px;justify-content:center;gap:16px}
.skw-up-main{font:${T.emphasis} 18px ${font}}
.skw-up-cost{font:${T.emphasis} 14px ${font};color:${C.sub}}
`;
  document.head.appendChild(style);
}
