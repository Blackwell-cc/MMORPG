// ชนิดข้อมูลของ tools/open-online.mjs (ให้เทสต์ TypeScript import ได้)
import type { OnlineState } from "./online-state.mjs";
export const CLOUDFLARED: string;
export const TUNNEL_TITLE: string;
export const WAIT: { hostname: number; slow: number; limit: number; every: number; linkAfterStart: number };
export interface OpenOnlineDeps {
  say(line: string): void;
  now(): number;
  sleep(ms: number): Promise<void>;
  exists(path: string): boolean;
  health(port: number): Promise<{ ok: true; version: string; players: number } | null>;
  portOwner(port: number): Promise<{ pid: number; cmd: string } | null>;
  tunnelHost(metrics: string): Promise<string | null>;
  tunnelIsOurs(owner: { pid: number; cmd: string }, port: number): Promise<boolean>;
  startTunnel(o: { exe: string; port: number; metrics: string }): Promise<number>;
  stopTunnel(pid: number): Promise<void>;
  resolves(host: string): Promise<boolean>;
  edgeAnswers(host: string): Promise<boolean>;
  linkHealth(host: string): Promise<{ ok: true; version: string; players: number } | null>;
  runUpdate(args: string[], tag: string): Promise<{ code: number; reason?: string; players?: number }>;
  copy(text: string): boolean;
}
export function openOnline(
  o: { state?: OnlineState; stateFile: string; cloudflared: string; noClipboard?: boolean; hidden?: boolean; log?: string; wait?: Partial<typeof WAIT> },
  d: OpenOnlineDeps,
): Promise<{ code: 0 | 1 | 2; link?: string; reason?: string }>;
export function realDeps(o: { log?: string; linkBase?: string; hidden?: boolean }): OpenOnlineDeps;
