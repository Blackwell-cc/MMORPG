import type { TrialJob } from "../logic/class-pick.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { keptAfterName } from "./creator-drop.ts";
import { Portrait, slotNames, type Slot, dyes, sheet, armor, loadNovicePreview, drawNovicePreview, creatorPicture, dropCreatorPictures, lookUrls } from "./creator-art.ts";
import village from "../../../../previews/creator-b/village-clean.webp";
import logo from "../art/brand/upclass-online.webp";
import css from "./creator-style.css?raw";

/** (G9.80 ต่อ 3 · หัวหน้าสั่ง) แท่นหินใต้ตัวละคร 187 kB: เดิมเป็น CSS ซึ่งซ่อนจอแล้วยังโหลดต่อจนจบ · ตอนนี้ยกเลิกได้ตอนยืนยันชื่อ */
export const PLINTH = `${import.meta.env?.BASE_URL ?? "/"}art/loading/novice-stone-plinth-v2.webp`;

const looks = [
  [
    "ผมยาวถักเปีย",
    "บ๊อบปลายงุ้ม",
    "ประบ่าปลายสะบัด",
    "ฮิเมะคัต",
    "หางม้าลอนสูง",
    "ลอนยาว",
    "เปียข้าง",
    "มวยสูง",
    "แกละคู่",
  ],
  ["นักผจญภัย", "แสกกลาง", "ครอปสั้น", "เสยเปิดหน้าผาก", "ลอนสั้น", "วูล์ฟคัต", "หางม้าสูง", "ยาวประบ่า", "มวยรวบ"],
  [
    "Braided crown",
    "French bob",
    "Flipped lob",
    "Hime cut",
    "High curls",
    "Waves",
    "Side braid",
    "High bun",
    "Twin tails",
  ],
  [
    "Adventurer",
    "Curtains",
    "French crop",
    "Pompadour",
    "Short curls",
    "Wolf cut",
    "Ponytail",
    "Shoulder length",
    "Topknot",
  ],
];
const colors = [
  [
    "ดำ",
    "น้ำตาลเข้ม",
    "ช็อกโกแลต",
    "เกาลัด",
    "น้ำตาลอ่อน",
    "น้ำตาลแดง",
    "ทองแดง",
    "บลอนด์ทอง",
    "บลอนด์หม่น",
    "เทาเงิน",
  ],
  ["Black", "Espresso", "Chocolate", "Chestnut", "Light brown", "Auburn", "Copper", "Gold", "Ash blond", "Silver"],
];
/** (G1.41) ชื่อไทยของสีและทรง ใช้ในหน้าเปลี่ยนสีผมด้วยการ์ด */
export const DYE_NAMES: readonly string[] = colors[0]!;
export const HAIR_NAMES: Readonly<Record<"F" | "M", readonly string[]>> = { F: looks[0]!, M: looks[1]! };
/**
 * (G15.54) จอสัมผัส: ชิ้นเดิมทุกชิ้น จัดลำดับใหม่ · เพศอยู่ข้างตัวละคร ทรงผมกับสีผมอยู่ในช่องเลื่อนเดียว (.nm-choices)
 * ปุ่มคืนสีผมอยู่ข้างหัวข้อสีผม · ปุ่มย้อนกลับและสร้างตัวละครมีแถบของตัวเองด้านล่าง (ui/touch-entry.css)
 */
const TOUCH_BODY = `<div class="nm-sex"><button data-sex="M"><b>♂</b> <span></span></button><button data-sex="F"><b>♀</b> <span></span></button></div>
 <div class="nm-hero">
 <div class="nm-preview"><div class="nm-plinth" aria-hidden="true"></div><canvas width="500" height="520"></canvas></div>
 <small class="nm-art-status" role="status"></small></div>
 <div class="nm-choices"><section class="nm-card nm-hair">
 <h2 id="nm-hair-title"></h2><div class="nm-grid"></div></section>
 <section class="nm-card nm-colors">
 <div class="nm-dye-head"><h2 id="nm-dye-title"></h2><button type="button" class="nm-undo"></button></div><div class="nm-swatches dye"></div><div class="nm-parts" hidden></div><div class="nm-test" hidden><select></select><button type="button"></button></div></section></div>
 <span hidden class="nm-tag"></span><small class="nm-note"></small></main>`;
export function creatorMarkup(dice: string, touch = touchMode()) {
  return `<style>${css}</style><main class="nm-stage">
 <img class="nm-logo" src="${logo}" alt="UPCLASS ONLINE" width="1837" height="856" draggable="false">
 <div class="nm-langs"><button data-lang="th">ไทย</button> ︱ <button data-lang="en">EN</button></div>
 <form class="nm-form" novalidate>
 <h1 id="nm-heading"></h1>
 <div class="nm-name"><label for="nm-input"></label>
 <div class="nm-row"><input id="nm-input" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-describedby="nm-count nm-error"><small id="nm-count"></small>
 <button type="button" class="nm-roll">${dice}</button></div></div>
 <p id="nm-error" role="alert"></p>
 <button type="submit" class="nm-submit"><span></span></button></form>
 ${touch ? TOUCH_BODY : `<section class="nm-card nm-hair">
 <div class="nm-sex"><button data-sex="M"><b>♂</b> <span></span></button><button data-sex="F"><b>♀</b> <span></span></button></div>
 <h2 id="nm-hair-title"></h2><div class="nm-grid"></div></section>
 <div class="nm-hero">
 <div class="nm-preview"><div class="nm-plinth" aria-hidden="true"></div><canvas width="500" height="520"></canvas></div>
 <small class="nm-art-status" role="status"></small></div>
 <section class="nm-card nm-colors">
 <h2 id="nm-dye-title"></h2><div class="nm-swatches dye"></div><div class="nm-parts" hidden></div><div class="nm-test" hidden><select></select><button type="button"></button></div></section>
 <span hidden class="nm-tag"></span>
 <button class="nm-undo"></button><small class="nm-note"></small></main>`}`;
}
export class Creator {
  private hidden = new Set<Slot>();
  private band = false;
  private back = -1;
  get selected() {
    return this.tiles[this.picks[this.group]!];
  }
  get rear() {
    return this.tiles[this.back] ?? this.selected;
  }
  inspect(draw: () => void) {
    this.find(".nm-parts").hidden = false;
    this.find(".nm-test").hidden = false;
    this.btn(".nm-test button").onclick = draw;
    const sel = this.root.querySelector("select")!;
    sel.onchange = () => {
      this.back = sel.selectedIndex - 1;
      this.paint();
    };
    this.paint();
  }
  private started = false;
  private female = false;
  private picks = [0, 0];
  private color = 3;
  private job: TrialJob = "warrior";
  private novice = false;
  setNovice() { this.novice = true; }
  private ranged?: import("./creator-ranged.ts").DrawRanged;
  private tiles: Portrait[] = [];
  private parts?: HTMLImageElement;
  private view: HTMLCanvasElement;
  private buttons: HTMLButtonElement[] = [];
  private version = 0;
  /** (G9.80 ต่อ 2) รอบที่เปิดจอนี้ (start) · stop ที่ยกเลิกภาพ = จบรอบ */
  private round = 0;
  en = false;
  constructor(
    private root: HTMLElement,
    private rerender: () => void,
  ) {
    this.view = root.querySelector("canvas")!;
    if (touchMode()) this.touchName();
    for (const sex of ["M", "F"])
      this.btn('[data-sex="' + sex + '"]').onclick = () => {
        if (this.female === (sex === "F")) return;
        this.female = sex === "F";
        this.hidden.clear();
        this.back = -1;
        void this.load();
      };
    for (let i = 0; i < 9; i++) {
      const button = document.createElement("button");
      button.onclick = () => {
        // A style is a complete preset. Restore all matching pieces after a
        // manual fitting, keeping the chosen pigments and headwear.
        this.hidden.clear();
        this.back = -1;
        this.picks[this.group] = i;
        this.paint();
      };
      this.find(".nm-grid").append(button);
      this.buttons.push(button);
    }
    dyes.forEach((hex, i) => {
      const button = document.createElement("button");
      button.style.backgroundColor = "#" + hex;
      button.onclick = () => {
        this.color = i;
        this.paint(true);
      };
      this.find(".dye").append(button);
    });
    for (const slot of [...slotNames, "band"] as const) {
      const b = document.createElement("button");
      b.dataset.slot = slot;
      b.onclick = () => {
        if (slot === "band") this.band = !this.band;
        else if (this.hidden.has(slot)) this.hidden.delete(slot);
        else this.hidden.add(slot);
        this.paint();
      };
      this.find(".nm-parts").append(b);
    }
    for (const b of root.querySelectorAll<HTMLButtonElement>("[data-lang]")) {
      b.onclick = () => {
        this.en = b.dataset.lang === "en";
        this.paint();
        this.rerender();
      };
    }
    this.btn(".nm-undo").onclick = () => {
      this.color = 3;
      this.hidden.clear();
      this.band = false;
      this.back = -1;
      this.paint(true);
    };
  }
  /**
   * (G15.54) จอสัมผัส: แป้นพิมพ์ขึ้นเมื่อแตะช่องชื่อเท่านั้น (สุ่มชื่อแล้วแป้นไม่เด้งมาบัง)
   * iPhone เลื่อนหน้าตอนแป้นขึ้นแล้วค้างไว้ หัวจึงขาด: ออกจากช่องชื่อ = หน้ากลับขึ้นบนสุด
   */
  private touchName() {
    const field = this.root.querySelector("input")!;
    const top = () => {
      if (document.activeElement === field) return;
      window.scrollTo(0, 0);
      this.root.scrollTop = 0;
    };
    field.addEventListener("blur", () => {
      top();
      for (const ms of [80, 350]) setTimeout(top, ms);
    });
    this.find(".nm-row").addEventListener("click", (e) => {
      if ((e.target as Element).closest(".nm-roll")) field.blur();
    });
  }
  private find(s: string) {
    return this.root.querySelector<HTMLElement>(s)!;
  }
  private btn(s: string) {
    return this.root.querySelector<HTMLButtonElement>(s)!;
  }
  private get group() {
    return this.female ? 0 : 1;
  }
  get selection() {
    return { style: (this.female ? "F" : "M") + "0" + (this.picks[this.group]! + 1), dye: this.color, skin: 0 };
  }
  setClass(job: TrialJob) {
    if (job === this.job) return;
    this.job = job;
    // The approved dual-dagger rig has its own head, independent of the hair presets.
    for (const el of this.root.querySelectorAll<HTMLElement>(".nm-hair, .nm-colors, .nm-undo, .nm-note")) {
      el.style.visibility = job === "assassin" || job === "cleric" ? "hidden" : "";
    }
    this.ranged = undefined;
    if (this.started) void this.load();
  }
  start() {
    if (this.started) return;
    this.started = true;
    // (G15.54) เปิดหน้านี้แล้ว NameScreen โฟกัสช่องชื่อเอง: จอสัมผัสยังไม่ให้แป้นพิมพ์ขึ้นมาบังตัวเลือก
    if (touchMode()) queueMicrotask(() => this.root.querySelector("input")!.blur());
    // (G9.80 ต่อ 2) พื้นหลังโหลดผ่านรายการของหน้านี้ (ยกเลิกได้ตอนยืนยันชื่อ) แล้วค่อยใส่ (ไฟล์เดิม เริ่มเวลาเดิม)
    const round = ++this.round;
    void creatorPicture(village).then(() => {
      if (this.started && round === this.round) this.root.style.backgroundImage = 'url("' + village + '")';
    }, () => undefined);
    void creatorPicture(PLINTH).then(() => {
      if (this.started && round === this.round) this.find(".nm-plinth").style.backgroundImage = 'url("' + PLINTH + '")';
    }, () => undefined);
    void this.load();
  }
  /**
   * (G9.80 ต่อ 2 · หัวหน้าสั่ง) ยืนยันชื่อแล้ว (จอนี้ปิด): ภาพของหน้านี้ที่ยังไม่มาและตัวเราไม่ใช้ ยกเลิก ไม่แย่งเน็ตกับภาพในจอแรก
   * เก็บไว้: หน้า + ผมทรงที่เลือก (หัวของเราในเกม) ชุด Novice โครงตัว · ยกเลิก: ผมทรงอื่น แถบผม หุ่นหน้าสร้างตัว พื้นหลังหมู่บ้าน
   * เปิดจอนี้อีก = โหลดใหม่ (start)
   */
  stop() {
    if (!this.started) return;
    const dropped = dropCreatorPictures(keptAfterName(lookUrls(this.female, this.selection.style)));
    if (!dropped.length) return;
    this.started = false;
    this.round++;
    this.version++;
  }
  private async load() {
    const version = ++this.version;
    const prefix = this.female ? "F" : "M";
    this.tiles = [];
    this.buttons.forEach((b) => {
      b.disabled = true;
      b.replaceChildren();
    });
    this.view.getContext("2d")!.clearRect(0, 0, this.view.width, this.view.height);
    this.paint();
    try {
      const job = this.job;
      const [img, parts, ranged] = await Promise.all([
        sheet(this.female),
        this.parts ?? armor(),
        this.novice ? loadNovicePreview().then(()=>undefined) : job === "warrior" ? undefined : this.ranged ?? import("./creator-ranged.ts").then(m => m.prepare(job)),
      ]);
      if (version !== this.version) return;
      this.parts = parts;
      this.ranged = ranged;
      this.tiles = this.buttons.map((b, i) => {
        const tile = new Portrait(prefix + "0" + (i + 1), img);
        b.disabled = false;
        b.replaceChildren(tile.tile.canvas);
        return tile;
      });
      this.paint(true);
    } catch {
      if (version === this.version)
        this.find(".nm-art-status").textContent = this.en ? "Cannot load portraits" : "โหลดภาพไม่ได้ กรุณาลองใหม่";
    }
  }
  private paint(recolor = false) {
    this.root.lang = this.en ? "en" : "th";
    const e = this.en,
      idx = this.picks[this.group]!,
      names = looks[this.group + (e ? 2 : 0)]!;
    const label = (q: string, t: string) => (this.find(q).textContent = t);
    const mark = (q: string, n: number, list?: string[]) => {
      this.root.querySelectorAll<HTMLButtonElement>(q).forEach((b, i) => {
        b.setAttribute("aria-pressed", String(i === n));
        if (list) b.setAttribute("aria-label", (b.title = list[i]!));
      });
    };
    label("#nm-heading", e ? "Create character" : "สร้างตัวละคร");
    label("#nm-hair-title", e ? "Hairstyle" : "ทรงผม");
    label("#nm-dye-title", e ? "Hair color" : "สีผม");
    label("[data-sex=M] span", e ? "Male" : "ชาย");
    label("[data-sex=F] span", e ? "Female" : "หญิง");
    label(".nm-undo", e ? "↺  Reset hair color" : "↺  คืนสีผมต้นฉบับ");
    label(".nm-note", !this.find(".nm-test").hidden
      ? (e ? "Preview only" : "ทดลองรูปลักษณ์")
      : (e ? "Hairstyle and hair color are saved with your character" : "บันทึกทรงผมและสีผมพร้อมตัวละคร"));
    const field = this.root.querySelector("input")!;
    label(".nm-name label", e ? "Character name" : "ชื่อตัวละคร");
    field.placeholder = e ? "Enter a name" : "กรอกชื่อ";
    this.btn(".nm-roll").setAttribute("aria-label", e ? "Random name" : "สุ่มชื่อ");
    mark("[data-lang]", Number(e));
    mark("[data-sex]", Number(this.female));
    mark(
      ".nm-grid button",
      idx,
      names.map((n, i) => (this.female ? "F" : "M") + "0" + (i + 1) + " " + n),
    );
    mark(".dye button", this.color, colors[Number(e)]);
    if (recolor) for (const tile of this.tiles) tile.tint(this.color, 0);
    const current = this.tiles[idx];
    label(".nm-art-status", current ? "" : e ? "Loading…" : "กำลังโหลด…");
    const sel = this.root.querySelector("select")!;
    const prefix = this.female ? "F" : "M";
    if (sel.lang !== this.root.lang || sel.dataset.group !== prefix) {
      sel.lang = this.root.lang;
      sel.dataset.group = prefix;
      sel.setAttribute("aria-label", e ? "Back hair" : "เลือกผมหลัง");
      sel.replaceChildren(
        new Option(e ? "Matching back" : "ผมหลังตามทรง"),
        ...Array.from({ length: 9 }, (_, i) => new Option((e ? "Back " : "ผมหลัง ") + prefix + "0" + (i + 1))),
      );
      label(".nm-test button", e ? "Layers" : "ดูชิ้นส่วน");
    }
    sel.selectedIndex = this.back + 1;
    const captions = e
      ? ["Back", "Face", "Bangs", "Crown", "Locks", "Oak band"]
      : ["ผมหลัง", "ใบหน้า", "ผมหน้า", "ผมบน", "ปอยผม", "ผ้าคาด"];
    this.root.querySelectorAll<HTMLButtonElement>("[data-slot]").forEach((b, i) => {
      const slot = b.dataset.slot as Slot | "band";
      b.disabled = slot !== "band" && !current?.has(slot);
      const active = slot === "band" ? this.band : !b.disabled && !this.hidden.has(slot);
      b.setAttribute("aria-pressed", String(active));
      b.textContent = (active ? "✓ " : "") + captions[i]!;
    });
    if (!current || !this.parts) return;
    if (this.novice) drawNovicePreview(this.view, current);
    else if (this.ranged) this.ranged(this.view, this.parts, current);
    else current.draw(this.view, this.parts, false, false, this.hidden, this.band, "idle", 0, this.rear);
  }
}
