// (G15.86 G15.87 owner, 2 Jan 2027) The line above the menu buttons: people in the game right now in every map together,
// and people who played in the last 24 hours. Both count real accounts: one person with several characters counts once.
// A room tells its players when they arrive and again when a number has changed.
import { S2C, type OnlineEvent } from "@upclass/shared";
import { getServices } from "../services.ts";
import { getPresence } from "./presence.ts";

export const ONLINE_EVERY_MS = 5000;
export const PLAYED_WINDOW_MS = 24 * 3600_000;
/** The save is read again this often at most. Arrivals in between are counted from the seats. */
export const PLAYED_EVERY_MS = 60_000;

interface OnlineRoom {
  clock: { setInterval(run: () => void, ms: number): unknown };
  broadcast(type: string, message: unknown): unknown;
}

let last: { at: number; seats: string; event: OnlineEvent } | undefined;
/** (G18.171) Accounts that played, read from the save once a minute. Everybody seen here since then is added below. */
let played: { at: number; from: unknown; accounts: Set<string> } | undefined;

export function onlineCount(now = Date.now()): OnlineEvent {
  const ids = getPresence().ids(), seats = ids.join();
  if (last && last.seats === seats && now - last.at < PLAYED_EVERY_MS && now >= last.at) return last.event;
  const services = getServices();
  const here = new Set(ids.map((id) => services.oak?.account(id) ?? id));
  // Whoever is here now has not been saved yet on a first visit, so the seats are added to the save.
  if (!played || played.from !== services || now - played.at >= PLAYED_EVERY_MS || now < played.at)
    played = { at: now, from: services, accounts: new Set(services.visits?.playedSince(now - PLAYED_WINDOW_MS) ?? []) };
  for (const id of here) played.accounts.add(id);
  last = { at: now, seats, event: { now: here.size, day: played.accounts.size } };
  return last.event;
}

export function sendOnline(client: { send(type: string, message: unknown): unknown }): void {
  client.send(S2C.online, onlineCount());
}

export function attachOnlineCount(room: OnlineRoom, count: () => OnlineEvent = onlineCount): void {
  let told = "";
  room.clock.setInterval(() => {
    const e = count(), key = `${e.now}/${e.day}`;
    if (key === told) return;
    told = key;
    room.broadcast(S2C.online, e);
  }, ONLINE_EVERY_MS);
}
