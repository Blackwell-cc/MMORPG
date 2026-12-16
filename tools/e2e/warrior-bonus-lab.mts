// G4.14 · standalone local fixture. Never load a disk save or accept ranks from the URL.
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../packages/server/src/playtest.ts";
import { SKILLS } from "../../packages/shared/src/data/growth.ts";

setPlaytest(true);
const services = withPlaytestStart(createDurableServices(":memory:"));
const ranks = Object.fromEntries(SKILLS.map(s => [s.id, s.maxRank]));
const skillsLearned = Object.fromEntries(SKILLS.map(s => [s.id, s.maxRank - s.startRank]));
const spent = Object.values(skillsLearned).reduce((sum, n) => sum + n, 0);
const save = new Proxy(services.save, {
  get(target, prop) {
    if (prop === "loadOrCreatePlayer") {
      return async (key: string, name: string) => {
        const player = await target.loadOrCreatePlayer(key, name);
        const { record } = await services.growth.commitSkills({
          playerId: player.playerId, requestId: "bonus-lab-max",
          decide: () => ({ ok: true, skillsLearned, ranks, spent }),
        });
        return { ...player, growth: { ...player.growth, record } };
      };
    }
    return Reflect.get(target, prop, target);
  },
});
const server = createServer({ ...services, save });
server.onShutdown(() => services.save.close());
await server.listen(28914, "localhost");
console.log("Warrior Lv.10 (memory only) · http://localhost:5173/?port=28914");
