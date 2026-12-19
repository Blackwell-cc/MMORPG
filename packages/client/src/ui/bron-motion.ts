// G8.10 Charged. Render a received server decision only. Times in seconds.
type Paint = string | CanvasGradient;
export const FORGE_MOTION_SECONDS = 5.6;
export function forgeMotion(canvas: HTMLCanvasElement, icon: HTMLImageElement) {
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const W = 840,
    H = 360,
    TAU = 2 * Math.PI;
  const clamp = (x: number) => Math.max(0, Math.min(1, x)),
    range = (t: number, a: number, b: number) => clamp((t - a) / (b - a)),
    smooth = (x: number) => x * x * (3 - 2 * x),
    ease = (t: number, a: number, b: number) => smooth(range(t, a, b)),
    mix = (a: number, b: number, k: number) => a + (b - a) * k,
    rand = (i: number) => (((Math.sin(i * 537.125) * 8754.18) % 1) + 1) % 1;
  function grad(y: number, h: number, ...colors: string[]) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: Paint | null,
    border: Paint | null,
    width = 1,
  ) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function ring(x: number, y: number, r: number, color: Paint, width = 1, fill = false, a = 0, b = TAU) {
    ctx.beginPath();
    ctx.arc(x, y, r, a, b);
    if (fill) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function line(x: number, y: number, u: number, v: number, c: Paint, w = 1) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  function light(x: number, y: number, w: number, h: number, color: string, alpha = 1) {
    if (alpha <= 0 || w < 1 || h < 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha *= clamp(alpha);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, color);
    gr.addColorStop(0.38, color + "7e");
    gr.addColorStop(1, color + "00");
    ctx.fillStyle = gr;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function star(x: number, y: number, s: number, c: Paint, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      let r = i % 2 ? 0.21 * s : s;
      ctx.lineTo(Math.cos((i * TAU) / 8) * r * 0.82, Math.sin((i * TAU) / 8) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  function text(s: string, x: number, y: number, px: number, color: Paint, outline?: string, sw = 5) {
    ctx.save();
    ctx.font = "700 " + px + "px Prompt";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = sw;
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
    ctx.restore();
  }
  function burst(x: number, y: number, p: number, n: number, dist: number, fail = false) {
    if (p <= 0 || p >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - ease(p, 0.4, 1);
    ctx.translate(x, y);
    for (let i = 0; i < n; i++) {
      const a = TAU * rand(i + 1),
        r = dist * (0.42 + rand(i + 48) * 0.7) * (1 - (1 - p) ** 3),
        dx = r * Math.cos(a),
        dy = r * Math.sin(a) * 0.79 + (fail ? 115 : 54) * p * p;
      const color = fail ? "#e1e3e1" : i % 3 ? "#ffde71" : "#fffad4";
      if (i % 4) {
        const tail = (1 - p) * 0.21;
        line(dx * (1 - tail), dy * (1 - tail), dx, dy, color, 1 + rand(i + 42) * 3);
      } else star(dx, dy, rand(i + 33) * 7 + 4, color, p * 2);
      light(dx, dy, 10, 9, fail ? "#aaaabb" : "#ff7218", 0.54);
    }
    ctx.restore();
  }
  function disc(
    x: number,
    y: number,
    s: number,
    rank: number,
    t: number,
    glow: number,
    gray: boolean,
    shake: number,
    alpha: number,
    earned: boolean,
    calm: boolean,
  ) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= clamp(alpha);
    const amp = shake * (calm ? 0 : 1);
    ctx.translate(x + amp * (5.6 * Math.sin(118 * t) + 2 * Math.sin(55 * t)), y + amp * 3.4 * Math.cos(146 * t));
    ctx.scale(s, s);
    ctx.rotate(amp * 0.047 * Math.sin(93 * t));
    const metal = gray ? "#a1a7a6" : "#fed786";
    if (!gray) light(0, 0, 182, 175, "#ff9b1b", glow * 0.8);
    ring(0, 0, 105, "#091a19", 1, true);
    ring(0, 0, 105, grad(-105, 210, gray ? "#d0d4d3" : "#fff2bd", gray ? "#686e71" : "#a56529", metal), 3.5);
    ring(0, 0, 100, gray ? "#343e41" : "#423117", 2);
    const g = ctx.createRadialGradient(0, 0, 5, 0, 0, 100);
    const colors = gray ? ["#666f75", "#394349", "#1d272b"] : ["#50776a", "#1b4842", "#0a2321"];
    colors.forEach((v, i) => g.addColorStop(i * 0.5, v));
    ring(0, 0, 98, g, 1, true);
    ring(0, 0, 97, metal, 1.5);
    if (!gray) {
      ctx.save();
      ctx.globalAlpha *= ease(glow, 0.15, 0.85);
      const lit = ctx.createRadialGradient(0, 0, 2, 0, 0, 96);
      lit.addColorStop(0, "#ffd471");
      lit.addColorStop(0.5, "#b45b17");
      lit.addColorStop(1, "#512312");
      ring(0, 0, 96, lit, 1, true);
      ctx.restore();
    }
    ctx.save();
    ctx.rotate(t * 0.2);
    for (let i = 0; i < 48; i++) {
      ctx.rotate(TAU / 48);
      line(0, -109, 0, -(i % 4 ? 112 : 116), gray ? "#acb6b481" : "#e9cc86a6", i % 4 ? 1.25 : 2.2);
    }
    ctx.restore();
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(((i + 0.5) * TAU) / 4);
      star(0, -105, 9, metal);
      ctx.restore();
    }
    if (!gray && glow > 0) {
      ring(0, 0, 108, "#ffed92", 2.8, false, t * 4, t * 4 + glow * 3);
      light(0, 0, 115, 115, "#ffaf32", glow * 0.6);
    }
    ctx.save();
    if (gray) ctx.filter = "grayscale(1) brightness(.84)";
    ctx.shadowColor = "#180e08cc";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 5;
    if (icon.complete && icon.naturalWidth) ctx.drawImage(icon, -78, -81, 156, 156);
    else text("?", 0, 0, 68, metal);
    ctx.restore();
    if (!gray) {
      const tw = (Math.cos(t * 7) + 1) / 2;
      light(48, -54, 36, 32, "#fff69d", 0.35 + glow * 0.41);
      star(48, -54, 8 + 9 * tw, "#fffeda", t * 0.16);
    }
    box(-48, 75, 96, 46, 11, gray ? "#323a40" : earned ? grad(75, 46, "#fffaaf", "#eda744") : "#10322d", metal, 2.8);
    text("+" + rank, 0, 99, 30, earned && !gray ? "#4d280b" : gray ? "#b7c1c4" : "#fff5c3");
    ctx.restore();
  }
  // Hold the suspense on the left. Release at 3.24s and land at 3.50s without braking.
  const releaseAt = 3.24,
    impactAt = 3.5;
  function phase(sec: number) {
    if (sec < 0.2) return sec;
    if (sec < releaseAt) {
      const u = (sec - 0.2) / (releaseAt - 0.2);
      return 0.2 + 0.52 * u * (1.35 - 0.35 * u);
    }
    if (sec < impactAt) return 0.72 + (0.41 * (sec - releaseAt)) / (impactAt - releaseAt);
    return 1.13 + (sec - impactAt);
  }
  function draw(sec: number, win: boolean, rank: number, lost: number, calm: boolean) {
    const t = phase(sec);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.lineCap = "round";
    const L = 200,
      R = 640,
      Y = 162,
      arr = 1.13;
    const charge = ease(t, 0.2, 0.72) * (1 - ease(t, 0.73, 0.95)),
      flight = range(sec, releaseAt, impactAt),
      travel = flight * (0.72 + 0.28 * flight),
      hit = ease(t, arr, 1.2),
      flash = hit * (1 - ease(t, 1.23, 1.58)) * (calm ? 0.18 : 1),
      slide = win ? ease(t, 1.49, 1.93) : 0;
    const result = win ? ease(t, 1.83, 2.13) : ease(t, 1.36, 1.63),
      fail = win ? 0 : ease(t, arr, 1.45);
    const cx = mix(R, 420, slide),
      cy = Y - 17 * slide,
      time = calm ? 0 : sec;
    ctx.fillStyle = grad(0, H, "#10352f", "#153e38", "#09231f");
    ctx.fillRect(0, 0, W, H);
    light(350, 135, 700, 320, "#214633", 0.48);
    light(cx, cy, 470, 300, "#ff9817", slide * 0.51);
    if (!win) light(R, Y, 350, 280, "#584745", fail * 0.37);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.12);
    for (let i = 0; i < 24; i++) {
      ctx.rotate(TAU / 24);
      ctx.fillStyle = "rgba(255,224,115," + (0.013 + 0.065 * slide) * (1 - fail) + ")";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(580, 0);
      ctx.lineTo(580, 28 + rand(i) * 61);
      ctx.fill();
    }
    ctx.restore();
    for (let i = 1; i <= 74; i++) {
      const x = 12 + rand(i) * 816,
        y = 12 + ((rand(i + 200) * 340 - time * (6 + rand(i) * 16) + 1000) % 336);
      ctx.globalAlpha = 0.1 + 0.44 * (0.5 + 0.5 * Math.sin(time * 2 + i * 33));
      star(x, y, 1.2 + rand(70 + i) * 2.8, "#ffe987");
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.globalAlpha = 1 - slide;
    const lane = fail ? "#879491" : "#bc9e5b";
    line(L, Y, R, Y, "#091f1c", 16);
    line(L, Y - 7, R, Y - 7, lane, 1.5);
    line(L, Y + 7, R, Y + 7, lane, 1.5);
    line(L, Y, R, Y, lane, 2);
    for (let i = 0; i < 3; i++) {
      const dx = 390 + i * 30;
      ctx.globalAlpha = (1 - travel) * (1 - slide) * (0.63 + 0.32 * Math.cos(i * 1.9 - time * 7));
      line(dx - 6, Y - 11, dx + 4, Y, "#ffe89f", 4.7);
      line(dx - 6, Y + 11, dx + 4, Y, "#ffe89f", 4.7);
    }
    ctx.globalAlpha = (1 - slide) * (1 - fail);
    const px = mix(L + 103, R - 101, travel);
    if (sec >= releaseAt) {
      const track = ctx.createLinearGradient(L + 82, 0, px + 1, 0);
      track.addColorStop(0, "#d67410");
      track.addColorStop(1, "#fff5a2");
      ctx.shadowBlur = 16;
      ctx.shadowColor = "#ff9a00";
      line(L + 82, Y, px, Y, track, 11);
      line(L + 82, Y, px, Y, "#fffcdc", 3.7);
      ctx.shadowBlur = 0;
      light(px, Y, 128, 38, "#ffb140", 1 - hit);
      for (let i = 0; i < 23; i++) {
        const f = (time * 2.5 + rand(i)) % 1;
        const a = Math.max(L, px - f * 138);
        star(a, Y + (rand(i + 5) - 0.5) * 50 * f, 1 + rand(i + 20) * 4, "#ffeb7c");
      }
      star(px, Y, 33 * (1 - hit), "#ffffdb");
      light(px, Y, 35, 55, "#fff6a1", 1 - hit);
    }
    ctx.restore();
    if (!win && fail > 0) {
      ctx.save();
      ctx.globalAlpha = fail;
      ring(420, Y, 22, "#212e2d", 1, true);
      ring(420, Y, 21, "#b9aaa0", 1.5);
      line(413, Y - 7, 427, Y + 7, "#efab8c", 4);
      line(413, Y + 7, 427, Y - 7, "#efab8c", 4);
      ctx.restore();
    }
    if (charge > 0) {
      for (let i = 0; i < 18; i++) {
        const a = (TAU * i) / 18 + time * 0.9,
          r = 107 + (1 - charge) * 90;
        star(L + Math.cos(a) * r, Y + Math.sin(a) * r, (2 + rand(i) * 5) * charge, "#fff7bb");
      }
    }

    disc(
      L,
      Y,
      1 + charge * 0.045 - slide * 0.47,
      fail > 0.88 ? lost : rank,
      time,
      charge * 0.85 + 0.05,
      false,
      charge,
      1 - ease(slide, 0, 0.81),
      false,
      calm,
    );
    if (slide > 0 && slide < 1) {
      light(cx + 70, cy, 215, 50, "#ffba54", Math.sin(slide * Math.PI) * 0.7);
    }
    const recoil = hit * (1 - ease(t, 1.21, 1.52));
    disc(
      cx,
      cy,
      1 + 0.085 * flash + 0.04 * slide - 0.065 * Math.sin(Math.PI * fail),
      rank + 1,
      time,
      (0.12 + 0.65 * hit + 0.18 * slide) * (1 - fail),
      fail > 0.42,
      win ? recoil : 0.25 * recoil,
      1,
      win && hit > 0.65,
      calm,
    );
    light(cx, cy, 190, 155, win ? "#ffdf65" : "#adbcc7", flash * 0.52);
    if (!calm) burst(R, Y, range(t, arr, 1.91), win ? 36 : 19, 205, !win);
    if (win && slide > 0) {
      const a = range(t, 1.81, 2.58);
      if (a > 0 && a < 1 && !calm) {
        ctx.globalAlpha = 1 - a;
        ring(420, cy, 107 + 102 * a, "#ffe790", 4 * (1 - a) + 1);
        light(420, cy, 300, 95, "#ffe364", 0.35 * (1 - a));
        ctx.globalAlpha = 1;
      }
      burst(420, cy, range(t, 1.83, 2.82), calm ? 0 : rank === 9 ? 72 : 40, 253);
      if (rank === 9 && !calm) {
        const wave = range(t, 2.05, 2.98);
        if (wave > 0 && wave < 1) {
          ctx.save();
          ctx.globalAlpha = 1 - wave;
          ring(420, cy, 112 + wave * 124, "#fff9ae", 4 - 3 * wave);
          ctx.restore();
        }
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12 + time * 0.11;
        star(
          420 + Math.cos(a) * 155,
          cy + Math.sin(a) * 112,
          (4 + 3 * Math.cos(i + time * 4)) * slide,
          "#fff6b1",
          time * 0.2,
        );
      }
    }
    if (result > 0) {
      ctx.save();
      ctx.globalAlpha = result;
      ctx.translate(420, 311 + (1 - result) * 11);
      ctx.scale(0.92 + 0.08 * result, 0.92 + 0.08 * result);
      const color = win ? "#ffeb95" : "#ffc2a1",
        span = win ? 123 : 210;
      for (const d of [-1, 1]) {
        line(d * (span + 14), 0, d * (span + 104), 0, win ? "#cba750" : "#a78569", 1.5);
        star(d * (span + 15), 0, 7, color);
        star(d * (span + 108), 0, 4, color);
      }
      text(
        win ? "ตีบวกสำเร็จ" : "ตีบวกไม่สำเร็จ  ·  " + (lost === rank ? "คงเดิม +" : "ลดเหลือ +") + lost,
        0,
        1,
        win ? 36 : 27,
        color,
        "#0b231d",
        6,
      );
      ctx.restore();
    }
    box(3, 3, W - 6, H - 6, 17, null, "#432713", 6);
    box(6, 6, W - 12, H - 12, 14, null, grad(0, H, "#efcc79", "#8b6733", "#e2c684"), 2.2);
    for (const x of [20, 820]) for (const y of [20, 340]) star(x, y, 7, "#dbb369");
  }

  return draw;
}
