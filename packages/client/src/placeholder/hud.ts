// แถบข้อมูลบนจอแบบชั่วคราว ข้อความธรรมดาและแถบสี่เหลี่ยม ไม่ใช่ HUD จริงของ Codex
import Phaser from "phaser";
import type { LinkStatus } from "../logic/text-th.ts";
import { TH } from "../logic/text-th.ts";
import { TUNING } from "../config/tuning.ts";
import { partText } from "../logic/quest-box.ts";
import { DEPTH, type BagLine, type ConnectionAction, type HudView, type NoticeTone, type PerfStats, type PlayerStats, type QuestLine } from "../view/renderer.ts";
import { FONT } from "./world.ts";

const TEXT_RES = Math.min(2, globalThis.devicePixelRatio || 1);
const MAX_NOTICES = 5;

interface Notice {
  text: Phaser.GameObjects.Text;
  until: number;
}

const toneColor: Record<NoticeTone, string> = { info: "#ffffff", good: "#b7f7c4", warn: "#ffd6a5" };

export class PlaceholderHud implements HudView {
  private readonly stats: Phaser.GameObjects.Text;
  private readonly hpBack: Phaser.GameObjects.Rectangle;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly hpText: Phaser.GameObjects.Text;
  private readonly perf: Phaser.GameObjects.Text;
  private readonly bag: Phaser.GameObjects.Text;
  /** ตัวติดตามภารกิจ (ลูกทีม ค เพิ่ม 12 ธ.ค.) ข้อความใต้แถบ HP */
  private readonly quests: Phaser.GameObjects.Text;
  private readonly skill: Phaser.GameObjects.Text;
  private readonly help: Phaser.GameObjects.Text;
  private readonly overlay: Phaser.GameObjects.Rectangle;
  private readonly overlayText: Phaser.GameObjects.Text;
  private readonly notices: Notice[] = [];
  private lastW = 0;
  private lastH = 0;
  private statsKey = "";
  private bagKey = "";
  private skillKey = "";
  private perfKey = "";

  constructor(private readonly scene: Phaser.Scene) {
    const t = (size: number, color = "#ffffff") =>
      scene.add
        .text(0, 0, "", { fontFamily: FONT, fontSize: `${size}px`, color, stroke: "#000000", strokeThickness: 3, resolution: TEXT_RES, lineSpacing: 4 })
        .setScrollFactor(0)
        .setDepth(DEPTH.hud);
    this.stats = t(16);
    this.hpBack = scene.add.rectangle(0, 0, 182, 14, 0x2b2b2b).setStrokeStyle(1, 0x000000).setOrigin(0, 0.5).setScrollFactor(0).setDepth(DEPTH.hud);
    this.hpFill = scene.add.rectangle(0, 0, 180, 12, 0x52b788).setOrigin(0, 0.5).setScrollFactor(0).setDepth(DEPTH.hud);
    this.hpText = t(12);
    this.perf = t(14, "#d8f3dc").setOrigin(1, 0);
    this.bag = t(14).setOrigin(1, 0);
    this.quests = t(14, "#ffe8a3");
    this.skill = t(15).setOrigin(0.5, 1);
    this.help = t(14, "#e9edc9").setOrigin(0.5, 1).setAlign("center");
    this.overlay = scene.add.rectangle(0, 0, 10, 10, 0x000000, 0.55).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.overlay);
    this.overlayText = t(24).setOrigin(0.5).setAlign("center").setDepth(DEPTH.overlay + 1);
    // (ลูกทีม ก รอบ 19) ปุ่มลองอีกครั้ง: คลิกที่ข้อความ
    this.overlayText.setInteractive({ useHandCursor: true }).on("pointerdown", () => this.overlayAction?.());
    this.setBag([]);
    this.setSkillText(TH.skillReady, true);
  }

  private overlayAction: (() => void) | undefined;

  setConnection(status: LinkStatus, text: string, hint?: string, action?: ConnectionAction): void {
    // ย้ายแมพ: ฉากแสดงจอเปลี่ยนแมพเอง
    const show = status !== "connected" && status !== "transferring";
    this.overlay.setVisible(show);
    this.overlayText.setVisible(show);
    this.overlayAction = show ? action?.run : undefined;
    if (show) this.overlayText.setText([text, hint, action ? `[ ${action.label} ]` : ""].filter(Boolean).join("\n"));
  }

  setPlayerStats(s: PlayerStats): void {
    const key = `${s.name}|${s.level}|${s.exp}|${s.expToNext}|${Math.round(s.hp)}|${s.maxHp}`;
    if (key === this.statsKey) return;
    this.statsKey = key;
    this.stats.setText(`${s.name}\n${TH.level(s.level)} · ${TH.exp(s.exp, s.expToNext)}`);
    const ratio = s.maxHp > 0 ? Math.min(1, Math.max(0, s.hp / s.maxHp)) : 0;
    this.hpFill.width = 180 * ratio;
    this.hpText.setText(TH.hp(s.hp, s.maxHp));
  }

  setBag(lines: BagLine[]): void {
    const body = lines.length === 0 ? `  ${TH.bagEmpty}` : lines.map((l) => `  ${l.name} ×${l.qty}`).join("\n");
    const text = `${TH.bagTitle}\n${body}`;
    if (text === this.bagKey) return;
    this.bagKey = text;
    this.bag.setText(text);
  }

  setQuests(lines: QuestLine[]): void {
    // (G10.67 G10.68) เควสละก้อน: ข้อความยาว + ส่วนของเควส (ถ้ามี) และป้ายปุ่มของเควสนั้น
    const text = lines
      .map((q) => {
        const go = q.guide ? `  [${q.guide.label}]` : "";
        if (q.about) return `${q.title}${go}\n  ${q.about}${q.parts?.length ? `\n  ${q.parts.map((p) => (p.done ? "✓" : "") + partText(p)).join(" · ")}` : ""}`;
        return `${q.title}${go}\n  ${q.objective} ${q.completed ? `✓ ${TH.town.questDone}` : TH.town.questProgress(q.progress, q.goal)}`;
      })
      .join("\n");
    if (text !== this.quests.text) this.quests.setText(text);
  }

  setCombatAvailable(available: boolean): void {
    this.skill.setVisible(available);
  }

  setSkillText(text: string, ready: boolean): void {
    const key = `${ready}|${text}`;
    if (key === this.skillKey) return;
    this.skillKey = key;
    this.skill.setText(text).setColor(ready ? "#ffe066" : "#bbbbbb");
  }

  setPerf(p: PerfStats): void {
    const text = TH.perf(p.fps, p.players, p.monsters, p.pingMs);
    if (text === this.perfKey) return;
    this.perfKey = text;
    this.perf.setText(text);
  }

  setHelp(text: string): void {
    this.help.setText(text);
  }

  notice(text: string, tone: NoticeTone): void {
    const now = this.scene.time.now;
    // ข้อความเดิมที่ยังแสดงอยู่ ต่อเวลาแทนการซ้อนเพิ่ม
    const same = this.notices.find((n) => n.text.text === text);
    if (same) {
      same.until = now + TUNING.noticeMs;
      same.text.setAlpha(1);
      return;
    }
    const obj = this.scene.add
      .text(0, 0, text, { fontFamily: FONT, fontSize: "17px", color: toneColor[tone], stroke: "#000000", strokeThickness: 4, resolution: TEXT_RES })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 1);
    this.notices.push({ text: obj, until: now + TUNING.noticeMs });
    while (this.notices.length > MAX_NOTICES) this.notices.shift()?.text.destroy();
    this.lastW = 0; // จัดตำแหน่งใหม่
  }

  update(_now: number, width: number, height: number): void {
    const now = this.scene.time.now;
    let changed = false;
    for (let i = this.notices.length - 1; i >= 0; i--) {
      const n = this.notices[i]!;
      const left = n.until - now;
      if (left <= 0) {
        n.text.destroy();
        this.notices.splice(i, 1);
        changed = true;
      } else if (left < 400) {
        n.text.setAlpha(left / 400);
      }
    }
    if (!changed && width === this.lastW && height === this.lastH) return;
    this.lastW = width;
    this.lastH = height;
    this.stats.setPosition(14, 12);
    this.hpBack.setPosition(14, 70);
    this.hpFill.setPosition(15, 70);
    this.hpText.setPosition(20, 62);
    this.quests.setPosition(14, 88);
    this.perf.setPosition(width - 14, 12);
    this.bag.setPosition(width - 14, 40);
    this.help.setPosition(width / 2, height - 12);
    this.skill.setPosition(width / 2, height - 56);
    this.overlay.setSize(width, height);
    this.overlayText.setPosition(width / 2, height / 2);
    this.notices.forEach((n, i) => n.text.setPosition(width / 2, 96 + i * 28));
  }
}
