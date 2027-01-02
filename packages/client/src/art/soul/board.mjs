import { SKILL_LINES, SKILL_NODES } from "../../logic/skill-tree.ts";
import { place } from "../../ui/shop-d2.ts";
import { createSkillFrame, createSkillNode, drawSkillLink } from "../../ui/skill-frame.ts";
import { SkillResetButton } from "../../ui/skill-reset.ts";
import { TH } from "../../logic/text-th.ts";
import { startPicture } from "../../art/ui/board-picture.ts";
import "../../ui/archer-skill-board.css";
import "./style.css";
import original from "./atlas.png?url";
import { lantern } from "./lantern.mjs";
const atlas=original;
import { manaCost, allowed, byId, budgetAt, gates, paths, shared, skills, sum, valid } from "@upclass/shared/data/soul-plan.mjs";
const kinds = { guard: "ป้องกัน", active: "กดใช้", buff: "บัฟ", passive: "ติดตัว", ultimate: "ท่าใหญ่", summon: "อัญเชิญ" };
const elementNames = { dark: "ธาตุความมืด", fire: "เพลิงโลหิต", ghost: "ธาตุวิญญาณ", shared: "สกิลร่วม" };
const marks = {
  dark: '<path fill="currentColor" d="M15 1a11 11 0 1 0 8 14A9 9 0 0 1 15 1Z"/><path fill="currentColor" d="m17 3 1.6 3.4L22 8l-3.4 1.5L17 13l-1.6-3.5L12 8l3.4-1.6Z"/>',
  ghost: '<path fill="currentColor" fill-rule="evenodd" d="M3 22V10a9 9 0 0 1 18 0v12l-4-3-3 3-3-3-4 3-2-2ZM7 8v5h3V8zm7 0v5h3V8z"/>',
  fire: '<path fill="currentColor" fill-rule="evenodd" d="M12 1C10 5 4 11 4 15a8 8 0 1 0 16 0C20 11 14 5 12 1ZM7 15q1 5 5 5v-2q-3 0-3-3Z"/>',
  shared: '<path fill="currentColor" fill-rule="evenodd" d="m12 0 4 8 7 4-7 4-4 8-4-8-7-4 7-4Zm0 7-4 5 4 5 4-5Z"/>'
};
/** What the room has saved for this character. */
export const saved = (g) => ({
  r: Object.fromEntries(skills.map((s) => [s.id, g?.skillRanks?.["soul." + s.id] ?? 0])),
  points: g?.skillPoints ?? 0,
  jobLevel: g?.jobLevel ?? 1,
  needsTicket: g?.skillResetNeedsTicket === true
});
export function createSoulBoard(stage, close, field) {
  let plan = { ...field?.r ?? field.r }, budget = field.points + sum(field.r), current = "grasp", feedback = "";
  // (G15.72) pending = waiting for the room's answer · why = the reason the last confirm failed
  let pending = false, why = "";
  const picked = () => skills.filter((s) => plan[s.id] > field.r[s.id]);
  function block(delta) {
    if (pending) return TH.skills.sending;
    if (delta > 0) {
      if (plan[current] >= byId[current].max) return TH.skills.block.max;
      if (!allowed(current, plan)) return "ยังไม่ครบเงื่อนไข";
      if (sum(plan) >= budget) return TH.skills.noPoints;
    } else {
      if (!plan[current]) return "ยังไม่ได้เรียน";
      if (plan[current] <= field.r[current]) return "คืนได้เฉพาะแต้มที่ยังไม่ยืนยัน";
      if (!valid({ ...plan, [current]: plan[current] - 1 }, budget)) return "คืนแต้มสกิลที่ต้องใช้ท่านี้ก่อน";
    }
    return "";
  }
  const make = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    n.className = cls;
    parent.append(n);
    if (text) n.textContent = text;
    return n;
  };
  function icon(target, id, badge = false) {
    const s = byId[id], a = make("span", "skw-node-ico as-art", target);
    a.style.backgroundImage = `url("${atlas}")`;
    a.style.backgroundSize = "404% 404%";
    a.style.backgroundPosition = `${(s.index % 4 * 101 + 0.5) / 3.04}% ${(Math.floor(s.index / 4) * 101 + 0.5) / 3.04}%`;
    if (badge) {
      const m = make("span", "as-element", target);
      m.dataset.element = s.element;
      m.title = elementNames[s.element];
      m.innerHTML = `<svg viewBox="0 0 24 24">${marks[s.element]}</svg>`;
      m.setAttribute("aria-hidden", "true");
    }
  }
  const ui = createSkillFrame(stage, "ผังสกิลผู้พันธนาวิญญาณ", "Soul Binder · คลาส 1", close);
  place(ui.title, 72, 14, 242, 36);
  ui.title.style.fontSize = "19.5px";
  ui.frame.classList.add("as-frame", "binder-board");
  ui.career.hidden = true;
  ui.dt.facts.hidden = true;
  ui.dt.cast.previousElementSibling.textContent = "วิญญาณ";
  ui.dt.cast.parentElement.querySelector("img")?.remove();
  const focus = make("span", "cl-focus", ui.dt.cast.parentElement);
  focus.style.backgroundImage = 'url("' + atlas + '")';
  lantern(ui, atlas, () => plan);
  // (G4.48) The same "reset points" button as every class, in place of the plan summary
  const resetPoints = new SkillResetButton(ui.summary, ui.frame, {
    state: () => {
      const info = field.reset.info();
      return { ...info, refund: sum(field.r), needsTicket: field.needsTicket, pending: info.pending || pending };
    },
    send: () => field.reset.send(),
    go: () => field.reset.go()
  });
  const selector = make("select", "cl-select d2-abs", ui.head);
  selector.setAttribute("aria-label", "เลือกเลเวลอาชีพสำหรับลองแต้ม");
  place(ui.sub, 302, 14, 142, 36);
  place(selector, 444, 12, 96, 40);
  for (let lv = 1; lv <= 50; lv++) selector.add(new Option("Job Lv. " + lv, String(lv)));
  selector.value = String(field.jobLevel);
  selector.onchange = () => {
    budget = budgetAt(Number(selector.value));
    if (sum(plan) > budget) {
      plan = { ...field.r };
      feedback = "เริ่มแผนใหม่ตามแต้มที่มีในระดับนี้";
    } else feedback = "";
    ui.planPanel.hidden = true;
    render();
  };
  selector.title = "ลดระดับต่ำกว่าแต้มที่ใช้แล้วจะเริ่มแผนใหม่";
  ui.note.textContent = "แผนทดลองในหน้านี้เท่านั้น\nไม่มีผลกับตัวละครในเกม";
  if (field) {
    selector.disabled = true;
    ui.note.textContent = "ลากท่าที่เรียนแล้วลงช่อง 1–9";
  }
  const nodes = /* @__PURE__ */ new Map();
  const counts = [];
  function title(label, color, x, y) {
    const h = make(x === 30 ? "button" : "div", "skw-line d2-abs", ui.board);
    const branch = paths.find((p) => p.label === label);
    if (branch) h.onclick = () => select(branch.ids[0]);
    place(h, branch ? 8 : x, y - 14, branch ? 143 : 145, 28);
    h.style.color = color;
    make("span", "skw-line-name", h, label);
    counts.push(make("span", "skw-line-count", h));
  }
  function node(id, x, y) {
    const s = byId[id], n = createSkillNode(ui.board, id, s.name, s.kind, x, y);
    n.label.onclick = () => select(id);
    n.row.onclick = () => select(id);
    n.tag.textContent = kinds[s.kind];
    icon(n.btn, id, true);
    n.btn.onclick = () => select(id);
    if (field && s.mp) field.drag(n.btn, id);
    nodes.set(id, { ...n, x, y });
  }
  const anchors = Object.values(SKILL_NODES);
  const [first, fork, join, last] = [...new Set(anchors.map((n) => n.x))].sort((a, b) => a - b);
  paths.forEach((p, i) => {
    const line = SKILL_LINES[i];
    const rows = anchors.filter((n) => n.line === line.id);
    const y = rows.find((n) => n.x === first).y;
    title(p.label, p.tone, 30, line.y);
    node(p.ids[0], first, y);
    node(p.ids[1], fork, Math.min(...rows.map((n) => n.y)) - (2 - i));
    node(p.ids[2], fork, Math.max(...rows.map((n) => n.y)) - (2 - i));
    node(p.ids[3], join, y);
  });
  shared.forEach((id, i) => node(id, last, nodes.get(paths[i].ids[0]).y));
  title("สกิลร่วม", "#855a21", 589, SKILL_LINES[0].y);
  function select(id) {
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
    if (pending) return;
    plan = { ...field.r };
    select(current);
  };
  ui.confirm.onclick = () => {
    if (pending || !valid(plan, budget)) return;
    if (field) {
      const up = picked();
      if (!up.length) return;
      // (G15.72) The page stays on this skill and waits for the answer in outcome()
      pending = field.apply(Object.fromEntries(up.map((s) => [s.id, plan[s.id]])));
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
    const s = byId[current], rank = plan[current], { dt } = ui;
    const sources = new Set(gates(current, plan).flatMap((g) => g.ids));
    ui.points.textContent = `แต้มคงเหลือ ${budget - sum(plan)}`;
    resetPoints.render();
    [...paths.map((p) => p.ids), shared].forEach(
      (ids, i) => counts[i].textContent = `${ids.filter((k) => plan[k]).length}/${ids.length}`
    );
    ui.changes.replaceChildren();
    if (!sum(plan)) make("p", "skw-plan-note", ui.changes, "เลือกท่าแรกของสายใดก็ได้เพื่อลงแต้ม");
    for (const k of skills.filter((k2) => plan[k2.id])) {
      const b = make("button", "skw-change", ui.changes);
      b.onclick = () => select(k.id);
      b.setAttribute("aria-pressed", String(k.id === current));
      icon(b, k.id);
      make("b", "", b, k.name);
      make("span", "", b, `Lv. ${plan[k.id]} / ${k.max}`);
    }
    for (const [id, n] of nodes) {
      n.btn.dataset.state = plan[id] ? "learned" : allowed(id, plan) ? "ready" : "locked";
      n.btn.classList.toggle("selected", id === current);
      n.btn.classList.toggle("as-source", sources.has(id));
      n.btn.title = byId[id].name + " · " + elementNames[byId[id].element] + " · " + kinds[byId[id].kind];
      n.btn.setAttribute("aria-pressed", String(id === current));
      n.btn.setAttribute("aria-label", `${byId[id].name} Lv. ${plan[id]} / ${byId[id].max}`);
      n.lv.textContent = plan[id] ? `Lv. ${plan[id]}/${byId[id].max}` : allowed(id, plan) ? "เรียนได้" : "";
    }
    ui.links.replaceChildren();
    for (const p of paths) {
      for (const id of p.ids.slice(1)) {
        const gs2 = gates(id, plan);
        for (const g of gs2) {
          if (id === "curse") {
            const from = nodes.get("keeper"), to = nodes.get(id);
            const seg = (x2, y2, w, h2) => {
              const el = make("i", g.met ? "skw-link met" : "skw-link", ui.links);
              el.style.setProperty("--tone", p.tone);
              place(el, x2, y2, w, h2);
            };
            const x = from.x - 96, y = from.y + 19;
            seg(x, y, 77, 2);
            seg(x, y, 2, to.y - y);
            seg(x, to.y - 1, from.x - x - 25, 2);
            const tag = make("span", "skw-link-lv" + (g.met ? " met" : ""), ui.links, g.label);
            tag.dataset.link = "keeper>curse";
            if (g.met) tag.style.background = tag.style.borderColor = p.tone;
            place(tag, x + 6, to.y - 11, 44, 22);
            const arrow = make("i", "skw-arrow d2-abs", ui.links);
            arrow.style.color = p.tone;
            place(arrow, to.x - 32, to.y - 5, 0, 0);
            continue;
          }
          drawSkillLink(
            ui.links,
            nodes.get(g.ids[0]),
            nodes.get(id),
            p.tone,
            g.ids[0] + ">" + id,
            g.label,
            g.met,
            { join: id === p.ids[3], allMet: gs2.every((g2) => g2.met) }
          );
        }
      }
    }
    for (const id of shared) {
      const dest = nodes.get(id), gs2 = gates(id, plan);
      gs2.forEach(
        (g, i) => drawSkillLink(
          ui.links,
          { x: 502, y: dest.y + (gs2.length === 1 ? 0 : i === 0 ? -16 : 16) },
          dest,
          "#956a2c",
          g.ids.join("|") + ">" + id,
          g.label,
          g.met,
          { join: true, group: true, allMet: gs2.every((g2) => g2.met) }
        )
      );
    }
    dt.ico.replaceChildren();
    dt.ico.dataset.state = "learned";
    icon(dt.ico, current, true);
    dt.line.textContent = elementNames[s.element];
    dt.kind.className = "skw-tag d2-abs " + s.kind;
    dt.kind.textContent = kinds[s.kind];
    dt.name.textContent = s.name;
    dt.name.style.fontSize = s.name.length > 16 ? "21px" : "24px";
    dt.lv.textContent = `Lv. ${rank} / ${s.max}`;
    dt.pips.replaceChildren();
    for (let i = 0; i < s.max; i++) make("i", i < rank ? "on" : "", dt.pips);
    dt.effect.textContent = s.effect;
    dt.mana.textContent = s.mp ? manaCost(s, rank) + " MP" : "ไม่ใช้";
    dt.cooldown.textContent = s.cd ? s.cd + " วินาที" : "—";
    dt.cooldown.previousElementSibling.textContent = s.kind === "passive" && s.cd ? "คูลดาวน์ภายใน" : "คูลดาวน์";
    dt.cast.textContent = s.souls;
    ui.levels.replaceChildren();
    const h = make("div", "skw-level-head", ui.levels);
    make("b", "", h, "ผลตามระดับ");
    make("small", "", h, s.hint);
    const v = make("div", "skw-values", ui.levels);
    for (const [r, label, k] of [
      [rank, "ปัจจุบัน", ""],
      [Math.min(rank + 1, s.max), rank === s.max ? "สูงสุด" : "ถัดไป", "next"]
    ]) {
      const c = make("div", "skw-value " + k, v);
      make("span", "", c, `${label} · Lv. ${r}${s.mp && r ? " · " + manaCost(s, r) + " MP" : ""}`);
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
        s.value(r)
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
    dt.status.textContent = feedback || block(1) || (plan[current] > field.r[current] && block(-1) ? "สกิลที่ต่อจากท่านี้ยังต้องใช้ระดับนี้" : "ใช้ 1 แต้มต่อระดับ");
    ui.minus.title = block(-1) || "คืน 1 แต้ม";
    dt.btn.title = block(1);
    dt.btn.disabled = !!block(1);
    ui.minus.disabled = !!block(-1);
    // (G15.72) The button itself says when the rank is full or the points are gone
    const open = rank < s.max && !(allowed(current, plan) && sum(plan) >= budget);
    dt.btnMain.textContent = rank >= s.max ? TH.skills.block.max : open ? `＋ วางแต้ม Lv. ${rank + 1}` : TH.skills.noPoints;
    dt.btnCost.textContent = open ? "ใช้ 1 แต้ม" : "";
    const up = picked(), used = sum(plan) - sum(field.r);
    ui.confirm.disabled = pending || !valid(plan, budget) || !up.length;
    ui.confirm.textContent = pending ? TH.skills.sending : used ? `ยืนยันอัปสกิล · ${up.length} สกิล · ${used} แต้ม` : "ยืนยันอัปสกิล";
    ui.reset.disabled = pending || !up.length;
  }
  ui.frame.querySelectorAll("img").forEach(startPicture);
  render();
  return {
    frame: ui.frame,
    stage,
    /** New growth from the room · opening = the window was just opened, a plan left behind is dropped */
    sync(g, opening = false) {
      const next = saved(g), total = next.points + sum(next.r);
      const changed = skills.some((s) => next.r[s.id] !== field.r[s.id]);
      if (!opening && !changed && total === budget && next.jobLevel === field.jobLevel && next.needsTicket === field.needsTicket) return;
      if (changed || opening && !pending) {
        plan = { ...next.r };
        feedback = "";
        ui.planPanel.hidden = true;
      }
      Object.assign(field, next);
      budget = total;
      selector.value = String(field.jobLevel);
      render();
    },
    outcome(ok, text = TH.skills.fail) {
      if (!pending) return;
      pending = false;
      why = ok ? "" : text;
      feedback = why || "บันทึกการอัปสกิลแล้ว";
      render();
    },
    resetOutcome: render,
    askReset: () => resetPoints.askNow(),
    dismissPanel: () => resetPoints.dismiss()
  };
}
