// (G7.205) ถอยรุ่น: เครื่องประดับช่อง 2 กลับกระเป๋าครบ เกรดเดิม ไม่ซ้ำ ช่องอื่นไม่ถูกแตะ
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createDurableServices } from "../../src/persistence/index.ts";
import { knowsSecondAccessory, secondAccessoryToBag } from "../../../../tools/second-accessory.mjs";

test("ย้ายเฉพาะช่องประดับ 2 กลับกระเป๋า รันซ้ำไม่เพิ่มของ", async () => {
  const dir = mkdtempSync(join(tmpdir(), "upclass-second-")), file = join(dir, "save.sqlite");
  try {
    const services = createDurableServices(file, { sqlite: { checkpointWorker: false } });
    const { playerId } = await services.save.loadOrCreatePlayer("second-accessory", "Ringtest");
    const before = (await services.save.getInventory(playerId)).length;
    await services.save.close();
    const quality = JSON.stringify({ version: 1, instanceId: "piece-2", grade: "rare", options: [{ id: "hp", value: 9 }] });
    let db = new DatabaseSync(file);
    const wear = db.prepare("INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, created_at, equipped_at, quality_json) VALUES (?,?,?,?,1,1,?)");
    wear.run(playerId, "accessory-1", "ring-1", "acc-frost-salt", null);
    wear.run(playerId, "accessory-2", "ring-2", "acc-frost-salt", quality);
    db.close();
    assert.equal(secondAccessoryToBag(file), 1);
    assert.equal(secondAccessoryToBag(file), 0);
    db = new DatabaseSync(file, { readOnly: true });
    assert.deepEqual(db.prepare("SELECT slot FROM equipped_items WHERE player_id=?").all(playerId).map((r) => r.slot), ["accessory-1"]);
    const back = db.prepare("SELECT player_id, item_type_id, qty, quality_json FROM item_stacks WHERE stack_id='ring-2'").get()!;
    assert.deepEqual({ ...back }, { player_id: playerId, item_type_id: "acc-frost-salt", qty: 1, quality_json: quality });
    assert.equal(db.prepare("SELECT COUNT(*) n FROM item_stacks WHERE player_id=?").get(playerId)!.n, before + 1);
    db.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("รู้ว่ารุ่นไหนมีช่องประดับ 2", () => {
  assert.equal(knowsSecondAccessory(resolve(import.meta.dirname, "../../../..")), true);
  assert.equal(knowsSecondAccessory(join(tmpdir(), "no-such-release")), false);
});
