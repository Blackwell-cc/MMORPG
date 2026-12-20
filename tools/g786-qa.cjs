// G7.86 · Local only. See coord/g786-online.md for the fixture and Vite ports.
const { chromium } = require("playwright"),
  fs = require("node:fs");
const dir = process.argv[2];
if (!dir) throw Error("Supply a report directory outside the repository");
fs.mkdirSync(dir, { recursive: true });
async function start(b, job) {
  const p = await b.newPage({ viewport: { width: 1440, height: 840 } });
  await p.addInitScript((job) => {
    if (location.hostname === "127.0.0.1")
      localStorage.setItem(
        "upclass.playerKey" + (job === "warrior" ? "" : "." + job + ".main.default"),
        "fixture-g786-" + job,
      );
  }, job);
  await p.goto("http://127.0.0.1:5194/?port=2786&" + (job === "warrior" ? "play=warrior" : job + "=1"));
  await p.waitForFunction(() => window.__upclass?.view().players.some((a) => a.self && a.appearance), null, {
    timeout: 20000,
  });
  await p.waitForTimeout(750);
  return p;
}
async function equip(p, id) {
  await p.evaluate((id) => {
    const a = __upclass;
    if (!id) a.equip().requestUnequip("head");
    else a.equip().requestEquip(a.view().bag.find((r) => r.itemTypeId === id).stackId);
  }, id);
  await p.waitForFunction(
    (id) => (__upclass.equipped().find((e) => e.slot === "head")?.itemTypeId ?? null) === id,
    id,
    { timeout: 4000 },
  );
  await p.waitForTimeout(450);
}
async function portraits(browser) {
  const page = await start(browser, "warrior");
  await page.exposeFunction("saveSheet", (file, url) =>
    fs.writeFileSync(dir + "/" + file + ".png", Buffer.from(url.split(",")[1], "base64")),
  );
  console.log(
    await page.evaluate(async () => {
      const w = __upclassGame.scene.scenes.find((x) => x.world?.selfView).world;
      const actor = w.selfView(),
        orig = actor.look,
        saved = actor.rigBits;
      const { lookBits } = await import("/src/logic/warrior-look.ts"),
        { CharacterLook } = await import("/src/art/world/character-look.ts"),
        { outfitReady, outfitLayers } = await import("/src/art/world/outfit-layers.ts");
      const ids = [
        "hat.training-cap",
        "fs-slate-helm",
        "wt-crest",
        "hat.leather-cap",
        "hw-moss-crown",
        "fs-maple-band",
        "fs-sun-band",
        "wt-diadem",
        "cc-crest",
        "cc-diadem", "wb-crest", "wb-diadem",
      ];
      const flags = ids.map((head) => lookBits({ head }));
      if (new Set([0, ...flags]).size !== ids.length + 1) throw Error("flags " + flags);
      const looks = Array.from({ length: 18 }, (_, i) => {
        const look = new CharacterLook();
        look.set(
          (i < 9 ? "M" : "F") + "0" + (1 + (i % 9)) + ":" + [3, 9, 2, 1, 6, 8, 5, 7, 0][i % 9] + ":" + (i % 5),
        );
        return look;
      });
      function table(rows, cols, width, height, labels) {
        const el = document.createElement("canvas");
        el.width = width * cols + 94;
        el.height = height * rows + 54;
        const ctx = el.getContext("2d");
        ctx.fillStyle = "#103e36";
        ctx.fillRect(0, 0, el.width, el.height);
        ctx.fillStyle = "#ffedc4";
        ctx.font = "bold " + (width < 170 ? 15 : 19) + "px sans-serif";
        ctx.textAlign = "center";
        labels.forEach((s, i) => ctx.fillText(s, i === 0 ? 47 : 94 + (i - 0.5) * width, 34));
        return {
          put(r, col, src, text) {
            const x = 94 + col * width,
              y = 54 + r * height;
            if (!col) {
              ctx.fillStyle = "#ffedc4";
              text
                .split(" ")
                .forEach((part, line, a) =>
                  ctx.fillText(part, 47, y + height / 2 + 6 + (line - (a.length - 1) * 0.5) * 26),
                );
            }
            ctx.fillStyle = r % 2 ? "#f3e4c8" : "#fff4df";
            ctx.fillRect(x, y, width - 1, height - 1);
            ctx.drawImage(src, 20, 0, 350, 295, x, y, width - 1, height - 1);
          },
          save(name) {
            return window.saveSheet(name, el.toDataURL());
          },
        };
      }
      const wait = async (fn) => {
        for (let i = 0; i < 140; ++i) {
          if (fn()) return;
          await new Promise((r) => setTimeout(r, 100));
        }
        throw Error("load timeout " + fn);
      };
      w.mage.set("fit", true);
      w.archer.set("fit", true);
      await wait(
        () => flags.map((x) => outfitReady(x)).every(Boolean) && looks.every((l) => l.head) && w.mage.art,
      );
      await wait(() => {
        const a = flags.map((x) => {
          actor.setGear(x);
          return w.outfitPortrait()?.key.endsWith("true");
        });
        actor.setGear(saved);
        return a.every(Boolean);
      });
      // G7.90: guard the actual rendered silhouette against a return to the
      // 420px inventory proportions. Measure in the common neck coordinates.
      const crest = outfitLayers(w.ensureArt(), flags[ids.indexOf("wt-crest")]).head;
      const sample = document.createElement("canvas");
      sample.width = sample.height = 400;
      const ctx = sample.getContext("2d");
      ctx.translate(200, 260);
      crest(ctx);
      const rgba = ctx.getImageData(0, 0, 400, 400).data;
      let left=200, right=-200, bottom=-260, plumeMin=200, plumeMax=-200;
      for (let p=0; p<400*400; ++p) {
        if (rgba[p*4+3]<128) continue;
        const x=p%400-200, y=Math.floor(p/400)-260;
        left=Math.min(left,x);
        right=Math.max(right,x);
        bottom=Math.max(bottom,y);
        if(y < -170){ plumeMin=Math.min(plumeMin,x); plumeMax=Math.max(plumeMax,x); }
      }
      const width=right-left+1, plume=plumeMax-plumeMin+1;
      if(width<180 || width>205 || plume<110 || plume>145 || bottom < -10 || bottom>10)
        throw Error("Crimson helm no longer fits: " + JSON.stringify({width,plume,bottom}));
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 550));
      const labels = ["ทรงผม", "ก่อนสวม", "หมวกผ้าฝึกหัด", "เกล็ดศิลา", "ปีกธงชาด", "หลังถอด"];
      const sum = table(3, 5, 280, 236, ["G7.86", ...labels.slice(1)]),
        all = table(6, ids.length+1, 142, 120, ["G7.86", "Base", ...ids.map((x) => x.replace(/.*[.]/, ""))]);
      let n = 0;
      const jobs = ["Warrior", "Mage", "Archer"];
      for (const [j, job] of jobs.entries()) {
        const shells = []; const faults = new Set();
        const t = table(18, 5, 210, 177, [job, ...labels.slice(1)]);
        const extra = table(18, ids.length-3, 167, 141, [job, ...ids.slice(3)]);
        const draw = (bits) => {
          actor.setGear(bits);
          const out = w.outfitPortrait();
          if (!out?.key.includes(actor.look.head.key)) throw Error(out?.key + " " + actor.look.head.key);
          if (!out) throw Error("missing " + job);
          return out.canvas;
        };
        const bytes = (c) => new Uint32Array(c.getContext("2d").getImageData(0, 0, 388, 524).data.buffer);
        for (const [i, l] of looks.entries()) {
          const name = l.head.key.slice(0, 3);
          const put = (col, src) => {
            t.put(i, col, src, name);
            if (i === [0, 7, 13][j]) sum.put(j, col, src, job + " " + name);
          };
          try {
            w.mage.set(actor.id, j === 1);
            w.archer.set(actor.id, j === 2);
            actor.look = l;
            const bare = draw(0),
              base = bytes(bare);
            put(0, bare);
            const r = [0, 7, 13, 17, 1, 11].indexOf(i);
            if (j === 0 && r >= 0) all.put(r, 0, bare, name);
            for (const [k, bits] of flags.entries()) {
              const on = draw(bits),
                changed = bytes(on);
              if (!base.some((v, i) => v !== changed[i])) throw Error("unchanged " + job + name + ids[k]);
              if (k < 3) {
                // The solid top of a closed helmet and the surrounding sky must be invariant across hair changes.
                const roof = changed.subarray(0, 388 * [78, 122, 123][k]);
                if (i === 0) shells[k] = roof;
                else
                  roof.forEach((v, z) => {
                    const ref = shells[k][z];
                    if (v === ref) return;
                    // The cloth and winged crest PNGs have slightly translucent interior texels.
                    // Above the hair opening (including the silhouette) require exact RGBA.
                    const tolerance = z < 388 * [76, 122, 102][k] ? 0 : 5;
                    for (const shift of [0, 8, 16, 24]) {
                      if (Math.abs(((v >>> shift) & 255) - ((ref >>> shift) & 255)) > tolerance)
                        faults.add(job + name + ids[k] + " y=" + Math.floor(z/388));
                    }
                  });
                put(k + 1, on);
              } else extra.put(i, k - 3, on, name);
              if (!j && r >= 0) all.put(r, k + 1, on, name);
              const after = draw(0),
                cmp = bytes(after);
              if (actor.look.head !== l.head) throw Error("restore " + job + name + ids[k]);
              // Pixels near the boots can vary during rasterization. Compare the entire head and shoulders.
              for (let z = 0; z < 388 * 365; z++)
                if (base[z] !== cmp[z]) throw Error("restore " + job + name + ids[k] + " at " + z + " " + base[z] + " " + cmp[z]);
              if (k === 2) put(4, after);
              ++n;
            }
          } finally {
            actor.look = orig;
            actor.setGear(saved);
            w.mage.set(actor.id, false);
            w.archer.set(actor.id, false);
          }
        }
        await t.save(job);
        await extra.save(job + "-open");
        if(faults.size)throw Error([...faults].slice(0,15).join(", "));
      }
      await sum.save("compare");
      await all.save("catalog");
      const img = w.ensureArt(),
        rig = actor.rig.constructor;
      const cv = document.createElement("canvas");
      cv.width = cv.height = 256;
      const g = cv.getContext("2d");
      let count = 0;
      const modes = ["idle", "walk", "basic", "skill"];
      for (const j of [0, 1, 2]) {
        const art = [null, w.mage, w.archer][j];
        for (const l of looks)
          for (const f of flags.slice(0, 3))
            for (const face of [1, -1])
              for (const mode of modes) {
                const moving = mode === "walk",
                  attack = mode === "basic" || mode === "skill";
                const p = {
                  id: "fit",
                  life: { kind: "alive" },
                  x: 125,
                  y: 168,
                  wx: 100,
                  wy: 120,
                  facing: face,
                  walkIntent: moving,
                  moving,
                  isSelf: true,
                  rigBits: f,
                };
                const passes = [];
                const trace = (head, k) => (c) => {
                  passes.push([k, c.getTransform().toString()]);
                  head[k](c);
                };
                const wrap = (h) => ({ key:h.key, front:trace(h,"front"), back:trace(h,"back"), fit: (id) => wrap(h.fit(id)) });
                p.look = { head: wrap(l.head) };
                g.clearRect(0, 0, 256, 256);
                if (!j) {
                  const r = new rig();
                  if (attack)
                    p.action = {
                      kind: mode,
                      startAt: 0,
                      holdUntil: 0,
                      hitStopped: false,
                      facing: face,
                      combo: 0,
                      move: { durationMs: 680, beats: [{ swingAtMs: 170, atMs: 310 }] },
                    };
                  r.draw(p, g, img, 0.21, p.x, p.y, null, false);
                } else {
                  const body = art.bodies.get("fit");
                  body.cast = attack
                    ? {
                        start: 0,
                        target: "dummy",
                        pierce: j === 2 && mode === "skill",
                        volley: false,
                        skill: mode === "skill",
                      }
                    : undefined;
                  art.draw(g, img, p, 0.21, false, new Map());
                }
                if (
                  passes.length !== 2 ||
                  passes[0][0] !== "back" || passes[1][0] !== "front" || passes[0][1] !== passes[1][1]
                )
                  throw Error("motion " + j + l.head.key + mode + JSON.stringify(passes));
                count++;
              }
      }
      return { restored: n, anchored: count, crimson: { width, plume, bottom } };
    }),
  );

  await page.close();
}
async function party(browser) {
  const jobs = ["warrior", "mage", "archer"],
    pp = [];
  for (const j of jobs) pp.push(await start(browser, j));
  const run = (f) => Promise.all(pp.map(f)),
    all = async () =>
      pp[0].evaluate(() => __upclass.view().players.map((x) => [x.key, x.name, x.appearance, x.x, x.y]));
  const capture = async (label) => {
    await pp[0].waitForTimeout(600);
    console.log(label, await all());
    await run((p, i) => p.screenshot({ path: dir + "/" + label + "-" + jobs[i] + ".png" }));
    const looks = await run((p) =>
      p.evaluate(() => {
        const s = __upclassGame.scene.scenes.find((x) => x.world?.selfView);
        return Array.from(s.world.players.values(), (a) => [
          a.id.slice(0, 6),
          a.look?.head?.key,
          a.rigBits,
          s.world.archer.has(a.id),
          s.world.mage.has(a.id),
        ]).sort();
      }),
    );

    if (looks[0].length !== 3 || !looks.every((l) => JSON.stringify(l) === JSON.stringify(looks[0])))
      throw Error("client mismatch");
    return looks[0];
  };
  await pp[2].waitForTimeout(2600);
  for (const [i,p] of pp.entries()) {
    await p.bringToFront();
    if (i === 2) break;
    const key = ["d","a"][i];
    await p.keyboard.down(key);
    await p.waitForTimeout(1160);
    await p.keyboard.up(key);
  }
  await run(async (p) => {
    if (await p.evaluate(() => __upclass.equipped().some((x) => x.slot === "head"))) await equip(p, null);
  });
  const base = await capture("before");
  await run((p) => equip(p, "hat.training-cap"));
  const worn = await capture("equipped");
  if (worn.some((x) => !x[2])) throw Error("equipped gear missing");
  await run(async (p) => {
    await p.reload();
    await p.waitForFunction(
      () =>
        window.__upclass?.view().players.length === 3 &&
        window.__upclass?.equipped().some((x) => x.slot === "head"),
      null,
      { timeout: 20000 },
    );
  });
  await pp[0].waitForTimeout(2300);
  const afterReload = await capture("reload");
  const withoutSession = (arr) => arr.map((a) => a.slice(1)).sort();
  if (JSON.stringify(withoutSession(worn)) !== JSON.stringify(withoutSession(afterReload)))
    throw Error("reload mismatch");
  await run((p, i) => equip(p, ["fs-slate-helm", "wt-crest", "wb-crest" ][i]));
  await capture("swap");
  await run((p, i) => equip(p, ["wt-crest", "fs-slate-helm", "hat.training-cap"][i]));
  await capture("switch");
  await run((p) => equip(p, null));
  const bare = await capture("after");
  if (JSON.stringify(withoutSession(base)) !== JSON.stringify(withoutSession(bare)) || base.some((a) => !a[1]))
    throw Error("missing appearance");
  console.log("3 clients OK");
}
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--enable-unsafe-swiftshader", "--disable-accelerated-2d-canvas",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
    ],
  });
  try {
    if(!process.env.PARTY_ONLY) await portraits(browser);
    if(!process.env.PORTRAIT_ONLY) await party(browser);
  } finally {
    await browser.close();
  }
})();
