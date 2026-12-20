const fs = require("node:fs"),
  { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const dir = process.argv[2];
    fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: 1600, height: 1180 } });
    p.on("pageerror", (e) => console.log(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) console.log(r.status(), r.url());
    });
    await p.goto("http://127.0.0.1:5186/playtest/headwear/");
    await p.waitForSelector("canvas[data-ready]", { timeout: 8000 });
    const save = async (name) => {
      const r = await p.locator("canvas").evaluate((c) => c.toDataURL());
      fs.writeFileSync(dir + "/" + name + ".png", Buffer.from(r.split(",")[1], "base64"));
      return r;
    };
    await save("grid");
    const hat = (kind) => p.locator('[data-hat="' + kind + '"]').click();
    await hat("bare");
    const orig = await save("bare");
    for (const name of ["wizard", "steel", "hood"]) {
      await hat(name);
      const worn = await save(name);
      if (orig === worn) throw Error("unchanged");
      await p.click("#mirror");
      await save(name + "-left");
      await p.click("#mirror");
      await hat("bare");
      const off = await save("off");
      if (orig !== off) throw Error("restore " + name);
    }
    const out = dir + "/layers";
    fs.mkdirSync(out, { recursive: true });
    await p.exposeFunction("writePass", (name, png) => {
      if (!/^[a-zA-Z0-9-]+$/.test(name)) throw Error("Unexpected filename");
      fs.writeFileSync(out + "/" + name + ".png", Buffer.from(png.split(",")[1], "base64"));
    });
    const manifest = await p.evaluate(async () => {
      const { fitting, hats, surface } = await import("/playtest/headwear/layers.ts");
      const index = { width: 800, height: 640, neck: [400, 460], pixelsPerUnit: 2, looks: {} };
      const saved = new Set();
      for (const key of ["M08:9:0", "M01:3:0", "F05:3:0"]) {
        const style = key.slice(0, 3);
        const queue = [];
        const look = await fitting(key, (hat, layers) => {
          const passes = [];
          for (const { name, joint, pass } of layers) {
            const label =
              name === "lining" || name === "rim"
                ? hat + "-" + name
                : name === "face"
                  ? style + "-face"
                  : style + "-" + hat + "-" + name;
            if (!saved.has(label)) {
              queue.push(window.writePass(label, surface(pass).toDataURL()));
              saved.add(label);
            }
            passes.push({ file: label + ".png", joint });
          }
          (index.looks[key] ??= {})[hat] = passes;
        });
        for (const hat of ["bare", ...hats]) look(hat);
        await Promise.all(queue);
      }
      return index;
    });
    fs.writeFileSync(out + "/manifest.json", JSON.stringify(manifest, null, 2));
    console.log("Restored after 3 swaps. Exported " + fs.readdirSync(out).length + " layer files.");
  } finally {
    await b.close();
  }
})();
