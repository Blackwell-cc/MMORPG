import { playerBadge } from "./player-badge.ts";
// แผนที่ใหญ่ (ปุ่ม M เปิด/ปิด, Esc ปิด) · เจ้าของไฟล์: ลูกทีม ค
// v71 (13 ธ.ค. 2026): กรอบ เข็มทิศ ปุ่มปิด หมุด ป้ายชื่อ ป้าย "ยังไม่เปิด" + กุญแจ และไอคอนคำอธิบาย 4 อัน
// จากชุด map-ui-v71 ของธาร (coord/map-ui-v71.md) ขนาดตามเดโม previews/journey-v73/travel/travel.css
// ภาพแผนที่ = WebP v71 ของแมพ (ทั้งแมพ 16:9 เท่าโลก) ป้ายและจุดวางเป็นร้อยละของแมพ ภาพไม่ยืด
import type { QuestMapPin } from "../logic/main-quest-marker.ts";
import { QUEST_MAP_MARK_SIZE, setQuestSignImage } from "../art/ui/quest-sign-art.ts";
import type { Atlas } from "./atlas.ts";
import { ensureHudStyle } from "../art/hud/assets.ts";
import { TH } from "../logic/text-th.ts";
import { handWords, touchMode } from "../logic/touch-mode.ts";
import { fitWorldMap, labelsUnderMarks, mapPercent, placeNpcs, worldFromMap, type WorldMapMarker, type WorldMapNpc } from "../logic/world-map.ts";
import { borderImage, MAP_UI, mapUiArt, QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { NPC_LITE_ROOT } from "../art/world/npc-lite.ts";
import { needWindowPictures, windowPicture } from "../art/ui/board-picture.ts";

export interface WorldMapView {
  mapId: string;
  mapName: string;
  width: number;
  height: number;
  imageUrl: string;
  markers: readonly WorldMapMarker[];
  /** (G9.105) คนและกระดานที่ใช้งานได้ในแมพนี้ */
  npcs?: readonly WorldMapNpc[];
  questPins?: readonly QuestMapPin[];
}

export interface WorldMapDot {
  id: string;
  x: number;
  y: number;
}

const destination = {
  direct: new URL("../art/ui/map-destination/direct.svg", import.meta.url).href,
  adjusted: new URL("../art/ui/map-destination/adjusted.svg", import.meta.url).href,
};
const walkHint = handWords("คลิกขวาเพื่อเดินไปยังจุดหมาย", "แตะบนแผนที่เพื่อเดินไปยังจุดนั้น");
/** (G15.51) จอสัมผัส: แผนที่กว้างอย่างน้อยเท่านี้ (เลื่อนดูด้วยนิ้ว) ป้ายจึงไม่ทับกันและอ่านออก */
const TOUCH_MAP_WIDTH = 760;
const STYLE_ID = "upclass-world-map-style";

/** ความสูงหัว + ท้ายกรอบ (เดโม --chrome) และระยะขอบกรอบถึงช่องแผนที่ ตามขนาดจอ */
export function worldMapChrome(w: number, h: number): { chrome: number; inset: number } {
  if (w <= 1000 || h <= 640) return { chrome: w <= 650 || h <= 500 ? 116 : 101, inset: 12 };
  if (w <= 1350 || h <= 790) return { chrome: 108, inset: 17 };
  return { chrome: 122, inset: 17 };
}

function img(src: string, className: string, parent?: HTMLElement): HTMLImageElement {
  const i = el("img", className, parent);
  i.alt = "";
  i.draggable = false;
  // (G9.80 ต่อ 2) หน้าต่างนี้สร้างพร้อมฉาก (ซ่อนอยู่): ไอคอนรอภาพในจอแรกครบ · เปิดแผนที่ = เริ่มทันที
  return windowPicture(src, i);
}

export class WorldMap {
  private readonly root: HTMLDivElement;
  private atlas?: Atlas;
  /** (G15.51) กรอบเลื่อนแผนที่ของจอสัมผัส · undefined = จอคอม */
  private readonly pan?: HTMLDivElement;
  private centred = false;
  /** (G9.107) แมพที่เคยไป · undefined = เซิร์ฟเวอร์ยังไม่บอก */
  private visited: readonly string[] | undefined;
  private level = 0;
  private readonly frame: HTMLDivElement;
  private readonly title: HTMLHeadingElement;
  private readonly port: HTMLDivElement;
  private readonly img: HTMLImageElement;
  private readonly labels: HTMLDivElement;
  private readonly dots: HTMLDivElement;
  /** (G9.105) หน้าและชื่อ NPC */
  private readonly people: HTMLDivElement;
  private readonly questPins: HTMLDivElement;
  private questPinKey="";
  private questPinPoints:readonly QuestMapPin[]=[];
  private peopleNodes: Array<{ npc: WorldMapNpc; face: HTMLDivElement; name: HTMLDivElement }> = [];
  private readonly selfMark: HTMLDivElement;
  /** G9.55 · วางปลายหมุดที่จุดจบของทางเดินจริง */
  private readonly walkHint: HTMLSpanElement;
  private readonly walkPin: HTMLDivElement;
  private pinAt: { x: number; y: number } | undefined;
  /** (G2.11) คลิกขวาบนช่องแผนที่ของแมพที่ยืนอยู่ = เดินไปจุดนั้น (จุดในโลก) · ฉากเป็นคนเดิน */
  onWalk?: (p: { x: number; y: number }) => void;
  onTravel?: (path: string[]) => boolean;
  /** (G8.18) วาร์ปไปแมพที่เลือกในแผนที่โลก (เสียเหรียญ) */
  onWarp?: (mapId: string) => void;
  onCancelTravel?: () => void;
  private fight: string | undefined;
  private readonly journey: HTMLDivElement;
  private readonly destinationLabel: HTMLSpanElement;
  private readonly otherMarks = new Map<string, HTMLDivElement>();
  /** ตำแหน่งป้ายแต่ละอัน (ร้อยละ) ไว้หาว่าจุดผู้เล่นทับป้ายไหน */
  private labelSpots: Array<{ node: HTMLDivElement; left: number; top: number; below: boolean }> = [];
  private view?: WorldMapView;
  private viewKey = "";
  private lastHost = "";
  private readonly onBackdrop = (e: PointerEvent) => {
    if (e.target === this.root) this.close();
  };
  /**
   * Esc ปิดแผนที่เองด้วย (13 ธ.ค.) ไม่พึ่งปุ่ม ESC ของ Phaser อย่างเดียว:
   * Phaser ไม่นับ Esc ถ้าปุ่มค้างสถานะ "กดอยู่" จากครั้งก่อนที่ keyup หายไป หรือมีตัวอื่นเรียก preventDefault ไปแล้ว
   */
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && !this.root.hidden) this.close();
  };

  constructor(private readonly host: HTMLElement) {
    ensureHudStyle();
    ensureStyle();
    this.journey = el("div", "wmap-journey", host);
    this.journey.hidden = true;
    this.destinationLabel = el("span", "", this.journey);
    this.destinationLabel.setAttribute("role", "status");
    const stop = el("button", "", this.journey);
    stop.type = "button";
    stop.textContent = "หยุดเดิน";
    stop.onclick = () => this.onCancelTravel?.();
    for (const event of ["pointerdown", "mousedown", "contextmenu"]) {
      this.journey.addEventListener(event, e => { e.stopPropagation(); e.preventDefault(); });
    }
    this.root = el("div", "wmap", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    this.root.setAttribute("aria-modal", "false");
    this.root.addEventListener("pointerdown", this.onBackdrop);
    window.addEventListener("keydown", this.onKey, true);
    // คลิกบนแผนที่ไม่ส่งต่อไปเป็นการตีในเกม
    this.root.addEventListener("mousedown", (e) => e.stopPropagation());
    this.frame = el("div", "wmap-frame", this.root);
    const head = el("div", "wmap-head", this.frame);
    const heading = el("div", "wmap-heading", head);
    img(mapUiArt(MAP_UI.compass), "wmap-compass", heading);
    el("span", "wmap-word", heading).textContent = TH.worldMap.heading;
    el("i", "wmap-diamond", heading);
    this.title = el("h1", "wmap-title", heading);
    const keys = el("div", "wmap-keys", head);
    // "M หรือ Esc ปิด": ปุ่มเป็นชิป kbd ข้อความรอบ ๆ มาจาก TH
    const [m, rest] = TH.worldMap.closeHint.split(" หรือ ");
    el("kbd", "", keys).textContent = m ?? "M";
    keys.append("หรือ");
    const [esc, word] = (rest ?? "Esc ปิด").split(" ");
    el("kbd", "", keys).textContent = esc ?? "Esc";
    keys.append(word ?? "");
    const continent = el("button", "wmap-continent", keys);
    continent.type = "button";
    continent.textContent = "แผนที่โลก";
    continent.onclick = async () => {
      if (!this.view || continent.disabled) return;
      continent.disabled = true;
      try {
        const { Atlas } = await import("./atlas.ts");
        if (!this.isOpen || !this.root.isConnected) return;
        this.atlas ??= new Atlas(this.root, () => {
          this.frame.hidden = false;
          continent.focus();
        }, () => this.close(), path => this.onTravel?.(path) ?? false, mapId => this.onWarp?.(mapId));
        this.atlas.setVisited(this.visited);
        this.atlas.setFight(this.fight);
        this.atlas.open(this.view.mapId, this.level);
        this.frame.hidden = true;
      } catch {
        continent.textContent = "โหลดแผนที่อีกครั้ง";
      } finally {
        continent.disabled = false;
      }
    };
    const close = el("button", "wmap-close", keys);
    close.type = "button";
    close.setAttribute("aria-label", TH.worldMap.closeLabel);
    img(mapUiArt(MAP_UI.close), "", close);
    close.addEventListener("click", () => this.close());
    if (touchMode()) this.pan = el("div", "wmap-pan", this.frame);
    this.port = el("div", "wmap-port", this.pan ?? this.frame);
    this.img = el("img", "wmap-img", this.port);
    this.img.alt = "";
    this.img.decoding = "async";
    el("div", "wmap-dim", this.port);
    this.labels = el("div", "wmap-layer", this.port);
    this.people = el("div", "wmap-layer", this.port);
    this.questPins=el("div","wmap-layer",this.port);
    this.dots = el("div", "wmap-layer", this.port);
    this.selfMark = el("div", "wmap-self", this.dots);
    this.selfMark.innerHTML = playerBadge;
    this.selfMark.setAttribute("aria-label", TH.worldMap.you);
    this.selfMark.hidden = true;
    this.walkPin = el("div", "wmap-walk-pin", this.dots);
    this.walkPin.hidden = true;
    // (G2.11) คลิกขวาบนช่องแผนที่: แปลงเป็นจุดในโลกแล้วให้ฉากเดิน · ไม่ส่งต่อให้เกม (ไม่มีแสงคลิกพื้นหลังแผนที่ ไม่มีเมนู)
    this.port.addEventListener("pointerdown", (e) => {
      if (e.button !== 2) return; // (G15.51) นิ้ว: แตะ = เดินไป อยู่ใน this.pan (ลากเลื่อนแผนที่ไม่นับเป็นแตะ)
      e.preventDefault();
      e.stopPropagation();
      if (!this.view || this.frame.hidden) return;
      const box = this.port.getBoundingClientRect();
      const at = worldFromMap({ x: e.clientX - box.left, y: e.clientY - box.top }, box, this.view);
      if (at) this.onWalk?.(at);
    });
    // (G15.51) จอสัมผัส: แตะ (ไม่ใช่ลากเลื่อน) = เดินไปจุดนั้น
    if (this.pan) this.port.addEventListener("click", (e) => {
      if (!this.view || this.frame.hidden) return;
      const box = this.port.getBoundingClientRect();
      const at = worldFromMap({ x: e.clientX - box.left, y: e.clientY - box.top }, box, this.view);
      if (at) this.onWalk?.(at);
    });
    this.root.addEventListener("contextmenu", (e) => e.preventDefault());
    const foot = el("div", "wmap-foot", this.frame);
    const legend = el("div", "wmap-legend", foot);
    legendItem(legend, MAP_UI.self, TH.worldMap.you);
    legendItem(legend, MAP_UI.other, TH.worldMap.others);
    legendItem(legend, MAP_UI.landmark, TH.worldMap.landmark);
    legendItem(legend, MAP_UI.exit, TH.worldMap.exit);
    for(const [kind,label] of [["accept","รับเควส"],["report","ส่งเควส"],["survey","สำรวจ"]] as const){const item=el("span","wmap-legend-item",legend);const chip=el("span","wmap-quest-legend "+kind,item);setQuestSignImage(chip,kind);item.append(label);}
    this.walkHint = el("span", "wmap-walk-hint", foot);
    this.walkHint.setAttribute("role", "status");
    this.walkHint.textContent = walkHint;
  }

  showJourney(label?: string): void {
    this.journey.hidden = !label;
    this.destinationLabel.textContent = label ?? "";
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** เปิดแผนที่ของแมพนี้ (เปิดอยู่แล้วแต่แมพเปลี่ยน วาดป้ายใหม่) */
  open(view: WorldMapView): void {
    needWindowPictures();
    if (this.view?.mapId !== view.mapId) this.atlas?.hide();
    this.setView(view);
    this.root.hidden = false;
    this.lastHost = "";
    this.centred = false;
    this.layout();
  }

  close(): void {
    this.atlas?.hide();
    this.root.hidden = true;
  }

  /** (G2.11) หมุดปลายทาง (จุดในโลกที่เดินไปจริง) · undefined = ซ่อน (ถึง หยุด หรือยกเลิก) */
  setPin(p: { x: number; y: number } | undefined, kind: keyof typeof destination = "direct"): void {
    this.walkPin.dataset.kind = kind;
    this.walkHint.dataset.kind = kind;
    this.pinAt = p ? { x: p.x, y: p.y } : undefined;
    this.placePin();
  }

  private placePin(): void {
    if (!this.pinAt || !this.view) {
      this.walkPin.hidden = true;
      this.walkHint.textContent = walkHint;
      return;
    }
    const p = mapPercent(this.pinAt, this.view);
    place(this.walkPin, p.left, p.top);
    this.walkPin.hidden = false;
    this.walkHint.textContent = this.walkPin.dataset.kind === "adjusted"
      ? "กำลังเดินไปจุดใกล้สุดที่ไปได้"
      : "กำลังเดินไปยังหมุด";
  }

  toggle(view: WorldMapView): void {
    if (this.isOpen) this.close();
    else this.open(view);
  }

  /** (G9.107) แมพที่เคยไป (S2C.mapsSeen) */
  setVisited(maps: readonly string[]): void {
    this.visited = maps;
    this.atlas?.setVisited(maps);
  }

  /** (G8.42) ข้อความรอออกจากการต่อสู้ใต้ปุ่มวาร์ป · undefined = วาร์ปได้ */
  setFight(text: string | undefined): void {
    this.fight = text;
    this.atlas?.setFight(text);
  }

  /** ตำแหน่งตัวเราและผู้เล่นอื่น เรียกได้ทุกเฟรม ไม่เปิดอยู่ก็ไม่ทำอะไร */
  update(self: { x: number; y: number } | undefined, others: readonly WorldMapDot[], level = 0): void {
    if (this.level !== level) { this.level = level; this.atlas?.setLevel(level); }
    if (this.frame.hidden) return;
    if (!this.isOpen || !this.view) return;
    this.layout();
    const world = this.view;
    if (self) {
      const p = mapPercent(self, world);
      place(this.selfMark, p.left, p.top);
      this.selfMark.hidden = false;
      if (this.pan && !this.centred) {
        this.centred = true;
        this.pan.scrollTo((p.left / 100) * this.port.offsetWidth - this.pan.clientWidth / 2, (p.top / 100) * this.port.offsetHeight - this.pan.clientHeight / 2);
      }
    } else {
      this.selfMark.hidden = true;
    }
    const seen = new Set<string>();
    for (const o of others) {
      seen.add(o.id);
      let m = this.otherMarks.get(o.id);
      if (!m) {
        m = el("div", "wmap-other", this.dots);
        this.otherMarks.set(o.id, m);
      }
      const p = mapPercent(o, world);
      place(m, p.left, p.top);
    }
    for (const [id, m] of this.otherMarks) {
      if (!seen.has(id)) {
        m.remove();
        this.otherMarks.delete(id);
      }
    }
    // จุดผู้เล่นทับป้าย (เช่นยืนที่จุดเกิด "ลานใบอ่อน"): ยกป้ายขึ้นพร้อมพื้นเข้ม ลูกศรยังอยู่ที่หมุด
    const marks = [...(self ? [mapPercent(self, world)] : []), ...others.map((o) => mapPercent(o, world))];
    if (this.pinAt) marks.push(mapPercent(this.pinAt, world));
    const size = { width: this.port.clientWidth, height: this.port.clientHeight };
    const under = labelsUnderMarks(this.labelSpots, marks, size);
    this.labelSpots.forEach((s, i) => s.node.classList.toggle("dodge", under[i] === true));
  }

  /** (G9.105) กล่องของหน้าและชื่อ NPC บนจอ (ให้สคริปต์ทดสอบตรวจว่าไม่ทับกัน) */
  peopleBoxes(): { id: string; face: DOMRect; name: DOMRect }[] {
    return this.peopleNodes.map((p) => ({ id: p.npc.id, face: p.face.getBoundingClientRect(), name: p.name.getBoundingClientRect() }));
  }

  /** ข้อมูลไว้ให้สคริปต์ทดสอบอ่าน (ตอนพัฒนา) */
  debug(): { open: boolean; labels: string[]; dodged: string[]; exits: string[]; closedExits: string[]; others: number; self?: { left: number; top: number }; size: { width: number; height: number }; port: { x: number; y: number }; pin?: { x: number; y: number } } {
    const box = this.port.getBoundingClientRect();
    const left = parseFloat(this.selfMark.style.left);
    const top = parseFloat(this.selfMark.style.top);
    return {
      open: this.isOpen,
      labels: [...this.labels.querySelectorAll(".wmap-name")].map((n) => n.textContent ?? ""),
      dodged: [...this.labels.querySelectorAll(".wmap-label.dodge .wmap-name")].map((n) => n.textContent ?? ""),
      exits: [...this.labels.querySelectorAll(".wmap-label.exit .wmap-name")].map((n) => n.textContent ?? ""),
      // ทางออกที่ติดป้าย "ยังไม่เปิด"
      closedExits: [...this.labels.querySelectorAll(".wmap-label.exit")]
        .filter((n) => n.querySelector(".wmap-closed"))
        .map((n) => n.querySelector(".wmap-name")?.textContent ?? ""),
      others: this.otherMarks.size,
      ...(this.selfMark.hidden ? {} : { self: { left, top } }),
      size: { width: Math.round(box.width), height: Math.round(box.height) },
      // (G2.11) มุมซ้ายบนของช่องแผนที่บนจอ (ให้สคริปต์ทดสอบคลิกขวาจริงได้) และหมุดปลายทาง
      port: { x: Math.round(box.left), y: Math.round(box.top) },
      ...(this.pinAt && !this.walkPin.hidden ? { pin: { ...this.pinAt } } : {}),
    };
  }

  destroy(): void {
    this.root.removeEventListener("pointerdown", this.onBackdrop);
    window.removeEventListener("keydown", this.onKey, true);
    this.journey.remove();
    this.root.remove();
    this.otherMarks.clear();
  }

  private setView(view: WorldMapView): void {
    if (this.view && this.view.mapId !== view.mapId) this.pinAt = undefined;
    const key = `${view.mapId}|${view.imageUrl}|${view.width}|${view.height}|${view.markers.length}|${view.npcs?.length ?? 0}`;
    this.view = view;
    this.setQuestPins(view.questPins??[]);
    if (key === this.viewKey) return;
    this.viewKey = key;
    this.title.textContent = view.mapName;
    this.root.setAttribute("aria-label", TH.worldMap.title(view.mapName));
    this.img.src = view.imageUrl;
    const nodes = view.markers.map((m) => this.makeLabel(m, view));
    this.labels.replaceChildren(...nodes);
    this.peopleNodes = (view.npcs ?? []).map((npc) => this.makePerson(npc));
    this.people.replaceChildren(...this.peopleNodes.flatMap((p) => [p.face, p.name]));
    this.lastHost = ""; // วางชื่อ NPC ใหม่ในรอบ layout ถัดไป
    this.labelSpots = nodes.map((node, i) => ({ node, ...mapPercent(view.markers[i]!, view), below: node.classList.contains("below") }));
    this.placePin();
  }

  setQuestPins(pins:readonly QuestMapPin[]):void {
    if(!this.view)return;
    this.questPinPoints=pins;
    const key=this.view.mapId+"|"+pins.map(p=>[p.id,p.kind,p.x,p.y,p.label].join(":")).join("|");
    if(key===this.questPinKey)return;
    this.questPinKey=key;
    this.lastHost="";
    this.questPins.replaceChildren(...pins.map(pin=>{
      const marker=el("button","wmap-quest-pin "+pin.kind);marker.type="button";
      const at=mapPercent(pin,this.view!);place(marker,at.left,at.top);
      setQuestSignImage(marker,pin.kind);
      marker.title=(pin.kind==="accept"?"รับเควส":pin.kind==="report"?"ส่งเควส":"สำรวจ")+" · "+pin.label;
      marker.setAttribute("aria-label",marker.title);
      marker.addEventListener("click",e=>{e.stopPropagation();this.onWalk?.({x:pin.x,y:pin.y});});
      return marker;
    }));
  }

  private makeLabel(m: WorldMapMarker, world: { width: number; height: number }): HTMLDivElement {
    const p = mapPercent(m, world);
    const node = el("div", m.exit ? "wmap-label exit" : "wmap-label");
    place(node, p.left, p.top);
    // ป้ายใกล้ขอบแมพหันเข้าด้านใน ไม่ให้ตกขอบ
    if (p.left < 10) node.classList.add("from-left");
    else if (p.left > 90) node.classList.add("from-right");
    // Keep the south gate labels clear of players arriving directly above them.
    if (m.exit?.id === "mill-bridge" || m.exit?.id === "amber-arch") node.classList.add("bridge-landing");
    if (p.top < 12) node.classList.add("below");
    img(mapUiArt(m.exit ? MAP_UI.exit : MAP_UI.landmark), "wmap-pin", node);
    const tag = el("span", "wmap-tag", node);
    const name = el("b", "wmap-name", tag);
    name.textContent = m.name;
    // ทางที่ยังไม่เปิด: ป้าย "ยังไม่เปิด" + กุญแจ ใต้หมุด
    if (m.exit && !m.exit.open) {
      const closed = el("small", "wmap-closed", node);
      img(mapUiArt(MAP_UI.lock), "", closed);
      closed.append(TH.worldMap.notOpen);
    }
    return node;
  }

  private makePerson(npc: WorldMapNpc): { npc: WorldMapNpc; face: HTMLDivElement; name: HTMLDivElement } {
    const face = el("div", npc.face === "board" ? "wmap-face board" : "wmap-face");
    face.dataset.npc = npc.id;
    img(npc.face === "board" ? questArt(QUEST_UI.crest) : `${NPC_LITE_ROOT}portraits/${npc.face}.webp`, "", face);
    const name = el("div", "wmap-person");
    el("b", "", name).textContent = npc.name;
    if (npc.job) el("small", "", name).textContent = npc.job;
    return { npc, face, name };
  }

  /** (G9.105) วางหน้าและชื่อ NPC ไม่ให้ทับกันและไม่ทับป้ายสถานที่ (ตามขนาดช่องจริง) */
  private placePeople(size: { width: number; height: number }): void {
    if (!this.view) return;
    const at = (p: { left: number; top: number }) => ({ x: (p.left / 100) * size.width, y: (p.top / 100) * size.height });
    const face = this.peopleNodes[0]?.face.offsetWidth || 28;
    const questCenters=this.questPinPoints.map(pin=>at(mapPercent(pin,this.view!)));
    const solid: Array<{ x: number; y: number; w: number; h: number }> = questCenters.map(p=>({x:p.x-QUEST_MAP_MARK_SIZE/2-3,y:p.y-QUEST_MAP_MARK_SIZE*1.45-3,w:QUEST_MAP_MARK_SIZE+6,h:QUEST_MAP_MARK_SIZE+6}));
    const marks = this.labelSpots.map((s, i) => {
      const tag = s.node.querySelector<HTMLElement>(".wmap-tag");
      const p = at(s), w = tag?.offsetWidth ?? 80, h = tag?.offsetHeight ?? 28, exit = !!this.view!.markers[i]?.exit;
      // ป้ายประตูใกล้ขอบหันเข้าด้านใน และประตูใต้เลื่อนขวา (CSS from-left from-right bridge-landing)
      const has = (c: string) => s.node.classList.contains(c);
      const left = (width: number) => (has("from-left") ? p.x - 14 : has("from-right") ? p.x - width + 14 : p.x - width / 2);
      const shut = s.node.querySelector<HTMLElement>(".wmap-closed");
      if (shut) solid.push({ x: left(shut.offsetWidth), y: p.y + (s.below ? 50 : 14), w: shut.offsetWidth, h: shut.offsetHeight });
      const above = has("bridge-landing") ? { x: p.x + 22, y: p.y + 15 - h, w, h } : { x: left(w), y: p.y - 13 - h, w, h };
      return {
        above, below: { x: left(w), y: p.y + 15, w, h },
        pin: { x: p.x - 9, y: p.y - 9, w: 18, h: 18 }, canFlip: !exit && s.top >= 12 && s.top <= 90,
        canShift:questCenters.some(q=>Math.abs(q.x-p.x)<=w/2+58&&Math.abs(q.y-p.y)<=h+52),reserveDodge:this.view?.mapId==="town-01",flipped: s.below,
      };
    });
    const spots = placeNpcs(size, this.peopleNodes.map((p) => ({ at: at(mapPercent(p.npc, this.view!)), name: { w: p.name.offsetWidth, h: p.name.offsetHeight } })), marks, face, solid);
    this.peopleNodes.forEach((p, i) => {
      p.face.style.transform = `translate(${Math.round(spots.faces[i]!.x - face / 2)}px,${Math.round(spots.faces[i]!.y - face / 2)}px)`;
      p.name.style.transform = `translate(${Math.round(spots.names[i]!.x)}px,${Math.round(spots.names[i]!.y)}px)`;
    });
    this.labelSpots.forEach((s, i) => {
      s.below = spots.tags[i]!.below;
      s.node.style.setProperty("--dx", `${spots.tags[i]!.dx}px`);
      s.node.classList.toggle("below", s.below);
    });
  }

  /** ขนาดช่องแผนที่ตามพื้นที่จอ คงอัตราส่วนของแมพ */
  private layout(): void {
    const v = this.view;
    if (!v) return;
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    const key = `${w}x${h}|${v.width}x${v.height}`;
    if (key === this.lastHost) return;
    this.lastHost = key;
    if (this.pan) {
      const pw = this.pan.clientWidth || w;
      const ph = this.pan.clientHeight || h;
      const ratio = v.width / v.height;
      const width = Math.round(Math.max(Math.min(pw, ph * ratio), TOUCH_MAP_WIDTH, pw > ph ? pw : 0));
      const size = { width, height: Math.round(width / ratio) };
      this.port.style.width = `${size.width}px`;
      this.port.style.height = `${size.height}px`;
      this.centred = false;
      this.placePeople(size);
      return;
    }
    // เดโม v73: ช่อง = min(1600, 95vw − 36, (95dvh − หัวท้าย) × 16/9) กรอบกว้างกว่าช่องข้างละ inset
    const c = worldMapChrome(w, h);
    const size = fitWorldMap(w, h, v.width / v.height, { fill: 0.95, chrome: c.chrome, maxWidth: Math.min(1_600, w * 0.95 - 36) });
    this.port.style.width = `${size.width}px`;
    this.port.style.height = `${size.height}px`;
    this.frame.style.setProperty("--inset", `${c.inset}px`);
    this.placePeople(size);
  }
}

function place(node: HTMLElement, left: number, top: number): void {
  node.style.left = `${left}%`;
  node.style.top = `${top}%`;
}

function legendItem(parent: HTMLElement, icon: { file: string }, text: string): void {
  const item = el("span", "wmap-legend-item", parent);
  if (icon === MAP_UI.self) item.innerHTML = playerBadge;
  else img(mapUiArt(icon), "", item);
  item.append(text);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  parent?.append(node);
  return node;
}

/** (G9.105) ครอปหน้าในวงกลมจากภาพครึ่งตัว 254 × 292 · ภาพเดิมไม่แก้ */
/** ชุดภาพ map-ui-v71 · ภาพทุกชิ้น 2 เท่า กรอบและป้ายยืดด้วย 9-slice (border-image) */
function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.wmap-journey:not([hidden]){position:absolute;top:12%;left:50%;transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:12px;background:#0c302fef;border:1px solid #dcb46e;box-shadow:0 3px 9px #0005;border-radius:20px;color:#fff1cf;padding:4px 5px 4px 15px;font:500 14px Prompt,Tahoma,sans-serif;max-width:86%;width:max-content}
.wmap-journey button{cursor:pointer;border:1px solid #d6b075;background:#663728;border-radius:16px;color:#fff1cf;font:inherit;padding:4px 12px;white-space:nowrap}
.wmap-journey button:hover{background:#984532}
.wmap{position:absolute;inset:0;z-index:50;display:grid;place-items:center;background:#071715aa;backdrop-filter:blur(2.5px);font:600 16px Prompt,Tahoma,sans-serif;color:#fff2cf;user-select:none;-webkit-user-select:none}
.wmap[hidden],.wmap [hidden]{display:none!important}
.wmap *{box-sizing:border-box}
.wmap-legend-item svg{width:19px;height:19px}
.wmap-continent{padding:6px 14px;border-radius:20px;border:1px solid #ebcc8e;background:#18483f;color:#ffdf99;font:600 15px Prompt,Tahoma,sans-serif;cursor:pointer;white-space:nowrap;margin-right:8px}
.wmap-continent:hover,.wmap-continent:focus-visible{background:#f8da98;color:#102a26}
@media(max-width:520px){.wmap-continent{padding:4px 8px;font-size:12px;margin-right:2px}}
.wmap-frame{--inset:17px;position:relative;isolation:isolate;padding:0 var(--inset)}
.wmap-frame::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;filter:drop-shadow(0 9px 16px #03120ea8);border:48px solid transparent;border-image:${borderImage(mapUiArt(MAP_UI.frame), MAP_UI.frame.nineSlice)}}
.wmap-head,.wmap-foot,.wmap-heading,.wmap-keys,.wmap-legend,.wmap-legend-item{display:flex;align-items:center}
.wmap-head,.wmap-foot{justify-content:space-between}
.wmap-head{height:64px;padding:6px 19px 0 22px;gap:12px}
.wmap-heading{gap:15px;color:#efd093;font-size:17px;min-width:0;white-space:nowrap}
.wmap-compass{width:44px;height:44px;flex:none}
.wmap-diamond{width:9px;height:9px;flex:none;background:linear-gradient(135deg,#ffedb8,#b98542);transform:rotate(45deg);box-shadow:1px 1px 0 #33240d}
/* (G15.34) ตัดเฉพาะแนวนอน: สระล่าง/วรรณยุกต์ของชื่อแผนที่ไทยเกินบรรทัด 1.2 ได้ 3–4 px */
.wmap-title{margin:0;min-width:0;overflow-x:clip;overflow-y:visible;text-overflow:ellipsis;color:#fff2cf;font:600 24px/1.2 Prompt,Tahoma,sans-serif;text-shadow:0 2px #101c14}
.wmap-keys{gap:8px;font-size:14px;font-weight:600;color:#c1d7c6;white-space:nowrap}
.wmap-keys kbd{font:600 .85em Prompt,Tahoma,sans-serif;background:linear-gradient(#fff0c8,#dfba7e);color:#382614;padding:1px 7px;border-radius:5px;box-shadow:0 2px 0 #452f1f}
.wmap-close{cursor:pointer;width:44px;height:44px;padding:6px;margin-left:7px;border:0;background:none;flex:none}
.wmap-close img{width:100%;height:100%;display:block}
.wmap-close:hover{filter:brightness(1.14)}
.wmap-close:active{transform:translateY(1px)}
.wmap-close:focus-visible{outline:2px solid #ffdd8d;outline-offset:-5px;border-radius:50%}
.wmap-port{position:relative;margin:0 auto;isolation:isolate;container-type:inline-size;background:#5d7a45}
.wmap-port::after{content:"";position:absolute;inset:-3px;z-index:6;pointer-events:none;border:12px solid transparent;border-image:${borderImage(mapUiArt(MAP_UI.viewport), MAP_UI.viewport.nineSlice).replace(" fill", "")}}
.wmap-img{position:absolute;inset:0;width:100%;height:100%;display:block}
.wmap-dim{position:absolute;inset:0;background:radial-gradient(ellipse at center,#051d2009,#09191827 85%,#0b1d24a0);box-shadow:inset 0 0 18px #15130888}
.wmap-layer{position:absolute;inset:0;pointer-events:none}
.wmap-quest-pin{position:absolute;transform:translate(-50%,-145%);display:grid;place-items:center;width:28px;height:28px;border:2px solid #3f311c;border-radius:7px;background:#ffda78;color:#173b31;font:900 18px system-ui;pointer-events:auto;z-index:3;padding:0;cursor:pointer;line-height:1;--quest-light:#ffcf65;filter:drop-shadow(0 0 4px var(--quest-light));animation:wmapQuestPulse 2.7s ease-in-out infinite}
.wmap-quest-pin.report,.wmap-quest-legend.report{background:#91ecb5;--quest-light:#8cffbb}.wmap-quest-pin.survey,.wmap-quest-legend.survey{background:#ccebf2;--quest-light:#72dfff}
.wmap-quest-pin.has-quest-art,.wmap-quest-legend.has-quest-art{padding:0;border:0;background:transparent}
.wmap-quest-pin .wmap-quest-img,.wmap-quest-legend .wmap-quest-img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
@keyframes wmapQuestPulse{0%,100%{filter:drop-shadow(0 0 3px var(--quest-light))}50%{filter:drop-shadow(0 0 7px var(--quest-light))}}
@media(prefers-reduced-motion:reduce){.wmap-quest-pin{animation:none}}
.wmap-quest-pin:focus-visible{outline:2px solid #fff8c8;outline-offset:2px}
.wmap-quest-legend{display:grid;place-items:center;width:19px;height:19px;background:#ffda78;color:#173b31;border:1px solid #3f311c;border-radius:4px;font-size:13px;font-weight:800}
.wmap-label{position:absolute;width:0;height:0;z-index:1}
.wmap-pin{position:absolute;left:-9px;top:-9px;width:18px;height:18px;filter:drop-shadow(0 1px 2px #241508e8)}
.wmap-label.exit .wmap-pin{left:-11.5px;top:-11.5px;width:23px;height:23px}
.wmap-tag{position:absolute;left:0;bottom:13px;transform:translateX(calc(-50% + var(--dx,0px)));display:flex;align-items:center;isolation:isolate;width:max-content;height:30px;padding:2px 13px 1px;white-space:nowrap;filter:drop-shadow(0 2px 2px #0c1a1377)}
.wmap-tag::before,.wmap-closed::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border:12px solid transparent;border-image:${borderImage(mapUiArt(MAP_UI.markLabel), MAP_UI.markLabel.nineSlice)}}
.wmap-label.exit .wmap-tag::before{border-image-source:url("${mapUiArt(MAP_UI.exitLabel)}")}
.wmap-label.below .wmap-tag{bottom:auto;top:15px}
.wmap-label.dodge .wmap-tag{bottom:30px}
.wmap-label.below.dodge .wmap-tag{top:32px}
.wmap-label.bridge-landing .wmap-tag{bottom:-15px;transform:translateX(calc(22px + var(--dx,0px)))}
.wmap-label.from-left .wmap-tag{transform:translateX(calc(-14px + var(--dx,0px)))}
.wmap-label.from-right .wmap-tag{transform:translateX(calc(-100% + 14px + var(--dx,0px)))}
.wmap-name{font:600 15px/1.2 Prompt,Tahoma,sans-serif;color:#fff2cf;text-shadow:0 1px #120f08}
.wmap-label.exit .wmap-name{color:#ffe19d}
.wmap-closed{position:absolute;left:0;top:14px;transform:translateX(-50%);display:flex;align-items:center;gap:4px;isolation:isolate;width:max-content;padding:2px 10px 2px 7px;font:600 13px/20px Prompt,Tahoma,sans-serif;color:#f9d499;white-space:nowrap}
.wmap-closed::before{border-width:10px;border-image:${borderImage(mapUiArt(MAP_UI.closedLabel), MAP_UI.closedLabel.nineSlice)}}
.wmap-closed img{width:14px;height:14px}
.wmap-label.below .wmap-closed{top:50px}
.wmap-label.from-left .wmap-closed{transform:translateX(-14px)}
.wmap-label.from-right .wmap-closed{transform:translateX(calc(-100% + 14px))}
.wmap-other{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;background:url("${mapUiArt(MAP_UI.other)}") center/contain no-repeat;filter:drop-shadow(0 1px 2px #0d180d)}
.wmap-face{position:absolute;left:0;top:0;width:32px;height:32px;border-radius:50%;overflow:hidden;background:#f6e3b4;border:2px solid #ffe39c;box-shadow:0 0 0 1.5px #1a2f28,0 2px 4px #0009;z-index:2}
.wmap-face img{position:absolute;left:50%;top:-2%;width:142%;height:auto;transform:translateX(-46%)}
.wmap-face.board{background:#1d4a3e}.wmap-face.board img{width:92%;top:4%;transform:translateX(-50%)}
.wmap-person{position:absolute;left:0;top:0;z-index:2;display:flex;flex-direction:column;align-items:center;padding:1px 6px 2px;border-radius:7px;background:#0c2723d9;white-space:nowrap;line-height:1.25;color:#fff2cf}
.wmap-person b{font:600 13px/1.25 Prompt,Tahoma,sans-serif;color:#ffe39c}.wmap-person small{font:500 11px/1.25 Prompt,Tahoma,sans-serif;color:#d8efe2}
.wmap-self{position:absolute;width:28px;height:28px;margin:-14px 0 0 -14px;filter:drop-shadow(0 1px 2px #0d180d);z-index:4}
.wmap-self svg{width:100%;height:100%;display:block}
.wmap-walk-pin{position:absolute;transform:translate(-50%,-100%);width:clamp(24px,2cqw,32px);aspect-ratio:1;z-index:3;filter:drop-shadow(0 2px 2px #041c31) drop-shadow(0 0 4px #51c1ff);background:var(--walk-art) center/contain no-repeat}
.wmap-walk-pin::after{content:"";position:absolute;left:50%;top:100%;transform:translate(-50%,-50%);width:60%;height:22%;border-radius:50%;border:1.5px solid #c0f7ff;box-shadow:0 0 0 1px #17315a,0 0 5px #51c1ff}
.wmap-walk-pin,.wmap-walk-hint{--walk-art:url("${destination.direct}")}
.wmap-walk-pin[data-kind="adjusted"],.wmap-walk-hint[data-kind="adjusted"]{--walk-art:url("${destination.adjusted}")}
.wmap-walk-hint{display:flex;align-items:center;gap:5px;color:#c3eeff;font-weight:500;white-space:nowrap}
.wmap-walk-hint::before{content:"";width:20px;height:20px;background:var(--walk-art) center/contain no-repeat}
.wmap-foot{container-type:inline-size}
@container(max-width:640px){.wmap-walk-hint{display:none}}
.wmap-foot{height:58px;padding:0 26px 6px 28px;font-size:14px}
.wmap-legend{gap:24px;color:#efd093;font-weight:500}
.wmap-legend-item{gap:7px;white-space:nowrap}
.wmap-legend img{width:16px;height:16px}
@media (max-width:1350px),(max-height:790px){
.wmap-head{height:56px}.wmap-heading{gap:11px;font-size:16px}.wmap-compass{width:38px;height:38px}.wmap-title{font-size:21px}
.wmap-foot{height:52px;font-size:13px}.wmap-legend{gap:15px}
.wmap-tag{height:27px;padding-inline:10px}.wmap-name{font-size:14px}
}
@media (max-width:1000px),(max-height:640px){
.wmap-head{height:53px;padding:6px 15px 0 18px}.wmap-keys{font-size:0;gap:0}.wmap-keys kbd{display:none}
.wmap-heading{gap:8px}.wmap-compass{width:32px;height:32px}.wmap-title{font-size:18px}
.wmap-tag{height:23px;padding-inline:8px}.wmap-name{font-size:12px}
.wmap-legend-item{gap:5px}.wmap-legend img{width:14px;height:14px}
.wmap-foot{height:48px;padding:0 16px 6px;font-size:12px}
}
@media (max-width:650px),(max-height:500px){
.wmap-word,.wmap-diamond{display:none}.wmap-title{font-size:16px}
.wmap-foot{height:63px;padding:4px 10px 11px}.wmap-legend{gap:10px;font-size:11px;flex-wrap:wrap}
.wmap-legend img{width:12px;height:12px}.wmap-self{width:20px;height:20px;margin:-10px 0 0 -10px}
}
`;
  document.head.append(style);
}
