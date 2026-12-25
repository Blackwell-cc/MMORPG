// One shared slow line for e2e measurements · owner: team G (25 Dec 2026, G9.92)
// A local TCP proxy: every connection of the page (pages, pictures, decode worker, the game's WebSocket) shares one queue
// per direction, like a home line or a tunnel, so a game message waits behind the picture bytes queued before it.
// Chrome's own emulation (Network.emulateNetworkConditions) slows each target on its own and may skip a dedicated worker.
// set("kbps:rttMs:queueMs") · set("off") · backlog() = ms of bytes waiting on the way down · downBytes(from, to) in performance.now() ms
import net from "node:net";

export function sharedLine(listenPort, targetPort) {
  const st = { rate: 0, half: 0, queue: 0 };
  const dirs = { down: { last: 0, paused: new Set(), bytes: [] }, up: { last: 0, paused: new Set(), bytes: [] } };
  const now = () => performance.now();
  const relay = (name, src, dst) => {
    const d = dirs[name];
    // one queue and one timer per connection direction, so bytes always leave in the order they came.
    // (A timer per chunk reordered them when the event loop was busy: Node's cached loop clock let a later
    // timer fire first, which broke TLS records (ERR_SSL_PROTOCOL_ERROR) and game frames (close 1006).)
    const q = []; let timer = null, lastAt = 0;
    const pump = () => {
      timer = null;
      const t = now();
      while (q.length && q[0][0] <= t + 0.5) {
        const [, buf] = q.shift();
        if (dst.destroyed) continue;
        if (buf === null) dst.end(); else dst.write(buf);
      }
      if (q.length) timer = setTimeout(pump, Math.max(1, q[0][0] - t));
    };
    const push = (at, buf) => { lastAt = Math.max(lastAt, at); q.push([lastAt, buf]); if (!timer) pump(); };
    src.on("data", (buf) => {
      const t = now();
      d.bytes.push([t, buf.length]);
      const rate = st.rate ? (name === "down" ? st.rate : st.rate / 2) : Infinity;
      const dep = Math.max(t, d.last) + buf.length / rate;
      d.last = dep;
      push(dep + st.half, buf);
      if (st.rate && dep - t > st.queue && !d.paused.has(src)) { src.pause(); d.paused.add(src); }
    });
    src.on("end", () => push(now() + st.half, null));
    src.on("error", () => dst.destroy());
    src.on("close", () => d.paused.delete(src));
  };
  const server = net.createServer((client) => {
    const up = net.connect(targetPort, "127.0.0.1");
    client.setNoDelay(true); up.setNoDelay(true);
    relay("up", client, up); relay("down", up, client);
    up.on("error", () => client.destroy()); client.on("error", () => up.destroy());
  });
  const resume = setInterval(() => {
    const t = now();
    for (const d of Object.values(dirs)) if (d.last - t < st.queue / 2) { for (const s of d.paused) s.resume(); d.paused.clear(); }
  }, 5);
  return {
    listen: () => new Promise((r, j) => { server.once("error", j); server.listen(listenPort, "127.0.0.1", r); }),
    set(spec) {
      if (spec === "off") Object.assign(st, { rate: 0, half: 0, queue: 0 });
      else { const [kbps, rtt, queue] = spec.split(":").map(Number); Object.assign(st, { rate: kbps / 8, half: (rtt || 0) / 2, queue: queue || 250 }); }
    },
    /** ms of bytes waiting on the way down (a game message sent now waits this long) */
    backlog: () => Math.max(0, dirs.down.last - now()),
    downBytes: (from, to) => dirs.down.bytes.reduce((s, [t, n]) => (t >= from && t < to ? s + n : s), 0),
    close: () => { clearInterval(resume); server.close(); for (const d of Object.values(dirs)) d.bytes.length = 0; },
  };
}
