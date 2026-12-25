// (G9.100) ภาพตัวฐาน Warrior: ที่อยู่เดียวกับหน้าเกม (WORLD_ART.idle) ได้จากแคช
import { worldArtUrl } from "../art/world/assets.ts";

const root = (import.meta.env?.BASE_URL ?? "/") + "art/";
const tiles = new URL("../../../../previews/skills/live/advanced53.png", import.meta.url).href;
/** (G5.90) ภาพของหน้านี้ โหลดล่วงหน้าตอนเควสเลือกอาชีพเปิด (ภาพตัวฐานมีอยู่แล้ว · ไอคอนในสมุดมาทีหลังสุด) */
export const WARRIOR_CAREER_PICTURES = [root + "v109-jobs.png", tiles];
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
.wc-tier small{display:block;font-size:17px;font-weight:500;color:#506056}
.wc-card{position:relative;display:flex;align-items:center;gap:24px;padding-right:18px;border-radius:13px;border:2px solid #a46c45;background:#fff5df;box-shadow:0 3px #80653b33}
.wc-card:not([data-career=warrior])::before{content:"";position:absolute;width:32px;height:3px;left:-42px;background:#966832}
.wc-card:not([data-career=warrior])::after{content:"";position:absolute;left:-12px;border-left:10px solid #966832;border-block:6px solid transparent}
.wc-card:is([data-career=blade],[data-career=paladin])::before{width:13px;left:-23px}
.wc-card[data-career=warrior]::before{content:"";position:absolute;top:50%;right:-22px;width:21px;height:3px;background:#966832}
.wc-card[data-career=warrior]::after{content:"";position:absolute;top:calc(50% - 149px);right:-24px;width:3px;height:299px;background:#966832}
.wc-card:is([data-career=paladin],[data-career=royal]){border-color:#527793}
.wc-face{width:207px;height:100%;flex:none;background:#153e42;display:grid;place-items:center;border-radius:11px 0 0 11px}
.wc-face:before{content:"";width:100%;aspect-ratio:1;background:url("${root}v109-jobs.png") left top/200% 200% no-repeat;mask-image:linear-gradient(transparent,#000 7% 95%,transparent)}
[data-career=master] .wc-face:before{background-position:right top}
[data-career=paladin] .wc-face:before{background-position:left bottom}
[data-career=royal] .wc-face:before{background-position:right bottom}
[data-career=warrior] .wc-face:before{background:center/contain no-repeat url("${worldArtUrl("idle")}");mask:none}
.wc-sheet h3{font-size:32px;line-height:1.35;margin:3px 0}
.wc-bio small{font:bold 14px Georgia;letter-spacing:2px;color:#984b22}
.wc-card:is([data-career=paladin],[data-career=royal]) small{color:#17628c}
.wc-role,.wc-kind{display:inline-block;font-size:15px;background:#653424;color:#ffedd1;border-radius:24px;padding:3px 14px;margin:6px 0 9px}
:is([data-career=paladin],[data-career=royal]) .wc-role,[data-kind=active] .wc-kind{background:#155679;color:#e1f7ff}
[data-career=warrior] .wc-role,[data-kind=buff] .wc-kind{background:#286251}
.wc-sheet p{line-height:1.6}
.wc-card p{min-height:59px}
.wc-card button,.wc-filters [aria-pressed=true]{color:#312616;border:1px solid #ba8841;background:linear-gradient(#ffe7a5,#daaa54)}
.wc-card button{margin-top:9px}
.wc-card[data-career=warrior],.wc-profile{background:#153e42;color:#fff2d4;text-align:center}
.wc-card[data-career=warrior]{grid-row:2/4;flex-direction:column;padding:24px;justify-content:center}
.wc-card[data-career=warrior] .wc-face{height:auto;width:246px}
.wc-card[data-career=warrior] small,.wc-profile small{color:#efc783}
.wc-directory{display:grid;grid-template-columns:370px 1fr;height:100%;gap:22px;padding:24px}
.wc-profile,.wc-book{border:1px solid #ac8b55;border-radius:12px;overflow:hidden}
.wc-profile{padding:17px 26px}
.wc-profile .wc-face{width:268px;height:275px;margin:auto}
.wc-parent{margin:22px 0 6px;padding-top:16px;border-top:1px solid #ffffff36}
.wc-book{background:#fff8e7;display:flex;flex-direction:column}
.wc-filters{display:flex;gap:10px;padding:17px;background:#eadbb9}
.wc-entries{overflow:auto;padding:0 22px;scrollbar-color:#ad9158 #ede2c8}
.wc-ability{display:flex;align-items:center;gap:16px;padding:17px 0;border-bottom:1px solid #d9c79f}
.wc-ability b{font-size:21px;margin-right:8px}
.wc-kind{padding:1px 11px;margin:0;vertical-align:2px;background:#624681}
.wc-ability p{color:#45504a;margin-top:4px}
.wc-icon{flex:none;width:56px;height:56px;border-radius:6px;box-shadow:0 0 0 2px #322821,0 0 0 4px #c79e58,0 4px 7px #38241155;margin:4px;background:center/cover no-repeat}
.wc-advanced{background-image:url("${tiles}");background-size:600% 500%}
.wc-compact{width:94vw;height:94vh;height:94dvh;grid-template-rows:auto minmax(0,1fr) auto}
.wc-compact .wc-body{overflow:auto}
.wc-compact :is(.wc-map,.wc-directory){display:flex;flex-direction:column;padding:12px;height:auto;gap:14px}
.wc-compact :is(.wc-tier,header span){display:none}
.wc-compact .wc-card::before,.wc-compact .wc-card::after{display:none}
.wc-compact .wc-mobile-tier{display:block;font-size:14px}
.wc-compact .wc-card,.wc-compact .wc-card[data-career=warrior]{flex-direction:column;text-align:center;padding:15px;gap:10px}
.wc-compact .wc-face,.wc-compact .wc-card[data-career=warrior] .wc-face{width:172px;height:172px;border-radius:12px}
.wc-compact :is(h2,h3){font-size:21px}
.wc-compact :is(header,footer){padding:6px 12px;gap:10px}
.wc-compact footer{font-size:12px}
.wc-compact .wc-filters,.wc-compact .wc-ability{flex-wrap:wrap}
.wc-compact button{padding:6px 9px;font-size:15px}
.wc-compact header button{font-size:28px}
.wc-compact .wc-entries{overflow:visible;padding:0 13px}
.wc-compact .wc-card p{min-height:0}
.wc-compact .wc-ability>div{flex:1;min-width:130px}
.wc-compact .wc-ability b{font-size:18px}
.wc-compact .wc-ability p{font-size:15px}
.wc-compact .wc-filters{padding:10px;gap:6px}
.wc-compact .wc-profile{padding:12px}
.wc-compact .wc-parent{margin-top:10px;padding-top:8px}
@media(min-width:620px) and (max-height:600px){
  .wc-compact :is(.wc-map,.wc-directory){gap:10px;padding:8px}
  .wc-compact .wc-card,.wc-compact .wc-card[data-career=warrior],.wc-compact .wc-profile{display:grid;grid-template-columns:166px 1fr;gap:0 18px;padding:10px;text-align:left}
  .wc-compact .wc-card .wc-face,.wc-compact .wc-card[data-career=warrior] .wc-face,.wc-compact .wc-profile .wc-face{grid-area:1/1/4/2;width:166px;height:166px}
  .wc-compact .wc-mobile-tier,.wc-compact .wc-bio,.wc-compact .wc-profile>p,.wc-compact .wc-parent{grid-column:2}
  .wc-compact .wc-parent{border:none;padding:0;margin:0}
  .wc-compact .wc-card button{margin-top:4px}
  .wc-compact .wc-bio p{font-size:15px}
  .wc-compact .wc-bio h3,.wc-compact .wc-bio .wc-role{margin:0 0 4px}
  .wc-compact .wc-bio small{display:none}
  .wc-compact .wc-bio h3{display:inline;margin-right:12px}
}
`;
