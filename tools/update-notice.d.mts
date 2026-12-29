export const NOTICE_FILE: string;
export const MINUTES_MAX: number;
export function noticeFile(saveFile: string): string;
export function readMinutes(raw: string | undefined): number | undefined;
export function writeNotice(file: string, minutes: number, now?: number): { id: string; closesAt: number; writtenAt: string };
export const DUE_MS: number;
export function notDue(file: string, now?: number): string | undefined;
export function clearNotice(file: string): boolean;
