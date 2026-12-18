// (G8.30 แชมป์ 19 ธ.ค. 2026) สูตรปรุงยาในเกม (shared/data/recipes.ts) ต้องตรงกับไฟล์ของ Codex data/Monster/loot/recipes.json
// ไฟล์ของ Codex อ่านอย่างเดียว ห้ามแก้ · ส่วนผสมในไฟล์ใช้ได้ทั้งรหัสของ (mat.slime-jelly) และชื่อไทย (กลีบชบาแดง) จึงแปลงชื่อไทยเป็นรหัสผ่าน ITEM_TYPES
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { POTION_RECIPES } from "@upclass/shared/data/recipes.ts";

interface CodexRecipeFile {
  map: string;
  status: string;
  recipes: { output: string; quantity: number; ingredients: { key: string; qty: number }[] }[];
}

const codex = JSON.parse(readFileSync(new URL("../../../../data/Monster/loot/recipes.json", import.meta.url), "utf8")) as CodexRecipeFile;

/** รหัสของจากคำในไฟล์ของ Codex: เป็นรหัสอยู่แล้ว หรือเป็นชื่อไทยที่ตรงกับของชิ้นเดียวพอดี */
function itemIdOf(key: string): string {
  if (ITEM_TYPES[key]) return key;
  const byName = Object.values(ITEM_TYPES).filter((t) => t.name === key);
  assert.equal(byName.length, 1, `"${key}" ต้องตรงกับของในเกม 1 ชิ้นพอดี (พบ ${byName.length})`);
  return byName[0]!.itemTypeId;
}

test("สูตรปรุงยาในเกมตรงกับ recipes.json ของ Codex: ยาที่ได้ จำนวนต่อครั้ง ส่วนผสม จำนวน และลำดับ", () => {
  assert.equal(codex.recipes.length, POTION_RECIPES.length, "จำนวนสูตรเท่ากัน");
  for (const [i, file] of codex.recipes.entries()) {
    const game = POTION_RECIPES[i]!;
    assert.equal(itemIdOf(file.output), game.itemTypeId, `สูตรที่ ${i + 1}: ยาที่ได้`);
    // ในเกมได้ยาครั้งละ 1 ขวดต่อสูตร (commitBrew ใส่ qty ขวดตามที่ขอ) · ถ้าไฟล์เปลี่ยนเป็น 2 ต้องแก้โค้ดด้วย
    assert.equal(file.quantity, 1, `สูตรที่ ${i + 1} (${game.itemTypeId}): ได้ครั้งละ 1 ขวด`);
    assert.deepEqual(
      file.ingredients.map((x) => ({ itemTypeId: itemIdOf(x.key), qty: x.qty })),
      game.ingredients.map((x) => ({ itemTypeId: x.itemTypeId, qty: x.qty })),
      `สูตรที่ ${i + 1} (${game.itemTypeId}): ส่วนผสม`,
    );
  }
});

test("ทุกส่วนผสมและยาที่ได้เป็นของที่มีในเกม ซ้อนกองได้ และไม่ใช่เหรียญ", () => {
  for (const recipe of POTION_RECIPES) {
    for (const id of [recipe.itemTypeId, ...recipe.ingredients.map((x) => x.itemTypeId)]) {
      const def = ITEM_TYPES[id];
      assert.ok(def, `${id} มีในตารางของ`);
      assert.ok(def.maxStack > 1, `${id} ซ้อนกองได้`);
      assert.notEqual(id, "currency.coin");
    }
    for (const x of recipe.ingredients) assert.ok(Number.isSafeInteger(x.qty) && x.qty >= 1, `${x.itemTypeId} จำนวนเป็นจำนวนเต็มบวก`);
  }
});
