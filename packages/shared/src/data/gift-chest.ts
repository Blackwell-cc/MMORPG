// (G7.204 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) หีบของขวัญขอบคุณ: กดเปิดในกระเป๋า ได้การ์ดคูณแบบติดตัวอย่างละ 1 ใบ
// Base EXP · Job EXP · อัตราดรอป · พื้นที่กระเป๋า · เซิร์ฟเวอร์เป็นผู้เปิดและให้ของ (persistence/boost-ledger.ts)
import { BOOST_KINDS, boostId } from "../boosts.ts";
import { ITEM } from "./items.ts";

/** ของในหีบ 1 ใบ */
export const GIFT_CHEST_ITEMS = BOOST_KINDS.map((kind) => ({ itemTypeId: boostId(kind, true), qty: 1 }));
export const isGiftChest = (itemTypeId: string | undefined): boolean => itemTypeId === ITEM.giftChest;
