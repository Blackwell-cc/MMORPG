// ห้องแมพทุ่งล่า ฐานเริ่มต้นจากหัวหน้า: เข้าห้อง เดิน และออกจากห้องเท่านั้น
// ลูกทีม ก เป็นเจ้าของไฟล์นี้ต่อจากนี้ และเพิ่มมอน การต่อสู้ EXP และการต่อใหม่
import { Room, type Client } from "colyseus";
import {
  C2S,
  FIRST_MAP,
  SERVER_TICK_MS,
  type InputMessage,
  type JoinOptions,
} from "@upclass/shared";
import { FieldState, PlayerState } from "./state.ts";

/** ความเร็วเดิน พิกเซลต่อวินาที (ทดลอง) */
const WALK_SPEED = 220;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class FieldRoom extends Room<{ state: FieldState }> {
  override state = new FieldState();
  private moveIntent = new Map<string, { x: number; y: number }>();

  override messages = {
    [C2S.input]: (client: Client, msg: InputMessage) => {
      const x = clamp(Number(msg?.moveX) || 0, -1, 1);
      const y = clamp(Number(msg?.moveY) || 0, -1, 1);
      this.moveIntent.set(client.sessionId, { x, y });
    },
  };

  override onCreate() {
    this.state.mapId = FIRST_MAP.id;
    this.setTimestep((dtMs) => this.tick(dtMs), SERVER_TICK_MS);
  }

  override onJoin(client: Client, options: JoinOptions) {
    const p = new PlayerState();
    p.id = client.sessionId;
    p.name = String(options?.name ?? "Hunter").slice(0, 16);
    p.x = FIRST_MAP.width / 2 + (Math.random() - 0.5) * 200;
    p.y = FIRST_MAP.height / 2 + (Math.random() - 0.5) * 200;
    this.state.players.set(client.sessionId, p);
  }

  override onLeave(client: Client) {
    this.state.players.delete(client.sessionId);
    this.moveIntent.delete(client.sessionId);
  }

  private tick(dtMs: number) {
    const dt = dtMs / 1000;
    this.state.serverTime = Date.now();
    for (const [id, intent] of this.moveIntent) {
      const p = this.state.players.get(id);
      if (!p) continue;
      const len = Math.hypot(intent.x, intent.y);
      if (len === 0) continue;
      p.x = clamp(p.x + (intent.x / len) * WALK_SPEED * dt, 0, FIRST_MAP.width);
      p.y = clamp(p.y + (intent.y / len) * WALK_SPEED * dt, 0, FIRST_MAP.height);
      p.facing = Math.atan2(intent.y, intent.x);
    }
  }
}
