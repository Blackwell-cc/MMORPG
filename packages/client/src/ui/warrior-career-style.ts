// (G9.100) ภาพตัวฐาน Warrior: ที่อยู่เดียวกับหน้าเกม (WORLD_ART.idle) ได้จากแคช
import { worldArtUrl } from "../art/world/assets.ts";

const root = (import.meta.env?.BASE_URL ?? "/") + "art/";
const standards = root + "warrior-career/wolf-lion-scenes.webp";
export const warriorPortraits = {
  berserker: root + "warrior-career/berserker.webp",
  fenrir: root + "warrior-career/fenrir-king.webp",
  lionKnight: root + "warrior-career/lion-knight.webp",
  marshal: root + "warrior-career/lionheart-marshal.webp",
};
const rampart = root + "warrior-career/rampart.webp";
const warriorIIIcons = new URL("../../../../previews/warrior-ii-board/icons.png", import.meta.url).href;
const tiles = new URL("../../../../previews/skills/live/advanced53.png", import.meta.url).href;
/** (G5.90) ภาพของหน้านี้ โหลดล่วงหน้าตอนเควสเลือกอาชีพเปิด (ภาพตัวฐานมีอยู่แล้ว · ไอคอนในสมุดมาทีหลังสุด) */
export const WARRIOR_CAREER_PICTURES = { covers: [...Object.values(warriorPortraits), rampart, standards], advanced: tiles };
export const careerStyle = `
.wc-dialog{pointer-events:auto;max-width:98vw;max-height:98vh;padding:0;border:2px solid #d7ac61;border-radius:16px 7px;outline:4px solid #15211d;background:#f6eacf;color:#223837;font:inherit;box-shadow:0 12px 38px #0008;overscroll-behavior:contain}
.wc-dialog::backdrop{background:#081b20a3}
.wc-sheet{width:1496px;font-size:17px;line-height:1.5;display:grid;grid-template-rows:82px 720px 70px}
.wc-sheet :is(h2,h3,p){margin:0;color:inherit}
.wc-sheet :is(header,footer){display:flex;align-items:center;gap:22px;padding:0 28px;color:#fff2d4;background:linear-gradient(#26574e,#153d38);border-bottom:1px solid #b99453}
.wc-sheet h2{font-size:30px}
.wc-sheet header span{border-left:1px solid #ffffff45;padding-left:24px}
.wc-sheet button{line-height:1.45;font-family:inherit;font-size:17px;font-weight:600;cursor:pointer;color:#fff3d1;border:1px solid #b99757;box-shadow:inset 0 0 0 2px #ffe6a629,0 2px 1px #100e0c44;background:#184943;border-radius:8px;min-height:44px;padding:6px 20px;white-space:nowrap}
.wc-sheet button:hover:enabled{filter:brightness(1.1)}
.wc-sheet button:active:enabled{transform:translateY(1px)}
.wc-sheet button:disabled{opacity:.6;cursor:default}
.wc-dialog .wc-sheet button:focus-visible{outline:3px solid #289f9a;outline-offset:2px}
.wc-sheet :is(header,footer) button,.wc-ability button{margin-left:auto}
.wc-sheet header button{font:32px Arial;border:none;background:none;box-shadow:none;padding:0;width:44px}
.wc-sheet footer{background:#11282b;color:#c2d7ce;font-size:16px;border-top:1px solid #a78755;border-bottom:none}
.wc-choose-text{flex:1;min-width:0;display:flex;flex-direction:column}
.wc-choose-text small{font-size:16px;color:#f2d48a}
.wc-choose{display:none;gap:12px}
.wc-choosing .wc-choose{display:flex}
.wc-sheet .wc-choose button{margin-left:0}
.wc-sheet .wc-choose button.cp-go{color:#312616;border:1px solid #ba8841;background:linear-gradient(#ffe7a5,#daaa54)}
.wc-choosing footer>button{margin-left:0}
.wc-choosing .wc-choose-text span{color:#fff2d4;font-weight:600}
.wc-compact.wc-choosing footer{flex-wrap:wrap}
.wc-compact .wc-choose-text small{font-size:12px}
.wc-map{position:relative;display:grid;grid-template-columns:300px 1fr 1fr;grid-template-rows:74px 278px 278px;gap:18px 40px;padding:21px 27px 29px}
.wc-mobile-tier{display:none}
.wc-tier{text-align:center;border-bottom:2px solid #b59560;font-size:24px;font-weight:bold}
/* (G5.118) ป้าย "ยังไม่เปิดให้เล่น" · กุญแจภาพเดิมของ HUD (V95) · แถบทับขอบบนของภาพ ไม่บังหน้าตัวละคร ไม่ขวางการกด */
.wc-lock{color:#ffe7ad;font-weight:600;line-height:1.35;white-space:nowrap}
.wc-lock::before{content:"";display:inline-block;width:1.15em;height:1.15em;margin-right:.35em;vertical-align:-.2em;background:url("${root}v95/lock.png") center/contain no-repeat}
.ac-cover>.wc-lock{position:absolute;z-index:2;inset:0 0 auto;padding:5px 2px;font-size:15px;text-align:center;background:#1b2c2be6;border-bottom:1px solid #d7ac61;pointer-events:none}
.wc-tier .wc-lock{display:inline-block;margin-left:14px;padding:1px 14px 1px 10px;border:1px solid #d7ac61;border-radius:20px;background:#24443f;font-size:16px;vertical-align:3px}
.wc-lock-line{display:block;width:fit-content;max-width:100%;margin:12px 0;padding:7px 14px;border:1px solid #d7ac61;border-radius:9px;background:#24443f;font-size:17px;white-space:normal}
.wc-profile .wc-lock-line{margin:8px auto;font-size:15px}
.wc-compact .ac-cover>.wc-lock{padding:3px 0;font-size:11px}
/* จอนอนเล็ก: ภาพในการ์ดแคบกว่าข้อความ ป้ายย้ายไปต่อท้ายคำว่า "คลาส 2" */
.wc-mobile-tier .wc-lock{display:none}
@media(min-width:701px){.wc-compact .ac-card>.ac-cover>.wc-lock{display:none}.wc-compact .wc-mobile-tier .wc-lock{display:inline-block;margin-left:6px;padding:1px 8px 1px 5px;border:1px solid #d7ac61;border-radius:12px;background:#24443f;font-size:11.5px}}
.wc-compact .wc-lock-line{margin:7px 0;padding:5px 9px;font-size:13px}
.wc-compact .wc-profile .wc-lock-line{margin:7px auto;align-self:start}
@media(min-width:620px) and (max-height:600px){.wc-compact .wc-profile .wc-lock-line{margin:4px 0}}
.wc-card,.wc-profile{--ink:#175549;--edge:#789454}
:is(.wc-card,.wc-profile):is([data-career=berserker],[data-career=fenrir]){--ink:#90352c;--edge:#b76447}
:is(.wc-card,.wc-profile):is([data-career=lionKnight],[data-career=marshal]){--ink:#154884;--edge:#5883bb}
:is(.wc-card,.wc-profile)>.ac-cover{background-image:url("${standards}");--wash:#fff0d591}
[data-career=warrior]>.ac-cover{background-image:url("${rampart}");background-size:cover;background-position:center top;--wash:#ffefdca1}
[data-career=fenrir]>.ac-cover{background-position:99.75% .25%;--wash:#ffe3ca89}
[data-career=lionKnight]>.ac-cover{background-position:.25% 99.75%;--wash:#e9f2ff80}
[data-career=marshal]>.ac-cover{background-position:99.75% 99.75%;--wash:#fff2d868}
[data-career=warrior] .wc-face{position:absolute;height:87.5%;aspect-ratio:1;left:50%;bottom:-2.8%;transform:translateX(-50%);background:center/contain no-repeat url("${worldArtUrl("idle")}")}
.ac-cover .wc-hero{width:98%;height:78%;left:1%;bottom:5%;object-fit:contain;object-position:center bottom}
[data-career=marshal] .wc-hero{bottom:1%}
.wc-map .wc-card:not([data-tier="1"])>.ac-cover{width:54%;aspect-ratio:auto}
.wc-card:not([data-tier="1"]) .ac-label{padding-inline:9px}
.wc-card .ac-label strong{overflow-wrap:anywhere}
/* Keep each scene inside its atlas cell and start the skyline below the lock bar. */
:is(.wc-card,.wc-profile):not([data-career=warrior])>.ac-cover{
  --lock-space:30px;
  background-size:201% calc(201% - 2 * var(--lock-space));
  background-position-y:calc(.25% + var(--lock-space));
}
:is(.wc-card,.wc-profile):is([data-career=lionKnight],[data-career=marshal])>.ac-cover{background-position-y:99.75%}
.wc-compact :is(.wc-card,.wc-profile):not([data-career=warrior])>.ac-cover{--lock-space:21px}
@media(min-width:701px){.wc-compact .wc-map .wc-card:not([data-tier="1"])>.ac-cover{--lock-space:0px}}
.wc-profile:not([data-career=warrior])>.ac-cover{width:100%;aspect-ratio:1.2}
@media(min-width:701px){
  .wc-compact .wc-map .wc-card:not([data-tier="1"])>.ac-cover{width:47%;height:100%}
  .wc-compact .wc-card:not([data-tier="1"]) .ac-label{padding:4px}
  .wc-compact .wc-profile:not([data-career=warrior])>.ac-cover{width:158px}
}
@media(max-width:700px){
  .wc-compact .wc-map .wc-card:not([data-tier="1"])>.ac-cover{width:100%;aspect-ratio:1}
  .wc-compact .wc-card:not([data-tier="1"]) .ac-label{padding:6px 2px}
}
.wc-sheet h3{font-size:32px;line-height:1.35;margin:3px 0}
.wc-bio small{font:bold 14px Georgia;letter-spacing:2px;color:#984b22}
.wc-profile:is([data-career=lionKnight],[data-career=marshal]) small{color:#17628c}
.wc-role,.wc-kind{display:inline-block;font-size:15px;background:#653424;color:#ffedd1;border-radius:24px;padding:3px 14px;margin:6px 0 9px}
:is([data-career=lionKnight],[data-career=marshal]) .wc-role,[data-kind=active] .wc-kind{background:#155679;color:#e1f7ff}
[data-career=warrior] .wc-role,[data-kind=buff] .wc-kind{background:#286251}
.wc-sheet p{line-height:1.6}
.wc-filters [aria-pressed=true]{color:#312616;border:1px solid #ba8841;background:linear-gradient(#ffe7a5,#daaa54)}
.wc-directory{display:grid;grid-template-columns:370px 1fr;height:100%;gap:22px;padding:24px}
.wc-profile,.wc-book{border:1px solid #ac8b55;border-radius:12px;overflow:hidden}
.wc-profile{padding:0 20px 12px;text-align:center;background:var(--paper);color:var(--ink);border-color:var(--edge)}
.wc-profile>.ac-cover{width:258px;margin:auto}
.wc-parent{margin:12px 0 4px;padding-top:10px;border-top:1px solid #a7875566}
.wc-book{background:#fff8e7;display:flex;flex-direction:column}
.wc-filters{display:flex;gap:10px;padding:17px;background:#eadbb9}
.wc-entries{overflow:auto;padding:0 22px;scrollbar-color:#ad9158 #ede2c8}
.wc-ability{display:flex;align-items:center;gap:16px;padding:17px 0;border-bottom:1px solid #d9c79f}
.wc-ability b{font-size:21px;margin-right:8px}
.wc-kind{padding:1px 11px;margin:0;vertical-align:2px;background:#624681}
.wc-ability p{color:#45504a;margin-top:4px}
.wc-icon{flex:none;width:56px;height:56px;border-radius:6px;box-shadow:0 0 0 2px #322821,0 0 0 4px #c79e58,0 4px 7px #38241155;margin:4px;background:center/cover no-repeat}
.wc-warrior-ii{background-image:url("${warriorIIIcons}");background-size:400% 400%}
.wc-requirement{display:block;font-size:16px;color:#594326;font-weight:600;margin-top:6px}
.wc-compact .wc-requirement{font-size:13px;margin-top:2px}
.wc-sheet .wc-continuous{font-size:15px;color:#674b2f}
.wc-advanced{background-image:url("${tiles}");background-size:600% 500%}
.wc-compact{width:94vw;height:94vh;height:94dvh;grid-template-rows:auto minmax(0,1fr) auto}
.wc-compact .wc-body{overflow:auto}
.wc-compact :is(.wc-map,.wc-directory){display:flex;flex-direction:column;padding:12px;height:auto;gap:14px}
.wc-compact :is(.wc-tier,header span){display:none}
.wc-compact .wc-mobile-tier{display:block;font-size:14px}
.wc-compact :is(h2,h3){font-size:21px}
.wc-compact :is(header,footer){padding:6px 12px;gap:10px}
.wc-compact footer{font-size:12px}
.wc-compact .wc-filters,.wc-compact .wc-ability{flex-wrap:wrap}
.wc-compact button{padding:6px 9px;font-size:15px}
.wc-compact header button{font-size:28px}
.wc-compact .wc-entries{overflow:visible;padding:0 13px}
.wc-compact .wc-ability>div{flex:1;min-width:130px}
.wc-compact .wc-ability b{font-size:18px}
.wc-compact .wc-ability p{font-size:15px}
.wc-compact .wc-filters{padding:10px;gap:6px}
.wc-compact .wc-profile{padding:12px}
.wc-compact .wc-profile>.ac-cover{width:min(185px,100%)}
.wc-compact .wc-parent{margin-top:10px;padding-top:8px}
@media(min-width:620px) and (max-height:600px){
  .wc-compact :is(.wc-map,.wc-directory){gap:10px;padding:8px}
  .wc-compact .wc-profile{display:grid;grid-template-columns:166px 1fr;gap:0 18px;padding:10px;text-align:left}
  .wc-compact .wc-profile>.ac-cover{grid-area:1/1/4/2;width:150px}
  .wc-compact .wc-bio,.wc-compact .wc-profile>p,.wc-compact .wc-parent{grid-column:2}
  .wc-compact .wc-parent{border:none;padding:0;margin:0}
  .wc-compact .wc-bio p{font-size:15px}
  .wc-compact .wc-bio h3,.wc-compact .wc-bio .wc-role{margin:0 0 4px}
  .wc-compact .wc-bio small{display:none}
  .wc-compact .wc-bio h3{display:inline;margin-right:12px}
}
`;
