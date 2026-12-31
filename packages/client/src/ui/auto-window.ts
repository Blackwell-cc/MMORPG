import { touchMode } from "../logic/touch-mode.ts";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { forestIcon } from "../art/world/forest-view.ts";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { isFieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { skillArt } from "../art/ui/v109-art.ts";
import { QUEST_ART } from "../art/ui/v71-art.ts";
import { boardPaperBacking } from "../art/ui/board-picture.ts";
import { autoGoLabel } from "../logic/auto-live.ts";
import { coinLines, type CoinView } from "../logic/auto-coins.ts";
import { HEAL_SKILLS } from "@upclass/shared/data/class-books.ts";
import { autoChoice, autoSkillOk, autoSkillRank, isAutoBuff, skillDef, type AutoChoice } from "../logic/auto-hunt.ts";
import { BAR_KEYS, barKeyOf, barSlot } from "@upclass/shared/hotbar.ts";
import { slotText, type HotbarLayout } from "../logic/hotbar-items.ts";
import { itemIcon } from "./item-icon.ts";
import { autoSkillFace } from "./auto-skill-face.ts";
import { el, img } from "./town-panels.ts";
import targetsArt from "../../../../data/Monster/youngleaf-v1.png?url";
import archerArt from "../../playtest/archer.png?url";
import mageArt from "../art/world/codex/mage/stand-a.png?url";
import "./auto-window.css";

/** ชื่อสั้นในช่องสกิล (ยังไม่มีภาพของสกิล Mage และ Archer): Mage = ธาตุ + ขั้น เช่น "Fire I" · อื่น ๆ ตัดให้พอดีช่อง */
function shortName(id: string, name: string): string {
  if (id === "archer.pierce") return "ผ่าแนว";
  if (id === "archer.volley") return "3 ศร";
  const mage = /^mage541\.(\w+)\.(1|2|3|advanced)$/.exec(id);
  if (mage) return `${mage[1]![0]!.toUpperCase()}${mage[1]!.slice(1)} ${mage[2] === "advanced" ? "Adv" : "I".repeat(Number(mage[2]))}`;
  return name.slice(0, 7);
}

/** (G12.30) คำอธิบายสั้นของ "ยืนอยู่กับที่" */
const HOLD_NOTE = "ยืนอยู่กับที่ · ตีเฉพาะตัวที่ถึงจากที่ยืน ไม่เดินเก็บของ ไม่ใช้ท่าพุ่ง";
/** (G4.26) แถบเงินแบบกว้าง: สูง 58 + ระยะห่างล่าง 6 (ตรงกับ auto-window.css) */
const MONEY_ROW = 64;
/** (G15.34) แถวปุ่มเริ่ม/กลับบนพื้นครีม เหนือแถบเขียวล่าง (ปุ่มสูง 42 + ช่องบนล่าง) */
const ACTION_ROW = 53;

export interface AutoWindowContext {
  clericPortrait?: string | undefined;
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
  /** (G12.15) กำลังล่าอยู่ไหมตอนเปิด · note = ข้อความแรกในหน้าต่าง (เช่นเหตุที่เริ่มไม่ได้) */
  running: boolean;
  note?: string | undefined;
  /** (G12.15) ทุกการเปลี่ยนมีผลทันที: ส่งค่าทั้งชุดไปใช้และบันทึก · คืนเหตุผลถ้าค่านี้ใช้ล่าไม่ได้ */
  change: (config: AutoChoice) => string | undefined;
  /** ปุ่มหลัก: เริ่มล่า (คืนเหตุผลถ้าเริ่มไม่ได้) หรือหยุดล่า */
  go: () => string | undefined;
  party: () => void;
  /** (G12.21) พับหน้าต่างนี้แล้วปรับระยะบนจอเกม · advanced = เปิดมาที่หน้าตั้งค่าเพิ่มเติม (กลับจากแถบปรับระยะ) */
  range: (advanced: boolean) => void;
  advanced?: boolean;
  /** (G4.26) เงินของรอบ AUTO ตอนเปิดหน้าต่าง · ระหว่างล่าส่งค่าใหม่ทาง setMoney */
  money?: CoinView | undefined;
}

const panel = `
<div class="au-sheet">
  <header><span></span><i data-icon="23"></i><b></b><button type="button" class="au-close" aria-label="ปิดการตั้งค่า AUTO"></button></header>
  <div class="au-body">
    <section>
      <h2><i data-icon="18"></i>เป้าหมาย <small class="au-count"></small></h2>
      <div class="au-targets"></div>
      <div class="au-mode"><button>รอบจุดที่ยืน</button><button>ทั่วทั้งพื้นที่</button><button type="button" class="au-hold">ยืนอยู่กับที่</button><button type="button" class="au-range-open" title="พับหน้านี้ แล้วปรับวงระยะบนจอเกม"></button></div>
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
      <div class="au-mode au-when" role="group" aria-label="เก็บของเมื่อไร"><button type="button">เก็บทันที</button><button type="button">ตีให้หมดก่อน</button></div>
      <div class="au-stop"><i data-icon="19"></i><div>หยุดเมื่อน้ำหนักกระเป๋าถึง 90%<small>หรือเมื่อ HP ต่ำกว่าเกณฑ์แล้วไม่มียาฟื้น HP</small></div></div>
      <button class="au-more"><i data-icon="8"></i>ตั้งค่าเพิ่มเติม<small></small><b>›</b></button>
    </section>
  </div>
  <div class="au-body au-advanced" hidden>
    <section>
      <h2><i data-icon="18"></i>พื้นที่ล่า</h2>
      <div class="au-scene"><div class="au-ring"></div><img alt=""><span></span></div>
      <button type="button" class="au-range-row au-range-open"><i data-icon="18"></i>รัศมีล่า<small></small><b>ปรับบนจอเกม ›</b></button>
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
      <button class="au-party-button">เปิดเมนูปาร์ตี้ <b>›</b></button>
    </section>
  </div>
  <div class="au-money" aria-live="off"><b></b><div class="au-cells"></div><p class="au-left"></p><p class="au-hint" hidden></p></div>
  <footer><span role="status"></span><button class="au-back" hidden>‹ กลับ</button><button class="au-go"></button></footer>
</div>`;

export class AutoWindow {
  private readonly dialog: HTMLDialogElement;
  private restore?: HTMLElement | undefined;
  /** (G12.15) ตัวควบคุมบอกสถานะการล่าที่เปลี่ยนระหว่างหน้าต่างเปิด (หยุด พัก ล่าต่อ) */
  private onRunning?: ((running: boolean, text?: string) => void) | undefined;

  constructor(host: HTMLElement) {
    const d = this.dialog = el("dialog", "auto-window", host);
    d.setAttribute("aria-label", "ตั้งค่า AUTO");
    d.innerHTML = panel;
    d.style.setProperty("--au-icons", `url("${HUD_ASSETS.icons.url}")`);
    d.style.setProperty("--au-mobs", `url("${targetsArt}")`);
    d.style.setProperty("--au-board", `url("${QUEST_ART}quest-board.png")`);
    // (G15.47) กระดาษใต้รอยต่อ 9 ชิ้น · ขอบเท่า border-width ของ .au-sheet::before (66 36 57)
    d.style.setProperty("--au-paper", boardPaperBacking({ top: 66, side: 36, bottom: 57 }));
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
    // (G2.23) keyup ปล่อยผ่าน: กดเดินค้างแล้วเปิดหน้าต่างนี้ ฉากต้องรู้ว่าปล่อยปุ่มแล้ว
    for (const type of ["keypress","pointerdown","mousedown","pointerup","mouseup","click","dblclick","wheel","touchstart","contextmenu"]) {
      d.addEventListener(type, e => e.stopPropagation());
    }
  }

  get isOpen() { return this.dialog.open; }

  /** (G4.26) แถบเงินของรอบ AUTO: ได้เงิน จ่ายค่ายา เหลือ และยาเหลือใช้ได้อีก (ค่าประมาณ อยู่ในหน้าต่างนี้เท่านั้น ไม่ขึ้นทับเกม) */
  setMoney(view: CoinView): void {
    const box = this.dialog.querySelector<HTMLElement>(".au-money")!;
    const lines = coinLines(view);
    box.querySelector("b")!.textContent = lines.title;
    const cells = box.querySelector<HTMLElement>(".au-cells")!;
    cells.hidden = !lines.cells.length;
    cells.replaceChildren(...lines.cells.map(c => {
      const cell = document.createElement("span");
      cell.classList.toggle("au-loss", c.loss);
      el("small", "", cell).textContent = c.label;
      el("strong", "", cell).textContent = c.total;
      el("em", "", cell).textContent = c.perMin;
      return cell;
    }));
    box.querySelector(".au-left")!.textContent = lines.left;
    const hint = box.querySelector<HTMLElement>(".au-hint")!;
    hint.hidden = !lines.hint;
    hint.textContent = lines.hint ?? "";
  }

  /** สถานะการล่าเปลี่ยน (หยุดเอง พักเพราะค่าตั้ง หรือกลับมาล่าต่อ): ปุ่มหลักและข้อความในหน้าต่างตามทันที */
  setRunning(running: boolean, text?: string): void {
    if (this.dialog.open) this.onRunning?.(running, text);
  }

  private readonly fit = () => {
    // (G15.51) จอสัมผัส: เต็มจอขนาดจริง จัดด้วย ui/mobile.css
    if (touchMode()) return;
    const width = Math.max(1, window.innerWidth - 12);
    const height = Math.max(1, window.innerHeight - 12);
    const narrow = width < 750 && height > width;
    // (G4.26) แบบกว้างสูงขึ้นเท่าแถบเงิน (สูงคงที่ MONEY_ROW) ตัวหน้าต่างจึงเหลือที่เท่าเดิม ไม่ต้องเลื่อน · จอเตี้ยกว่านี้ย่อทั้งแผ่นแทน
    const tall = 700 + MONEY_ROW + ACTION_ROW;
    const scale = Math.min(1, width / (narrow ? 590 : 1176), height / (narrow ? 540 : tall));
    const sheet = this.dialog.querySelector<HTMLElement>(".au-sheet")!;
    sheet.style.zoom = String(scale);
    sheet.style.width = narrow ? "590px" : "1176px";
    sheet.style.height = narrow ? Math.min(1260, Math.floor(height / scale)) + "px" : tall + "px";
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
    const backButton = find<HTMLButtonElement>(".au-back");
    const go = find<HTMLButtonElement>(".au-go");
    let running = ctx.running;
    const showGo = () => {
      go.textContent = autoGoLabel(running);
      go.dataset.running = String(running);
    };
    // (G12.15) ทุกการเปลี่ยนส่งไปใช้ทันที · ค่าที่ล่าไม่ได้บอกเหตุผลในหน้าต่าง (ถ้ากำลังล่า AUTO พักรอ)
    // ข้อความปกติของหน้านี้ (ไม่มีปัญหา)
    const idle = () => draft.hold ? HOLD_NOTE : !more.hidden ? "กำหนดระยะล่าและการติดตามเพื่อน · มีผลทันที"
      : running ? "กำลังล่า · ค่าที่เปลี่ยนมีผลทันที" : "ติ๊กเฉพาะสกิลที่ต้องการให้ AUTO ใช้ · มีผลทันที";
    const apply = (said = "") => {
      const problem = ctx.change(structuredClone(draft));
      if (problem) note((running ? "AUTO พักอยู่ · " : "") + problem, true);
      else note(said || idle());
    };
    const extra = find<HTMLButtonElement>(".au-more");
    // (G12.21) ระยะปรับบนจอเกมจริง: หน้านี้พับเหลือแถบเล็ก เห็นวงบนพื้นทันที
    const ranges = [...d.querySelectorAll<HTMLButtonElement>(".au-range-open")];
    for (const b of ranges) b.onclick = () => ctx.range(!more.hidden);
    find("header span").textContent = ctx.area;
    const cleric=ctx.clericPortrait;
    find(".au-basic").textContent = cleric ? "ยิงแสงสุริยัน" : ctx.archer ? "ยิงธนูโจมตีธรรมดา" : ctx.mage ? "ใช้เวทโจมตีธรรมดา" : "ใช้การโจมตีธรรมดา";
    find<HTMLImageElement>(".au-scene img").src = cleric ? cleric : ctx.archer ? archerArt : ctx.mage ? mageArt : HUD_ASSETS.hero.url;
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
    for (const g of groups) {
      const b = el("button", "", targets);
      const first = g.ids[0]!;
      const boss = isFieldBoss(first);
      const name = (boss ? "บอส " : "") + (MONSTER_TYPES[first]?.name ?? first);
      // ทุ่งใบอ่อนใช้แผ่นภาพรวมตามลำดับเดิม · บอสและชนิดที่ไม่มีในแผ่นเป็นชื่อ
      const tile = ctx.isField ? FIELD_MONSTER_TYPE_IDS.indexOf(first) : -1;
      if (boss) {
        b.classList.add("au-boss");
        el("em", "", b).textContent = "บอส";
        el("span", "", b).textContent = MONSTER_TYPES[first]?.name ?? first;
      } else if (tile < 0) {
        const icon = forestIcon(first, 76);
        if (icon) {
          b.classList.add("au-pic");
          b.append(icon);
        } else b.textContent = name;
      }
      b.title = name;
      b.setAttribute("aria-label", name);
      b.setAttribute("aria-pressed", String(on(g)));
      if (tile >= 0) b.style.backgroundPosition = `${(tile % 3) * 50}% ${Math.floor(tile / 3) * 100}%`;
      b.onclick = () => {
        // (G12.9) ติ๊กได้ทุกชนิด ไม่จำกัดจำนวน
        const turnOn = !on(g);
        draft.targets = ctx.types.filter(x => g.ids.includes(x) ? turnOn : draft.targets.includes(x));
        b.setAttribute("aria-pressed", String(turnOn));
        count();
        apply(name);
      };
    }
    const usable = new Set<string>();
    const picked = () => find(".au-picked").textContent = `ใช้ ${draft.skills.filter(id => usable.has(id)).length} / ${usable.size} ท่า`;
    // (G12.14 แชมป์) ทุกอาชีพแสดงแถบลัดจริง: Archer มีสกิลบนแถบลัดแล้ว (G5.34 G5.77) ไม่ใช่ปุ่ม 1 2 ตายตัว
    const layout: HotbarLayout = ctx.slots;
    // (G2.27) สองหน้า: หน้า 2 ขึ้นเฉพาะช่องที่มีของที่ยังไม่อยู่หน้า 1 (ติ๊กครั้งเดียวใช้ทั้งสองหน้า)
    const first = new Set(BAR_KEYS.map((key) => layout[key]?.id));
    const second = BAR_KEYS.map((key) => barSlot(1, key)).filter((key) => layout[key] && !first.has(layout[key].id));
    if (second.length) bar.dataset.pages = "2";
    else delete bar.dataset.pages;
    for (const key of [...BAR_KEYS, ...second]) {
      if (key === second[0]) el("p", "au-page2", bar).textContent = "หน้า 2";
      const entry = layout[key];
      const slot = el("label", "", bar);
      const face = el("span", "", slot);
      el("b", "", slot).textContent = barKeyOf(key);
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
        // (G12.23) บัฟติ๊กได้เหมือนท่าโจมตี · ป้ายเล็กบอกว่าเป็นบัฟ AUTO ร่ายเองเมื่อหมด
        const buff = isAutoBuff(skill.id);
        const heals = HEAL_SKILLS.has(skill.id);
        if (buff) el("em", "au-buff", slot).textContent = heals ? "ฟื้น" : "บัฟ";
        slot.title = skill.name + (buff ? heals ? " · AUTO ใช้เมื่อเลือดลด" : " · AUTO ร่ายใหม่เมื่อบัฟหมด" : "");
        const toggle = el("input", "", slot);
        toggle.type = "checkbox";
        toggle.setAttribute("aria-label", `ช่อง ${slotText(key)} ${skill.name}`);
        toggle.checked = draft.skills.includes(skill.id);
        toggle.onchange = () => {
          draft.skills = draft.skills.filter(s => s !== skill.id);
          if (toggle.checked) draft.skills.push(skill.id);
          picked();
          apply(`${toggle.checked ? "ใช้" : "ไม่ใช้"} ${skill.name}${buff && toggle.checked ? heals ? " · ใช้เองเมื่อเลือดลด" : " · ร่ายใหม่เองเมื่อบัฟหมด" : ""}`);
        };
      } else {
        if (entry?.kind === "item") itemIcon(entry.id, face, 46);
        else face.textContent = "–";
        el("small", "", slot).textContent = entry?.kind === "item" ? "ยา" : !entry ? "ว่าง" : skill && autoSkillRank(skill.id, ctx.ranks) > 0 ? "กดเอง" : "ล็อก";
      }
    }
    // (G12.14) ไม่ทิ้งสกิลที่ไม่อยู่บนแถบนี้: Novice ที่เปิด AUTO แล้วเปลี่ยนเป็น Archer หรือ Mage ยังได้สกิลที่ติ๊กไว้ตามค่าเริ่มต้น
    picked();

    const input = (key: keyof AutoChoice) => find<HTMLInputElement>(`input[name="${key}"]`);
    const [local, roam, hold] = d.querySelectorAll<HTMLButtonElement>(".au-mode:not(.au-when) button");
    // (G12.27) เก็บของเมื่อไร
    const [atOnce, after] = d.querySelectorAll<HTMLButtonElement>(".au-when button");
    atOnce!.title = "ของตกแล้วเดินไปเก็บเลย";
    after!.title = "ตีมอนใกล้ตัวให้หมดก่อน แล้วเดินเก็บรวดเดียว · ของใกล้หายเก็บก่อนเสมอ";
    const update = () => {
      atOnce!.setAttribute("aria-pressed", String(!draft.lootAfter));
      after!.setAttribute("aria-pressed", String(draft.lootAfter));
      atOnce!.disabled = after!.disabled = !draft.loot && !draft.gear;
      local!.setAttribute("aria-pressed", String(!draft.roam && !draft.hold));
      roam!.setAttribute("aria-pressed", String(draft.roam));
      hold!.setAttribute("aria-pressed", String(draft.hold));
      local!.textContent = draft.follow ? "รอบเพื่อนที่ติดตาม" : "รอบจุดที่ยืน";
      const mode = draft.hold ? "ยืนอยู่กับที่" : draft.roam ? "ทั่วทั้งพื้นที่" : `รัศมี ${draft.radius} ม.`;
      extra.querySelector("small")!.textContent = mode + (ctx.inParty ? " · ปาร์ตี้" : "");
      // (G12.30) สองแบบนี้ไม่ใช้รัศมี กลับจุดเริ่ม และล่าตามเพื่อน
      const free = draft.roam || draft.hold;
      find(".au-scene span").textContent = free ? mode : local!.textContent;
      input("back").disabled = free;
      const metres = draft.hold ? "ไม่ใช้" : draft.roam ? "ทั่วแมพ" : `${draft.radius} ม.`;
      for (const b of ranges) b.disabled = free;
      ranges[0]!.textContent = draft.hold ? "ไม่ใช้ระยะ" : draft.roam ? metres : `ระยะ ${metres} ›`;
      ranges[1]!.querySelector("small")!.textContent = metres;
      input("follow").disabled = free || !ctx.inParty || !ctx.following;
      find(".au-tip").textContent = draft.hold ? "ยืนอยู่กับที่ไม่เดินเลย จึงไม่ใช้รัศมี กลับจุดเริ่ม และล่าตามเพื่อน" : draft.roam ? "เลือกพื้นที่ล่ารอบจุดที่ยืนก่อนเพื่อตั้งรัศมีและติดตามเพื่อน" :
        ctx.following ? "เมื่อเปิด รัศมีล่าจะเคลื่อนตามเพื่อนที่ติดตาม" : "เลือกติดตามเพื่อนจากเมนูปาร์ตี้ก่อน จึงจะล่ารอบเพื่อนได้";
      find(".au-ring").style.width = draft.hold ? "12%" : draft.roam ? "128%" : (22 + 1.5*draft.radius) + "%";
      for (const key of ["hp","mp"] as const) {
        const r = input(key);
        r.value = String(draft[key]);
        r.style.setProperty("--au-pct", (draft[key]-Number(r.min))/(Number(r.max)-Number(r.min))*100 + "%");
        r.nextElementSibling!.textContent = draft[key] ? draft[key] + "%" : "ปิด";
        // แถบเลื่อนมีผลระหว่างลาก (เขียนลงเครื่องเมื่อหยุดลากราว 200 ms)
        r.oninput = () => { draft[key] = Number(r.value); update(); apply(""); };
      }
      for (const key of ["basic","fair","loot","gear","back","follow","leave"] as const) {
        const toggle = input(key);
        toggle.checked = draft[key];
        toggle.onchange = () => { draft[key] = toggle.checked; update(); apply(""); };
      }
    };
    atOnce!.onclick = () => { draft.lootAfter = false; update(); apply("เก็บของทันทีที่ตก"); };
    after!.onclick = () => { draft.lootAfter = true; update(); apply("ตีมอนใกล้ตัวให้หมดก่อน แล้วค่อยเก็บของ"); };
    local!.onclick = () => { draft.roam = draft.hold = false; update(); apply(""); };
    roam!.onclick = () => { draft.roam = true; draft.hold = draft.follow = false; update(); apply(""); };
    hold!.title = "ไม่เดินไปไหน " + HOLD_NOTE.split(" · ")[1];
    hold!.onclick = () => { draft.hold = true; draft.roam = draft.follow = false; update(); apply(""); };

    const show = (advanced:boolean) => {
      home.hidden = advanced;
      more.hidden = !advanced;
      (advanced ? more : home).scrollTop = 0;
      find("header b").textContent = advanced ? "ตั้งค่าเพิ่มเติม" : "ตั้งค่า AUTO";
      backButton.hidden = !advanced;
      showGo();
      note(idle());
      update();
    };
    extra.onclick = () => {
      show(true);
      (ranges[1]!.disabled ? backButton : ranges[1]!).focus({preventScroll:true});
    };
    const back = () => { show(false); extra.focus({preventScroll:true}); };
    backButton.onclick = back;
    // ปุ่มหลักปุ่มเดียว: เริ่มล่า (เริ่มได้แล้วปิดหน้าต่างให้เห็นการล่า) หรือหยุดล่า (หน้าต่างยังเปิด แก้ค่าต่อได้)
    go.onclick = () => {
      const started = !running;
      const error = ctx.go();
      if (error) return note(error, true);
      if (started) return this.close();
      running = false;
      showGo();
    };
    find(".au-party-button").onclick = () => { this.close(); ctx.party(); };
    this.onRunning = (now, text) => {
      running = now;
      showGo();
      if (text) note(text, text.startsWith("AUTO พักอยู่"));
      else note(idle());
    };
    show(!!ctx.advanced);
    if (ctx.money) this.setMoney(ctx.money);
    if (ctx.note) note(ctx.note, true);
    this.restore = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    window.addEventListener("resize", this.fit);
    this.fit();
    d.showModal();
  }

  close() {
    this.onRunning = undefined;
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
