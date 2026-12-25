// (G18.80 แชมป์ 25 ธ.ค. 2026) ใส่ในหน้าเกมด้วย first-use.mjs --inject tools/e2e/draw-kinds.inject.js
// จดชนิดการวาดบนแคนวาส 2D ทุกแบบที่หน้าเว็บเคยใช้ และเวลาที่เห็นครั้งแรก
// ชนิด = คำสั่ง + สถานะที่ทำให้ Chrome (Skia) ต้องสร้างงานวาดใหม่บนการ์ดจอ: filter เงา โหมดผสม แบบสี (สีเดียว/ไล่สี/ลาย)
//   จำนวนจุดไล่สี การหมุน/เฉือนของ transform รูปทรงในเส้นทาง clip ที่หมุน เส้นประ ปลายเส้น ฟอนต์ ชนิดภาพที่วาด
// การวาดชนิดใหม่ครั้งแรกบนการ์ดจอ = สร้าง pipeline ใหม่ (ช้าได้หลายร้อย ms) · ชนิดที่เห็นครั้งแรกในช่วงเฟรมช้า = ผู้ต้องสงสัย
// วัดเพื่อหาสาเหตุเท่านั้น: ห่อทุกคำสั่งวาด เฟรมช้าลง ตัวเลขเฟรมของรอบนี้ใช้เทียบกับรอบปกติไม่ได้
(() => {
  if (globalThis.__inj) return;
  const P = CanvasRenderingContext2D.prototype;
  const seen = new Map();
  /** ภาพแต่ละชิ้นที่วาดครั้งแรก (ส่งภาพขึ้นการ์ดจอ) · แคนวาสนับตามขนาดและครั้งแรกของตัวมันเอง */
  const imgs = new Map();
  const canvasIds = new WeakMap();
  let nextCanvas = 0;
  const stops = new WeakMap();
  const state = new WeakMap();
  const st = (c) => {
    let s = state.get(c);
    if (!s) state.set(c, (s = { path: new Set(), clip: [], clipNow: "", stack: [] }));
    return s;
  };
  const tf = (c) => {
    const m = c.getTransform();
    if (Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6) {
      const skew = Math.abs(m.a * m.c + m.b * m.d) > 1e-3 * Math.hypot(m.a, m.b) * Math.hypot(m.c, m.d);
      return skew ? "skew" : "rot";
    }
    return m.a === 1 && m.d === 1 ? "id" : "scale";
  };
  const style = (v) => {
    if (typeof v === "string") return "color";
    if (v instanceof CanvasGradient) return (stops.get(v)?.kind ?? "grad") + (stops.get(v)?.n ?? 0);
    if (v instanceof CanvasPattern) return "pattern";
    return typeof v;
  };
  const note = (c, op, extra) => {
    const s = st(c);
    const parts = [op, c.canvas?.width + "x" + c.canvas?.height, tf(c)];
    if (c.filter && c.filter !== "none") parts.push("filter:" + c.filter.replace(/[\d.]+/g, "#"));
    if (c.shadowBlur > 0 && !/rgba\(0, 0, 0, 0\)|transparent/.test(c.shadowColor)) parts.push("shadow");
    if (c.globalCompositeOperation !== "source-over") parts.push("blend:" + c.globalCompositeOperation);
    if (c.globalAlpha < 1) parts.push("alpha");
    if (s.clipNow) parts.push("clip:" + s.clipNow);
    if (extra) parts.push(extra);
    const key = parts.join(" ");
    if (!seen.has(key)) seen.set(key, { t: performance.now(), stack: new Error().stack?.split("\n").slice(3, 9).map((l) => l.trim().replace(/\?[^:)]*/, "").replace(/^at /, "")).join(" < ") });
  };
  const pathKinds = (c) => [...st(c).path].sort().join("+") || "none";
  for (const k of ["moveTo", "lineTo", "quadraticCurveTo", "bezierCurveTo", "arc", "arcTo", "ellipse", "rect", "roundRect", "closePath"]) {
    const f = P[k];
    if (!f) continue;
    P[k] = function (...a) { if (k !== "moveTo" && k !== "closePath") st(this).path.add(k); return f.apply(this, a); };
  }
  const begin = P.beginPath;
  P.beginPath = function () { st(this).path.clear(); return begin.call(this); };
  const save = P.save, restore = P.restore;
  P.save = function () { const s = st(this); s.stack.push(s.clipNow); return save.call(this); };
  P.restore = function () { const s = st(this); if (s.stack.length) s.clipNow = s.stack.pop(); return restore.call(this); };
  const clip = P.clip;
  P.clip = function (...a) { const s = st(this); s.clipNow = (s.clipNow ? s.clipNow + "&" : "") + tf(this) + "/" + (a[0] instanceof Path2D ? "path2d" : pathKinds(this)); return clip.apply(this, a); };
  const fill = P.fill, stroke = P.stroke;
  P.fill = function (...a) { note(this, "fill", style(this.fillStyle) + " " + (a[0] instanceof Path2D ? "path2d" : pathKinds(this))); return fill.apply(this, a); };
  P.stroke = function (...a) {
    note(this, "stroke", style(this.strokeStyle) + " " + (a[0] instanceof Path2D ? "path2d" : pathKinds(this)) + " cap:" + this.lineCap + " join:" + this.lineJoin + (this.getLineDash().length ? " dash" : "") + (this.lineWidth > 2 ? " wide" : " thin"));
    return stroke.apply(this, a);
  };
  for (const k of ["fillRect", "strokeRect"]) {
    const f = P[k];
    P[k] = function (...a) { note(this, k, style(k === "fillRect" ? this.fillStyle : this.strokeStyle)); return f.apply(this, a); };
  }
  for (const k of ["fillText", "strokeText"]) {
    const f = P[k];
    P[k] = function (...a) { note(this, k, style(k === "fillText" ? this.fillStyle : this.strokeStyle) + " font:" + this.font.replace(/[\d.]+px/, "#px")); return f.apply(this, a); };
  }
  const draw = P.drawImage;
  P.drawImage = function (img, ...a) {
    const kind = img?.constructor?.name ?? "?";
    const name = img instanceof HTMLImageElement ? (img.currentSrc || img.src).replace(/^.*\/(art|assets|src)\//, "$1/").replace(/\?.*$/, "") + " " + img.naturalWidth + "x" + img.naturalHeight
      : (img?.width ?? "?") + "x" + (img?.height ?? "?") + " " + kind + "#" + (canvasIds.get(img) ?? (canvasIds.set(img, ++nextCanvas), nextCanvas));
    if (!imgs.has(name)) imgs.set(name, { t: performance.now(), stack: new Error().stack?.split("\n").slice(2, 8).map((l) => l.trim().replace(/\?[^:)]*/, "").replace(/^at /, "")).join(" < ") });
    note(this, "drawImage", kind + (a.length > 4 ? " sub" : a.length > 2 ? " scaled" : "") + (this.imageSmoothingEnabled ? " smooth:" + this.imageSmoothingQuality : " nearest"));
    return draw.call(this, img, ...a);
  };
  const put = P.putImageData;
  P.putImageData = function (...a) { note(this, "putImageData"); return put.apply(this, a); };
  for (const [k, kind] of [["createLinearGradient", "lin"], ["createRadialGradient", "rad"], ["createConicGradient", "conic"]]) {
    const f = P[k];
    if (!f) continue;
    P[k] = function (...a) { const g = f.apply(this, a); stops.set(g, { kind, n: 0 }); return g; };
  }
  const add = CanvasGradient.prototype.addColorStop;
  CanvasGradient.prototype.addColorStop = function (...a) { const s = stops.get(this); if (s) s.n++; return add.apply(this, a); };
  globalThis.__inj = {
    /** ชนิดการวาดที่เห็นครั้งแรกในช่วง [from, to] (เวลา performance.now) */
    take: (from, to) => [...seen, ...[...imgs].map(([k, v]) => ["image " + k, v])].filter(([, v]) => v.t >= from && v.t <= to).sort((p, q) => p[1].t - q[1].t).map(([k, v]) => ({ at: Math.round(v.t - from), kind: k, from: v.stack })),
    count: () => seen.size,
  };
})();
