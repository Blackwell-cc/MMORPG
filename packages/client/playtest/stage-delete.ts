// (G1.29 · แชมป์ ทีม G 23 ธ.ค. 2026 · เจ้าของสั่ง) ลบตัวละครจากหน้าเลือกตัวละคร: ส่วนที่ไม่แตะหน้าเว็บ
// ข้อตกลงกับทีม H (G1.28): accountPost("delete-character",{slot,name})
//   → {ok:true,slots:[…]} หรือ {ok:false,reason:"name-mismatch"|"online"|"empty"}

export type DeleteReason = "name-mismatch" | "online" | "empty";
export type DeleteReply<S> = { ok: true; slots: S[] } | { ok: false; reason: DeleteReason | string };
export type DeleteOutcome<S> =
  | { kind: "deleted"; slots: S[] }
  | { kind: "empty" }
  | { kind: "problem"; reason: string }
  | { kind: "failed"; message?: string };
type Post = (path: string, body: unknown) => Promise<unknown>;

/** พิมพ์ชื่อตรงกับตัวละคร (ตัดช่องว่างหัวท้ายที่พิมพ์เกิน · ตัวอักษรไทยที่ประกอบต่างลำดับถือว่าตรง) */
export function sameName(typed: string, name: string): boolean {
  const t = typed.trim().normalize("NFC");
  return t.length > 0 && t === name.normalize("NFC");
}

/** ข้อความในกล่องลบตามเหตุที่เซิร์ฟเวอร์ตอบ */
export function deleteProblemText(reason: string, en: boolean): string {
  if (reason === "online") return en ? "This character is still in the game. If you just left, wait about a minute and try again." : "ตัวละครนี้ยังอยู่ในเกม ถ้าเพิ่งออกมา รอราว 1 นาทีแล้วลองใหม่";
  if (reason === "name-mismatch") return en ? "The name does not match. Type it exactly as shown." : "ชื่อไม่ตรงกับตัวละคร พิมพ์ให้ตรงตามที่เห็น";
  if (reason === "empty") return en ? "This slot is already empty." : "ช่องนี้ว่างอยู่แล้ว";
  return en ? "Could not delete the character. Try again." : "ลบตัวละครไม่สำเร็จ กรุณาลองใหม่";
}

/**
 * คำขอลบของกล่องหนึ่งใบ: ส่งได้ครั้งเดียวต่อการกด · ดับเบิลคลิกหรือ Enter ซ้ำระหว่างรอไม่ส่งซ้ำ
 * ชื่อไม่ตรงไม่ส่ง · ตอบผิดรูปหรือเน็ตหลุด = failed ให้ลองใหม่ได้
 */
export class DeleteRequest<S> {
  private inFlight = false;
  constructor(readonly slot: string, readonly name: string) {}
  get sending() { return this.inFlight; }
  canSend(typed: string) { return !this.inFlight && sameName(typed, this.name); }
  async send(typed: string, post: Post): Promise<DeleteOutcome<S> | undefined> {
    if (!this.canSend(typed)) return undefined;
    this.inFlight = true;
    try {
      const reply = await post("delete-character", { slot: this.slot, name: typed.trim() }) as DeleteReply<S> | null;
      if (reply?.ok === true && Array.isArray(reply.slots)) return { kind: "deleted", slots: reply.slots };
      if (reply?.ok === false && reply.reason === "empty") return { kind: "empty" };
      if (reply?.ok === false && typeof reply.reason === "string") return { kind: "problem", reason: reply.reason };
      return { kind: "failed" };
    } catch (error) {
      return { kind: "failed", message: error instanceof Error ? error.message : undefined };
    } finally {
      this.inFlight = false;
    }
  }
}

/**
 * ทำอะไรต่อเมื่อเซิร์ฟเวอร์ตอบ · กล่องอาจถูกปิดระหว่างรอ (Chrome: Esc ครั้งที่สองปิดกล่องได้แม้กันไว้)
 * ลบแล้ว/ช่องว่างแล้ว = ใช้ช่องใหม่และแจ้งในหน้าเสมอ ไม่ว่ากล่องยังเปิดอยู่หรือไม่
 * ปัญหา (ยังอยู่ในเกม ชื่อไม่ตรง เน็ตหลุด) = แจ้งในกล่องถ้ายังเปิด · ปิดไปแล้วแจ้งในหน้า ไม่เงียบ
 */
export type DeleteStep<S> =
  | { seats: "use"; slots: S[]; page: string }
  | { seats: "refetch"; page: string }
  | { seats: "keep"; dialog: string; retypeName: boolean }
  | { seats: "keep"; page: string };
export function deleteAnswerStep<S>(outcome: DeleteOutcome<S>, dialogOpen: boolean, en: boolean): DeleteStep<S> {
  if (outcome.kind === "deleted") return { seats: "use", slots: outcome.slots, page: en ? "Character deleted" : "ลบตัวละครแล้ว" };
  if (outcome.kind === "empty") return { seats: "refetch", page: deleteProblemText("empty", en) };
  const text = outcome.kind === "problem" ? deleteProblemText(outcome.reason, en) : en || !outcome.message ? deleteProblemText("", en) : outcome.message;
  if (dialogOpen) return { seats: "keep", dialog: text, retypeName: outcome.kind === "problem" && outcome.reason === "name-mismatch" };
  return { seats: "keep", page: text };
}

type Seat = { slot: string; character: { name: string } | null };

/** ช่องที่เลือกหลังลบ: ช่องเดิมยังมีตัวละคร = เลือกช่องเดิม · ไม่มี = ตัวแรกที่เหลือ · ไม่เหลือเลย = ช่องเดิม (ปุ่มกลายเป็นสร้างตัวละคร) */
export function selectAfterDelete(slots: readonly Seat[], selected: number): number {
  if (slots[selected]?.character) return selected;
  const first = slots.findIndex((s) => s.character !== null);
  if (first >= 0) return first;
  return Math.min(Math.max(0, selected), Math.max(0, slots.length - 1));
}

/** รหัสของช่องสำหรับวาดใหม่เฉพาะช่องที่เปลี่ยน (ตัวที่ไม่ได้ลบไม่ต้องวาดภาพตัวละครใหม่) */
export function seatKey(slot: { slot: string; character: unknown }): string {
  return slot.slot + "|" + JSON.stringify(slot.character);
}
