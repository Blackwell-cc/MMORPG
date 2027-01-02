import { createSoulBoard, saved } from "./board.mjs";
import { byId, vesselCapacity, vesselBonus } from "@upclass/shared/data/soul-plan.mjs";
import { soulCastNow, soulOpen, soulReady } from "../../logic/soul-cast.ts";
import { serverText } from "../../logic/server-words.ts";
import atlas from "./atlas.png?url";
import { portal, soldier } from "./paint.mjs";
import { rendGround, rendFront } from "./rend-fx.mjs";
import { seekerGround, seekerFront } from "./seeker-fx.mjs";
import { vesselBack, vesselFront } from "./vessel-fx.mjs";
import { effects } from "./effects.mjs";
let socket, scene, latest, received = 0, board, buffs = [];
const clock = () => latest.t + Math.min(200, performance.now() - received);
const units = /* @__PURE__ */ new Map();
const art = (i) => 'url("' + atlas + '") ' + (0.16 + 33.22 * (i % 4)) + "% " + (0.16 + 33.22 * Math.floor(i / 4)) + "% /404% 404%";
export function bindScene(s) {
  scene = s;
}
export function bindBuff(...nodes) {
  buffs = nodes;
}
// (G12.48 G15.89) The shared skill bar and AUTO cast through FieldScene; these answer what the room last said.
export const ready = (id, now) => soulReady(id, byId[id.slice(5)]?.cost ?? 0, latest ?? undefined, now);
// Souls are a second purse: AUTO saves them for the skill whose turn it is (skill-turns.ts purseHolds).
export const purse = (now) => latest ? { have: latest.souls, cost: (id) => byId[id.slice(5)]?.cost ?? 0, cooled: (id) => soulOpen(id, latest, now) } : undefined;
export const readyAt = (id) => latest?.ready[id.slice(5)] ?? 0;
const drag = (begin) => (el, id) => el.addEventListener("pointerdown", (e) => begin?.("soul." + id, e));
// (G15.90) One board per skill window: it stays open after confirming and gets the room's answers through the returned board.
export function show(stage, close, growth, learn, begin, reset) {
  if (board?.stage !== stage) {
    board?.frame.remove();
    const field = { ...saved(growth), reset, apply: (up) => learn(Object.fromEntries(Object.entries(up).map(([id, v]) => ["soul." + id, v]))) };
    // Only a learned skill can go to the bar: on a phone a tap on any other one just shows it, as in the other classes.
    field.drag = drag((id, e) => { if (field.r[id.slice(5)]) begin?.(id, e); });
    board = createSoulBoard(stage, close, field);
  }
  board.sync(growth, true);
  board.frame.hidden = false;
  return board;
}
export function hide() {
  if (board) board.frame.hidden = true;
}
export function connect(room) {
  socket = room;
  latest = null;
  units.clear();
  document.querySelectorAll(".sb-active").forEach((n) => n.remove());
  room.onMessage("soul:error", (text) => scene?.soulRefused?.(serverText(text)));
  room.onMessage("soul:state", (data) => {
    if (room !== socket) return;
    if (data.error) {
      scene?.hud.notice(serverText(data.error), "warn");
      return;
    }
    for (const a of data.alerts) {
      if (latest && latest.alerts.some((v) => v.id === a.id && v.at === a.at)) continue;
      if (a.id === "interrupted") scene?.hud.notice("หยุดร่ายบัฟแล้ว", "warn");
      if (a.id === "learn") scene?.hud.notice("ใช้ผังสกิลใหม่แล้ว", "good");
    }
    const cast = soulCastNow(latest ?? undefined, data);
    latest = data;
    received = performance.now();
    for (const id of cast) scene?.soulCast?.(id);
    for (const u of data.units) {
      const prev = units.get(u.id), d = prev ? Math.hypot(prev.x - u.x, prev.y - u.y) : 0;
      units.set(u.id, { ...u, prevX: d < 95 ? prev?.x ?? u.x : u.x, prevY: d < 95 ? prev?.y ?? u.y : u.y, step: (prev?.step ?? 0) + d });
    }
    for (const id of units.keys()) if (!data.units.some((u) => u.id === id)) units.delete(id);
    hud();
  });
}
function hud() {
  const { r, souls, spent, edge, cycle, ward } = latest, t = clock();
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
  // (G15.89) The shared bar draws the icon, key, count and cooldown; this only says "casting" or "souls short".
  document.querySelectorAll(".ahud-hit[data-key]").forEach((cell) => {
    const id = scene?.soulSkillAt?.(cell.dataset.key), s = byId[id];
    let icon = cell.querySelector(".sb-active");
    const casting = s && latest.events.find((e) => e.id === id && e.channel && !e.finished && !e.cancel);
    const msg = !s || !r[id] ? "" : casting ? "ร่าย" : souls < s.cost ? souls + "/" + s.cost : "";
    if (!msg) {
      icon?.remove();
      return;
    }
    if (!icon) {
      icon = document.createElement("span");
      icon.className = "sb-active";
      icon.style.cssText = "position:absolute;inset:3px;border-radius:6px;display:grid;place-items:center;background:#1d1136b0;color:white;font:600 16px Prompt;text-shadow:1px 1px 2px #000;pointer-events:none";
      cell.append(icon);
    }
    icon.textContent = msg;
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
