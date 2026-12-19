// G5.39 · class-specific planning pane in the existing D2 skill window.
// The planner is intentionally scoped to this HUD instance. It never submits Warrior learn requests.
import { D2_CLOSE, D2_CREST } from "../art/ui/v86-art.ts";
import { skillLock, v109Art } from "../art/ui/v109-art.ts";
import {
  ARCHER_IDS, ARCHER_PATHS, ARCHER_SHARED, ARCHER_SKILLS, available, initialPlan,
  planBlock, requirements, spent, start, type ArcherId, type ArcherPlan,
} from "../logic/archer-skills.ts";
import { SKILL_WINDOW } from "../logic/skill-tree.ts";
import { boxOf, keepInside, place } from "./shop-d2.ts";
import "./archer-skill-board.css";

// Approved Archer 05 illustration. Only the indicated artwork rectangles are visible.
// All names, values, paths and controls are live DOM, including the three revised passive names.
type Rect = readonly [number, number, number, number];
const ART: Record<ArcherId, Rect> = {
  sight: [311,134,100,98], mark: [562,135,104,97], quiver: [818,135,101,98],
  volley: [152,376,109,84], pierce: [418,344,88,69], stride: [418,438,88,73], wing: [815,377,109,83],
  brand: [152,552,109,100], rain: [418,551,88,62], ember: [418,637,88,67], burst: [815,571,109,82],
  seed: [152,751,109,79], thorns: [418,738,88,57], dew: [418,819,88,69], roots: [815,751,109,79],
};
const art = ([x,y,w,h]: Rect, cls: string) => `<span aria-hidden="true" class="as-art ${cls}"
  style="background-size:${167200/w}% ${94100/h}%;background-position:${100*x/(1672-w)}% ${100*y/(941-h)}%"></span>`;
const badge = (id: ArcherId) => `<span class="as-kind" data-kind="${ARCHER_SKILLS[id].kind}">${ARCHER_SKILLS[id].kind}</span>`;

function skill(id: ArcherId): string {
  return `<button type="button" data-skill="${id}" class="as-node">
    ${art(ART[id], "as-icon")}
    <span class="as-label">${ARCHER_SKILLS[id].name}<span class="as-meta">${badge(id)}<span class="as-rank"></span></span></span>
  </button>`;
}

function path([base, area, passive, extra]: (typeof ARCHER_PATHS)[number]): string {
  return `<div class="as-row">
    <span class="as-fork"><i>Lv.2</i><i>Lv.3</i></span><span class="as-join"><i>Lv.1</i><i>Lv.1</i></span>
    ${skill(base)}<div class="as-pair">${skill(area)}${skill(passive)}</div>${skill(extra)}
  </div>`;
}

export class ArcherSkillBoard {
  readonly frame: HTMLElement;
  private selected: ArcherId = "mark";
  private plan: ArcherPlan = initialPlan();
  private budget = 12;
  private resetting = false;
  private readonly nodes = new Map<ArcherId, HTMLButtonElement>();

  constructor(stage: HTMLElement, close: () => void) {
    const frame = this.frame = document.createElement("section");
    frame.className = "d2-panel skw-frame as-frame";
    frame.setAttribute("role", "dialog");
    frame.setAttribute("aria-label", "ผังสกิลนักธนู");
    place(frame, ...SKILL_WINDOW.frame);
    keepInside(frame);
    frame.innerHTML = `
      <header class="skw-head">
        <img width="40" height="40" src="${D2_CREST}" alt="">
        <span class="d2-title">ผังสกิลนักธนู</span><strong>Archer · คลาส 1</strong>
        <div class="as-points"><img src="${v109Art("icon-skill-point")}" alt="">แต้มทดลองเหลือ <b></b>
          <select aria-label="จำนวนแต้มทดลอง"><option value="12">จาก 12</option><option value="24">จาก 24</option><option value="49">จาก 49</option></select>
        </div>
        <button type="button" class="as-reset">เริ่มใหม่</button>
        <button type="button" class="d2-close" aria-label="ปิดผังสกิล"><img src="${D2_CLOSE}" alt=""></button>
      </header>
      <div class="as-tree">
        <div class="as-shared"><strong>พาสซีฟอาชีพ</strong>${ARCHER_SHARED.map(skill).join("")}</div>
        ${ARCHER_PATHS.map(path).join("")}
        <div class="as-legend"><span>◆ วางแต้มแล้ว</span><span>◆ เรียนได้</span><span><img src="${skillLock}" alt=""> ยังล็อก</span>Lv. บนเส้นคือระดับที่ต้องใช้</div>
      </div>
      <aside>
        <section class="as-info" aria-live="polite"></section>
        <div class="as-actions">
          <button type="button" class="as-minus">− คืน 1 แต้ม</button>
          <button type="button" class="as-plus"></button>
        </div>
        <div class="as-note">ทดลองจัดแต้มเท่านั้น · ยังไม่หักแต้มจริงหรือเปิดใช้ท่า</div>
      </aside>`;
    stage.append(frame);
    frame.querySelector(".d2-close")!.addEventListener("click", close);
    for (const id of ARCHER_IDS) {
      const btn = frame.querySelector<HTMLButtonElement>(`[data-skill="${id}"]`)!;
      btn.addEventListener("click", () => this.select(id));
      this.nodes.set(id, btn);
    }
    frame.querySelector<HTMLSelectElement>("select")!.onchange = e => {
      const value = Number((e.target as HTMLSelectElement).value);
      if ([12,24,49].includes(value) && value >= spent(this.plan)) this.budget = value;
      this.select(this.selected);
    };
    frame.querySelector(".as-reset")!.addEventListener("click", () => {
      if (this.resetting) this.plan = initialPlan();
      this.resetting = !this.resetting;
      this.render();
    });
    frame.querySelector(".as-minus")!.addEventListener("click", () => this.change(-1));
    frame.querySelector(".as-plus")!.addEventListener("click", () => this.change(1));
    this.render();
  }

  private select(id: ArcherId) {
    this.selected = id;
    this.resetting = false;
    this.render();
  }

  private change(delta: 1 | -1) {
    const id = this.selected;
    if (planBlock(this.plan, id, delta, this.budget)) return;
    this.plan = { ...this.plan, [id]: this.plan[id] + delta };
    this.select(id);
  }

  show() {
    this.frame.hidden = false;
    this.select(this.selected);
  }

  read(open: boolean, fit: { x: number; y: number; scale: number }) {
    return {
      open, fit: { ...fit }, frame: boxOf(this.frame), selected: this.selected, planningOnly: true,
      points: this.budget - spent(this.plan), plan: { ...this.plan },
      nodes: Array.from(this.nodes, ([id, btn]) => ({
        id, rank: this.plan[id], state: btn.dataset.state, box: boxOf(btn),
        tag: ARCHER_SKILLS[id].kind, selected: id === this.selected,
      })),
      detail: { name: ARCHER_SKILLS[this.selected].name, chain: requirements(this.selected, this.plan) },
    };
  }

  private render() {
    const { frame, selected: id, plan, budget } = this;
    const used = spent(plan);
    frame.querySelector(".as-points b")!.textContent = String(budget - used);
    const select = frame.querySelector("select")!;
    select.value = String(budget);
    for (const opt of select.options) opt.disabled = Number(opt.value) < used;
    const reset = frame.querySelector<HTMLButtonElement>(".as-reset")!;
    reset.disabled = used === 0;
    reset.textContent = this.resetting ? "ยืนยันล้าง" : "เริ่มใหม่";
    const needs = requirements(id, plan);
    const from = new Set(needs.flatMap(n => n.candidates));
    for (const [key, btn] of this.nodes) {
      const rank = plan[key];
      const ready = available(plan, key);
      btn.dataset.state = rank ? "learned" : ready ? "ready" : "locked";
      btn.setAttribute("aria-pressed", String(key === id));
      btn.classList.toggle("as-source", from.has(key));
      const label = rank ? `Lv.${rank}` : ready ? "เรียนได้" : "ล็อก";
      btn.querySelector(".as-rank")!.textContent = label;
    }
    frame.querySelectorAll(".as-row").forEach((row, i) => {
      const [base, area, passive] = ARCHER_PATHS[i]!;
      row.querySelectorAll("i").forEach((tag, j) => {
        tag.classList.toggle("met", [plan[base]>=2,plan[base]>=3,plan[area]>=1,plan[passive]>=1][j]);
      });
    });
    const def = ARCHER_SKILLS[id], rank = plan[id];
    const plus = planBlock(plan, id, 1, budget), minus = planBlock(plan, id, -1, budget);
    const active = def.kind !== "ติดตัว";
    const costs = active ? `${def.cost} MP · คูลดาวน์ ${def.cooldown} วิ${def.cost<3 ? " · 0.60 วิ/ชุด" : ""}` : "ทำงานอัตโนมัติ · ไม่ใช้ MP";
    const rules = needs.map(n => {
      const keys = [...n.candidates].sort((a,b) => plan[b] - plan[a]);
      return `<div class="as-rule ${n.met?"ok":""}">${n.met?"✓":"○"} ${n.text}
        <div>${keys.map(k => `<button type="button" data-from="${k}">${ARCHER_SKILLS[k].name} Lv.${plan[k]}</button>`).join("")}</div></div>`;
    }).join("");
    const ranks = [rank,rank+1].filter(r => r>=1 && r<=def.max).map(r =>
      `<div class="as-value ${r>rank?"next":""}"><b>${r===rank?"ปัจจุบัน":"ถัดไป"} Lv.${r}</b><span>${def.value(r)}</span></div>`).join("");
    const info = frame.querySelector<HTMLElement>(".as-info")!;
    info.scrollTop = 0;
    info.innerHTML = `
      <div class="as-head">${art(ART[id],"as-icon")}<div><h2>${def.name}</h2>${badge(id)} &nbsp; Lv. ${rank} / ${def.max}</div>
      <span class="as-pips">${Array.from({length:def.max},(_,i)=>`<i class="${i<rank?"on":""}"></i>`).join("")}</span></div>
      ${id==="mark"?art([1078,277,526,199],"as-target"):""}
      <p class="as-effect">${def.effect}</p>
      <div class="as-cost">${costs}</div>
      ${ranks}
      <h3>เงื่อนไข${needs.length>1?" · ต้องครบทั้งสองข้อ":""}</h3>
      ${rules||'<div class="as-rule ok">✓ เริ่มที่ Lv.1 ฟรี</div>'}
      ${!active || id === "roots" || id === "wing" ? "" : '<div class="as-cost">100% เท่ากับดาเมจศรปกติ 1 ดอก</div>'}
      ${minus && rank>start(id)?`<div class="as-warning">${minus}</div>`:""}
    `;
    frame.querySelectorAll<HTMLButtonElement>("[data-from]").forEach(b => {
      b.onclick = () => this.select(b.dataset.from as ArcherId);
    });
    const add = frame.querySelector<HTMLButtonElement>(".as-plus")!;
    add.disabled = Boolean(plus);
    add.textContent = plus || `+ วางแต้ม Lv.${rank+1}  ·  1 แต้ม`;
    const remove = frame.querySelector<HTMLButtonElement>(".as-minus")!;
    remove.disabled = Boolean(minus);
    remove.title = minus;
  }
}
