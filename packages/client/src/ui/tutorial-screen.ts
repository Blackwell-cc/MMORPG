// (แชมป์ G10.17) หน้าจอบทสอน V109b: ตัวติดตามในราง HUD การ์ดคำแนะนำด้านล่าง และธงจบ A
// ภาพที่ใช้มีในเกมแล้วทั้งหมด (ภาพผู้พูด V81 ตรากิลด์ V71 ไอคอนไอเทม V93 สไลม์ V62) ไม่คัดลอกภาพใหม่
// ธง A ทำจาก CSS และปีก SVG ตาม previews/tutorial-finish (render.cjs designs.A + style.css) ไม่ใช้ JPG ทั้งจอ
// ไม่รับคลิกที่ธง · ปุ่มทุกปุ่มกันคลิกไม่ให้ทะลุไปเป็นการโจมตีในเกม
import { QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { itemIcon } from "./item-icon.ts";
import { el, img, keepFromGame } from "./town-panels.ts";
import { FLAG_MS, FLAG_SUB, FLAG_TITLE, TUTORIAL_TEXT, type TrackerView, type TutorialArt } from "../logic/tutorial.ts";
import type { TutorialStepId } from "../net/tutorial-protocol.ts";

/** ธงจางหายช่วงท้าย (ตัวจับเวลา ไม่พึ่ง keyframe ให้ยังเห็นธงแม้แอนิเมชันหยุด) */
const FLAG_FADE_MS = 450;

const BASE = `${import.meta.env?.BASE_URL ?? "/"}art/`;
const ART = {
  portrait: (npc: string) => `${BASE}v81/npc/portraits/${npc}.webp`,
  crest: questArt(QUEST_UI.crest),
  notice: questArt(QUEST_UI.notice),
  slime: `${BASE}v62/slime/slime.png`,
} as const;

/** ชื่อบนหัวตัวติดตามก่อนรู้ขั้น (ชื่อภารกิจเดิมของ G10.1) · พอรู้ขั้นแล้วใช้หัวกลุ่มของ V109c (view.heading) */
const TRACKER_HEAD = "ก้าวแรกของนักผจญภัย";
/** "✓ ชื่อขั้น n/n" เหนือตัวผู้เล่น (V109c) แสดงนานเท่าไร */
const DONE_MS = 1900;
const DONE_FADE_MS = 350;

const WING = `<svg viewBox="0 0 180 86" class="tut-wing" aria-hidden="true"><defs><linearGradient id="tut-foil" x2="0" y2="1"><stop stop-color="#fffcd0"/><stop offset=".46" stop-color="#ffc351"/><stop offset=".75" stop-color="#aa5920"/><stop offset="1" stop-color="#ffdf84"/></linearGradient></defs><g stroke="#603618" stroke-width="2" fill="url(#tut-foil)" stroke-linejoin="round"><path d="M176 42Q122 19 4 10Q41 45 158 46L176 60Z"/><path d="M170 54Q95 39 44 39Q68 64 155 61L169 67Z"/><path d="M166 66Q127 57 90 64Q128 85 166 70Z"/></g><path fill="none" stroke="#fff6c3" stroke-width="2.5" d="M14 14Q105 23 154 39M53 42Q115 46 151 54M102 65Q135 63 155 67"/></svg>`;
/** ประกายรอบธง (ตำแหน่งในกรอบ 760×251 ของธง ย้ายจาก stars ของ render.cjs ที่ลบขอบซ้าย 420 บน 30) */
const STARS: ReadonlyArray<readonly [number, number, number]> = [
  [78, 118, 20], [113, 200, 14], [170, 61, 9], [238, 223, 8], [309, 27, 13], [445, 41, 10], [567, 56, 14], [633, 192, 17], [678, 128, 12], [518, 232, 8],
];

const CSS = `
.tut-track{position:relative;isolation:isolate;display:grid;gap:5px;padding:9px 15px 11px;font:500 14px/1.35 Prompt,Tahoma,sans-serif;color:#39291f;pointer-events:auto;filter:drop-shadow(0 4px 5px #11282266)}
.tut-track::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(#fff8e4,#f6e7c3);border:2px solid #6b4423;border-radius:10px;box-shadow:inset 0 0 0 2px #e9c983}
.tut-head{display:flex;align-items:center;gap:7px;font-weight:600;font-size:16px;color:#164239;white-space:nowrap}
.tut-head img{width:23px;height:23px}
.tut-head span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.tut-fold{border:0;background:none;font:600 18px/1 Prompt,sans-serif;color:#164239;cursor:pointer;padding:0 2px}
.tut-row{display:grid;grid-template-columns:40px 1fr auto;align-items:center;gap:8px}
.tut-row .tut-icon{width:40px;height:40px;display:grid;place-items:center}
.tut-row .tut-icon img{max-width:40px;max-height:40px;object-fit:contain}
.tut-title{font-weight:600;font-size:15px;color:#2b2016;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tut-place{font-size:12px;color:#6c5537;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tut-count{font-weight:600;font-size:15px;color:#164239;white-space:nowrap}
.tut-foot{display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px}
.tut-bar{height:8px;border-radius:4px;background:#3b2d22;box-shadow:inset 0 1px 2px #0008;overflow:hidden}
.tut-bar i{display:block;height:100%;background:linear-gradient(#ffe48a,#d99a2c);border-radius:4px;transition:width .3s}
.tut-go{min-width:74px;height:30px;padding:0 12px;border:2px solid #0d3b31;border-radius:7px;background:linear-gradient(#2f7a63,#18503f);color:#fff3cf;font:600 14px/1 Prompt,sans-serif;cursor:pointer;box-shadow:inset 0 0 0 1px #8fd1b2,0 2px 0 #0b2a22}
.tut-go:hover{filter:brightness(1.1)}
.tut-go:focus-visible,.tut-fold:focus-visible,.tut-x:focus-visible{outline:3px solid #fff2ad;outline-offset:2px}
.tut-go.walking{background:linear-gradient(#a8743a,#7a4f23);border-color:#4a2c12}
.tut-track.folded .tut-row,.tut-track.folded .tut-foot{display:none}
.tut-card{position:fixed;left:50%;bottom:calc(150px * var(--tut-s,1));transform:translateX(-50%) scale(var(--tut-s,1));transform-origin:50% 100%;z-index:30;width:500px;height:122px;display:grid;grid-template-columns:136px 1fr;border:3px solid #4b2f1a;border-radius:14px;background:linear-gradient(100deg,#fde6ab,#fff4da 60%,#ffecc7);box-shadow:0 0 0 2px #e9c27a,0 0 0 4px #183028,0 8px 18px #0008;font:500 15px/1.45 Prompt,Tahoma,sans-serif;color:#382914;pointer-events:auto;overflow:hidden;animation:tut-in .25s ease-out}
.tut-card[hidden],.tut-track[hidden],.tut-flag[hidden]{display:none}
.tut-card .tut-art{position:relative;background:linear-gradient(#2c6b55,#123e33);display:grid;place-items:end center;overflow:hidden}
.tut-card .tut-art img{max-width:136px;max-height:122px;object-fit:contain;object-position:50% 100%}
.tut-card .tut-art img.icon{max-width:72px;max-height:72px;align-self:center}
.tut-card .tut-body{padding:12px 34px 10px 16px;display:grid;align-content:center;gap:1px;min-width:0}
.tut-speaker{font-size:13px;font-weight:600;color:#1d5a49}
.tut-say{font-size:18px;font-weight:600;color:#2b1e10}
.tut-hint{font-size:14px;color:#5a4630}
.tut-x{position:absolute;top:6px;right:8px;width:24px;height:24px;border:0;background:none;font:600 18px/1 Prompt,sans-serif;color:#5a3d22;cursor:pointer}
@keyframes tut-in{from{translate:0 12px}}
.tut-flag{position:fixed;left:50%;top:calc(22px * var(--tut-s,1));width:760px;height:251px;transform:translateX(-50%) scale(var(--tut-s,1));transform-origin:50% 0;z-index:35;pointer-events:none;text-align:center;font:600 20px/1.5 Prompt,sans-serif;animation:tut-flag .3s ease-out;transition:opacity ${FLAG_FADE_MS}ms ease-in}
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
.tut-done{position:fixed;left:50%;top:calc(50% - 250px * var(--tut-s,1));transform:translateX(-50%) scale(var(--tut-s,1));transform-origin:50% 0;z-index:34;pointer-events:none;display:grid;gap:7px;min-width:236px;padding:10px 22px 12px;border-radius:9px;background:linear-gradient(#174a3b,#0f3229);border:2px solid #d8b76a;box-shadow:0 0 0 2px #2b1c0d,0 5px 9px #0d1d1888;color:#fff2c8;font:600 19px/1.3 Prompt,Tahoma,sans-serif;white-space:nowrap;animation:tut-done .25s ease-out;transition:opacity ${DONE_FADE_MS}ms ease-in}
.tut-done.out{opacity:0}
.tut-done b{color:#9ff0b2;margin-right:8px}
.tut-done span{margin-left:16px}
.tut-done i{display:block;height:7px;border-radius:4px;background:linear-gradient(#ffe48a,#e0a531);box-shadow:0 0 0 2px #2b1c0d}
@keyframes tut-done{from{translate:0 10px}}
@media (prefers-reduced-motion: reduce){.tut-card,.tut-flag,.tut-done{animation:none;transition:none}}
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

function artNode(art: TutorialArt, parent: HTMLElement, size: number, big: boolean): void {
  switch (art.kind) {
    case "portrait":
      img(ART.portrait(art.npc), "", parent);
      return;
    case "crest":
      img(ART.crest, big ? "icon" : "", parent);
      return;
    case "slime":
      img(ART.slime, big ? "icon" : "", parent);
      return;
    case "item":
      itemIcon(art.itemTypeId, parent, size, big ? "icon" : "");
      return;
  }
}

export interface TutorialScreenHooks {
  /** กดนำทาง · คืน false ถ้าเดินไปเองไม่ได้ (ยังไม่มีระบบเดินอัตโนมัติ หรือไม่มีจุดหมาย) */
  onNavigate(): void;
  /** กดหยุดเดิน */
  onStopWalk(): void;
  /** ขั้นสวมดาบ: ปุ่มเปิดกระเป๋า */
  onOpenBag(): void;
}

/** ขนาดตามจอ: ออกแบบที่ 1600×900 เหมือน G10.8 จอเล็กลดลงแต่ไม่ต่ำกว่า 0.62 */
export function tutorialScale(w: number, h: number): number {
  return Math.max(0.62, Math.min(1.25, Math.min(w / 1600, h / 900)));
}

export class TutorialScreen {
  private readonly track: HTMLDivElement;
  private readonly trackIcon: HTMLDivElement;
  private readonly trackTitle: HTMLDivElement;
  private readonly trackPlace: HTMLDivElement;
  private readonly trackCount: HTMLSpanElement;
  private readonly trackBar: HTMLElement;
  private readonly goBtn: HTMLButtonElement;
  private readonly foldBtn: HTMLButtonElement;
  private readonly card: HTMLElement;
  private readonly cardArt: HTMLDivElement;
  private readonly cardSpeaker: HTMLDivElement;
  private readonly cardSay: HTMLDivElement;
  private readonly cardHint: HTMLDivElement;
  private readonly trackHead: HTMLSpanElement;
  private done?: HTMLElement;
  private doneTimer?: ReturnType<typeof setTimeout>;
  private readonly flagHost: HTMLElement;
  private flag?: HTMLElement;
  private flagTimer?: ReturnType<typeof setTimeout>;
  private view?: TrackerView;
  private viewKey = "";
  private navAvailable = false;
  private walking = false;
  private cardStep?: TutorialStepId;
  flagShows = 0;

  constructor(rail: HTMLElement, overlayHost: HTMLElement, private readonly hooks: TutorialScreenHooks) {
    ensureStyle();
    // ตัวติดตาม: แทรกใต้มินิแมปในรางขวา (ตำแหน่งเดียวกับตัวติดตามภารกิจ V71)
    this.track = el("div", "tut-track", rail);
    this.track.hidden = true;
    this.track.setAttribute("role", "region");
    this.track.setAttribute("aria-label", TRACKER_HEAD);
    keepFromGame(this.track);
    this.track.addEventListener("mousedown", (e) => e.preventDefault());
    const head = el("div", "tut-head", this.track);
    img(ART.notice, "", head);
    this.trackHead = el("span", "", head);
    this.trackHead.textContent = TRACKER_HEAD;
    this.foldBtn = el("button", "tut-fold", head);
    this.foldBtn.type = "button";
    this.foldBtn.textContent = "−";
    this.foldBtn.setAttribute("aria-label", "ย่อหรือขยายภารกิจ");
    this.foldBtn.addEventListener("click", () => this.fold(!this.track.classList.contains("folded")));
    const row = el("div", "tut-row", this.track);
    this.trackIcon = el("div", "tut-icon", row);
    const text = el("div", "", row);
    this.trackTitle = el("div", "tut-title", text);
    this.trackPlace = el("div", "tut-place", text);
    this.trackCount = el("span", "tut-count", row);
    const foot = el("div", "tut-foot", this.track);
    this.trackBar = el("i", "", el("div", "tut-bar", foot));
    this.goBtn = el("button", "tut-go", foot);
    this.goBtn.type = "button";
    this.goBtn.addEventListener("click", () => this.pressGo());

    // การ์ดคำแนะนำ: กลางล่างเหนือช่องลัด ปิดด้วย × ได้ ไม่บังการเล่น
    this.card = el("section", "tut-card", overlayHost);
    this.card.hidden = true;
    this.card.setAttribute("role", "status");
    this.card.setAttribute("aria-live", "polite");
    keepFromGame(this.card);
    this.cardArt = el("div", "tut-art", this.card);
    const body = el("div", "tut-body", this.card);
    this.cardSpeaker = el("div", "tut-speaker", body);
    this.cardSay = el("div", "tut-say", body);
    this.cardHint = el("div", "tut-hint", body);
    const x = el("button", "tut-x", this.card);
    x.type = "button";
    x.textContent = "×";
    x.setAttribute("aria-label", "ปิดคำแนะนำ");
    x.addEventListener("click", () => this.closeCard());
    this.flagHost = overlayHost;
    this.resize(window.innerWidth, window.innerHeight);
  }

  get flagShowing(): boolean {
    return !!this.flag;
  }

  resize(w: number, h: number): void {
    const s = String(tutorialScale(w, h));
    this.card.style.setProperty("--tut-s", s);
    this.flag?.style.setProperty("--tut-s", s);
    this.done?.style.setProperty("--tut-s", s);
  }

  /** ตัวติดตาม: undefined = ซ่อน (ไม่มีบทสอน หรือจบแล้ว) */
  setTracker(view: TrackerView | undefined, navAvailable: boolean): void {
    this.navAvailable = navAvailable;
    const key = view ? `${view.step}|${view.progress}|${view.goal}|${navAvailable}|${this.walking}` : "";
    if (key === this.viewKey) return;
    const stepChanged = view?.step !== this.view?.step;
    this.viewKey = key;
    this.view = view;
    if (!view) {
      this.track.hidden = true;
      return;
    }
    if (stepChanged) {
      this.trackIcon.replaceChildren();
      artNode(view.art, this.trackIcon, 40, false);
      this.trackHead.textContent = view.heading;
      this.track.setAttribute("aria-label", view.heading);
      this.trackTitle.textContent = view.title;
      this.trackPlace.textContent = view.place;
    }
    // V109c: นับเป้าหมายของขั้นปัจจุบันเสมอ (ขั้นครั้งเดียว = 0 / 1) ตัวเลขจากเซิร์ฟเวอร์
    this.trackCount.textContent = `${view.progress} / ${view.goal}`;
    this.trackBar.style.width = `${Math.round(view.fill * 1000) / 10}%`;
    this.renderGo();
    this.track.hidden = false;
  }

  setWalking(walking: boolean): void {
    if (walking === this.walking) return;
    this.walking = walking;
    this.viewKey = "";
    if (this.view) this.setTracker(this.view, this.navAvailable);
  }

  private renderGo(): void {
    const v = this.view;
    const bagStep = v?.target?.kind === "bag";
    // เดินได้เมื่อมีระบบเดินอัตโนมัติและเซิร์ฟเวอร์ให้จุดหมาย
    const show = bagStep || (this.navAvailable && !!v?.target);
    this.goBtn.hidden = !show;
    this.goBtn.classList.toggle("walking", this.walking && !bagStep);
    this.goBtn.textContent = bagStep ? "กระเป๋า" : this.walking ? "หยุด" : "นำทาง";
  }

  private pressGo(): void {
    const v = this.view;
    if (!v) return;
    if (v.target?.kind === "bag") return this.hooks.onOpenBag();
    if (this.walking) return this.hooks.onStopWalk();
    this.hooks.onNavigate();
  }

  private fold(folded: boolean): void {
    this.track.classList.toggle("folded", folded);
    this.foldBtn.textContent = folded ? "+" : "−";
  }

  showCard(step: TutorialStepId): void {
    const t = TUTORIAL_TEXT[step];
    this.cardStep = step;
    this.cardArt.replaceChildren();
    artNode(t.art, this.cardArt, 72, t.art.kind !== "portrait");
    this.cardSpeaker.textContent = t.speaker;
    this.cardSay.textContent = t.say;
    this.cardHint.textContent = t.hint;
    this.card.hidden = false;
  }

  closeCard(): void {
    this.card.hidden = true;
    this.cardStep = undefined;
  }

  /** V109c "✓ ชื่อขั้น n/n" เหนือตัวผู้เล่น ไม่รับคลิก หายเอง */
  showDone(lines: ReadonlyArray<{ title: string; progress: number; goal: number }>): void {
    this.hideDone();
    if (lines.length === 0) return;
    const d = el("div", "tut-done", this.flagHost);
    d.setAttribute("role", "status");
    d.style.setProperty("--tut-s", String(tutorialScale(window.innerWidth, window.innerHeight)));
    // ตัวเลขตามเซิร์ฟเวอร์ (ซื้อ/ขายเกินเป้าได้ เช่น ขาย 3 / 1)
    for (const p of lines) {
      const line = el("div", "", d);
      el("b", "", line).textContent = "✓";
      line.append(p.title);
      el("span", "", line).textContent = `${p.progress} / ${p.goal}`;
    }
    el("i", "", d);
    this.done = d;
    this.doneTimer = setTimeout(() => {
      d.classList.add("out");
      this.doneTimer = setTimeout(() => this.hideDone(), DONE_FADE_MS);
    }, DONE_MS - DONE_FADE_MS);
  }

  private hideDone(): void {
    if (this.doneTimer) clearTimeout(this.doneTimer);
    this.doneTimer = undefined;
    this.done?.remove();
    this.done = undefined;
  }

  /** ธงจบ A: แสดงครั้งเดียวต่อการเรียก ไม่รับคลิก หายเองหลัง FLAG_MS */
  showFlag(): void {
    this.hideFlag();
    this.hideDone();
    this.closeCard();
    const f = el("div", "tut-flag", this.flagHost);
    f.setAttribute("role", "status");
    f.setAttribute("aria-live", "polite");
    f.style.setProperty("--tut-s", String(tutorialScale(window.innerWidth, window.innerHeight)));
    el("div", "burst", f);
    const notice = el("div", "notice", f);
    const ribbon = el("div", "ribbon", notice);
    el("h1", "", el("div", "", ribbon)).textContent = FLAG_TITLE;
    const medal = el("div", "medallion", notice);
    medal.innerHTML = WING;
    img(ART.crest, "", medal);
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
      this.flagTimer = setTimeout(() => this.hideFlag(), FLAG_FADE_MS);
    }, FLAG_MS - FLAG_FADE_MS);
  }

  private hideFlag(): void {
    if (this.flagTimer) clearTimeout(this.flagTimer);
    this.flagTimer = undefined;
    this.flag?.remove();
    this.flag = undefined;
  }

  read(): { tracker: boolean; step?: string; head: string; done: string; count: string; go: string; goShown: boolean; card: boolean; cardStep?: string; flag: boolean; flagShows: number; flagClickable: boolean } {
    return {
      tracker: !this.track.hidden,
      step: this.view?.step,
      head: this.trackHead.textContent ?? "",
      done: this.done?.textContent ?? "",
      count: this.trackCount.textContent ?? "",
      go: this.goBtn.textContent ?? "",
      goShown: !this.goBtn.hidden,
      card: !this.card.hidden,
      cardStep: this.cardStep,
      flag: !!this.flag,
      flagShows: this.flagShows,
      flagClickable: this.flag ? getComputedStyle(this.flag).pointerEvents !== "none" : false,
    };
  }

  destroy(): void {
    this.hideFlag();
    this.hideDone();
    this.track.remove();
    this.card.remove();
  }
}
