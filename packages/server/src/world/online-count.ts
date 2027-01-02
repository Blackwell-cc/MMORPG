// (G15.86 owner, 2 Jan 2027) How many characters are in the game right now, in every map together, for the line above the menu buttons.
// Real seats only. A room tells its players when they arrive and again when the number has changed.
import { S2C } from "@upclass/shared";
import { getPresence } from "./presence.ts";

export const ONLINE_EVERY_MS = 5000;

interface OnlineRoom {
  clock: { setInterval(run: () => void, ms: number): unknown };
  broadcast(type: string, message: unknown): unknown;
}

export const onlineCount = (): number => getPresence().size;

export function sendOnline(client: { send(type: string, message: unknown): unknown }): void {
  client.send(S2C.online, onlineCount());
}

export function attachOnlineCount(room: OnlineRoom, count: () => number = onlineCount): void {
  let told = -1;
  room.clock.setInterval(() => {
    const now = count();
    if (now === told) return;
    told = now;
    room.broadcast(S2C.online, now);
  }, ONLINE_EVERY_MS);
}
