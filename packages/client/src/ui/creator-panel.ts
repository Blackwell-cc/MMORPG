import { Portrait, slotNames, type Slot, dyes, skin, sheet, armor } from "./creator-art.ts";
import village from "../../../../previews/creator-b/village.png";
import css from "./creator-style.css?raw";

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
export function creatorMarkup(dice: string) {
  return `<style>${css}</style><main class="nm-stage">
 <div class="nm-langs"><button data-lang="th">ไทย</button> ︱ <button data-lang="en">EN</button></div>
 <form class="nm-form" novalidate>
 <h1 id="nm-heading"></h1>
 <div class="nm-row"><input id="nm-input" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-describedby="nm-count nm-error"><small id="nm-count"></small>
 <button type="button" class="nm-roll">${dice}</button></div>
 <p id="nm-error" role="alert"></p>
 <button type="submit" class="nm-submit"><span></span></button></form>
 <section class="nm-card nm-hair">
 <div class="nm-sex"><button data-sex="M"><b>♂</b> <span></span></button><button data-sex="F"><b>♀</b> <span></span></button></div>
 <h2 id="nm-hair-title"></h2><div class="nm-grid"></div></section>
 <div class="nm-hero">
 <button class="nm-preview"><canvas width="450" height="520"></canvas></button>
 <div class="nm-turn"><button data-turn="left">↶</button><button id="nm-zoom"></button><button data-turn="right">↷</button></div>
 <div class="nm-look" aria-live="polite"></div></div>
 <section class="nm-card nm-colors"><h2 id="nm-skin-title"></h2><div class="nm-swatches skin"></div>
 <h2 id="nm-dye-title"></h2><div class="nm-swatches dye"></div><div class="nm-parts" hidden></div><div class="nm-test" hidden><select></select><button type="button"></button></div></section>
 <span hidden class="nm-tag"></span>
 <button class="nm-undo"></button><small class="nm-note"></small></main>`;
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
  private female = true;
  private picks = [0, 0];
  private color = 3;
  private tone = 0;
  private close = true;
  private left = false;
  private ranged = false;
  private tiles: Portrait[] = [];
  private parts?: HTMLImageElement;
  private view: HTMLCanvasElement;
  private buttons: HTMLButtonElement[] = [];
  private version = 0;
  en = false;
  constructor(
    private root: HTMLElement,
    private rerender: () => void,
  ) {
    this.view = root.querySelector("canvas")!;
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
    for (const [kind, hexes] of [
      ["dye", dyes],
      ["skin", skin],
    ] as const) {
      hexes.forEach((hex, i) => {
        const b = document.createElement("button");
        b.style.backgroundColor = "#" + hex;
        b.onclick = () => {
          if (kind === "dye") this.color = i;
          else this.tone = i;
          this.paint(true);
        };
        this.find("." + kind).append(b);
      });
    }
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
    for (const b of root.querySelectorAll<HTMLButtonElement>("[data-turn]")) {
      b.onclick = () => {
        this.left = b.dataset.turn === "left";
        this.paint();
      };
    }
    this.btn("#nm-zoom").onclick = this.btn(".nm-preview").onclick = () => {
      this.close = !this.close;
      this.paint();
    };
    this.btn(".nm-undo").onclick = () => {
      this.color = 3;
      this.tone = 0;
      this.left = false;
      this.hidden.clear();
      this.band = false;
      this.back = -1;
      this.paint(true);
    };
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
    return { style: (this.female ? "F" : "M") + "0" + (this.picks[this.group]! + 1), dye: this.color, skin: this.tone };
  }
  portraitOnly() {
    this.ranged = true;
    this.close = true;
    if (this.started) this.paint();
  }
  start() {
    if (this.started) return;
    this.started = true;
    this.root.style.backgroundImage = 'url("' + village + '")';
    void this.load();
  }
  private async load() {
    const version = ++this.version;
    const prefix = this.female ? "F" : "M";
    this.tiles = [];
    this.buttons.forEach((b) => {
      b.disabled = true;
      b.replaceChildren();
    });
    this.view.getContext("2d")!.clearRect(0, 0, 450, 520);
    this.paint();
    try {
      const [img, parts] = await Promise.all([sheet(this.female), this.parts ?? armor()]);
      if (version !== this.version) return;
      this.parts = parts;
      this.tiles = this.buttons.map((b, i) => {
        const tile = new Portrait(prefix + "0" + (i + 1), img);
        b.disabled = false;
        b.replaceChildren(tile.tile.canvas);
        return tile;
      });
      this.paint(true);
    } catch {
      if (version === this.version)
        this.find(".nm-look").textContent = this.en ? "Cannot load portraits" : "โหลดภาพไม่ได้ กรุณาลองใหม่";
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
    label("#nm-skin-title", e ? "Skin tone" : "สีผิว");
    label("#nm-dye-title", e ? "Hair color" : "สีผม");
    label("[data-sex=M] span", e ? "Male" : "ชาย");
    label("[data-sex=F] span", e ? "Female" : "หญิง");
    label(".nm-undo", e ? "↺  Reset colors" : "↺  คืนสีต้นฉบับ");
    label(".nm-note", !this.find(".nm-test").hidden
      ? (e ? "Preview only" : "ทดลองรูปลักษณ์")
      : (e ? "Hair and skin are saved with your character" : "บันทึกทรงผม สีผม และสีผิวพร้อมตัวละคร"));
    const field = this.root.querySelector("input")!;
    field.setAttribute("aria-label", (field.placeholder = e ? "Character name" : "ชื่อตัวละคร"));
    this.btn(".nm-roll").setAttribute("aria-label", e ? "Random name" : "สุ่มชื่อ");
    const zoom = this.close ? (e ? "Full body" : "เต็มตัว") : e ? "Close-up" : "ดูใบหน้า";
    label("#nm-zoom", zoom);
    this.btn(".nm-preview").setAttribute("aria-label", zoom);
    this.btn(".nm-preview").disabled = this.ranged;
    this.btn("#nm-zoom").hidden = this.ranged;
    mark("[data-turn]", this.left ? 0 : 1, e ? ["Face left", "Face right"] : ["หันซ้าย", "หันขวา"]);
    mark("[data-lang]", Number(e));
    mark("[data-sex]", Number(this.female));
    mark(
      ".nm-grid button",
      idx,
      names.map((n, i) => (this.female ? "F" : "M") + "0" + (i + 1) + " " + n),
    );
    mark(
      ".skin button",
      this.tone,
      skin.map((_, i) => (e ? "Skin " : "สีผิว ") + (i + 1)),
    );
    mark(".dye button", this.color, colors[Number(e)]);
    if (recolor) for (const tile of this.tiles) tile.tint(this.color, this.tone);
    const current = this.tiles[idx];
    label(
      ".nm-look",
      current
        ? current.id + "  ·  " + names[idx] + "   /   " + colors[Number(e)]![this.color]
        : e
          ? "Loading…"
          : "กำลังโหลด…",
    );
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
    if (current && this.parts)
      current.draw(this.view, this.parts, this.close, this.left, this.hidden, this.band, "idle", 0, this.rear);
  }
}
