// Dedicated child for check-auto-live. No Vite, Playwright or browser CPU in this counter.
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../packages/server/src/playtest.ts";
import { join } from "node:path";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";

if (!process.send) throw Error("Run tools/check-auto-live.cjs");
const services = createDurableServices(join(mkdtempSync(join(tmpdir(),"upclass-auto-sample-")),"test.sqlite"));
setPlaytest(true);
const server = createServer(withPlaytestStart(services));
await server.listen(28934, "127.0.0.1");
let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  await server.gracefullyShutdown(false);
  services.save.close();
  process.exit(0);
}
process.on("disconnect", shutdown);
process.on("message", msg => {
  if (msg === "close") void shutdown();
  if (msg === "sample") process.send?.({at: performance.now(), ...process.cpuUsage()});
});
process.send("ready");
