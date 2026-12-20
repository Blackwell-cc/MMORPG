// Bake the equipment slots via the Canvas renderer. Only the resulting sprites
// ship to the client. Source portraits and mesh geometry are authoring inputs.
const { chromium } = require("playwright"),
  fs = require("node:fs");
const here = __dirname + "/";
const uri = (p) => "data:image/png;base64," + fs.readFileSync(here + p + ".png").toString("base64");
(async () => {
  const { meshes, temples, lining } = await import("./meshes.mjs");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage();
    const sprites = await p.evaluate(
      async ({ meshes, temples, lining, textures }) => {
        const source = {};
        for (const [key, url] of Object.entries(textures)) {
          const img = new Image();
          img.src = url;
          await img.decode();
          source[key] = img;
        }
        const out = {};
        const W = 464,
          H = 440,
          X = 282,
          Y = 316;
        function surface() {
          const el = document.createElement("canvas");
          el.width = W;
          el.height = H;
          return el.getContext("2d", { willReadFrequently: true });
        }
        function save(name, c) {
          out[name] = c.canvas.toDataURL().split(",")[1];
        }
        for (const s of ["F", "M"]) {
          const f = s === "F";
          const img = source.heads;
          if (img.width !== 1774 || img.height !== 887) throw Error("Check face atlas dimensions");
          const half = img.width / 2;

          const base = document.createElement("canvas");
          base.width = half;
          base.height = img.height;
          base.getContext("2d").drawImage(img, f ? 0 : -half, 0);
          out[s + "-face"] = base.toDataURL().split(",")[1];
        }
        for (const [id, [cx, cy, front, rear, braid]] of Object.entries(meshes)) {
          const img = source[id[0]];
          const draw = (mesh, under) => {
            const c = surface();
            c.save();
            c.translate(X - cx, Y - cy);
            const path = new Path2D(mesh + "Z");
            c.clip(path);
            c.drawImage(img, 0, 0);
            c.restore();
            // Reject triangles extending over unpainted paper at pointed tips.
            const buf = c.getImageData(0, 0, W, H),
              a = buf.data;
            // Trace only unpainted areas open to the outer edge. Never cut the glints.
            const work = [];
            // The card also shows through enclosed loops of loose hair.
            for (let j = 0; j < a.length; j += 4) {
              if (a[j + 3] && a[j] > 220 && a[j + 1] > 209 && a[j + 2] > 173 && a[j] - a[j + 1] < 31) {
                a[j + 3] = 0;
                work.push(j);
              }
            }
            function edge(j) {
              if (!a[j + 3]) return;
              const r = a[j],
                g = a[j + 1],
                b = a[j + 2];
              if ((g > 138 && r - g < 55) || (g > 125 && b > 120 && g - b < 24) || b > g + 6 || g > r) {
                a[j + 3] = 0;
                work.push(j);
              }
            }
            for (let j = 0; j < a.length; j += 4)
              if (a[j + 3] && (!a[j - 1] || !a[j + 7] || !a[j + 3 - W * 4] || !a[j + 3 + W * 4])) edge(j);
            while (work.length) {
              const j = work.pop();
              edge(j + 4);
              edge(j - 4);
              edge(j + W * 4);
              edge(j - W * 4);
            }
            // Discard detached flecks along the mesh. Never outline a joint if the
            // texture continues on the next piece beneath it.
            const seen = new Uint8Array(W * H);
            for (let j = 0; j < a.length; j += 4) {
              if (!a[j + 3] || seen[j / 4]) continue;
              const piece = [j];
              seen[j / 4] = 1;
              for (let n = 0; n < piece.length; n++) {
                const k = piece[n];
                for (const at of [k - 4, k + 4, k - W * 4, k + W * 4]) {
                  if (a[at + 3] && !seen[at / 4]) {
                    piece.push(at);
                    seen[at / 4] = 1;
                  }
                }
              }
              if (piece.length < 140) for (const at of piece) a[at + 3] = 0;
            }
            const raw = a.slice();
            const span = 2;
            for (let j = 0; j < raw.length; j += 4) {
              if (!raw[j + 3] || (under?.[j + 3] && j % (W * 4) < (X - 96) * 4)) continue;
              // Keep tapered wisps distinct from the skin on the printed sheet.
              const x = ((j / 4) % W) - X,
                y = Math.floor(j / 4 / W) - Y;
              if (
                x > -105 &&
                x < 89 &&
                y > -141 &&
                y < -33 &&
                raw[j] > 221 &&
                raw[j + 1] > 153 &&
                raw[j] - raw[j + 1] < 78 &&
                raw[j + 2] > 111
              ) {
                a[j] = 62;
                a[j + 1] = 29;
                a[j + 2] = 20;
              }
              for (let k = 1; k <= span; k++) {
                if (!raw[j + 3 - k * 4] || !raw[j + 3 + k * 4] || !raw[j + 3 - W * 4 * k] || !raw[j + 3 + W * 4 * k]) {
                  a[j] = 44;
                  a[j + 1] = 21;
                  a[j + 2] = 13;
                  break;
                }
              }
            }
            c.putImageData(buf, 0, 0);
            c.resetTransform();
            return c;
          };
          const back = draw(rear);
          const bp = back.getImageData(0, 0, W, H).data;
          const faceEdge = draw(front, bp);
          const bangs = surface();
          const [topDx, midDx, endDx] = temples[id];
          const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
          // Ease each right lock inwards near the temple. Keep its outside volume.
          function bind(input, output) {
            const src = input.getImageData(0, 0, W, H).data;
            const dest = output.createImageData(W, H),
              dst = dest.data;
            dst.set(src);
            for (let row = 0; row < H; row++) {
              const y = row - Y;
              const dx =
                y < -120
                  ? lerp(0, topDx, (y + 175) / 55)
                  : y < -76
                    ? lerp(topDx, midDx, (y + 120) / 44)
                    : lerp(midDx, endDx, (y + 76) / 34);
              if (!dx) continue;
              for (let x = 31; x < 157; x++) {
                const offset = dx * Math.min(1, (x - 30) / 32, (157 - x) / 63);
                const base = (row * W + X + x) * 4,
                  uv = base + 4 * Math.floor(offset),
                  frac = offset % 1;
                const a = src[uv + 3] * (1 - frac),
                  b = src[uv + 7] * frac;
                dst[base + 3] = a + b;
                for (let k = 0; k < 3; k++)
                  dst[base + k] = a + b ? (a * src[uv + k] + b * src[uv + 4 + k]) / (a + b) : 0;
              }
            }
            output.putImageData(dest, 0, 0);
          }
          bind(faceEdge, bangs);
          if (lining[id]) {
            const [l, r, h] = lining[id];
            back.save();
            back.translate(X, Y);
            back.globalCompositeOperation = "destination-over";
            const shadow = back.createLinearGradient(0, -125, 0, 10);
            shadow.addColorStop(0, "#35170f");
            shadow.addColorStop(1, "#78391e");
            back.fillStyle = shadow;
            back.lineWidth = 3;
            back.strokeStyle = "#291511";
            const cropped = ["M03", "M09"].includes(id);
            const ear = cropped
              ? "Q-91 -34 -120 -60 L-134 -69 L-130 -105 Z"
              : "Q-33 -38 -51 -17 Q" + (l - 10) + " -14 " + l + " -105 Z";
            const tip = { M01: 67, M02: 72, M03: 76, M05: 77, M07: 80, M09: 76 }[id] ?? r - 6;
            const inner = new Path2D(
              "M" +
                l +
                " -105 Q-60 -180 50 -168 Q" +
                (r + 24) +
                " -162 " +
                r +
                " -105 Q" +
                (r - 4) +
                " -80 " +
                tip +
                " " +
                h +
                " Q51 " +
                (h - 9) +
                " 0 -48 " +
                ear,
            );
            back.fill(inner);
            back.stroke(inner);
            back.restore();
          }
          const split = Y - 125;
          const top = surface();
          top.drawImage(bangs.canvas, 0, 0, W, split, 0, 0, W, split);
          bangs.clearRect(0, 0, W, split - 3);
          save(id + "-crown", top);
          save(id + "-front", bangs);
          save(id + "-back", back);
          if (braid) {
            const piece = surface();
            bind(draw(braid, bp), piece);
            save(id + "-side", piece);
          }
        }
        return out;
      },
      { meshes, temples, lining, textures: { F: uri("F"), M: uri("M"), heads: uri("heads") } },
    );
    for (const [name, bytes] of Object.entries(sprites))
      fs.writeFileSync(here + "parts/" + name + ".png", Buffer.from(bytes, "base64"));
    const paths = Object.keys(sprites);
    const imports = paths.map((key, i) => "import part" + i + ' from "./parts/' + key + '.png";');
    const entries = paths.map((key, i) => '  "' + key + '": part' + i + ",");
    fs.writeFileSync(
      here + "parts.ts",
      [
        "// Generated by pack.cjs. UV scale = 1. Chin (282,316).",
        ...imports,
        "export const parts: Record<string,string> = {",
        ...entries,
        "};",
        "",
      ].join("\n"),
    );
    console.log(paths.length, "equipment parts");
  } finally {
    await b.close();
  }
})();
