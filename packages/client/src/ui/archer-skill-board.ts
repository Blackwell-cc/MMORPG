import { show as showPath } from "./archer-ii.mjs";
// G5.34 · only server-backed skills may be learned.
// (G5.104 เจ้าของสั่ง 27 ธ.ค.) ไม่มีโหมดลองผังแล้ว: ผังนี้ใช้แต้มจริงของตัวละครอย่างเดียว
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { PULSE, MARK, SIGHT, archerRange, ROOTS, DEW, THORNS, SEED, BURST, EMBER, RAIN, BRAND, WING, PIERCE, TEMPEST, VOLLEY } from "@upclass/shared/data/archer.ts";
import { SKILL_RESET } from "@upclass/shared/data/novice-skills.ts";
import type { GrowthView } from "../view/renderer.ts";
import {
  ARCHER_IDS, ARCHER_PATHS, ARCHER_SHARED, ARCHER_SKILLS, archerElement, available,
  initialPlan, planBlock, requirements, spent, type ArcherId, type ArcherPlan,
} from "../logic/archer-skills.ts";
import { SKILL_LINES, SKILL_NODES } from "../logic/skill-tree.ts";
import { sightDexOf } from "../logic/stat-plan.ts";
import { skillManaText } from "../logic/skill-mana.ts";
import { TH } from "../logic/text-th.ts";
import { tapWords } from "../logic/touch-text.ts";
import { boxOf, place } from "./shop-d2.ts";
import { createSkillFrame, createSkillNode, drawSkillLink } from "./skill-frame.ts";
import { el } from "./town-panels.ts";
import { SkillResetButton } from "./skill-reset.ts";
import type { ResetState } from "../logic/skill-reset.ts";
import "./archer-skill-board.css";

/** (G4.8) ข้อมูลที่ปุ่มรีเซ็ตแต้มของ Archer ต้องได้จากหน้าต่างสกิล (แต้มที่ได้คืนนับในผังนี้) */
export interface ArcherResetDeps {
  info(): Omit<ResetState, "refund" | "needsTicket">;
  send(): boolean;
  /** (G4.41) พาไปหาครูนาเดีย */
  go(): void;
}

export const liveSkills = [VOLLEY, PIERCE, WING, TEMPEST, BRAND, RAIN, EMBER, BURST, SEED, THORNS, DEW, ROOTS, SIGHT, MARK, PULSE] as const;
type LiveId = typeof liveSkills[number]["codexId"];
const isLive = (id: ArcherId) => liveSkills.some(s => s.codexId === id);

// Approved Archer 05 illustration. Only the indicated artwork rectangles are visible.
// All names, values, paths and controls are live DOM, including the three revised passive names.
type Rect = readonly [number, number, number, number];
export const ART: Record<Exclude<ArcherId,"tempest">, Rect> = {
  sight: [311,134,100,98], mark: [562,135,104,97], quiver: [818,135,101,98],
  volley: [152,376,109,84], pierce: [418,344,88,69], wing: [815,377,109,83],
  brand: [153,572,106,82], rain: [418,551,88,62], ember: [418,637,88,67], burst: [815,571,109,82],
  seed: [152,751,109,79], thorns: [418,738,88,57], dew: [418,819,88,69], roots: [815,751,109,79],
};

const branches = [
  { name: "ไล่เงา", tone: "#196a97", role: "ยิงต่อเนื่องและเคลื่อนที่" },
  { name: "ตีตรา", tone: "#ae4920", role: "เผาเป้าหมายและระเบิดเป็นวง" },
  { name: "พงไพร", tone: "#207455", role: "ตรึงศัตรูและฟื้นพลัง" },
] as const;
const kinds = { "บัฟ": "buff", "กดใช้": "active", "ติดตัว": "passive" };
const element = {
  wind: { label: "ธาตุลม", path: '<path d="M3 9h11a3 3 0 1 0-3-3M2 13h16a3 3 0 1 1-3 3M5 17h4a2 2 0 1 1-2 2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' },
  fire: { label: "ธาตุไฟ", path: '<path fill="currentColor" d="M12 1c3 3 5 6 4 10 2-1 3-3 3-4 6 10-1 15-6 15 3-3 1-6-1-8 0 3-5 4-2 8C2 20 1 13 7 7c0 2 0 3 1 4 0-4 5-5 4-10Z"/>' },
  plant: { label: "ธาตุพืช", path: '<path fill="currentColor" d="M3 17C0 4 13 6 21 2c0 8 0 19-14 18l10-12C10 13 7 17 4 22H1l2-5Z"/>' },
  shared: { label: "ทุกธาตุ", path: '<path fill="currentColor" fill-rule="evenodd" d="m12 0 4 8 7 4-7 4-4 8-4-8-7-4 7-4Zm0 7-4 5 4 5 4-5Z"/>' },
};

export function setArcherIcon(art: HTMLElement, id: ArcherId) {
  if (id === "tempest") {
    art.style.backgroundImage = "url('/art/archer-skills/tempest.svg')";
    art.style.backgroundSize = "cover";
    art.style.backgroundPosition = "center";
    return;
  }
  art.style.backgroundImage = "";
  const [x,y,w,h] = ART[id];
  art.style.backgroundSize = `${167200/w}% ${94100/h}%`;
  art.style.backgroundPosition = `${100*x/(1672-w)}% ${100*y/(941-h)}%`;
}

function icon(parent: HTMLElement, id: ArcherId, badge = false) {
  setArcherIcon(el("span", "skw-node-ico as-art", parent), id);
  if (!badge) return;
  const key = archerElement(id);
  const medallion = el("span", "as-element", parent);
  medallion.dataset.element = key;
  medallion.title = element[key].label;
  medallion.setAttribute("aria-hidden", "true");
  medallion.innerHTML = `<svg viewBox="0 0 24 24">${element[key].path}</svg>`;
}

type Point = { x: number; y: number };
type NodeUI = ReturnType<typeof createSkillNode> & Point;

const keepInside = (e: Event): void => e.stopPropagation();

export class ArcherSkillBoard {
  readonly frame: HTMLElement;
  private readonly ui: ReturnType<typeof createSkillFrame>;
  private readonly nodes = new Map<ArcherId, NodeUI>();
  private readonly counts: HTMLElement[] = [];
  private selected: ArcherId = "volley";
  private plan = initialPlan();
  private budget = 0;
  private accepted: ArcherPlan = initialPlan();
  private feedback = "";
  /** (G15.72) เหตุที่อัปสกิลไม่สำเร็จครั้งล่าสุด */
  private why = "";

  private readonly liveNote: HTMLElement;
  private pending = false;
  private baseDex: number = GROWTH.stats.base.dex;
  private ranks = initialPlan();
  private submitted: LiveId = "volley";
  private points = 0;
  /** (G4.8) ปุ่มหัวหน้าต่าง: รีเซ็ตแต้ม */
  private readonly resetPoints?: SkillResetButton;
  private needsTicket = false;

  sync(g?: GrowthView) {
    this.needsTicket = g?.skillResetNeedsTicket === true;
    const rank = g?.skillRanks?.[VOLLEY.id];
    if (rank === undefined || g?.skillPoints === undefined) return;
    const ranks = { ...initialPlan() };
    for (const skill of liveSkills) ranks[skill.codexId] = g.skillRanks?.[skill.id] ?? skill.startRank;
    const changed = liveSkills.some(s => this.ranks[s.codexId] !== ranks[s.codexId]);
    // (G5.78) หักเท่าที่เซิร์ฟเวอร์บวกจริง (ไม่ถือธนู = 0) ค่าเดียวกับหน้าตัวละคร
    const dex = g.stats ? g.stats.dex - sightDexOf(g) : this.baseDex;
    if (!changed && this.points === g.skillPoints && dex === this.baseDex) return;
    this.baseDex = dex;
    const reset = changed || spent(this.plan) - spent(this.accepted) > g.skillPoints;
    this.ranks = ranks;
    this.points = g.skillPoints;
    this.loadLive(reset);
    if (!this.frame.hidden) this.render();
  }

  private loadLive(reset = true) {
    this.accepted = { ...initialPlan(), ...this.ranks };
    this.plan = reset ? this.accepted : this.plan;
    this.budget = this.points + spent(this.accepted);
  }

  /** (G4.8) ผลรีเซ็ตมาแล้ว: ข้อมูลใหม่มาทาง sync · วาดปุ่มใหม่ */
  resetOutcome() {
    if (!this.frame.hidden) this.render();
  }

  outcome(ok: boolean, why: string = TH.skills.fail) {
    if (!this.pending) return;
    this.pending = false;
    this.why = ok ? "" : why;
    // (G5.117) ไม่สำเร็จหรือไม่มีคำตอบ: แต้มที่วางไว้ยังอยู่ กดยืนยันอีกครั้งได้
    this.loadLive(ok);
    const id = this.submitted;
    const hint = id === PULSE.codexId ? "ยิงท่าหมู่ให้โดนอย่างน้อย 3 ตัวต่อชุด"
      : id === MARK.codexId ? "เล็งตัวเดิมแล้วกดสกิลหลักค้าง 4 ชุด"
      : id === SIGHT.codexId ? "ติดตัวทันที · ดูค่า DEX ในหน้าตัวละคร"
      : id === ROOTS.codexId ? "กดได้ทันทีรอบตัว · ไม่ต้องเลือกเป้า"
      : id === DEW.codexId ? "ติดตัวอัตโนมัติ · ยิงศรฝังเมล็ดหรือหนามบานสะพรั่ง"
      : id === EMBER.codexId ? "ติดตัวอัตโนมัติ · ยิงไฟซ้ำขณะมีรอยไหม้" : tapWords("ลากไอคอนที่เรียนแล้วไปวางช่องด้านล่างได้");
    // (G15.72) อยู่ที่สกิลที่เปิดดูอยู่ ไม่เด้งกลับไปสกิลที่ส่ง
    this.select(this.selected, !ok ? why : this.selected === id ? `อัปเป็น Lv. ${this.ranks[id]} แล้ว · ${hint}` : TH.skills.learnedNow);
  }

  constructor(stage: HTMLElement, close: () => void, openCareer: () => void,
    private readonly learn: (ranks: Record<string, number>) => boolean,
    private readonly drag?: (skillId:string, e:PointerEvent) => void,
    reset?: ArcherResetDeps) {
    const ui = this.ui = createSkillFrame(stage, "ผังสกิลนักธนู", "Archer · คลาส 1", close);
    this.frame = ui.frame;
    if (reset) this.resetPoints = new SkillResetButton(ui.summary, ui.frame, {
      state: () => {
        const info = reset.info();
        const refund = liveSkills.reduce((n, sk) => n + Math.max(0, this.ranks[sk.codexId] - sk.startRank), 0);
        return { ...info, refund, needsTicket: this.needsTicket, pending: info.pending || this.pending };
      },
      send: () => reset.send(),
      go: () => reset.go(),
    });
    this.liveNote = el("div","skw-plan-note",ui.planPanel);
    this.liveNote.textContent = "กดยืนยันเพื่อใช้แต้มของตัวละคร";
    this.loadLive();
    ui.frame.classList.add("as-frame");
    const add = (id: ArcherId, point: Point) => {
      const {name, kind} = ARCHER_SKILLS[id];
      const node = createSkillNode(ui.board, id, name, kinds[kind], point.x, point.y);
      icon(node.btn, id, true);
      node.btn.onclick = () => this.select(id);
      const def = liveSkills.find(s=>s.codexId===id);
      if (def && def.kind !== "passive") node.btn.addEventListener("pointerdown", e => {
        if (this.ranks[def.codexId]>0) this.drag?.(def.id,e);
      });
      this.nodes.set(id, { ...node, x: point.x, y: point.y });
    };
    const heading = (name: string, color: string, x: number, y: number, startId?: ArcherId, hint?: string) => {
      const title = el(startId ? "button" : "div", "skw-line d2-abs", ui.board);
      // Preserve the former quick links to each branch on the class 1 board.
      if (startId) {
        title.title = hint ?? "";
        title.setAttribute("aria-label", "ดูสกิลแรกของสาย" + name);
        title.onclick = () => this.select(startId);
      }
      title.style.color = color;
      place(title, x, y - 14, 170, 28);
      el("span", "skw-line-name", title).textContent = name;
      this.counts.push(el("span", "skw-line-count", title));
    };
    // Reuse the four V47 columns. The two prerequisites in each lane converge
    // before the finisher. The last column has independent, multi-path gates.
    const anchors = Object.values(SKILL_NODES);
    const columns = [...new Set(anchors.map(n => n.x))].sort((a,b) => a-b);
    const left = columns[0]!, fork = columns[1]!, join = columns[2]!, right = columns[3]!;
    ARCHER_PATHS.forEach(([base, area, passive, special], i) => {
      const branch = branches[i]!;
      const line = SKILL_LINES[i]!;
      const rows = anchors.filter(n => n.line === line.id);
      const y = rows.find(n => n.x === left)!.y;
      heading(branch.name, branch.tone, 30, line.y, base, branch.role);
      add(base, { x:left, y });
      add(area, { x:fork, y:Math.min(...rows.map(n => n.y)) - (2-i) });
      add(passive, { x:fork, y:Math.max(...rows.map(n => n.y)) - (2-i) });
      add(special, { x:join, y });
      add(ARCHER_SHARED[i]!, { x:right, y });
    });
    heading("สกิลร่วม", "#855a21", 589, SKILL_LINES[0]!.y);

    ui.note.hidden = true;
    const path = el("button","arc-path-entry",ui.legend);
    path.textContent = "ดูสกิลคลาส 2  ›";
    path.onclick = () => {
      showPath();
      // (G5.205) คลิกในหน้าต่างคลาส 2 ต้องไม่ถึงเกม ไม่งั้น Archer ยิงลม (ฟังก์ชันเดิม ผูกซ้ำไม่เพิ่ม)
      const dialog = document.querySelector("dialog.arc-ii");
      for (const type of ["pointerdown", "mousedown", "touchstart", "wheel"]) dialog?.addEventListener(type, keepInside, { passive: true });
    };
    const note=ui.legend.querySelector<HTMLElement>(".skw-legend-note");
    if(note)note.hidden=true;
    ui.career.setAttribute("aria-haspopup", "dialog");
    ui.career.onclick = () => {
      ui.planPanel.hidden = true;
      openCareer();
    };
    if (!reset) ui.summary.onclick = () => {
      ui.planPanel.hidden = !ui.planPanel.hidden;
    };
    ui.minus.onclick = () => this.change(-1);
    ui.dt.btn.onclick = () => this.change(1);
    ui.reset.onclick = () => {
      this.loadLive();
      this.select(this.selected, "ล้างแผนแล้ว");
    };
    ui.confirm.onclick = () => {
      if (this.pending) return;
      const ranks: Record<string, number> = {};
      const upgrades = liveSkills.filter(s => this.plan[s.codexId] > this.ranks[s.codexId]);
      if (!upgrades.length) return;
      for (const { id, codexId } of upgrades) ranks[id] = this.plan[codexId];
      this.submitted = (upgrades.find(s => s.codexId === this.selected) ?? upgrades[upgrades.length - 1]!).codexId;
      this.pending = this.learn(ranks);
      this.why = this.pending ? "" : TH.skills.unsent;
      this.select(this.selected, this.pending ? TH.skills.sending : TH.skills.unsent);
    };
  }

  /** (G4.41) */
  askReset() { this.resetPoints?.askNow(); }

  dismissPanel() {
    if (this.resetPoints?.dismiss()) return true;
    if (this.ui.planPanel.hidden) return false;
    this.ui.planPanel.hidden = true;
    this.ui.summary.focus();
    return true;
  }

  private select(id: ArcherId, feedback = "") {
    this.ui.planPanel.hidden = true;
    this.selected = id;
    this.feedback = feedback;
    this.render();
  }

  private change(delta: 1 | -1) {
    const id = this.selected;
    if (this.pending || !isLive(id) || (delta < 0 && this.plan[id] <= this.accepted[id])) return;
    if (planBlock(this.plan, id, delta, this.budget)) return;
    this.plan = { ...this.plan, [id]: this.plan[id] + delta };
    this.select(id);
  }

  show() {
    this.frame.hidden = false;
    if (!this.pending) this.loadLive();
    this.select(this.selected);
  }

  read(open: boolean, fit: { x: number; y: number; scale: number }) {
    return {
      open, fit: { ...fit }, frame: boxOf(this.frame), selected: this.selected,
      points: this.budget - spent(this.plan), plan: { ...this.plan },
      nodes: Array.from(this.nodes, ([id, {btn}]) => ({
        id, rank: this.plan[id], state: btn.dataset.state, box: boxOf(btn),
        tag: ARCHER_SKILLS[id].kind, selected: id === this.selected,
      })),
      detail: { name: ARCHER_SKILLS[this.selected].name, chain: requirements(this.selected, this.plan) },
    };
  }

  private render() {
    const {ui, plan, selected} = this;
    const base = this.accepted;
    const used = spent(plan) - spent(base);
    const paid = ARCHER_IDS.filter(id => plan[id] > base[id]);
    ui.points.textContent = TH.skills.points(this.points - used);
    // (G4.8) ปุ่มนี้คือรีเซ็ตแต้ม (จำนวนสกิลและแต้มในแผนอยู่ที่ปุ่มยืนยัน)
    this.resetPoints?.render();
    ui.confirm.disabled = ui.reset.disabled = !used || this.pending;
    ui.confirm.textContent = this.pending ? TH.skills.sending : used ? `ยืนยันอัปสกิล · ${paid.length} สกิล · ${used} แต้ม` : "ยืนยันอัปสกิล";
    ui.changes.replaceChildren();
    if (!used) el("span", "skw-placeholder", ui.changes).textContent = "เลือกสกิลจากผังแล้วกดวางแต้ม";
    for (const id of paid) {
      const row = el("button", "skw-change", ui.changes);
      row.setAttribute("aria-pressed", String(id === selected));
      icon(row, id);
      el("b", "", row).textContent = ARCHER_SKILLS[id].name;
      el("span", "", row).textContent = `Lv. ${base[id]} → ${plan[id]}`;
      row.onclick = () => this.select(id);
    }
    [...ARCHER_PATHS, ARCHER_SHARED].forEach((ids,i) => {
      this.counts[i]!.textContent = `${ids.filter(id => plan[id]).length}/${ids.length}`;
    });
    const sources = new Set(requirements(selected, plan).flatMap(r => r.candidates));
    for (const [id, {btn, lv}] of this.nodes) {
      const rank = plan[id];
      const ready = isLive(id) && available(plan, id);
      const added = rank > this.accepted[id];
      btn.dataset.state = rank ? "learned" : ready ? "ready" : "locked";
      btn.classList.toggle("selected", id === selected);
      btn.classList.toggle("planned", added);
      btn.classList.toggle("as-source", archerElement(selected) === "shared" && sources.has(id));
      btn.setAttribute("aria-pressed", String(id === selected));
      const {name,kind} = ARCHER_SKILLS[id];
      const badge = element[archerElement(id)].label;
      lv.textContent = rank ? TH.skills.lv(rank) : ready ? TH.skills.learnable : "";
      lv.classList.toggle("planned", added);
      btn.title = `${name} · ${badge} · ${kind} · ${lv.textContent || "ยังล็อก"}`;
      btn.setAttribute("aria-label", btn.title);
    }
    this.renderLinks();
    this.renderDetail();
  }

  private renderLinks() {
    const {links} = this.ui;
    links.replaceChildren();
    ARCHER_PATHS.forEach(([, area, passive, end], i) => {
      for (const to of [area, passive, end]) {
        const gates = requirements(to, this.plan);
        for (const {candidates, label, met} of gates) {
          const from = candidates[0]!;
          drawSkillLink(links, this.nodes.get(from)!, this.nodes.get(to)!, branches[i]!.tone,
            `${from}>${to}`, label, met, { join: to === end, allMet: gates.every(g => g.met) });
        }
      }
    });
    // A single arrow from the neighbouring finisher would imply a false prerequisite.
    // Use named group gates, with selectable individual sources in the detail panel.
    for (const to of ARCHER_SHARED) {
      const point = this.nodes.get(to)!;
      const rules = requirements(to, this.plan);
      rules.forEach((rule, i) => {
        const y = point.y + (rules.length === 1 ? 0 : i ? 16 : -16);
        const label = rule.candidates[0] === "sight" ? rule.text : rule.label;
        drawSkillLink(links, {x:502, y}, point, "#956a2c",
          `${rule.candidates.join("|")}>${to}`, label, rule.met, { join: true, group: true, allMet: rules.every(r => r.met) });
      });
    }
  }

  private renderDetail() {
    const {selected:id, plan, budget, ui} = this;
    const {dt, levels} = ui;
    const skill = ARCHER_SKILLS[id];
    const rank = plan[id];
    const needs = requirements(id, plan);
    const closed = !isLive(id);
    const addBlock = closed ? "ยังไม่เปิดให้เรียน" : planBlock(plan, id, 1, budget).replace("แต้มทดลองหมด", TH.skills.noPoints).replace("เต็มระดับแล้ว", TH.skills.block.max!);
    const minusBlock = planBlock(plan, id, -1, budget);
    const passive = skill.kind === "ติดตัว";
    dt.ico.replaceChildren();
    dt.ico.dataset.state = "learned";
    icon(dt.ico, id, true);
    dt.line.textContent = element[archerElement(id)].label;
    dt.kind.className = `skw-tag d2-abs ${kinds[skill.kind]}`;
    dt.kind.textContent = skill.kind;
    dt.name.textContent = skill.name;
    dt.lv.textContent = TH.skills.lvOf(rank, skill.max);
    dt.pips.replaceChildren();
    for (let i = 0; i < skill.max; i++) {
      const state = i < this.accepted[id] ? "on" : "planned";
      el("i", i < rank ? state : "", dt.pips);
    }
    dt.effect.textContent = skill.effect;
    dt.mana.textContent = skillManaText(`archer.${id}`, rank) || "ไม่ใช้";
    dt.cooldown.textContent = passive ? "—" : skill.cooldown ? `${skill.cooldown} วินาที` : "ไม่มี";
    dt.cast.textContent = passive ? "อัตโนมัติ" : skill.kind === "บัฟ" || id === ROOTS.codexId ? "ทันที"
      : id === "pierce" || id === "tempest" || id === "brand" || id === "seed" || id === "thorns" ? "0.60 วิ/ดอก"
      : skill.kind === "กดใช้" ? "0.60 วิ/ชุด" : "—";

    levels.replaceChildren();
    const heading = el("div", "skw-level-head", levels);
    el("b", "", heading).textContent = "ผลตามระดับ";
    if (id === SIGHT.codexId) el("small", "", heading).textContent = "ระยะยิงก่อนใช้บัฟ";
    if (!passive && id !== "wing" && id !== "roots") {
      el("small", "", heading).textContent = "100% เท่ากับศรปกติ 1 ดอก";
    }
    const values = el("div", "skw-values", levels);
    const column = (n: number, label: string, style: string) => {
      const cell = el("div", "skw-value " + style, values);
      el("span", "", cell).textContent = `${label} · Lv. ${n}`;
      el("b", "", cell).textContent = id === SIGHT.codexId
        ? `DEX ${this.baseDex+n} · ระยะยิง ${archerRange({sightRank:n},0)}`
        : n ? skill.value(n) : "ยังไม่ได้เรียน";
    };
    if (id === SIGHT.codexId) {
      const current = this.accepted[id];
      const preview = rank > current;
      column(current === skill.max ? 0 : current, "ก่อนอัป", "");
      column(preview ? rank : Math.min(current + 1, skill.max), preview ? "ในแผน" : "หลังอัป", "next");
    } else {
      column(rank, rank === this.accepted[id] ? "ปัจจุบัน" : "ในแผน", "");
      if (rank < skill.max) column(rank + 1, "ถัดไป", "next");
    }
    const heading2 = el("div", "skw-level-head", levels);
    el("b", "", heading2).textContent = "ระดับสำคัญ";
    const list = el("div", "skw-bonus-list", levels);
    for (const n of [Math.ceil(skill.max / 2), skill.max]) {
      const line = el("div", "skw-bonus", list);
      const met = rank >= n;
      line.dataset.state = met ? "active" : "locked";
      el("i", "", line).textContent = met ? "✓" : "·";
      el("b", "", line).textContent = TH.skills.lv(n);
      el("span", "", line).textContent = skill.value(n);
      el("small", "", line).textContent = met ? "ถึงแล้ว" : n === skill.max ? "สูงสุด" : "เป้าหมาย";
    }

    ui.titleNeeds.textContent = "เงื่อนไขการเรียน" + (needs.length > 1 ? " · ต้องครบทั้งสองข้อ" : "");
    dt.chain.replaceChildren();
    if (!needs.length) el("span", "skw-chain-item done", dt.chain).textContent = closed ? "ท่านี้เปิดให้ลองในผังเท่านั้น" : "✓ ไม่มีเงื่อนไข · ลงแต้มเรียนได้เลย"; // (G5.92) ไม่มีระดับฟรีแล้ว
    for (const need of needs) {
      const group = el("div", "skw-chain-item " + (need.met ? "done" : ""), dt.chain);
      const single = need.candidates.length === 1;
      if (single) icon(group, need.candidates[0]!);
      const body = el("div", "as-rule", group);
      const title = el(single ? "button" : "b", "", body);
      title.textContent = need.text;
      if (single) {
        title.dataset.from = need.candidates[0]!;
        title.onclick = () => this.select(need.candidates[0]!);
      } else {
        const choices = el("div", "as-choices", body);
        for (const key of need.candidates) {
          const link = el("button", "", choices);
          link.dataset.from = key;
          link.title = `${ARCHER_SKILLS[key].name} · ${TH.skills.lv(plan[key])}`;
          link.setAttribute("aria-label", link.title);
          icon(link, key);
          el("span", "", link).textContent = String(plan[key]);
          link.onclick = () => this.select(key);
        }
      }
      const check = el("i", "", group);
      check.textContent = need.met ? "✓" : "";
      check.setAttribute("aria-label", need.met ? "ครบแล้ว" : "ยังไม่ครบ");
    }
    dt.status.classList.toggle("failed", !!this.why && this.feedback === this.why);
    dt.status.textContent = this.feedback || (closed ? "ยังไม่เปิดให้เรียน"
      : rank > this.accepted[id] ? `กดยืนยันเพื่อใช้แต้ม · รีเซ็ตที่ครูนาเดีย ฟรีถึงเลเวล ${SKILL_RESET.freeUntilLevel} จากนั้นใช้ตั๋ว`
      : id === PULSE.codexId && rank ? "สะสมข้ามธาตุได้ · โดนซ้ำตัวเดิมนับครั้งเดียว"
      : id === MARK.codexId && rank ? "กดสกิลหลักค้าง · ศรปกติไม่เพิ่มจำนวนชุด"
      : id === SIGHT.codexId && rank ? "ติดตัวตลอดเวลาที่ใช้ธนู · ไม่ต้องใส่แถบลัด"
      : id === DEW.codexId && rank ? "ทำงานอัตโนมัติ · นับเฉพาะชุดที่ยิงโดน"
      : passive && rank ? "ทำงานอัตโนมัติ · ยิงศรตีตราแล้วตามด้วยฝนศรสีชาด"
      : id === ROOTS.codexId && rank ? tapWords("ลากไอคอนไปช่องด้านล่างได้") + " · กดได้ทันทีรอบตัว"
      : rank ? tapWords("ลากไอคอนไปช่องด้านล่าง แล้วกดเลขช่อง") + (skill.kind==="บัฟ" ? " · บัฟไม่ต้องเลือกเป้า" : id==="tempest" ? "" : " · กดค้างยิงต่อเนื่อง")
      : available(plan,id) ? "กด + เพื่อเรียน"+skill.name
      // (G5.111) เงื่อนไขอ่านจากตารางเดียวกับเซิร์ฟเวอร์ (requirements) ทุกสกิล
      : `ต้องมี ${requirements(id, plan).filter(r => !r.met).map(r => r.text).join(" และ ")} ก่อน · ยืนยันพร้อมกันได้`);
    dt.btnMain.textContent = addBlock || `+ วางแต้ม Lv. ${rank + 1}`;
    dt.btnCost.textContent = addBlock ? "" : "ใช้ 1 แต้ม";
    dt.btn.disabled = this.pending || !!addBlock;
    ui.minus.disabled = this.pending || !!minusBlock || closed || rank <= this.accepted[id];
    ui.minus.title = minusBlock || "คืน 1 แต้มจากสกิลนี้";
  }
}
