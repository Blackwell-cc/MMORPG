// (G12.49 แชมป์ 3 ม.ค. 2027) เปิด AUTO ทิ้งไว้แล้วมีอัปเดต: หน้าใหม่ล่าต่อที่เดิมเอง ครั้งเดียว ตัวเดิม แมพเดิม
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { FARM_KEEP_MS, FarmBack, farmAfter, forgetFarm, rememberFarm, setFarmSource, type Farm } from "../src/logic/farm-resume.ts";

const farm: Farm = { name: "Farmer", map: "plum-ridge-01", x: 100, y: 200, quest: true, friend: "p2" };
const here = { name: "Farmer", map: "plum-ridge-01" };
const memory = () => {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
};
beforeEach(() => setFarmSource(() => farm));

test("จดแล้วอ่านกลับได้ครบ · ไม่ได้ฟาร์ม = ไม่จด · เก่าเกินหรือข้อมูลเสีย = ไม่ล่าต่อ", () => {
  const store = memory();
  assert.equal(rememberFarm(store, 1000), true);
  assert.deepEqual(farmAfter(store, 2000), farm);
  assert.equal(farmAfter(store, 1001 + FARM_KEEP_MS), undefined);
  setFarmSource(() => undefined);
  assert.equal(rememberFarm(store, 3000), true, "อัปเดตซ้อนก่อนได้ล่าต่อ: ของเดิมยังอยู่");
  assert.equal(rememberFarm(memory(), 3000), false);
  forgetFarm(store);
  assert.equal(farmAfter(store, 2000), undefined);
  for (const bad of ["{", "3", '{"name":"a","map":"m","x":1}', '{"name":"a","map":"m","x":1,"y":2}', '{"at":1000,"name":"a","map":"m","x":"1","y":2}']) {
    store.setItem("upclass.update.farm", bad);
    assert.equal(farmAfter(store, 2000), undefined, bad);
  }
  assert.equal(rememberFarm({ getItem: () => null, setItem: () => { throw new Error("เต็ม"); } }, 1000), false, "จำไม่ได้ = ไม่สัญญาว่าจะล่าต่อ");
});

test("ลองวินาทีละครั้งจนเริ่มได้ แล้วลืมทันที: รีเฟรชครั้งต่อไปไม่เปิดเอง", () => {
  const store = memory();
  rememberFarm(store, 1000);
  const back = new FarmBack(store, 2000);
  let tries = 0;
  const start = (f: Farm) => { assert.deepEqual(f, farm); return ++tries === 3; };
  assert.equal(back.frame(undefined, 0, start), undefined, "ยังไม่เข้าแมพ");
  const seen: unknown[] = [];
  for (let now = 0; now <= 2500; now += 100) seen.push(back.frame(here, now, start));
  assert.equal(tries, 3);
  assert.equal(seen.filter((s) => s === "on").length, 1);
  assert.equal(seen[20], "on");
  assert.ok(seen.slice(0, 20).every((s) => s === "wait"));
  assert.ok(seen.slice(21).every((s) => s === undefined));
  assert.equal(new FarmBack(store, 2000).frame(here, 0, () => assert.fail()), undefined);
});

test("เริ่มไม่ได้สักที = ขึ้นแผงให้ยืนพัก แต่ยังลองต่อ (รอเพื่อนที่ตามอยู่) · ผู้เล่นมากดเล่นเอง = เลิกลอง", () => {
  const store = memory();
  rememberFarm(store, 1000);
  let back = new FarmBack(store, 2000);
  const firsts: boolean[] = [];
  let ok = false;
  const start = (_: Farm, first: boolean) => { firsts.push(first); return ok; };
  for (let now = 0; now < 10_000; now += 500) back.frame(here, now, start);
  assert.equal(back.frame(here, 10_000, start), undefined);
  assert.deepEqual([firsts.length, firsts[0], firsts.at(-1)], [11, true, false]);
  ok = true;
  assert.equal(back.frame(here, 11_000, start), "on");
  rememberFarm(store, 1000);
  back = new FarmBack(store, 2000);
  back.frame(here, 0, () => false);
  back.stop();
  assert.equal(back.frame(here, 5000, () => assert.fail()), undefined);
  assert.equal(farmAfter(store, 2000), undefined);
});

test("เข้าเกมเป็นตัวละครอื่นหรืออยู่คนละแมพ = ไม่ล่าต่อ", () => {
  for (const other of [{ ...here, name: "Another" }, { ...here, map: "town-01" }]) {
    const store = memory();
    rememberFarm(store, 1000);
    const back = new FarmBack(store, 2000);
    assert.equal(back.frame(other, 0, () => assert.fail()), undefined);
    assert.equal(back.frame(here, 2000, () => assert.fail()), undefined);
    assert.equal(farmAfter(store, 2000), undefined);
  }
});
