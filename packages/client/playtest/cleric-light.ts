import {clearGraves,graveContact} from "../src/art/world/cleric-ii/grave-hands.ts";
import {apostateArt,sinMark,harvestLock} from "../src/art/world/cleric-ii/apostate.ts";
import {apostateFull,apostateCell} from "@upclass/shared/data/cleric-ii.ts";
import {lantern} from "../src/art/world/cleric-art.ts";
import {dawnArt} from "../src/art/world/cleric-ii/dawn.ts";
import {dawnPanel,timers} from "./dawn-panel.ts";
import { dawnFull,dawnCell,dawnEnabled, WINGS } from "@upclass/shared/data/cleric-ii.ts";
import { wingFlight, wingHit, wingCast, fullFaith } from "../src/art/world/cleric-ii/solar-wings.ts";

import { type ActionEvent, type GrowthSnapshot } from "@upclass/shared";
import {
  SOLAR,
  SOLAR_PATH,
  VERDICT,
  LIGHT_EVENT,
  type LightFx,
  type LightPoint,
} from "@upclass/shared/data/cleric.ts";
import type { GameLink } from "../src/net/link.ts";
import { descending, arrow, stamp, flash, verdict } from "../src/art/world/cleric-solar.ts";
import { ensureStyle as frameStyle } from "../src/ui/skill-window.ts";
import { ensureStyle as d2Style } from "../src/ui/shop-d2.ts";
import { ClericCareer } from "../src/ui/cleric-career.ts";
import type { ArcherResetDeps } from "../src/ui/archer-skill-board.ts";
import { createClericBoard } from "./cleric-board.ts";
import { d2Fit } from "../src/art/ui/v86-art.ts";
import "./cleric-light.css";
import { planOfRanks, ranksOfPlan, spellId, type Plan } from "@upclass/shared/data/cleric-plan.ts";
import { UNIT } from "../src/art/world/units.ts";
import { sparWard, type SparWards } from "../src/logic/spar-ward.ts";
import { seal } from "../src/art/world/cleric-runes.ts";
import { cueSpell, clearCues } from "../src/art/world/cleric-art.ts";
import { clericArt, duration, slowBadge } from "../src/art/world/cleric-full.ts";

type Link = GameLink & { room?: { name: string; onMessage(type: string, fn: (e: LightFx) => void): () => void } };
type Scene = Phaser.Scene & {
  link: Link;
  world: { rangedCast?(e: ActionEvent, elapsed: number): void };
  serverNow: number;
  party?: { isMember(id: string): boolean };
  /** (G11.97) กำลังประลอง: รักษาและโล่ลงตัวเองเท่านั้น */
  social?: { duel?: unknown };
  sparWards?: SparWards;
  lastGrowth?: GrowthSnapshot;
  arrival?: unknown;
  rangedLock?: string;
  newRequestId(): string;
  hud: { notice(text: string, kind: "info" | "good"): void; windowOpen?(): boolean; beginSkillDrag?(id: string, e: PointerEvent): void };
  // (G5.128) การร่ายอยู่ที่ FieldScene.castCleric (แถบลัดและ AUTO) ไฟล์นี้บอกฉากว่าเลือกเพื่อนคนไหน มอนตัวไหนติดตรา และผังเปิดอยู่
  clericFriend?: string | undefined;
  clericMarks?: ReadonlyMap<string, number> | undefined;
  clericBoardOpen?: boolean;
  /** (G4.47) ทางรีเซ็ตแต้มเดียวกับทุกอาชีพ */
  skillReset: ArcherResetDeps;
  /** (G15.72) ส่งอัปสกิลทางเดียวกับทุกอาชีพ (growth-control.ts) · false = ไม่ได้ส่ง */
  sendSkills(ranks: Record<string, number>): boolean;
};
const full = true;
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
  const fx: { e: LightFx; at: number }[] = [];
  const sins=new Map<string,{stacks:number;end:number}>();
  const marks = new Map<string, number>();
  let board: HTMLElement | undefined;
  let updateDawn:ReturnType<typeof dawnPanel>|undefined;
  let wingButton: HTMLButtonElement | undefined;
  function refreshWing(g = s.lastGrowth) {
    if (!wingButton || !g) return;
    const rank = g.skillRanks[WINGS.id] ?? 0;
    const locked = (g.skillRanks[SOLAR.id] ?? 0) < 5;
    wingButton.disabled = locked || rank >= WINGS.max || !g.skillPoints;
    wingButton.textContent = WINGS.name + "  Lv." + rank +
      (locked ? " · ต้องมีศร Lv.5" : rank === WINGS.max ? " · เต็ม" : "  ＋ 1 แต้ม");
    wingButton.title = "Dawn Bishop · ต้องมีศรสุริยัน Lv.5 · ลากรูปลงช่องลัดได้\n" +
      "ปีกแสงทะลุ 7 เป้าหมาย ติดตรา 4 วินาที · " + WINGS.mp + " MP · คูลดาวน์พื้นฐาน 1.3 วิ\n" +
      (rank ? WINGS.damage(rank) + "% MATK" : "ยังไม่ได้เรียน") +
      (rank < WINGS.max ? " → " + WINGS.damage(rank+1) + "% MATK" : "");
  }
  let tree: ReturnType<typeof createClericBoard> | undefined;
  const ranks = () => s.lastGrowth?.skillRanks ?? {};
  const slowed = new Map<string, { ids: string[]; until: number }>();
  const recipient = document.createElement("select");
  recipient.className = "cleric-recipient";
  recipient.setAttribute("aria-label", "คนที่รับพรแห่งวารี");
  recipient.hidden = true;
  let roster = "",
    refreshAt = 0;
  if (owner) document.body.append(recipient);
  recipient.onchange = () => {
    s.clericFriend = recipient.value || undefined;
    recipient.blur();
  };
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
  let faith = 0;
  const badge = document.createElement("div");
  function showFaith(value: number) {
    faith = value;
    badge.textContent = value + "/" + WINGS.charge;
    badge.style.boxShadow = "inset 0 -15px 7px -3px rgba(15,20,25,.88)," + (value === WINGS.charge ? "0 0 14px 4px #ffde61" : "0 2px 4px #231711");
    badge.title = "ประกายศรัทธา " + badge.textContent + " · ครบ 5 แต้ม ปีกสุริยันครั้งถัดไปยิงซ้ำอีก 50%";
  }
  if (owner && dawnEnabled) {
    badge.style.cssText = "position:fixed;left:clamp(196px,24.5vw,340px);top:3vh;z-index:4;border:2px solid #ffd27c;border-radius:8px;background:#3b210b url(/dawn-skills.png) 0 33.333%/400% 400%;width:43px;height:43px;color:#fff6ca;text-shadow:0 1px 2px black,1px 1px 2px black,-1px -1px 2px black;text-align:center;font-weight:800;font-size:15px;line-height:68px";
    showFaith(0);
    document.body.append(badge);
  }
  const buffs=(apostateFull||dawnFull)&&owner?timers(badge):undefined;
  const removeFx = room.onMessage(LIGHT_EVENT, (got) => {
    const at = performance.now();
    if (got.kind==="strike" && got.id==="cleric.grave") graveContact(got.target);
    if (got.kind === "sin"){
      if(got.actor===link.sessionId){
        if(got.stacks)sins.set(got.target,{stacks:got.stacks,end:at+got.ms});
        else sins.delete(got.target);
      }
      return;
    }
    if (got.kind === "faith") {
      if (got.actor === link.sessionId) showFaith(got.value);
      return;
    }
    if (((dawnFull && dawnCell(got.id)>0)||(apostateFull && apostateCell(got.id)>=0)) && got.kind==="aid" && (got.seconds || got.bonus==="end")){
      if(got.target===link.sessionId)buffs?.put(got,at);
      for(let i=fx.length-1;i>=0;i--){
        const old=fx[i]!.e;
        if(old.kind==="aid" && old.id===got.id && old.target===got.target)fx.splice(i,1);
      }
      if(got.bonus==="end")return;
    }
    s.sparWards?.aid(got, at);
    // (G11.97) ในประลอง เลขโล่บนหัวเป็นเลือดประลอง ตรงกับแถบบนจอ
    const e: LightFx = s.social?.duel && got.kind === "aid" && got.id === "cleric.shield" ? { ...got, value: sparWard(got.value) } : got;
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
      }
      if (e.kind === "strike") {
        if (e.mark && (e.id === SOLAR.id || e.id === WINGS.id)) marks.set(e.target, at + SOLAR_PATH.markMs);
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
    // (G9.123) เพิ่งข้ามแมพ: ห้องใหม่มีสถานะแล้วแต่รายชื่อผู้เล่น/มอนยังมาไม่ถึง · วาดต่อ = พังทั้งหน้า ค้างที่ 15%
    if (!state?.players || !state.monsters || (!fx.length && !sins.size && !marks.size && !slowed.size && faith < WINGS.charge)) return;
    const who = (id: string) => {
      const p = players?.get(id);
      return p ? { x: p.wx, y: p.wy } : state.players.get(id);
    };
    // (G11.97) เป้าเป็นคู่ประลองได้: รหัสไม่ใช่มอน = ผู้เล่น
    const foe = (id: string) => {
      const m = state.monsters.get(id);
      if (m) return m;
      const p = state.players.get(id), at = who(id);
      return p && at ? { x: at.x, y: at.y, hp: p.hp } : undefined;
    };
    ctx.save();
    if (players) ctx.scale(1 / UNIT, 1 / UNIT);
    const view = s.cameras.main.worldView;
    let primary: {point:{x:number;y:number};age:number;ms:number}|undefined;
    const me = who(link.sessionId);
    if (me && faith === WINGS.charge) fullFaith(ctx,me,now,front,low);
    for (let i = fx.length - 1; i >= 0; i--) {
      const { e, at } = fx[i]!,
        age = now - at;
      if(e.kind==="pulse" && e.id==="cleric.bloodmoon" && e.index===0 && age<4650){
        // The first pulse owns the moon until the detonation finishes.
      }else if (age > (e.kind==="pulse" && e.id==="cleric.cathedral" && e.index===-1?6000:duration(e))) {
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
      if(apostateFull && apostateCell(e.id)>=0){
        const id=e.kind==="cast"?e.focus[0]:e.kind==="strike"?e.target:undefined;
        const body=id?monsters?.get(id):undefined;
        const lock=body?{x:body.wx,y:body.wy}:id?foe(id):undefined;
        if(front && lock && e.kind==="cast" && e.actor===link.sessionId && e.id==="cleric.harvest")
          primary={point:lock,age,ms:e.ms};
        apostateArt(ctx,e,age,front,low,actor,lantern(e.actor),e.kind==="aid"?who(e.target):lock);
        continue;
      }
      if (dawnFull && dawnCell(e.id)>0 && e.kind!=="drain"){
        dawnArt(ctx,e,age,front,low,actor,e.kind==="aid"?who(e.target):undefined);
        continue;
      }
      if (e.id === WINGS.id) {
        if (e.kind === "cast" && actor) wingCast(ctx,actor,age,e.ms,front,low);
        if (front && e.kind === "strike") wingHit(ctx,e.point,age,low);
        if (front && e.kind === "ray") wingFlight(ctx,e,age,low);
        continue;
      }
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
            const m = foe(id);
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
    if(front)for(const [id,a] of sins){
      const m=foe(id),body=monsters?.get(id);
      if(!m||m.hp<=0||now>=a.end){sins.delete(id);continue}
      sinMark(ctx,body?{x:body.wx,y:body.wy}:m,a.stacks,a.end-now,low);
    }
    if (front)
      for (const [id, until] of marks) {
        const m = foe(id);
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
          const m = foe(id);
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
    if(primary)harvestLock(ctx,primary.point,primary.age,primary.ms,low);
    ctx.restore();
  }
  if (passes) s.events.on("cleric:paint", paint);
  if (owner) s.clericMarks = marks;
  if (!owner) return () => { s.events.off("cleric:paint",paint); removeFx(); offAction(); clearCues(); };
  /** ส่งเฉพาะสกิลที่ระดับเปลี่ยน */
  const learn = (plan: Plan) =>
    s.sendSkills(Object.fromEntries(Object.entries(ranksOfPlan(plan)).filter(([id, rank]) => rank > (ranks()[id] ?? 0))));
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
    board = tree = undefined;
    wingButton = undefined;
    updateDawn=undefined;
    s.clericBoardOpen = false;
  }
  function fit() {
    if (!board) return;
    career?.layout();
    // (G5.128) ขนาดและตำแหน่งเดียวกับผังสกิลอาชีพอื่น: แถบลัดด้านล่างไม่ถูกบัง ลากสกิลลงช่องได้
    const { scale, x, y } = d2Fit(innerWidth, innerHeight);
    (board.firstElementChild as HTMLElement).style.transform = `translate(${x}px,${y}px) scale(${scale})`;
  }
  function toggle() {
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
    s.clericBoardOpen = true;
    fit();
    tree = createClericBoard(stage, close, {
      rank: ranks()[SOLAR.id] ?? 0,
      verdict: ranks()[VERDICT.id] ?? 0,
      job: s.lastGrowth!.jobLevel,
      left: s.lastGrowth!.skillPoints,
      ...(full ? { plan: planOfRanks(ranks()), career: openCareer } : {}),
      learn,
      drag: (key, e) => s.hud.beginSkillDrag?.(spellId(key), e),
      needsTicket: s.lastGrowth!.skillResetNeedsTicket === true,
      reset: {
        info: () => s.skillReset.info(),
        send: () => s.skillReset.send(),
        go: () => {
          close();
          s.skillReset.go();
        },
      },
    });
    if(dawnFull||apostateFull){
      updateDawn=dawnPanel(stage,r=>s.sendSkills(r),(id,e)=>s.hud.beginSkillDrag?.(id,e));
      updateDawn(ranks(),s.lastGrowth!.skillPoints);
    }else if (dawnEnabled) {
      const sub = stage.querySelector<HTMLElement>(".skw-sub")!;
      sub.style.display = "none";
      stage.querySelector<HTMLElement>(".cl-select")!.style.display = "none";
      const icon = document.createElement("div");
      icon.style.cssText = "position:absolute;left:278px;top:12px;width:40px;height:40px;background:url(/dawn-skills.png) 0 0/400% 400%;border-radius:8px;cursor:grab";
      icon.title = "ลากปีกสุริยันไปวางที่ช่องลัด";
      icon.onpointerdown = e => {
        if (ranks()[WINGS.id]) s.hud.beginSkillDrag?.(WINGS.id, e);
      };
      wingButton = document.createElement("button");
      wingButton.className = "skw-nav d2-abs";
      wingButton.style.cssText = "left:323px;top:12px;width:209px;height:40px";
      wingButton.onclick = () => {
        if (wingButton && s.sendSkills({[WINGS.id]: (ranks()[WINGS.id] ?? 0)+1})) wingButton.disabled = true;
      };
      sub.parentElement!.append(icon,wingButton);
      refreshWing();
    }
  }
  // (G5.128) ผังเปิดจากปุ่มอื่นของฉาก (มือถือ แต้มเหลือ) ทางเดียวกับปุ่ม K
  // (G4.47) reset = ปุ่มในหน้าคุยของครูนาเดีย: เปิดผัง (ที่เปิดอยู่แล้วไม่ปิด) แล้วถามรีเซ็ตเลย
  const show = (reset?: boolean) => {
    if (!reset || !board) toggle();
    if (reset) tree?.askReset();
  };
  s.events.on("cleric:skills", show);
  const sync = (g = s.lastGrowth) => {
    refreshWing(g);
    if(g)updateDawn?.(g.skillRanks,g.skillPoints);
    if (g?.jobId === "cleric")
      tree?.sync({ plan: planOfRanks(g.skillRanks), left: g.skillPoints, job: g.jobLevel, needsTicket: g.skillResetNeedsTicket === true });
  };
  const offGrowth = link.on("growth", sync);
  // ฉากบอกผลรีเซ็ตหลังใช้ค่าเติบโตใหม่แล้ว (สำเร็จ ไม่สำเร็จ หมดเวลา)
  const resetDone = (message: string) => {
    sync();
    tree?.resetOutcome(message);
  };
  s.events.on("cleric:reset", resetDone);
  // (G15.72 เจ้าของสั่ง 1 ม.ค. 2027) ยืนยันอัปสกิลแล้วผังเปิดค้าง: ระดับใหม่ก่อน แล้วบอกผลในหน้าเดิม
  const learned = (ok: boolean, message: string) => {
    sync();
    tree?.outcome(ok, message);
  };
  s.events.on("cleric:learned", learned);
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
        if (!e.repeat && !(e.code === "Escape" && tree?.dismiss())) toggle();
        return;
      }
      if (board) {
        e.stopImmediatePropagation();
        return;
      }
    },
    opts,
  );
  window.addEventListener("resize", fit, opts);
  // (G15.74) ปุ่มสกิลในเมนูไปทางเดียวกับทุกอาชีพ: HUD ปิดเมนูมือถือและหน้าต่างอื่นก่อน แล้วฉากส่ง "cleric:skills" มาที่ show
  function draw() {
    const now = performance.now(),
      state = link.state;
    // (G9.123) เพิ่งข้ามแมพ: รายชื่อผู้เล่นยังไม่มา · เดิมอ่านทุก 0.4 วินาที ตรงจังหวะนี้ = เกมหยุดที่ 15% (ราว 1 ใน 4 ของการข้ามแมพ)
    if (!state?.players) return;
    buffs?.tick(now);
    recipient.hidden = recipient.length < 2 || !!board || !!s.social?.duel || !!s.hud.windowOpen?.();
    if (full && now > refreshAt) {
      refreshAt = now + 400;
      // (G5.209) the shield reaches the whole party by itself, so this only picks who the blessing heals
      const members: HTMLOptionElement[] = [];
      state.players.forEach((p, id) => {
        if (id !== link.sessionId && s.party?.isMember(p.id) && p.hp > 0) members.push(new Option("ฮีล · " + p.name, id));
      });
      if (members.length) members.unshift(new Option("ฮีล · ตนเอง", link.sessionId));
      members.unshift(new Option("ฮีล · คนที่เจ็บที่สุด", ""));
      const signature = members.map((m) => m.value).join(",");
      if (signature !== roster) {
        const before = recipient.value;
        recipient.replaceChildren(...members);
        if (members.some((m) => m.value === before)) recipient.value = before;
        s.clericFriend = recipient.value || undefined;
        roster = signature;
      }
      // (G5.128) ติดกับแผงปาร์ตี้: ใต้แผง · ใต้แผงไม่พอ = เหนือแผง (แผงอยู่ล่างจอ) หรือข้างขวา · เดิมบังช่องเงินและปุ่มแชทมือถือ
      const panel = recipient.hidden ? undefined : document.querySelector(".pty-hud")?.getBoundingClientRect();
      if (panel?.width) {
        const h = recipient.offsetHeight, below = panel.bottom + 4 + h < innerHeight * 0.64, above = !below && panel.top > innerHeight / 2;
        recipient.style.left = `${Math.round(below || above ? panel.left : panel.right + 6)}px`;
        recipient.style.top = `${Math.round(below ? panel.bottom + 4 : above ? panel.top - 4 - h : panel.top)}px`;
      }
    }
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
    s.events.off("cleric:skills", show);
    s.events.off("cleric:reset", resetDone);
    s.events.off("cleric:learned", learned);
    offGrowth();
    s.clericFriend = s.clericMarks = undefined;
    abort.abort();
    removeFx?.();
    offAction();
    clearCues();
    close();
    if(apostateFull)clearGraves();
    s.events.off("cleric:paint", paint);
    overlay?.remove();
    buffs?.remove();
    badge.remove();
    recipient.remove();
  };
}
