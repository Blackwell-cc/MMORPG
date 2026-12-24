// หน้าทดสอบ HUD ภาพจริงเฉพาะตอนพัฒนา เปิด /hud-harness.html บน vite dev · เจ้าของไฟล์: ลูกทีม ค
// ป้อนค่าจำลองให้ทุกเมธอดของ HudView รวมเมธอดใหม่ที่ฉากเกมยังไม่เรียก (คูลดาวน์ เงิน มินิแมป)
// ไม่ต่อเซิร์ฟเวอร์ ค่าทั้งหมดในหน้านี้เป็นตัวอย่างเทียบกับ hud34.png ไม่ใช่ผลเกม
// ?freeze=1 หยุดเวลาไว้ที่ภาพเทียบ · ?hud=75..110 ขนาด HUD
import Phaser from "phaser";
import { ITEM } from "@upclass/shared/data/items.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { GAME_RULES } from "../../config/tuning.ts";
import { ReviveChoice } from "../../logic/revive-choice.ts";
import { TH, itemName } from "../../logic/text-th.ts";
import type { BagLine, HudView, MinimapDot } from "../../view/renderer.ts";
import { HUD_ASSETS } from "./assets.ts";
import { createArtHud, preloadArtHud } from "./index.ts";

const WORLD = { width: 2400, height: 1600 };
// ตำแหน่งสไลม์ในภาพ hud34 แปลงเป็นพิกัดโลก
const MOBS: MinimapDot[] = [
  [442, 667], [655, 371], [775, 707], [1094, 565], [1256, 329], [1345, 624], [1157, 787], [558, 724], [1436, 488], [848, 298], [1435, 676],
].map(([x, y], i) => ({ id: `m${i}`, x: (x! * WORLD.width) / 1920, y: (y! * WORLD.height) / 1080 }));
const SKILL_MS = getMove(GAME_RULES.skillMoveId)?.cooldownMs ?? 1280;
const BASIC_MS = getMove(GAME_RULES.basicMoveId, 2)?.durationMs ?? 410;
const HELP = "ทดสอบ HUD · N แจ้งเตือน · G เก็บของทุกระดับ · J เก็บเยลลี่ · R หน้าล้ม · C หลุดเชื่อมต่อ · B ของเยอะ · E กระเป๋าว่าง · W เงินเยอะ · L ชื่อยาว · Space หยุดเวลา";

// (G3.8) หน้าล้ม กด R วน: มีหยาดรุ่งอรุณ → ไม่มี → เลเวล 50 → บันทึกไม่สำเร็จ → ปิด
const FALLS = [undefined, { owned: 3, level: 6 }, { owned: 0, level: 6 }, { owned: 3, level: 50 }, { owned: 3, level: 6, fail: true }];

const bagOf = (items: [string, number][]): BagLine[] =>
  items.map(([id, qty], i) => ({ stackId: `s${i}`, name: itemName(id), qty, itemTypeId: id }));

class HarnessScene extends Phaser.Scene {
  private hud!: HudView;
  private bg!: Phaser.GameObjects.Image;
  private frozen = new URLSearchParams(location.search).get("freeze") === "1";
  private t = 0;
  private offline = false;
  private longName = false;
  private lastMiniAt = Number.NEGATIVE_INFINITY;
  private fall = 0;
  private fellAt = 0;
  private requests = 0;
  private readonly choice = new ReviveChoice(
    ({ requestId, mode }) => {
      const ok = !FALLS[this.fall]?.fail;
      setTimeout(() => this.choice.onResult({ requestId, ok, reason: ok ? undefined : "save-error", mode, expLost: 0 }), 700);
      return true;
    },
    () => `h${++this.requests}`,
  );

  constructor() {
    super("hud-harness");
  }

  preload(): void {
    preloadArtHud(this);
    // (G9.80) ตัวโหลด HUD ไม่โหลดพื้นทุ่งแล้ว หน้าทดลอง HUD ใช้เป็นพื้นหลังจึงโหลดเอง
    this.load.image(HUD_ASSETS.meadow.key, HUD_ASSETS.meadow.url);
  }

  create(): void {
    // พื้นเหมือน hud34: ทุ่ง V34 เต็มจอ ลดความสดแบบ landscape() ใน screen.mjs
    this.bg = this.add.image(0, 0, HUD_ASSETS.meadow.key).setOrigin(0.5);
    this.game.canvas.style.filter = "saturate(65%) brightness(95%)";
    this.hud = createArtHud(this);
    this.hud.setConnection("connected", TH.status.connected);
    this.hud.setHelp(HELP);
    this.hud.setWallet?.(1248);
    this.hud.setBag(bagOf([[ITEM.coin, 1248], [ITEM.slimeJelly, 3]]));
    this.stats();
    this.hud.notice(TH.expGained(24), "good");
    this.pickUp(ITEM.slimeJelly);
    this.hud.notice(TH.nothingToPick, "info");

    const kb = this.input.keyboard!;
    kb.on("keydown-N", () => {
      this.hud.notice(TH.levelUp(13), "good");
      this.hud.notice(TH.requestTimeout, "warn");
      this.hud.notice(TH.nothingToPick, "info");
    });
    // (G15.36) เก็บของครบทุกระดับ: ขาว เขียว ฟ้า ม่วง ส้มทอง (ส้มทองยังไม่มีของในเกม ใช้แหวนอำพันเป็นตัวอย่าง)
    kb.on("keydown-G", () => {
      for (const id of [ITEM.slimeJelly, ITEM.dew, ITEM.goldAcorn, ITEM.amberRing]) this.pickUp(id);
      this.pickUp(ITEM.amberRing, "legendary");
    });
    kb.on("keydown-J", () => this.pickUp(ITEM.slimeJelly));
    kb.on("keydown-R", () => {
      this.fall = (this.fall + 1) % FALLS.length;
      this.fellAt = performance.now();
    });
    kb.on("keydown-C", () => {
      this.offline = !this.offline;
      if (this.offline) this.hud.setConnection("offline", TH.status.offline, TH.status.offlineHint);
      else {
        this.hud.setConnection("connected", TH.status.connected);
        this.hud.notice(TH.status.backOnline, "good");
      }
    });
    kb.on("keydown-B", () =>
      this.hud.setBag(bagOf([[ITEM.coin, 50], [ITEM.slimeJelly, 99], ...Array.from({ length: 8 }, (_, i): [string, number] => [`mat.test-${i}`, i + 1])])),
    );
    kb.on("keydown-E", () => this.hud.setBag([]));
    kb.on("keydown-W", () => this.hud.setWallet?.(1_234_567));
    kb.on("keydown-L", () => {
      this.longName = !this.longName;
      this.stats();
    });
    kb.on("keydown-SPACE", () => (this.frozen = !this.frozen));
    if (new URLSearchParams(location.search).get("selftest") === "1") setTimeout(() => this.selfTest(), 1500);
  }

  private pickUp(id: string, grade?: string): void {
    this.hud.loot?.({ itemTypeId: id, name: itemName(id), qty: 1, grade });
  }

  private stats(): void {
    this.hud.setPlayerStats({ name: this.longName ? "AsterTheVeryLongNamedWarrior" : "Aster", level: 12, exp: 624, expToNext: 1000, hp: 246, maxHp: 300 });
  }


  /**
   * ?selftest=1 ตรวจการกดและการล้างหน้าจออัตโนมัติ เขียนผลลง <pre id="selftest"> (อ่านด้วย chrome --dump-dom)
   * ใช้ตอนหน้าต่างทดสอบไม่มีจอให้ดู ไม่ใช่ส่วนของเกม
   */
  private selfTest(): void {
    const out: Record<string, unknown> = {};
    this.hud.update(this.time.now, this.scale.width, this.scale.height);
    const canvas = this.game.canvas;
    const pointer = this.input.activePointer;
    const at = (node: Element) => {
      const r = node.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    };
    const press = (target: EventTarget) => {
      target.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, buttons: 1, clientX: 5, clientY: 5 }));
      const down = pointer.leftButtonDown();
      window.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, button: 0, buttons: 0, clientX: 5, clientY: 5 }));
      return down;
    };
    const [plus, minus] = [...document.querySelectorAll<HTMLButtonElement>(".ahud-mini-ctl button")];
    const slots = [...document.querySelectorAll<HTMLButtonElement>(".ahud-hit")];
    out.centerGoesToGame = document.elementFromPoint(innerWidth / 2, innerHeight / 2) === canvas;
    out.statusPanelGoesToGame = document.elementFromPoint(60, 60) === canvas;
    out.plusIsHittable = !!plus && at(plus) === plus;
    out.minusDisabledAtStart = minus?.disabled;
    out.gameSeesPressOutsideHud = press(document.body);
    out.gameSeesPressOnPlus = plus ? press(plus) : "no button";
    out.gameSeesPressOnSlot = slots[1] ? press(slots[1]) : "no slot";
    plus?.click();
    out.minusEnabledAfterZoomIn = minus ? !minus.disabled : "no button";
    slots[1]?.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    out.skillTip = document.querySelector(".ahud-tip:not([hidden])")?.textContent ?? "";
    slots[1]?.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    out.tipHiddenAfterLeave = !document.querySelector(".ahud-tip:not([hidden])");
    out.miniTitle = document.querySelector(".ahud-mini-title")?.textContent;
    out.bagCard = document.querySelector(".ahud-card")?.textContent;
    out.notices = document.querySelectorAll(".ahud-notice").length;
    const host = canvas.parentElement!;
    this.events.once("shutdown", () => {
      out.hudRemovedOnShutdown = document.querySelectorAll(".ahud").length === 0;
      out.hostPositionRestored = host.style.position === "";
      const pre = document.createElement("pre");
      pre.id = "selftest";
      pre.textContent = JSON.stringify(out);
      document.body.append(pre);
    });
    this.game.scene.stop(this.scene.key);
  }
  override update(time: number, delta: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cover = Math.max(w / this.bg.width, h / this.bg.height);
    this.bg.setPosition(w / 2, h / 2).setScale(cover);
    if (!this.frozen) this.t += delta;
    // ภาพหยุด: ดาบกวาดเหลือ 1.1 วิ (ขึ้นเลข 2) ตีปกติเพิ่งฟัน
    const skillLeft = this.frozen && this.t === 0 ? 1100 : Math.max(0, SKILL_MS - (this.t % 3000));
    const basicLeft = this.frozen && this.t === 0 ? 260 : Math.max(0, BASIC_MS - (this.t % 900));
    this.hud.setCooldown?.("skill1", skillLeft, SKILL_MS);
    this.hud.setCooldown?.("basic", basicLeft, BASIC_MS);
    this.hud.setSkillText(skillLeft > 0 ? TH.skillWait((skillLeft / 1000).toFixed(1)) : TH.skillReady, skillLeft === 0);
    // มินิแมปราว 5 ครั้งต่อวินาทีแบบที่ฉากจริงจะเรียก
    if (time - this.lastMiniAt >= 200) {
      this.lastMiniAt = time;
      const a = this.t / 4000;
      this.hud.setMinimap?.({
        mapId: "meadow-01",
        mapName: "",
        width: WORLD.width,
        height: WORLD.height,
        self: { x: 1200 + Math.cos(a) * 260, y: 820 + Math.sin(a) * 160 },
        players: [{ id: "p2", x: 980, y: 700 }],
        monsters: MOBS,
        drops: [
          { id: "d1", x: 1500, y: 760 },
          { id: "d2", x: 900, y: 1010 },
        ],
      });
      this.hud.setPerf({ fps: this.game.loop.actualFps, players: 2, monsters: MOBS.length, pingMs: 42 });
    }
    this.hud.update(time, w, h);
    const now = performance.now();
    const f = FALLS[this.fall];
    const self = f && { level: f.level, downAt: this.fellAt, upAt: 0, townAt: this.fellAt + 30_000 };
    this.hud.setRevive?.(this.choice.frame({ self, serverNow: now, now, owned: f?.owned ?? 0 }) ?? { show: false }, { x: w / 2, y: h / 2 }, (mode) => this.choice.choose(mode, performance.now()));
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#1d2a1f",
  scale: { mode: Phaser.Scale.RESIZE, width: 1280, height: 720 },
  input: { mouse: { preventDefaultDown: true } },
  scene: [HarnessScene],
});

// ให้ทดสอบการปิดฉากจากคอนโซลได้: hudHarness.scene.stop("hud-harness")
Object.assign(globalThis, { hudHarness: game });
