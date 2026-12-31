// (G14.10 แชมป์ ทีม H 31 ธ.ค. 2026) คำตอบเก่าของตลาดต้องไม่ทับตัวกรองที่ผู้เล่นเพิ่งเลือก · จอจริงตรวจใน tools/e2e/market-gate.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { MARKET_DEFAULT_FILTER, type MarketFilter, type MarketState } from "@upclass/shared/market.ts";
import { MARKET_LATEST_WAIT_MS, MarketLatest } from "../src/ui/market-latest.ts";

const filter = (part: Partial<MarketFilter> = {}): MarketFilter => ({ ...MARKET_DEFAULT_FILTER, ...part });
const answer = (f: MarketFilter, extra: Partial<MarketState> = {}): MarketState =>
  ({ filter: f, pages: 1, total: 0, listings: [], own: [], bag: [], wallet: 0, activeCount: 0, history: [], ...extra });
function lab() {
  const shown: MarketState[] = [], latest = new MarketLatest((s) => shown.push(s));
  return { shown, latest, ask: (f: MarketFilter) => latest.sent({ action: "list", filter: f }) };
}

test("an answer to an older filter is not shown while a newer one is on its way", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { shown, latest, ask } = lab();
  const rare = filter({ tier: "rare" }), both = filter({ tier: "rare", minLevel: 10 });
  ask(rare); ask(both);
  latest.receive(answer(rare));
  assert.equal(shown.length, 0);
  latest.receive(answer(both, { total: 3 }));
  assert.deepEqual(shown.map((s) => [s.filter, s.total]), [[both, 3]]);
  t.mock.timers.tick(MARKET_LATEST_WAIT_MS * 2);
  assert.equal(shown.length, 1, "คำตอบที่กันไว้ไม่โผล่ทีหลัง");
});

test("back to the first choice: the answer to the one in between does not slip through", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { shown, latest, ask } = lab();
  const cheap = filter(), fresh = filter({ sort: "new" });
  ask(cheap); ask(fresh); ask(cheap);
  for (const f of [cheap, fresh, cheap]) latest.receive(answer(f));
  t.mock.timers.tick(MARKET_LATEST_WAIT_MS * 2);
  assert.deepEqual(shown.map((s) => s.filter.sort), ["price", "price"]);
});

test("nothing asked: what the room sends on entering is shown at once", () => {
  const { shown, latest } = lab();
  latest.receive(answer(filter()));
  assert.equal(shown.length, 1);
});

test("the page the server settles on and a filter it tidies up still count as the answer", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { shown, latest, ask } = lab();
  ask(filter({ page: 9, query: "  ยา " }));
  latest.receive(answer(filter({ page: 2, query: "ยา" })));
  assert.equal(shown.at(-1)?.filter.page, 2);
});

test("the result of a sale or purchase always arrives, without undoing the newer choice", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { shown, latest, ask } = lab();
  const gear = filter({ category: "gear" });
  latest.sent({ action: "cancel", id: "x", requestId: "r1", filter: filter() });
  ask(gear);
  latest.receive(answer(filter(), { wallet: 5, result: { requestId: "r1", status: "cancelled" } }));
  assert.deepEqual([shown[0]?.result?.status, shown[0]?.wallet, shown[0]?.filter], ["cancelled", 5, gear]);
  latest.receive(answer(gear));
  assert.equal(shown.length, 2);
});

test("the newest answer never comes (dropped line, new room): the one held back is shown, the window does not stay stuck", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { shown, latest, ask } = lab();
  ask(filter({ sort: "new" }));
  latest.receive(answer(filter(), { wallet: 7 }));
  t.mock.timers.tick(MARKET_LATEST_WAIT_MS - 1);
  assert.equal(shown.length, 0);
  t.mock.timers.tick(1);
  assert.equal(shown[0]?.wallet, 7);
  latest.receive(answer(filter({ sort: "new" })));
  assert.equal(shown.length, 2, "หลังจากนั้นรับทุกคำตอบตามเดิม");
});
