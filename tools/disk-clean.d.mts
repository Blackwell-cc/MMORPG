export const OLD_MS: number;
export function inside(a: string, b: string): boolean;
export function touches(p: string, keep: readonly string[]): boolean;
export function newestIn(dir: string): number;
export function secretIn(dir: string, depth?: number): boolean;
export function removeTree(dir: string): void;
export function removeIdle(dir: string): boolean;
export function freeGb(drive: string): number;
export function plan(o: { repo?: string; keep: readonly string[]; outputs: readonly string[]; running: readonly string[]; now?: number; temp?: string }): { kind: string; path: string }[];
