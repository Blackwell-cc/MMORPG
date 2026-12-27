import type { Vec2 } from "./input.ts";

export interface ContextPlayer extends Vec2 {
  playerId: string;
  name: string;
  level: number;
  self: boolean;
}

/** World-pixel bounds around the rendered feet of an upright character.
 * The 144 px height matches the normal Warrior rig. Slight side padding also
 * allows selection of a robe, hair or shield without selecting distant ground.
 */
export const PLAYER_PICK_BOX = { halfWidth: 42, height: 144, belowFeet: 8 } as const;

/** Pick the frontmost visible body, in the same y-order as the world renderer.
 * Positions are the rendered/interpolated positions, not network snapshots.
 */
export function playerAt(point: Vec2, players: Iterable<ContextPlayer>): ContextPlayer | undefined {
  let front: ContextPlayer | undefined;
  for (const player of players) {
    if (Math.abs(point.x - player.x) > PLAYER_PICK_BOX.halfWidth ||
        point.y < player.y - PLAYER_PICK_BOX.height || point.y > player.y + PLAYER_PICK_BOX.belowFeet) continue;
    if (!front || player.y > front.y) front = player;
  }
  return front?.self ? undefined : front;
}
