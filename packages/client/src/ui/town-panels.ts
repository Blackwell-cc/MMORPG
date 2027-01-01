import { tapWords } from "../logic/touch-text.ts";
import type { JournalEntry } from "../logic/quest-journal.ts";
import { offerButtonLabel, type TalkAction } from "../logic/quest-offer.ts";
import { talkStep, type TalkStep } from "../logic/talk-step.ts";
import { openQuestOffer } from "./quest-offer.ts";
import { GuildBoard, type GuildBoardDeps } from "./guild-board.ts";
// กล่องบทพูด และแผงกระดานภารกิจ · เจ้าของไฟล์: ลูกทีม ค
// (G9.77 แชมป์ ทีม G) การ์ดย้ายพื้นที่เดิม (TransferScreen) แทนด้วยจอโหลดเปลี่ยนแมพ ui/map-loading.ts
// v71 (13 ธ.ค. 2026): ใช้ชุดภาพที่เจ้าของอนุมัติ quest-ui-v71 (มะลิ) และ map-ui-v71 (ธาร) ตาม coord/quest-ui-v71.md,
// coord/map-ui-v71.md และภาพผู้พูดตาม coord/visual-handoff-v72.md · ขนาดและตำแหน่งคัดจากเดโมของ Codex
// (previews/quest-ui-v71/demo.html, previews/journey-v73/{quest,travel}) อักษรทุกตัววางด้วยโค้ด
// แผงเหล่านี้แสดงอย่างเดียว ข้อความบทพูดมาจากเซิร์ฟเวอร์ (S2C.interaction) ความคืบหน้าภารกิจมาจาก S2C.quest
import { storyPortrait } from "../logic/quest-dialogue.ts";
import { HUD_ASSETS, ensureHudStyle } from "../art/hud/assets.ts";
import { TH } from "../logic/text-th.ts";
import type { TrackerLine } from "../logic/town.ts";
import { portraitPlacement, PORTRAIT_CANVAS } from "../logic/npc-idle.ts";
import { NPC_LITE_ROOT, paintLitePortrait } from "../art/world/npc-lite.ts";
import type { SpeakerArt } from "../view/renderer.ts";
import { borderImage, QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { boardPaperBacking, windowPicture } from "../art/ui/board-picture.ts";

const STYLE_ID = "upclass-town-panels-style";
/** (G15.47) ขอบที่แสดงของกรอบกระดาน (borderImage() วาดขอบครึ่งหนึ่งของต้นฉบับ) · ใช้วางกระดาษใต้รอยต่อ */
const BOARD_EDGE = { top: QUEST_UI.board.nineSlice.top / 2, side: QUEST_UI.board.nineSlice.left / 2, bottom: QUEST_UI.board.nineSlice.bottom / 2 };
/** ลายน้ำอาคารกิลด์บนกระดาน (ภาพอาคาร v69 ไฟล์เดียวกับในฉาก) แสดงเมื่อรายการสั้น */
const GUILD_HALL = `${import.meta.env.BASE_URL}art/v69/guild-hall.png`;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  parent?.append(node);
  return node;
}

export function img(src: string, className: string, parent?: HTMLElement, later = false): HTMLImageElement {
  const i = el("img", className, parent);
  i.alt = "";
  i.draggable = false;
  i.decoding = "async";
  // (G9.80 ต่อ 2) later = ยังไม่ใส่ src (ผู้เรียกใส่เองตอนปล่อยภาพ · board-picture windowPicture)
  if (!later) i.src = src;
  return i;
}

/** คลิกในแผงไม่ส่งต่อเป็นการคลิกในเกม (Phaser ฟังเมาส์ทั้งหน้า) */
export function keepFromGame(node: HTMLElement): void {
  node.addEventListener("mousedown", (e) => e.stopPropagation());
  node.addEventListener("pointerdown", (e) => e.stopPropagation());
}

/** ปุ่มปิด (close.png ของชุด v71) */
export function closeButton(parent: HTMLElement, label: string, onClick: () => void): HTMLButtonElement {
  const b = el("button", "v71-close", parent);
  b.type = "button";
  b.setAttribute("aria-label", label);
  img(questArt(QUEST_UI.close), "", b);
  b.addEventListener("click", onClick);
  return b;
}

/** ชิป E: กรอบ key-e.png อักษรวางด้วยโค้ด (labelKey ใน manifest) */
function keyChip(parent: HTMLElement, key = "E"): HTMLElement {
  const k = el("span", "v71-key", parent);
  k.textContent = key;
  return k;
}

/**
 * กล่องบทพูดล่างจอ: ภาพผู้พูดซ้าย ชื่อ NPC + ทีละบรรทัด · E หรือ "ต่อไป" เลื่อนบรรทัด บรรทัดสุดท้ายเลือกปุ่มหลัก · Esc ปิด
 * (G10.70) ป้าย E อยู่บนปุ่มที่ E กดจริง · บรรทัดสุดท้ายที่ไม่มีอะไรให้ทำ ไม่มีป้าย E และ E ไม่ปิดหน้าต่าง (กติกาใน logic/talk-step.ts)
 * ภาพผู้พูด = คนในฉากที่ยืนตรงจุด NPC ที่เซิร์ฟเวอร์ยืนยัน (ฉากส่งมาทาง setSpeaker) วาดครั้งเดียวต่อผู้พูด
 */
export class TalkDialog {
  /** (G16.43) กดปุ่มใดก็ได้ในกล่องคุย (ต่อไป ปิด ปุ่มเควส) · ฉากเล่นเสียงคลิก */
  private readonly root: HTMLElement;
  private readonly name: HTMLSpanElement;
  private readonly text: HTMLParagraphElement;
  private readonly nextBtn: HTMLButtonElement;
  private readonly nextLabel: HTMLSpanElement;
  private readonly page: HTMLSpanElement;
  private readonly hint: HTMLSpanElement;
  /** (แชมป์ G10.19) ปุ่มยืนยันในบรรทัดสุดท้าย (รับเควส / ส่งเควส) · ปิดเฉย ๆ ไม่ยืนยันอะไร */
  private readonly actBtn: HTMLButtonElement;
  private readonly actLabel: HTMLSpanElement;
  private readonly nextKey: HTMLElement;
  private action?: TalkAction;
  /** (G4.41) ปุ่มเสริมข้างปุ่มปิด (รีเซ็ตแต้มสกิลที่ครูนาเดีย) · E ไม่กดปุ่มนี้ ต้องคลิกเอง */
  private readonly extraBtn: HTMLButtonElement;
  private extra?: TalkAction;
  /** (G10.79) หน้าคุยของเควส: ข้อความหมดและขั้นต่อไปอยู่ที่อื่น = "ไปต่อ" · ไม่ใช่หน้าคุยของเควส = ไม่มี */
  private onward?: (() => TalkAction | undefined) | undefined;
  private offer?: HTMLDialogElement;
  private readonly portrait: HTMLCanvasElement;
  private readonly portraitCtx: CanvasRenderingContext2D | null;
  private lines: string[] = [];
  private index = 0;
  npcId = "";
  /** ผู้พูดที่วาดอยู่ในช่องภาพ ("" = ว่าง) · วาดใหม่เฉพาะเมื่อเปลี่ยน */
  private speakerKey = "";
  /** NPC ที่หาภาพผู้พูดเสร็จแล้ว (มีภาพหรือยืนยันว่าไม่มี) · เปิดคุยคนเดิมซ้ำไม่วาดใหม่ */
  private speakerNpc = "";
  private portraitPaints = 0;

  private storyKey = "";

  /** @param follow (G10.70) เควสที่ทำต่อได้ตรงนี้ตอนข้อความหมดแล้ว (รับ ส่ง ตรวจ) · อ่านตอนแสดงบรรทัดสุดท้ายและตอน refresh */
  constructor(host: HTMLElement, private readonly playerPortrait?: () => string | undefined, private readonly follow?: () => TalkAction | undefined) {
    ensureHudStyle();
    ensurePanelStyle();
    this.root = el("section", "tdlg v71-skin", host);
    this.root.style.setProperty("--skin", borderImage(questArt(QUEST_UI.dialog), QUEST_UI.dialog.nineSlice));
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    keepFromGame(this.root);
    const port = el("div", "tdlg-portrait", this.root);
    this.portrait = el("canvas", "", port);
    this.portrait.width = PORTRAIT_CANVAS.width;
    this.portrait.height = PORTRAIT_CANVAS.height;
    this.portrait.setAttribute("aria-hidden", "true");
    this.portraitCtx = this.portrait.getContext("2d");
    const head = el("div", "tdlg-head", this.root);
    img(questArt(QUEST_UI.crest), "tdlg-crest", head);
    this.name = el("span", "tdlg-name", head);
    closeButton(head, TH.town.close, () => this.close());
    this.text = el("p", "tdlg-text", this.root);
    this.text.setAttribute("aria-live", "polite");
    const foot = el("div", "tdlg-foot", this.root);
    this.page = el("span", "tdlg-page", foot);
    this.hint = el("span", "tdlg-hint", foot);
    this.extraBtn = el("button", "tdlg-extra", foot);
    this.extraBtn.type = "button";
    this.extraBtn.hidden = true;
    this.extraBtn.addEventListener("click", () => {
      const extra = this.extra;
      this.close();
      extra?.onPress();
    });
    this.nextBtn = el("button", "tdlg-next v71-skin", foot);
    this.nextBtn.type = "button";
    this.nextBtn.style.setProperty("--skin", borderImage(questArt(QUEST_UI.next), QUEST_UI.next.nineSlice));
    this.nextBtn.style.setProperty("--skin-hover", borderImage(questArt(QUEST_UI.nextHover), QUEST_UI.nextHover.nineSlice));
    this.nextBtn.style.setProperty("--skin-pressed", borderImage(questArt(QUEST_UI.nextPressed), QUEST_UI.nextPressed.nineSlice));
    const nextFace = el("span", "tdlg-face", this.nextBtn);
    this.nextKey = keyChip(nextFace);
    this.nextLabel = el("span", "", nextFace);
    this.nextBtn.addEventListener("click", () => { if (this.step.kind === "next") this.next(); else this.close(); });
    this.actBtn = el("button", "tdlg-act", foot);
    this.actBtn.type = "button";
    this.actBtn.hidden = true;
    const actFace = el("span", "tdlg-face", this.actBtn);
    keyChip(actFace);
    this.actLabel = el("span", "", actFace);
    this.actBtn.addEventListener("click", () => this.next());
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(npcId: string, name: string, lines: readonly string[], action?: TalkAction, extra?: TalkAction, onward?: () => TalkAction | undefined): void {
    if (this.offer) return;
    this.action = action;
    this.onward = onward;
    this.extra = extra;
    this.extraBtn.hidden = !extra;
    this.extraBtn.textContent = extra?.label ?? "";
    if (npcId !== this.speakerNpc) {
      this.clearSpeaker();
      this.speakerNpc = "";
    }
    this.npcId = npcId;
    this.lines = lines.length > 0 ? [...lines] : ["…"];
    this.index = 0;
    this.name.textContent = name;
    this.root.hidden = false;
    this.show();
  }

  /** ยังต้องหาภาพผู้พูดของคนที่คุยอยู่ (ฉากถามทุกเฟรมจนได้คำตอบ) */
  get needsSpeaker(): boolean {
    return this.isOpen && !this.storyKey && this.speakerNpc !== this.npcId;
  }

  private clearSpeaker(): void {
    this.speakerKey = "";
    const c = this.portraitCtx;
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.portrait.width, this.portrait.height);
  }

  /**
   * วาดภาพผู้พูดลงผืน 254 × 292 (แสดง 127 × 146 ชิดกลางล่าง) ครั้งเดียวต่อผู้พูด · undefined = ล้างช่อง (ไม่ทิ้งหน้าคนก่อน)
   * ภาพ = เฟรม 0 ของท่าพัก หักขอบใส (ภาพนิ่ง v70) · ตัดหัวถึงเอว · กลับด้านตามทิศที่ยืนในฉาก
   */
  setSpeaker(art: SpeakerArt | undefined): void {
    this.speakerNpc = this.npcId;
    const key = art ? `${this.npcId}|${art.sprite}|${art.flip ? 1 : 0}` : "";
    if (key === this.speakerKey) return;
    this.clearSpeaker();
    this.speakerKey = key;
    const c = this.portraitCtx;
    if (!c || !art) return;
    // (ลูกทีม ข รอบ 9) ภาพคุยไฟล์แยก V81 จัดวางมาแล้ว: วาดทั้งภาพ ไม่ตัดซ้ำ · ภาพนิ่ง v71 ใช้วิธีเดิมด้านล่าง
    if (paintLitePortrait(c, art, this.portrait.width, this.portrait.height)) {
      this.portraitPaints += 1;
      return;
    }
    const p = portraitPlacement(art.image.width, this.portrait.width, this.portrait.height);
    c.save();
    c.translate(this.portrait.width / 2, p.dy);
    if (art.flip) c.scale(-1, 1);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.drawImage(art.image, 0, 0, p.sw, Math.min(p.sh, art.image.height), -p.dw / 2, 0, p.dw, p.dh);
    c.restore();
    this.portraitPaints += 1;
  }

  private get step(): TalkStep {
    return talkStep(this.index, this.lines.length, this.action, this.follow, this.onward);
  }

  /** E ทำอะไรได้ในหน้านี้ไหม (false = ข้อความหมดและไม่มีเรื่องให้ทำ) */
  get canStep(): boolean {
    return this.isOpen && this.step.kind !== "end";
  }

  /** E หรือปุ่มหลัก: ไปหนึ่งขั้น (บรรทัดถัดไป หรือปุ่มของบรรทัดสุดท้าย) · false = หน้านี้ปิดแล้ว หรือไม่มีอะไรให้ทำต่อ */
  next(): boolean {
    if (!this.isOpen) return false;
    const step = this.step;
    if (step.kind === "end") return false;
    if (step.kind === "act") {
      const action = step.action;
      if (action.offer && !this.offer) {
        this.offer = openQuestOffer(this.root.parentElement!, action.offer, () => this.next(), () => this.close(), offerButtonLabel(action.label));
        this.root.style.visibility = "hidden";
        return true;
      }
      this.close();
      action.onPress();
      return false;
    }
    this.index += 1;
    this.show();
    return true;
  }

  /** (G10.70) เควสจากเซิร์ฟเวอร์เปลี่ยนระหว่างเปิดหน้าคุย: ปุ่มของบรรทัดสุดท้ายเปลี่ยนตาม (ข้อความคงเดิม) */
  refresh(): void {
    if (this.isOpen && !this.offer) this.showStep();
  }

  close(): void {
    this.offer?.close();
    this.offer?.remove();
    this.offer = undefined;
    this.root.style.visibility = "";
    this.root.hidden = true;
    this.npcId = "";
    this.action = undefined;
    this.extra = undefined;
    this.onward = undefined;
  }

  read(): { open: boolean; npcId: string; name: string; line: string; index: number; count: number; speaker: string; portraitPaints: number; portraitInk: number; action: string } {
    return {
      action: this.actBtn.hidden ? "" : (this.actLabel.textContent ?? ""),
      open: this.isOpen,
      npcId: this.npcId,
      name: this.name.textContent ?? "",
      line: this.lines[this.index] ?? "",
      index: this.index,
      count: this.lines.length,
      speaker: this.speakerKey,
      portraitPaints: this.portraitPaints,
      portraitInk: this.portraitInk(),
    };
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  /** ร้อยละของพิกเซลทึบในช่องภาพผู้พูด (ไว้ตรวจใน e2e ว่ามีภาพจริง) */
  private portraitInk(): number {
    const c = this.portraitCtx;
    if (!c || !this.speakerKey) return 0;
    try {
      const d = c.getImageData(0, 0, this.portrait.width, this.portrait.height).data;
      let ink = 0;
      for (let i = 3; i < d.length; i += 16) if (d[i]! > 128) ink += 1;
      return Math.round((ink / (d.length / 16)) * 1000) / 10;
    } catch {
      return -1;
    }
  }

  private paintStory(line: string): void {
    const face = storyPortrait(line);
    this.storyKey = face?.name ?? "";
    if (!face) {
      if (this.speakerKey.startsWith("story:")) {
        this.clearSpeaker();
        this.speakerNpc = "";
      }
      return;
    }
    const key = "story:" + face.name;
    if (key === this.speakerKey) return;
    this.clearSpeaker();
    this.speakerNpc = "";
    const player = face.sprite === "player";
    const url = player ? this.playerPortrait?.() ?? HUD_ASSETS.hero.url
      : face.sprite === "crest" ? questArt(QUEST_UI.crest)
      : NPC_LITE_ROOT + "portraits/" + face.sprite + ".webp";
    const image = new Image();
    image.onload = () => {
      // A delayed image must never replace the next speaker after paging.
      const c = this.portraitCtx;
      if (!c || !this.isOpen || this.storyKey !== face.name || this.speakerKey === key) return;
      this.clearSpeaker();
      const { width, height } = this.portrait;
      c.save();
      c.imageSmoothingQuality = "high";
      if (face.sprite === "crest") c.drawImage(image, 47, 64, 160, 160);
      else if (player) {
        const w = width * 1.18;
        c.drawImage(image, (width - w) / 2, 0, w, w * image.height / image.width);
      } else {
        if (face.name === "เซน") c.filter = "brightness(0.42) saturate(0.55)";
        c.drawImage(image, 0, 0, width, height);
      }
      c.restore();
      this.speakerKey = key;
      this.portraitPaints++;
    };
    image.onerror = () => {
      image.onerror = null;
      if (this.isOpen && this.storyKey === face.name) image.src = questArt(QUEST_UI.crest);
    };
    image.src = url;
  }

  private show(): void {
    this.paintStory(this.lines[this.index] ?? "");
    this.text.textContent = this.lines[this.index] ?? "";
    this.page.textContent = this.lines.length > 1 ? `${this.index + 1} / ${this.lines.length}` : "";
    this.showStep();
  }

  /** ปุ่มท้ายกล่องตามขั้นนี้ · ปุ่มที่ E กดอยู่ขวาสุดเสมอ (ที่เดิมของ "ต่อไป") */
  private showStep(): void {
    const step = this.step;
    const next = step.kind === "next";
    this.nextLabel.textContent = next ? `${TH.town.next}  ▸` : TH.town.close;
    this.nextKey.hidden = !next;
    this.hint.textContent = TH.town.escClose;
    const label = step.kind === "act" ? step.action.label : "";
    const shown = this.actBtn.hidden ? "" : this.actLabel.textContent;
    this.actBtn.hidden = !label;
    if (label && label !== shown) {
      this.actLabel.textContent = label;
      this.actBtn.focus({ preventScroll: true });
    }
  }
}

/**
 * แผงกระดานภารกิจกลางจอ: รายการภารกิจกับความคืบหน้าจากเซิร์ฟเวอร์ · Esc หรือ × ปิด · คลิกนอกแผงปิด
 * เปิดได้สองทาง: ยืนหน้ากระดานแล้วเซิร์ฟเวอร์ตอบ (source "board") หรือแตะตัวติดตาม (source "tracker" อ่านอย่างเดียว ไม่ส่งคำขอ)
 */
export class QuestBoard {
  private readonly root: HTMLDivElement;
  private readonly frame: HTMLElement;
  private readonly body: HTMLDivElement;
  private readonly list: HTMLDivElement;
  private readonly hall: HTMLImageElement;
  private readonly note: HTMLSpanElement;
  private key = "";
  /** เปิดจากไหน: กระดานจริงในเมือง หรือแตะตัวติดตาม (อ่านอย่างเดียว) */
  source: "board" | "tracker" = "board";

  private selected: string | undefined;
  private detail: HTMLDialogElement | undefined;
  /** (G11.87) เควสกิลด์ของกระดานในเมือง · เปิดจากตัวติดตามไม่มีแท็บนี้ (ต้องมารับที่กระดาน) */
  readonly guild: GuildBoard | undefined;
  private readonly tabs: HTMLElement;
  private lines: readonly TrackerLine[] = [];
  constructor(host: HTMLElement, private entries: () => JournalEntry[] = () => [], guild?: GuildBoardDeps) {
    ensureHudStyle();
    ensurePanelStyle();
    this.root = el("div", "tboard", host);
    this.root.hidden = true;
    this.root.addEventListener("pointerdown", (e) => {
      if (e.target === this.root) this.close();
    });
    keepFromGame(this.root);
    this.frame = el("section", "tboard-frame v71-skin", this.root);
    this.frame.setAttribute("role", "dialog");
    this.frame.style.setProperty("--skin", borderImage(questArt(QUEST_UI.board), QUEST_UI.board.nineSlice));
    const head = el("div", "tboard-head", this.frame);
    // (G9.80 ต่อ 3) กระดานภารกิจยังปิดตอนจอแรก: ไอคอนสมุดรอภาพในจอแรกครบ
    windowPicture(questArt(QUEST_UI.ledger), img("", "tboard-ledger", head, true));
    el("span", "tboard-title", head).textContent = TH.town.boardTitle;
    closeButton(head, TH.town.close, () => this.close());
    this.body = el("div", "tboard-body", this.frame);
    this.tabs = el("div", "tboard-tabs", this.body);
    this.tabs.setAttribute("role", "tablist");
    for (const [side, label] of [["mine", TH.town.boardMine], ["guild", TH.town.boardGuild]] as const) {
      const tab = el("button", "", this.tabs);
      tab.type = "button";
      tab.dataset.side = side;
      tab.setAttribute("role", "tab");
      tab.textContent = label;
      tab.onclick = () => this.show(side);
    }
    el("h3", "", this.body).textContent = TH.town.guildName;
    this.list = el("div", "tboard-list", this.body);
    if (guild) this.guild = new GuildBoard(this.body, guild);
    this.hall = img("", "tboard-hall", this.body);
    const foot = el("div", "tboard-note", this.frame);
    this.note = el("span", "", foot);
    el("span", "", foot).textContent = TH.town.escClose;
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(lines: readonly TrackerLine[], source: "board" | "tracker" = "board"): void {
    this.hideEntry();
    this.source = source;
    this.note.textContent = source === "tracker" ? TH.town.boardNoteTracker : TH.town.boardNote;
    // ลายน้ำอาคาร: โหลดเมื่อเปิดครั้งแรก (ในเมืองภาพนี้อยู่ในแคชแล้วจากฉาก)
    if (!this.hall.getAttribute("src")) this.hall.src = GUILD_HALL;
    this.root.hidden = false;
    this.tabs.hidden = !this.guild || source !== "board";
    this.lines = lines;
    this.show("mine");
  }

  /** (G11.87) สลับภารกิจของเรากับเควสกิลด์ในกรอบเดียวกัน */
  private show(side: "mine" | "guild"): void {
    for (const tab of this.tabs.children) tab.setAttribute("aria-selected", String((tab as HTMLElement).dataset.side === side));
    if (side === "guild") this.guild?.show();
    else this.guild?.hide();
    this.key = "";
    this.update(this.lines);
  }

  update(lines: readonly TrackerLine[]): void {
    this.lines = lines;
    const guild = this.guild?.open === true;
    this.list.hidden = this.body.querySelector("h3")!.hidden = guild;
    if (guild) {
      this.hideEntry();
      this.hall.hidden = true;
      this.frame.classList.add("journal");
      this.frame.classList.remove("v71-skin");
      this.frame.querySelector(".tboard-title")!.textContent = TH.town.boardTitle;
      this.frame.setAttribute("aria-label", TH.town.boardTitle);
      this.note.textContent = TH.town.boardGuildNote;
      return;
    }
    const entries = this.entries();
    const key = JSON.stringify([lines, entries]);
    if (key === this.key) return;
    this.key = key;
    // รายการยาวแล้วซ่อนลายน้ำ ไม่ให้ทับแถว
    const journal = entries.length > 0;
    this.frame.classList.toggle("journal", journal);
    this.frame.classList.toggle("v71-skin", !journal);
    const title = journal ? "สมุดภารกิจ" : TH.town.boardTitle;
    this.frame.querySelector(".tboard-title")!.textContent = title;
    this.frame.setAttribute("aria-label", title);
    this.body.querySelector("h3")!.textContent = journal ? "รายการเควส · " + entries.length : TH.town.guildName;
    this.hall.hidden = journal || lines.length > 1;
    if (!journal) this.note.textContent = this.source === "tracker" ? TH.town.boardNoteTracker : TH.town.boardNote;
    if (journal) {
      this.note.textContent = "เลือกเควสเพื่อดูเป้าหมายและรางวัล";
      const focused = this.list.querySelector<HTMLElement>(":focus")?.dataset.quest;
      this.list.replaceChildren(...entries.map(entry => this.row(entry)));
      const selected = entries.find(entry => entry.id === this.selected);
      if (selected) this.showEntry(selected);
      else {
        this.hideEntry();
        this.focusRow(focused);
      }
      return;
    }
    this.hideEntry();
    if (lines.length === 0) {
      const empty = el("p", "tboard-empty");
      empty.textContent = TH.town.boardEmpty;
      this.list.replaceChildren(empty);
      return;
    }
    this.list.replaceChildren(
      ...lines.map((q) => {
        const row = el("div", q.completed ? "tboard-quest v71-skin done" : "tboard-quest v71-skin");
        row.style.setProperty("--skin", borderImage(questArt(QUEST_UI.row), QUEST_UI.row.nineSlice));
        row.dataset.quest = q.questId;
        img(questArt(QUEST_UI.notice), "tboard-notice", row);
        const text = el("div", "", row);
        el("b", "", text).textContent = q.title;
        el("span", "", text).textContent = tapWords(q.objective);
        const status = el("strong", "", row);
        if (q.completed) img(questArt(QUEST_UI.stamp), "", status);
        status.append(q.completed ? TH.town.questDone : TH.town.questProgress(q.progress, q.goal));
        return row;
      }),
    );
  }

  private row(entry: JournalEntry): HTMLButtonElement {
    const done = entry.status === "สำเร็จแล้ว";
    const row = el("button", "journal-row");
    row.type = "button";
    row.classList.toggle("done", done);
    row.classList.toggle("ready", entry.status === "พร้อมส่ง");
    row.dataset.quest = entry.id;
    img(questArt(done ? QUEST_UI.stamp : QUEST_UI.notice), "tboard-notice", row);
    const copy = el("span", "jr-copy", row);
    el("b", "", copy).textContent = entry.offer.title;
    el("small", "", copy).textContent = done ? entry.offer.category : entry.action;
    el("span", "journal-status", row).textContent = entry.status + (entry.progress ? "  " + entry.progress : "");
    row.onclick = () => this.showEntry(entry);
    return row;
  }
  private showEntry(entry: JournalEntry): void {
    this.hideEntry();
    this.selected = entry.id;
    this.detail = openQuestOffer(this.root, entry.offer, { entry, exit: () => this.close() }, () => {
      this.hideEntry();
      this.focusRow(entry.id);
    });
  }
  private focusRow(id?: string): void {
    const rows = [...this.list.querySelectorAll<HTMLButtonElement>(".journal-row")];
    (rows.find(row => row.dataset.quest === id) ?? rows[0])?.focus({ preventScroll: true });
  }
  private hideEntry(): void {
    this.detail?.close();
    this.detail?.remove();
    this.detail = undefined;
    this.selected = undefined;
  }
  close(): void {
    this.hideEntry();
    this.guild?.hide();
    this.root.hidden = true;
  }

  read(): { open: boolean; rows: string[]; source: "board" | "tracker"; note: string } {
    return {
      open: this.isOpen,
      rows: [...this.list.children].map((c) => (c.textContent ?? "").replace(/\s+/g, " ").trim()),
      source: this.source,
      note: this.note.textContent ?? "",
    };
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }
}

/** สไตล์ร่วมของชิ้น v71: กรอบ 9-slice อยู่บนชั้นแยกใต้เนื้อหา (border-image บน ::before) */
export function ensurePanelStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.tdlg,.tboard{font:500 16px Prompt,Tahoma,sans-serif;color:#39291f;user-select:none;-webkit-user-select:none}
.tdlg,.tboard,.tdlg *,.tboard *{box-sizing:border-box}
.tdlg[hidden],.tboard[hidden],.tdlg [hidden],.tboard [hidden]{display:none!important}
.v71-skin{position:relative;isolation:isolate}
.v71-skin::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border:1px solid transparent;border-image:var(--skin)}
.tboard-frame.v71-skin::before{background:${boardPaperBacking(BOARD_EDGE)}}
.v71-close{cursor:pointer;padding:0;border:0;background:none;display:flex;flex:none;align-items:center;justify-content:center;width:32px;height:32px}
.v71-close img{width:32px;height:32px;display:block}
.v71-close:hover,.tdlg-next:hover{filter:brightness(1.09)}
.v71-close:active{transform:translateY(1px)}
.v71-close:focus-visible,.tdlg-next:focus-visible{outline:3px solid #ffda80;outline-offset:4px;border-radius:8px}
.v71-key{display:inline-grid;place-items:center;width:28px;height:28px;margin-right:6px;vertical-align:middle;background:url("${questArt(QUEST_UI.keyE)}") center/contain no-repeat;color:#382b1f;font-weight:600;font-size:15px;line-height:1}
.tdlg{position:absolute;left:50%;bottom:max(114px,11vh);z-index:45;transform:translateX(-50%);width:min(640px,calc(100% - 30px));height:170px;padding:10px 23px 11px 165px}
.tdlg::before,.tboard-frame.v71-skin::before{filter:drop-shadow(0 4px 6px #1e120a77)}
.tdlg-portrait{position:absolute;left:12px;top:12px;bottom:12px;width:127px;display:flex;align-items:end;justify-content:center;overflow:hidden;border-radius:5px}
.tdlg-portrait canvas{width:127px;height:146px;display:block;flex:none;filter:drop-shadow(0 0 5px #ced67455)}
.tdlg-head{display:flex;align-items:center;gap:8px;height:36px;font-weight:600;color:#164338;font-size:20px;white-space:nowrap}
.tdlg-crest{width:30px;height:30px}
.tdlg-name{min-width:0;overflow:hidden;text-overflow:ellipsis}
.tdlg-head .v71-close{margin-left:auto}
.tdlg-text{margin:0;position:absolute;top:50px;left:165px;right:18px;bottom:61px;display:flex;align-items:center;align-items:safe center;font-size:17px;line-height:1.5;overflow:auto;color:#39291f}
.tdlg-foot{position:absolute;bottom:13px;left:165px;right:19px;display:flex;align-items:center;gap:17px;color:#685032;font-size:13px;white-space:nowrap}
.tdlg-page{font-size:15px;font-weight:600}
.tdlg-hint{display:flex;align-items:center}
.tdlg-next{cursor:pointer;border:0;background:none;padding:0;width:120px;height:40px;display:grid;place-items:center;margin-left:auto;font:600 17px Prompt,Tahoma,sans-serif;color:#39291f;white-space:pre;filter:drop-shadow(0 2px 1px #421e162f)}
.tdlg-face{display:inline-flex;align-items:center;gap:2px}
.tdlg-act{cursor:pointer;height:40px;min-width:110px;padding:0 16px;order:2;border:2px solid #965314;border-radius:9px;background:linear-gradient(#ffeda7,#f0b54a);color:#39220e;font:600 17px Prompt,Tahoma,sans-serif;box-shadow:inset 0 0 0 1px #fff6c7,0 2px #783b16}
.tdlg-foot:has(.tdlg-act:not([hidden])) .tdlg-next{width:80px;color:#fff6db;background:linear-gradient(#306857,#19473e);border:2px solid #12392e;border-radius:9px;box-shadow:inset 0 0 0 1px #78a897,0 2px #0d3027}
.tdlg-foot:has(.tdlg-act:not([hidden])) .tdlg-next::before{display:none}
.tdlg-extra{cursor:pointer;height:40px;padding:0 14px;margin-left:auto;border:2px solid #12392e;border-radius:9px;background:linear-gradient(#306857,#19473e);color:#fff6db;font:600 17px Prompt,Tahoma,sans-serif;box-shadow:inset 0 0 0 1px #78a897,0 2px #0d3027}
.tdlg-extra[hidden]{display:none}
.tdlg-extra:hover{filter:brightness(1.1)}
.tdlg-extra:focus-visible{outline:3px solid #fff2ad;outline-offset:2px}
.tdlg-foot:has(.tdlg-extra:not([hidden])) .tdlg-hint{display:none}
.tdlg-foot:has(.tdlg-extra:not([hidden])) .tdlg-next{margin-left:0}
@media(max-width:480px){.tdlg .tdlg-portrait{display:none}.tdlg.v71-skin{padding-left:18px;background:#fff3d4;border:3px solid #94581e;border-radius:12px}.tdlg.v71-skin::before{display:none}.tdlg .tdlg-foot,.tdlg .tdlg-text{left:18px}.tdlg .tdlg-act{min-width:86px;padding:0 8px}.tdlg .tdlg-foot .v71-key{display:none}}
.tdlg-act:hover{filter:brightness(1.1)}
.tdlg-act:focus-visible{outline:3px solid #fff2ad;outline-offset:2px}
.tdlg-act[hidden]{display:none}
.tdlg-next:hover::before{border-image:var(--skin-hover)}
.tdlg-next:active::before{border-image:var(--skin-pressed)}
.tdlg-next:active{transform:translateY(1px)}
.tboard{position:absolute;inset:0;z-index:46;display:grid;place-items:center;background:#11180d65}
.tboard-frame{width:min(560px,calc(100% - 28px));height:320px;padding:7px 20px 0;color:#fff2cf;display:flex;flex-direction:column}
.tboard-head{display:flex;align-items:center;justify-content:center;gap:9px;height:48px;font-weight:600;font-size:21px;white-space:nowrap}
.tboard-ledger{width:39px;height:39px}
.tboard-head .v71-close{position:absolute;right:39px;top:14px}
.tboard-body{position:relative;margin-top:14px;height:184px;display:flex;flex-direction:column;text-align:center;color:#39291f;overflow:hidden}
.tboard-body h3{margin:0 0 10px;font-size:15px;display:flex;align-items:center;justify-content:center;gap:9px;color:#705231;font-weight:500;line-height:24px;white-space:nowrap}
.tboard-body h3::before,.tboard-body h3::after{content:"";width:68px;height:1px;background:#be915c}
.tboard-list{display:grid;gap:6px;position:relative;z-index:1;overflow:auto}
.tboard-quest{font-size:15px;line-height:1.4;min-height:60px;display:flex;align-items:center;text-align:left;gap:12px;padding:7px 16px;filter:drop-shadow(0 2px 1px #3e2a121f)}
.tboard-notice{width:40px;height:40px;flex:none}
.tboard-quest>div{display:flex;flex-direction:column;min-width:0}
.tboard-quest b{font-weight:600;font-size:17px;color:#173c36}
.tboard-quest span{color:#39291f}
.tboard-quest strong{display:flex;align-items:center;gap:5px;margin-left:auto;font-size:16px;color:#205738;font-weight:600;white-space:nowrap}
.tboard-quest strong img{width:32px;height:32px}
.tboard-empty{margin:8px 0;color:#39291f}
.tboard-hall{position:absolute;bottom:0;height:78px;left:50%;transform:translateX(-50%);opacity:.27;mix-blend-mode:multiply;filter:sepia(1);pointer-events:none}
.tboard-note{position:absolute;bottom:13px;height:22px;left:42px;right:42px;font-size:14px;color:#f5e4be;display:flex;justify-content:space-between;gap:12px;white-space:nowrap}
@media (max-width:670px){
.tdlg{height:231px;bottom:90px;padding-left:157px}
.tdlg-text{bottom:65px;left:157px;font-size:15px}
.tdlg-head{font-size:16px;gap:3px}.tdlg-crest{display:none}
.tdlg-foot{left:157px;gap:6px}.tdlg-hint{display:none}
.tboard-quest{font-size:13px;gap:6px;padding-inline:10px}.tboard-quest b{font-size:14px}.tboard-notice{display:none}
.tboard-quest strong{font-size:13px;gap:2px}.tboard-quest strong img{width:21px;height:21px}
.tboard-head{font-size:18px;gap:5px}.tboard-head .v71-close{right:28px;top:18px}.tboard-ledger{width:30px;height:30px}
.tboard-note{font-size:12px;left:32px;right:32px}
}
@media (max-height:550px){.tdlg{bottom:61px}.tboard-frame{height:265px}.tboard-body{height:139px}.tboard-hall{height:48px}}
`;
  document.head.append(style);
}
