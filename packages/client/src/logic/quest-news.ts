// (G10.90 แชมป์ 1 ม.ค. 2027) "เควสใหม่: …" ขึ้นครั้งเดียวต่อตัวละครต่อเควส
// ตัวคุมเควสเกิดใหม่ทุกครั้งที่เปลี่ยนแมพ เดิมจึงเด้งซ้ำทุกแมพจนกว่าจะรับเควส (เจ้าของไม่ชอบข้อความเด้งซ้ำ)
const PREFIX = "upclass.questNews.";

/** ครั้งแรกของตัวละครนี้กับเควสนี้ไหม · จำไว้เลย · ยังไม่รู้ว่าใคร = ยังไม่แจ้ง รอข้อมูลรอบหน้า */
export function firstQuestNews(store: Pick<Storage, "getItem" | "setItem">, playerId: string | undefined, questId: string): boolean {
  if (!playerId) return false;
  const seen = (store.getItem(PREFIX + playerId) ?? "").split(",").filter(Boolean);
  if (seen.includes(questId)) return false;
  store.setItem(PREFIX + playerId, [...seen, questId].join(","));
  return true;
}
