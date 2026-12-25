// (G18.83 · แชมป์ ทีม H 25 ธ.ค. 2026) สรุปผลวัดเฟรมของ slow-laptop.mjs · ฟังก์ชันล้วน ไม่เปิดเบราว์เซอร์ (เทสต์: packages/client/test/slow-laptop-groups.test.ts)
// 1. frameStats: ระยะห่างระหว่างเฟรม (requestAnimationFrame) → มัธยฐาน p95 จำนวนเฟรมเกิน 33 และ 50 ms
// 2. groupProfile: ตัวอย่าง CPU ของ V8 (CDP Profiler.stop) → เวลาเธรดหลักของหน้าเกมต่อเฟรม แยกตามกลุ่มโค้ด
//    ตัวอย่างหนึ่งเป็นของ "เฟรมโค้ดเกมที่ลึกที่สุดที่เข้ากฎ" (ไล่จากปลายสแต็กขึ้นไป): ฟังก์ชันของเบราว์เซอร์ (drawImage fillText)
//    และไลบรารี (Phaser Colyseus) นับให้โค้ดเกมที่เรียกมัน · ไม่มีโค้ดเกมในสแต็กเลย = phaser / network / other
// 3. threadBusy: trace หมวด toplevel → เวลาที่แต่ละเธรดของ Chrome ไม่ว่าง ต่อเฟรม (โพรเซสการ์ดจอ คอมโพสิเตอร์ ฯลฯ)

/** ชื่อกลุ่มที่รายงาน (ภาษาไทยสำหรับตาราง) */
export const GROUP_NAMES = {
  labels: "ป้าย: ชื่อ แถบเลือดเหนือหัว เลขดาเมจ ป้ายประตู",
  monsters: "มอน: ตัวมอนและท่า",
  characters: "ตัวละคร: ผู้เล่น ชุด อาวุธ NPC",
  ground: "พื้น: ภาพแมพ ของประกอบ เอฟเฟกต์ประจำแมพ",
  effects: "เอฟเฟกต์: ท่า ประกาย การโดน วงเตือน",
  drops: "ของตก",
  hud: "HUD และหน้าต่าง (JS)",
  network: "เครือข่าย: ถอดข้อความ ตัวรับข้อความ",
  sound: "เสียง",
  logic: "ตรรกะเกม: ฉาก AUTO ทางเดิน ทำนายตำแหน่ง",
  warmup: "ตัวเตรียมใต้จอโหลด",
  world: "world.ts วาดเองในตัว (render)",
  otherGame: "โค้ดเกมอื่น",
  phaser: "Phaser (ไม่มีโค้ดเกมในสแต็ก)",
  gc: "เก็บขยะ (GC)",
  browser: "Chrome ที่ไม่ใช่ JS: style layout paint",
  other: "อื่น ๆ",
};

/** url ของสคริปต์ → เส้นทางสั้น: client/art/world/world.ts · shared/data/maps.ts · deps/phaser.js · "" = ฟังก์ชันของเบราว์เซอร์ */
export function codePath(url) {
  if (!url) return "";
  const u = String(url).replace(/[?#].*$/, "").replace(/\\/g, "/");
  let m = /\/packages\/(client|shared|server)\/src\/(.+)$/.exec(u);
  if (m) return `${m[1]}/${m[2]}`;
  m = /^[a-z]+:\/\/[^/]+\/src\/(.+)$/i.exec(u);
  if (m) return `client/${m[1]}`;
  m = /\/node_modules\/\.vite\/deps\/([^/]+)$/.exec(u);
  if (m) return `deps/${m[1]}`;
  m = /\/node_modules\/(.+)$/.exec(u);
  if (m) return `deps/${m[1]}`;
  return `other/${u.split("/").filter(Boolean).slice(-2).join("/")}`;
}

const WORLD = /^client\/art\/world\/world\.ts$/;
const PAINTERS = /^client\/art\/world\/codex\/painters\.js$/;

/**
 * กฎแยกกลุ่ม: เฟรมหนึ่งเข้ากฎแรกที่ตรง (ไฟล์ และชื่อฟังก์ชันถ้ามี)
 * world.ts และ painters.js ของ Codex รวมหลายเรื่องในไฟล์เดียว จึงแยกด้วยชื่อฟังก์ชัน
 * ตัวช่วยกลางของ painters.js (ellipse smooth inArc ...) ไม่มีกฎ = นับให้ผู้เรียก
 */
export const RULES = [
  { group: "network", file: /^client\/net\// },
  { group: "network", file: /^deps\/.*colyseus/i },
  { group: "labels", file: WORLD, fn: /Nameplate|MonsterLabel|monsterLabelSpec|labelWidth|TownTags|DropsLabels|ShieldNumbers|liveNumbers|numberHud|numberObstacles|npcPlateTop|NumberKeepOut|BannerBox|bannerBox|QuestMark|questMarkAt/ },
  { group: "labels", file: PAINTERS, fn: /^(paintNumbers|levelDisplay|warriorHpDisplay)$/ },
  { group: "labels", file: /^client\/(art\/world\/gate-sign|art\/town\/town-tags|logic\/(monster-labels|nameplates|number-lift|player-name|level-up-plate))\./ },
  { group: "sound", file: /^client\/(art\/world\/sfx-bank|ui\/ui-sounds)\./ },
  { group: "sound", file: WORLD, fn: /^(cue|playSound|playNovice|playBreath|playPickup|previewSound|strikeCue|sweepCue|novicePushCue|noviceHitSound|applyVolumes|unlockAudio|hears)$/ },
  { group: "sound", file: PAINTERS, fn: /^playWarriorSound$/ },
  { group: "drops", file: WORLD, fn: /Drop|ItemIcon|Pickup/ },
  { group: "drops", file: PAINTERS, fn: /^(makeLootPainters|drawItemIcon)$/ },
  { group: "drops", file: /^client\/art\/world\/drop-glow\./ },
  { group: "effects", file: /^client\/art\/world\/(novice-fx|warrior-strikes|warrior-bash|warrior-shield-orbit|forge-glow|archer-[a-z]+|mage-art|mage-battle-fx|hit-cast)\./ },
  { group: "effects", file: /^client\/art\/world\/codex\/(dash-v82|walk-marker-v96)\// },
  { group: "effects", file: WORLD, fn: /^(drawImpact|drawNoviceHits|drawDashes|drawLevelUp|playLevelUp|emitActionEffects|stepStrike|strikeHit|fireBurst|rangedBolt|rangedCast|rangedImpact|rangedSteps|cancelRanged|drawWarnings|hunterPulse|groundAction|showDamage|drawWalkMarkers|setWalkMarkers|createTelegraph|drawDodges|playSwing|dewRestore|burstSlime|setStrikePath|setSwingAngle|confirmMark|trackMark)$/ },
  { group: "effects", file: PAINTERS, fn: /^(paintSparks|paintBlade|paintBasicGlint|paintBladeEdge|paintBrokenMark|paintCharge|paintThrustReady|drawFxFrame|paintWarriorGround|paintWarriorHurt|paintAscension|sweepReach|thrustLane|thrustZonePath|zonePath)$/ },
  { group: "monsters", file: /^client\/art\/world\/(slime|youngleaf-view|forest-view|monster-mark|monster-break)\./ },
  { group: "monsters", file: /^client\/art\/world\/codex\/youngleaf\// },
  { group: "monsters", file: WORLD, fn: /^(createMonster|playMonsterMove|monsterNotice)$/ },
  { group: "monsters", file: PAINTERS, fn: /Slam|SlimePose/ },
  { group: "characters", file: /^client\/art\/world\/(warrior|warrior-rig|warrior-kit|character-look|outfit-layers|headwear|head-fit-799|hollowwood-fit|hollowwood-hands|youngleaf-look|npc-lite|outfit03|novice-outfit|novice-equipment-flags|novice-item-fit|novice-starter-hands|novice-underclothes|meadow-hands)\./ },
  { group: "characters", file: /^client\/art\/(town\/npc-view\.|world\/codex\/(warrior-v99g|archer|mage)\/)/ },
  { group: "characters", file: WORLD, fn: /^(drawWarrior|drawRigFront|drawRigGround|drawBladeFront|createPlayer|createNpc|selfLookItems|outfitPortrait|rangedPortrait|speakerArt|rigDebug)$/ },
  { group: "characters", file: PAINTERS, fn: /^(drawWeaponBlade|weaponTip)$/ },
  { group: "ground", file: /^client\/art\/world\/(map-art|paint-[a-z]+|pollen-paint|props|neighbour-preload|bitmap-decode|bitmap-worker|sheet-fetch|moon-water\.generated)\./ },
  { group: "ground", file: WORLD, fn: /^(buildGround|createGround|mapArtStats|mapChangeItems|mapPicturesFree|mapRestItems|mapViewLoading|painted|setMapLayout|neighbourBusy|neighbourGates|arrivalCoverage|artBytesAt|decodeScale|ensureArt|retryArt|setArrivalFocus|setArtLeaving|arrived)$/ },
  { group: "warmup", file: /^client\/(art\/(first-use-warm|class-warm|gpu-warmup|skill-warmup)|logic\/window-warm)\./ },
  { group: "hud", file: /^client\/(art\/hud\/|art\/ui\/|ui\/|art\/vital-meter\.|art\/brand)/ },
  { group: "hud", file: /^client\/scenes\/(hotbar|chat|equip|growth|party|potion|social|storage|tutorial|main-quest|name)-control\./ },
  { group: "hud", file: /^client\/logic\/hud-points\./ },
  { group: "world", file: WORLD },
  { group: "logic", file: /^(client\/(scenes|logic|view)\/|client\/(main|game-start)\.|shared\/)/ },
  { group: "otherGame", file: /^client\/(?!art\/world\/codex\/painters\.js$)/ },
];

/** กลุ่มของเฟรมหนึ่ง · undefined = ไม่เข้ากฎ (ไล่ขึ้นไปหาผู้เรียก) */
export function frameGroup(path, fn) {
  if (!path) return undefined;
  for (const r of RULES) if (r.file.test(path) && (!r.fn || r.fn.test(fn ?? ""))) return r.group;
  return undefined;
}

const SPECIAL = { "(garbage collector)": "gc", "(program)": "browser", "(idle)": "idle" };
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

/**
 * profile = ผลของ Profiler.stop ({ nodes, samples, timeDeltas, startTime, endTime })
 * frames = จำนวนเฟรมในช่วงเดียวกัน (หารเป็นต่อเฟรม)
 * คืน: เวลาแต่ละกลุ่ม (ms รวม ms/เฟรม % ของเวลาที่เธรดหลักไม่ว่าง) · ฟังก์ชันที่กินเวลามากสุด · ฟังก์ชันของเบราว์เซอร์ที่กินเวลาในแต่ละกลุ่ม
 *   บรรทัดของ world.ts render ที่กินเวลาเอง · network แบบรวม (ทุกอย่างที่วิ่งจากข้อความเซิร์ฟเวอร์)
 */
export function groupProfile(profile, { frames = 1, top = 15 } = {}) {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const pathOf = new Map();
  const at = (n) => {
    let p = pathOf.get(n.id);
    if (p === undefined) pathOf.set(n.id, (p = codePath(n.callFrame.url)));
    return p;
  };
  // ต่อโหนด: { group, owner (โหนดโค้ดเกมที่ได้เวลา), leafNative, viaNetwork } · จำไว้ (ต้นไม้เดียวกันใช้ซ้ำทุกตัวอย่าง)
  const memo = new Map();
  const classify = (id) => {
    const hit = memo.get(id);
    if (hit) return hit;
    const leaf = nodes.get(id);
    const special = SPECIAL[leaf.callFrame.functionName];
    let res;
    if (special) res = { group: special };
    else {
      let group, owner, phaser = false, net = false;
      for (let cur = id; cur !== undefined; cur = parent.get(cur)) {
        const n = nodes.get(cur);
        if (n.callFrame.functionName === "(root)") break;
        const p = at(n);
        if (/^deps\/.*phaser/i.test(p)) phaser = true;
        if (/^client\/net\//.test(p) || /^deps\/.*colyseus/i.test(p)) net = true;
        if (!group) {
          const g = frameGroup(p, n.callFrame.functionName);
          if (g) (group = g), (owner = n);
        }
      }
      res = { group: group ?? (net ? "network" : phaser ? "phaser" : "other"), owner, native: !at(leaf) ? leaf.callFrame.functionName || "(anonymous)" : undefined, net };
    }
    memo.set(id, res);
    return res;
  };
  const deltas = profile.timeDeltas ?? [];
  const sorted = [...deltas].filter((d) => d > 0).sort((a, b) => a - b);
  const typical = sorted[Math.floor(sorted.length / 2)] ?? 1000;
  const byGroup = new Map(), byOwner = new Map(), natives = new Map(), lines = new Map();
  let total = 0, idle = 0, netAll = 0;
  const add = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);
  for (let i = 0; i < profile.samples.length; i++) {
    // ตัวอย่าง i ครอบเวลาจากตัวมันถึงตัวถัดไป (µs)
    const us = deltas[i + 1] > 0 ? deltas[i + 1] : typical;
    const c = classify(profile.samples[i]);
    if (c.group === "idle") {
      idle += us;
      continue;
    }
    total += us;
    add(byGroup, c.group, us);
    if (c.net) netAll += us;
    if (c.owner) {
      const f = c.owner.callFrame;
      add(byOwner, `${c.group}\t${f.functionName || "(anonymous)"}\t${at(c.owner)}\t${f.lineNumber + 1}`, us);
      if (c.native) add(natives, `${c.group}\t${c.native}`, us);
    }
  }
  // บรรทัดใน world.ts render ที่กินเวลาเอง (positionTicks = จำนวนตัวอย่างต่อบรรทัดของฟังก์ชันนั้น)
  for (const n of profile.nodes) {
    if (!WORLD.test(at(n)) || frameGroup(at(n), n.callFrame.functionName) !== "world" || !n.positionTicks) continue;
    for (const t of n.positionTicks) add(lines, `${n.callFrame.functionName}\t${t.line}`, t.ticks * typical);
  }
  const perFrame = (us) => r2(us / 1000 / Math.max(1, frames));
  const groups = [...byGroup]
    .sort((a, b) => b[1] - a[1])
    .map(([group, us]) => ({ group, name: GROUP_NAMES[group] ?? group, ms: Math.round(us / 1000), msPerFrame: perFrame(us), pct: r1((us / Math.max(1, total)) * 100) }));
  const topFns = [...byOwner]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([k, us]) => {
      const [group, fn, path, line] = k.split("\t");
      return { group, fn, path, line: Number(line), ms: Math.round(us / 1000), msPerFrame: perFrame(us) };
    });
  const nativeTop = {};
  for (const [k, us] of [...natives].sort((a, b) => b[1] - a[1])) {
    const [group, name] = k.split("\t");
    const list = (nativeTop[group] ??= []);
    if (list.length < 4) list.push({ name, msPerFrame: perFrame(us) });
  }
  const worldLines = [...lines]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, us]) => {
      const [fn, line] = k.split("\t");
      return { fn, line: Number(line), msPerFrame: perFrame(us) };
    });
  return {
    spanMs: Math.round(((profile.endTime ?? 0) - (profile.startTime ?? 0)) / 1000),
    samples: profile.samples.length,
    intervalUs: Math.round(typical),
    frames,
    busyMsPerFrame: perFrame(total),
    idleMsPerFrame: perFrame(idle),
    networkAllMsPerFrame: perFrame(netAll),
    groups,
    topFns,
    nativeTop,
    worldLines,
  };
}

const pct = (sorted, q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] : 0);

/**
 * rows = [[เวลาเฟรม (ms ของหน้า), ห่างจากเฟรมก่อน, งาน JS ใน callback], ...] ในช่วงวัด · from = เวลาเริ่มช่วง
 * เกิน 33 = หลุดเกิน 2 รอบจอ 60 Hz (ต่ำกว่า 30 FPS ชั่วขณะ) · เกิน 50 = ค้างจนเห็น · coldMs แรก = ช่วงที่ภาพแบบใหม่ยังคอมไพล์ (โปรไฟล์ใหม่)
 */
export function frameStats(rows, { from = rows[0]?.[0] ?? 0, coldMs = 5000 } = {}) {
  const gaps = rows.map((r) => r[1]).sort((a, b) => a - b);
  const work = rows.map((r) => r[2]).sort((a, b) => a - b);
  const span = rows.reduce((s, r) => s + r[1], 0);
  const cold = rows.filter((r) => r[0] - from < coldMs).map((r) => r[1]);
  const warm = rows.filter((r) => r[0] - from >= coldMs).map((r) => r[1]);
  return {
    frames: rows.length,
    fps: r1((rows.length / Math.max(1, span)) * 1000),
    median: r1(pct(gaps, 0.5)),
    p95: r1(pct(gaps, 0.95)),
    max: r1(gaps.at(-1) ?? 0),
    over33: gaps.filter((g) => g > 33.4).length,
    over50: gaps.filter((g) => g > 50).length,
    // เวลาที่เสียไปจากเฟรมที่ช้ากว่า 16.7 ms รวมกัน
    lostMs: Math.round(gaps.reduce((s, g) => s + Math.max(0, g - 16.7), 0)),
    rafWork: { median: r1(pct(work, 0.5)), p95: r1(pct(work, 0.95)) },
    firstSeconds: { ms: coldMs, over50: cold.filter((g) => g > 50).length, worst: r1(Math.max(0, ...cold)) },
    after: { over33: warm.filter((g) => g > 33.4).length, over50: warm.filter((g) => g > 50).length },
  };
}

/**
 * events = trace (หมวด toplevel + blink.user_timing) · ช่วงจากเครื่องหมาย fromMark ถึง toMark (performance.mark ของหน้า)
 * คืนเวลาไม่ว่างของแต่ละเธรดต่อเฟรม: งานระดับบน (X) ที่ไม่ซ้อนกันในเธรดเดียวกัน · เธรดชื่อซ้ำในโพรเซสเดียว (ThreadPool) รวมกัน
 */
export function threadBusy(events, { fromMark, toMark, frames = 1, top = 8 }) {
  const mark = (name) => events.find((e) => e.name === name && e.cat?.includes("blink.user_timing"))?.ts;
  const from = mark(fromMark), to = mark(toMark);
  if (from === undefined || to === undefined) return { error: `ไม่พบเครื่องหมาย ${fromMark}/${toMark} ใน trace` };
  const threads = new Map(), procs = new Map();
  for (const e of events) {
    if (e.ph !== "M") continue;
    if (e.name === "thread_name") threads.set(`${e.pid}:${e.tid}`, e.args?.name ?? "?");
    if (e.name === "process_name") procs.set(e.pid, { Renderer: "page", "GPU Process": "gpu", Browser: "browser" }[e.args?.name] ?? e.args?.name ?? "?");
  }
  const per = new Map();
  for (const e of events) {
    if (e.ph !== "X" || !e.dur || !e.cat?.includes("toplevel")) continue;
    const a = Math.max(e.ts, from), b = Math.min(e.ts + e.dur, to);
    if (b <= a) continue;
    const k = `${e.pid}:${e.tid}`;
    (per.get(k) ?? per.set(k, []).get(k)).push([a, b]);
  }
  const byName = new Map();
  for (const [k, list] of per) {
    list.sort((p, q) => p[0] - q[0]);
    let end = -Infinity, sum = 0;
    for (const [a, b] of list) {
      if (a > end) (sum += b - a), (end = b);
      else if (b > end) (sum += b - end), (end = b);
    }
    const name = `${procs.get(Number(k.split(":")[0])) ?? "?"}/${threads.get(k) ?? k}`.replace(/\d+$/, "");
    byName.set(name, (byName.get(name) ?? 0) + sum);
  }
  const spanMs = (to - from) / 1000;
  return {
    spanMs: Math.round(spanMs),
    threads: [...byName]
      .filter(([name]) => !/GpuVSyncThread/.test(name))
      .sort((a, b) => b[1] - a[1])
      .slice(0, top)
      .map(([name, us]) => ({ name, msPerFrame: r2(us / 1000 / Math.max(1, frames)), busyPct: r1((us / 1000 / Math.max(1, spanMs)) * 100) })),
  };
}
