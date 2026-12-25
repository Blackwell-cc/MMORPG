// (G5.87 แชมป์ ทีม H 25 ธ.ค.) เครื่องตัดต่อเสียงจากไฟล์อัดจริง: ซ้อนชั้น ตัด ปรับสูงต่ำ กรอง ปรับดัง แล้ววัดเป็นตัวเลข
// ไม่เล่นเสียงออกลำโพง ไม่โหลดอะไรจากเน็ต ไม่สร้างเสียงสังเคราะห์ (ทุกชั้นมาจากไฟล์อัด)
// ต่อยอดจากตัวผสมรอบ 4–9 (build-game.mjs): ระดับดังวัดจากช่วง 50 ms ที่ดังสุด แล้วตัดยอดนุ่ม ๆ ไม่ให้เกิน −1 dBFS
//
//   node tools/audio/sfx-lab.mjs scan <base> <glob-ish prefix...>      ตัวเลขของไฟล์ต้นทาง (หาไฟล์ที่ "เป็นเหล็ก" "เป็นไม้")
//   node tools/audio/sfx-lab.mjs build <recipes.json> <base> <outDir>  ผสมตัวอย่าง + คลิปจังหวะในเกม + ตารางวัด
//   node tools/audio/sfx-lab.mjs measure <file...>                    วัดไฟล์ที่มีอยู่ (เช่น เสียง Warrior ในเกม)
//
// สูตร (recipes.json): { parts: [{ id, th, plays, len, loud, inGameGain?, fadeOut?, sat?, layers: [{ src, from?, skip?, len?, at?, level?, gain?, pitch?, hp?, lp?, fade? }] }],
//   samples / clips: [{ id, th, len, parts: [[partId, atMs, gainDb?]] }], refs: [{ id, file, inGameGain, note }] }
//   level = ตั้งชั้นนั้นให้ช่วง 50 ms ที่ดังสุดเท่านี้ dB ก่อนผสม · loud = ทั้งไฟล์ · in-game = loud50 + 20·log10(0.35 × inGameGain) (SFX_TRIM ของเกม)
//   src = ทางไฟล์ใต้ <base> · from = เริ่มที่ ms (ไม่ใส่ = จุดเริ่มเสียงจริง − 4 ms) · len = ใช้ยาวเท่านี้ ms แล้วเฟดออก 25 ms
//   pitch < 1 = ต่ำและช้าลง (เปลี่ยนความเร็วเล่น) · hp/lp = ตัดความถี่ต่ำ/สูง (Hz) · at = วางที่ ms · gain = dB
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";

export const SR = 44100;

export function decode(file, af = "") {
  const r = spawnSync("ffmpeg", ["-v", "error", "-i", file, ...(af ? ["-af", af] : []), "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 29 });
  if (!r.stdout || !r.stdout.length) throw new Error(`decode failed ${file}: ${r.stderr}`);
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
}

const db = (x) => 20 * Math.log10(x + 1e-12);
export const peakDb = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return db(p); };
/** ช่วง ms ที่ดังสุด (RMS) เป็น dBFS: ตัววัดเดียวกับรอบ 4–9 */
export function loudDb(x, ms = 50) {
  const w = Math.round((SR * ms) / 1000);
  let best = 0, s = 0;
  for (let i = 0; i < x.length; i++) {
    s += x[i] * x[i];
    if (i >= w) s -= x[i - w] * x[i - w];
    if (i >= w - 1) best = Math.max(best, s / w);
  }
  if (x.length < w) best = s / Math.max(1, x.length);
  return 10 * Math.log10(best + 1e-24);
}
export function onsetOf(x, share = 0.05) {
  let pk = 0;
  for (const v of x) pk = Math.max(pk, Math.abs(v));
  let i = 0;
  while (i < x.length && Math.abs(x[i]) < pk * share) i++;
  return Math.max(0, i - Math.round(SR * 0.004));
}
/** ความยาวจากจุดเริ่มจนเสียงเบากว่ายอด 40 dB ครั้งสุดท้าย (ms) */
export function activeMs(x) {
  let pk = 0;
  for (const v of x) pk = Math.max(pk, Math.abs(v));
  const floor = pk * 0.01;
  let end = x.length - 1;
  while (end > 0 && Math.abs(x[end]) < floor) end--;
  return Math.round(((end - onsetOf(x)) / SR) * 1000);
}

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k), wi = Math.sin(ang * k);
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * wr - im[i + k + len / 2] * wi, vi = re[i + k + len / 2] * wi + im[i + k + len / 2] * wr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
      }
  }
}
/** ความถี่กลาง และสัดส่วนพลังงาน ต่ำ (<250 Hz) กลาง สูง (>3 kHz) ในช่วง ms แรกหลังจุดเริ่ม */
export function tone(x, fromMs = 0, ms = 150) {
  const n = 2048, start = onsetOf(x) + Math.round((SR * fromMs) / 1000), stop = Math.min(x.length, start + Math.round((SR * ms) / 1000));
  const bins = new Float64Array(n / 2);
  for (let s = start; s + n <= Math.max(stop, start + n) && s < x.length; s += n / 2) {
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = (x[s + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
    fft(re, im);
    for (let k = 0; k < n / 2; k++) bins[k] += re[k] * re[k] + im[k] * im[k];
  }
  let tot = 0, cen = 0, lo = 0, hi = 0;
  for (let k = 1; k < n / 2; k++) {
    const f = (k * SR) / n, e = bins[k];
    tot += e; cen += f * e;
    if (f < 250) lo += e;
    if (f > 3000) hi += e;
  }
  return { centroid: Math.round(cen / (tot || 1)), lo: +(lo / (tot || 1)).toFixed(2), hi: +(hi / (tot || 1)).toFixed(2) };
}
/** จากยอดถึงเบาลง 30 dB (RMS 20 ms) = เสียงก้องนานแค่ไหน (เหล็กก้องนาน ไม้สั้น) */
export function ringMs(x) {
  const w = Math.round(SR * 0.02);
  const env = [];
  for (let i = 0; i + w <= x.length; i += w) { let s = 0; for (let j = 0; j < w; j++) s += x[i + j] * x[i + j]; env.push(10 * Math.log10(s / w + 1e-24)); }
  let top = 0;
  for (let i = 1; i < env.length; i++) if (env[i] > env[top]) top = i;
  let i = top;
  while (i < env.length && env[i] > env[top] - 30) i++;
  return (i - top) * 20;
}
/** ความดังรวมแบบ EBU R128 (LUFS) จาก ffmpeg · ไฟล์สั้นต่อเงียบท้ายให้ครบช่วงวัด 400 ms */
export function lufs(file) {
  const r = spawnSync("ffmpeg", ["-v", "info", "-nostats", "-i", file, "-af", "apad=pad_dur=0.5,ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
  const t = r.stderr ?? "";
  const i = t.lastIndexOf("Summary:");
  const m = t.slice(i).match(/I:\s+(-?[\d.]+|-inf) LUFS[\s\S]*?Peak:\s+(-?[\d.]+|-inf) dBFS/);
  return m ? { lufs: m[1] === "-inf" ? null : +m[1], truePeak: m[2] === "-inf" ? null : +m[2] } : { lufs: null, truePeak: null };
}
export function features(file) {
  const x = decode(file);
  const t = tone(x);
  return { lenMs: Math.round((x.length / SR) * 1000), activeMs: activeMs(x), peak: +peakDb(x).toFixed(1), loud50: +loudDb(x).toFixed(1), ringMs: ringMs(x), ...t };
}

const filt = (L) => [L.hp ? `highpass=f=${L.hp},highpass=f=${L.hp}` : "", L.lp ? `lowpass=f=${L.lp},lowpass=f=${L.lp}` : ""].filter(Boolean).join(",");
export function render(r, base, cache = new Map()) {
  const n = Math.round(SR * r.len);
  const mix = new Float32Array(n);
  for (const L of r.layers) {
    const key = `${L.src}|${filt(L)}`;
    if (!cache.has(key)) cache.set(key, decode(join(base, L.src), filt(L)));
    const a = cache.get(key);
    const g = Math.pow(10, (L.gain ?? 0) / 20), off = Math.round((SR * (L.at ?? 0)) / 1000);
    const start = L.from !== undefined ? Math.round((SR * L.from) / 1000) : onsetOf(a) + Math.round((SR * (L.skip ?? 0)) / 1000);
    const p = L.pitch ?? 1;
    const stopAt = L.len !== undefined ? Math.round((SR * L.len) / 1000) : Infinity, fade = Math.round(SR * ((L.fade ?? 25) / 1000));
    const one = new Float32Array(Math.max(0, n - off));
    for (let i = 0; i < one.length && i < stopAt; i++) {
      const pos = start + i * p, k = Math.floor(pos), f = pos - k;
      if (k + 1 >= a.length) break;
      let w = 1;
      if (stopAt !== Infinity && i > stopAt - fade) w = (stopAt - i) / fade;
      if (i < 44) w *= i / 44; // 1 ms กันเสียงคลิกตอนตัดกลางคลื่น
      one[i] = w * (a[k] * (1 - f) + a[k + 1] * f);
    }
    // level = ตั้งชั้นนี้ให้ช่วง 50 ms ที่ดังสุดเท่านี้ dB ก่อนผสม (ไฟล์ต้นทางดังไม่เท่ากันมาก) แล้วค่อยบวก gain
    const lv = L.level !== undefined ? Math.pow(10, (L.level - loudDb(one)) / 20) : 1;
    for (let i = 0; i < one.length; i++) mix[i + off] += lv * g * one[i];
  }
  const fi = Math.round(SR * 0.002), fo = Math.round(n * (r.fadeOut ?? 0.35));
  for (let i = 0; i < n; i++) { let w = 1; if (i < fi) w = i / fi; if (i > n - fo) w *= Math.pow((n - i) / fo, 2); mix[i] *= w; }
  const tgt = r.loud ?? -12, ceil = Math.pow(10, -1 / 20);
  let gain = Math.pow(10, (tgt - loudDb(mix)) / 20);
  const pk0 = Math.pow(10, peakDb(mix) / 20), over = (r.sat ?? 1.2) * 1.5;
  if (pk0 * gain > over * ceil) gain = (over * ceil) / pk0;
  for (let i = 0; i < n; i++) mix[i] *= gain;
  if (pk0 * gain > 0.5 * ceil) for (let i = 0; i < n; i++) mix[i] = ceil * Math.tanh(mix[i] / ceil);
  return mix;
}
export function sequence(parts, len, clips) {
  const n = Math.round(SR * len), m = new Float32Array(n);
  for (const [id, at, gdb = 0] of parts) {
    const c = clips.get(id);
    if (!c) throw new Error(`clip part ${id} not built`);
    const off = Math.round((SR * at) / 1000), g = Math.pow(10, gdb / 20);
    for (let i = 0; i < c.length && i + off < n; i++) m[i + off] += g * c[i];
  }
  const ceil = Math.pow(10, -1 / 20);
  for (let i = 0; i < n; i++) m[i] = ceil * Math.tanh(m[i] / ceil);
  return m;
}
export function writeWav(file, x) {
  const data = Buffer.alloc(x.length * 2);
  for (let i = 0; i < x.length; i++) data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), i * 2);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(data.length, 40);
  writeFileSync(file, Buffer.concat([h, data]));
}
function measureRow(file, inGameGain = 1) {
  const x = decode(file), l = lufs(file);
  return {
    lenMs: Math.round((x.length / SR) * 1000), activeMs: activeMs(x), peak: +peakDb(x).toFixed(1), loud50: +loudDb(x).toFixed(1),
    lufs: l.lufs, truePeak: l.truePeak, inGameLoud50: +(loudDb(x) + db(0.35 * inGameGain)).toFixed(1),
    heardLufs: l.lufs === null ? null : +(l.lufs + db(0.35 * inGameGain)).toFixed(1), ...tone(x),
  };
}

/** เสียงโล่ผลักตอนนี้ (สังเคราะห์ของ Codex) เป็นไฟล์เพื่อวัดเทียบ · เวลาตามท่าจริง: brace 0 · drive 206 ms · impact 302 ms · ไม่โดน = step หลังรอผล 150 ms */
async function synthBash(outDir) {
  const { OfflineCtx } = await import("./webaudio-offline.mjs");
  const { bashSound } = await import("../../packages/client/src/art/world/codex/warrior-v99g/warrior-play-v101/sound.mjs");
  mkdirSync(outDir, { recursive: true });
  const play = (parts, seconds) => { const a = new OfflineCtx(SR); for (const [kind, at] of parts) bashSound(a, kind, at, 0); return a.render(seconds); };
  for (const kind of ["brace", "drive", "impact", "step"]) writeWav(join(outDir, `bash_${kind}.wav`), play([[kind, 0]], kind === "impact" ? 0.8 : 0.4));
  writeWav(join(outDir, "bash_hit_sequence.wav"), play([["brace", 0], ["drive", 0.206], ["impact", 0.302]], 1.2));
  writeWav(join(outDir, "bash_miss_sequence.wav"), play([["brace", 0], ["drive", 0.206], ["step", 0.452]], 1.0));
}

const [, , cmd, ...args] = process.argv;
if (cmd === "scan") {
  const [base, ...prefixes] = args;
  const all = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(wav|ogg|mp3|flac)$/i.test(f) && !f.startsWith("._")) all.push(p); } };
  walk(base);
  const rows = all.map((p) => relative(base, p).replaceAll("\\", "/")).filter((r) => prefixes.length === 0 || prefixes.some((x) => r.startsWith(x)));
  console.log("file | len | active | peak | loud50 | ring | centroid | lo | hi");
  for (const r of rows) {
    const f = features(join(base, r));
    console.log(`${r} | ${f.lenMs} | ${f.activeMs} | ${f.peak} | ${f.loud50} | ${f.ringMs} | ${f.centroid} | ${f.lo} | ${f.hi}`);
  }
} else if (cmd === "measure") {
  for (const f of args) console.log(JSON.stringify({ file: f, ...measureRow(f) }));
} else if (cmd === "synth-bash") {
  await synthBash(args[0]);
  console.log("wrote", args[0]);
} else if (cmd === "export") {
  // (G5.87 ต่อ) ไฟล์เกม: ชิ้นตาม recipes.game { partId: fileId } เป็น mp3 โมโน 44.1 kHz 112 kbps แบบเดียวกับไฟล์อื่นใน public/audio/sfx
  // mp3 เบากว่า WAV ~0.5 dB (วัด RMS ทั้งไฟล์ จำนวนตัวอย่างเท่ากัน ทุก bitrate) · ชดเชยให้ LUFS เท่า WAV ที่เจ้าของฟัง ไม่กรองต่ำ (กรอง 28 Hz ดันยอดขึ้นถึง 0 dBFS)
  const [recipesPath, base, sfxDir] = args;
  const R = JSON.parse(readFileSync(recipesPath, "utf8"));
  const cache = new Map();
  for (const [partId, fileId] of Object.entries(R.game ?? {})) {
    const r = R.parts.find((p) => p.id === partId);
    if (!r) throw new Error(`game: no part ${partId}`);
    const wav = join(tmpdir(), `sfx-lab-${process.pid}-${fileId}.wav`);
    const out = join(sfxDir, `${fileId}.mp3`);
    writeWav(wav, render(r, base, cache));
    const enc = (db) => {
      const e = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", wav, "-af", `volume=${db.toFixed(2)}dB`, "-ac", "1", "-ar", String(SR), "-c:a", "libmp3lame", "-b:a", "112k", out]);
      if (e.status !== 0) throw new Error(`ffmpeg ${fileId}: ${e.stderr}`);
    };
    const want = lufs(wav).lufs;
    enc(0);
    const fix = want - lufs(out).lufs;
    if (Math.abs(fix) > 0.05) enc(fix);
    unlinkSync(wav);
    const pk = peakDb(decode(out));
    console.log(`${fileId}.mp3 ${statSync(out).size} B · LUFS ${lufs(out).lufs} (WAV ${want}, +${fix.toFixed(2)} dB) · peak ${pk.toFixed(1)} dBFS${pk > -1 ? " OVER -1" : ""}`);
  }
} else if (cmd === "build") {
  const [recipesPath, base, outDir] = args;
  const R = JSON.parse(readFileSync(recipesPath, "utf8"));
  mkdirSync(join(outDir, "parts"), { recursive: true });
  mkdirSync(join(outDir, "clips"), { recursive: true });
  await synthBash(join(outDir, "refs"));
  const cache = new Map(), clips = new Map(), report = { samples: [], parts: [], clips: [], refs: [] };
  // parts = เสียงแต่ละจังหวะในเกม (เงื้อ ฟัน โดน ไม่โดน) · samples = ฟังทั้งท่าตามเวลาในเกม · clips = ไม่โดน / โดนตัวเดียว / โดนหลายตัว ต่อกัน
  for (const r of R.parts) {
    const x = render(r, base, cache);
    clips.set(r.id, x);
    const file = join(outDir, "parts", `${r.id}.wav`);
    writeWav(file, x);
    report.parts.push({ id: r.id, th: r.th, plays: r.plays, ...measureRow(file, r.inGameGain ?? 1), layers: r.layers.map((l) => ({ src: l.src, ...(l.level !== undefined ? { level: l.level } : {}), ...(l.pitch ? { pitch: l.pitch } : {}), ...(l.at ? { at: l.at } : {}) })) });
  }
  for (const [list, dir, key] of [[R.samples, "", "samples"], [R.clips ?? [], "clips", "clips"]]) {
    for (const c of list) {
      const file = join(outDir, dir, `${c.id}.wav`);
      writeWav(file, sequence(c.parts, c.len, clips));
      report[key].push({ id: c.id, th: c.th, ...measureRow(file), parts: c.parts });
    }
  }
  // refMixes = เสียงที่ได้ยินในเกมตอนนี้ทั้งท่า (ไฟล์ × 0.35 × gain ของ cue · เสียงสังเคราะห์ × 1) · วัดแล้วรายงานเป็น "ได้ยิน" ตรง ๆ
  for (const m of R.refMixes ?? []) {
    const n = Math.round(SR * m.len), x = new Float32Array(n);
    for (const [file, at, gain] of m.items) {
      const a = decode(file.replace("$OUT", outDir)), off = Math.round((SR * at) / 1000);
      for (let i = 0; i < a.length && i + off < n; i++) x[i + off] += gain * a[i];
    }
    const file = join(outDir, "refs", `${m.id}.wav`);
    writeWav(file, x);
    report.refs.push({ id: m.id, note: m.note, ...measureRow(file, 1 / 0.35) });
  }
  for (const ref of R.refs ?? []) report.refs.push({ id: ref.id, note: ref.note, ...measureRow(ref.file.replace("$OUT", outDir), ref.inGameGain ?? 1) });
  writeFileSync(join(outDir, "measure.json"), JSON.stringify(report, null, 1));
  const line = (r) => `${r.id.padEnd(22)} ${String(r.lenMs).padStart(5)} ms  active ${String(r.activeMs).padStart(4)}  peak ${String(r.peak).padStart(5)}  loud50 ${String(r.loud50).padStart(5)}  LUFS ${String(r.lufs).padStart(5)}  heard: loud50 ${String(r.inGameLoud50).padStart(5)} LUFS ${String(r.heardLufs).padStart(5)}  centroid ${r.centroid}`;
  console.log([...report.parts, ...report.samples, ...report.refs].map(line).join("\n"));
} else if (cmd) {
  console.error(`unknown command ${cmd}`);
  process.exit(2);
}
