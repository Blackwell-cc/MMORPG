// (G1.41 เจ้าของสั่ง 30 ธ.ค. 2026) การ์ดเปลี่ยนชื่อและสีผม ฝั่งเครื่องผู้เล่น · ตรรกะล้วน ไม่มี DOM
// แก้ไข → กล่องยืนยัน → ส่งคำขอเดียว → ผลจากเซิร์ฟเวอร์ · หลุดระหว่างรอ = ส่ง requestId เดิมซ้ำ (เซิร์ฟเวอร์ตอบผลเดิม ไม่หักซ้ำ)
import { DEFAULT_LOOK, legacyLook, type AvatarJob } from "@upclass/shared/avatar.ts";
import type { RemakeCharacterMessage, RemakeResult } from "@upclass/shared";
import { REMAKE_CARD_HAIRSTYLE } from "@upclass/shared/data/remake-card.ts";
import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import { nameErrorText, normalizePlayerName, playerNameProblem, type NameError } from "./player-name.ts";

export type RemakeError = NonNullable<RemakeResult["reason"]> | "bad-request" | "name-unavailable" | "offline";
export type RemakePhase = "closed" | "editing" | "confirm" | "sending";

const REASONS: Partial<Record<RemakeError, string>> = {
  "no-change": "ยังไม่ได้เปลี่ยนอะไร",
  "no-card": "ไม่มีการ์ดที่ใช้ได้ ถ้าล็อกไว้ให้ปลดล็อกก่อน",
  "bad-style": "ทรงนี้ใช้กับตัวละครนี้ไม่ได้",
  dead: "ล้มอยู่ ลุกก่อนแล้วลองใหม่",
  fighting: "เพิ่งสู้มา ยืนพัก 5 วินาทีแล้วลองใหม่",
  duel: "ประลองอยู่ จบก่อนแล้วลองใหม่",
  trading: "แลกของอยู่ ปิดหน้าต่างแลกของก่อน",
  transferring: "กำลังย้ายแมพ รอสักครู่แล้วลองใหม่",
  "name-unavailable": "เซิร์ฟเวอร์นี้ยังใช้การ์ดไม่ได้",
};
export const remakeErrorText = (e: RemakeError): string => REASONS[e] ?? nameErrorText(e as NameError);

export interface RemakeStart {
  name: string;
  /** หน้าตาในสถานะห้อง · อ่านไม่ได้ (เช่นช่องที่บอกอาชีพ Cleric) = ไม่รู้สีเดิม */
  look: string | undefined;
  job?: AvatarJob;
}

export class RemakeFlow {
  phase: RemakePhase = "closed";
  oldName = "";
  text = "";
  /** ทรงเดิม · undefined = ไม่รู้ */
  oldStyle: string | undefined;
  oldDye: number | undefined;
  /** หน้าที่เกมแสดงอยู่ (ทรง สีผม สีผิว) ใช้เมื่อยังไม่เลือก */
  shown = DEFAULT_LOOK;
  /** เพศที่เลือกทรงได้ · undefined = ไม่รู้ (ช่องที่บอกอาชีพ Cleric) เลือกทรงไม่ได้ */
  sex: "F" | "M" | undefined;
  /** undefined = คงสีเดิม (ไม่รู้ว่าสีอะไร) */
  dye: number | undefined;
  style: string | undefined;
  error: RemakeError | undefined;
  private request: RemakeCharacterMessage | undefined;

  constructor(readonly hairstyle: boolean = REMAKE_CARD_HAIRSTYLE) {}

  get open(): boolean {
    return this.phase !== "closed";
  }

  start(from: RemakeStart): void {
    if (this.open) return;
    const [style, dye] = isAppearance(from.look) ? from.look.split(":") : [];
    // ว่าง = ตัวละครเก่าที่ไม่มีหน้าในเซฟ: เลือกได้ครบ ใช้เพศที่เกมแสดงอยู่
    this.shown = style ? from.look! : from.look ? DEFAULT_LOOK : legacyLook(from.job ?? "novice");
    this.sex = style || !from.look ? (this.shown[0] as "F" | "M") : undefined;
    this.phase = "editing";
    this.oldName = this.text = from.name;
    this.oldStyle = this.style = style;
    this.oldDye = this.dye = dye === undefined ? undefined : Number(dye);
    this.error = undefined;
  }

  /** ปิดโดยไม่ใช้การ์ด · ระหว่างรอคำตอบปิดไม่ได้ (เซิร์ฟเวอร์อาจใช้การ์ดไปแล้ว) */
  close(): boolean {
    if (this.phase === "sending" || !this.open) return false;
    this.phase = "closed";
    return true;
  }

  setText(text: string): void {
    if (this.phase !== "editing") return;
    this.text = text;
    this.error = undefined;
  }

  pickDye(dye: number | undefined): void {
    if (this.phase !== "editing") return;
    this.dye = dye;
    this.error = undefined;
  }

  pickStyle(style: string | undefined): void {
    if (this.phase !== "editing" || !this.hairstyle) return;
    this.style = style;
    this.error = undefined;
  }

  /** หน้าตามที่เลือกอยู่ตอนนี้ (ภาพตัวอย่าง) */
  get look(): string {
    const [style, dye, skin] = this.shown.split(":");
    return `${this.style ?? style}:${this.dye ?? dye}:${skin}`;
  }

  get newName(): string {
    return normalizePlayerName(this.text);
  }
  get nameChanged(): boolean {
    return this.newName !== this.oldName;
  }
  get dyeChanged(): boolean {
    return this.dye !== this.oldDye;
  }
  get styleChanged(): boolean {
    return this.style !== this.oldStyle;
  }
  get changed(): boolean {
    return this.nameChanged || this.dyeChanged || this.styleChanged;
  }

  /** เปิดกล่องยืนยัน · ตรวจในเครื่องก่อน (ชื่อซ้ำและคำต้องห้ามรู้ได้จากเซิร์ฟเวอร์เท่านั้น) */
  ask(): boolean {
    if (this.phase !== "editing") return false;
    this.error = (this.nameChanged ? playerNameProblem(this.text) : undefined) ?? (this.changed ? undefined : "no-change");
    if (this.error) return false;
    this.phase = "confirm";
    return true;
  }

  back(): void {
    if (this.phase === "confirm") this.phase = "editing";
  }

  confirm(newRequestId: () => string): RemakeCharacterMessage | undefined {
    if (this.phase !== "confirm") return undefined;
    this.phase = "sending";
    return (this.request = {
      requestId: newRequestId(),
      name: this.newName,
      ...(this.dye !== undefined && { dye: this.dye }),
      ...(this.styleChanged && this.style && { style: this.style }),
    });
  }

  /** คำขอที่ยังไม่ได้คำตอบ (ต่อใหม่หรือย้ายห้องแล้วส่งซ้ำ) */
  pending(): RemakeCharacterMessage | undefined {
    return this.phase === "sending" ? this.request : undefined;
  }

  /** ครั้งแรกส่งไม่ออก: เซิร์ฟเวอร์ยังไม่ได้รับ แก้ต่อได้ */
  sendFailed(): void {
    this.fail("offline");
  }

  private fail(reason: RemakeError): void {
    if (this.phase !== "sending") return;
    this.phase = "editing";
    this.request = undefined;
    this.error = reason;
  }

  /** true = ผลของคำขอเรา */
  result(r: RemakeResult): boolean {
    if (!this.request || r.requestId !== this.request.requestId) return false;
    if (r.ok) {
      this.phase = "closed";
      this.request = undefined;
    } else this.fail(r.reason ?? "save-error");
    return true;
  }

  rejected(requestId: string | undefined, reason: string): boolean {
    if (!this.request || requestId !== this.request.requestId) return false;
    this.fail(reason === "name-unavailable" ? "name-unavailable" : "bad-request");
    return true;
  }
}
