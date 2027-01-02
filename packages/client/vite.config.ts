import { createHash } from "node:crypto";
import { copyFileSync, existsSync, linkSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, runnerImport, type HtmlTagDescriptor, type Plugin } from "vite";
import { chunkGroups } from "./chunk-groups.ts";
import { characterPicker } from "./playtest/plugin.ts";
import { englishText } from "./i18n/plugin.ts";
import { gameFileList, PREFETCH_META, TOWN_META, type ChunkInfo } from "./src/logic/game-prefetch.ts";
import type { EntryFileGroups } from "./src/art/world/entry-files.ts";

const CLIENT_ROOT = fileURLToPath(new URL(".", import.meta.url));

/**
 * (G18.67 ต่อ · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ไฟล์ของการเข้าเมืองครั้งแรก เรียงตามที่จอโหลดใช้ (src/art/world/entry-files.ts)
 * รันโค้ดของเกมตัวจริงผ่าน module runner ของ Vite (import.meta.env เหมือนหน้าเกม) ด้วยรหัสโฟลเดอร์ภาพชุดเดียวกับหน้าเกม (__UPCLASS_ART_V__)
 * = ที่อยู่และ ?v= ตรงกับที่หน้าเกมขอ · อ่าน manifest ของเมืองจาก public/ · พลาด = ไม่มีรายชื่อ (หน้าสร้างตัวละครไม่โหลดเมืองล่วงหน้า) และเตือนใน log
 */
export async function townEntry(
  versions: Readonly<Record<string, string>>,
  root = CLIENT_ROOT,
  same: Readonly<Record<string, string>> = {},
): Promise<{ groups: EntryFileGroups; list: string[] }> {
  // (G9.101) ที่อยู่เดียวต่อภาพที่ไบต์ซ้ำ ชุดเดียวกับหน้าเกม (__UPCLASS_ART_SAME__): หน้าสร้างตัวละครโหลดที่อยู่ที่หน้าเกมจะขอ
  const { module } = await runnerImport<typeof import("./src/art/world/entry-files.ts")>(join(root, "src/art/world/entry-files.ts"), {
    root, configFile: false, logLevel: "silent", define: { __UPCLASS_ART_V__: JSON.stringify(versions), __UPCLASS_ART_SAME__: JSON.stringify(same) },
  });
  const pub = join(root, "public");
  const groups = await module.townEntryFiles(async (p) => {
    try {
      return await readFile(join(pub, p));
    } catch {
      return undefined;
    }
  });
  return { groups, list: module.entryFileOrder(groups) };
}

// (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) หน้าเลือกตัวละครได้รายชื่อไฟล์ของหน้าเกม (ชื่อมีรหัสของ build นี้) ใน <meta> ไว้โหลดล่วงหน้าแบบลำดับต่ำ
// (G18.67 ต่อ) และไฟล์ของการเข้าเมืองครั้งแรก (townEntry) ใน <meta name="upclass-town-files"> · เริ่มคิดตอน buildStart คู่กับการ build
function gameFiles(art: { versions(): Readonly<Record<string, string>>; same(): Readonly<Record<string, string>> }): Plugin {
  let town: Promise<string[]> = Promise.resolve([]);
  return {
    name: "upclass-game-files",
    apply: "build",
    buildStart() {
      town = townEntry(art.versions(), CLIENT_ROOT, art.same()).then((t) => t.list, (err: unknown) => {
        this.warn(`ไม่มีรายชื่อไฟล์ของเมืองให้หน้าสร้างตัวละคร: ${err instanceof Error ? err.message : String(err)}`);
        return [];
      });
    },
    transformIndexHtml: {
      order: "post",
      async handler(_html, ctx) {
        // (G17.49) ไม่ใส่ในหน้าเข้าสู่ระบบ: ไฟล์ของเกมต้องเข้าสู่ระบบก่อน และคนที่ยังไม่เข้าไม่ควรเห็นรายชื่อไฟล์
        if (!ctx.bundle || !/\/characters\.html$/.test(ctx.filename.replace(/\\/g, "/"))) return;
        const chunks: ChunkInfo[] = Object.values(ctx.bundle).flatMap((f) => f.type !== "chunk" ? [] : [{
          fileName: f.fileName, isEntry: f.isEntry, facadeModuleId: f.facadeModuleId, imports: f.imports, dynamicImports: f.dynamicImports,
          css: [...((f as { viteMetadata?: { importedCss?: Set<string> } }).viteMetadata?.importedCss ?? [])],
        }]);
        const files = gameFileList(chunks);
        const townFiles = await town;
        const tags: HtmlTagDescriptor[] = [];
        if (files.length) tags.push({ tag: "meta", attrs: { name: PREFETCH_META, content: files.join(" ") }, injectTo: "head" });
        if (townFiles.length) tags.push({ tag: "meta", attrs: { name: TOWN_META, content: townFiles.join(" ") }, injectTo: "head" });
        return tags.length ? tags : undefined;
      },
    },
  };
}

/**
 * (G9.88 ต่อ 2 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) รหัสเนื้อหาของแต่ละโฟลเดอร์ใน public/art (ชื่อและเนื้อหาทุกไฟล์ข้างใน)
 * ภาพเปลี่ยนแม้ไฟล์เดียว = รหัสใหม่ · หน้าเกมใช้เป็น ?v= ของไฟล์ภาพแมพ (src/art/world/art-version.ts)
 * วัด 25 ธ.ค.: 46 โฟลเดอร์ 347 MB ราว 2.6 วินาที (ลำดับต่ำ) · รายชื่อในหน้าเกมราว 1.3 kB
 */
export function artFolderVersions(artDir: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(artDir)) return out;
  const byName = (a: { name: string }, b: { name: string }) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  for (const d of readdirSync(artDir, { withFileTypes: true }).sort(byName)) {
    if (!d.isDirectory()) continue;
    const h = createHash("sha256");
    const walk = (dir: string, rel: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true }).sort(byName)) {
        const p = join(dir, e.name);
        const r = `${rel}/${e.name}`;
        if (e.isDirectory()) walk(p, r);
        else if (e.isFile()) {
          const bytes = readFileSync(p);
          h.update(`${r}\0${bytes.length}\0`);
          h.update(bytes);
        }
      }
    };
    walk(join(artDir, d.name), "");
    out[d.name] = h.digest("hex").slice(0, 12);
  }
  return out;
}

/** (G9.101) ไฟล์ภาพที่รวมที่อยู่ได้ (ชื่อไฟล์ภาพ) */
const PICTURE_FILE = /\.(png|webp|jpe?g|avif|gif)$/i;

/**
 * (G9.101 แชมป์ ทีม E · หัวหน้าสั่ง 25 ธ.ค. 2026) ภาพที่ไบต์เหมือนกันในหลายโฟลเดอร์ของ public/art: ที่อยู่เดียวต่อเนื้อหาเดียว คิดใหม่ทุกครั้งที่ build
 * ทาง (ใต้ art/ เช่น "v64/rock.png") → ทางเดียวของเนื้อหานั้น = ทางที่เรียงชื่อท้ายสุดในกลุ่ม (v69 ของเมืองและ v64 ของทุ่งแรกคงที่อยู่เดิม)
 * ไม่ย้ายหรือแก้ไฟล์ภาพ ไฟล์ทุกทางยังอยู่ (manifest ของ Codex ไม่เปลี่ยน) · หน้าเกมเปลี่ยนที่อยู่ใน versionedArt · ไบต์ต่างกันแม้ไบต์เดียว = ไม่รวม
 * เฉพาะไฟล์ในโฟลเดอร์ (ไฟล์ใต้ art/ ตรง ๆ ไม่มีรุ่น ไม่ผ่าน versionedArt) · จัดกลุ่มตามขนาดก่อน อ่านเฉพาะขนาดที่ซ้ำ แล้วเทียบไบต์ทั้งไฟล์
 * วัด 25 ธ.ค.: 1,849 ไฟล์ ซ้ำ 19 กลุ่ม 43 ทาง เกิน 2.7 MB · ของประกอบ 10 ชิ้นของทุ่งแรก (v64) = ของเมือง (v69) 1.45 MB
 */
export function artSameFiles(artDir: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(artDir)) return out;
  const byName = (a: { name: string }, b: { name: string }) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  const bySize = new Map<number, string[]>();
  const walk = (dir: string, rel: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort(byName)) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(join(dir, e.name), r);
      else if (e.isFile() && rel && PICTURE_FILE.test(e.name)) {
        const size = statSync(join(dir, e.name)).size;
        const list = bySize.get(size);
        if (list) list.push(r);
        else bySize.set(size, [r]);
      }
    }
  };
  walk(artDir, "");
  const joined: [string, string][] = [];
  for (const paths of bySize.values()) {
    if (paths.length < 2) continue;
    const byHash = new Map<string, string[]>();
    for (const p of paths) {
      const h = createHash("sha256").update(readFileSync(join(artDir, p))).digest("hex");
      const list = byHash.get(h);
      if (list) list.push(p);
      else byHash.set(h, [p]);
    }
    for (const group of byHash.values()) {
      if (group.length < 2) continue;
      group.sort();
      const keep = group[group.length - 1]!;
      const bytes = readFileSync(join(artDir, keep));
      for (const p of group.slice(0, -1)) if (readFileSync(join(artDir, p)).equals(bytes)) joined.push([p, keep]);
    }
  }
  for (const [p, keep] of joined.sort((a, b) => (a[0] < b[0] ? -1 : 1))) out[p] = keep;
  return out;
}

/** (G9.88 ต่อ 2) ไฟล์รหัสของโฟลเดอร์ภาพใน dist · เซิร์ฟเวอร์อ่าน (packages/server/src/beta/http.ts ART_VERSIONS_FILE) */
export const ART_VERSIONS_FILE = "art-versions.json";

/** (G9.88 ต่อ 2) ตอน build: ใส่รหัสในหน้าเกม (__UPCLASS_ART_V__) และเขียน dist/art-versions.json · vite dev ไม่มีรหัส (ที่อยู่เดิม) */
export function artVersions(artDir = fileURLToPath(new URL("./public/art", import.meta.url))): Plugin & {
  versions(): Readonly<Record<string, string>>;
  same(): Readonly<Record<string, string>>;
} {
  let versions: Record<string, string> = {};
  let same: Record<string, string> = {};
  return {
    name: "upclass-art-versions",
    apply: "build",
    // (G18.67 ต่อ) รหัสชุดเดียวกันให้รายชื่อไฟล์ของเมือง (gameFiles)
    versions: () => versions,
    // (G9.101) ที่อยู่เดียวต่อภาพที่ไบต์ซ้ำ ชุดเดียวกันให้รายชื่อไฟล์ของเมือง
    same: () => same,
    config() {
      versions = artFolderVersions(artDir);
      same = artSameFiles(artDir);
      return { define: { __UPCLASS_ART_V__: JSON.stringify(versions), __UPCLASS_ART_SAME__: JSON.stringify(same) } };
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: ART_VERSIONS_FILE, source: JSON.stringify(versions) });
    },
  };
}

/**
 * (G17.53 แชมป์ 29 ธ.ค. 2026) ภาพและเสียงใน dist เป็นชื่อที่สองของไฟล์เดิมใน public (hard link) ไม่ใช่สำเนา: รุ่นหนึ่งใช้ที่เพิ่มราว 90 MB แทน 690 MB
 * ไฟล์อื่นใน public และที่ที่ทำ hard link ไม่ได้ (คนละไดรฟ์) = สำเนาตามเดิม · ลบ dist ไม่กระทบ public
 */
export function linkPublic(from: string, to: string, link: (rel: string) => boolean = (rel) => /^(art|audio)\//.test(rel)): { linked: number; copied: number } {
  const count = { linked: 0, copied: 0 };
  const walk = (rel: string): void => {
    mkdirSync(join(to, rel), { recursive: true });
    for (const e of readdirSync(join(from, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { walk(r); continue; }
      if (!e.isFile() || existsSync(join(to, r))) continue;
      try {
        if (!link(r)) throw new Error("copy");
        linkSync(join(from, r), join(to, r));
        count.linked += 1;
      } catch {
        copyFileSync(join(from, r), join(to, r));
        count.copied += 1;
      }
    }
  };
  if (existsSync(from)) walk("");
  return count;
}

/** เปิดด้วย UPCLASS_LINK_PUBLIC=1 (เครื่องที่เปิดเบต้า พื้นที่น้อย) · ไม่ตั้ง = Vite คัดลอกตามเดิม */
function linkedPublic(): Plugin {
  let out = "";
  return {
    name: "upclass-linked-public",
    apply: "build",
    config: () => ({ build: { copyPublicDir: false } }),
    configResolved(c) { out = join(c.root, c.build.outDir); },
    writeBundle() {
      const n = linkPublic(join(CLIENT_ROOT, "public"), out);
      this.info(`public: ใช้ไฟล์เดิม ${n.linked} · คัดลอก ${n.copied}`);
    },
  };
}

const art = artVersions();

export default defineConfig({
  // (G15.79) UPCLASS_LANG=en = หน้าอังกฤษ (i18n/build-en.mjs) · ไม่ตั้ง = หน้าไทยเหมือนเดิม
  plugins: [process.env.UPCLASS_LANG === "en" && englishText(), characterPicker(), gameFiles(art), art, process.env.UPCLASS_LINK_PUBLIC === "1" && process.env.UPCLASS_LANG !== "en" && linkedPublic()],
  define: {
    // (G12.35) AUTO เมื่อบอสตีเรา: fight หรือ leave · ไม่ตั้ง = แบบเดิม (logic/auto-boss.ts)
    // (G15.79) 1 = เปิดให้ผู้เล่นเลือกภาษาอังกฤษ (i18n/build-en.mjs อ่านค่าเดียวกัน) · ไม่ตั้ง = มีแต่หน้าไทยเหมือนเดิม
    "process.env.UPCLASS_ENGLISH": JSON.stringify(process.env.UPCLASS_ENGLISH === "1" ? "1" : "0"),
    "process.env.UPCLASS_DAWNSTEAM_GORGE": JSON.stringify(process.env.UPCLASS_DAWNSTEAM_GORGE === "1" ? "1" : "0"),
    "process.env.UPCLASS_CLOUDWING_RIDGE": JSON.stringify(process.env.UPCLASS_CLOUDWING_RIDGE === "1" ? "1" : "0"),
    "process.env.UPCLASS_JADECRAG_VALLEY": JSON.stringify(process.env.UPCLASS_JADECRAG_VALLEY === "1" ? "1" : "0"),
    "process.env.UPCLASS_WHITECROWN_GLACIER": JSON.stringify(process.env.UPCLASS_WHITECROWN_GLACIER === "1" ? "1" : "0"),
    "process.env.UPCLASS_WINTERSTORM_PASS": JSON.stringify(process.env.UPCLASS_WINTERSTORM_PASS === "1" ? "1" : "0"),
    "process.env.UPCLASS_SHADOWVEIL_PAVILION": JSON.stringify(process.env.UPCLASS_SHADOWVEIL_PAVILION === "1" ? "1" : "0"),
    "process.env.UPCLASS_EMBERCLIFF_FLATS": JSON.stringify(process.env.UPCLASS_EMBERCLIFF_FLATS === "1" ? "1" : "0"),
    "process.env.UPCLASS_FROSTGLASS_BASIN": JSON.stringify(process.env.UPCLASS_FROSTGLASS_BASIN === "1" ? "1" : "0"),
    "process.env.UPCLASS_SPIRIT_WRECK": JSON.stringify(process.env.UPCLASS_SPIRIT_WRECK === "1" ? "1" : "0"),
    "process.env.UPCLASS_IRONWHORL_QUARRY": JSON.stringify(process.env.UPCLASS_IRONWHORL_QUARRY === "1" ? "1" : "0"),
    "process.env.UPCLASS_THUNDER_PLATEAU": JSON.stringify(process.env.UPCLASS_THUNDER_PLATEAU === "1" ? "1" : "0"),
    "process.env.UPCLASS_MOON_MIRROR": JSON.stringify(process.env.UPCLASS_MOON_MIRROR === "1" ? "1" : "0"),
    "process.env.UPCLASS_WIND_RISE": JSON.stringify(process.env.UPCLASS_WIND_RISE === "1" ? "1" : "0"),
    "process.env.UPCLASS_POLLEN_BELLS": JSON.stringify(process.env.UPCLASS_POLLEN_BELLS === "1" ? "1" : "0"),
    "process.env.UPCLASS_WILDWOOD": JSON.stringify(process.env.UPCLASS_WILDWOOD === "1" ? "1" : "0"),
    "process.env.UPCLASS_SUN_RUINS": JSON.stringify(process.env.UPCLASS_SUN_RUINS === "1" ? "1" : "0"),
    "process.env.UPCLASS_PLUM_RIDGE": JSON.stringify(process.env.UPCLASS_PLUM_RIDGE === "1" ? "1" : "0"),
    "process.env.UPCLASS_BELL_PINES": JSON.stringify(process.env.UPCLASS_BELL_PINES === "1" ? "1" : "0"),
    "process.env.UPCLASS_CRYSTAL_CAVERN": JSON.stringify(process.env.UPCLASS_CRYSTAL_CAVERN === "1" ? "1" : "0"),
    "process.env.UPCLASS_FOREST_QUEEN": JSON.stringify(process.env.UPCLASS_FOREST_QUEEN === "1" ? "1" : "0"),
    "process.env.UPCLASS_HOLLOWWOOD_MINI": JSON.stringify(process.env.UPCLASS_HOLLOWWOOD_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_STAIRS_MINI": JSON.stringify(process.env.UPCLASS_STAIRS_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_POLLEN_MINI": JSON.stringify(process.env.UPCLASS_POLLEN_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_CRYSTAL_MINI": JSON.stringify(process.env.UPCLASS_CRYSTAL_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_AMBER_MINI": JSON.stringify(process.env.UPCLASS_AMBER_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_MILL_MINI": JSON.stringify(process.env.UPCLASS_MILL_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_CAMP_MINI": JSON.stringify(process.env.UPCLASS_CAMP_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_WATCHTOWER_MINI": JSON.stringify(process.env.UPCLASS_WATCHTOWER_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_BASTION_TRIAL": JSON.stringify(process.env.UPCLASS_BASTION_TRIAL === "1" ? "1" : "0"),
    "process.env.UPCLASS_TWINPINE_TRIAL": JSON.stringify(process.env.UPCLASS_TWINPINE_TRIAL === "1" ? "1" : "0"),
    "process.env.UPCLASS_HORNET_TRIAL": JSON.stringify(process.env.UPCLASS_HORNET_TRIAL === "1" ? "1" : "0"),
    "process.env.UPCLASS_MEADOW_MINI": JSON.stringify(process.env.UPCLASS_MEADOW_MINI !== "0" ? "1" : "0"),
    "process.env.UPCLASS_WEST_FIELDS": JSON.stringify(process.env.UPCLASS_WEST_FIELDS === "1" ? "1" : "0"),
    "process.env.UPCLASS_CARAVAN_CAMP": JSON.stringify(process.env.UPCLASS_CARAVAN_CAMP === "1" ? "1" : "0"),
    "process.env.UPCLASS_WINDMILL": JSON.stringify(process.env.UPCLASS_WINDMILL === "1" ? "1" : "0"),
    "process.env.UPCLASS_AMBER_BRIDGE": JSON.stringify(process.env.UPCLASS_AMBER_BRIDGE === "1" ? "1" : "0"),
    "process.env.UPCLASS_HOLLOWWOOD": JSON.stringify(process.env.UPCLASS_HOLLOWWOOD === "1" ? "1" : "0") },
  server: { port: 5173, strictPort: true },
  // Phaser ทั้งก้อนใหญ่ราว 1.5 MB เป็นเรื่องปกติ ค่อยแบ่งไฟล์เมื่อเกมโตขึ้น
  // (G18.29 ทีม H) หน้าเลือก Warrior Mage Archer (ทดลอง) อยู่ในไฟล์ build ด้วย · แสดงเมื่อเซิร์ฟเวอร์เปิด UPCLASS_TRIAL_CLASSES
  build: { chunkSizeWarningLimit: 2000, rollupOptions: {
    // (G17.52) บรรทัดลิขสิทธิ์บนสคริปต์ทุกไฟล์ที่ส่งออก (LICENSE.md)
    output: { postBanner: "/*! (c) 2026 UPCLASS Online. All rights reserved. Copying or rehosting is not permitted. */",
      // (G17.68) ไฟล์ที่โหลดตอนเข้าเกมต้องน้อย ดูเหตุผลใน chunk-groups.ts
      codeSplitting: { groups: chunkGroups() } },
    input: { account: fileURLToPath(new URL("./account.html", import.meta.url)), main: fileURLToPath(new URL("./index.html", import.meta.url)), characters: fileURLToPath(new URL("./characters.html", import.meta.url)) },
    treeshake: { moduleSideEffects: (id) => !/\.generated\.ts$/.test(id) } } },
});
