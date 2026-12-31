/**
 * (G17.68) Which modules share a script file.
 *
 * The bundler joins small shared files by itself, but switches that off for the whole game as soon as one
 * module anywhere waits at its top level (`await` outside a function: Codex's class 2 archer art does).
 * The start then needed 35 files instead of 11. These groups say it outright, so the count no longer
 * depends on how one picture module is written.
 *
 * A module goes to the first group that fits, by who needs it before it can run:
 *   page   what a page of its own needs (sign-in, choosing a character, the front page)
 *   art    what the game shares with art a page draws by itself, such as the portraits
 *   game   what the game shares with art that loads later, such as one class's effects
 * Whatever a module imports is needed by at least the same files, so it always lands in the same group or
 * an earlier one: the files never wait for each other in a circle.
 */
interface ModuleInfo {
  readonly isEntry: boolean;
  readonly importers: readonly string[];
  readonly dynamicImporters: readonly string[];
}
interface Context {
  getModuleInfo(id: string): ModuleInfo | null;
}
interface Group {
  name(id: string, ctx: Context): string | null;
  priority: number;
}

/** The bundler keeps its own helper apart. */
const RUNTIME = /rolldown[\\/]runtime/;
/** The module the front page loads when a player enters the field. */
const GAME = /[\\/]game-start\.ts$/;

/** The files a module is part of at once: pages, and everything that is loaded later with import(). */
function makeRoots(): (id: string, ctx: Context) => ReadonlySet<string> {
  const known = new Map<string, ReadonlySet<string>>();
  return (id, ctx) => {
    const had = known.get(id);
    if (had) return had;
    const roots = new Set<string>();
    const seen = new Set([id]);
    for (const at of seen) {
      const info = ctx.getModuleInfo(at);
      if (!info) continue;
      if (info.isEntry || info.dynamicImporters.length > 0) roots.add(at);
      for (const up of info.importers) seen.add(up);
    }
    known.set(id, roots);
    return roots;
  };
}

export function chunkGroups(): Group[] {
  const roots = makeRoots();
  const pages = (id: string, ctx: Context): string[] =>
    [...roots(id, ctx)].filter((r) => ctx.getModuleInfo(r)?.isEntry).sort();
  /** Loaded later, but by a page itself and not by the game. */
  const early = new Map<string, boolean>();
  const isEarly = (root: string, ctx: Context): boolean => {
    const had = early.get(root);
    if (had !== undefined) return had;
    early.set(root, false);
    const found = !GAME.test(root) && (ctx.getModuleInfo(root)?.dynamicImporters ?? []).some((from) =>
      [...roots(from, ctx)].some((r) => ctx.getModuleInfo(r)?.isEntry || isEarly(r, ctx)));
    early.set(root, found);
    return found;
  };
  const shared = (id: string, ctx: Context): string[] | undefined => {
    if (RUNTIME.test(id)) return undefined;
    const all = [...roots(id, ctx)];
    return all.length > 1 && all.some((r) => GAME.test(r)) ? all : undefined;
  };
  return [
    // The more pages need it, the earlier it is taken.
    ...[4, 3, 2, 1].map((n): Group => ({
      priority: 10 + n,
      name: (id, ctx) => {
        if (RUNTIME.test(id)) return null;
        const of = pages(id, ctx);
        if (of.length !== n || roots(id, ctx).size < 2) return null;
        return `page-${of.map((p) => p.replace(/^.*[\\/]|\.html$/g, "")[0]).join("")}`;
      },
    })),
    { priority: 2, name: (id, ctx) => (shared(id, ctx)?.some((r) => isEarly(r, ctx)) ? "art" : null) },
    { priority: 1, name: (id, ctx) => (shared(id, ctx) ? "game" : null) },
  ];
}
