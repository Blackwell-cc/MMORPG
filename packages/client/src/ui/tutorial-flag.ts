// (แชมป์ G10.19) ธงจบบทสอน A (G10.8 แบบที่เจ้าของเลือก) · เหลือหน้าจอเดียวของบทสอน
// เจ้าของ (G10-c6, coord/quest-flow-v110.md) ให้ใช้ส่วนเดิมของเกม: เป้าหมายรายขั้นอยู่ในตัวติดตามภารกิจเดิม (ArtHud.setQuests)
// คำแนะนำและ ✓ ผ่านขั้นใช้ประกาศเดิม (hud.notice) ป้ายและเครื่องหมายเหนือหัวอยู่ใน art/town/town-tags.ts
// ธง A ทำจาก CSS และปีก SVG ตาม previews/tutorial-finish (render.cjs designs.A + style.css) ไม่ใช้ JPG ทั้งจอ · ไม่รับคลิก
import { QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { el, img } from "./town-panels.ts";
import { FLAG_MS, FLAG_SUB, FLAG_TITLE } from "../logic/tutorial.ts";
import { placeTutorialFlag, type FlagBox, type FlagPlacement } from "../logic/tutorial-flag-layout.ts";

export { tutorialScale } from "../logic/tutorial-flag-layout.ts";

/** ธงจางหายช่วงท้าย (ตัวจับเวลา ไม่พึ่ง keyframe ให้ยังเห็นธงแม้แอนิเมชันหยุด) */
const FLAG_FADE_MS = 450;
const CREST = questArt(QUEST_UI.crest);

const WING = `<svg viewBox="0 0 180 86" class="tut-wing" aria-hidden="true"><defs><linearGradient id="tut-foil" x2="0" y2="1"><stop stop-color="#fffcd0"/><stop offset=".46" stop-color="#ffc351"/><stop offset=".75" stop-color="#aa5920"/><stop offset="1" stop-color="#ffdf84"/></linearGradient></defs><g stroke="#603618" stroke-width="2" fill="url(#tut-foil)" stroke-linejoin="round"><path d="M176 42Q122 19 4 10Q41 45 158 46L176 60Z"/><path d="M170 54Q95 39 44 39Q68 64 155 61L169 67Z"/><path d="M166 66Q127 57 90 64Q128 85 166 70Z"/></g><path fill="none" stroke="#fff6c3" stroke-width="2.5" d="M14 14Q105 23 154 39M53 42Q115 46 151 54M102 65Q135 63 155 67"/></svg>`;
/** ประกายรอบธง (ตำแหน่งในกรอบ 760×251 ของธง ย้ายจาก stars ของ render.cjs ที่ลบขอบซ้าย 420 บน 30) */
const STARS: ReadonlyArray<readonly [number, number, number]> = [
  [78, 118, 20], [113, 200, 14], [170, 61, 9], [238, 223, 8], [309, 27, 13], [445, 41, 10], [567, 56, 14], [633, 192, 17], [678, 128, 12], [518, 232, 8],
];

const CSS = `
.tut-flag{position:fixed;left:50%;top:var(--tut-top,calc(22px * var(--tut-s,1)));width:760px;height:251px;transform:translateX(-50%) scale(var(--tut-s,1));transform-origin:50% 0;z-index:35;pointer-events:none;text-align:center;font:600 20px/1.5 Prompt,sans-serif;animation:tut-flag .3s ease-out;transition:opacity ${FLAG_FADE_MS}ms ease-in}
.tut-flag.out{opacity:0}
@keyframes tut-flag{from{translate:0 -14px}}
.tut-flag .burst{position:absolute;left:25px;top:-95px;width:710px;height:340px;background:repeating-conic-gradient(from 12deg,#ffcf623b 0deg,transparent 9deg,transparent 18deg),radial-gradient(#ffd4496b,transparent 67%);-webkit-mask-image:radial-gradient(#000 9%,transparent 69%);mask-image:radial-gradient(#000 9%,transparent 69%)}
.tut-flag .notice{position:absolute;inset:0;filter:drop-shadow(0 3px 3px #1a100d99)}
.tut-flag .ribbon{position:absolute;top:99px;left:0;width:100%;height:105px;filter:drop-shadow(0 5px #321c0cc9)}
.tut-flag .ribbon::before,.tut-flag .ribbon::after{content:"";position:absolute;inset:0;clip-path:polygon(0 8%,20% 0,80% 0,100% 8%,94% 49%,100% 88%,74% 99%,26% 99%,0 88%,6% 49%);background:linear-gradient(#fff7b7,#b97224 35%,#ffdb74 70%,#8f511f)}
.tut-flag .ribbon::after{inset:4px 10px;background:linear-gradient(90deg,#266251,#0b2724 20%,#0b2724 80%,#266251)}
.tut-flag .ribbon>div{position:absolute;z-index:2;inset:-13px 93px 0;border-radius:50% 50% 12% 12%/14% 14% 9% 9%;background:linear-gradient(100deg,#092f2a,#215848,#0a302b);border:3px solid #ffda7a;box-shadow:inset 0 0 0 3px #85501a,inset 0 0 0 5px #bc9c51,0 3px 0 #5c3319;display:grid;place-items:center}
.tut-flag h1{margin:0;font-size:53px;font-weight:600;color:#ffe8a0;text-shadow:0 3px 0 #6e3912,0 5px 0 #13221c,0 0 16px #ffc43952;transform:translateY(5px);white-space:nowrap}
.tut-flag h1::before,.tut-flag h1::after{content:"";display:inline-block;width:13px;height:13px;background:#efc264;transform:rotate(45deg);margin:0 32px 12px;box-shadow:0 0 14px #f8de80}
.tut-flag .medallion{position:relative;z-index:4;display:flex;justify-content:center;align-items:center}
.tut-flag .medallion img{width:122px;filter:drop-shadow(0 3px 2px #3b2417)}
.tut-flag .tut-wing{width:149px;margin:0 -18px 0 0}
.tut-flag .tut-wing:last-child{transform:scaleX(-1);margin:0 0 0 -18px}
.tut-flag .sub{position:absolute;top:212px;left:110px;width:540px;display:flex;justify-content:center;align-items:center;gap:18px;color:#fff5d6;font-size:24px;text-shadow:0 2px 2px #211707,0 0 6px #090804;-webkit-text-stroke:4px #271d12;paint-order:stroke fill;white-space:nowrap}
.tut-flag .sub::before,.tut-flag .sub::after{content:"";height:2px;flex:1;background:linear-gradient(90deg,transparent,#ffe6a0)}
.tut-flag .sub::after{transform:scaleX(-1)}
.tut-flag .glint{position:absolute;width:88%;top:199px;left:6%;z-index:3;height:3px;background:linear-gradient(90deg,transparent,#ffd558,#fffadc,#ffd558,transparent);filter:drop-shadow(0 0 5px #ffbb20)}
.tut-flag .star{position:absolute;background:linear-gradient(90deg,#ffa515,#fffeda,#ffbf27);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}
.tut-flag[hidden]{display:none}
@media (prefers-reduced-motion: reduce){.tut-flag{animation:none;transition:none}}
`;

let styled = false;
function ensureStyle(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement("style");
  s.dataset.owner = "tutorial-screen";
  s.textContent = CSS;
  document.head.append(s);
}

export class TutorialFlagView {
  private flag?: HTMLElement;
  private flagTimer?: ReturnType<typeof setTimeout>;
  private placement?: FlagPlacement;
  flagShows = 0;

  /**
   * headSlot (G10.50) = กล่อง LEVEL UP เหนือหัวเรา (CSS px บนหน้าต่าง) ให้ธงยก/ย่อหลบ
   * วางครั้งเดียวตอนแสดงและตอนเปลี่ยนขนาดจอ ธงไม่ขยับตามตัวละครระหว่าง 3 วินาที
   */
  constructor(private readonly host: HTMLElement, private readonly headSlot?: () => FlagBox | undefined) {
    ensureStyle();
  }

  get showing(): boolean {
    return !!this.flag;
  }

  /** (G10.50) กรอบธงบนหน้าต่าง (CSS px) ระหว่างแสดง ให้ป้ายในโลกหลบ */
  box(): FlagBox | undefined {
    return this.flag ? this.placement?.box : undefined;
  }

  resize(w: number, h: number): void {
    if (this.flag) this.place(this.flag, w, h);
  }

  private place(f: HTMLElement, w: number, h: number): void {
    const slot = this.headSlot?.();
    this.placement = placeTutorialFlag(w, h, slot ? [slot] : []);
    f.style.setProperty("--tut-s", String(this.placement.scale));
    f.style.setProperty("--tut-top", `${this.placement.top}px`);
  }

  /** แสดงครั้งเดียวต่อการเรียก ไม่รับคลิก หายเองหลัง FLAG_MS */
  show(): void {
    this.hide();
    const f = el("div", "tut-flag", this.host);
    f.setAttribute("role", "status");
    f.setAttribute("aria-live", "polite");
    this.place(f, window.innerWidth, window.innerHeight);
    el("div", "burst", f);
    const notice = el("div", "notice", f);
    const ribbon = el("div", "ribbon", notice);
    el("h1", "", el("div", "", ribbon)).textContent = FLAG_TITLE;
    const medal = el("div", "medallion", notice);
    medal.innerHTML = WING;
    img(CREST, "", medal);
    medal.insertAdjacentHTML("beforeend", WING);
    el("div", "sub", notice).textContent = FLAG_SUB;
    el("i", "glint", notice);
    for (const [x, y, w] of STARS) {
      const s = el("i", "star", f);
      s.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${w * 1.5}px`;
    }
    this.flag = f;
    this.flagShows += 1;
    this.flagTimer = setTimeout(() => {
      f.classList.add("out");
      this.flagTimer = setTimeout(() => this.hide(), FLAG_FADE_MS);
    }, FLAG_MS - FLAG_FADE_MS);
  }

  private hide(): void {
    if (this.flagTimer) clearTimeout(this.flagTimer);
    this.flagTimer = undefined;
    this.flag?.remove();
    this.flag = undefined;
    this.placement = undefined;
  }

  read(): { flag: boolean; flagShows: number; flagClickable: boolean; flagPlace?: FlagPlacement } {
    return {
      flag: !!this.flag, flagShows: this.flagShows,
      flagClickable: this.flag ? getComputedStyle(this.flag).pointerEvents !== "none" : false,
      ...(this.flag && this.placement ? { flagPlace: this.placement } : {}),
    };
  }

  destroy(): void {
    this.hide();
  }
}
