export const NOTICE_FILE: string;
export const MINUTES_MIN: number;
export const MINUTES_MAX: number;
export function noticeFile(saveFile: string): string;
export function readMinutes(raw: string | undefined): number | undefined;
export interface NextNews {
  id: string;
  date: string;
  title: string;
  items: string[];
  /** (G15.81) คำอังกฤษ */
  en?: { title: string; items: readonly string[] };
}
export function writeNotice(file: string, minutes: number, now?: number, next?: NextNews): { id: string; closesAt: number; writtenAt: string; next?: NextNews };
export function nextNews(folder: string): Promise<NextNews>;
export function releaseNews(folder: string, previousFolder?: string): Promise<string>;
export const DUE_MS: number;
export function notDue(file: string, now?: number, newsId?: string): string | undefined;
export function clearNotice(file: string): boolean;
