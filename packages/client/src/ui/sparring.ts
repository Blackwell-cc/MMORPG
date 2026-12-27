import { SPAR, sparDamage, type SparFighter, type SparMove, type SparState } from "@upclass/shared/sparring.ts";
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { el, img, keepFromGame } from "./town-panels.ts";

const ART = (import.meta.env?.BASE_URL ?? "/") + "art/";
const moves: SparMove[] = ["slash", "heavy", "guard", "dodge"];
const captions = {
  slash: ["ฟันไว", "thrust", `ฟัน ${sparDamage("slash")} หน่วยใน 0.55 วินาที`],
  heavy: ["ฟันหนัก", "cleave", `ฟัน ${sparDamage("heavy")} หน่วยใน 1.05 วินาที`],
  guard: ["ตั้งการ์ด", "guard", "กันฟันไว ลดฟันหนักเหลือ 12 นาน 0.85 วินาที"],
  dodge: ["หลบ", "pace", "หลบได้ทุกท่า นาน 0.55 วินาที"],
} as const;

// Use the same face, hair and dye as character creation, in identical training gear.
// The idle art is already loaded by the HUD and remains a fallback for a missing look.
async function dress(slot: HTMLElement, appearance: string) {
  const { Portrait, loadNovicePreview, sheet, drawNovicePreview } = await import("./creator-art.ts");
  const style = appearance.slice(0, 3);
  const [atlas] = await Promise.all([sheet(style.startsWith("F"), style), loadNovicePreview()]);
  if (!slot.isConnected) return;
  const face = new Portrait(style, atlas);
  face.tint(Number(appearance[4]), Number(appearance[6]));
  const canvas = document.createElement("canvas");
  canvas.width = 500;
  canvas.height = 520;
  drawNovicePreview(canvas, face);
  slot.replaceChildren(canvas);
}

function fighterView(parent: HTMLElement, mine: boolean) {
  const side = el("div", mine ? "spar-side" : "spar-side spar-rival", parent);
  const info = el("div", "spar-info", side);
  const header = el("div", "spar-name", info);
  const name = el("b", "", header);
  const hp = el("span", "", header);
  const bar = el("i", "", el("div", "spar-life", info));
  const art = el("div", "spar-art", side);
  img(HUD_ASSETS.hero.url, "", art);
  const feedback = el("strong", "spar-feedback", side);
  const action = el("span", "spar-action", side);
  const progress = el("i", "", action);
  const actionText = el("b", "", action);
  let loaded = false;
  let lastHitAt = -1;
  return (fighter: SparFighter, label: string, now: number) => {
    if (!loaded) {
      loaded = true;
      if (fighter.appearance) void dress(art, fighter.appearance).catch(() => {});
      name.textContent = label;
      name.title = label;
    }
    hp.textContent = String(fighter.hp);
    bar.style.width = fighter.hp / SPAR.hp * 100 + "%";
    const move = fighter.move;
    art.dataset.move = move || "";
    action.hidden = !move;
    if (move) {
      actionText.textContent = captions[move][0];
      progress.style.width = Math.max(0, Math.min(1, 1 - (fighter.until - now) / SPAR.moves[move].duration)) * 100 + "%";
    }
    const hit = fighter.lastHit;
    if (hit && hit.at !== lastHitAt) {
      lastHitAt = hit.at;
      feedback.textContent = hit.damage ? "−" + hit.damage : hit.defense === "guard" ? "ป้องกัน" : "หลบพ้น";
      feedback.dataset.damage = String(!!hit.damage);
      feedback.animate([{ opacity: 1 }, { opacity: 1, offset: .65 }, { opacity: 0, transform: "translateY(-12px)" }], 730);
    }
  };
}

/** Only forwards intent and renders snapshots. No local hit detection, winner or HP. */
export class Sparring {
  private readonly root: HTMLDivElement;
  private readonly clock: HTMLElement;
  private readonly countdown: HTMLElement;
  private readonly sides: ReturnType<typeof fighterView>[];
  private readonly controls: Array<{ button: HTMLButtonElement; move: SparMove; cd: HTMLElement }>;
  private readonly previous = document.activeElement;

  constructor(parent: HTMLElement, send: (move: SparMove) => void, leave: () => void) {
    const root = this.root = el("div", "spar-ring", parent);
    keepFromGame(root);
    root.addEventListener("contextmenu", e => e.preventDefault());
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "ประลองฝึกฝน");
    root.setAttribute("aria-modal", "true");
    el("style", "", root).textContent = STYLE;
    const card = el("div", "spar-card", root);
    const head = el("div", "spar-head", card);
    el("b", "", head).textContent = "ประลองฝึกฝน";
    this.clock = el("b", "spar-timer", head);
    const exit = el("button", "", head);
    exit.type = "button";
    exit.textContent = "ยอมแพ้";
    exit.dataset.spar = "leave";
    exit.onclick = leave;
    const stage = el("div", "spar-field", card);
    this.sides = [fighterView(stage, true), fighterView(stage, false)];
    this.countdown = el("strong", "spar-count", stage);
    const bar = el("div", "spar-buttons", card);
    this.controls = moves.map((move, i) => {
      const button = el("button", "", bar);
      const [name, icon, detail] = captions[move];
      button.type = "button";
      button.dataset.spar = move;
      button.title = detail;
      button.setAttribute("aria-label", name + " • " + detail);
      img(ART + "v109/skill-" + icon + ".png", "", button);
      el("kbd", "", button).textContent = String(i + 1);
      el("span", "", button).textContent = name;
      const cd = el("b", "", button);
      button.onclick = () => { if (button.getAttribute("aria-disabled") === "false") send(move); };
      return { button, move, cd };
    });
    el("div", "spar-hint", card).textContent = `เหลือ ${SPAR.hpFloor} HP แพ้ • หมดเวลาเลือดมากกว่าชนะ`;
    card.tabIndex = -1;
    card.focus({ preventScroll: true });
    window.addEventListener("keydown", this.key, true);
  }

  private readonly key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.key === "Tab") {
      e.preventDefault();
      const buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>("button"));
      const index = buttons.findIndex(b => b === document.activeElement);
      buttons[(index + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
      return;
    }
    if (e.repeat) return e.preventDefault();
    const slot = this.controls[Number(e.key) - 1];
    if (slot) {
      e.preventDefault();
      slot.button.click();
    }
  };

  update(s: SparState, me: 0 | 1, names: [string, string], now: number) {
    const seconds = Math.max(0, Math.ceil((s.end - Math.max(now, s.start)) / 1000));
    this.clock.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    this.countdown.hidden = now >= s.start;
    this.countdown.textContent = String(Math.ceil((s.start - now) / 1000));
    this.sides[0]!(s.fighters[me], names[me], now);
    const other = me === 0 ? 1 : 0;
    this.sides[1]!(s.fighters[other], names[other], now);
    const player = s.fighters[me];
    for (const { button, cd, move } of this.controls) {
      const left = player.ready[move] - now;
      const disabled = now < player.freeAt || left > 0 || s.winner !== null;
      button.setAttribute("aria-disabled", String(disabled));
      cd.textContent = left > 0 ? (Math.ceil(left / 100) / 10).toFixed(1) : "";
    }
  }

  destroy() {
    window.removeEventListener("keydown", this.key, true);
    this.root.remove();
    if (this.previous instanceof HTMLElement) this.previous.focus({ preventScroll: true });
  }
}

const STYLE = `
.spar-ring{position:absolute;inset:0;display:grid;place-items:center;pointer-events:auto;z-index:1200;overflow:auto;padding:8px;background:rgb(7 23 22/.48);color:#ffedc2;font:500 14px/1.4 Prompt,sans-serif;user-select:none}
.spar-ring,.spar-ring *{box-sizing:border-box}
.spar-card{width:min(480px,100%);min-width:0;outline:none;border:1px solid #ffd47a;border-radius:16px;padding:0 9px 9px;background:linear-gradient(#205246,#0a2928);box-shadow:0 0 0 3px #291b11,0 12px 32px #0008,inset 0 0 0 3px #0d2c28}
.spar-ring button{font:inherit;cursor:pointer;color:inherit;border-radius:9px;border:1px solid #b48e50;background:#092222;padding:4px 12px}
.spar-ring button:focus-visible{outline:2px solid white;outline-offset:1px}
.spar-ring button:hover{border-color:#fff1aa}
.spar-head{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;min-height:52px;padding:0 6px}
.spar-head>b:first-child{font-size:clamp(12px,3.6vw,17px);font-weight:600}
.spar-head button{justify-self:end;font-size:13px;min-height:32px}
.spar-timer{font-size:20px;font-variant-numeric:tabular-nums;color:#ffda86;border-inline:1px solid #d7ad6699;padding:0 12px}
.spar-field{position:relative;height:clamp(160px,32vh,218px);display:flex;overflow:hidden;border-radius:10px;border:1px solid #ca9b53;background:linear-gradient(#021512c9, #1a140a56 45%,#31190028 72%,#1d140a99),url("${ART}loading/village-clean.webp") 40% 72%/168% auto}
.spar-side{flex:1;min-width:0;position:relative;display:flex;flex-direction:column;align-items:center}
.spar-info{position:absolute;top:6px;left:5%;right:5%;padding:4px 9px 6px;border-radius:8px;background:#101c19e8;box-shadow:0 1px 1px #0004}
.spar-name{display:flex;justify-content:space-between;gap:6px;font-size:13px;color:white}
.spar-name b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.spar-name span{font-variant-numeric:tabular-nums;color:#a9ffce}
.spar-rival .spar-name span{color:#ffb9a8}
.spar-life{height:8px;background:#361c18;border:1px solid #0009;border-radius:5px;overflow:hidden}
.spar-life i{display:block;height:100%;background:linear-gradient(#ccffc8,#39ce84 50%,#178469);transition:width .12s}
.spar-rival .spar-life i{background:linear-gradient(#ffd0ae,#ff7464 50%,#bd4136)}
.spar-art{position:absolute;top:max(23%,43px);bottom:7%;width:100%;display:flex;justify-content:center;transition:translate .13s}
.spar-rival .spar-art{transform:scaleX(-1);right:8%}.spar-side:not(.spar-rival) .spar-art{left:8%}
.spar-art:before{content:"";position:absolute;bottom:0;background:radial-gradient(ellipse,#290c00cc,transparent 70%);width:56%;height:13%}
.spar-art :is(img,canvas){position:relative;height:100%;width:100%;object-fit:contain;filter:drop-shadow(0 2px 2px #26140744);transition:transform .14s;transform-origin:50% 90%}
.spar-art[data-move=heavy] :is(img,canvas){transform:rotate(-9deg);filter:drop-shadow(0 0 5px #ffb52e)}
.spar-art[data-move=slash] :is(img,canvas){transform:translateX(8%) rotate(6deg)}
.spar-art[data-move=guard] :is(img,canvas){filter:drop-shadow(0 0 6px #35ebff)}
.spar-art[data-move=dodge] :is(img,canvas){transform:translateX(-10%);opacity:.8}
.spar-action{position:absolute;bottom:4px;width:70%;text-align:center;border:1px solid #ffda86;background:#2a1b15;border-radius:7px;overflow:hidden;color:white;font-size:12px}
.spar-action i{position:absolute;inset:0;background:#89551f;transition:width .09s linear}
.spar-rival .spar-action i{background:#b13828}
.spar-action b{position:relative}
.spar-feedback{position:absolute;top:38%;right:6%;color:#bcffe1;text-shadow:0 1px 3px black,0 0 3px black;font-size:20px;opacity:0}
.spar-feedback[data-damage=true]{color:#ffeda8}
.spar-count{position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);font-size:40px;color:#ffec86;text-shadow:0 2px 4px #230f04,0 0 12px #200}
.spar-buttons{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:9px 0 7px}
.spar-buttons button{position:relative;padding:5px 0 3px;display:grid;justify-items:center;background:linear-gradient(#396953,#143532);box-shadow:inset 0 0 0 2px #142821}
.spar-buttons img{height:36px;width:36px;object-fit:contain}
.spar-buttons kbd{position:absolute;left:6px;top:5px;font:600 11px Prompt,sans-serif;color:#ffdc96}
.spar-buttons b:not(:empty){position:absolute;top:6px;font-size:19px;line-height:34px;color:white;background:#091917bb;border-radius:7px;width:40px}
.spar-buttons button[aria-disabled=true]{cursor:default;background:#102924;border-color:#7c735a}
.spar-buttons button[aria-disabled=true] img{opacity:.52}
.spar-hint{text-align:center;color:#ece0c5;font-size:clamp(11px,2.9vw,13px)}
@media(max-height:380px){.spar-head{min-height:39px}.spar-buttons{margin:5px 0}.spar-buttons img{height:26px}.spar-ring{padding:3px}}
@media(prefers-reduced-motion:reduce){.spar-ring *{transition:none!important}.spar-art :is(img,canvas){transform:none!important}}
`;
