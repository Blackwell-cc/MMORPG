/** ช่องตัวละคร ?slot=2 ใช้ตัวละครแยก ไว้ทดสอบสองคนในเบราว์เซอร์เดียวกัน */
export function playerSlot(search = location.search): string {
  const params = new URLSearchParams(search);
  const slot = (params.get("slot") ?? "").replace(/[^a-z0-9_-]/gi, "").slice(0, 16);
  // A dot cannot occur in a user slot. Preserve all existing Warrior keys and room tickets.
  return params.get("mage") === "1" ? "mage." + (slot || "main.default")
    : params.get("archer") === "1" ? "archer." + (slot || "main.default")
    : params.get("assassin") === "1" ? "assassin." + (slot || "main.default") : params.get("cleric") === "1" ? "cleric." + (slot || "main.default") : slot;
}
