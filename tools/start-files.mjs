// (G17.68) How many script files a player's browser needs, read from a finished build. Ends with 1 when it grew.
//   node tools/start-files.mjs [packages/client/dist]
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

/** Files until the field opens. The game had 11 when this was written; more means the groups stopped working. */
const LIMIT = 14;
const dist = process.argv[2] ?? "packages/client/dist";
const assets = path.join(dist, "assets");
const src = Object.fromEntries(fs.readdirSync(assets).filter((f) => f.endsWith(".js")).map((f) => [f, fs.readFileSync(path.join(assets, f), "utf8")]));
const imports = (f) => [...src[f].matchAll(/(?:import|from)\s*["']\.\/([^"']+\.js)["']/g)].map((m) => m[1]);
const withImports = (first) => {
  const all = new Set(first.filter((f) => src[f]));
  for (const f of all) for (const next of imports(f)) if (src[next]) all.add(next);
  return all;
};
const page = (name) => withImports([...fs.readFileSync(path.join(dist, name), "utf8").matchAll(/(?:src|href)="[^"]*assets\/([^"']+\.js)"/g)].map((m) => m[1]));
const game = Object.keys(src).find((f) => f.startsWith("game-start"));
if (!game) throw new Error("no game-start file in " + assets);
const play = withImports([...page("index.html"), game]);
const kb = (files) => Math.round([...files].reduce((sum, f) => sum + zlib.gzipSync(src[f]).length, 0) / 1024);
for (const [name, files] of [["account.html", page("account.html")], ["characters.html", page("characters.html")], ["index.html", page("index.html")], ["until play", play]])
  console.log(`${name}: ${files.size} files, ${kb(files)} KB compressed`);
if (play.size > LIMIT) {
  console.error(`too many files before play: ${play.size}, at most ${LIMIT}`);
  process.exit(1);
}
