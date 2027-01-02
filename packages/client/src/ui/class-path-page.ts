// (G5.84 แชมป์ 25 ธ.ค. 2026) หน้าเส้นทางอาชีพของ Novice: เปิดจากปุ่ม "เส้นทางอาชีพ" ในหน้าสกิล และหลังคุยกับครูนาเดีย (G10.65)
// Novice ซ้าย → Warrior / Archer / Mage ขวา · กดอาชีพ = ดูสายคลาส 2 → คลาส 3 ก่อนตัดสินใจ · "เลือกอาชีพนี้" ต้องกดยืนยันอีกครั้ง
// (G5.88) ทุกอาชีพใช้ผังเดียวกับหน้าสกิล มีปุ่มเลือกเฉพาะเมื่อเปิดผ่านหน้าเปลี่ยนอาชีพ
// ส่ง C2S.changeJob ตัวเดิม (changeFirstClass) เซิร์ฟเวอร์ตัดสินผล · กรอบ ปุ่ม ฟอนต์ของหน้าเส้นทางอาชีพเดิม (CareerDialog · .wc-sheet)
import type { ChangeJobResult } from "@upclass/shared";
import { CLASS_PROFILES, type FirstClass } from "@upclass/shared/data/novice.ts";
import { CLASS_KITS } from "@upclass/shared/data/items.ts";
import { ClericCareer } from "./cleric-career.ts";
import { MAGE_CAREER_PICTURES, MageCareer } from "./mage-career.ts";
import { ASSASSIN_CAREER_PICTURES, AssassinCareer } from "./assassin-career.ts";
import { ARCHER_CAREER_PICTURES, ArcherCareer } from "./archer-career.ts";
import { CareerDialog, button, lockSign, withLock, type CareerChoose, type CareerContext, type ChooseSlot } from "./career-dialog.ts";
import { el } from "./town-panels.ts";
import { WarriorCareer } from "./warrior-career.ts";
import { WARRIOR_CAREER_PICTURES } from "./warrior-career-style.ts";
import { SKILLS } from "@upclass/shared/data/growth.ts";
import { skillArt } from "../art/ui/v109-art.ts";
import { effectAtRank } from "./skill-window.ts";
import { afterCover } from "../art/ui/board-picture.ts";
import { worldArtUrl } from "../art/world/assets.ts";
import { SKILL_RESET_NOTICE, changeJobText, choicePreview, confirmClassText } from "../logic/novice-choice.ts";
import { CHOOSE_NOTE, IN_DEVELOPMENT, NOT_OPEN_MAP, type ChooseState, type PathClass } from "../logic/class-path.ts";
import { itemIcon } from "./item-icon.ts";
import logo from "../art/brand/upclass-online-poster-match.webp";
import "./class-path-spotlight.css";

export interface ClassPathDeps extends CareerContext {
  paths(): PathClass[];
  state(): ChooseState;
  /** ส่งคำขอเปลี่ยนอาชีพ · false = ส่งไม่ได้ (หลุดการเชื่อมต่อ) */
  choose(job: FirstClass): boolean;
  goToTrainer(): void;
  /**
   * (G15.49) ภาพ Novice ของผู้เล่นภาพเดียวกับหน้าตัวละคร (ตัวละครตัวเองกับชุดที่สวม · world.outfitPortrait) ·
   * ให้เฉพาะตอนยังเป็น Novice: อาชีพอื่นไม่มีภาพ Novice ของตัวเอง ช่องซ้ายเหลือแค่ตัวหนังสือเหมือนเดิม
   */
  portrait?(): string | undefined;
}

const art = (import.meta.env?.BASE_URL ?? "/") + "art/";
/** ภาพที่มีอยู่แล้วของหน้าเส้นทางอาชีพเดิม */
// (G9.100) ภาพตัวฐาน Warrior: ที่อยู่เดียวกับหน้าเกม (WORLD_ART.idle) ไบต์เดียวกับ v109-base.png เดิม = ได้จากแคช ไม่โหลดซ้ำ
const PORTRAIT: Partial<Record<FirstClass, string>> = { warrior: worldArtUrl("idle"), archer: art + "archer-career/archer.webp", mage: art + "mage-career/mage.webp", cleric: art + "cleric-career/cleric.webp", assassin: art + "assassin-career/assassin.webp" };
const SPOTLIGHT: Record<FirstClass, { role: string; weapon: string; strengths: string[]; crest: number }> = {
  warrior: { role: "แนวหน้า · โจมตีระยะประชิด", weapon: "ดาบและโล่", strengths: ["รับมือศัตรูหลายตัวด้วยการกวาดดาบ", "ตั้งโล่รับแรงโจมตีและขัดจังหวะศัตรู", "STR เพิ่มพลังโจมตี · VIT เพิ่มความอึด"], crest: 2 },
  archer: { role: "โจมตีกายภาพระยะไกล", weapon: "ธนูและซองลูกศร", strengths: ["รักษาระยะและโจมตีจากพื้นที่ปลอดภัย", "ยิงหลายเป้าหมายและเจาะแนวศัตรู", "DEX เพิ่มพลังโจมตี · AGI เพิ่มความเร็ว"], crest: 0 },
  mage: { role: "โจมตีเวทระยะไกล", weapon: "คทาและตำราเวท", strengths: ["ควบคุมไฟ น้ำแข็ง สายฟ้า และดิน", "เวทโจมตีพื้นที่และควบคุมจังหวะการต่อสู้", "INT เพิ่มพลังเวท · DEX ช่วยร่ายเร็วขึ้น"], crest: 4 },
  assassin: { role: "โจมตีระยะประชิดอย่างรวดเร็ว", weapon: "มีดหลักและมีดรอง", strengths: ["โจมตีต่อเนื่องด้วยมีดคู่", "คล่องตัว หลบหลีก และทำคริติคอลได้ดี", "AGI เพิ่มพลังโจมตี · LUK เสริมคริติคอล"], crest: 8 },
  "soul-binder": {role:"เวท · ควบคุมฝูงศัตรู",weapon:"เคียวและตะเกียง",strengths:["วิญญาณ","โลหิต","ศาสตร์มรณะ"],crest:7},
  cleric: { role: "เวทแสง · สนับสนุนปาร์ตี้", weapon: "คทาและตำราเวท", strengths: ["โจมตีด้วยเวทสุริยันและแสงพิพากษา", "พลังเวทและความอึดเหมาะกับสายสนับสนุน", "INT เพิ่มพลังเวท · VIT เพิ่ม HP และการป้องกัน"], crest: 3 },
};

type Exhibition = typeof import("./soul-career/index.ts");
type DisplayPath = PathClass | Exhibition["entry"];

function classCrest(parent: HTMLElement, job: DisplayPath["id"], exhibition?: Exhibition) {
  const mark = el("span", "cp-crest", parent);
  mark.setAttribute("aria-hidden", "true");
  const index = job === "soul-binder" ? exhibition!.entry.crest : SPOTLIGHT[job].crest;
  mark.style.backgroundPosition = `${(index % 4) * 100 / 3}% ${Math.floor(index / 4) * 50}%`;
  if (exhibition) exhibition.crest(mark, job);
  else if (job !== "soul-binder") itemIcon(CLASS_KITS[job]?.[0]?.[1], mark, 34);
}
/** C17 ใน data/Town/trainer.md คำต่อคำ: ระหว่างรอผลจากเซิร์ฟเวอร์ */
const CHECKING = "กำลังตรวจสอบอาชีพของคุณ";
/** (G5.117) เน็ตหลุดหรือคำตอบหาย: ครบเวลานี้ปุ่มกลับมา · กดซ้ำได้ เซิร์ฟเวอร์ไม่เปลี่ยนอาชีพซ้ำ */
export const CLASS_ANSWER_MS = 8000;
export const CLASS_NO_ANSWER = "ยังไม่ได้คำตอบจากเซิร์ฟเวอร์ ลองกดอีกครั้ง";

let warm: HTMLImageElement[] | undefined;
/** (G5.90) ภาพแผนผังอาชีพ โหลดล่วงหน้าครั้งเดียว ทีละ 2 ไฟล์หลังจอโหลดปิด (คิวภาพของเกม) · เก็บตัวอ้างไว้ให้ภาพไม่หลุดจากแคช */
export function warmClassPath(): void {
  if (warm) return;
  const kept: HTMLImageElement[] = (warm = []);
  const { covers, advanced } = WARRIOR_CAREER_PICTURES;
  const icons = SKILLS.filter((s) => s.id.startsWith("warrior.")).map((s) => skillArt(s.id)!);
  // การ์ดก่อน · ไอคอนในสมุดสกิล (ต้องกดอีกชั้น) ท้ายสุด
  for (const url of [PORTRAIT.warrior!, ...covers, ...ARCHER_CAREER_PICTURES, ...MAGE_CAREER_PICTURES, ...ASSASSIN_CAREER_PICTURES, ...icons, advanced]) {
    afterCover(() => {
      const img = new Image();
      kept.push(img);
      img.src = url;
      return img.decode().catch(() => undefined);
    });
  }
  for (const job of Object.keys(SPOTLIGHT)) {
    afterCover(() => {
      const img = new Image();
      kept.push(img);
      img.src = `${art}class-spotlight/${job}.webp`;
      return img.decode().catch(() => undefined);
    });
  }
}

const style = `
.cp-host{position:absolute;font:500 16px Prompt,Tahoma,sans-serif}
/* (G5.90) แผนผังภาพและสมุดสกิลวัดขนาดแบบเดียวกับตอนอยู่ในหน้าสกิล (.d2 *) ไม่งั้นท้ายรายการจมใต้แถบล่าง */
.cp-host *{box-sizing:border-box}
/* ข้อความยืนยันยาวสามบรรทัด (ของที่ได้ + สกิล) ต้องไม่ชนขอบบนของแถบล่างสูง 70px */
.cp-host .wc-choose-text{line-height:1.3}
.cp-map{display:grid;grid-template-columns:330px 1fr;gap:26px 46px;padding:26px 30px;height:100%;box-sizing:border-box}
.cp-novice,.cp-profile{background:#153e42;color:#fff2d4;border:2px solid #a46c45;border-radius:13px;padding:24px;text-align:center;display:flex;flex-direction:column;justify-content:center;gap:10px}
.cp-novice small,.cp-profile small,.cp-class small{color:#efc783;font-weight:bold;letter-spacing:.06em}
.cp-novice h3{font-size:34px}
/* (G15.49) ภาพ Novice ช่องซ้าย: กล่องขนาดเดียวกับภาพ Warrior / Archer ในการ์ดขวา (กว้าง 190 สูงเท่าการ์ด ~210) ตัวละครจึงขนาดเท่ากัน */
.cp-novice .cp-face{width:190px;height:210px;align-self:center}
.cp-classes{display:grid;grid-template-rows:repeat(5,minmax(0,1fr));gap:10px;min-height:0}
.cp-class{position:relative;display:flex;align-items:center;gap:22px;padding-right:20px;border-radius:13px;border:2px solid #a46c45;background:#fff5df;box-shadow:0 3px #80653b33;overflow:hidden}
.cp-class small{color:#8a5a26}
.cp-class h3{font-size:23px}
.cp-class p{color:#41524f;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cp-class .cp-text{flex:1}
.cp-face{position:relative;overflow:hidden;width:190px;height:100%;flex:none;background:#153e42;display:grid;place-items:center;color:#efc783;font-weight:bold}
.cp-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.wc-sheet :is(.cp-class button,.cp-choose button.cp-go){color:#312616;border:1px solid #ba8841;background:linear-gradient(#ffe7a5,#daaa54)}
/* (G5.90) ทั้งการ์ดกดได้ (รวมภาพ): ปุ่มแผ่คลุมการ์ด · filter/transform ทำให้พื้นที่กดหดเหลือแค่ปุ่มตอนชี้ */
.cp-class button::after{content:"";position:absolute;inset:0;border-radius:11px}
.wc-sheet .cp-class button:is(:hover,:active):enabled{filter:none;transform:none}
.wc-sheet .cp-class button:hover{background:linear-gradient(#ffefb9,#e7b356)}
.cp-class:hover,.cp-class:focus-within{box-shadow:0 0 0 3px #e9b459,0 5px 14px #77532940}
.cp-detail{display:grid;grid-template-columns:380px 1fr;gap:24px;padding:24px;height:100%;box-sizing:border-box}
.cp-profile .cp-face{width:100%;height:250px;border-radius:11px;background:#0e2e31}
.cp-profile pre{margin:0;font:inherit;font-size:15px;white-space:pre-wrap;color:#ffe9bd}
.cp-right{display:flex;flex-direction:column;gap:16px;min-height:0}
.cp-right h3{font-size:24px}
.cp-branches{display:grid;gap:14px;overflow:auto}
.cp-branch{display:grid;grid-template-columns:1fr 34px 1fr;align-items:stretch;gap:8px}
.cp-step{border:1px solid #ac8b55;border-radius:12px;background:#fff5df;padding:12px 16px}
.cp-step small{color:#8a5a26;font-weight:bold}
.cp-step b{display:block;font-size:20px}
.cp-step p{font-size:15px;color:#41524f;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.cp-arrow{align-self:center;text-align:center;font-size:26px;color:#966832}
.cp-soon{border:1px dashed #ac8b55;border-radius:12px;padding:30px;text-align:center;font-size:22px;color:#6b5a3d;background:#fff5df}
.cp-choose{margin-top:auto;display:flex;align-items:center;gap:16px;flex-wrap:wrap;border-top:2px solid #b59560;padding-top:16px}
.cp-actions{display:flex;gap:12px}
.cp-choose span{flex:1;min-width:240px;font-weight:600}
.wc-compact .cp-map,.wc-compact .cp-detail{grid-template-columns:1fr;height:auto}
.wc-compact .cp-classes{grid-template-rows:repeat(5,minmax(150px,auto))}
.wc-compact .cp-branch{grid-template-columns:1fr}
.wc-compact .cp-arrow{transform:rotate(90deg)}
`;

function face(parent: HTMLElement, job: DisplayPath["id"] | "novice", label: string, src = job === "novice" || job === "soul-binder" ? undefined : PORTRAIT[job]) {
  const box = el("div", "cp-face", parent);
  box.setAttribute("aria-hidden", "true");
  if (src) {
    const img = el("img", "", box);
    img.alt = "";
    img.draggable = false;
    img.src = src;
  } else box.textContent = label;
}

export class ClassPathPage extends CareerDialog<DisplayPath> {
  private confirming: FirstClass | undefined;
  private waiting = false;
  private waitTimer: ReturnType<typeof setTimeout> | undefined;
  private error = "";
  /** อาชีพที่กำลังดู (แผนผังภาพหรือหน้าข้อความ) */
  private picked: DisplayPath | undefined;
  private exhibition?: Exhibition;
  private previewCareer?: ReturnType<Exhibition["create"]>;
  /** ปุ่มเลือกของหน้าข้อความ (อาชีพที่ยังไม่มีแผนผังภาพ) */
  private textSlot: ChooseSlot | undefined;
  private spotlightSlot: ChooseSlot | undefined;
  /** แผนผังภาพ สร้างครั้งแรกที่เปิด */
  private readonly careers: Partial<Record<FirstClass, WarriorCareer | ArcherCareer | MageCareer | AssassinCareer | ClericCareer>> = {};

  constructor(host: HTMLElement, private readonly deps: ClassPathDeps) {
    // หน้าต่างนี้อยู่ใต้ body ตรง ๆ (ไม่ได้อยู่ในหน้าสกิลที่ตั้งฟอนต์ไว้): ครอบด้วยกล่องที่ตั้งฟอนต์ของเกม
    super(el("div", "cp-host", host), deps, "เส้นทางอาชีพ");
    this.content.closest(".wc-dialog")?.classList.add("cp-spotlight");
    {
      void import("./soul-career/index.ts").then(mod => {
        this.exhibition = mod;
        this.content.closest(".wc-dialog")?.classList.add("cp-six");
        if (this.isOpen && !this.waiting && !this.confirming) this.map(this.picked?.id);
      });
    }
    const brand = el("img", "cp-brand", this.title.parentElement!);
    brand.src = logo;
    brand.alt = "UPCLASS Online";
    this.title.before(brand);
    if (!host.querySelector("style.cp-theme")) el("style", "cp-theme", host).textContent = style;
    addEventListener("resize", () => {
      this.layout();
      this.career?.layout();
    });
    // เกมจับปุ่ม Esc ไว้เอง (Phaser) หน้าต่างจึงไม่ได้รับ cancel ของเบราว์เซอร์: ถอยทีละหน้าที่นี่ แบบเดียวกับหน้าสกิล
    document.addEventListener("keydown", (e) => {
      const top = this.career ?? (this.isOpen ? this : undefined);
      if (e.key !== "Escape" || !top) return;
      e.stopPropagation();
      e.preventDefault();
      if (!e.repeat) top.back();
    }, true);
  }

  /** (G5.91) อาชีพที่เปิดดูอยู่ตอนนี้ (ฉากวาดตัวของอาชีพนี้เตรียมไว้ก่อนกดยืนยัน) */
  get looking(): FirstClass | undefined {
    return this.picked?.id;
  }

  /** แผนผังภาพที่เปิดอยู่ */
  private get career() {
    if (this.previewCareer?.isOpen) return this.previewCareer;
    return Object.values(this.careers).find((c) => c.isOpen);
  }

  private careerOf(id: FirstClass): WarriorCareer | ArcherCareer | MageCareer | AssassinCareer | ClericCareer | undefined {
    const { player, growth } = this.deps;
    const choosing: CareerChoose = { draw: (slot) => this.drawSlot(slot), back: () => this.list(id) };
    return (this.careers[id] ??= id === "warrior"
      ? new WarriorCareer(this.host, { player, growth, choosing, effect: effectAtRank })
      : id === "cleric" ? new ClericCareer(this.host, { player, growth, choosing })
      : id === "mage" ? new MageCareer(this.host, { player, growth, choosing })
      : id === "assassin" ? new AssassinCareer(this.host, { player, growth, choosing })
      : new ArcherCareer(this.host, { player, growth, choosing }));
  }

  private showPreviewCareer() {
    if (!this.exhibition || this.waiting) return;
    this.previewCareer ??= this.exhibition.create(this.host, {
      player: this.deps.player, growth: this.deps.growth,
      choosing: { draw: slot => this.drawSlot(slot), back: () => this.list("soul-binder") },
    });
    super.close();
    this.spotlightSlot = undefined;
    this.previewCareer.open();
  }

  private list(focus?: DisplayPath["id"]) {
    if (this.isOpen) this.map(focus);
    else this.open(focus);
  }

  private pick(job: PathClass) {
    const career = this.careerOf(job.id);
    if (!career) return this.detail(job);
    super.close();
    this.confirming = undefined;
    this.error = "";
    this.textSlot = undefined;
    this.spotlightSlot = undefined;
    this.picked = job;
    career.open();
  }

  override close() {
    this.career?.close();
    super.close();
    this.confirming = undefined;
    this.textSlot = undefined;
    this.spotlightSlot = undefined;
    this.picked = undefined;
  }

  protected map(focus?: string) {
    this.current = undefined;
    this.confirming = undefined;
    this.textSlot = undefined;
    this.error = "";
    const paths: DisplayPath[] = [...this.deps.paths()];
    if (this.exhibition) {
      const order = ["warrior", "mage", "archer", "assassin", "cleric"];
      paths.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      paths.push(this.exhibition.entry);
    }
    const job = paths.find(p => p.id === focus) ?? paths.find(p => p.id === this.deps.growth()?.jobId) ?? paths[0];
    this.picked = job;
    this.spotlightSlot = undefined;
    this.title.textContent = "เลือกเส้นทางอาชีพ";
    this.foot(NOT_OPEN_MAP, "ปิด", true);
    this.content.replaceChildren();
    if (!job) return;
    const map = el("div", "cp-showcase", this.content);
    const list = el("nav", "cp-select-list", map);
    list.setAttribute("aria-label", "อาชีพที่เลือกได้");
    if (this.exhibition) list.style.setProperty("--career-count", String(paths.length));
    for (const path of paths) {
      const card = el("article", "cp-class", list);
      card.dataset.career = path.id;
      const choose = button(card, "", () => { if (!this.waiting) this.map(path.id); });
      choose.dataset.noviceJob = path.id;
      choose.setAttribute("aria-pressed", String(path.id === job.id));
      choose.setAttribute("aria-label", path.name + " " + path.english);
      classCrest(choose, path.id, this.exhibition);
      if (path.id === "soul-binder") face(choose, path.id, path.english, this.exhibition!.entry.actor);
      else face(choose, path.id, path.english);
      const label = el("span", "cp-class-name", choose);
      el("small", "", label).textContent = path.english.toUpperCase();
      el("strong", "", label).textContent = path.name;
    }
    const stage = el("section", "cp-stage", map);
    stage.dataset.career = job.id;
    const background = job.id === "soul-binder" ? this.exhibition!.entry.scene : `${art}class-spotlight/${job.id}.webp`;
    stage.style.backgroundImage = `url("${background}")`;
    if (job.id === "soul-binder") face(stage, job.id, job.english, this.exhibition!.entry.actor);
    else face(stage, job.id, job.english);
    const novice = el("div", "cp-current", stage);
    const me = this.deps.portrait?.();
    if (me) face(novice, "novice", "Novice", me);
    const current = this.deps.growth()?.jobId;
    const player = this.deps.player();
    el("span", "", novice).textContent = `${current === "novice" ? "Novice" : paths.find(p => p.id === current)?.english ?? ""} · Lv. ${player?.level ?? 1} · Job Lv. ${this.deps.growth()?.jobLevel ?? 1}`;
    const panel = el("section", "cp-summary", map);
    const summary = el("div", "cp-summary-content", panel);
    const profile = job.id === "soul-binder" ? this.exhibition!.entry : SPOTLIGHT[job.id];
    const heading = el("div", "cp-hero-heading", summary);
    classCrest(heading, job.id, this.exhibition);
    const name = el("div", "", heading);
    el("h3", "", name).textContent = job.name;
    el("strong", "", name).textContent = job.english;
    el("p", "cp-story", summary).textContent = job.text ?? IN_DEVELOPMENT;
    const role = el("div", "cp-fact", summary);
    el("b", "", role).textContent = "บทบาท";
    el("span", "", role).textContent = profile.role;
    const gear = el("div", "cp-fact", summary);
    el("b", "", gear).textContent = "อุปกรณ์หลัก";
    el("span", "", gear).textContent = profile.weapon;
    const icons = el("span", "cp-gear-icons", gear);
    if (job.id === "soul-binder") this.exhibition!.equipment(icons);
    else {
      for (const [slot, id] of CLASS_KITS[job.id] ?? []) {
        if (slot === "right-hand" || slot === "left-hand") itemIcon(id, icons, 42);
      }
    }
    el("h4", "cp-strength-title", summary).textContent = "จุดเด่นของอาชีพ";
    const strengths = el("ul", "cp-strengths", summary);
    for (const strength of profile.strengths) el("li", "", strengths).textContent = strength;
    const stats = job.id === "soul-binder" ? this.exhibition!.entry.bonus : CLASS_PROFILES[job.id].bonus;
    const bonus = Object.entries(stats).map(([stat, value]) => `${stat.toUpperCase()} +${value}`).join(" · ");
    el("p", "cp-bonus", summary).textContent = `โบนัสถาวร · ${bonus}`;
    const controls = el("div", "cp-controls", panel);
    const status = el("p", "cp-choice-status", controls);
    status.setAttribute("role", "status");
    const preview = el("small", "cp-choice-preview", controls);
    const actions = el("div", "cp-choice-actions", controls);
    el("p", "cp-one-time", controls).textContent = "เลือกอาชีพได้ครั้งเดียว";
    this.spotlightSlot = { note: message => { status.textContent = message; }, preview, actions };
    this.drawSlot(this.spotlightSlot);
    const target = map.querySelector<HTMLButtonElement>('[data-career="' + job.id + '"] button');
    target?.focus({ preventScroll: true });
  }

  /** หน้าข้อความ: เฉพาะอาชีพที่ยังไม่มีแผนผังภาพ */
  private detail(job: PathClass) {
    this.current = this.picked = job;
    this.error = "";
    this.confirming = undefined;
    this.title.textContent = "เส้นทางอาชีพ　·　" + job.name;
    this.foot("ดูสายถัดไปได้โดยไม่เปลี่ยนอาชีพ", "กลับสู่เส้นทางอาชีพ");
    this.content.replaceChildren();
    const page = el("div", "cp-detail", this.content);
    page.dataset.career = job.id;
    const side = el("article", "cp-profile", page);
    face(side, job.id, job.english);
    el("small", "", side).textContent = job.english.toUpperCase();
    el("h3", "", side).textContent = job.name;
    if (job.text) el("p", "", side).textContent = job.text;
    el("pre", "", side).textContent = this.preview(job.id);
    const right = el("section", "cp-right", page);
    el("h3", "", right).textContent = "สายถัดไป";
    lockSign(right, 2, "line");
    if (!job.branches.length) el("div", "cp-soon", right).textContent = IN_DEVELOPMENT;
    else {
      const list = el("div", "cp-branches", right);
      for (const b of job.branches) {
        const row = el("div", "cp-branch", list);
        row.dataset.branch = b.second.id;
        this.step(row, b.second);
        el("div", "cp-arrow", row).textContent = "›";
        if (b.third) this.step(row, b.third);
        else el("div", "cp-step cp-soon", row).textContent = IN_DEVELOPMENT;
      }
    }
    const row = el("div", "cp-choose", right);
    const status = el("span", "", row);
    status.setAttribute("role", "status");
    this.textSlot = { note: (t) => { status.textContent = t; }, preview: el("small", "", row), actions: el("div", "cp-actions", row) };
    this.textSlot.preview.hidden = true;
    this.redraw();
    this.refresh();
  }

  private step(parent: HTMLElement, job: { tier: number; name: string; english: string; text?: string }) {
    const box = el("div", "cp-step", parent);
    el("small", "", box).textContent = withLock("คลาส " + job.tier + " · " + job.english, job.tier);
    el("b", "", box).textContent = job.name;
    if (job.text) el("p", "", box).textContent = job.text;
  }

  private preview(job: FirstClass): string {
    const p = this.deps.player();
    return p ? choicePreview(job, p.level) : "";
  }

  /** วาดปุ่มเลือกของหน้าที่เปิดอยู่ใหม่ */
  private redraw() {
    if (this.career) this.career.drawChoose();
    else if (this.isOpen && this.spotlightSlot) this.drawSlot(this.spotlightSlot);
    else if (this.isOpen && this.textSlot) this.drawSlot(this.textSlot);
  }

  /** ปุ่มเลือกอาชีพ: แถบล่างของแผนผังภาพ หรือท้ายหน้าข้อความ · error = เหตุผลที่เปลี่ยนไม่สำเร็จ */
  private drawSlot(slot: ChooseSlot) {
    const job = this.picked;
    if (!job) return;
    const { actions } = slot;
    actions.replaceChildren();
    const state = this.deps.state();
    const spotlight = slot === this.spotlightSlot;

    slot.preview.textContent = state === "classed" || (spotlight && this.confirming !== job.id) ? "" : "หลังเลือก: " + this.preview(job.id).replaceAll("\n", " · ");
    if (spotlight) {
      if (this.confirming !== job.id) {
        const view = button(actions, "ดูรายละเอียดอาชีพ ›", () => job.id === "soul-binder" ? this.showPreviewCareer() : this.pick(job));
        view.classList.add("cp-detail-action");
        view.disabled = this.waiting;
      }
      for (const choice of this.content.querySelectorAll<HTMLButtonElement>("[data-novice-job]")) choice.disabled = this.waiting;
    }
    slot.note(this.error);
    if (this.waiting) return slot.note(CHECKING);
    if (state === "trainer") {
      slot.note(CHOOSE_NOTE.trainer);
      button(actions, "ไปหาครูนาเดีย  ›", () => { this.close(); this.deps.goToTrainer(); }).classList.add("cp-go");
      return;
    }
    if (state !== "ready") {
      slot.note(CHOOSE_NOTE[state]);
      button(actions, spotlight ? "ยืนยันเปลี่ยนอาชีพ" : "เลือกอาชีพนี้", () => {}).disabled = true;
      return;
    }
    if (this.confirming !== job.id) {
      // (G5.108) แต้มสกิลรีเซ็ตและได้คืนครบ บอกตั้งแต่ก่อนกดเลือก
      if (!this.error) slot.note(SKILL_RESET_NOTICE);
      button(actions, spotlight ? "ยืนยันเปลี่ยนอาชีพ" : "เลือกอาชีพนี้", () => { this.error = ""; this.confirming = job.id; this.redraw(); }).classList.add("cp-go");
      return;
    }
    slot.note(confirmClassText(job.name));
    button(actions, "ยืนยัน", () => {
      this.waiting = this.deps.choose(job.id);
      if (!this.waiting) this.fail({ ok: false, reason: "save-error" });
      else {
        clearTimeout(this.waitTimer);
        this.waitTimer = setTimeout(() => this.noAnswer(), CLASS_ANSWER_MS);
        this.redraw();
      }
    }).classList.add("cp-go");
    button(actions, "ยกเลิก", () => { this.confirming = undefined; this.redraw(); });
  }

  /** (G5.117) ไม่มีคำตอบ (ครบเวลา หรือเพิ่งต่อเน็ตใหม่): ปล่อยปุ่ม */
  noAnswer() {
    if (!this.waiting) return;
    clearTimeout(this.waitTimer);
    this.waiting = false;
    this.confirming = undefined;
    this.error = CLASS_NO_ANSWER;
    this.redraw();
  }

  private fail(e: Pick<ChangeJobResult, "ok" | "reason">) {
    this.confirming = undefined;
    this.error = changeJobText(e);
    this.redraw();
  }

  /** ผลจากเซิร์ฟเวอร์ · สำเร็จ = ปิดหน้าต่างทันที ไม่บังแสงเปลี่ยนอาชีพบนตัวละคร (G5.91) */
  result(e: Pick<ChangeJobResult, "ok" | "reason">) {
    const mine = this.waiting;
    this.waiting = false;
    clearTimeout(this.waitTimer);
    if (e.ok) this.close();
    else if (mine) this.fail(e);
  }

  /** เปิดหน้าเส้นทางอาชีพ · job = เปิดที่อาชีพนั้นเลย */
  show(job?: FirstClass) {
    warmClassPath();
    this.career?.close();
    this.list();
    const pick = job && this.deps.paths().find((p) => p.id === job);
    if (pick) this.pick(pick);
  }

  /** สถานะปุ่มเปลี่ยน (คุยกับครูแล้ว · ขึ้นเลเวล) วาดปุ่มใหม่ */
  update() {
    // (G5.117) คำตอบหายแต่เปลี่ยนอาชีพสำเร็จแล้ว (ข้อมูลใหม่หลังต่อเน็ต) = ปิดเหมือนได้คำตอบ
    if (this.waiting && this.deps.state() === "classed") return this.result({ ok: true });
    this.redraw();
  }
}
