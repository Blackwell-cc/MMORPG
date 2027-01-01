import { skillManaText } from "../src/logic/skill-mana.ts";
import { SKILL_LINES, SKILL_NODES } from "../src/logic/skill-tree.ts";
import { place } from "../src/ui/shop-d2.ts";
import { createSkillFrame, createSkillNode, drawSkillLink } from "../src/ui/skill-frame.ts";
import { startPicture } from "../src/art/ui/board-picture.ts";
import { SkillResetButton } from "../src/ui/skill-reset.ts";
import type { ArcherResetDeps } from "../src/ui/archer-skill-board.ts";
import { TH } from "../src/logic/text-th.ts";
import "../src/ui/archer-skill-board.css";
import "./cleric-board.css";
import atlas from "../../../previews/cleric-skill-board/icons.png?url";
import {
  allowed, inherited,
  cooldownMs,
  castMs,
  byId,
  empty,
  budgetAt,
  example,
  gates,
  paths,
  shared,
  skills,
  sum,
  valid,
  type Element,
  type Id,
  type Plan,
} from "./cleric-plan.ts";

const kinds = { active: "กดใช้", buff: "บัฟ", heal: "ฮีล", passive: "ติดตัว", ultimate: "ท่าใหญ่" };
const elementNames = { dark:"ธาตุมืด", light: "ธาตุแสง", water: "ธาตุน้ำ", earth: "ธาตุดิน", shared: "ทุกธาตุ" };
const marks: Record<Element, string> = {
  light:
    '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3" stroke="currentColor" stroke-width="2.6"/>',
  water:
    '<path fill="currentColor" d="M12 1C9 6 4 11 4 15a8 8 0 0 0 16 0c0-4-5-9-8-14Z"/><path d="M8 14q-1 4 3 5" stroke="#229ad2" stroke-width="2" fill="none"/>',
  dark: '<path fill="currentColor" d="M16 2a10 10 0 1 0 6 14A10 10 0 0 1 16 2Z"/>',
  earth: '<path fill="currentColor" fill-rule="evenodd" d="M1 20 9 4l5 9 3-6 6 13ZM9 9l-3 6 3-2 3 2Z"/>',
  shared:
    '<path fill="currentColor" fill-rule="evenodd" d="m12 0 4 8 7 4-7 4-4 8-4-8-7-4 7-4Zm0 7-4 5 4 5 4-5Z"/>',
};
export function createClericBoard(
  stage: HTMLElement,
  close: () => void,
  field?: {
    career?: () => void;
    rank: number;
    plan?: Plan;
    verdict?: number;
    job?: number;
    left?: number;
    /** (G15.72) ส่งแผนแล้วผังเปิดค้าง รอผลทาง outcome · false = ไม่ได้ส่ง */
    learn: (plan: Plan) => boolean;
    /** (G5.128) กดค้างที่สกิลที่เรียนแล้ว: ลากไปวางบนแถบลัด · มือถือ = แตะแล้วเลือกช่อง */
    drag?: (id: Id, e: PointerEvent) => void;
    /** (G4.47) ปุ่มรีเซ็ตแต้มแทน "ดูแผน" เหมือนทุกอาชีพ */
    reset?: ArcherResetDeps;
    /** (G4.8) รีเซ็ตต้องใช้ตั๋ว (growth.skillResetNeedsTicket) */
    needsTicket?: boolean;
  },
) {
  let needsTicket = field?.needsTicket === true;
  let start = field?.plan ?? { ...empty(), lance: field?.rank ?? 0, verdict: field?.verdict ?? 0 };
  const available = (id: Id) =>
    inherited(id) && (!field || !!field.plan || id === "lance" || (id === "verdict" && field.verdict !== undefined));
  let plan: Plan = field ? { ...start } : { ...example },
    budget = field?.left !== undefined ? field.left + sum(start) : budgetAt(field ? 10 : 50),
    current: Id = !inherited("lance") ? "rupture" : start.lance >= 5 && field?.verdict !== undefined ? "verdict" : "lance",
    feedback = "";
  /** (G15.72) ส่งอัปสกิลแล้ว รอผล */
  let pending = false;
  /** เหตุที่อัปสกิลไม่สำเร็จครั้งล่าสุด */
  let why = "";
  /** (G4.47) ส่งรีเซ็ตหรืออัปสกิลไปแล้ว รอผล: ยังไม่ให้แก้แผน */
  const waiting = () => pending || field?.reset?.info().pending === true;
  function block(delta: number) {
    if (!inherited(current)) return "Apostate สืบทอดเฉพาะสายอารักษ์";
    if (!available(current)) return "ยังไม่เปิดใช้ในสนามนี้";
    if (waiting()) return TH.skills.sending;
    if (field && delta < 0 && plan[current] <= start[current]) return "ยืนยันแล้ว";
    if (delta > 0) {
      if (plan[current] >= byId[current].max) return TH.skills.block.max!;
      if (!allowed(current, plan)) return "ยังไม่ครบเงื่อนไข";
      if (sum(plan) >= budget) return TH.skills.noPoints;
    } else {
      if (!plan[current]) return "ยังไม่ได้เรียน";
      if (!valid({ ...plan, [current]: plan[current] - 1 }, budget)) return "คืนแต้มสกิลที่ต้องใช้ท่านี้ก่อน";
    }
    return "";
  }
  const make = (tag: string, cls: string, parent: HTMLElement, text?: string) => {
    const n = document.createElement(tag);
    n.className = cls;
    parent.append(n);
    if (text) n.textContent = text;
    return n;
  };
  function icon(target: HTMLElement, id: Id, badge = false) {
    const s = byId[id],
      a = make("span", "skw-node-ico as-art", target);
    a.style.backgroundImage = `url("${atlas}")`;
    // Inset half a percent per tile to exclude the atlas seams.
    a.style.backgroundSize = "404% 404%";
    a.style.backgroundPosition = `${((s.index % 4) * 101 + 0.5) / 3.04}% ${(Math.floor(s.index / 4) * 101 + 0.5) / 3.04}%`;
    if (badge) {
      const m = make("span", "as-element", target);
      m.dataset.element = s.element;
      m.title = elementNames[s.element];
      m.innerHTML = `<svg viewBox="0 0 24 24">${marks[s.element]}</svg>`;
      m.setAttribute("aria-hidden", "true");
    }
  }
  const ui = createSkillFrame(stage, "ผังสกิลครีลิก", "Cleric · คลาส 1", close);
  ui.frame.classList.add("as-frame", "cleric-board");
  ui.career.textContent = "แผนตัวอย่าง";
  ui.career.onclick = () => {
    plan = { ...example };
    selector.value = "50";
    budget = budgetAt(50);
    select("lance");
  };
  ui.dt.facts.hidden = true;
  ui.dt.cast.previousElementSibling!.textContent = "เป้าหมาย";
  ui.dt.cast.parentElement!.querySelector("img")?.remove();
  const focus = make("span", "cl-focus", ui.dt.cast.parentElement!);
  focus.style.backgroundImage = 'url("' + atlas + '")';
  const selector = make("select", "cl-select d2-abs", ui.head) as HTMLSelectElement;
  selector.setAttribute("aria-label", "เลือกเลเวลอาชีพสำหรับลองแต้ม");
  place(ui.sub, 272, 14, 142, 36);
  place(selector, 412, 12, 120, 40);
  for (let lv = 1; lv <= 50; lv++) selector.add(new Option("Job Lv. " + lv, String(lv)));
  selector.value = "50";
  selector.onchange = () => {
    budget = budgetAt(Number(selector.value));
    if (sum(plan) > budget) {
      plan = empty();
      feedback = "เริ่มแผนใหม่ตามแต้มที่มีในระดับนี้";
    } else feedback = "";
    ui.planPanel.hidden = true;
    render();
  };
  selector.title = "ลดระดับต่ำกว่าแต้มที่ใช้แล้วจะเริ่มแผนใหม่";
  ui.note.textContent = "แผนทดลองในหน้านี้เท่านั้น\nไม่มีผลกับตัวละครในเกม";
  if (field) {
    selector.disabled = true;
    selector.value = String(field.job ?? 10);
    ui.career.textContent = field.career ? "เส้นทางอาชีพ  ›" : "กลับสู่สนาม";
    ui.career.onclick = field.career ?? close;
    ui.note.textContent = field.plan
      ? "กดยืนยันเพื่อใช้แต้มสกิลของตัวละคร"
      : field.verdict !== undefined
        ? "ศรสุริยัน และ แสงพิพากษา"
        : "สนามนี้เปิดเฉพาะศรสุริยัน";
  }
  const reset = field?.reset;
  const resetPoints =
    reset &&
    new SkillResetButton(ui.summary, ui.frame, {
      // ทุกสกิลของ Cleric เริ่มที่ 0: แต้มที่ได้คืน = แต้มที่ลงไว้ทั้งหมด
      state: () => ({ ...reset.info(), refund: sum(start), needsTicket }),
      send: () => {
        const sent = reset.send();
        if (sent) {
          feedback = TH.skills.resetPoints.sending;
          render();
        }
        return sent;
      },
      go: () => reset.go(),
    });
  const nodes = new Map<Id, ReturnType<typeof createSkillNode> & { x: number; y: number }>();
  const counts: HTMLElement[] = [];
  function title(label: string, color: string, x: number, y: number) {
    const h = make(x === 30 ? "button" : "div", "skw-line d2-abs", ui.board);
    const branch = paths.find((p) => p.label === label);
    if (branch) h.onclick = () => select(branch.ids[0]);
    place(h, x, y - 14, 170, 28);
    h.style.color = color;
    make("span", "skw-line-name", h, label);
    counts.push(make("span", "skw-line-count", h));
  }
  function node(id: Id, x: number, y: number) {
    const s = byId[id],
      n = createSkillNode(ui.board, id, s.name, s.kind, x, y);
    n.label.onclick = () => select(id);
    n.row.onclick = () => select(id);
    n.tag.textContent = kinds[s.kind];
    icon(n.btn, id, true);
    n.btn.onclick = () => select(id);
    if (field?.drag && s.kind !== "passive")
      n.btn.addEventListener("pointerdown", (e) => {
        if (available(id) && start[id] > 0) field.drag!(id, e);
      });

    nodes.set(id, { ...n, x, y });
  }
  // Match Archer's four columns and compact fork spacing on the D2 skill board.
  const anchors = Object.values(SKILL_NODES);
  const [first, fork, join, last] = [...new Set(anchors.map((n) => n.x))].sort((a, b) => a - b);
  paths.forEach((p, i) => {
    const line = SKILL_LINES[i]!;
    const rows = anchors.filter((n) => n.line === line.id);
    const y = rows.find((n) => n.x === first)!.y;
    title(p.label, p.tone, 30, line.y);
    node(p.ids[0], first!, y);
    node(p.ids[1], fork!, Math.min(...rows.map((n) => n.y)) - (2 - i));
    node(p.ids[2], fork!, Math.max(...rows.map((n) => n.y)) - (2 - i));
    node(p.ids[3], join!, y);
  });
  shared.forEach((id, i) => node(id, last!, 79 + 126 * i));
  title("สกิลร่วม", "#855a21", 589, SKILL_LINES[0]!.y);
  function select(id: Id) {
    current = id;
    feedback = "";
    ui.planPanel.hidden = true;
    render();
  }
  ui.minus.onclick = () => {
    if (!block(-1)) {
      plan[current]--;
      feedback = "";
      render();
    }
  };
  ui.dt.btn.onclick = () => {
    if (!block(1)) {
      plan[current]++;
      feedback = "";
      render();
    }
  };
  ui.reset.onclick = () => {
    if (waiting()) return;
    plan = field ? { ...start } : empty();
    select(current);
  };
  ui.confirm.onclick = () => {
    if (!valid(plan, budget) || waiting()) return;
    if (field) {
      pending = field.learn(plan);
      why = pending ? "" : TH.skills.unsent;
      feedback = why || TH.skills.sending;
      render();
      return;
    }
    feedback = "เงื่อนไขครบ · ใช้ " + sum(plan) + " จาก " + budget + " แต้ม";
    render();
    ui.planPanel.hidden = false;
  };
  function render() {
    const s = byId[current],
      rank = plan[current],
      { dt } = ui;
    const sources = new Set(gates(current, plan).flatMap((g) => g.ids));
    ui.points.textContent = `แต้มคงเหลือ ${budget - sum(plan)}`;
    if (resetPoints) resetPoints.render();
    else ui.summary.textContent = `ดูแผน · ${skills.filter((s) => plan[s.id]).length} สกิล · ${sum(plan)} แต้ม ▾`;
    [...paths.map((p) => p.ids), shared].forEach(
      (ids, i) => (counts[i]!.textContent = `${ids.filter((k) => plan[k]).length}/${ids.length}`),
    );
    ui.changes.replaceChildren();
    for (const k of skills.filter((k) => plan[k.id])) {
      const b = make("button", "skw-change", ui.changes);
      b.onclick = () => select(k.id);
      b.setAttribute("aria-pressed", String(k.id === current));
      icon(b, k.id);
      make("b", "", b, k.name);
      make("span", "", b, `Lv. ${plan[k.id]} / ${k.max}`);
    }
    for (const [id, n] of nodes) {
      n.btn.dataset.state = !available(id)
        ? "locked"
        : plan[id]
          ? "learned"
          : allowed(id, plan)
            ? "ready"
            : "locked";
      n.btn.classList.toggle("selected", id === current);
      n.btn.classList.toggle("as-source", s.element === "shared" && sources.has(id));
      n.btn.title = byId[id].name + " · " + elementNames[byId[id].element] + " · " + kinds[byId[id].kind];
      n.btn.setAttribute("aria-pressed", String(id === current));
      n.btn.setAttribute("aria-label", `${byId[id].name} Lv. ${plan[id]} / ${byId[id].max}`);
      n.lv.textContent = !inherited(id) ? "ปิดผนึก" : !available(id)
        ? ""
        : plan[id]
          ? `Lv. ${plan[id]}/${byId[id].max}`
          : allowed(id, plan)
            ? "เรียนได้"
            : "";
    }
    ui.links.replaceChildren();
    for (const p of paths) {
      for (const id of p.ids.slice(1)) {
        const gs = gates(id, plan);
        for (const g of gs)
          drawSkillLink(
            ui.links,
            nodes.get(g.ids[0]!)!,
            nodes.get(id)!,
            p.tone,
            g.ids[0] + ">" + id,
            g.label,
            g.met,
            { join: id === p.ids[3], allMet: gs.every((g) => g.met) },
          );
      }
    }
    for (const id of shared) {
      const dest = nodes.get(id)!,
        gs = gates(id, plan);
      gs.forEach((g, i) =>
        drawSkillLink(
          ui.links,
          { x: 502, y: dest.y + (gs.length === 1 ? 0 : i === 0 ? -16 : 16) },
          dest,
          "#956a2c",
          g.ids.join("|") + ">" + id,
          g.label,
          g.met,
          { join: true, group: true, allMet: gs.every((g) => g.met) },
        ),
      );
    }
    dt.ico.replaceChildren();
    dt.ico.dataset.state = inherited(current) ? "learned" : "locked";
    icon(dt.ico, current, true);
    dt.line.textContent = elementNames[s.element];
    dt.kind.className = "skw-tag d2-abs " + s.kind;
    dt.kind.textContent = kinds[s.kind];
    dt.name.textContent = s.name;
    dt.name.style.fontSize = s.name.length > 15 ? "20px" : "25px";
    dt.lv.textContent = `Lv. ${rank} / ${s.max}`;
    dt.pips.replaceChildren();
    for (let i = 0; i < s.max; i++) make("i", i < rank ? "on" : "", dt.pips);
    dt.effect.textContent = s.effect;
    dt.mana.textContent = skillManaText(`cleric.${current}`, rank) || "ไม่ใช้";
    dt.cooldown.textContent = s.cd ? cooldownMs(current, plan.bell) / 1000 + " วินาที" : "—";
    dt.cast.textContent = s.target;
    if (s.cd) {
      const ms = castMs(current, plan.haste);
      dt.effect.textContent = s.effect + " · " + (ms ? "ร่าย " + ms / 1000 + " วิ" : "ใช้ทันที");
    }
    ui.levels.replaceChildren();
    const h = make("div", "skw-level-head", ui.levels);
    make("b", "", h, "ผลตามระดับ");
    if (["stream", "tide", "temple"].includes(current))
      make(
        "small",
        "",
        h,
        current === "tide"
          ? "% MATK ต่อวินาที"
          : current === "stream"
            ? "โจมตีและฮีลคิดจาก MATK"
            : "โจมตีคิดจาก MATK",
      );
    const v = make("div", "skw-values", ui.levels);
    for (const [r, label, k] of [
      [rank, "ปัจจุบัน", ""],
      [Math.min(rank + 1, s.max), rank === s.max ? "สูงสุด" : "ถัดไป", "next"],
    ] as const) {
      const c = make("div", "skw-value " + k, v);
      make("span", "", c, `${label} · Lv. ${r}`);
      make("b", "", c, r ? s.value(r) : "ยังไม่ได้เรียน");
    }
    make("div", "skw-level-head", ui.levels, "ระดับสำคัญ");
    const list = make("div", "skw-bonus-list", ui.levels);
    for (const r of s.max === 10 ? [5, 10] : [3, 5]) {
      const row = make("div", "skw-bonus", list);
      row.dataset.state = rank >= r ? "active" : "locked";
      make("i", "", row, rank >= r ? "✓" : "·");
      make("b", "", row, `Lv. ${r}`);
      make(
        "span",
        "",
        row,
        s.value(r) + (current === "blessing" ? (r === 5 ? " · ล้างพิษ" : " · ล้างพิษและเผาไหม้") : ""),
      );
      make("small", "", row, rank >= r ? "ถึงแล้ว" : r === s.max ? "สูงสุด" : "เป้าหมาย");
    }
    const gs = gates(current, plan);
    ui.titleNeeds.textContent = gs.length > 1 ? "เงื่อนไขการเรียน · ต้องครบทั้งสองข้อ" : "เงื่อนไขการเรียน";
    dt.chain.replaceChildren();

    if (!gs.length) make("span", "skw-chain-item done", dt.chain, "✓ ไม่มีเงื่อนไข · ลงแต้มเรียนได้เลย");
    for (const g of gs) {
      const row = make("div", "skw-chain-item " + (g.met ? "done" : ""), dt.chain);
      const body = make("div", "as-rule", row);
      make("b", "", body, g.text);
      const choices = make("div", "as-choices", body);
      for (const id of g.ids) {
        const b = make("button", "", choices);
        b.title = byId[id].name;
        b.setAttribute("aria-label", "ดู " + b.title + " ระดับ " + plan[id]);
        b.onclick = () => select(id);
        icon(b, id);
        make("span", "", b, String(plan[id]));
      }
      make("i", "", row, g.met ? "✓" : "");
    }
    dt.status.classList.toggle("failed", !!why && feedback === why);
    dt.status.textContent = feedback || block(1) || "ใช้ 1 แต้มต่อระดับ";
    ui.minus.title = block(-1) || "คืน 1 แต้ม";
    dt.btn.title = block(1);
    dt.btn.disabled = !!block(1);
    ui.minus.disabled = !!block(-1);
    // (G15.72) ปุ่มบอกเองว่าเต็มระดับหรือแต้มหมด
    const open = rank < s.max && !(allowed(current, plan) && sum(plan) >= budget);
    dt.btnMain.textContent = rank >= s.max ? TH.skills.block.max! : open ? `＋ วางแต้ม Lv. ${rank + 1}` : TH.skills.noPoints;
    dt.btnCost.textContent = open ? "ใช้ 1 แต้ม" : "";
    if (!inherited(current)) {dt.btnMain.textContent="ปิดผนึก";dt.btnCost.textContent=""}
    ui.confirm.disabled = !valid(plan, budget) || !sum(plan);
    ui.confirm.textContent = field ? "ยืนยันอัปสกิล" : "ตรวจแผนทดลอง";
    if (field) {
      const added = sum(plan) - sum(start);
      ui.confirm.disabled = added <= 0 || waiting();
      // ปุ่ม "ดูแผน" กลายเป็นรีเซ็ตแต้ม: จำนวนสกิลและแต้มในแผนอยู่ที่ปุ่มยืนยัน (แบบเดียวกับอาชีพอื่น)
      if (pending) ui.confirm.textContent = TH.skills.sending;
      else if (added > 0)
        ui.confirm.textContent = `ยืนยันอัปสกิล · ${skills.filter((k) => plan[k.id] > start[k.id]).length} สกิล · ${added} แต้ม`;
    }
    ui.reset.disabled = field ? pending || sum(plan) <= sum(start) : !sum(plan);
  }
  ui.frame.querySelectorAll("img").forEach(startPicture);
  render();
  return {
    ...ui,
    /** (G4.47) ค่าเติบโตใหม่จากเซิร์ฟเวอร์ · ระดับสกิลเปลี่ยน (รีเซ็ต) = ล้างแผนที่วางค้างไว้ */
    sync(next: { plan: Plan; left: number; job: number; needsTicket: boolean }) {
      const total = next.left + sum(next.plan);
      const changed = skills.some((s) => next.plan[s.id] !== start[s.id]);
      if (!changed && total === budget && next.needsTicket === needsTicket && selector.value === String(next.job)) return;
      needsTicket = next.needsTicket;
      budget = total;
      selector.value = String(next.job);
      if (changed) {
        start = { ...next.plan };
        feedback = "";
      }
      if (changed || sum(plan) > budget) plan = { ...start };
      render();
    },
    /** (G15.72) ผลอัปสกิล: หน้าเดิม สกิลเดิม · ไม่สำเร็จ = บอกเหตุผล แผนยังอยู่ (ระดับใหม่มาทาง sync) */
    outcome(ok: boolean, message: string) {
      if (!pending) return;
      pending = false;
      why = ok ? "" : message;
      feedback = message;
      render();
    },
    /** (G4.41) ปุ่มในหน้าคุยของครูนาเดีย: ถามเลย */
    askReset() {
      resetPoints?.askNow();
    },
    /** (G4.8) ผลรีเซ็ตแต้ม สำเร็จหรือไม่สำเร็จ (ระดับใหม่มาทาง sync) */
    resetOutcome(message: string) {
      feedback = message;
      render();
    },
    /** Esc: ปิดกล่องยืนยันก่อน · true = มีกล่องให้ปิด */
    dismiss: () => resetPoints?.dismiss() ?? false,
  };
}
