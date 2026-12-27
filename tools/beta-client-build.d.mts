// ชนิดข้อมูลของ tools/beta-client-build.mjs (ให้เทสต์ TypeScript import ได้)
export function clientSwitchNames(viteConfigText: string): string[];
export function serverVars(fileEnv?: Record<string, string>, sets?: Record<string, string>): Record<string, string>;
export function clientSwitches(names: string[], vars: Record<string, string>): Record<string, "1" | "0">;
export function switchDiff(built: Record<string, string> | null | undefined, expected: Record<string, string>): string[] | null;
export function sameMaps(a: unknown, b: unknown): boolean | null;
export function mapDiff(label: string, have: string[], want: string[]): string;

/** (G17.42) ประทับรุ่นลงทุกหน้า .html · คืนชื่อไฟล์ที่ประทับ */
export function stampPages(dist: string, commit: string): string[];
