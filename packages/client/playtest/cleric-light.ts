import { type ActionEvent, type GrowthSnapshot } from "@upclass/shared";
import {
  SOLAR,
  SOLAR_PATH,
  VERDICT,
  LIGHT_EVENT,
  type LightFx,
  type LightPoint,
} from "@upclass/shared/data/cleric.ts";
import { MAGE_RANGE } from "@upclass/shared/data/mage.ts";
import type { GameLink } from "../src/net/link.ts";
import { descending, arrow, stamp, flash, verdict } from "../src/art/world/cleric-solar.ts";
import { clearTarget } from "../src/logic/clear-target.ts";
import { ensureStyle as frameStyle } from "../src/ui/skill-window.ts";
import { ensureStyle as d2Style } from "../src/ui/shop-d2.ts";
import { ClericCareer } from "../src/ui/cleric-career.ts";
import { createClericBoard } from "./cleric-board.ts";
import atlas from "../../../previews/cleric-skill-board/icons.png?url";
import "./cleric-light.css";
import {
  cooldownMs,
  castMs,
  book,
  byId,
  firstSlot,
  planOfRanks,
  ranksOfPlan,

  spellId,
  supports,
  type Plan,
} from "@upclass/shared/data/cleric-plan.ts";
import { UNIT } from "../src/art/world/units.ts";
import { seal } from "../src/art/world/cleric-runes.ts";
import { cueSpell, clearCues } from "../src/art/world/cleric-art.ts";
import { clericArt, duration, slowBadge } from "../src/art/world/cleric-full.ts";

type Link = GameLink & { room?: { name: string; onMessage(type: string, fn: (e: LightFx) => void): () => void } };
type Scene = Phaser.Scene & {
  link: Link;
  world: { rangedCast?(e: ActionEvent, elapsed: number): void };
  serverNow: number;
  party?: { isMember(id: string): boolean };
  lastGrowth?: GrowthSnapshot;
  arrival?: unknown;
  rangedLock?: string;
  clickAttack?: { target?: string };
  newRequestId(): string;
  shotClear(p: LightPoint, t: LightPoint): boolean;
  hud: { notice(text: string, kind: "info" | "good"): void };
};
const full = true;
const actions = (full ? firstSlot : firstSlot.slice(0, 2)).map((key) => ({ ...book.get(spellId(key))!, key }));
type Spell = (typeof actions)[number];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export function connectCleric(game: Phaser.Game) {
  let attached: Link["room"], dispose: (() => void) | undefined, owner = false, previous:Scene|undefined;
  const check = () => {
    const s = game.scene.getScenes(true).find((s) => "link" in s) as Scene | undefined;
    const r = s?.link?.room;
    const mine = s?.lastGrowth?.jobId === "cleric";
    if (attached && (previous !== s || attached !== r || owner !== mine)) {
      dispose?.();
      attached = undefined;
    }
    if (s && r && s.link.state && !attached) {
      dispose = mount(s, r, mine);
      previous=s; attached=r; owner=mine;
    }
  };
  const poll = setInterval(check, 150);
  game.events.once("destroy",()=>{clearInterval(poll);dispose?.()});
}

function mount(s: Scene, room: NonNullable<Link["room"]>, owner:boolean) {
  const abort = new AbortController(),
    opts = { signal: abort.signal, capture: true },
    link = s.link;
  const notify = (text: string) => s.hud.notice(text, "info");
  const fx: { e: LightFx; at: number }[] = [];
  const cd = new Map<string, { until: number; total: number }>();
  const marks = new Map<string, number>();
  let held: Spell | undefined,
    nextTry = 0,
    waiting = "",
    waitUntil = 0,
    board: HTMLElement | undefined;
  const ranks = () => s.lastGrowth?.skillRanks ?? {};
  const slots = new Map<Spell, HTMLElement>();
  const slowed = new Map<string, { ids: string[]; until: number }>();
  const recipient = document.createElement("select");
  recipient.className = "cleric-recipient";
  recipient.setAttribute("aria-label", "เป้าหมายฮีลและเกราะ");
  recipient.hidden = true;
  let roster = "",
    refreshAt = 0;
  if (owner) document.body.append(recipient);
  recipient.onchange = () => recipient.blur();
  // FieldScene suppresses a basic animation when its target differs from
  // the player's attack lock. A skill can pick its own target without changing
  // that lock, so pair the server action with its cast cue in either order.
  let action: ActionEvent | undefined, confirmed = "";
  function showOwnCast() {
    if (!action || confirmed !== action.actionId) return;
    if (!document.hidden && s.rangedLock !== action.targetId)
      s.world.rangedCast?.(action, Math.max(0, s.serverNow - action.startedAt));
    action = undefined;
    confirmed = "";
  }
  const offAction = link.on("action", e => {
    if (e.actorId !== link.sessionId) return;
    action = e;
    showOwnCast();
  });
  const removeFx = room.onMessage(LIGHT_EVENT, (e) => {
    const at = performance.now();
    if (e.kind === "cast") cueSpell(e);
    if (e.kind === "slow") {
      if (!e.targets.length || !e.ms) slowed.delete(e.action);
      else slowed.set(e.action, { ids: e.targets, until: at + e.ms });
      return;
    }
    if (
      e.kind === "aid" &&
      (e.id === "cleric.heart" || (e.id === "cleric.shield" && (e.seconds || e.bonus === "end")))
    ) {
      for (let j = fx.length - 1; j >= 0; j--) {
        const old = fx[j]!.e;
        if (old.kind === "aid" && old.id === "cleric.shield" && old.target === e.target) fx.splice(j, 1);
      }
      if (e.bonus === "end") return;
    }
    if (e.actor === link.sessionId) {
      if (e.kind === "cast") {
        confirmed = e.action;
        showOwnCast();
        cd.set(e.id, { until: at + e.cd, total: e.cd });
        if (waiting === e.id) waiting = "";
      }
      if (e.kind === "strike") {
        if (e.mark && e.id === SOLAR.id) marks.set(e.target, at + SOLAR_PATH.markMs);
        else if (e.combo) marks.delete(e.target);
      }
    }
    if (e.kind === "end") {
      const i = fx.findIndex((v) => v.e.action === e.action && v.e.kind === "ray");
      if (i >= 0) fx.splice(i, 1);
    } else fx.push({ e, at });
  });

  // Both passes share the world camera, shake, actor interpolation and label order.
  // A launcher already running before the layer bridge was installed can keep its old canvas.
  const passes = true;
  const overlay = passes ? null : document.createElement("canvas");
  if (overlay) {
    overlay.className = "cleric-light-layer";
    overlay.setAttribute("aria-hidden", "true");
    s.game.canvas.insertAdjacentElement("afterend", overlay);
  }
  type Views = Map<string, { wx: number; wy: number }>;
  function paint(ctx: CanvasRenderingContext2D, front: boolean, low: boolean, players?: Views, monsters?: Views) {
    const now = performance.now(),
      state = link.state;
    if (!state || (!fx.length && !marks.size && !slowed.size)) return;
    const who = (id: string) => {
      const p = players?.get(id);
      return p ? { x: p.wx, y: p.wy } : state.players.get(id);
    };
    ctx.save();
    if (players) ctx.scale(1 / UNIT, 1 / UNIT);
    const view = s.cameras.main.worldView;
    for (let i = fx.length - 1; i >= 0; i--) {
      const { e, at } = fx[i]!,
        age = now - at;
      if (age > duration(e)) {
        fx.splice(i, 1);
        continue;
      }
      const actor = who(e.actor);
      const p = e.kind === "cast" ? actor : e.kind === "ray" ? e.origin : "point" in e ? e.point : undefined;
      if (
        p &&
        (p.x < view.left - 900 || p.x > view.right + 900 || p.y < view.top - 800 || p.y > view.bottom + 900)
      )
        continue;
      const self = e.actor === link.sessionId;
      if (
        e.kind === "cast" ||
        e.kind === "aid" ||
        e.kind === "pulse" ||
        e.kind === "drain" ||
        (e.kind === "strike" && e.id !== SOLAR.id && e.id !== VERDICT.id)
      ) {
        clericArt(
          ctx,
          e,
          age,
          low,
          actor,
          e.kind === "aid" || e.kind === "drain" ? (e.target === e.actor ? actor : who(e.target)) : undefined,
          front,
          self && !!ranks()["cleric.faith"],
          self && !!ranks()["cleric.spring"],
        );
        if (!front && e.kind === "cast" && age < e.ms)
          for (const id of e.focus) {
            const m = state.monsters.get(id);
            if (m && m.hp > 0) descending(ctx, m, age / e.ms, low);
          }
      } else if (e.kind === "strike") {
        if (front) {
          if (e.id === VERDICT.id) verdict(ctx, e.point, age, e.combo, low);
          else flash(ctx, e.point, age, low);
        } else if (e.combo || e.id === VERDICT.id) {
          ctx.save();
          ctx.translate(e.point.x, e.point.y + 28);
          ctx.globalAlpha *= Math.max(0, 1 - age / 680);
          seal(ctx, "light", e.combo ? 69 : 45, low ? 0 : -age / 690);
          ctx.restore();
        }
      } else if (front && e.kind === "ray") {
        const d = Math.min(e.length, (SOLAR_PATH.speed * age) / 1000);
        if (d < e.length)
          arrow(
            ctx,
            {
              x: e.origin.x + e.dx * d,
              y: e.origin.y + e.dy * d + Math.min(1, d / 112) * 20,
              angle: Math.atan2(e.dy, e.dx),
              d,
              origin: e.origin,
            },
            age,
            low,
          );
      }
    }
    if (front)
      for (const [id, until] of marks) {
        const m = state.monsters.get(id);
        if (!m || m.hp <= 0 || until < now) {
          marks.delete(id);
          continue;
        }
        stamp(ctx, { x: m.x, y: m.y, cy: m.y - 35 }, until - now, low);
      }
    if (front && slowed.size) {
      const seen = new Set<string>(),
        placed: LightPoint[] = [];
      for (const [action, status] of slowed) {
        if (status.until <= now) {
          slowed.delete(action);
          continue;
        }
        for (const id of status.ids) {
          const m = state.monsters.get(id);
          if (!m || m.hp <= 0 || seen.has(id)) continue;
          seen.add(id);
          const body = monsters?.get(id);
          const x = (body?.wx ?? m.x) - 55,
            y = (body?.wy ?? m.y) - 80;
          let bx = x,
            by = y;
          for (const delta of [0, 30, -30, 60, -60]) {
            if (placed.every((p) => Math.hypot(p.x - x, p.y - y - delta) > 28)) {
              bx = x;
              by = y + delta;
              break;
            }
            bx = x - 28;
          }
          if (by !== y || bx !== x) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(bx, by);
            ctx.strokeStyle = "#fff2ad99";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          placed.push({ x: bx, y: by });
          slowBadge(ctx, bx, by);
        }
      }
    }
    ctx.restore();
  }
  if (passes) s.events.on("cleric:paint", paint);
  if (!owner) return () => { s.events.off("cleric:paint",paint); removeFx(); offAction(); clearCues(); };
  const learn = (lance: number, v: number, plan?: Plan) =>
    link.sendLearnSkills?.({
      requestId: s.newRequestId(),
      ranks: full && plan ? ranksOfPlan(plan) : { [SOLAR.id]: lance, [VERDICT.id]: v },
    });
  const off = link.on("learnSkillsResult", (r) => {
    if (!r.ok) notify("ยังอัปสกิลไม่ได้ ลองเปิดผังอีกครั้ง");
  });
  let career: ClericCareer | undefined;
  function openCareer() {
    if (!board || career?.isOpen) return;
    career ??= new ClericCareer(board, {
      player: () => link.state?.players.get(link.sessionId),
      growth: () => s.lastGrowth,
    });
    career.open();
  }
  function close() {
    career?.close();
    career = undefined;
    board?.remove();
    board = undefined;
  }
  function fit() {
    if (!board) return;
    career?.layout();
    const scale = Math.min(innerWidth / 1320, innerHeight / 748);
    const stage = board.firstElementChild as HTMLElement;
    stage.style.transform =
      "translate(" +
      (innerWidth - 1440 * scale) / 2 +
      "px," +
      (innerHeight - 706 * scale) / 2 +
      "px) scale(" +
      scale +
      ")";
  }
  function toggle() {
    held = undefined;
    if (board) {
      close();
      return;
    }
    d2Style();
    frameStyle();
    board = document.createElement("div");
    board.className = "d2 skw cleric-live-board";
    const stage = document.createElement("div");
    stage.className = "d2-stage";
    board.append(stage);
    document.body.append(board);
    fit();
    createClericBoard(stage, close, {
      rank: ranks()[SOLAR.id] ?? 0,
      verdict: ranks()[VERDICT.id] ?? 0,
      job: s.lastGrowth!.jobLevel,
      left: s.lastGrowth!.skillPoints,
      ...(full ? { plan: planOfRanks(ranks()), career: openCareer } : {}),
      learn: (a, b, plan) => {
        learn(a, b, plan);
        close();
      },
    });
  }
  function cast(def: Spell, repeat = false) {
    const now = performance.now(),
      state = link.state,
      me = state?.players.get(link.sessionId);
    if (
      board ||
      s.arrival ||
      !state ||
      !me ||
      me.hp <= 0 ||
      now < (cd.get(def.id)?.until ?? 0) - 70 ||
      (waiting === def.id && now < waitUntil)
    )
      return;
    if (!ranks()[def.id]) {
      if (!repeat) toggle();
      return;
    }
    if (s.lastGrowth!.mp < def.mpCost) {
      if (!repeat) notify("มานาไม่พอ");
      return;
    }
    if (supports.includes(def.key)) {
      const friend = (def.key === "shield" || def.key === "blessing") && recipient.value
        ? state.players.get(recipient.value) : undefined;
      if (
        link.sendAttack({
          kind: "skill",
          requestId: s.newRequestId(),
          skillId: def.id,
          ...((def.key === "shield" || def.key === "blessing") && recipient.value
            ? { targetId: recipient.value }
            : {}),
          aimX: friend?.x ?? me.x,
          aimY: friend?.y ?? me.y,
        })
      ) {
        waiting = def.id;
        waitUntil = now + 1150;
      }
      return;
    }
    const list: (LightPoint & { id: string })[] = [];
    state.monsters.forEach((m, id) => {
      if (m.hp > 0 && Math.hypot(m.x - me.x, m.y - me.y) <= MAGE_RANGE) list.push({ id, x: m.x, y: m.y });
    });
    const view = s.cameras.main.worldView;
    const visible = list.filter(
      (t) =>
        t.x > view.left + 60 &&
        t.x < view.right - 60 &&
        t.y > view.top + Math.min(190, view.height * 0.3) &&
        t.y < view.bottom - 75,
    );
    const clear = (p: LightPoint) => s.shotClear(me, p);
    const focus =
      s.rangedLock ??
      s.clickAttack?.target ??
      (def.key === "verdict" || def.key === "sun"
        ? [...marks.keys()].find((id) => list.some((t) => t.id === id))
        : undefined);
    const target =
      (focus ? list.find((t) => t.id === focus && clear(t)) : undefined) ??
      clearTarget(me, visible, clear).target ??
      clearTarget(me, list, clear).target;
    if (!target) {
      if (!repeat) notify("ขยับเข้าใกล้มอนสเตอร์ในแนวยิง");
      return;
    }
    if (
      link.sendAttack({
        kind: "skill",
        requestId: s.newRequestId(),
        skillId: def.id,
        targetId: target.id,
        aimX: target.x,
        aimY: target.y,
      })
    ) {
      waiting = def.id;
      waitUntil = now + 1150;
    }
  }
  const code = (k: string) =>
    /^(Digit|Numpad)[1-6]$/.test(k)
      ? actions[Number(k.at(-1)) - 1]
      : /^Key[RTY]$/.test(k)
        ? actions[6 + "RTY".indexOf(k.at(-1)!)]
        : undefined;
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable=true]"))
      )
        return;
      if (career?.isOpen && (e.code === "Escape" || e.code === "KeyK")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) {
          if (e.code === "Escape") career.back();
          else career.close();
        }
        return;
      }
      if (e.code === "KeyK" || (board && e.code === "Escape")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) toggle();
        return;
      }
      if (board) {
        e.stopImmediatePropagation();
        return;
      }
      const def = code(e.code);
      if (!def) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) {
        held = def;
        nextTry = performance.now() + 220;
        cast(def);
      }
    },
    opts,
  );
  window.addEventListener(
    "keyup",
    (e) => {
      if (code(e.code) === held) held = undefined;
    },
    opts,
  );
  window.addEventListener(
    "blur",
    () => {
      held = undefined;
    },
    opts,
  );
  window.addEventListener("resize", fit, opts);
  window.addEventListener(
    "click",
    (e) => {
      if ((e.target as HTMLElement)?.closest?.('[data-menu="skills"]')) {
        e.stopImmediatePropagation();
        toggle();
      }
    },
    opts,
  );
  function setSlot(d: Spell, i: number) {
    const anchor = document.querySelector<HTMLElement>(
      '.ahud-hit[data-slot="slot"][data-key="' + (i >= 6 ? i - 2 : i + 1) + '"]',
    );
    if (!anchor) return;
    let b = anchor;
    if (i >= 6) {
      const extra = document.createElement("button");
      extra.type = "button";
      extra.className = "ahud-hit cleric-extra";
      extra.style.cssText = anchor.style.cssText;
      extra.style.top = parseFloat(anchor.style.top) - parseFloat(anchor.style.height) - 8 + "px";
      anchor.parentElement!.append(extra);
      b = extra;
    }
    b.classList.add("cleric-slot");
    b.setAttribute("aria-label", d.name);
    const face = document.createElement("span");
    face.className = "cleric-face";
    face.style.backgroundImage = "url(" + atlas + ")";
    const j = byId[d.key].index;
    face.style.backgroundPosition =
      ((j % 4) * 101 + 0.5) / 3.04 + "% " + (Math.floor(j / 4) * 101 + 0.5) / 3.04 + "%";
    const key = document.createElement("b"),
      clock = document.createElement("span");
    key.textContent = i >= 6 ? "RTY"[i - 6]! : String(i + 1);
    face.append(key, clock);
    b.append(face);

    slots.set(d, face);
    for (const type of [
      "pointerdown",
      "pointerup",
      "click",
      "pointerenter",
      "mouseenter",
      "focus",
      "contextmenu",
    ]) {
      b.addEventListener(
        type,
        (e) => {
          e.stopImmediatePropagation();

          if (type === "click") {
            e.preventDefault();
            cast(d);
          }
        },
        opts,
      );
    }
  }
  function draw() {
    const now = performance.now(),
      state = link.state;
    if (!state) return;
    if (full && now > refreshAt) {
      refreshAt = now + 400;
      const members = [new Option("ฮีล / โล่ · ตนเอง", "")];
      state.players.forEach((p, id) => {
        if (id !== link.sessionId && s.party?.isMember(p.id) && p.hp > 0) members.push(new Option(p.name, id));
      });
      const signature = members.map((m) => m.value).join(",");
      if (signature !== roster) {
        const before = recipient.value;
        recipient.replaceChildren(...members);
        if (members.some((m) => m.value === before)) recipient.value = before;
        recipient.hidden = members.length === 1;
        roster = signature;
      }
    }
    if (held && now >= nextTry) {
      cast(held, true);
      nextTry = now + 150;
    }
    actions.forEach((d, i) => {
      if (!slots.get(d)?.isConnected) setSlot(d, i);
      const face = slots.get(d);
      if (!face) return;
      const t = cd.get(d.id),
        left = t ? Math.max(0, t.until - now) : 0;
      const rank = ranks()[d.id] ?? 0;
      const bell = ranks()["cleric.bell"] ?? 0,
        haste = ranks()["cleric.haste"] ?? 0;
      const key = [rank, bell, haste, Math.ceil(left / 50)].join("-");
      if (face.dataset.tick === key) return;
      face.dataset.tick = key;
      face.style.filter = rank ? "" : "grayscale(1)";
      const cast = castMs(d.key, haste);
      face.parentElement!.title =
        d.name +
        " · Lv. " +
        rank +
        " · " +
        d.mpCost +
        " MP · " +
        (cast ? "ร่าย " + cast / 1000 + " วิ" : "ใช้ทันที") +
        " · คูลดาวน์ " +
        cooldownMs(d.key, bell) / 1000 +
        " วิ";
      face.style.setProperty("--cd", (left * 100) / (t?.total ?? 1) + "%");
      face.lastElementChild!.textContent = left ? (Math.ceil(left / 100) / 10).toFixed(1) : "";
    });

    if (overlay) {
      const game = s.game.canvas,
        ctx = overlay.getContext("2d")!;
      if (overlay.width !== game.width || overlay.height !== game.height) {
        overlay.width = game.width;
        overlay.height = game.height;
      }
      ctx.resetTransform();
      ctx.clearRect(0, 0, overlay.width, overlay.height);
      const camera = s.cameras.main,
        view = camera.worldView,
        z = camera.zoom;
      ctx.setTransform(z, 0, 0, z, camera.x - view.x * z, camera.y - view.y * z);
      paint(ctx, false, calm.matches);
      paint(ctx, true, calm.matches);
    }
  }
  s.events.on("postupdate", draw);
  return () => {
    s.events.off("postupdate", draw);
    abort.abort();
    off();
    removeFx?.();
    offAction();
    clearCues();
    close();
    s.events.off("cleric:paint", paint);
    overlay?.remove();
    recipient.remove();
    for (const f of slots.values()) {
      if (f.parentElement?.classList.contains("cleric-extra")) f.parentElement.remove();
      f.parentElement?.classList.remove("cleric-slot");
      f.remove();
    }
  };
}
