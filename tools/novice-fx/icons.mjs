#!/usr/bin/env node
// (G5.83 · แชมป์ 25 ธ.ค. 2026) ไอคอนสกิลมือใหม่ 6 ภาพ 256 × 256 วาดด้วย SVG ในไฟล์นี้ (ไม่ใช้บริการสร้างภาพ ไม่ใช้ภาพของ Warrior)
// แนวเดียวกับไอคอน v109: พื้นเข้มอิ่มสี แสงพุ่งจากกลาง สัญลักษณ์สว่างก้อนเดียว ขอบแสง · มุมโปร่งใส (กรอบมาจากหน้าสกิลและแถบสกิล)
// node tools/novice-fx/icons.mjs [โฟลเดอร์] [--ship] · ใช้ Chrome แบบไม่มีหน้าต่าง (CHROME=...) แปลง SVG เป็น PNG
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const S = 256;
const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** พื้นเข้มมีเนื้อสี แสงกลาง และแฉกแสง */
function ground({ dark, mid, glow, cx = 128, cy = 128, rays = 14, rayA = 0.3, r = 150 }) {
  const fan = Array.from({ length: rays }, (_, i) => {
    const a = (i / rays) * Math.PI * 2 + rnd(i, 1) * 0.22, w = 0.045 + rnd(i, 2) * 0.075, L = 230;
    return `<path d="M${cx} ${cy}L${cx + Math.cos(a - w) * L} ${cy + Math.sin(a - w) * L}L${cx + Math.cos(a + w) * L} ${cy + Math.sin(a + w) * L}Z" opacity="${(0.35 + rnd(i, 3) * 0.65).toFixed(2)}"/>`;
  }).join("");
  return `<radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r * 1.28}"><stop offset="0" stop-color="${glow}"/><stop offset=".34" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
  <radialGradient id="ray" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r * 1.1}"><stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
  <rect width="256" height="256" fill="url(#bg)"/><g fill="url(#ray)" opacity="${rayA}" filter="url(#b3)">${fan}</g>
  <rect width="256" height="256" filter="url(#paint)" opacity=".34" style="mix-blend-mode:soft-light"/>
  <radialGradient id="vig" cx=".5" cy=".5" r=".72"><stop offset=".62" stop-color="${dark}" stop-opacity="0"/><stop offset="1" stop-color="${dark}" stop-opacity=".92"/></radialGradient>`;
}
const leaf = (x, y, len, deg, a = 1) => `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${len / 60})" opacity="${a}"><path d="M-30 0C-16 -19 12 -17 30 0C12 17 -16 19 -30 0Z" fill="url(#lfB)" stroke="#173a1f" stroke-width="3.4"/><path d="M-30 0C-16 -19 12 -17 30 0Z" fill="url(#lfA)"/><path d="M-27 0H22" stroke="#f2fbd0" stroke-width="2.6" stroke-linecap="round"/></g>`;
const star = (x, y, r, c = "#fff", rot = 0, w = 0.2) => { const p = []; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + (rot * Math.PI) / 180, q = i % 2 ? r * w : r; p.push(`${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`); } return `<path d="M${p.join("L")}Z" fill="${c}"/>`; };
const defs = `<defs>
  <filter id="b1" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.4"/></filter>
  <filter id="b3" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.2"/></filter>
  <filter id="b8" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="b14" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="paint" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".014 .03" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  1.5 1.5 0 0 -1"/></filter>
  <filter id="wood" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".16 .012" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .1  0 0 0 0 .04  2.2 0 0 0 -.95"/><feComposite in2="SourceAlpha" operator="in"/></filter>
  <linearGradient id="lfA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8fce4f"/><stop offset="1" stop-color="#e3f7a4"/></linearGradient>
  <linearGradient id="lfB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#357a37"/><stop offset="1" stop-color="#7dbb48"/></linearGradient>
  <linearGradient id="woodF" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#e9bd7a"/><stop offset=".45" stop-color="#b57d41"/><stop offset="1" stop-color="#6b4020"/></linearGradient>
  <linearGradient id="rimF" x1=".15" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#fff9e0"/><stop offset=".4" stop-color="#f0cd85"/><stop offset="1" stop-color="#8f5d2b"/></linearGradient>
  <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e6f3dc"/><stop offset=".52" stop-color="#9dbfa6"/><stop offset="1" stop-color="#5d8a75"/></linearGradient>
  <clipPath id="card"><rect width="256" height="256" rx="22"/></clipPath></defs>`;

/** เสี้ยวดาบ: วงนอกรัศมี R วงในเยื้อง ทำให้เรียวสองปลาย */
function arc(cx, cy, R, a0, a1, w) {
  const n = 44, out = [], inn = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = ((a0 + (a1 - a0) * u) * Math.PI) / 180, k = w * Math.sin(Math.PI * u ** 1.5) ** 0.7;
    out.push(`${(cx + Math.cos(a) * R).toFixed(1)} ${(cy + Math.sin(a) * R).toFixed(1)}`);
    inn.push(`${(cx + Math.cos(a) * (R - k)).toFixed(1)} ${(cy + Math.sin(a) * (R - k)).toFixed(1)}`);
  }
  return `M${out.join("L")}L${inn.reverse().join("L")}Z`;
}

const ICONS = {
  // ฟันฉับ: ดาบสั้นด้ามไม้กับเสี้ยวฟันสั้นสีครีมเขียว
  slash: () => `${ground({ dark: "#03170d", mid: "#127a3e", glow: "#c3f57c", cx: 146, cy: 122, rayA: 0.5 })}
    <path d="${arc(92, 150, 128, -96, 34, 58)}" fill="#a9ec62" opacity=".75" filter="url(#b8)"/>
    <path d="${arc(92, 150, 124, -98, 36, 52)}" fill="#4d9a3d"/>
    <path d="${arc(92, 150, 124, -96, 34, 40)}" fill="#a8dc62"/>
    <path d="${arc(92, 150, 124, -93, 31, 25)}" fill="#ecf9b8"/>
    <path d="${arc(92, 150, 123, -88, 27, 12)}" fill="#fffef2"/>
    <path d="${arc(92, 150, 82, -78, 12, 7)}" fill="#d9f49b" opacity=".85"/>
    <g transform="translate(63 206) rotate(-46)"><g filter="url(#b8)" opacity=".7"><rect x="20" y="-13" width="140" height="26" fill="#eaffb0"/></g>
      <path d="M22 -13H138L165 0L138 13H22Z" fill="url(#steel)" stroke="#12331f" stroke-width="5" stroke-linejoin="round"/><path d="M26 -2H146" stroke="#fff" stroke-width="3.4" opacity=".9"/>
      <rect x="10" y="-29" width="15" height="58" rx="7" fill="url(#rimF)" stroke="#2c1809" stroke-width="5"/>
      <rect x="-36" y="-9" width="47" height="18" rx="6" fill="url(#woodF)" stroke="#2c1809" stroke-width="5"/><path d="M-25 -8L-20 8M-13 -8L-8 8M0 -8L4 8" stroke="#4b2912" stroke-width="3.4"/>
      <circle cx="-41" cy="0" r="11" fill="url(#rimF)" stroke="#2c1809" stroke-width="5"/></g>
    ${leaf(196, 214, 42, 28)}${leaf(42, 56, 36, -38)}${star(214, 92, 27, "#fff", 12)}`,
  // โล่ผลัก: โล่ไม้กลมพุ่งไปทางขวา คลื่นแรงผลักสีครีม
  push: () => {
    const wave = (R, w, o, c) => `<path d="${arc(70, 128, R, -52, 52, w)}" fill="${c}" opacity="${o}"/>`;
    const chips = [[206, 52, 24, -38], [230, 104, 19, -8], [226, 168, 21, 22], [192, 214, 25, 46]].map(([x, y, l, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M${-l / 2} 2L${-l / 5} -7L${l / 2} -1L${l / 6} 6Z" fill="#edc07c" stroke="#341c0b" stroke-width="3.4" stroke-linejoin="round"/>`).join("");
    const speed = [58, 92, 164, 198].map((y, i) => `<path d="M${6 + i * 3} ${y}L${62 - (i % 2) * 12} ${y - 2.6}V${y + 2.6}Z" fill="#fff2c4" opacity=".75"/>`).join("");
    return `${ground({ dark: "#1b0c03", mid: "#8f5519", glow: "#ffe6a0", cx: 168, cy: 128, rayA: 0.5 })}
      <g filter="url(#b8)" opacity=".85">${wave(166, 34, 1, "#ffe19a")}</g>${wave(172, 22, 1, "#e8b764")}${wave(172, 13, 1, "#fff7d8")}${wave(142, 10, 0.75, "#ffe9b0")}${speed}
      <g transform="translate(104 128) scale(.86 1)"><ellipse cx="10" cy="4" rx="85" ry="83" fill="#1b0d05" opacity=".7" filter="url(#b3)"/><circle r="80" fill="#5b3518" stroke="#241206" stroke-width="6"/><circle r="72" fill="none" stroke="url(#rimF)" stroke-width="15"/><circle r="62" fill="url(#woodF)" stroke="#2f1909" stroke-width="5"/>
        <g clip-path="url(#pl)"><rect x="-62" y="-62" width="124" height="124" filter="url(#wood)" opacity=".75"/>${[-37, -12, 13, 38].map((x) => `<path d="M${x} -62V62" stroke="#3d210d" stroke-width="4.4"/><path d="M${x + 3.4} -62V62" stroke="#f6d59a" stroke-width="1.6" opacity=".6"/>`).join("")}</g>
        <path d="M-68 -26A73 73 0 0 1 -18 -70" fill="none" stroke="#fffdf0" stroke-width="7" stroke-linecap="round" opacity=".95"/>
        <circle r="21" fill="url(#rimF)" stroke="#2c1708" stroke-width="5.4"/><circle cx="-6" cy="-7" r="7" fill="#fffef4"/></g><clipPath id="pl"><circle r="60"/></clipPath>
      ${leaf(88, 82, 34, -142)}${leaf(118, 82, 34, -38)}${star(200, 128, 36, "#fffef2", 0, 0.22)}${chips}`;
  },
  // พักหายใจลึก: คนนั่งสมาธิ แสงเขียวกลางอก วงลมหายใจล้อมตัว
  breath: () => {
    const ring = (rx, ry, y, w, a, front) => `<path d="M${128 - rx} ${y}A${rx} ${ry} 0 0 ${front ? 0 : 1} ${128 + rx} ${y}" fill="none" stroke="#dcffe0" stroke-width="${w}" stroke-linecap="round" opacity="${a}"/>`;
    return `${ground({ dark: "#011b19", mid: "#0c7a62", glow: "#b8ffc9", cx: 128, cy: 128, rays: 16, rayA: 0.4 })}
      <circle cx="128" cy="122" r="84" fill="#7df0a4" opacity=".38" filter="url(#b14)"/>
      <g filter="url(#b3)" opacity=".8">${ring(92, 30, 186, 12, 0.7, false)}</g>${ring(92, 30, 186, 6, 0.95, false)}${ring(74, 24, 128, 5, 0.7, false)}
      <g stroke="#cffff0" stroke-width="3.4" stroke-linejoin="round"><path d="M128 47C146 47 156 60 155 76C154 90 146 100 139 104L141 113C163 117 175 127 178 146L188 176C200 178 209 185 209 196C209 208 196 212 180 212H76C60 212 47 208 47 196C47 185 56 178 68 176L78 146C81 127 93 117 115 113L117 104C110 100 102 90 101 76C100 60 110 47 128 47Z" fill="#06302c"/></g>
      <path d="M95 150L86 182C98 190 112 195 128 195C144 195 158 190 170 182L161 150" fill="none" stroke="#1d6a58" stroke-width="7" stroke-linecap="round"/>
      <circle cx="128" cy="142" r="32" fill="#a9ffb4" opacity=".85" filter="url(#b8)"/><path d="M128 172C104 154 101 142 107 132C113 123 124 125 128 134C132 125 143 123 149 132C155 142 152 154 128 172Z" fill="#e9ffd9"/><path d="M128 164C112 151 110 143 113 137C117 131 124 133 128 141" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <g filter="url(#b3)" opacity=".85">${ring(92, 30, 186, 12, 0.7, true)}</g>${ring(92, 30, 186, 7, 1, true)}
      <path d="M43 128C27 96 40 58 72 44M72 44C62 41 53 44 49 52" fill="none" stroke="#d5ffdc" stroke-width="7" stroke-linecap="round" opacity=".9"/><path d="M213 128C229 96 216 58 184 44M184 44C194 41 203 44 207 52" fill="none" stroke="#d5ffdc" stroke-width="7" stroke-linecap="round" opacity=".9"/>
      ${leaf(38, 160, 32, -62)}${leaf(218, 160, 32, -118)}${star(128, 26, 17, "#fff")}${star(200, 82, 8, "#fff")}${star(58, 84, 8, "#fff")}`;
  },
  // มือใหม่ไฟแรง: กำปั้นชูกับประกายอุ่น
  vigor: () => `${ground({ dark: "#2a1202", mid: "#c07614", glow: "#fff0a6", cx: 128, cy: 112, rays: 18, rayA: 0.62 })}
    <circle cx="128" cy="116" r="78" fill="#ffe38c" opacity=".6" filter="url(#b14)"/>
    ${star(128, 108, 122, "#ffe9a0", 22.5, 0.36)}${star(128, 108, 118, "#fff8d8", 0, 0.3)}
    <g stroke="#3a1c0a" stroke-width="6.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M92 178L86 252H176L168 178Z" fill="#a3713d"/><path d="M84 196C108 206 150 206 176 196L179 222C152 232 108 232 81 222Z" fill="#e5d3a4"/>
      <path d="M73 116C70 96 78 84 92 84H166C182 84 190 96 188 116L184 158C182 180 166 192 144 192H114C92 192 78 180 76 158Z" fill="url(#skin)"/>
      <rect x="69" y="70" width="32" height="60" rx="15" fill="url(#skin)"/><rect x="98" y="61" width="32" height="66" rx="15.500" fill="url(#skin)"/><rect x="128" y="62" width="32" height="65" rx="15.500" fill="url(#skin)"/><rect x="158" y="71" width="31" height="58" rx="15" fill="url(#skin)"/>
      <path d="M70 128C70 116 80 111 92 113L138 121C152 124 156 134 152 144C148 153 139 155 129 152L112 148C108 160 98 166 88 162C76 157 70 143 70 128Z" fill="url(#skin)"/></g>
    <path d="M79 80C82 76 88 75 92 77M108 71C111 67 118 66 122 68M138 72C141 68 148 67 152 69M167 81C170 77 176 76 180 78M82 124C92 119 118 124 134 129" fill="none" stroke="#fffbe6" stroke-width="6" stroke-linecap="round"/>
    ${star(204, 54, 32, "#fff", 8, 0.22)}${star(48, 72, 18, "#fff6c8", 0)}${star(216, 128, 13, "#fff6c8")}${star(42, 150, 12, "#fff6c8")}
    <linearGradient id="skin" x1=".2" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffe9c0"/><stop offset=".45" stop-color="#f3b878"/><stop offset="1" stop-color="#b9713a"/></linearGradient>`,
  // ร่างกายแข็งแรง: หัวใจแน่นบนวงปีไม้ มีใบอ่อนงอก
  body: () => `${ground({ dark: "#25060f", mid: "#a32c3f", glow: "#ffc79c", cx: 128, cy: 128, rays: 16, rayA: 0.5 })}
    <g transform="translate(128 128)"><circle r="99" fill="#1c0a06" opacity=".6" filter="url(#b8)"/><circle r="94" fill="#4b2a13" stroke="#200f05" stroke-width="6"/><circle r="85" fill="url(#woodF)"/><g fill="none" stroke="#6b401e"><circle r="77" stroke-width="4"/><circle r="66" stroke-width="3"/><circle cx="2" r="54" stroke-width="4"/></g><path d="M-84 -20A87 87 0 0 1 -20 -84" fill="none" stroke="#fff3cd" stroke-width="7" stroke-linecap="round"/></g>
    <g transform="translate(128 128) scale(.93) translate(-128 -140)"><path d="M128 218C62 172 44 136 58 104C71 76 110 74 128 106C146 74 185 76 198 104C212 136 194 172 128 218Z" fill="#ff9a78" opacity=".75" filter="url(#b8)"/>
    <path d="M128 214C66 170 50 136 62 106C74 81 110 80 128 110C146 80 182 81 194 106C206 136 190 170 128 214Z" fill="url(#hrt)" stroke="#4a0d18" stroke-width="7" stroke-linejoin="round"/>
    <path d="M128 203C174 169 190 140 184 114C190 148 160 176 128 194C96 176 74 156 69 128C70 152 90 176 128 203Z" fill="#8e1f30" opacity=".55"/>
    <path d="M75 122C76 106 88 98 102 101" fill="none" stroke="#fff6e4" stroke-width="11" stroke-linecap="round"/><circle cx="75" cy="139" r="5.500" fill="#fff6e4"/>
    </g>${[[36, 152, 40, -100], [44, 188, 42, -62], [70, 218, 42, -34], [104, 236, 38, -8]].map(([x, y, l, a]) => leaf(x, y, l, a) + leaf(256 - x, y, l, 180 - a)).join("")}
    ${star(204, 46, 24, "#fff", 10)}${star(42, 72, 14, "#fff6d8")}
    <linearGradient id="hrt" x1=".25" y1="0" x2=".65" y2="1"><stop offset="0" stop-color="#ffc3a0"/><stop offset=".4" stop-color="#f2695c"/><stop offset="1" stop-color="#a92639"/></linearGradient>`,
  // ใจนิ่ง: หยดมานานิ่งเหนือผิวน้ำ
  calm: () => {
    const rip = (rx, ry, w, a) => `<ellipse cx="128" cy="205" rx="${rx}" ry="${ry}" fill="none" stroke="#c9ecff" stroke-width="${w}" opacity="${a}"/>`;
    return `${ground({ dark: "#060b33", mid: "#2350c4", glow: "#b4e6ff", cx: 128, cy: 118, rays: 14, rayA: 0.36 })}
      <path d="M0 200C60 186 196 186 256 200V256H0Z" fill="#0a1c55" opacity=".78"/><ellipse cx="128" cy="205" rx="92" ry="22" fill="#66c2ff" opacity=".5" filter="url(#b8)"/>${rip(108, 27, 4, 0.55)}${rip(74, 18, 5, 0.85)}${rip(40, 9, 5, 1)}
      <path d="M128 26C150 66 184 98 184 134C184 166 160 188 128 188C96 188 72 166 72 134C72 98 106 66 128 26Z" fill="#7bd0ff" opacity=".85" filter="url(#b14)"/>
      <path d="M128 26C150 66 184 98 184 134C184 166 160 188 128 188C96 188 72 166 72 134C72 98 106 66 128 26Z" fill="url(#drop)" stroke="#0a1b52" stroke-width="7" stroke-linejoin="round"/>
      <path d="M88 143C91 162 107 175 128 176C152 175 170 160 172 137C164 154 148 163 130 163C112 163 97 157 88 143Z" fill="#dff7ff" opacity=".55"/>
      <path d="M96 128C95 107 107 91 119 74" fill="none" stroke="#ffffff" stroke-width="11" stroke-linecap="round"/><circle cx="98" cy="146" r="5.600" fill="#fff"/>
      <path d="M150 128C150 116 134 113 129 124C125 135 139 142 149 137C161 131 162 114 148 106" fill="none" stroke="#f2fcff" stroke-width="6.500" stroke-linecap="round" opacity=".95"/>
      ${star(204, 70, 21, "#fff", 0)}${star(50, 96, 14, "#dff5ff")}${star(214, 142, 9, "#dff5ff")}${leaf(200, 200, 34, -12)}`;
  },
};

export const ICON_NAMES = Object.keys(ICONS);
const svg = (name) => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 256 256">${defs}<g clip-path="url(#card)">${ICONS[name]()}<rect width="256" height="256" fill="url(#vig)"/></g></svg>`;

const args = process.argv.slice(2), ship = args.includes("--ship"), dir = args.find((a) => !a.startsWith("--")) ?? "D:/upclass-tmp/novice-art/icons";
const chrome = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
mkdirSync(dir, { recursive: true });
// วาดหกภาพในหน้าเดียวที่สองเท่า แล้วตัดและย่อ (Lanczos) ให้ขอบคม
const page = `<!doctype html><style>*{margin:0}body{width:${S * 6}px;height:${S}px;display:flex;background:transparent;overflow:hidden}iframe,img{width:${S}px;height:${S}px}</style>` + ICON_NAMES.map((n) => `<img src="data:image/svg+xml;base64,${Buffer.from(svg(n)).toString("base64")}">`).join("");
writeFileSync(join(dir, "page.html"), page);
const profile = join(dir, "chrome-profile"), shot = join(dir, "all.png");
const run = spawnSync(chrome, ["--headless=new", "--mute-audio", "--disable-gpu", "--hide-scrollbars", "--no-first-run", `--user-data-dir=${profile}`, "--default-background-color=00000000", "--force-device-scale-factor=2", `--window-size=${S * 6},${S}`, `--screenshot=${shot}`, "file:///" + join(dir, "page.html").replace(/\\/g, "/")], { encoding: "utf8", timeout: 60000 });
rmSync(profile, { recursive: true, force: true });
if (run.status !== 0) throw new Error(run.stderr || "chrome failed");
const pub = fileURLToPath(new URL("../../packages/client/public/art/novice-skills/", import.meta.url));
if (ship) mkdirSync(pub, { recursive: true });
ICON_NAMES.forEach((name, i) => {
  const out = ship ? join(pub, name + ".webp") : join(dir, name + ".png");
  const codec = ship ? ["-c:v", "libwebp", "-quality", "88", "-compression_level", "6", "-pix_fmt", "yuva420p"] : [];
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", shot, "-vf", `crop=${S * 2}:${S * 2}:${i * S * 2}:0,scale=${S}:${S}:flags=lanczos`, ...codec, out], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  console.log(out);
});
