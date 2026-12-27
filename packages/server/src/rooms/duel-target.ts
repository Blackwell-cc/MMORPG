import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import type { DuelSeat } from "../social/sparring.ts";
import type { PlayerRuntime } from "./FieldRoom.ts";
import { MonsterBrain, type MonsterHost } from "./monsters.ts";

/** Private geometry adapter for the existing skills. Never registered in the map,
 * never spawned, killed or rewarded. HP belongs only to the consent session. */
export class DuelTarget extends MonsterBrain {
  readonly only = new Map<string, MonsterBrain>();
  constructor(
    host: MonsterHost,
    readonly defender: PlayerRuntime,
    readonly seat: DuelSeat,
  ) {
    super(
      defender.sessionId,
      {
        ...SLIME_LEAF,
        level: defender.state.level,
        bodyRadius: PLAYER.bodyRadius,
        element: "normal",
        maxHp: seat.self.maxHp,
        exp: 0,
        drops: [],
      },
      { ...seatPosition(defender) },
      host,
      null,
      undefined,
      false,
    );
    this.only.set(this.id, this);
  }
  follow() {
    this.state.x = this.defender.state.x;
    this.state.y = this.defender.state.y;
    this.state.hp = this.seat.self.hp;
    return this.only;
  }
  override stun(until: number) {
    this.state.stunUntil = this.seat.stunUntil = Math.max(this.seat.stunUntil, until);
  }
  override root(until: number) {
    this.state.rootUntil = this.seat.rootUntil = Math.max(this.seat.rootUntil, until);
  }
  override mageChill(until: number) {
    this.seat.slowUntil = Math.max(this.seat.slowUntil, until);
  }
  override lanceChill(until: number) {
    this.mageChill(until);
  }
  override knockBack(...args: Parameters<MonsterBrain["knockBack"]>) {
    const to = super.knockBack(...args);
    if (!this.seat.inside(to)) return seatPosition(this.defender);
    this.defender.state.x = to.x;
    this.defender.state.y = to.y;
    return to;
  }
}
function seatPosition(rt: PlayerRuntime) {
  return { x: rt.state.x, y: rt.state.y };
}
