// (G3.17) การ์ดขอให้เพื่อนช่วยชุบ: ตัวนับเดินทุกวินาทีต้องไม่สร้างปุ่มใหม่ ไม่งั้นคนที่กำลังกดอยู่จะกดไม่ติด
import assert from "node:assert/strict";
import { test } from "node:test";

class El {
  style: Record<string, string> = {};
  className = ""; id = ""; type = ""; textContent = ""; disabled = false;
  children: El[] = [];
  handlers: Record<string, (e: unknown) => void> = {};
  constructor(readonly tag: string) {}
  append(...kids: El[]) { this.children.push(...kids); }
  replaceChildren(...kids: El[]) { this.children = kids; }
  addEventListener(name: string, fn: (e: unknown) => void) { this.handlers[name] = fn; }
  remove() {}
  find(tag: string): El | undefined {
    for (const kid of this.children) { const hit = kid.tag === tag ? kid : kid.find(tag); if (hit) return hit; }
    return undefined;
  }
}

test("G3.17 • ตัวนับถอยหลังไม่สร้างปุ่มชุบใหม่ และปุ่มเปลี่ยนเมื่อเข้าใกล้พอ", async () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", { configurable: true, value: { createElement: (tag: string) => new El(tag), getElementById: () => null, head: new El("head") } });
  try {
    const { PartyRescuePanel } = await import("../src/ui/party-rescue-panel.ts");
    const host = new El("host"), asked: string[] = [];
    const panel = new PartyRescuePanel(host as unknown as HTMLElement, (n) => asked.push(n.playerId));
    const row = { partyId: "p", playerId: "a", name: "เพื่อน", mapId: "meadow", downAt: 1, expiresAt: 30_000, hint: "พร้อมช่วยชุบ" };
    panel.update([{ ...row, seconds: 20, enabled: true }]);
    const button = host.find("button")!;
    assert.match(host.find("strong")!.textContent, /20 วิ/);
    panel.update([{ ...row, seconds: 19, enabled: true }]);
    assert.equal(host.find("button"), button, "ปุ่มเดิมต้องอยู่ต่อ");
    assert.match(host.find("strong")!.textContent, /19 วิ/);
    button.handlers["click"]!({});
    assert.deepEqual(asked, ["a"]);
    panel.update([{ ...row, seconds: 18, enabled: false, hint: "เข้าไปใกล้เพื่อน" }]);
    assert.equal(host.find("button")!.disabled, true);
    panel.update([]);
    assert.equal(host.find("button"), undefined);
  } finally {
    if (before) Object.defineProperty(globalThis, "document", before); else delete (globalThis as { document?: unknown }).document;
  }
});
