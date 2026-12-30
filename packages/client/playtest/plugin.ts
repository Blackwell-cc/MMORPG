import { createConnection } from "node:net";
import type { Plugin } from "vite";

// Only the local playtest launcher uses the shared world and the Warrior lab.
function listening(host: string, port: number) {
  return new Promise<boolean>(resolve => {
    const socket = createConnection({ host, port, timeout: 900 });
    const finish = (ok: boolean) => { socket.destroy(); resolve(ok); };
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

export function characterPicker(): Plugin {
  return {
    name: "local-character-picker",
    apply: "serve",
    configureServer(server) {
      if (process.env.UPCLASS_PLAYTEST !== "1") return;
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== "GET" || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? "")) return next();
        // Preserve named, test-server, beta and other direct links.
        if (req.url === "/") {
          const port = Number(process.env.UPCLASS_PLAYTEST_PORT || 2567);
          if (port !== 2567 && process.env.VITE_UPCLASS_ASSASSIN === "1") {
            res.writeHead(302, {Location: "/characters.html?port=" + port}).end();
            return;
          }
          req.url = "/characters.html";
        }
        if (!req.url?.startsWith("/__playtest/")) return next();
        const target = req.url.slice("/__playtest/".length);
        const port = Number(process.env.UPCLASS_PLAYTEST_PORT || 2567);
        if (port !== 2567) res.setHeader("X-Playtest-Port",String(port));
        const ok = target === "lab" ? await listening("localhost", 28914)
          : (target === "warrior" || target === "mage" || target === "archer" || target === "assassin" || target === "cleric" && process.env.VITE_UPCLASS_CLERIC === "1") && await listening(port === 2567 ? "localhost" : "127.0.0.1", port);
        res.writeHead(ok ? 204 : 503, { "Cache-Control": "no-store" }).end();
      });
    },
  };
}
