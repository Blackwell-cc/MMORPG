// ชนิดข้อมูลของ tools/online-state.mjs (ให้เทสต์ TypeScript import ได้)
export interface OnlineState {
  kind: "upclass-online-state";
  v: 1;
  writtenAt: string;
  writtenBy: string;
  version: string;
  folder: string;
  env: string;
  sets: Record<string, string>;
  origins: string[];
  tmp: string;
  port: number;
  tunnelMetrics: string;
}
export const STATE_KIND: "upclass-online-state";
export const STATE_V: 1;
export const ORIGIN_SETTINGS: string[];
export function defaultStateFile(env?: Record<string, string | undefined>): string;
export function stateFrom(input: {
  version: string;
  folder: string;
  env: string;
  sets?: Record<string, string>;
  tmp: string;
  port: number;
  tunnelMetrics: string;
  by: string;
  at?: Date;
}): { state: OnlineState; problem?: undefined } | { state?: undefined; problem: string };
export function checkState(raw: unknown): { state: OnlineState; problem?: undefined } | { state?: undefined; problem: string };
export function readState(file: string): { state?: OnlineState; problem?: string; missing?: boolean };
/** (G17.38) the switches to open the old version with when an update goes back */
export function rollbackSets(remembered: { state?: OnlineState; problem?: string; missing?: boolean } | undefined, oldVersion: string, sets: Record<string, string>): Record<string, string>;
/** (G17.41) origin settings that still hold an old quick link, with the link that is open now */
export function liveOrigins(fileEnv: Record<string, string | undefined>, sets: Record<string, string>, hostname: string | null | undefined): Record<string, string>;
/** (G17.61) host of the permanent site in the settings; undefined for quick links, local addresses or nothing */
export function siteHost(fileEnv: Record<string, string | undefined>, sets?: Record<string, string>): string | undefined;
export function writeState(file: string, state: OnlineState): void;
