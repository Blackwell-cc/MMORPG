// ชนิดข้อมูลของโมดูล Codex V100–V103 ที่คัดไบต์ตรง (tools/sync-visual-v103.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
/** เสียงสังเคราะห์ (Float32Array) แคชตาม id+part · ไม่ต้องมี AudioContext */
export function sample(id: string, part?: string): Float32Array;
export function cue(id: string, a: AudioContext, part: string, when: number, pan?: number): AudioNode;
