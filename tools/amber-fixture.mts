// Local fitting lab. Start from the repository root with node --import tsx tools/amber-fixture.mts.
// Always use a new temporary database, never UPCLASS_SAVE_FILE.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { createServer } from "../packages/server/src/app.ts";
import { createDurableServices } from "../packages/server/src/persistence/index.ts";
import { setTrialClasses } from "../packages/server/src/trial-classes.ts";
import { playtestIdentity } from "../packages/server/src/rooms/mage.ts";
import { tutorialServices } from "../packages/server/src/tutorial/tutorial-switch.ts";
import { FOREST_GEAR } from "../packages/shared/src/data/field-catalog.ts";

setTrialClasses(true);
const file = join(mkdtempSync(join(tmpdir(), "g674-")), "fit.sqlite");
const services = createDurableServices(file);
const db = new DatabaseSync(file);
const give = db.prepare(
  "INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES (?,?,?,1,?)",
);
const equipment = [
  "hat.training-cap",
  "hat.leather-cap",
  ...FOREST_GEAR.filter((x) => x.id.startsWith("ag-")).map((x) => x.id),
];
for (const [job, name, appearance] of [
  ["warrior", "Ember", "M01:3:0"],
  ["mage", "Snow", "M08:9:0"],
  ["archer", "Ivy", "F05:3:0"],
]) {
  const who = playtestIdentity("fixture-g674-" + job, {
    mageTrial: job === "mage",
    archerTrial: job === "archer",
  });
  const { playerId } = await services.save.loadOrCreatePlayer(who.playerKey, name!);
  await services.save.chooseName!({ playerId, requestId: randomUUID(), name: name!, appearance });
  await services.world.setLastMap(playerId,"amber-root-01");
  db.prepare("UPDATE players SET level=42 WHERE player_id=?").run(playerId);
  for (const id of equipment) give.run(randomUUID(), playerId, id, Date.now());
}
db.close();
const server = createServer(tutorialServices(services, true));
server.onShutdown(() => services.save.close());
await server.listen(2674, "127.0.0.1");
console.log("G6.74 local fixture ready");
