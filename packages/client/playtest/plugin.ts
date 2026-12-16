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
        if (req.url === "/") req.url = "/characters.html";
        if (!req.url?.startsWith("/__playtest/")) return next();
        const target = req.url.slice("/__playtest/".length);
        const ok = target === "lab" ? await listening("localhost", 28914)
          : (target === "warrior" || target === "mage") && await listening("localhost", 2567);
        res.writeHead(ok ? 204 : 503, { "Cache-Control": "no-store" }).end();
      });
    },
  };
}
