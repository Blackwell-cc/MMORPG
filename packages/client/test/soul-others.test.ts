// (G5.249 แชมป์ 2 ม.ค. 2027) หน้าจอของคนรอบข้างวาดทหารและท่าของ Soul Binder คนอื่น ด้วยโค้ดวาดจริงบนผืนผ้าใบจำลอง
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";
import { castableSkills } from "@upclass/shared/data/class-books.ts";

register("data:text/javascript," + encodeURIComponent([
  "const pic = /\\.(css|png|webp|jpe?g|svg)$/;",
  "export async function resolve(s, c, next) { const b = s.split('?')[0]; return pic.test(b) ? { shortCircuit: true, url: 'upclass-picture:' + b } : next(s, c); }",
  "export async function load(u, c, next) { if (u.startsWith('upclass-picture:')) return { shortCircuit: true, format: 'module', source: 'export default \"\"' }; const r = await next(u, c); return u.includes('/client/src/') && r.format === 'module' && r.source ? { ...r, source: 'import.meta.env ??= { BASE_URL: \"/\" };' + r.source } : r; }",
].join("\n")));
/* eslint-disable @typescript-eslint/no-explicit-any */
const g = globalThis as Record<string, any>;
let drawn = 0;
const canvas = (): any => new Proxy({ canvas: { width: 100, height: 100 } } as Record<string, any>, {
  get: (o, k: string) => k in o ? o[k] : (...a: any[]) => {
    for (const n of a) if (typeof n === "number") assert.ok(Number.isFinite(n), `${k}(${a})`);
    drawn++;
    return /Gradient|Pattern/.test(k) ? { addColorStop() {} } : k === "measureText" ? { width: 10 } : undefined;
  },
  set: (o, k: string, v) => { o[k] = v; return true; },
});
g.document = { querySelectorAll: () => [], createElement: () => ({ style: {}, getContext: canvas }) };
g.Image ??= class {};
g.Path2D ??= class {};

const player: any = await import("../src/art/soul/player.mjs" as string);
const T = 50_000;
const scene = (me = "me") => {
  const heard: Record<string, (d: any) => void> = {};
  player.connect({ sessionId: me, onMessage: (n: string, f: any) => { heard[n] = f; } });
  const caster: any = { soulBinder: true, x: 100, y: 100 }, players = new Map<string, any>([[me, { x: 50, y: 50, isSelf: true }], ["caster", caster]]);
  const mobs = new Map([["m1", { x: 140, y: 100 }]]);
  const draw = () => {
    const list: any[] = [], c = canvas();
    drawn = 0;
    player.ground(c, 1.6, false, mobs, undefined, players);
    player.actors(c, 1.6, list, false);
    for (const a of list) a.draw();
    player.foreground(c, 1.6, false, undefined, mobs, players);
    return { soldiers: list.length, drawn };
  };
  return { heard, caster, players, draw };
};
const unit = { id: 1, x: 200, y: 180, face: 1, born: T - 2000, until: T + 9000, walk: false, hp: 20, max: 40 };
const view = (more = {}) => ({ sid: "caster", t: T, events: [], units: [], marks: [], ward: null, edge: null, cycle: null, ...more });

test("another player's soldier, buffs and marks are drawn, and go away with the last note", () => {
  const s = scene();
  assert.deepEqual(s.draw(), { soldiers: 0, drawn: 0 });
  s.heard["soul:view"]!(view({ units: [unit], ward: { until: T + 5000 }, edge: { until: T + 5000 }, cycle: { until: T + 5000 }, marks: ["m1", "me"] }));
  const r = s.draw();
  assert.equal(r.soldiers, 1);
  assert.ok(r.drawn > 50, `${r.drawn} คำสั่งวาด`);
  s.heard["soul:view"]!({ sid: "caster", t: T + 100 });
  assert.deepEqual(s.draw(), { soldiers: 0, drawn: 0 });
});

test("every spell, as the real room sends it in a duel, draws on a bystander's screen and on the rival's", async () => {
  const { Bench, statsAt } = await import(new URL("../../server/test/social/duel-bench.ts", import.meta.url).href) as any;
  const ranks = Object.fromEntries([...SOUL_SKILLS.values()].map((k: any) => [k.id, k.maxRank]));
  for (const { id } of castableSkills("soul-binder")) {
    const b = new Bench("town", { job: "soul-binder", level: 40, ranks, stats: statsAt("soul-binder", 40) }, { job: "warrior", level: 40, ranks: {} }, () => 0.3, 100);
    b.clients.push({ sessionId: "a" }, { sessionId: "b" });
    b.begin();
    const room = b.room("a"), rt = room.runtimes.get("a");
    (await import(new URL("../../server/src/rooms/soul/index.mjs", import.meta.url).href) as any).order(rt).souls = 9;
    b.sent.length = 0;
    assert.equal(b.rejected(b.attack("a", { kind: "skill", skillId: id, targetId: "b" })), undefined, id);
    b.run(2500);
    const views = b.sent.filter((m: any) => m.type === "soul:view").map((m: any) => JSON.parse(JSON.stringify(m.msg)));
    assert.ok(views.some((v: any) => v.events?.length || v.units?.length || v.ward || v.edge), id + " ต้องมีภาพให้คนอื่น");
    for (const me of ["b", "c"]) {
      const s = scene(me);
      s.players.set("a", s.caster);
      let most = 0;
      for (const v of views) { s.heard["soul:view"]!(v); most = Math.max(most, s.draw().drawn); }
      assert.ok(most > 20, `${id} วาดแค่ ${most}`);
    }
  }
  const s = scene();
  s.heard["soul:view"]!(view({ events: [{ id: "ward", at: T - 400, rank: 5, face: 1, channel: 1200, links: [], phase: 0 }] }));
  assert.ok(s.draw().drawn > 50);
  assert.ok(s.caster.seeking, "ท่ายกตะเกียง");
  s.heard["soul:view"]!({ sid: "caster", t: T });
  s.draw();
  assert.equal(s.caster.seeking, undefined);
});

test("our own echo from the town's fight rooms and people who left the screen are skipped", () => {
  const s = scene();
  s.heard["soul:view"]!(view({ sid: "me", units: [unit] }));
  assert.equal(s.draw().soldiers, 0);
  s.heard["soul:view"]!(view({ sid: "gone", edge: { until: T + 999 } }));
  assert.equal(s.draw().drawn, 0);
});

test("our own speeds follow the buffs the room sent", () => {
  const s = scene();
  assert.deepEqual([player.attackRate(T), player.walkRate(T)], [1, 1]);
  s.heard["soul:state"]!({ ...view(), r: { vessel: 0 }, souls: 0, ready: {}, alerts: [], points: 0, mp: 1, edge: { at: T, until: T + 900, rank: 5 }, cycle: { at: T, until: T + 900, rank: 5 } });
  assert.deepEqual([player.attackRate(T), player.walkRate(T)], [1.16, 1.1]);
  assert.deepEqual([player.attackRate(T + 900), player.walkRate(T + 900)], [1, 1]);
});
