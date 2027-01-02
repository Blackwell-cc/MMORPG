import { createSoulBoard } from "./board.mjs";
import { byId, vesselCapacity, vesselBonus } from "@upclass/shared/data/soul-plan.mjs";
import {skillMpCost} from "@upclass/shared/rules/mana.ts";
import atlas from "./atlas.png?url";
import { portal, soldier } from "./paint.mjs";
import { rendGround, rendFront } from "./rend-fx.mjs";
import { seekerGround, seekerFront } from "./seeker-fx.mjs";
import { vesselBack, vesselFront } from "./vessel-fx.mjs";
import { castMs, recoveryMs } from "@upclass/shared/data/soul-timing.mjs";
import { defaults, soulLayout, soulReady, soulBusy } from "../../logic/soul-auto.mjs";
import { effects } from "./effects.mjs";
let socket, scene, latest, received = 0, board, bar = [], buffs = [];
const clock = () => latest.t + Math.min(200, performance.now() - received);
const units = /* @__PURE__ */ new Map();
let nextAuto = 0;
export function autoState(slots) {
  return {
    slots: soulLayout(bar, slots),
    ranks: latest ? Object.fromEntries(Object.entries(latest.r).map(([k,r]) => ["soul."+k,r])) : {},
    mp: latest?.mp,
    busy: !latest || performance.now()<nextAuto || soulBusy(latest,clock()),
    reach: (id, checkMana=true) => latest ? soulReady(latest,clock(),id,checkMana) : 0
  };
}
export function autoCast(id,target) {
  if (!scene || !latest || scene.peaceful || scene.social?.duel || performance.now()<nextAuto || !soulReady(latest,clock(),id)) return false;
  const sent=scene.link.sendAttack({ requestId:scene.newRequestId(),kind:"skill",skillId:id,aimX:target.x,aimY:target.y,targetId:target.id });
  if (sent) nextAuto=performance.now()+recoveryMs(id.slice(5))+95;
  return sent;
}
const art = (i) => 'url("' + atlas + '") ' + (0.16 + 33.22 * (i % 4)) + "% " + (0.16 + 33.22 * Math.floor(i / 4)) + "% /404% 404%";
const key = (i) => String((i + 1) % 10);
export function bindScene(s) {
  scene = s;
}
export function bindBuff(...nodes) {
  buffs = nodes;
}
export function use(slot, target) {
  const id = bar[(+slot + 9) % 10];
  if (!scene || !latest || !id || document.activeElement?.closest("input,textarea,select,[contenteditable]") || scene?.hud.windowOpen?.() || scene?.peaceful || scene?.social?.duel) return;
  if (!byId[id] || !latest.r[id]) return;
  scene.link.sendAttack({ requestId: scene.newRequestId(), kind: "skill", skillId: "soul." + id, aimX: scene.aimPoint().x, aimY: scene.aimPoint().y, targetId: typeof target === "string" ? target : target?.id });
}
function drag(el, id) {
  el.addEventListener("pointerdown", (e) => {
    if (!latest?.r[id] || e.button !== 0) return;
    const ghost = document.createElement("div");
    ghost.style.cssText = "pointer-events:none;position:fixed;border:2px solid gold;border-radius:8px;width:44px;height:44px;z-index:99999;background:" + art(byId[id].index);
    function move(p) {
      if (Math.hypot(p.clientX - e.clientX, p.clientY - e.clientY) < 6) return;
      if (!ghost.isConnected) document.body.append(ghost);
      ghost.style.left = p.clientX - 22 + "px";
      ghost.style.top = p.clientY - 22 + "px";
    }
    function end(p) {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", end, true);
      window.removeEventListener("pointercancel", end, true);
      if (!ghost.isConnected) return;
      ghost.remove();
      if (p.type === "pointercancel") return;
      for (const [i, name] of bar.entries()) {
        const rect = document.querySelector('.ahud-hit[data-key="' + key(i) + '"]')?.getBoundingClientRect();
        if (!rect || i === 9 || p.clientX < rect.left || p.clientX > rect.right || p.clientY < rect.top || p.clientY > rect.bottom) continue;
        bar[bar.indexOf(id)] = name;
        bar[i] = id;
        localStorage.setItem("soul-binder:bar", JSON.stringify(bar));
        hud();
        break;
      }
    }
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", end, true);
    window.addEventListener("pointercancel", end, true);
  });
}
export function show(stage, close, growth, learn) {
  board?.frame.remove();
  const r = Object.fromEntries(Object.keys(byId).map((k) => [k, growth.skillRanks["soul." + k] ?? 0]));
  board = createSoulBoard(stage, close, { r, points: growth.skillPoints, jobLevel: growth.jobLevel, drag, apply: (plan) => {
    const ranks = Object.fromEntries(Object.entries(plan).filter(([id, v]) => v > r[id]).map(([id, v]) => ["soul." + id, v]));
    if (Object.keys(ranks).length && learn(ranks)) close();
  } });
  board.frame.hidden = false;
}
export function hide() {
  if (board) board.frame.hidden = true;
}
export function connect(room) {
  nextAuto = 0;
  socket = room;
  latest = null;
  units.clear();
  document.querySelectorAll(".sb-active").forEach((n) => n.remove());
  room.onMessage("soul:error", (text) => scene?.hud.notice(text, "warn"));
  bar = [...defaults];
  try {
    const saved = JSON.parse(localStorage.getItem("soul-binder:bar") || "[]");
    if (saved[9] === "empty" && saved.length === 10 && defaults.every((d) => saved.includes(d))) bar = saved;
  } catch {
  }
  room.onMessage("soul:state", (data) => {
    if (room !== socket) return;
    if (data.error) {
      scene?.hud.notice(data.error, "warn");
      return;
    }
    for (const a of data.alerts) {
      if (latest && latest.alerts.some((v) => v.id === a.id && v.at === a.at)) continue;
      if (a.id === "interrupted") scene?.hud.notice("หยุดร่ายบัฟแล้ว", "warn");
      if (a.id === "learn") scene?.hud.notice("ใช้ผังสกิลใหม่แล้ว", "good");
    }
    latest = data;
    received = performance.now();
    for (const u of data.units) {
      const prev = units.get(u.id), d = prev ? Math.hypot(prev.x - u.x, prev.y - u.y) : 0;
      units.set(u.id, { ...u, prevX: d < 95 ? prev?.x ?? u.x : u.x, prevY: d < 95 ? prev?.y ?? u.y : u.y, step: (prev?.step ?? 0) + d });
    }
    for (const id of units.keys()) if (!data.units.some((u) => u.id === id)) units.delete(id);
    hud();
  });
}
function hud() {
  const { r, mp, souls, spent, ready, edge, cycle, ward } = latest, t = clock();
  const status = [{ id: "lamp" }, latest.units[0], ward, edge, cycle];
  buffs.forEach((el, i) => {
    const b = status[i], id = ["lamp", "keeper", "ward", "edge", "cycle"][i];
    el.hidden = !b;
    if (!b) return;
    el.dataset.buff = id;
    el.querySelector(".as-art").style.background = art(i ? byId[id].index : 15);
    el.querySelector("b").textContent = i ? Math.max(0, Math.ceil((b.until - t) / 1e3)) : souls + "/" + vesselCapacity(r.vessel);
    el.style.setProperty("--shade", (i ? 360 * (t - (b.born ?? b.at)) / (b.until - (b.born ?? b.at)) : 0) + "deg");
    const text = i ? byId[id].name + " · " + byId[id].value(r[id]) + (b.hp ? " · เหลือ " + b.hp + " HP" : "") : "ตะเกียง · ฆ่ามอนเอง +1 ดวง · พลังวิญญาณ +" + vesselBonus(r.vessel, souls) + "% · วัฏจักร " + spent + "/5";
    el.querySelector(".ahud-buff-tip").textContent = text;
    el.setAttribute("aria-label", text);
  });
  document.querySelectorAll(".ahud-hit[data-key]").forEach((cell) => {
    const k = cell.dataset.key;
    let icon = cell.querySelector(".sb-active");
    if (!/^[1-9]$/.test(k)) {
      icon?.remove();
      return;
    }
    const id = bar[(+k + 9) % 10], s = byId[id], rank = r[id], cost = s ? skillMpCost("soul."+id,rank) : 0;
    if (!icon) {
      icon = document.createElement("span");
      icon.className = "sb-active";
      icon.style.cssText = "position:absolute;inset:1px;border-radius:7px;border:2px solid #ebbd74;color:white;font:600 18px Prompt;text-shadow:1px 1px 2px #000;pointer-events:auto;cursor:pointer";
      icon.innerHTML = '<span style="position:absolute;inset:0;display:grid;place-items:center;border-radius:5px"></span><b style="position:absolute;top:-3px;left:-3px;color:#21122c;background:#ffe8bb;border-radius:4px;padding:0 4px;font:600 13px Prompt"></b>';
      for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "pointerenter", "pointermove"])
        icon.addEventListener(type, (e) => {
          e.stopPropagation();
          if (type === "click") use(cell.dataset.key);
        });
      cell.append(icon);
    }
    if (icon.dataset.skill !== id) {
      icon.style.background = art(s?.index ?? 15);
      icon.dataset.skill = id;
    }
    icon.dataset.rank = String(rank ?? 0);
    icon.dataset.mp = String(mp);
    icon.dataset.souls = String(souls);
    icon.dataset.hits = String(latest.events.find((e) => e.id === id)?.links.filter((l) => l.beats?.length).length ?? 0);
    const cd = ready[id] - t;
    const casting = latest.events.find((e) => e.id === id && e.channel && !e.finished);
    const msg = casting ? "ร่าย" : !s ? "+" : !rank ? "🔒" : cd > 0 ? cd < 1e3 ? (cd / 1e3).toFixed(1) : Math.ceil(cd / 1e3) : souls < s.cost ? souls + "/" + s.cost : mp < cost ? "MP" : "";
    icon.children[0].textContent = String(msg);
    icon.children[0].style.background = msg && s ? "#1d1136b0" : "transparent";
    icon.children[1].textContent = k;
    icon.style.borderColor = casting ? id === "edge" ? "#ff7269" : "#e6b6ff" : "#ebbd74";
    icon.title = s ? s.name + " Lv. " + rank + " · " + cost + " MP · " + s.cd + " วิ · " + (castMs[id] ? "ร่าย " + castMs[id] / 1e3 + " วิ · " : "") + s.souls + "\n" + s.effect : "";
  });
}
export function actors(c, unit, list, calm) {
  if (!latest) return;
  const t = clock(), f = Math.min(1, (performance.now() - received) / 52);
  for (const u of units.values()) {
    const x = (u.prevX + (u.x - u.prevX) * f) / unit, y = (u.prevY + (u.y - u.prevY) * f) / unit;
    if (t > u.born) list.push({ y, draw: () => soldier(c, x, y, t, u, calm) });
  }
}
export function ground(c, u, calm, mobs, h) {
  if (!latest || !h) return;
  const t = clock();
  h.execution = h.seeking = void 0;
  h.ritual = Infinity;
  for (const e of latest.events) {
    const ms = t - e.at;
    if (e.channel) {
      if (!e.finished || t - e.finished < 245) h.seeking = { ms, face: e.face, hold: (e.finished ? e.finished - e.at : e.channel) + 245, channel: e.channel };
      continue;
    }
    if (e.id === "crescent" && ms < 700) h.execution = { crescent: true, ms, face: e.face };
    else if (e.id === "hook" && ms < 700) h.execution = { chains: true, ms, face: e.face };
    else if (e.id !== "break" && ms < (e.id === "rend" ? 1220 : 600)) h.seeking = { ms, face: e.face, hold: e.id === "rend" ? 1220 : 590 };
    if (e.id === "rend") rendGround(c, calm, t, h, e);
    if (e.id === "seeker") seekerGround(c, calm, t, h, e);
    if (e.id === "keeper") portal(c, e.x / u, e.y / u, ms / 1e3, 92, calm);
  }
  for (const a of units.values()) portal(c, a.x / u, a.y / u, (t - a.born) / 1e3, 40, calm);
  vesselBack(c, calm, h, { ...latest, vessel: latest.r.vessel });
  effects(c, u, calm, t, h, mobs, latest, false);
}
export function foreground(c, u, calm, h, mobs) {
  if (!latest || !h) return;
  const t = clock();
  for (const e of latest.events) {
    if (e.id === "rend") rendFront(c, u, calm, t, h, e, mobs);
    if (e.id === "seeker") seekerFront(c, u, calm, t, h, e, mobs);
  }
  vesselFront(c, calm, t, h, { ...latest, vessel: latest.r.vessel });
  effects(c, u, calm, t, h, mobs, latest, true);
}
