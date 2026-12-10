// ฉากทุ่งล่า ฐานเริ่มต้นจากหัวหน้า: ต่อเซิร์ฟเวอร์ แสดงผู้เล่นเป็นวงกลม เดินด้วย WASD
// ลูกทีม ค เป็นเจ้าของต่อ ภาพจริงของ Codex จะเสียบผ่าน packages/client/src/render/ ภายหลัง
import Phaser from "phaser";
import { Callbacks, type Room } from "@colyseus/sdk";
import { C2S, FIRST_MAP, type InputMessage, type PlayerView } from "@upclass/shared";
import { joinField } from "../net/connection.ts";

export class FieldScene extends Phaser.Scene {
  private room?: Room;
  private dots = new Map<string, Phaser.GameObjects.Arc>();
  private keys?: Record<"W" | "A" | "S" | "D", Phaser.Input.Keyboard.Key>;
  private lastInput = { x: 0, y: 0 };
  private seq = 0;
  private status?: Phaser.GameObjects.Text;

  constructor() {
    super("field");
  }

  async create() {
    this.cameras.main.setBounds(0, 0, FIRST_MAP.width, FIRST_MAP.height);
    this.add.rectangle(FIRST_MAP.width / 2, FIRST_MAP.height / 2, FIRST_MAP.width, FIRST_MAP.height, 0x3f6b45).setStrokeStyle(4, 0x24402a);
    this.keys = this.input.keyboard!.addKeys("W,A,S,D") as Record<"W" | "A" | "S" | "D", Phaser.Input.Keyboard.Key>;
    this.status = this.add.text(12, 12, "กำลังเชื่อมต่อ...", { color: "#ffffff", fontSize: "16px" }).setScrollFactor(0);

    let room: Room;
    try {
      room = await joinField("Hunter");
    } catch (err) {
      this.status.setText("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ เปิดเซิร์ฟเวอร์ด้วย npm run dev แล้วรีเฟรช");
      console.error(err);
      return;
    }
    this.room = room;
    this.status.setText("เชื่อมต่อแล้ว · WASD เดิน");

    // สถานะมาจากเซิร์ฟเวอร์ รูปร่างตาม PlayerView ใน @upclass/shared
    const cb = Callbacks.get(room);
    cb.onAdd("players", (value: unknown, rawKey: unknown) => {
      const player = value as PlayerView;
      const key = String(rawKey);
      const mine = key === room.sessionId;
      const dot = this.add.circle(player.x, player.y, 18, mine ? 0xffd166 : 0x8ecae6).setStrokeStyle(3, 0x1b1b1b);
      this.dots.set(key, dot);
      if (mine) this.cameras.main.startFollow(dot, true, 0.15, 0.15);
      cb.onChange(player as object, () => dot.setPosition(player.x, player.y));
    });
    cb.onRemove("players", (_value: unknown, rawKey: unknown) => {
      const key = String(rawKey);
      this.dots.get(key)?.destroy();
      this.dots.delete(key);
    });
  }

  override update() {
    if (!this.room || !this.keys) return;
    const x = (this.keys.D.isDown ? 1 : 0) - (this.keys.A.isDown ? 1 : 0);
    const y = (this.keys.S.isDown ? 1 : 0) - (this.keys.W.isDown ? 1 : 0);
    if (x !== this.lastInput.x || y !== this.lastInput.y) {
      this.lastInput = { x, y };
      const msg: InputMessage = { seq: ++this.seq, moveX: x, moveY: y };
      this.room.send(C2S.input, msg);
    }
  }
}
