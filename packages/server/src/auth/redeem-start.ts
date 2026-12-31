// (G11.103 G11.104) ต่อระบบโค้ดเข้ากับเกม: ฟังการเปลี่ยนอาชีพ และส่งรางวัลที่ค้างจากก่อนปิดเซิร์ฟเวอร์
// เรียกหลังเปิดเซฟ (ตารางตัวละครและจดหมายต้องมีแล้ว)
import { onFirstClassChanged } from "../growth/class-change-hook.ts";
import { getPresence } from "../world/presence.ts";
import type { Accounts } from "./accounts.ts";
import { RedeemCodes } from "./redeem.ts";

export function startRedeemCodes(accounts: Accounts): RedeemCodes {
  const codes = new RedeemCodes(accounts, { online: (id) => getPresence().where(id) !== undefined });
  onFirstClassChanged((playerId) => codes.classChanged(playerId));
  codes.catchUpAll();
  return codes;
}
