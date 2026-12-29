import { ASSASSIN_SKILL_BOOK } from "@upclass/shared/data/assassin.ts";
// แถบลัดเฟส 2 (ลูกทีม ง 14 ธันวาคม 2026 · หัวหน้าอนุมัติแผน): ฝั่งสกิลของแถบลัด 1–8
// ใช้แถบเดียวกับยา (PotionControl.slots ของทีม จ) ไม่ทำระบบที่สอง · ยายังไปทางเดิมของร้านยา (onItemSlotDrop)
// ที่นี่ทำแค่: รับสกิลที่ลากวาง/ย้าย/ลากออก (onSkillSlotDrop) บอกผู้เล่น และส่งหน้าช่องสกิลให้ HUD ทุกเฟรม
// การกดปุ่ม 1–8 อยู่ใน FieldScene (G2.12 เลิกปุ่ม Q · สกิลส่งเป็น attack kind "skill" + skillId เซิร์ฟเวอร์ตัดสินแต้ม มานา คูลดาวน์)
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import type { CooldownFace } from "../art/hud/hud-math.ts";
import { isPlaceableSkill, slotText, type HotbarItems } from "../logic/hotbar-items.ts";
import { TH } from "../logic/text-th.ts";
import type { HudView } from "../view/renderer.ts";

export interface HotbarHost {
  readonly hud: HudView;
  /** แถบเดียวกับที่ PotionControl ใช้ */
  readonly slots: HotbarItems;
  /** คูลดาวน์ของสกิลนี้ตอนนี้ (หน้าช่อง) */
  skillCooldown(skillId: string): CooldownFace;
  /** ระดับสกิลจาก S2C.growth ล่าสุด · ยังไม่ได้ = undefined (ไม่ตัดสินเรื่องเรียนแล้วหรือยัง) */
  skillRanks(): Readonly<Record<string, number>> | undefined;
}

export function skillNameOf(id: string): string {
  return SKILL_BY_ID.get(id)?.name ?? ASSASSIN_SKILL_BOOK.get(id)?.name ?? ARCHER_SKILL_BOOK.get(id)?.name ?? MAGE_SKILL_BOOK.get(id)?.name ?? NOVICE_SKILL_BOOK.get(id)?.name ?? id;
}

export class HotbarControl {
  /** ผลการลากวางสกิลล่าสุด (ทดสอบ e2e อ่านผ่าน __upclass.hotbar) */
  readonly dropLog: Array<{ from: string; skillId: string; to: string | undefined; ok: boolean }> = [];

  constructor(private readonly host: HotbarHost) {
    host.hud.onSkillSlotDrop?.((d) => this.onDrop(d));
    host.hud.onBarPage?.((page) => {
      if (host.slots.setPage(page)) this.update();
    });
  }

  /** สกิลในช่องนี้ (ไม่มี / เป็นยา = undefined) */
  skillAt(key: string): string | undefined {
    const e = this.host.slots.entry(key);
    return e?.kind === "skill" ? e.id : undefined;
  }

  /** สกิลในช่องนี้กดใช้ได้ไหมตอนนี้ (เรียนแล้ว) · ไม่ได้ = บอกผู้เล่นแล้วคืน undefined */
  usableSkillAt(key: string): string | undefined {
    const id = this.skillAt(key);
    return id === undefined ? undefined : this.usableSkill(id);
  }

  /** (G5.19) สกิลนี้กดใช้ได้ไหมตอนนี้ (เรียนแล้ว) · ไม่ได้ = บอกผู้เล่นแล้วคืน undefined */
  usableSkill(id: string): string | undefined {
    const ranks = this.host.skillRanks();
    if (ranks !== undefined && (ranks[id] ?? 0) <= 0) {
      this.host.hud.notice(TH.hotbar.notLearned(SKILL_BY_ID.get(id)?.name ?? ASSASSIN_SKILL_BOOK.get(id)?.name ?? ARCHER_SKILL_BOOK.get(id)?.name ?? MAGE_SKILL_BOOK.get(id)?.name ?? NOVICE_SKILL_BOOK.get(id)?.name ?? id), "warn");
      return undefined;
    }
    return id;
  }

  /** วางสกิลที่ช่อง (ลากจากหน้าต่างสกิล หรือ hook ทดสอบ) · บอกผู้เล่นทั้งวางได้และไม่ได้ */
  place(key: string, skillId: string): boolean {
    const { hud, slots } = this.host;
    const ranks = this.host.skillRanks();
    const name = skillNameOf(skillId);
    if (!isPlaceableSkill(skillId,ranks,slots.archer)) {
      hud.notice(isPlaceableSkill(skillId,undefined,slots.archer) ? TH.hotbar.notLearned(name) : TH.hotbar.skillCannot, "warn");
      return false;
    }
    if (!slots.placeSkill(key, skillId, ranks)) return false;
    hud.notice(TH.hotbar.skillSet(name, slotText(key)), "info");
    this.update();
    return true;
  }

  /** หน้าช่องสกิล · เรียกทุกเฟรม (HUD วาดใหม่เฉพาะตอนเปลี่ยน) */
  update(): void {
    const { hud, slots } = this.host;
    hud.setBarPage?.(slots.page);
    hud.setSkillSlots?.(slots.skillFaces((id) => this.host.skillCooldown(id), this.host.skillRanks()));
  }

  private onDrop(d: { from: string; skillId: string; to: string | undefined }): void {
    const { hud, slots } = this.host;
    let ok: boolean;
    if (d.to === undefined) {
      // ลากจากหน้าต่างแล้วปล่อยนอกช่อง = ไม่มีอะไรเปลี่ยน · ลากออกจากช่อง = เอาออก (ทุกอาชีพ · G2.20)
      ok = d.from !== "skill" && slots.clear(d.from);
      if (ok) hud.notice(TH.hotbar.skillCleared(slotText(d.from)), "info");
    } else if (d.from === "skill") {
      ok = this.place(d.to, d.skillId);
    } else {
      // ช่องต่อช่อง: ย้าย/สลับ (ยาและสกิลอยู่ได้ทุกช่อง 1–8 · G2.12)
      ok = slots.move(d.from, d.to);
      if (!ok && d.from !== d.to) hud.notice(TH.hotbar.potionKeys, "warn");
    }
    this.dropLog.push({ ...d, ok });
    if (this.dropLog.length > 40) this.dropLog.shift();
    this.update();
  }
}
