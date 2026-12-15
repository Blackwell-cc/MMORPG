// ตัวแทน previews/warrior-play-v102b/control.mjs (แชมป์ · G5.19) · ไม่ใช่ไฟล์ของ Codex · tools/sync-visual-v103.mjs ไม่คัดไฟล์จริง (FakeLink เท่านั้น)
// aegis.mjs ใช้แค่ 2 ค่านี้: เวลากระเด็นจากตารางท่ากระแทกโล่ของเกม และเวลาสตันสำรองตามสัญญาทดลองเล่น (เซิร์ฟเวอร์ส่ง stunUntil จริงต่อมอน)
import {WARRIOR_BASH,SKILL_STUN_FALLBACK_MS} from '@upclass/shared/data/warrior.ts';
export const flightMs=WARRIOR_BASH.beats[0].knockback?.ms??282;
export const stunMs=SKILL_STUN_FALLBACK_MS;
