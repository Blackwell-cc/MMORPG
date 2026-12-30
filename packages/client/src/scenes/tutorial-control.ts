import { POTION_SHOP_INTRO_ABOUT, POTION_SHOP_INTRO_TITLE } from "@upclass/shared/data/tutorial.ts";
// (แชมป์ G10.19) ตัวคุมบทสอนฝั่งหน้าจอ: รับขั้นจากเซิร์ฟเวอร์ ส่งบรรทัดให้ตัวติดตามภารกิจเดิม ประกาศคำแนะนำ ธงจบ A
// และส่งคำขอยืนยันกับเจ้าหน้าที่กิลด์ (รับเควส / ส่งเควส) · ไม่ให้ของ ไม่เปลี่ยนขั้นเอง
// ส่งซ้ำหลังต่อใหม่ด้วย requestId เดิม เซิร์ฟเวอร์ตอบผลเดิม ไม่ให้ของซ้ำ
// G10-c6 (coord/quest-flow-v110.md): ใช้ส่วนเดิมของเกม (ตัวติดตาม ประกาศ กล่องสนทนา) ไม่มีหน้าจอ V109
import { firstHuntOffer, type TalkAction } from "../logic/quest-offer.ts";
import { GO_ON, QUEST_WAIT_MS } from "../logic/quest-key.ts";
import { clerkDialogue } from "../logic/quest-dialogue.ts";
import { TUTORIAL_ABOUT, TutorialTally, tutorialHint, tutorialParts, tutorialShownStep, tutorialWalkTarget } from "../logic/quest-box.ts";
import {
  CONFIRM_LABEL,
  isTutorialEvent,
  questMark,
  TUTORIAL_TEXT,
  TUTORIAL_UNIT,
  tutorialQuestLine,
  TutorialFlow,
  type QuestMarkKind,
  type TutorialUpdate,
} from "../logic/tutorial.ts";
import type { GameLink } from "../net/link.ts";
import type { TutorialConfirmFailReason, TutorialEvent, TutorialResult, TutorialStepId, TutorialTarget } from "../net/tutorial-protocol.ts";
import { TutorialFlagView } from "../ui/tutorial-flag.ts";
import { handWords } from "../logic/touch-mode.ts";
import type { FlagBox } from "../logic/tutorial-flag-layout.ts";
import type { NoticeTone, QuestLine } from "../view/renderer.ts";

/** ระบบเดินอัตโนมัติของทีมควบคุม (ยังไม่ลง: ไม่มี = ไม่แสดงปุ่มนำทาง) · เดินอย่างเดียว ไม่กดรับ ซื้อ ขาย โจมตี หรือส่งแทน */
export interface AutoWalk {
  startAutoWalk(target: TutorialTarget): boolean;
  stopAutoWalk(): void;
  readonly autoWalking: boolean;
  /** (ทีมควบคุมเสนอ ตกลงแล้ว) เดินจบ: ถึงแล้ว ยกเลิก หรือติด · หน้าจออ่าน autoWalking ทุกเฟรมเป็นหลัก */
  onAutoWalkEnd?: (why: "arrived" | "cancelled" | "blocked") => void;
}

export interface TutorialControlDeps {
  link: GameLink;
  newRequestId: () => string;
  bagOpen: () => boolean;
  openBag: () => void;
  notice: (text: string, tone: NoticeTone) => void;
  autoWalk?: AutoWalk;
  /** (G16.49) เสียงตอนเจ้าหน้าที่กิลด์ตอบ: รับเควส a10 · ส่งเควส q1 · ไม่สำเร็จ = เสียงทำไม่ได้ */
  sound?: (kind: "questAccept" | "quest" | "deny") => void;
  /** (G10.50) กล่อง LEVEL UP เหนือหัวเรา (CSS px บนหน้าต่าง) ให้ธงจบบทสอนหลบ */
  headSlot?: () => FlagBox | undefined;
  /** (G10.67) กำลังนำทางให้บทสอนอยู่ไหม (ฉากรู้ว่าการเดินตอนนี้เป็นของกล่องไหน) · ไม่ส่งมา = autoWalking */
  walking?: () => boolean;
  /** (G10.67) ก่อนเริ่มนำทางของบทสอน: ฉากหยุดการนำทางของกล่องอื่นและจำว่าการเดินนี้เป็นของบทสอน */
  onNavigate?: () => void;
  /** (G10.79) รับเควสแล้วและขั้นต่อไปอยู่ที่อื่น: หน้าสั้นปุ่มเดียว "ไปต่อ" */
  nextPage?: (title: string, lines: string[], go: TalkAction) => void;
  /** (G10.79) มีมอนชนิดนี้อยู่ใกล้ตัวแล้ว = ถึงจุดล่า E ไม่พาเดินซ้ำ */
  huntNear?: (typeId: string) => boolean;
}

/** ปุ่มนำทางใต้ตัวติดตามภารกิจ */
export interface TutorialGuide {
  label: string;
  walking: boolean;
  onPress: () => void;
}

type LogKind = "event" | "prompt" | "passed" | "flag" | "send" | "resend" | "result" | "walk";

const REASON_TEXT: Readonly<Record<TutorialConfirmFailReason, string>> = {
  "wrong-step": "ยังไม่ถึงขั้นนี้ ลองดูภารกิจที่มุมขวาอีกครั้ง",
  "too-far": "อยู่ไกลเจ้าหน้าที่กิลด์เกินไป เดินเข้าไปใกล้อีกนิดนะ",
  "bag-full": "กระเป๋าเต็ม จัดที่ว่างแล้วส่งเควสอีกครั้งเพื่อรับรางวัล",
  transferring: "กำลังย้ายพื้นที่ ลองอีกครั้งหลังเข้าแมพเสร็จ",
  unavailable: "ตอนนี้ยืนยันกับกิลด์ไม่ได้ ลองใหม่ภายหลัง",
  "save-error": "บันทึกไม่สำเร็จ กดยืนยันอีกครั้งได้เลย",
};

export class TutorialControl {
  readonly flow = new TutorialFlow();
  readonly flag: TutorialFlagView;
  readonly log: Array<{ at: number; kind: LogKind; step?: string; requestId?: string; ok?: boolean; reason?: string; text?: string }> = [];
  private pending?: { requestId: string; step: "join-guild" | "report-guild" };
  private pendingAt = 0;
  /** (G10.79) เซิร์ฟเวอร์รับขั้นนี้แล้ว รอขั้นใหม่ */
  private passed?: "join-guild" | "report-guild" | undefined;
  private epoch = 0;
  private resentEpoch = -1;
  private bagWasOpen = false;
  private readonly onResize = () => this.flag.resize(window.innerWidth, window.innerHeight);
  private readonly guideBag: TutorialGuide = { label: "กระเป๋า", walking: false, onPress: () => this.deps.openBag() };
  private readonly guideGo: TutorialGuide = { label: "นำทาง", walking: false, onPress: () => this.navigate() };
  private readonly guideStop: TutorialGuide = { label: "หยุดนำทาง", walking: true, onPress: () => this.deps.autoWalk?.stopAutoWalk() };
  /** (G10.68) ยอดที่เซิร์ฟเวอร์บอกมาแล้วในรอบนี้ ไว้แสดงในแถวล่างของกล่องระหว่างขั้นเดิน */
  readonly tally = new TutorialTally();
  /** (G10.68) งานที่ประกาศคำแนะนำไปแล้ว: เดินถึงทุ่งหรือถึงเมืองไม่ขึ้นข้อความใหม่ */
  private hinted?: TutorialStepId;

  constructor(overlayHost: HTMLElement, private readonly deps: TutorialControlDeps) {
    this.flag = new TutorialFlagView(overlayHost, deps.headSlot);
    window.addEventListener("resize", this.onResize);
  }

  /** มีบทสอนที่ยังไม่จบ */
  get active(): boolean {
    return !!this.flow.event && !this.flow.done;
  }

  /** (G10.72) เควสเลือกทำ "รู้จักร้านยาของพริม" กำลังเปิด · อยู่คู่กับเควสหลัก ไม่บังกล่อง เครื่องหมาย หรือการกดคุยของเควสหลัก */
  get intro(): boolean {
    return this.flow.event?.potionShopIntro === "active";
  }

  /** (หัวหน้า 16 ธ.ค.) ระหว่างบทสอน ตัวติดตามแสดงบรรทัดบทสอนแทนภารกิจเดิม จนธงจบ A หายไป */
  get ownsTracker(): boolean {
    return this.active || this.flow.flagPending || this.flag.showing;
  }

  /**
   * กล่องของบทสอนในกรอบเควส · (G10.68) about คงเดิมทั้งเควส parts เปลี่ยนแค่ตัวเลขกับเครื่องหมายถูก
   * objective ยังเป็นชื่อขั้นของเซิร์ฟเวอร์ (สมุดเควสและบันทึกทดสอบอ่าน)
   */
  get questLine(): QuestLine | undefined {
    const line = tutorialQuestLine(this.flow.event);
    const step = this.flow.event?.step;
    if (line && this.flow.event?.potionShopIntro === "active") return { ...line, about: POTION_SHOP_INTRO_ABOUT, parts: [{ label: "คุยและเปิดร้านพริม", done: false, now: true, progress: 0, goal: 1 }] };
    if (!line || !step || step === "done") return line;
    return { ...line, about: TUTORIAL_ABOUT, parts: tutorialParts(step, this.tally) };
  }

  /** ปุ่มใต้ตัวติดตาม: เป้าหมายในกระเป๋า = เปิดกระเป๋า · มีระบบเดินอัตโนมัติและจุดหมาย = นำทาง/หยุด · ไม่มี = ไม่แสดง */
  get guide(): TutorialGuide | undefined {
    const e = this.active || this.intro ? this.flow.event : undefined;
    const target = e ? tutorialWalkTarget(e, this.tally) : undefined;
    if (!target) return undefined;
    if (target.kind === "bag") return this.guideBag;
    const walk = this.deps.autoWalk;
    if (!walk) return undefined;
    return (this.deps.walking?.() ?? walk.autoWalking) ? this.guideStop : this.guideGo;
  }

  /** (G10.79) ส่งคำขอยืนยันไปแล้ว ยังไม่ได้ขั้นใหม่: E ไม่ส่งซ้ำและไม่ข้ามขั้น (เกิน 3 วินาทีกดใหม่ได้) */
  get waiting(): boolean {
    return (!!this.pending || !!this.passed) && Date.now() - this.pendingAt < QUEST_WAIT_MS;
  }

  /** (G10.79) ปุ่ม E "ไปต่อ" = นำทางไปงานถัดไปของบทสอน (หรือร้านยาในเควสเลือกทำ) */
  onward(): TalkAction | undefined {
    if (this.waiting || this.guide !== this.guideGo) return undefined;
    const e = this.flow.event, target = e && tutorialWalkTarget(e, this.tally);
    if (target?.kind === "monster" && this.deps.huntNear?.(target.typeId)) return undefined;
    return { label: GO_ON, onPress: () => this.navigate() };
  }

  onTutorial(e: TutorialEvent): void {
    if (!isTutorialEvent(e)) return;
    this.log.push({ at: performance.now(), kind: "event", step: e.step });
    // ขั้นเลยขั้นที่รอยืนยันไปแล้ว = เซิร์ฟเวอร์รับแล้ว (คำตอบอาจหายตอนหลุด) ไม่ต้องส่งซ้ำ
    if (this.pending && e.step !== this.pending.step) this.pending = undefined;
    const priorIntro = this.flow.event?.potionShopIntro;
    this.tally.see(e);
    this.apply(this.flow.update(e));
    // (G10.79) ขั้นใหม่มาแล้ว: รับเควสสำเร็จและงานต่อไปอยู่ที่อื่น = หน้าสั้นปุ่ม "ไปต่อ" (ส่งเควสแล้ว E เปิดเควสหลักของมีนาต่อเอง)
    const accepted = this.passed === "join-guild" && this.waiting && e.step !== "join-guild";
    if (this.passed && e.step !== this.passed) this.passed = undefined;
    const go = accepted ? this.onward() : undefined;
    if (go && e.step !== "done") {
      const next = TUTORIAL_TEXT[tutorialShownStep(e.step, this.tally)];
      this.deps.nextPage?.(tutorialQuestLine(e)?.title ?? next.title, [`รับเควสแล้ว · ต่อไป: ${next.title} · ${next.place}`], go);
    }
    if (e.potionShopIntro !== priorIntro) {
      if (e.potionShopIntro === "active") this.deps.notice("เควสใหม่: " + POTION_SHOP_INTRO_TITLE + " · แวะคุยและเปิดร้านที่ตลาดกลาง", "info");
      if (e.potionShopIntro === "complete") this.deps.notice("รู้จักร้านยาของพริมแล้ว · ยาเลือดฟื้น HP ยามานาฟื้น MP ดูราคาและจำนวนก่อนซื้อได้เลย", "info");
    }
  }

  onResult(r: TutorialResult): void {
    if (!this.pending || r.requestId !== this.pending.requestId) return;
    this.log.push({ at: performance.now(), kind: "result", requestId: r.requestId, ok: r.ok, reason: r.reason });
    const step = this.pending.step;
    this.pending = undefined;
    if (r.ok) this.passed = step;
    this.deps.sound?.(!r.ok ? "deny" : step === "join-guild" ? "questAccept" : "quest");
    if (!r.ok) this.deps.notice((r.reason && REASON_TEXT[r.reason]) || REASON_TEXT.unavailable, "warn");
  }

  /** ต่อใหม่หรือย้ายห้อง: ส่งคำขอที่ค้างซ้ำครั้งเดียวต่อการต่อ ด้วย requestId เดิม */
  onReconnected(): void {
    this.epoch += 1;
    if (!this.pending || this.resentEpoch === this.epoch) return;
    this.resentEpoch = this.epoch;
    if (this.deps.link.sendTutorialConfirm?.({ ...this.pending })) {
      this.log.push({ at: performance.now(), kind: "resend", step: this.pending.step, requestId: this.pending.requestId });
    }
  }

  /** เรียกทุกเฟรม: ปิด/เปิดกระเป๋า (คำแนะนำและธงรอกระเป๋าปิด) */
  frame(): void {
    const open = this.deps.bagOpen();
    if (open !== this.bagWasOpen) {
      this.bagWasOpen = open;
      this.apply(this.flow.setBagOpen(open));
    }
  }

  /** ปุ่มยืนยันในบทสนทนากับเจ้าหน้าที่กิลด์ (ขั้นรับเควส / ส่งเควส เท่านั้น) · ปิดบทสนทนาเฉย ๆ ไม่ได้อะไร */
  dialogue(npcId: string) {
    return npcId === "guild-clerk" ? clerkDialogue(this.flow.event?.step) : undefined;
  }

  talkAction(npcId: string): TalkAction | undefined {
    if (npcId !== "guild-clerk" || !this.deps.link.sendTutorialConfirm) return undefined;
    const step = this.flow.confirmStep();
    const label = step && CONFIRM_LABEL[step];
    if (!step || !label) return undefined;
    return { label, offer: firstHuntOffer(step === "report-guild"), onPress: () => this.confirm(step) };
  }

  confirm(step: "join-guild" | "report-guild"): boolean {
    if (this.flow.confirmStep() !== step) return false;
    // กดซ้ำระหว่างรอผล = ส่ง requestId เดิม (เซิร์ฟเวอร์ตอบผลเดิม)
    if (this.pending?.step !== step) this.pending = { requestId: this.deps.newRequestId(), step };
    this.pendingAt = Date.now();
    const sent = this.deps.link.sendTutorialConfirm?.({ ...this.pending }) ?? false;
    this.log.push({ at: performance.now(), kind: "send", step, requestId: this.pending.requestId, ok: sent });
    return sent;
  }

  /** เครื่องหมายเหนือหัว NPC ที่ขั้นนี้ต้องไปหา (! รับ · ? ส่ง) */
  get questMark(): { npcId: string; kind: QuestMarkKind } | undefined {
    return questMark(this.flow.event);
  }

  /** คลิกเครื่องหมายตอนยังไกล: เดินไปหา (ถ้ามีระบบเดินอัตโนมัติ) · false = เดินไม่ได้ */
  walkToMark(): boolean {
    if (!this.deps.autoWalk || !this.questMark) return false;
    this.navigate();
    return this.deps.autoWalk.autoWalking;
  }

  private navigate(): void {
    // (G10.68) ขั้นเดิน (ออกประตูไปทุ่ง กลับเมือง) พาไปถึงงานถัดไปเลย ระบบนำทางข้ามประตูให้เอง
    const e = this.flow.event;
    const target = e ? tutorialWalkTarget(e, this.tally) : undefined;
    if (target?.kind === "bag") return this.deps.openBag();
    const walk = this.deps.autoWalk;
    if (!target || !walk) return;
    this.deps.onNavigate?.();
    const ok = walk.startAutoWalk(target);
    this.log.push({ at: performance.now(), kind: "walk", step: this.flow.event?.step, ok });
  }

  private apply(u: TutorialUpdate): void {
    // ผ่านขั้น: ประกาศเดิมของเกม ตัวเลขตามเซิร์ฟเวอร์ (ขายเกินเป้าได้)
    if (!u.flag) {
      for (const p of u.completed ?? []) {
        const unit = TUTORIAL_UNIT[p.step];
        const text = `✓ ${p.title} ${p.progress} / ${p.goal}${unit ? ` ${unit}` : ""}`;
        this.deps.notice(text, "good");
        this.log.push({ at: performance.now(), kind: "passed", step: p.step, text });
      }
    }
    if (u.prompt) {
      const { shown, text } = tutorialHint(u.prompt, this.tally);
      if (shown !== this.hinted) {
        this.hinted = shown;
        this.deps.notice(handWords(text, text.replace("คลิกซ้ายที่", "แตะ")), "info");
        this.log.push({ at: performance.now(), kind: "prompt", step: u.prompt, text });
      }
    }
    if (u.flag) {
      this.flag.show();
      this.log.push({ at: performance.now(), kind: "flag" });
    }
  }

  read(): ReturnType<TutorialFlagView["read"]> & {
    event?: TutorialEvent;
    line?: string;
    guide?: string;
    mark?: string;
    pending?: { requestId: string; step: string };
    log: TutorialControl["log"];
  } {
    const l = this.questLine;
    return {
      ...this.flag.read(),
      event: this.flow.event,
      line: l && `${l.title} | ${l.objective} ${l.progress}/${l.goal}${l.unit ? ` ${l.unit}` : ""}`,
      guide: this.guide?.label,
      mark: this.questMark && `${this.questMark.kind}:${this.questMark.npcId}`,
      pending: this.pending && { ...this.pending },
      log: this.log,
    };
  }

  destroy(): void {
    window.removeEventListener("resize", this.onResize);
    this.flag.destroy();
  }
}
