// (G5.87 แชมป์ ทีม H 25 ธ.ค.) เล่นโค้ดเสียงสังเคราะห์ Web Audio ของเกม "บนกระดาษ" เพื่อวัดความดัง ไม่ออกลำโพง
// รองรับเท่าที่ sound.mjs ของท่าโล่ใช้: Gain, Oscillator (sine/triangle), BufferSource, BiquadFilter (bandpass), StereoPanner
// พารามิเตอร์: setValueAtTime, linearRampToValueAtTime, exponentialRampToValueAtTime ตามสเปก Web Audio
// StereoPanner ของเสียงโมโนที่ pan 0 = ซ้ายขวาข้างละ cos(π/4) · ไฟล์นี้คืนช่องซ้าย (เท่าที่หูข้างหนึ่งได้ยิน)

class Param {
  constructor(v) { this.value = v; this.ev = []; }
  setValueAtTime(v, t) { this.ev.push({ k: "set", v, t }); return this; }
  linearRampToValueAtTime(v, t) { this.ev.push({ k: "lin", v, t }); return this; }
  exponentialRampToValueAtTime(v, t) { this.ev.push({ k: "exp", v, t }); return this; }
  at(t) {
    let v = this.value, t0 = 0;
    for (const e of this.ev) {
      if (e.k === "set") { if (t < e.t) return v; v = e.v; t0 = e.t; continue; }
      if (t < e.t) {
        const f = (t - t0) / (e.t - t0 || 1e-9);
        return e.k === "lin" ? v + (e.v - v) * f : v * Math.pow(e.v / v, f);
      }
      v = e.v; t0 = e.t;
    }
    return v;
  }
}
class Node {
  constructor(ctx) { this.ctx = ctx; this.inputs = []; }
  connect(n) { (n.inputs ?? n.ctx.destination.inputs).push(this); return n; }
  pull(i, t) { let s = 0; for (const n of this.inputs) s += n.out(i, t); return s; }
  out(i, t) { if (this.memo === i) return this.mv; this.memo = i; this.mv = this.calc(i, t); return this.mv; }
}
class GainN extends Node { constructor(c) { super(c); this.gain = new Param(1); } calc(i, t) { return this.pull(i, t) * this.gain.at(t); } }
class PanN extends Node { constructor(c) { super(c); this.pan = new Param(0); } calc(i, t) { const p = Math.max(-1, Math.min(1, this.pan.at(t))); return this.pull(i, t) * Math.cos(((p + 1) * Math.PI) / 4); } }
class OscN extends Node {
  constructor(c) { super(c); this.type = "sine"; this.frequency = new Param(440); this.ph = 0; this.t0 = Infinity; this.t1 = Infinity; }
  start(t) { this.t0 = t; } stop(t) { this.t1 = t; }
  calc(i, t) {
    if (t < this.t0 || t >= this.t1) return 0;
    const v = this.type === "triangle" ? 4 * Math.abs(this.ph - Math.floor(this.ph + 0.5)) - 1 : Math.sin(2 * Math.PI * this.ph);
    this.ph += this.frequency.at(t) / this.ctx.sampleRate;
    return v;
  }
}
class BufN extends Node {
  constructor(c) { super(c); this.buffer = null; this.t0 = Infinity; this.t1 = Infinity; }
  start(t) { this.t0 = t; } stop(t) { this.t1 = t; }
  calc(i, t) { if (t < this.t0 || t >= this.t1) return 0; const k = Math.round((t - this.t0) * this.ctx.sampleRate); return this.buffer.data[k] ?? 0; }
}
class BiquadN extends Node {
  constructor(c) { super(c); this.type = "lowpass"; this.frequency = new Param(350); this.Q = new Param(1); this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  calc(i, t) {
    const x = this.pull(i, t), w = (2 * Math.PI * this.frequency.at(t)) / this.ctx.sampleRate, a = Math.sin(w) / (2 * this.Q.at(t)), cw = Math.cos(w);
    let b0, b1, b2;
    if (this.type === "bandpass") { b0 = a; b1 = 0; b2 = -a; } else { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; }
    const a0 = 1 + a, a1 = -2 * cw, a2 = 1 - a;
    const y = (b0 * x + b1 * this.x1 + b2 * this.x2 - a1 * this.y1 - a2 * this.y2) / a0;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}
export class OfflineCtx {
  constructor(sampleRate = 44100) { this.sampleRate = sampleRate; this.currentTime = 0; this.destination = { inputs: [] }; }
  createGain() { return new GainN(this); }
  createStereoPanner() { return new PanN(this); }
  createOscillator() { return new OscN(this); }
  createBufferSource() { return new BufN(this); }
  createBiquadFilter() { return new BiquadN(this); }
  createBuffer(_ch, length) { const data = new Float32Array(length); return { data, getChannelData: () => data }; }
  render(seconds) {
    const n = Math.round(seconds * this.sampleRate), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / this.sampleRate; let s = 0; for (const node of this.destination.inputs) s += node.out(i, t); out[i] = s; }
    return out;
  }
}
