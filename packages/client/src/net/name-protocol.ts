// (แชมป์ G1.2/G1.9) ข้อความตั้งชื่อตัวละครครั้งแรก: ส่งต่อจาก @upclass/shared (protocol.ts ของ G1.2) ที่เดียว
// สัญญา: playtest-contract.md "Team B · G1.2 naming" และ "Team C · G1.2 screen" (16 ธ.ค.)
import { C2S, S2C } from "@upclass/shared";

export type { ChooseNameMessage, NameFailReason, NameRequiredEvent, NameResult } from "@upclass/shared";

export const NAME_REQUIRED_MESSAGE = S2C.nameRequired;
export const CHOOSE_NAME_MESSAGE = C2S.chooseName;
export const NAME_RESULT_MESSAGE = S2C.nameResult;
