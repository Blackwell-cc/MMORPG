// Local fitting lab. Start from the repository root with node --import tsx tools/meadow-kit-fixture.mts.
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
import { rollMeadowQuality } from "../packages/shared/src/data/meadow-quality.ts";

setTrialClasses(true);
const file = join(mkdtempSync(join(tmpdir(), "g791-")), "fit.sqlite");
const services = createDurableServices(file);
const db = new DatabaseSync(file);
const give = db.prepare(
  "INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at,quality_json) VALUES (?,?,?,1,?,?)",
);
const equipment = ["top.traveler-outfit","bottom.traveler-pants","weapon.tracker-sword","offhand.tracker-shield","weapon.leaf-staff","offhand.puffcap-book","weapon.acorn-bow","offhand.oakwing-quiver","hat.oak-guard","hat.spore-sage","hat.ranger-leaf"];
for (const [job, name, appearance] of [
  ["warrior", "Ember", "M01:3:0"],
  ["mage", "Snow", "M08:3:0"],
  ["archer", "Ivy", "M03:0:0"],
]) {
  const who = playtestIdentity("fixture-g791-" + job, {
    mageTrial: job === "mage",
    archerTrial: job === "archer",
  });
  const { playerId } = await services.save.loadOrCreatePlayer(who.playerKey, name!);
  await services.save.chooseName!({ playerId, requestId: randomUUID(), name: name!, appearance });
  await services.world.setLastMap(playerId,"meadow-01");
  db.prepare("UPDATE players SET level=10 WHERE player_id=?").run(playerId);
  for (const id of equipment) give.run(randomUUID(), playerId, id, Date.now(), JSON.stringify(rollMeadowQuality(id, randomUUID(),()=>.94)));
}
db.close();
const server = createServer(tutorialServices(services, true));
server.onShutdown(() => services.save.close());
await server.listen(2791, "127.0.0.1");
console.log("G7.91 local fixture ready");
