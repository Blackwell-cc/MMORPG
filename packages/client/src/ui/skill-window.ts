import * as soulPlayer from "../art/soul/player.mjs";
import { AssassinCareer } from "./assassin-career.ts";
import { createAssassinBoard } from "./assassin-skill-board.ts";
import { smoothPanels } from "./panel-surface.ts";
// หน้าต่างสกิลแบบ B (G4.6 · แชมป์ 15 ธ.ค. 2026) เปิดจากปุ่ม "สกิล" ในเมนู
// ผังตาม previews/skills/design/outputs/v47-skill-layout-B-lv5.png (เจ้าของอนุมัติแบบ B 10 ธ.ค.) · วางบนผัง D2 1440 × 810
// ข้อมูลจริงเท่านั้น: ระดับ แต้มสกิล มาจาก S2C.growth · G4.12 ลองจัดแต้มในเครื่องก่อน ส่งระดับเป้าหมายเป็นชุดเมื่อยืนยัน
// G4.11 · ภาพ V109 · ค่าเวลาอ่านจากตารางท่าจริงเท่านั้น ไม่มีท่าไม่แสดงตัวเลข
// ลากสกิลที่เรียนแล้วไปแถบลัด: เรียก deps.beginSkillDrag (API ของทีมแถบลัดใน ui/hotbar-drag.ts) ไม่มีระบบลากของตัวเอง
// (G5.82 เจ้าของสั่ง 25 ธ.ค.) Novice เห็น "ผังสกิล Novice" (logic/novice-tree.ts) จนกว่าจะเปลี่ยนอาชีพ: เลือกผังจาก growth.skillTree ของเซิร์ฟเวอร์
//   สร้างช่องทั้งสองผังไว้ครั้งเดียวบนกระดานเดียวกัน แล้วซ่อนผังที่ไม่ใช้ · ปุ่มเส้นทางอาชีพคงเดิม

import { SKILLS } from "@upclass/shared/data/growth.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { skillArt, skillChrome, skillLock, v109Art } from "../art/ui/v109-art.ts";
import { D2_CLOSE, D2_COLORS as C, D2_CREST, D2_TYPE as T, d2Fit } from "../art/ui/v86-art.ts";
import {
  learnBlock,
  lineCount,
  needChain,
  nodeState,
  rankOf,
  skillDef,
  SKILL_LINES,
  SKILL_NODES,
  skillLinks,
  type SkillLineId,
} from "../logic/skill-tree.ts";
import { skillManaText } from "../logic/skill-mana.ts";
import { NOVICE_LINES, NOVICE_NODES, isNoviceSkill, noviceEffectText, noviceTiming } from "../logic/novice-tree.ts";
import { noviceFacts, noviceLore } from "../logic/novice-lore.ts";
import { NOVICE_SKILLS } from "@upclass/shared/data/novice-skills.ts";
import { refundPoints, type ResetState } from "../logic/skill-reset.ts";
import { SkillResetButton } from "./skill-reset.ts";
import { changeRank, dependent, previewPlan, validPlan, type SkillPlan } from "../logic/skill-plan.ts";
import { bonusTier, WARRIOR_BONUS_RULES } from "@upclass/shared/data/warrior-bonuses.ts";
import { WARRIOR_CLEAVE } from "@upclass/shared/data/warrior.ts";
import { skillDetails } from "../logic/skill-details.ts";
import { TH } from "../logic/text-th.ts";
import type { GrowthOutcome, GrowthView, ShopActions } from "../view/renderer.ts";
import { boxOf, ensureStyle as ensureD2Style, place } from "./shop-d2.ts";
import { ArcherCareer } from "./archer-career.ts";
import { WarriorCareer } from "./warrior-career.ts";
import { createSkillFrame, createSkillNode, drawSkillLink } from "./skill-frame.ts";
import { ArcherSkillBoard, type ArcherResetDeps } from "./archer-skill-board.ts";
import { el, img } from "./town-panels.ts";
import { needWindowPictures, startPicture, windowPicture } from "../art/ui/board-picture.ts";

const STYLE_ID = "upclass-skill-window-style";
const seconds = (ms?: number) => ms === undefined ? "—" : `${Number((ms / 1000).toFixed(2))} วินาที`;

// ผลหลักในเกม และคำอธิบายสกิลติดตัวที่ยังอยู่ในขั้นออกแบบ
export function effectAtRank(id: string, rank: number) {
  if (isNoviceSkill(id)) return noviceEffectText(id, rank);
  const tier = bonusTier(rank);
  if (tier) {
    switch (id) {
      case "warrior.cleave": return cleaveText(WARRIOR_BONUS_RULES.cleave.sidePct);
      case "warrior.riposte": return `ขัดท่าสำเร็จ ตีแรงขึ้น ${tier === 2 ? 2 : 1} ครั้ง ภายใน 7 วิ`;
      case "warrior.breather": return "พัก 3 วิ เริ่มฟื้น HP แล้วฟื้นซ้ำทุก 5 วิ";
      case "warrior.storm": return `หมุนกวาดรอบตัว ${tier === 2 ? 4 : 3} ครั้ง เคลื่อนที่ได้ระหว่างใช้`;
      case "warrior.edge": return `ตีโดน ${tier === 2 ? 2 : 3} ครั้ง สายฟ้าชิ่งได้ 2 เป้าหมาย`;
      case "warrior.quake": return "กระแทกพื้น ศัตรูรับดาเมจเพิ่ม 10% นาน 6 วิ";
      case "warrior.valor": return `เพิ่มพลังโจมตีให้ตนและปาร์ตี้นาน ${tier === 2 ? 15 : 10} วิ`;
    }
  }
  return effects[id] ?? "สกิลติดตัวของนักรบ ไม่ต้องวางลงแถบลัด";
}

/** (G5.116) ดาเมจเป้ารองอ่านจากตารางท่าจริง */
const cleaveText = (sidePct: number) => `ฟันหนักใส่เป้าหลัก เป้ารองโดนดาเมจ ${sidePct}%`;

const effects: Readonly<Record<string, string>> = {
  "warrior.thrust": "พุ่งตรงผ่านศัตรู โจมตีทุกตัวในเส้นทาง",
  "warrior.skill1": "กวาดศัตรูเป็นวงกว้างด้านหน้าแล้วผลักให้ถอย",
  "warrior.cleave": cleaveText(Math.round(WARRIOR_CLEAVE.beats[0]!.sideFactor! * 100)),
  "warrior.bash": "สไลด์เข้าหาเป้าที่กำลังตีหรือใกล้สุด กระแทกโล่ให้เสียหายและสตัน",
  "warrior.guard": "เพิ่ม DEF ชั่วคราว ยังใช้สกิลและพุ่งหลบได้",
  "warrior.rally": "ล่อศัตรูรอบตัวให้ไล่ตาม โดยไม่สร้างดาเมจ",
  "warrior.steadfast": "ลดดาเมจที่ได้รับเพิ่ม ขณะบัฟตั้งโล่ทำงาน",
  "warrior.riposte": "ขัดท่าสำเร็จ ตีปกติครั้งถัดไปแรงขึ้นภายใน 5 วิ",
  "warrior.breather": "ฟื้น HP เพิ่มทุก 5 วิที่ไม่โจมตีและไม่ถูกโจมตี",
  "warrior.pace": "เดินได้เร็วขึ้นระหว่างออกท่าที่ใช้โล่",
  "warrior.hunt": "คืน MP เมื่อมีส่วนทำดาเมจและได้รับ EXP",
  "warrior.storm": "หมุนกวาดรอบตัว 3 ครั้ง เคลื่อนที่ได้ระหว่างใช้",
  "warrior.edge": "ตีปกติโดนครบ 3 ครั้ง สายฟ้าชิ่งใส่ศัตรูใกล้เป้าหมาย",
  "warrior.quake": "กระแทกพื้น ศัตรูที่โดนรับดาเมจเพิ่ม 10% นาน 4 วิ",
  "warrior.heart": "เพิ่มพลังชีวิตสูงสุดตลอดเวลา",
  "warrior.valor": "เพิ่มพลังโจมตีให้ตัวเองและปาร์ตี้ใกล้ตัวนาน 10 วิ",
};

export interface SkillWindowDeps {
  onArtLoad?(): void;
  getCareerPlayer?(): { name: string; level: number } | undefined;
  /** เริ่มลากสกิลไปแถบลัด (ทีมแถบลัด) · ไม่มี = ลากไม่ได้ */
  beginSkillDrag?(skillId: string, e: PointerEvent): void;
}

/** (G5.82) ผังที่หน้าต่างแสดง: Novice ก่อนเปลี่ยนอาชีพ · Warrior (และเซิร์ฟเวอร์ที่ยังไม่ส่ง skillTree) */
type SkillTreeId = "warrior" | "novice";

interface NodeUi {
  id: string;
  tree: SkillTreeId;
  btn: HTMLButtonElement;
  tag: HTMLElement;
  lv: HTMLElement;
  label: HTMLElement;
  row: HTMLElement;
}

export class SkillWindow {
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly stopSmoothing: () => void;
  private readonly frame: HTMLElement;
  private readonly board: HTMLElement;
  private readonly links: HTMLElement;
  private readonly points: HTMLElement;
  private readonly levels: HTMLElement;
  private plan: SkillPlan = {};
  /** (G4.8) ปุ่มรีเซ็ตแต้มที่หัวหน้าต่าง (เดิม "ดูแผน") */
  private readonly resetPoints: SkillResetButton;
  private readonly planPanel: HTMLElement;
  private readonly warriorCareer: WarriorCareer;
  private archerCareer?: ArcherCareer;
  private assassinCareer?: AssassinCareer;
  private get careers() {
    if (this.assassinCareer && this.assassin && !this.assassin.frame.hidden) return this.assassinCareer;
    return this.frame.hidden && this.archerCareer ? this.archerCareer : this.warriorCareer;
  }
  private assassin?: ReturnType<typeof createAssassinBoard>;
  private archer?: ArcherSkillBoard;
  private soul?: soulPlayer.SoulBoard;
  private readonly changes: HTMLElement;
  private readonly minus: HTMLButtonElement;
  private readonly reset: HTMLButtonElement;
  private readonly confirm: HTMLButtonElement;
  private feedback = "";
  /** (G15.72) เหตุที่อัปสกิลไม่สำเร็จครั้งล่าสุด · มือถือลอยไว้เหนือปุ่ม (mobile.css .skw-tip.failed) */
  private why = "";
  private readonly lineCounts = new Map<SkillLineId, HTMLElement>();
  private readonly lineHeads: Array<{ tree: SkillTreeId; el: HTMLElement }> = [];
  private readonly nodes: NodeUi[] = [];
  private readonly title: HTMLElement;
  private readonly sub: HTMLElement;
  private readonly legendNote: HTMLElement | null;
  /** ผังที่วาดอยู่ (เปลี่ยนเมื่อ growth.skillTree เปลี่ยน) */
  private shownTree: SkillTreeId | undefined;
  private readonly dt: ReturnType<typeof createSkillFrame>["dt"];
  private readonly images = new Map<string, HTMLImageElement>();
  /**
   * (G9.100 แชมป์ ทีม E · หัวหน้าสั่ง 25 ธ.ค. 2026) ไอคอนของช่องในผังยังไม่ขอตอนสร้างหน้าต่าง: ขอเฉพาะผังของตัวละคร (askTree)
   * เดิมขอทั้งสองผัง: Novice เข้าเมืองโหลดไอคอนผัง Warrior 13 ไฟล์ 0.46 MB ที่ซ่อนอยู่ (วัด route5 ของ G ที่ 5 Mbit: ขอที่ 55–56 วินาที จอโหลดรอ)
   * เป็น Warrior (ห้องส่งผังใหม่) = ขอทั้งผังทันที โหลดเสร็จก่อนผู้เล่นเปิดหน้าต่าง · แถบลัดใช้ไอคอนไหน = ขอไอคอนนั้น (skillImage)
   */
  private readonly iconUrls = new Map<string, string>();
  private readonly asked = new Set<string>();
  private readonly askedTrees = new Set<SkillTreeId>();

  /** ใช้ภาพสีต้นฉบับเดียวกันใน Canvas ของช่องลัดและระหว่างลาก */
  skillImage(id: string): HTMLImageElement | undefined {
    const image = this.images.get(id);
    // (G9.80 ต่อ 2) แถบลัดบนจอแรกวาดไอคอนนี้: เริ่มโหลดทันที (ไอคอนอื่นรอภาพในจอแรกครบ)
    if (image) {
      this.askIcon(id);
      startPicture(image);
    }
    return image;
  }

  /** (G9.100) ขอไอคอนของช่องนี้ครั้งเดียว (รอกติกาเดียวกับภาพหน้าต่างอื่น · windowPicture) */
  private askIcon(id: string): void {
    const url = this.iconUrls.get(id);
    const image = this.images.get(id);
    if (!url || !image || this.asked.has(id)) return;
    this.asked.add(id);
    windowPicture(url, image);
    this.preload.push(image);
  }

  /** (G9.100) ขอไอคอนทุกช่องของผังนี้ (ครั้งเดียวต่อผัง) */
  private askTree(tree: SkillTreeId): void {
    if (this.askedTrees.has(tree)) return;
    this.askedTrees.add(tree);
    for (const n of this.nodes) if (n.tree === tree) this.askIcon(n.id);
  }

  private readonly preload: HTMLImageElement[];
  private opened = false;
  private growth: GrowthView | undefined;
  private actions: ShopActions | undefined;
  private selected = "warrior.skill1";
  /** ส่งอัปแล้ว รอผล */
  private pending = false;
  private fit = d2Fit(1440, 810);

  constructor(
    host: HTMLElement,
    private readonly deps: SkillWindowDeps = {},
  ) {
    ensureD2Style();
    ensureStyle();
    // (G9.80 ต่อ 2) ภาพของหน้าต่างนี้รอภาพในจอแรกครบ · เปิดหน้าต่าง = เริ่มทันที · ไอคอนบนแถบลัดเริ่มทันที (skillImage)
    this.preload = [D2_CREST, D2_CLOSE, v109Art("btn-primary"), v109Art("btn-secondary"), skillLock, ...skillChrome.map(v109Art)].map((url) => windowPicture(url));
    this.root = el("div", "d2 skw", host);
    this.root.hidden = true;
    this.stage = el("div", "d2-stage", this.root);
    this.stopSmoothing = smoothPanels(this.stage);
    const ui = createSkillFrame(this.stage, TH.skills.title, TH.skills.sub, () => this.close());
    this.frame = ui.frame;
    this.title = ui.title;
    this.sub = ui.sub;
    this.legendNote = ui.legend.querySelector(".skw-legend-note");
    this.points = ui.points;
    this.board = ui.board;
    this.links = ui.links;
    this.planPanel = ui.planPanel;
    this.resetPoints = new SkillResetButton(ui.summary, ui.frame, {
      state: () => this.resetState(),
      send: () => this.actions?.resetSkills?.() ?? false,
      go: () => this.goReset(),
    });
    this.changes = ui.changes;
    this.levels = ui.levels;
    this.dt = ui.dt;
    this.minus = ui.minus;
    this.reset = ui.reset;
    this.confirm = ui.confirm;
    this.warriorCareer = new WarriorCareer(this.root, {
      player: () => deps.getCareerPlayer?.(),
      growth: () => this.growth,
      effect: effectAtRank,
      select: (id) => {
        this.selected = id;
        this.feedback = "";
        this.render();
        this.nodes.find(n => n.id === id)?.btn.focus();
      },
    });
    ui.career.onclick = () => {
      // (แชมป์ G5.84) Novice: หน้าเส้นทางอาชีพ Novice → Warrior / Archer / Mage แทนหน้านักรบ
      if (this.growth?.jobId === "novice" && this.actions?.openClassPath) { this.close(); this.actions.openClassPath(); return; }
      this.planPanel.hidden = true;
      this.careers.open();
    };
    const heads = (tree: SkillTreeId, lines: ReadonlyArray<{ id: SkillLineId; y: number }>) => {
      for (const line of lines) {
        const h = el("div", "skw-line d2-abs", this.board);
        h.dataset.line = line.id;
        place(h, 30, line.y - 14, 220, 28);
        el("span", "skw-line-name", h).textContent = TH.skills.lines[line.id] ?? line.id;
        this.lineCounts.set(line.id, el("span", "skw-line-count", h));
        this.lineHeads.push({ tree, el: h });
      }
    };
    heads("warrior", SKILL_LINES);
    heads("novice", NOVICE_LINES);
    for (const [id, n] of Object.entries(SKILL_NODES)) this.nodes.push(this.buildNode(id, n.x, n.y, "warrior"));
    for (const [id, n] of Object.entries(NOVICE_NODES)) this.nodes.push(this.buildNode(id, n.x, n.y, "novice"));
    this.minus.addEventListener("click", () => this.adjust(-1));
    this.dt.btn.addEventListener("click", () => this.adjust(1));
    this.reset.addEventListener("click", () => {
      if (this.pending) return;
      this.plan = {};
      this.feedback = "คืนแต้มที่วางไว้ทั้งหมดแล้ว";
      this.render();
    });
    this.confirm.addEventListener("click", () => this.confirmPlan());
    this.render();
  }

  // ---------- เปิด ปิด ----------

  get isOpen(): boolean {
    return this.opened;
  }

  toggle(archer = false): void {
    if (this.opened) this.close();
    else this.open(archer);
  }

  open(archer = false): void {
    if (this.opened) return;
    needWindowPictures();
    soulPlayer.hide();
    const assassin = this.growth?.skillTree === "assassin";
    this.frame.hidden = archer || assassin;
    if (this.assassin) this.assassin.frame.hidden = !assassin;
    if (assassin) {
      this.assassinCareer ??= new AssassinCareer(this.root, {
        player: () => this.deps.getCareerPlayer?.(),
        growth: () => this.growth,
      });
      this.assassin ??= createAssassinBoard(this.stage, () => this.close(), {
        openCareer: () => this.assassinCareer?.open(),
        learn: ranks => this.actions?.learnSkills?.(ranks) ?? false,
        drag: (id,e) => this.deps.beginSkillDrag?.(id,e),
        reset: this.resetDeps,
      });
      this.assassin.sync(this.growth,true);
    }
    if (archer) {
      this.archerCareer ??= new ArcherCareer(this.root, {
        player: () => this.deps.getCareerPlayer?.(),
        growth: () => this.growth,
      });
      this.archer ??= new ArcherSkillBoard(this.stage, () => this.close(), () => this.careers.open(),
        ranks => this.actions?.learnSkills?.(ranks) ?? false, this.deps.beginSkillDrag, this.resetDeps);
      this.archer.sync(this.growth);
      this.archer.show();
    } else if (this.archer) this.archer.frame.hidden = true;
    if(this.growth?.jobId==="soul-binder"){
      this.frame.hidden=true;
      this.soul=soulPlayer.show(this.stage,()=>this.close(),this.growth,r=>this.actions?.learnSkills?.(r)??false,(id,e)=>this.deps.beginSkillDrag?.(id,e),this.resetDeps);
    }
    this.opened = true;
    this.root.hidden = false;
    document.addEventListener("keydown", this.onKey);
    window.addEventListener("resize", this.onResize);
    this.layout();
    this.render();
  }

  /** (G4.41) ปุ่ม "รีเซ็ตแต้มสกิล" ในหน้าคุยของครูนาเดีย: เปิดผังของอาชีพนี้แล้วถามเลย */
  openReset(archer = false): void {
    this.open(archer);
    if (this.assassin && !this.assassin.frame.hidden) this.assassin.askReset();
    else if (this.archer && !this.archer.frame.hidden) this.archer.askReset();
    else if (this.soul && !this.soul.frame.hidden) this.soul.askReset();
    else this.resetPoints.askNow();
  }

  /** (G4.41) อยู่ไกลครู: ปิดหน้าต่างแล้วพาไปหา */
  private goReset(): void {
    this.close();
    this.actions?.goReset?.();
  }

  /** ปุ่มรีเซ็ตของผังที่วาดเอง (Archer Assassin Soul Binder) */
  private readonly resetDeps: ArcherResetDeps = {
    info: () => {
      const info = this.actions?.resetInfo?.();
      return { tickets: info?.tickets ?? 0, pending: info?.pending ?? false, canSend: !!this.actions?.resetSkills && (info?.canSend ?? false), atTrainer: info?.atTrainer ?? false };
    },
    send: () => this.actions?.resetSkills?.() ?? false,
    go: () => this.goReset(),
  };

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    if (!this.pending) this.plan = {};
    this.feedback = "";
    this.careers.close();
    this.planPanel.hidden = true;
    this.root.hidden = true;
    document.removeEventListener("keydown", this.onKey);
    window.removeEventListener("resize", this.onResize);
  }

  destroy(): void {
    this.stopSmoothing();
    this.close();
    for (const image of this.images.values()) image.onload = null;
    this.root.remove();
  }

  // ---------- ข้อมูลจากฉาก ----------

  setGrowth(g: GrowthView): void {
    this.growth = { ...g, ...(g.skillRanks ? { skillRanks: { ...g.skillRanks } } : {}) };
    // (G9.100) ผังของตัวละครตอนนี้ (Novice → Warrior = ผัง Warrior เริ่มโหลดตอนนี้)
    this.askTree(this.tree);
    this.archer?.sync(this.growth);
    this.assassin?.sync(this.growth);
    this.soul?.sync(this.growth);
    this.careers.refresh();
    if (!this.pending && Object.keys(this.plan).length && !validPlan(g, this.plan)) {
      this.plan = {};
      this.feedback = "ข้อมูลสกิลเปลี่ยนแล้ว กรุณาวางแผนอีกครั้ง";
    }
    if (this.opened) this.render();
  }

  setActions(a: ShopActions): void {
    this.actions = a;
    if (this.opened) this.render();
  }

  growthOutcome(o: GrowthOutcome): void {
    if (o.kind === "reset") {
      if (o.ok && !this.pending) this.plan = {}; // (G4.48) รีเซ็ตแต้มแล้ว: ล้างแผนที่วางค้างไว้เหมือนทุกอาชีพ
      this.archer?.resetOutcome();
      this.assassin?.resetOutcome();
      this.soul?.resetOutcome();
      if (this.opened) this.render();
      return;
    }
    if (o.kind !== "skills") return;
    this.archer?.outcome(o.ok, o.text);
    this.assassin?.outcome(o.ok, o.text);
    this.soul?.outcome(o.ok, o.text);
    if (!this.pending) return;
    this.pending = false;
    this.why = o.ok ? "" : o.text ?? TH.skills.fail;
    this.feedback = this.why || "บันทึกการอัปสกิลแล้ว";
    if (o.ok && this.opened) {
      for (const { id, btn } of this.nodes) {
        if (this.plan[id] && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          btn.animate([{ filter: "brightness(1.9)", scale: "1.12" }, { filter: "brightness(1)", scale: "1" }], { duration: 320 });
        }
      }
    }
    if (o.ok || !this.opened || !validPlan(this.growth, this.plan)) this.plan = {};
    if (this.opened) this.render();
  }

  // ---------- สร้าง ----------

  private buildNode(id: string, x: number, y: number, tree: SkillTreeId): NodeUi {
    const def = skillDef(id);
    const { btn, tag, lv, label, row } = createSkillNode(this.board, id, def?.name ?? id, def?.kind ?? "", x, y);
    const url = skillArt(id);
    if (url) {
      // (G9.100) ยังไม่ขอ: askTree (ผังของตัวละคร) หรือ skillImage (แถบลัด)
      const image = img("", "skw-node-ico", btn, true);
      image.onload = () => this.deps.onArtLoad?.();
      this.images.set(id, image);
      this.iconUrls.set(id, url);
    }
    btn.addEventListener("click", () => {
      this.feedback = "";
      this.selected = id;
      this.render();
    });
    // เรียนแล้วและมีท่าในเกม: กดค้างแล้วลากไปแถบลัด (คลิกเฉย ๆ ยังเลือกดูรายละเอียดได้)
    btn.addEventListener("pointerdown", (e) => {
      if (def?.kind !== "passive" && nodeState(id, this.growth?.skillRanks, this.growth?.skillPoints) === "learned") this.deps.beginSkillDrag?.(id, e);
    });
    return { id, tree, btn, tag, lv, label, row };
  }

  /** (G4.8) สถานะปุ่มรีเซ็ตแต้ม: แต้มที่ได้คืนนับจากผังที่แสดง · ฟรีหรือใช้ตั๋วตามเซิร์ฟเวอร์ */
  private resetState(): ResetState {
    const info = this.actions?.resetInfo?.();
    const g = this.growth;
    return {
      refund: refundPoints(g?.skillRanks, this.tree === "novice" ? NOVICE_SKILLS : SKILLS),
      needsTicket: g?.skillResetNeedsTicket === true,
      tickets: info?.tickets ?? 0,
      pending: this.pending || (info?.pending ?? false),
      canSend: !!this.actions?.resetSkills && (info?.canSend ?? false),
      atTrainer: info?.atTrainer ?? false,
    };
  }

  /** (G9.100 ต่อ 2) ไอคอนสกิลบนหน้าต่างขอได้: หน้าต่างเปิดอยู่และห้องบอกผังแล้ว (ตัวสร้างวาดตอนซ่อน ช่องที่เลือกเริ่มเป็น Warrior) */
  private get iconsKnown(): boolean {
    return this.opened && this.growth !== undefined;
  }

  /** (G5.82) ผังของตัวละครนี้ตอนนี้ · เซิร์ฟเวอร์บอก "novice" = ผัง Novice · อื่น ๆ หรือไม่บอก = ผัง Warrior เดิม */
  private get tree(): SkillTreeId {
    return this.growth?.skillTree === "novice" ? "novice" : "warrior";
  }

  /** สลับผังที่แสดง: ซ่อนช่องและหัวแถวของอีกผัง เปลี่ยนชื่อหน้าต่าง เลือกท่าแรกของผัง */
  private showTree(tree: SkillTreeId): void {
    // (G9.100) เปิดก่อนห้องบอกผัง = ผังที่แสดงขอไอคอนตอนนี้ (ไอคอนบนจอเริ่มทันที)
    // (G9.100 ต่อ · แชมป์ ทีม E วัดจริง 25 ธ.ค.) ขอเฉพาะเมื่อหน้าต่างเปิดอยู่: ตัวสร้างเรียก render() ตอนหน้าต่างยังซ่อน
    // (ซ่อนที่ root ไม่ใช่ frame) และยังไม่รู้ผัง (= warrior) · เดิม Novice จึงโหลดไอคอน Warrior 13 ภาพ 476 kB ระหว่างจอโหลด
    // (G9.100 ต่อ 2 · หัวหน้าสั่ง) ต้องรู้ผังจากห้องก่อนด้วย: เปิดก่อนห้องบอกผัง (กดเองหรือ G18.82 เปิดใต้จอโหลด) = ยังไม่ขอ
    // setGrowth ขอผังจริงเมื่อห้องบอก (Warrior ได้ครบทุกภาพตอนนั้น)
    if (this.iconsKnown) this.askTree(tree);
    this.root.dataset.tree = tree;
    if (this.shownTree === tree) return;
    this.shownTree = tree;
    const novice = tree === "novice";
    for (const n of this.nodes) n.btn.hidden = n.label.hidden = n.row.hidden = n.tree !== tree;
    for (const h of this.lineHeads) h.el.hidden = h.tree !== tree;
    this.title.textContent = novice ? TH.skills.noviceTitle : TH.skills.title;
    this.sub.textContent = novice ? TH.skills.noviceSub : TH.skills.sub;
    this.frame.setAttribute("aria-label", this.title.textContent);
    if (this.legendNote) this.legendNote.textContent = novice ? TH.skills.noviceNote : TH.skills.legendNote;
    if (!this.nodes.some((n) => n.tree === tree && n.id === this.selected)) {
      this.selected = novice ? "novice.slash" : "warrior.skill1";
      this.feedback = "";
    }
    if (!this.pending) this.plan = {};
  }

  // ---------- จัดวาง ----------

  private layout(): void {
    const host = this.root.parentElement;
    if (!host) return;
    const r = host.getBoundingClientRect();
    this.careers.layout();
    this.fit = d2Fit(r.width || window.innerWidth, r.height || window.innerHeight);
    this.stage.style.transform = `translate(${this.fit.x}px, ${this.fit.y}px) scale(${this.fit.scale})`;
  }

  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !this.opened) return;
    e.stopPropagation();
    if (this.assassin && !this.assassin.frame.hidden && this.assassin.dismissPanel()) return;
    if (this.archer && !this.archer.frame.hidden && this.archer.dismissPanel()) return;
    if (this.soul && !this.soul.frame.hidden && this.soul.dismissPanel()) return;
    if (!this.frame.hidden && this.resetPoints.dismiss()) return;
    if (this.careers.isOpen) {
      e.preventDefault();
      this.careers.back();
    } else if (!this.planPanel.hidden) this.planPanel.hidden = true;
    else this.close();
  };

  private readonly onResize = () => this.layout();

  // ---------- วาด ----------

  private render(): void {
    if (this.frame.hidden) {
      // Archer วาดผังเอง: ล้างผังเดิมที่ค้างหลังเปลี่ยนอาชีพ ไม่งั้นกฎจัดหน้าของ Novice ดันช่องลงและซ่อนเงื่อนไข
      this.root.dataset.tree = "archer";
      return;
    }
    this.showTree(this.tree);
    const g = this.growth;
    const { ranks, spent, left: points } = previewPlan(g, this.plan);
    this.renderPlan(spent);
    this.points.textContent = typeof points === "number" ? TH.skills.points(points) : TH.skills.pointsUnknown;
    const nodes = this.shownTree === "novice" ? NOVICE_NODES : SKILL_NODES;
    for (const [line, node] of this.lineCounts) {
      const c = lineCount(line, ranks, nodes);
      node.textContent = `${c.learned}/${c.total}`;
    }
    this.renderLinks(ranks);
    for (const n of this.nodes) {
      if (n.tree !== this.shownTree) continue;
      const state = nodeState(n.id, ranks, points);
      const rank = rankOf(ranks, n.id);
      n.btn.dataset.state = state;
      const added = rank - rankOf(g?.skillRanks, n.id);
      n.btn.classList.toggle("planned", added > 0);
      n.btn.classList.toggle("preview-only", added > 0 && added === rank);
      n.lv.classList.toggle("planned", added > 0);
      n.btn.classList.toggle("selected", n.id === this.selected);
      n.btn.setAttribute("aria-pressed", String(n.id === this.selected));
      n.btn.setAttribute("aria-label", `${skillDef(n.id)?.name ?? n.id} ${TH.skills.lv(rank)}`);
      n.lv.textContent = added ? `Lv. ${rank} (+${added})` : state === "ready" ? TH.skills.learnable : rank > 0 ? TH.skills.lv(rank) : "";
    }
    this.renderDetail(ranks, points);
  }

  private renderPlan(spent: number): void {
    const ids = Object.keys(this.plan);
    const disabled = this.pending || !ids.length;
    this.reset.disabled = disabled;
    this.confirm.disabled = disabled || !this.actions?.learnSkills || !validPlan(this.growth, this.plan);
    // (G4.8) ปุ่ม "ดูแผน" กลายเป็นรีเซ็ตแต้ม: จำนวนสกิลและแต้มในแผนย้ายมาที่ปุ่มยืนยัน (ระดับในแผนยังขึ้นบนผัง "Lv. 3 (+1)")
    this.confirm.textContent = this.pending ? TH.skills.sending : spent ? `ยืนยันอัปสกิล · ${ids.length} สกิล · ${spent} แต้ม` : "ยืนยันอัปสกิล";
    this.resetPoints.render();
    if (!spent) this.planPanel.hidden = true;
    // รักษาโฟกัสเมื่อข้อมูลมานาหรือค่าอื่นเปลี่ยนระหว่างเลือกแผน
    const key = JSON.stringify(this.plan);
    if (this.changes.dataset.plan !== key) {
      this.changes.dataset.plan = key;
      this.changes.replaceChildren();
      if (!ids.length) {
        el("span", "skw-placeholder", this.changes).textContent = "เลือกสกิลจากผัง\nแล้วกดวางแต้ม";
      }
      for (const id of ids) {
        const item = el("button", "skw-change", this.changes);
        item.type = "button";
        item.dataset.skill = id;
        const url = skillArt(id);
        if (url) img(url, "", item);
        el("b", "", item).textContent = skillDef(id)?.name ?? id;
        el("span", "", item).textContent = `Lv. ${rankOf(this.growth?.skillRanks, id)} → ${this.plan[id]}`;
        item.addEventListener("click", () => {
          this.feedback = "";
          this.planPanel.hidden = true;
          this.selected = id;
          this.render();
        });
      }
    }
    for (const b of this.changes.querySelectorAll<HTMLButtonElement>("button")) {
      b.setAttribute("aria-pressed", String(b.dataset.skill === this.selected));
    }
  }

  /** เส้นหักฉากจากขอบขวาของสกิลก่อนหน้าไปขอบซ้ายของสกิลนี้ + ป้าย Lv. ที่ต้องมี · ครบแล้ว = เส้นทึบ ยังไม่ครบ = เส้นประ */
  private renderLinks(ranks: Readonly<Record<string, number>> | undefined): void {
    this.links.replaceChildren();
    // ผัง Novice ไม่มีเงื่อนไขก่อนเรียน จึงไม่มีเส้น
    if (this.shownTree === "novice") return;
    for (const l of skillLinks(ranks)) {
      const a = SKILL_NODES[l.from]!;
      const b = SKILL_NODES[l.to]!;
      const tone = ({ blade: "#ab571e", shield: "#236594", heart: "#207455" } as Record<string, string>)[a.line] ?? "#ab571e";
      drawSkillLink(this.links, a, b, tone, `${l.from}>${l.to}`, TH.skills.lv(l.rank), l.met);
    }
  }

  private renderLevels(id: string, actual: number, rank: number): void {
    const panel = this.levels;
    const key = `${id}/${actual}/${rank}`;
    if (panel.dataset.key === key) return;
    panel.dataset.key = key;
    panel.replaceChildren();
    const info = skillDetails(id, actual, rank);
    if (!info) return;
    const heading = el("div", "skw-level-head", panel);
    el("b", "", heading).textContent = info.label;
    el("span", "skw-delta", heading).textContent = info.delta;
    const values = el("div", "skw-values", panel);
    for (const column of info.columns) {
      const cell = el("div", "skw-value " + column.kind, values);
      el("span", "", cell).textContent = `${column.title} · Lv. ${column.rank}`;
      el("b", "", cell).textContent = column.value;
    }
    const title = el("div", "skw-level-head", panel);
    el("b", "", title).textContent = "โบนัสตามระดับ";
    const labels = { active: "ปลดแล้ว", planned: "ในแผน", next: "ถัดไป", locked: "ยังล็อก" };
    const rows = info.bonuses;
    const list = el("div", "skw-bonus-list", panel);
    for (const row of rows) {
      const line = el("div", "skw-bonus", list);
      line.dataset.state = row.state;
      const mark = el("i", "", line);
      mark.setAttribute("aria-hidden", "true");
      if (row.state === "locked") img(skillLock, "", mark);
      else mark.textContent = row.state === "active" ? "✓" : row.state === "planned" ? "+" : row.state === "next" ? "↑" : "·";
      el("b", "", line).textContent = `Lv. ${row.level}`;
      el("span", "", line).textContent = row.text;
      el("small", "", line).textContent = labels[row.state];
    }
  }

  private renderDetail(ranks: SkillPlan | undefined, points: number | undefined): void {
    const id = this.selected;
    const def = skillDef(id);
    const g = this.growth;
    const actual = rankOf(g?.skillRanks, id);
    const rank = rankOf(ranks, id);
    const dt = this.dt;
    // (G9.100 ต่อ 2) ตัวสร้างวาดรายละเอียดตอนซ่อน (ช่องที่เลือกเริ่ม = Warrior): ไอคอนรอจนเปิดและรู้ผัง
    if (this.iconsKnown && dt.ico.dataset.skill !== id) {
      dt.ico.dataset.skill = id;
      dt.ico.replaceChildren();
      const url = skillArt(id);
      if (url) img(url, "skw-node-ico", dt.ico);
    }
    dt.ico.dataset.state = "learned";
    const node = SKILL_NODES[id] ?? NOVICE_NODES[id];
    dt.line.textContent = node ? (TH.skills.lines[node.line] ?? "") : "";
    dt.kind.className = `skw-tag d2-abs ${def?.kind ?? ""}`;
    dt.kind.textContent = TH.skills.kinds[def?.kind ?? ""] ?? "";
    dt.name.textContent = def?.name ?? id;
    dt.lv.textContent = def ? TH.skills.lvOf(rank, def.maxRank) : "";
    this.renderLevels(id, actual, rank);
    dt.pips.replaceChildren();
    for (let i = 0; i < (def?.maxRank ?? 0); i++) el("i", i < actual ? "on" : i < rank ? "planned" : "", dt.pips);
    const block = learnBlock(id, ranks, points);
    const required = dependent(this.plan, id);
    dt.effect.textContent = noviceLore(id) || effectAtRank(id, actual);
    const facts = noviceFacts(id);
    dt.facts.hidden = !facts;
    dt.facts.replaceChildren();
    for (const [label, text] of facts ? [["ประเภท", facts.type], ["เป้าหมาย", facts.target]] : []) {
      el("b", "", dt.facts).textContent = label!;
      el("span", "", dt.facts).textContent = text!;
    }
    dt.status.textContent = this.feedback || (required ? `คืนแต้มของ “${required.name}” ก่อนลดระดับนี้`
      : block === "needs" ? "" : block ? (TH.skills.block[block] ?? "")
      : rank > actual ? `วางไว้ Lv. ${actual} → ${rank} · ยังไม่ใช้แต้มจริง`
      : def?.kind === "passive" ? "สกิลติดตัว · ทำงานเองเมื่อเรียนแล้ว"
      : actual > 0 ? TH.skills.dragTip : "วางแต้มได้แล้ว ยืนยันก่อนลากลงแถบลัด");
    dt.status.dataset.block = this.feedback ? "" : block ?? "";
    dt.status.classList.toggle("failed", !!this.why && this.feedback === this.why);
    // สกิล Novice: คูลดาวน์จากตาราง Novice เวลาออกท่าจากท่าเดิมที่ยืมมา (ฟันฉับ = ดาบกวาด)
    const move = def?.inGame && !isNoviceSkill(id) ? getMove(id) : undefined;
    const novice = isNoviceSkill(id) ? noviceTiming(id) : undefined;
    dt.cooldown.textContent = seconds(novice ? novice.cooldownMs : move?.cooldownMs);
    dt.cast.textContent = seconds(novice ? novice.castMs : move?.beats[0]?.swingAtMs);
    dt.mana.textContent = skillManaText(id, rank) || TH.skills.manaValue(0);
    // ห่วงโซ่เงื่อนไข: ผ่านแล้ว (ทึบ) / ยังไม่ผ่าน (จาง)
    dt.chain.replaceChildren();
    const chain = needChain(id);
    if (chain.length === 0) el("span", "skw-chain-item done", dt.chain).textContent = TH.skills.noNeeds;
    for (const c of chain) {
      const done = rankOf(ranks, c.skillId) >= c.rank;
      const name = skillDef(c.skillId)?.name ?? c.skillId;
      const live = rankOf(g?.skillRanks, c.skillId) >= c.rank;
      const item = el("button", `skw-chain-item ${live ? "done" : done ? "draft" : ""}`, dt.chain);
      item.type = "button";
      item.title = `${name} Lv. ${c.rank} · ${live ? "ครบแล้ว" : done ? "ในแผน" : "ยังไม่ครบ"}`;
      item.setAttribute("aria-label", item.title);
      const art = this.iconsKnown ? skillArt(c.skillId) : undefined;
      if (art) img(art, "", item);
      const text = el("span", "", item);
      el("b", "", text).textContent = name;
      el("strong", "", text).textContent = `Lv. ${c.rank}`;
      el("i", "", item).textContent = live ? "✓" : done ? "+" : "";
      item.onclick = () => { this.selected = c.skillId; this.feedback = ""; this.render(); };
    }
    dt.btnMain.textContent = block === "max" ? TH.skills.block.max! : block === "no-points" ? TH.skills.noPoints : block ? "วางแต้ม" : `+ วางแต้ม Lv. ${rank + 1}`;
    dt.btnCost.textContent = block ? "" : "ใช้ 1 แต้ม";
    dt.btn.disabled = this.pending || block !== undefined;
    this.minus.disabled = this.pending || actual >= rank || !!required;
  }

  private adjust(delta: 1 | -1): void {
    if (this.pending) return;
    this.feedback = "";
    this.planPanel.hidden = true;
    this.plan = changeRank(this.growth, this.plan, this.selected, delta);
    this.render();
  }

  private confirmPlan(): void {
    if (this.pending || !validPlan(this.growth, this.plan)) return;
    this.planPanel.hidden = true;
    this.pending = true;
    this.feedback = "กำลังบันทึกการอัปสกิล…";
    if (!this.actions?.learnSkills?.({ ...this.plan })) {
      this.pending = false;
      this.feedback = this.why = TH.skills.unsent;
    }
    this.render();
  }

  // ---------- ทดสอบ ----------

  read() {
    if (this.frame.hidden && this.archer) return this.archer.read(this.opened, this.fit);
    const g = this.growth;
    return {
      open: this.opened,
      tree: this.shownTree ?? this.tree,
      title: this.title.textContent ?? "",
      artReady: this.preload.every((i) => i.complete && i.naturalWidth > 0),
      fit: { ...this.fit },
      frame: boxOf(this.frame),
      points: this.points.textContent ?? "",
      pending: this.pending,
      plan: { ...this.plan },
      confirm: { disabled: this.confirm.disabled, box: boxOf(this.confirm) },
      selected: this.selected,
      lines: SKILL_LINES.map((l) => ({ id: l.id, count: this.lineCounts.get(l.id)?.textContent ?? "" })),
      nodes: this.nodes.filter((n) => n.tree === (this.shownTree ?? this.tree)).map((n) => ({
        id: n.id,
        state: n.btn.dataset.state ?? "",
        rank: rankOf(g?.skillRanks, n.id),
        lv: n.lv.textContent ?? "",
        tag: n.tag.textContent ?? "",
        selected: n.btn.classList.contains("selected"),
        box: boxOf(n.btn),
      })),
      links: [...this.links.querySelectorAll<HTMLElement>(".skw-link-lv")].map((t) => ({ link: t.dataset.link ?? "", text: t.textContent ?? "", met: t.classList.contains("met") })),
      detail: {
        name: this.dt.name.textContent ?? "",
        lv: this.dt.lv.textContent ?? "",
        status: this.dt.status.textContent ?? "",
        block: this.dt.status.dataset.block ?? "",
        mana: this.dt.mana.textContent ?? "",
        chain: [...this.dt.chain.children].map((c) => c.textContent ?? ""),
        button: { text: `${this.dt.btnMain.textContent ?? ""} ${this.dt.btnCost.textContent ?? ""}`.trim(), disabled: this.dt.btn.disabled, box: boxOf(this.dt.btn) },
      },
    };
  }
}

export function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  const font = `${T.font},Tahoma,sans-serif`;
  style.textContent = `
/* (G4.55) this frame has no board picture, so its shadow is a plain box-shadow */
.skw .skw-frame{background:#112b2c;border:2px solid #bd9855;border-radius:16px;box-sizing:border-box;box-shadow:0 6px 8px #1e120a66}
.skw .skw-frame::before{display:none}
.skw-head{background:linear-gradient(#26534a,#173938);border-bottom:2px solid #a88546;border-radius:14px 14px 0 0;color:#fff2cd;max-width:100%}
.skw .skw-board{background:#f6e9c9;border-radius:10px;border:1px solid #a98750;isolation:isolate}
.skw-board::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--dial) center/69% auto no-repeat;opacity:.42;pointer-events:none}
.skw-nav{border:1px solid #ac9059;background:#112d30;border-radius:8px;color:#ffdf98;font:600 16px/1.4 ${font};cursor:pointer}
.skw-nav:hover,.skw-nav:focus-visible{background:#285449}
/* (G4.8) ปุ่มรีเซ็ตแต้ม (ui/skill-reset.ts): กดไม่ได้ยังชี้ดูเหตุผลได้ · ป้ายตอนชี้ · กล่องยืนยัน */
.skr-btn.skr-off{opacity:.6;cursor:default}
.skr-tip[hidden],.skr-shade[hidden]{display:none!important}
.skr-tip{z-index:8;box-sizing:border-box;padding:8px 12px;border-radius:8px;background:#102a2b;border:1px solid #bd9855;color:#fff2cd;font:500 14px/1.55 ${font};white-space:pre-line;pointer-events:none;box-shadow:0 6px 18px #0009}
.skr-shade{z-index:9;background:#0b1a1aa6;border-radius:16px}
.skr-box{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:10px;padding:24px 28px 22px;background:#f6e9c9;border:2px solid #bd9855;border-radius:14px;box-shadow:0 10px 30px #000a}
.skr-title{font:${T.emphasis} 22px/1.3 ${font};color:#70421a}
.skr-body{font:500 17px/1.6 ${font};color:#3d2a14;text-align:center;white-space:pre-line}
.skr-row{display:flex;gap:14px;margin-top:auto}
.skr-row button{width:160px;height:43px}
.skw .skw-plan[hidden]{display:none}
.skw .skw-plan{z-index:6;box-shadow:0 8px 35px #13221fb0;height:auto!important;max-height:480px}
.skw .skw-plan-title{cursor:pointer;border:none}
.skw-arrow{border-left:8px solid;border-block:5px solid transparent}
.skw-chain{display:flex;gap:7px;align-items:stretch}
.skw-chain-item{flex:1;display:flex;align-items:center;gap:7px;background:#213b3d;border:1px solid #59716a;border-radius:8px;min-width:0;padding:5px 8px;color:#ffdc99;font:500 14px/19px ${font};text-align:left;white-space:nowrap;cursor:pointer}
.skw-chain-item:hover{filter:brightness(1.12)}
.skw-chain-item img{width:33px;height:33px;border-radius:6px;border:1px solid #c79b52}
.skw-chain-item b{color:#fff4da;margin-right:6px}
.skw-chain-item i{margin-left:auto;flex:none;display:grid;place-items:center;width:17px;height:17px;border:2px solid #daba80;border-radius:4px;font:700 16px/17px Arial}
.skw-chain-item.done{background:#1b493e;border-color:#427b69;color:#96e5bb}
.skw-chain-item.done i{background:#88e5b7;border-color:#88e5b7;color:#0f4133}
.skw-chain-item.draft{background:#544429;color:#ffd992;border-color:#be9246}
.skw-chain:has(> :nth-child(3)) .skw-chain-item{font-size:12px;gap:4px;padding:4px}
.skw-chain:has(> :nth-child(3)) b{display:block;margin:0}
.skw-chain:has(> :nth-child(3)) img{width:26px;height:26px}
.skw-chain:has(> :nth-child(3)) i{width:14px;height:14px}
.skw-chain span:only-child{cursor:default}
.skw-status.skw-tip{font-size:13.5px;text-align:center;white-space:nowrap}
.skw .skw-section,.skw-level-head{display:flex;align-items:center;gap:8px}
.skw-section:after,.skw-level-head:after{content:"";flex:1;border-top:1px solid #45605a;order:1}
.skw-level-head small,.skw-level-head span{order:2}
.skw-sub{font:${T.emphasis} 17px/36px ${font};color:#e9dcae;white-space:nowrap;border-left:1px solid #c8a26188;padding-left:14px}
.skw-points{display:flex;align-items:center;gap:8px;justify-content:center;border-image:url("${v109Art("skill-points")}") 0 80 fill / 0 40px stretch;font:${T.emphasis} 16px/34px ${font};color:#fff4d6;white-space:nowrap;box-sizing:border-box}
.skw-star{width:20px;height:20px}
.skw-board,.skw-detail{box-sizing:border-box}
.skw-links{pointer-events:none}
.skw-link{position:absolute;display:block;background:repeating-linear-gradient(90deg,var(--tone) 0 5px,transparent 5px 9px)}
.skw-link[style*="width: 2px"]{background:repeating-linear-gradient(180deg,var(--tone) 0 5px,transparent 5px 9px)}
.skw-link.met{background:var(--tone)}
.skw-link-lv{position:absolute;display:grid;place-items:center;border-radius:5px;border:1px solid #b99868;background:${C.card};font:${T.emphasis} 13px/20px ${font};color:${C.sub};white-space:nowrap}
.skw-link-lv.met{background:#c0612a;border-color:#8a3f17;color:#fff4d6}
.skw-line{display:flex;align-items:baseline;gap:8px;font:${T.emphasis} 20px/28px ${font};color:#b5532a;white-space:nowrap}
.skw-line-count{font-size:15px;color:${C.sub}}
.skw-line[data-line=shield]{color:#32638b}
.skw-line[data-line=heart]{color:#22735b}
/* (G5.82) ผัง Novice: แถวติดตัวสีเขียวแบบใจนักรบ · ซ่อนผังที่ไม่ใช้ (.skw-line .skw-node-row ตั้ง display เอง) */
.skw-line[data-line=novice-passive]{color:#22735b}
.skw [hidden]{display:none!important}
/* (G5.86) แผงขวาของผัง Novice: ไม่มีเงื่อนไขก่อนเรียน จึงใช้ที่นั้นให้คำอธิบาย ประเภท เป้าหมาย และรายการสามระดับ */
.skw-facts{display:grid;grid-template-columns:auto 1fr;gap:0 10px;align-content:start;font:${T.regular} 13.5px/20px ${font};white-space:nowrap}
.skw-facts b{font-weight:${T.emphasis};color:#ffdc95}
.skw-facts span{color:#cfeade}
.skw[data-tree=novice] .skw-detail>.skw-status:not(.skw-tip){top:86px!important;height:44px!important;font-size:15px;line-height:22px}
.skw[data-tree=novice] .skw-info{top:190px!important}
/* (G5.111) มือใหม่มี 5 ระดับ: แถวเตี้ยลงให้ครบ 5 แถวเหนือข้อความและปุ่ม */
.skw[data-tree=novice] .skw-levels{top:239px!important;grid-template-rows:24px 56px 25px 1fr}
.skw[data-tree=novice] .skw-bonus{font-size:13px;line-height:17px}
.skw[data-tree=novice] .skw-bonus small{font-size:11.5px;line-height:15px}
.skw[data-tree=novice] .skw-detail>:is(.skw-section,.skw-chain){display:none}
.skw-node{touch-action:none;cursor:pointer;border:0;padding:0}
.skw-art{background:#233331;border-radius:10px;box-shadow:0 2px 4px #3d231a44}
.skw-art .skw-node-ico{position:absolute;inset:4px;width:calc(100% - 8px);height:calc(100% - 8px);border-radius:7px;pointer-events:none}
.skw-art::before,.skw-art::after{content:"";position:absolute;pointer-events:none}
.skw-art::after{inset:0;background:url("${v109Art("skill-node-locked")}") center/100% 100% no-repeat}
.skw-art[data-state=learned]::after{background-image:url("${v109Art("skill-node")}")}
.skw-art[data-state=ready]::after{background-image:url("${v109Art("skill-node-ready")}")}
.skw-art[data-state=ready] .skw-node-ico{filter:grayscale(1)}
.skw-art:is([data-state=locked],[data-state=not-in-game]) .skw-node-ico{filter:grayscale(1) brightness(.65)}
.skw-art[data-state=locked]::before{z-index:1;right:-4px;bottom:-1px;width:22px;height:22px;border-radius:50%;background:#252726 url("${skillLock}") center/contain no-repeat}
.skw-art[data-state=not-in-game]::before{content:"…";z-index:1;bottom:3px;right:3px;color:white;background:#404040;border-radius:6px;font:700 14px/12px sans-serif;padding:0 3px 4px}
.skw-node[data-state=learned]{cursor:grab}
.skw-node:hover{filter:brightness(1.12)}
.skw-node.selected{outline:2px solid #aa7218;outline-offset:3px;box-shadow:0 0 14px 5px #f5bd4b}
.skw-node:active{transform:translateY(1px)}
.skw-node-name{font:${T.emphasis} 15px/18px ${font};color:${C.ink};text-align:center;white-space:nowrap}
.skw-node-row{display:flex;justify-content:center;align-items:center;gap:6px}
.skw-node-lv{font:${T.emphasis} 13px/18px ${font};color:${C.sub};white-space:nowrap}
.skw-tag{display:inline-grid;place-items:center;padding:0 9px;border-radius:9px;font:${T.emphasis} 12.5px/18px ${font};color:#fff;white-space:nowrap;background:#2f6db4}
.skw-tag.buff{background:#2f8a3e}
.skw-tag.passive{background:#7c3fa8}
.skw-legend{display:flex;align-items:center;gap:18px;border-top:1px solid #d9bf8f;font:${T.emphasis} 14px/36px ${font};color:${C.ink};white-space:nowrap}
.skw-legend-item{display:flex;align-items:center;gap:6px}
.skw-legend-item i{width:11px;height:11px;border-radius:3px;background:#e0892f}
.skw-legend-item.ready i{background:#f2c66d;border:1px solid #b07d2a}
.skw-legend-item.locked i{background:#b7a58a}
.skw-legend-item.soon i{background:#8f8f8f}
.skw-legend-note{margin-left:auto;font-size:13px;color:${C.sub}}
.skw-detail{border-radius:12px;border:1px solid #997440;background:#142c2e;color:#fff1cd;box-shadow:inset 0 0 28px #0002}
.skw-detail-line{font:${T.emphasis} 14px/22px ${font};color:#cfddda;white-space:nowrap}
.skw-detail-name{font:${T.emphasis} 28px/38px ${font};color:#ffdc95;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.skw-detail-lv{font:${T.emphasis} 20px/30px ${font};text-align:right;white-space:nowrap}
.skw-pips{display:flex;gap:3px}
.skw-pips i{flex:1;border-radius:2px;background:#425a57}
.skw-pips i.on{background:#ffd581}
.skw-status{margin:0;font:${T.regular} 16px/22px ${font}}
.skw-status[data-block="not-in-game"],.skw-status[data-block="needs"],.skw-status[data-block="no-points"]{color:#ffc79b}
.skw-info{border-radius:8px;background:#213d3d;border:1px solid #45605a;box-sizing:border-box}
.skw-info{display:grid;grid-template-columns:18px 1fr;column-gap:8px;align-content:center;padding:0 10px}
.skw-info-icon{grid-row:1/3;align-self:center;width:18px;height:18px}
.skw-info-label{font:${T.regular} 13px/16px ${font};color:#c7dddb}
.skw-info-value{font:${T.emphasis} 16px/22px ${font};white-space:nowrap}
.skw-levels{display:grid;grid-template-rows:27px 63px 32px 1fr}
.skw-level-head{display:flex;align-items:center;justify-content:space-between;font:${T.emphasis} 15px/21px ${font};color:#ffdc95}
.skw-level-head small{font:${T.regular} 12px/17px ${font};color:#c0d1cf}
.skw-delta{color:#8cebbf;font-size:14px}
.skw-values{display:flex;align-items:center;border-radius:8px;background:#223f3d;border:1px solid #47665d}
.skw-value{flex:1;display:grid;height:48px;align-content:center;position:relative;text-align:center;white-space:nowrap;color:#fff1cf;font:${T.regular} 13px/18px ${font}}
.skw-value b{font:${T.emphasis} 18px/23px ${font}}
.skw-value.plan{color:#ffcf78}
.skw-value.next{color:#8cebbf}
.skw-value+.skw-value::before{content:"→";position:absolute;left:-9px;top:14px;font-size:18px;color:#d8e0d9}
.skw-bonus-list{display:grid;grid-auto-rows:1fr}
.skw-bonus{display:grid;grid-template-columns:18px 43px 1fr auto;align-items:center;gap:5px;color:#ffeac7;border-top:1px solid #47615b99;white-space:nowrap;font:${T.regular} 13.5px/20px ${font}}
.skw-bonus i{display:grid;place-items:center;width:15px;height:15px;border:1px solid #829690;border-radius:4px;font:700 14px/15px Arial}
.skw-bonus img{width:14px;height:14px}
.skw-bonus small{padding:1px 7px;border-radius:5px;background:#315454;font:${T.emphasis} 12px/17px ${font}}

.skw-bonus[data-state=active]{color:#8cebbf}
.skw-bonus[data-state=active] i{color:#11382c;background:#8cebbf}
.skw-bonus:is([data-state=planned],[data-state=next]){color:#ffcf78}
.skw-bonus:is([data-state=planned],[data-state=next]) small{background:#59462b}
.skw-bonus[data-state=planned] i{color:#453219;background:#ffcf78}
.skw-chain-item.draft{color:#ffcf78}
.skw-section{font:${T.emphasis} 14px/22px ${font};color:#ffdc95}
.skw-plan{box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;color:#452f23;background:#fff2d4;border:1px solid #bb9255;border-radius:11px;box-shadow:0 2px 3px #63461722;text-align:center}
.skw-plan-title{background:#1b4841;color:#fff0cb;font:${T.emphasis} 18px/42px ${font}}
.skw-summary{font:${T.emphasis} 15px/35px ${font};color:#70421a;background:#f4dca7}
.skw-changes{display:flex;flex:1;flex-direction:column;gap:5px;padding:8px;min-height:0;overflow-y:auto}
.skw-placeholder,.skw-plan-note{white-space:pre-line;font:${T.regular} 14px/22px ${font};color:#715135}
.skw-placeholder{margin:auto}
.skw-plan-note{padding:8px 0;border-top:1px solid #dec393;font-size:13px;line-height:19px}
.skw-change{display:grid;grid-template-columns:35px 1fr;text-align:left;column-gap:8px;align-items:center;cursor:pointer;border:1px solid #d2b678;border-radius:7px;background:#fff9e9;color:#38261c;padding:6px;font:${T.emphasis} 14px/19px ${font};white-space:nowrap}
.skw-change img{width:35px;height:35px;grid-row:1/3;border-radius:6px}
.skw-change span{color:#146655;font-size:13px}
.skw-change:hover,.skw-change[aria-pressed=true]{background:#ffedb7;border-color:#9e6318}
.skw-node.planned::before{content:"+";z-index:1;right:-6px;top:-5px;width:18px;height:18px;background:#146958;color:#fff9da;font:bold 17px/17px sans-serif;border:1px solid #ffdf93;border-radius:50%}
.skw-node.preview-only{cursor:pointer}
.skw-node-lv.planned{color:#106451}
.skw-pips i.planned{background:#68e2be}
.skw-minus,.skw-reset,.skw-confirm{border:0;padding:0;cursor:pointer;font:${T.emphasis} 17px/1.35 ${font};color:${C.ink};background:transparent}
.skw-minus{font-size:25px;border-radius:8px;background:#294846;color:#ffdf9d;border:1px solid #b69765}
/* (G5.82 เจ้าของเห็นเส้นกลางปุ่ม) ภาพเดียวกันยืดเต็มปุ่มรองใต้กรอบ 9 ส่วน: รอยต่อของชิ้นตอนหน้าต่างย่อขยายไม่เห็นพื้นมืด (ดู setD2ConfirmArt) */
.skw-reset{border-image:url("${v109Art("btn-secondary")}") 0 36 fill / 0 18px stretch;background:url("${v109Art("btn-secondary")}") 0 0/100% 100% no-repeat border-box}
.skw-confirm{border-image:url("${v109Art("btn-primary")}") 0 36 fill / 0 18px stretch;background:url("${v109Art("btn-primary")}") 0 0/100% 100% no-repeat border-box;color:#fff2c3;font-size:18px}
:is(.skw-minus,.skw-reset,.skw-confirm):enabled:hover{filter:brightness(1.15)}
:is(.skw-minus,.skw-reset,.skw-confirm):enabled:active{transform:translateY(1px)}
:is(.skw-minus,.skw-reset,.skw-confirm):disabled{cursor:default;opacity:.54;filter:saturate(.55)}
.skw-up{padding:0 24px;justify-content:space-between;gap:12px}
.skw-up span:last-child{flex:0 0 auto}
.skw-up-main{font:${T.emphasis} 18px ${font}}
.skw-up-cost{font:${T.emphasis} 14px ${font};color:${C.sub}}
`;
  document.head.appendChild(style);
}
