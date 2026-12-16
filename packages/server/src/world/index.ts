// การย้ายแมพ แมพล่าสุด และภารกิจ · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026)
export { TransferDesk, getTransferDesk, resetTransferDesk } from "./transfer-desk.ts";
export type { IssueInput, RedeemFailReason, RedeemResult, TransferTicket } from "./transfer-desk.ts";
export { LinkWatcher, arrivalPoint, checkLinks, placeArrival, readTransferTicket } from "./links.ts";
export { configureLinkLayouts, linkLayoutFor, resetLinkLayouts } from "./layouts.ts";
export { admitToMap, configureEntry, resetEntry, entryMapFor, GAME_NEW_CHARACTER_MAP, type AdmitInput } from "./entry.ts";
export { PresenceBoard, assertNotElsewhere, getPresence, joinRedirect, resetPresence, type Seat } from "./presence.ts";
export { createMemoryWorldStore } from "./memory-world-store.ts";
export { questSnapshot, recordArrival, resetMemoryWorldStore, worldStore } from "./world-services.ts";
