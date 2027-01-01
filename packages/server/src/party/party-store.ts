// (G11.34 · แชมป์ ทีม E · 31 ธ.ค. 2026) ปาร์ตี้ในไฟล์บันทึก: ปิดเปิดเซิร์ฟเวอร์หรือเปิดรุ่นใหม่แล้วสมาชิกยังอยู่ปาร์ตี้เดิม
// - ตารางเสริมนอกเลขรุ่นเซฟ สร้างตอนเปิดเกม: เซิร์ฟเวอร์รุ่นเก่าไม่รู้จักและไม่แตะ จึงถอยรุ่นได้
// - 1 ปาร์ตี้ = 1 แถว เขียนเฉพาะแถวที่เปลี่ยน (สมาชิก หัวหน้า กติกา) · ไม่เก็บคำเชิญ คำขอ คิวแบ่งของ และการติดตาม
// - ข้อมูลเสียหรืออ่านไม่ได้ = เริ่มโดยไม่มีปาร์ตี้ · เขียนไม่ได้ = เล่นต่อในหน่วยความจำ ไม่มีทางทำให้เซิร์ฟเวอร์เปิดไม่ขึ้น
// - ถอยรุ่นไปเล่นแล้วกลับมา: ปาร์ตี้ที่เก็บไว้เก่าไปแล้ว ไม่คืนให้ใคร (ดู closed_at)
import type { DatabaseSync } from "node:sqlite";
import { isPartyExpMode, isPartyLootMode, PARTY } from "@upclass/shared/data/party.ts";
import { isPartyListing, type PartyListing, type PartyRulesView } from "@upclass/shared";
import { liveSql } from "../persistence/deleted-character.ts";

/** ส่วนของปาร์ตี้ที่เก็บ */
export interface PartyRecord {
  id: string;
  leaderId: string;
  rules: PartyRulesView;
  /** (G11.116) เก็บเฉพาะเมื่อเปิดรับ */
  listing: PartyListing;
  createdAt: number;
  members: ReadonlyArray<SavedMember>;
}

interface SavedMember {
  playerId: string;
  joinedAt: number;
  /** (G11.115) คนที่ไม่อยู่ในเกม: เห็นล่าสุดเมื่อไร · อยู่ = ไม่เก็บ จึงไม่เขียนไฟล์ระหว่างเล่น */
  awaySince?: number;
}

/** สมาชิกตอนเปิดเซิร์ฟเวอร์ · ชื่อ เลเวล แมพ และหน้าตาอ่านจากตัวละครในเซฟตอนนั้น ไม่ได้เก็บซ้ำ */
export interface RestoredMember extends SavedMember {
  name: string;
  level: number;
  jobLevel: number;
  mapId: string;
  avatar?: string;
}
export interface RestoredParty extends PartyRecord {
  members: RestoredMember[];
}

export interface PartyStore {
  /** ปาร์ตี้ที่เก็บไว้ (เรียกครั้งเดียวตอนเปิดเซิร์ฟเวอร์) */
  load(): RestoredParty[];
  /** ปาร์ตี้ทั้งหมดตอนนี้ · เหมือนที่เก็บไว้แล้ว = ไม่เขียน */
  save(parties: readonly PartyRecord[]): void;
}

const RETRY_MS = 5_000;
const TABLES = `
  CREATE TABLE IF NOT EXISTS party_groups (party_id TEXT PRIMARY KEY, body TEXT NOT NULL, saved_at INTEGER NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS party_server (id INTEGER PRIMARY KEY CHECK(id=1), closed_at INTEGER) STRICT;`;

const isId = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 128;
const isTime = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isMember = (v: unknown): v is [string, number] => Array.isArray(v) && v.length === 2 && isId(v[0]) && isTime(v[1]);

/** away และ listing อยู่นอก members: เซิร์ฟเวอร์รุ่นก่อนหน้าอ่านแถวนี้ได้ (มองข้ามช่องที่ไม่รู้จัก) */
function write(p: PartyRecord): string {
  const away = p.members.flatMap((m) => (m.awaySince === undefined ? [] : [[m.playerId, m.awaySince] as const]));
  return JSON.stringify({
    leaderId: p.leaderId,
    ...p.rules,
    createdAt: p.createdAt,
    members: p.members.map((m) => [m.playerId, m.joinedAt]),
    ...(p.listing !== "closed" && { listing: p.listing }),
    ...(away.length > 0 && { away: Object.fromEntries(away) }),
  });
}

function read(id: string, body: string): PartyRecord | undefined {
  let raw: Record<string, unknown> | null;
  try {
    raw = JSON.parse(body);
  } catch {
    return undefined;
  }
  if (typeof raw !== "object" || raw === null) return undefined;
  const { leaderId, exp, loot, version, createdAt, members } = raw;
  if (!isId(leaderId) || !isPartyExpMode(exp) || !isPartyLootMode(loot) || !Number.isSafeInteger(version) || !isTime(createdAt)) return undefined;
  if (!Array.isArray(members) || members.length > PARTY.maxMembers || !members.every(isMember)) return undefined;
  const away = new Map(typeof raw.away === "object" && raw.away !== null ? Object.entries(raw.away) : []);
  return {
    id,
    leaderId,
    rules: { exp, loot, version: version as number },
    listing: isPartyListing(raw.listing) ? raw.listing : "closed",
    createdAt,
    members: members.map(([playerId, joinedAt]) => {
      const awaySince: unknown = away.get(playerId);
      return { playerId, joinedAt, ...(isTime(awaySince) && { awaySince }) };
    }),
  };
}

export class SqlitePartyStore implements PartyStore {
  /** false = ยังไม่ได้เปิดเกมกับไฟล์นี้ (เครื่องมือที่เปิดเซฟเฉย ๆ ไม่เขียนอะไร) ตารางใช้ไม่ได้ หรือปิดแล้ว */
  #ready = false;
  /** สิ่งที่อยู่ในไฟล์ตอนนี้ และสิ่งที่ควรอยู่ (ต่างกันเมื่อเขียนล้ม) */
  #saved = new Map<string, string>();
  #wanted = new Map<string, string>();
  #retryAt = 0;

  constructor(
    private readonly db: DatabaseSync,
    /** รายการที่ไม่รอดิสก์: เซิร์ฟเวอร์ล้มไม่หาย ไฟดับอาจเสียการเปลี่ยนล่าสุด */
    private readonly atomic: <T>(fn: () => T) => T,
    private readonly avatarOf: (playerId: string) => string | undefined,
    private readonly now: () => number = Date.now,
  ) {}

  load(): RestoredParty[] {
    try {
      const parties = this.atomic(() => this.#read());
      this.#wanted = new Map(this.#saved);
      this.#ready = true;
      return parties;
    } catch (err) {
      console.error("[party] อ่านปาร์ตี้ที่บันทึกไว้ไม่ได้ เริ่มโดยไม่มีปาร์ตี้", err);
    }
    this.#saved.clear();
    try {
      this.atomic(() => this.db.exec(`DROP TABLE IF EXISTS party_groups; DROP TABLE IF EXISTS party_server; ${TABLES}`));
      this.#ready = true;
    } catch (err) {
      console.error("[party] บันทึกปาร์ตี้ไม่ได้ในรอบนี้ ปาร์ตี้จะหายเมื่อปิดเซิร์ฟเวอร์", err);
    }
    return [];
  }

  #read(): RestoredParty[] {
    const { db } = this;
    db.exec(TABLES);
    const rows = db.prepare("SELECT party_id, body FROM party_groups ORDER BY saved_at DESC, party_id").all();
    const closedAt = db.prepare("SELECT closed_at FROM party_server WHERE id=1").get()?.closed_at ?? null;
    // ปิดเรียบร้อยไว้แล้ว แต่มีตัวละครถูกบันทึกหลังจากนั้น = เซิร์ฟเวอร์รุ่นที่ไม่รู้จักตารางนี้เปิดเล่นคั่นอยู่
    const outdated = closedAt !== null && !!db.prepare("SELECT 1 FROM players WHERE updated_at>? LIMIT 1").get(closedAt);
    const player = db.prepare(`SELECT name, level, job_level, last_map_id FROM players WHERE player_id=? AND ${liveSql()}`);
    const drop = db.prepare("DELETE FROM party_groups WHERE party_id=?");
    const taken = new Set<string>();
    const out: RestoredParty[] = [];
    this.#saved.clear();
    for (const row of rows) {
      const id = String(row.party_id);
      const body = String(row.body);
      const party = outdated ? undefined : read(id, body);
      const members: RestoredMember[] = [];
      for (const m of party?.members ?? []) {
        const p = taken.has(m.playerId) ? undefined : player.get(m.playerId);
        if (!p) continue;
        taken.add(m.playerId);
        const avatar = this.avatarOf(m.playerId);
        members.push({ ...m, name: String(p.name), level: Number(p.level), jobLevel: Number(p.job_level), mapId: String(p.last_map_id ?? ""), ...(avatar && { avatar }) });
      }
      if (!party || members.length === 0) {
        drop.run(id);
        continue;
      }
      members.sort((a, b) => a.joinedAt - b.joinedAt);
      const leaderId = members.some((m) => m.playerId === party.leaderId) ? party.leaderId : members[0]!.playerId;
      this.#saved.set(id, body);
      out.push({ ...party, leaderId, members });
    }
    db.prepare("INSERT OR REPLACE INTO party_server VALUES(1,NULL)").run();
    return out;
  }

  save(parties: readonly PartyRecord[]): void {
    if (!this.#ready) return;
    this.#wanted = new Map(parties.map((p) => [p.id, write(p)]));
    if (this.now() < this.#retryAt) return;
    try {
      this.#write();
    } catch (err) {
      this.#retryAt = this.now() + RETRY_MS;
      console.error("[party] บันทึกปาร์ตี้ไม่สำเร็จ จะลองใหม่", err);
    }
  }

  #write(): void {
    const put = [...this.#wanted].filter(([id, body]) => this.#saved.get(id) !== body);
    const gone = [...this.#saved.keys()].filter((id) => !this.#wanted.has(id));
    if (put.length === 0 && gone.length === 0) return;
    this.atomic(() => {
      const upsert = this.db.prepare("INSERT OR REPLACE INTO party_groups VALUES(?,?,?)");
      const drop = this.db.prepare("DELETE FROM party_groups WHERE party_id=?");
      for (const id of gone) drop.run(id);
      for (const [id, body] of put) upsert.run(id, body, this.now());
    });
    this.#saved = new Map(this.#wanted);
  }

  /** ปิดเซิร์ฟเวอร์: จดว่าตารางนี้ตรงถึงเวลาไหน (หลังทุกอย่างที่บันทึกลงตัวละครแล้ว) */
  close(): void {
    if (!this.#ready) return;
    this.#ready = false;
    try {
      this.#write();
      this.atomic(() => this.db.prepare("UPDATE party_server SET closed_at=max(?,(SELECT ifnull(max(updated_at),0) FROM players)) WHERE id=1").run(this.now()));
    } catch (err) {
      console.error("[party] บันทึกปาร์ตี้ตอนปิดไม่สำเร็จ", err);
    }
  }
}
