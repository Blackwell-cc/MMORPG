import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { forestIcon } from "../art/world/forest-view.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { skillArt } from "../art/ui/v109-art.ts";
import { QUEST_ART } from "../art/ui/v71-art.ts";
import { AUTO_FULL, autoChoice, autoSkillOk, autoSkillRank, skillDef, type AutoChoice } from "../logic/auto-hunt.ts";
import { HOTBAR_KEYS, type HotbarLayout } from "../logic/hotbar-items.ts";
import { itemIcon } from "./item-icon.ts";
import { autoSkillFace } from "./auto-skill-face.ts";
import { el, img } from "./town-panels.ts";
import targetsArt from "../../../../data/Monster/youngleaf-v1.png?url";
import archerArt from "../../playtest/archer.png?url";
import mageArt from "../../playtest/mage-03.png?url";
import "./auto-window.css";

/** ชื่อสั้นในช่องสกิล (ยังไม่มีภาพของสกิล Mage และ Archer): Mage = ธาตุ + ขั้น เช่น "Fire I" · อื่น ๆ ตัดให้พอดีช่อง */
function shortName(id: string, name: string): string {
  if (id === "archer.pierce") return "ผ่าแนว";
  if (id === "archer.volley") return "3 ศร";
  const mage = /^mage541\.(\w+)\.(1|2|3|advanced)$/.exec(id);
  if (mage) return `${mage[1]![0]!.toUpperCase()}${mage[1]!.slice(1)} ${mage[2] === "advanced" ? "Adv" : "I".repeat(Number(mage[2]))}`;
  return name.slice(0, 7);
}

export interface AutoWindowContext {
  config: AutoChoice;
  slots: HotbarLayout;
  ranks: Record<string, number>;
  mage: boolean;
  archer?: boolean;
  area: string;
  /** ชนิดมอนที่เลือกเป็นเป้าได้ในแมพนี้ (เรียงแล้ว) · isField = ใช้ภาพเรียงของมอนทุ่งใบอ่อน ไม่งั้นเป็นป้ายชื่อ */
  types: readonly string[];
  isField: boolean;
  inParty: boolean;
  following: boolean;
  submit: (draft: AutoChoice, start: boolean) => string | undefined;
  party: () => void;
}

const panel = `
<div class="au-sheet">
  <header><span></span><i data-icon="23"></i><b></b><button type="button" class="au-close" aria-label="ปิดการตั้งค่า AUTO"></button></header>
  <div class="au-body">
    <section>
      <h2><i data-icon="18"></i>เป้าหมาย <small class="au-count"></small></h2>
      <div class="au-targets"></div>
      <div class="au-mode"><button>รอบจุดที่ยืน</button><button>ทั่วทั้งพื้นที่</button></div>
      <label class="au-fair"><input type="checkbox" name="fair">ข้ามมอนสเตอร์ที่ผู้เล่นอื่นกำลังโจมตี</label>
      <h3>สกิลอัตโนมัติจากแถบลัด <small class="au-picked"></small></h3>
      <div class="au-bar"></div>
      <label><i data-icon="1"></i><span class="au-basic"></span><input type="checkbox" name="basic"></label>
    </section>
    <section>
      <h2><i data-icon="15"></i>ใช้ยาอัตโนมัติ</h2>
      <label><i data-icon="15"></i>เมื่อ HP ต่ำกว่า<input type="range" name="hp" min="0" max="95" step="5"><strong></strong></label>
      <label><i data-icon="16"></i>เมื่อ MP ต่ำกว่า<input type="range" name="mp" min="0" max="95" step="5"><strong></strong></label>
      <h3>เก็บของและหยุดล่า</h3>
      <label><i data-icon="0"></i>เก็บยา เหรียญ และวัตถุดิบ<input type="checkbox" name="loot"></label>
      <label><i data-icon="22"></i>เก็บอุปกรณ์<input type="checkbox" name="gear"></label>
      <div class="au-stop"><i data-icon="19"></i><div>หยุดเมื่อกระเป๋าถึง 90% (${AUTO_FULL} กอง)<small>หรือเมื่อ HP ต่ำกว่าเกณฑ์แล้วไม่มียาฟื้น HP</small></div></div>
      <button class="au-more"><i data-icon="8"></i>ตั้งค่าเพิ่มเติม<small></small><b>›</b></button>
    </section>
  </div>
  <div class="au-body au-advanced" hidden>
    <section>
      <h2><i data-icon="18"></i>พื้นที่ล่า</h2>
      <div class="au-scene"><div class="au-ring"></div><img alt=""><span></span></div>
      <label>รัศมีล่า<input type="range" min="5" max="30" step="5" name="radius"><strong></strong></label>
      <label><i data-icon="18"></i>กลับจุดเริ่มเมื่อไม่มีเป้าหมาย<input type="checkbox" name="back"></label>
      <h3>เมื่อกระเป๋าใกล้เต็มหรือยาหมด</h3>
      <div class="au-stop"><i data-icon="19"></i><div>หยุดล่าและยืนรอ<small>จัดกระเป๋าหรือเติมยา แล้วกด AUTO เพื่อเริ่มอีกครั้ง</small></div></div>
    </section>
    <section>
      <h2><i data-icon="4"></i>ล่าเป็นปาร์ตี้</h2>
      <div class="au-party"></div>
      <label><i data-icon="18"></i>ล่ารอบเพื่อนที่ติดตาม<input type="checkbox" name="follow"></label>
      <label><i data-icon="17"></i>หยุด AUTO เมื่อออกจากปาร์ตี้<input type="checkbox" name="leave"></label>
      <p class="au-tip"></p>
      <h3>กติกาปาร์ตี้</h3>
      <p>เปิดเมนูปาร์ตี้เพื่อดูกติกาแบ่ง EXP และของดรอป หัวหน้าปาร์ตี้เป็นผู้ตั้งกติกา</p>
      <button class="au-party-button">บันทึกแล้วเปิดเมนูปาร์ตี้ <b>›</b></button>
    </section>
  </div>
  <footer><span role="status"></span><button class="au-save"></button><button class="au-go"></button></footer>
</div>`;

export class AutoWindow {
  private readonly dialog: HTMLDialogElement;
  private restore?: HTMLElement | undefined;

  constructor(host: HTMLElement) {
    const d = this.dialog = el("dialog", "auto-window", host);
    d.setAttribute("aria-label", "ตั้งค่า AUTO");
    d.innerHTML = panel;
    d.style.setProperty("--au-icons", `url("${HUD_ASSETS.icons.url}")`);
    d.style.setProperty("--au-mobs", `url("${targetsArt}")`);
    d.style.setProperty("--au-board", `url("${QUEST_ART}quest-board.png")`);
    d.style.setProperty("--au-meadow", `url("${import.meta.env.BASE_URL}art/sound-ui/ground-B-panel.webp")`);
    for (const i of d.querySelectorAll<HTMLElement>("i[data-icon]")) i.style.backgroundPosition = iconBackground(Number(i.dataset.icon));
    const x = d.querySelector<HTMLButtonElement>(".au-close")!;
    img(QUEST_ART + "close.png", "", x);
    x.onclick = () => this.close();
    d.addEventListener("cancel", e => { e.preventDefault(); this.close(); });
    d.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Escape" && !e.isComposing) {
        e.preventDefault();
        this.close();
      }
    });
    for (const type of ["keyup","keypress","pointerdown","mousedown","pointerup","mouseup","click","dblclick","wheel","touchstart","contextmenu"]) {
      d.addEventListener(type, e => e.stopPropagation());
    }
  }

  get isOpen() { return this.dialog.open; }

  private readonly fit = () => {
    const width = Math.max(1, window.innerWidth - 12);
    const height = Math.max(1, window.innerHeight - 12);
    const narrow = width < 750 && height > width;
    const scale = Math.min(1, width / (narrow ? 590 : 1176), height / (narrow ? 540 : 700));
    const sheet = this.dialog.querySelector<HTMLElement>(".au-sheet")!;
    sheet.style.zoom = String(scale);
    sheet.style.width = narrow ? "590px" : "1176px";
    sheet.style.height = narrow ? Math.min(1260, Math.floor(height / scale)) + "px" : "700px";
    this.dialog.classList.toggle("au-narrow", narrow);
  };

  open(ctx: AutoWindowContext): void {
    if (this.isOpen) return;
    const d = this.dialog;
    const find = <T extends HTMLElement = HTMLElement>(q:string) => d.querySelector<T>(q)!;
    const draft = autoChoice(ctx.config, ctx.types);
    if (!ctx.following || !ctx.inParty) draft.follow = false;
    const message = find("footer span");
    const note = (text:string, error = false) => {
      message.textContent = text;
      message.classList.toggle("au-error", error);
    };
    const home = find(".au-body");
    const more = find(".au-advanced");
    const save = find<HTMLButtonElement>(".au-save");
    const go = find<HTMLButtonElement>(".au-go");
    const extra = find<HTMLButtonElement>(".au-more");
    find("header span").textContent = ctx.area;
    find(".au-basic").textContent = ctx.archer ? "ยิงธนูโจมตีธรรมดา" : ctx.mage ? "ใช้เวทโจมตีธรรมดา" : "ใช้การโจมตีธรรมดา";
    find<HTMLImageElement>(".au-scene img").src = ctx.archer ? archerArt : ctx.mage ? mageArt : HUD_ASSETS.hero.url;
    find(".au-party").textContent = ctx.following ? "กำลังติดตามสมาชิก" : ctx.inParty ? "อยู่ในปาร์ตี้" : "ยังไม่มีปาร์ตี้";
    const targets = find(".au-targets");
    const bar = find(".au-bar");
    targets.replaceChildren();
    bar.replaceChildren();
    // แมพอื่นรวมมอนชนิดเดียวกันต่างเลเวลเป็นปุ่มเดียว (กดแล้วติ๊กทุกเลเวลของชนิดนั้น) · ทุ่งใบอ่อนหนึ่งชนิดหนึ่งปุ่มอยู่แล้ว
    const groups: { key: string; ids: string[] }[] = [];
    for (const id of ctx.types) {
      const key = ctx.isField ? id : (MONSTER_TYPES[id]?.codexKey ?? id);
      const g = groups.find(x => x.key === key);
      if (g) g.ids.push(id);
      else groups.push({ key, ids: [id] });
    }
    const on = (g: { ids: string[] }) => g.ids.some(id => draft.targets.includes(id));
    const count = () => find(".au-count").textContent = `เลือก ${groups.filter(on).length} / ${groups.length}`;
    count();
    targets.classList.toggle("au-chips", !ctx.isField);
    for (const [i, g] of groups.entries()) {
      const b = el("button", "", targets);
      const first = g.ids[0]!;
      const name = MONSTER_TYPES[first]?.name ?? first;
      if (!ctx.isField) {
        const icon = forestIcon(first, 76);
        if (icon) {
          b.classList.add("au-pic");
          b.append(icon);
        } else b.textContent = name;
      }
      b.title = name;
      b.setAttribute("aria-label", name);
      b.setAttribute("aria-pressed", String(on(g)));
      if (ctx.isField) b.style.backgroundPosition = `${(i % 3) * 50}% ${Math.floor(i / 3) * 100}%`;
      b.onclick = () => {
        // (G12.9) ติ๊กได้ทุกชนิด ไม่จำกัดจำนวน
        const turnOn = !on(g);
        draft.targets = ctx.types.filter(x => g.ids.includes(x) ? turnOn : draft.targets.includes(x));
        b.setAttribute("aria-pressed", String(turnOn));
        count();
        note(name);
      };
    }
    const usable = new Set<string>();
    const picked = () => find(".au-picked").textContent = `ใช้ ${draft.skills.filter(id => usable.has(id)).length} / ${usable.size} ท่า`;
    // (G12.14 แชมป์) ทุกอาชีพแสดงแถบลัดจริง: Archer มีสกิลบนแถบลัดแล้ว (G5.34 G5.77) ไม่ใช่ปุ่ม 1 2 ตายตัว
    const layout: HotbarLayout = ctx.slots;
    for (const key of HOTBAR_KEYS) {
      const entry = layout[key];
      const slot = el("label", "", bar);
      const face = el("span", "", slot);
      el("b", "", slot).textContent = key;
      const skill = entry?.kind === "skill" ? skillDef(entry.id) : undefined;
      if (skill && skill.inGame && autoSkillOk(skill.id) && autoSkillRank(skill.id, ctx.ranks) > 0) {
        usable.add(skill.id);
        const icon = skillArt(skill.id);
        // สกิล Mage และ Archer ไม่อยู่ในชุด v109: (G12.13) ใช้ภาพเดียวกับแถบลัด · ไม่มีภาพจริง ๆ จึงใช้ชื่อสั้น
        if (icon) img(icon, "", face);
        else if (!autoSkillFace(skill.id, face)) {
          face.textContent = shortName(skill.id, skill.name);
          face.classList.add("au-label");
        }
        slot.title = skill.name;
        const toggle = el("input", "", slot);
        toggle.type = "checkbox";
        toggle.setAttribute("aria-label", `ช่อง ${key} ${skill.name}`);
        toggle.checked = draft.skills.includes(skill.id);
        toggle.onchange = () => {
          draft.skills = draft.skills.filter(s => s !== skill.id);
          if (toggle.checked) draft.skills.push(skill.id);
          picked();
        };
      } else {
        if (entry?.kind === "item") itemIcon(entry.id, face, 46);
        else face.textContent = "–";
        el("small", "", slot).textContent = entry?.kind === "item" ? "ยา" : entry ? "ล็อก" : "ว่าง";
      }
    }
    // (G12.14) ไม่ทิ้งสกิลที่ไม่อยู่บนแถบนี้: Novice ที่เปิด AUTO แล้วเปลี่ยนเป็น Archer หรือ Mage ยังได้สกิลที่ติ๊กไว้ตามค่าเริ่มต้น
    picked();

    const input = (key: keyof AutoChoice) => find<HTMLInputElement>(`input[name="${key}"]`);
    const [local, roam] = d.querySelectorAll<HTMLButtonElement>(".au-mode button");
    const update = () => {
      local!.setAttribute("aria-pressed", String(!draft.roam));
      roam!.setAttribute("aria-pressed", String(draft.roam));
      local!.textContent = draft.follow ? "รอบเพื่อนที่ติดตาม" : "รอบจุดที่ยืน";
      const mode = draft.roam ? "ทั่วทั้งพื้นที่" : `รัศมี ${draft.radius} ม.`;
      find(".au-more small").textContent = mode + (ctx.inParty ? " · ปาร์ตี้" : "");
      find(".au-scene span").textContent = draft.roam ? mode : local!.textContent;
      input("radius").disabled = input("back").disabled = draft.roam;
      input("follow").disabled = draft.roam || !ctx.inParty || !ctx.following;
      find(".au-tip").textContent = draft.roam ? "เลือกพื้นที่ล่ารอบจุดที่ยืนก่อนเพื่อตั้งรัศมีและติดตามเพื่อน" :
        ctx.following ? "เมื่อเปิด รัศมีล่าจะเคลื่อนตามเพื่อนที่ติดตาม" : "เลือกติดตามเพื่อนจากเมนูปาร์ตี้ก่อน จึงจะล่ารอบเพื่อนได้";
      find(".au-ring").style.width = draft.roam ? "128%" : (22 + 1.5*draft.radius) + "%";
      for (const key of ["hp","mp","radius"] as const) {
        const r = input(key);
        r.value = String(draft[key]);
        r.style.setProperty("--au-pct", (draft[key]-Number(r.min))/(Number(r.max)-Number(r.min))*100 + "%");
        r.nextElementSibling!.textContent = key === "radius" ? draft.roam ? "ทั่วแมพ" : draft.radius + " ม." : draft[key] ? draft[key] + "%" : "ปิด";
        r.oninput = () => { draft[key] = Number(r.value); update(); };
      }
      for (const key of ["basic","fair","loot","gear","back","follow","leave"] as const) {
        const toggle = input(key);
        toggle.checked = draft[key];
        toggle.onchange = () => { draft[key] = toggle.checked; update(); };
      }
    };
    local!.onclick = () => { draft.roam = false; update(); };
    roam!.onclick = () => { draft.roam = true; draft.follow = false; update(); };

    const show = (advanced:boolean) => {
      home.hidden = advanced;
      more.hidden = !advanced;
      (advanced ? more : home).scrollTop = 0;
      find("header b").textContent = advanced ? "ตั้งค่าเพิ่มเติม" : "ตั้งค่า AUTO";
      save.textContent = advanced ? "ยกเลิก" : "บันทึก";
      go.textContent = advanced ? "ตกลง" : "▶   เริ่มล่า";
      note(advanced ? "กำหนดระยะล่าและการติดตามเพื่อน" : "ติ๊กเฉพาะสกิลที่ต้องการให้ AUTO ใช้");
      update();
    };
    const apply = (start:boolean, party = false) => {
      const error = ctx.submit(structuredClone(draft), start);
      if (error) return note(error, true);
      this.close();
      if (party) ctx.party();
    };
    let prior: AutoChoice;
    extra.onclick = () => {
      prior = structuredClone(draft);
      show(true);
      (input("radius").disabled ? save : input("radius")).focus({preventScroll:true});
    };
    const back = () => { show(false); extra.focus({preventScroll:true}); };
    save.onclick = () => {
      if (more.hidden) return apply(false);
      Object.assign(draft, prior);
      back();
    };
    go.onclick = () => more.hidden ? apply(true) : back();
    find(".au-party-button").onclick = () => apply(false, true);
    show(false);
    this.restore = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    window.addEventListener("resize", this.fit);
    this.fit();
    d.showModal();
  }

  close() {
    window.removeEventListener("resize", this.fit);
    if (!this.dialog.open) return;
    this.dialog.close();
    if (this.restore?.isConnected) this.restore.focus({ preventScroll: true });
    this.restore = undefined;
  }

  destroy() {
    this.close();
    this.dialog.remove();
  }
}
