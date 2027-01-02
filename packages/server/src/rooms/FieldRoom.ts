import * as soul from "./soul/index.mjs";
import { soldierFor, strike as strikeSoldiers } from "./soul/guard.mjs";
import {GEODE_ID,GEODE_OPEN,GEODE_LOOT,GEODE_HANDS} from "@upclass/shared/data/crystal-geode.ts";
import {COBRA_ID,COBRA_OPEN,COBRA_LOOT,COBRA_HANDS,leafFan,rootBand} from "@upclass/shared/data/amber-cobra.ts";
import {MARSHAL_ID,MARSHAL_OPEN,MARSHAL_LOOT,MARSHAL_HANDS} from "@upclass/shared/data/mill-marshal.ts";
import {BELL_ID,BELL_OPEN,BELL_LOOT,bellLanes} from "@upclass/shared/data/bell-bison.ts";
import { advancedDagger } from '@upclass/shared/data/assassin-ii.ts';
import { isExpansionItem } from "@upclass/shared/data/capacity.ts";
import { guildKill, guildNameOf, guildmateBeside, partySharers } from "../guild/guild-service.ts";
import { QUEEN_OPEN } from "@upclass/shared/data/west-access.ts";
import {BOAR_ID,BOAR_COMBAT} from "@upclass/shared/data/furnace-boar.ts";
import {queenContact,type QueenArea} from "./queen.ts";
import { fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import { CLERIC_BASIC, CLERIC_CLOCK, clericTip } from "@upclass/shared/data/cleric.ts";
import { OakBrain, calendarFor, dewdropFor, glasswingFor, twinpineFor, bastionFor, bellFor, marshalFor, cobraFor, geodeFor, type OakCalendar } from "./oakheart.ts";
import { BOSS_ARENA, hitFromMonster } from "@upclass/shared/data/field-bosses.ts";
import { BossAim } from "./boss-aim.ts";
import {GUARDIAN_ID} from "@upclass/shared/data/guardian.ts";
import { BASTION_ID,BASTION_OPEN,BASTION_TRIAL,BASTION_LOOT } from "@upclass/shared/data/bastion.ts";
import { PINE_OPEN, PINE_ID, PINE_LOOT } from "@upclass/shared/data/twinpine.ts";
import { rollMiniLoot, WASP_ID, WASP_OPEN, crossOther, rollWaspLoot } from "@upclass/shared/data/glasswing.ts";
import { DEW_OPEN, DEW_ID, rollDewLoot } from "@upclass/shared/data/dewdrop.ts";
import { OAK_ID } from "@upclass/shared/data/oakheart.ts";
import { gustContact, gustTarget } from "@upclass/shared/rules/assassin.ts";
import { DAGGERS as D, KNIFE_THROW_RANGE, POISON_POOL, WIND_BLADE, SHADOW_REACH, SHADOW_SPLASH, KNIFE_MOVES, ASSASSIN_SKILL_BOOK, STEP_DURATION, splitCut, stepFactor, critPoints, markBonus, poisonPercent, breathMp, breathDelay } from "@upclass/shared/data/assassin.ts";
import { DuelTarget } from "./duel-target.ts";
import { showDuel, type DuelSeat } from "../social/sparring.ts";
import { levelFill } from "../growth/level-fill.ts";
import { FOREST_SITES,STAIRS_SITES,TOWER_SITES,CAMP_SITES,MILL_SITES,AMBER_SITES } from "@upclass/shared/data/forest-monsters.ts";
import { randomInt, randomUUID as newGearId } from "node:crypto";
import { rollDropQuality } from "@upclass/shared/data/meadow-quality.ts";
import { MEADOW_DROPS } from "@upclass/shared/data/youngleaf.ts";
import { basicPower, openingFactor, openingJobExp, dodgePct, rangedSkillScale } from "@upclass/shared/rules/class-opening.ts";
import { openingClass, equippedStats, classTrialOn, gearEffectsOn, meadowAttackFactor } from "../growth/combat-stats.ts";
import { warriorCombatStats } from "@upclass/shared/rules/derived-stats.ts";
import { ELEMENT_EDGE_MULTIPLIER, attackElementOf, elementEdge } from "@upclass/shared/rules/elements.ts";
import { GROWTH as STAT_GROWTH } from "@upclass/shared/data/growth.ts";
import {meadowVariants} from "@upclass/shared/data/meadow-levels.ts";
import { meadowCrowdPlans } from "@upclass/shared/data/meadow-crowd.ts";
import { FARM_CROWD, farmCrowdPlans, farmPackDef } from "@upclass/shared/data/farm-crowd.ts";
import { NATIVE_CROWD, WILD_CROWD, wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { aliveMonsters, spawnClearOf } from "./respawn-spot.ts";
import { packsOf } from "./pack-return.ts";
import { handleMainQuest, sendMainQuest } from "../main-quest/room-main-quest.ts";
// ห้องแมพทุ่งล่า วง 1 · เจ้าของไฟล์: ลูกทีม ก (ต่อจากฐานของหัวหน้า)
// เซิร์ฟเวอร์ตัดสินทุกอย่าง: การเดิน การโดน ดาเมจ EXP เลเวล ของดรอป และการเก็บของ
// เวลาทุกค่าเป็นมิลลิวินาทีตามนาฬิกาเซิร์ฟเวอร์ (state.serverTime) ตารางท่าและตัวเลขอยู่ใน @upclass/shared/data
// ระบบบันทึกและของบนพื้นเป็นของลูกทีม ข ห้องนี้เรียกผ่าน getServices() เท่านั้น

import { ErrorCode, Room, ServerError, type Client, type Deferred } from "colyseus";
import { closePage } from "./page-close.ts";
import { logRoomError, roomUncaught, saveFailed, saveWorked } from "./room-safety.ts";
import { ARRIVAL_REST_MS, ArrivalGuard, guardArrivalMessages, wantsRest } from "./arrival-guard.ts";
import {
  C2S,
  CLOSE_CODE_MOVED,
  DROP_ROOM_MAX,
  REJECT_TRANSFERRING,
  S2C,
  SERVER_TICK_MS,
  type ActionEvent,
  type MonsterSitesEvent,
  type SavedVitals,
  type AreaShape,
  type AttackMessage,
  type HitEvent,
  type MageBoltEvent,
  type EquipResult,
  type EquippedItem,
  type InventorySnapshot,
  type PickupResult,
  type PlayerProgress,
  type RejectedEvent,
  type TransferEvent,
  type RewardEvent,
  type UseItemFailReason,
  type UseItemResult,
  type ReviveResult,
} from "@upclass/shared";
import { consumableOf, restoresMp } from "@upclass/shared/data/consumables.ts";
import {whitecrownContact} from "@upclass/shared/rules/whitecrown.ts";
import { DAWNSTEAM_GORGE, CLOUDWING_RIDGE, JADECRAG_VALLEY, WHITE_CROWN_GLACIER, WINTERSTORM_PASS, SHADOWVEIL_PAVILION, EMBERCLIFF_FLATS, FROSTGLASS_BASIN, SPIRIT_WRECK, IRONWHORL_QUARRY, THUNDER_PLATEAU, MOON_MIRROR, WIND_RISE, POLLEN, WILDWOOD, SUN_RUINS, PLUM_RIDGE, BELL_PINES, CRYSTAL_CAVERN, AMBER_ROOT, WINDMILL_BLUFF, CARAVAN_CAMP, FOREST_STAIRS, WATCHTOWER, HOLLOWWOOD_01, MEADOW_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { WARRIOR_BASH, SHIELD_ADVANCE } from "@upclass/shared/data/warrior.ts";
import { ASSASSIN_BASIC, type MoveBeat, type MoveDef } from "@upclass/shared/data/moves.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { expAfterLevelGap, expToNextLevel, levelGap } from "@upclass/shared/data/progression.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import {
  SKILL_STUN_FALLBACK_MS,
  WARRIOR_BASIC_COMBO,
  WARRIOR_CLEAVE,
  WARRIOR_COMBAT,
  traitValue, warriorMoveFactor, WARRIOR_QUAKE, WARRIOR_VALOR,
  WARRIOR_SKILL1,
  WARRIOR_SKILLS,
  guardedDamage,
  warriorGuardBuff,
  warriorSkillDamage,
  WARRIOR_RALLY, warriorTauntMs,
} from "@upclass/shared/data/warrior.ts";
import { PARTY_BUFF_REACH } from "@upclass/shared/data/party.ts";
import { inCorridor, lineOfSight, skillArea, thrustProgress, thrustTravelLimit } from "@upclass/shared/rules/skill-area.ts";
import {
  nextComboIndex,
  pickLockTarget,
  pickNearestInReach,
  rollPlayerDamage,
  skillReach,
  topDamagePlayer,
  type AttackRejectReason,
} from "@upclass/shared/rules/combat.ts";
import { compileCollision, isBlocked, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { atClassTrainer } from "@upclass/shared/data/npcs.ts";
import { angleTo, clamp, distance, isInArea, type Point } from "@upclass/shared/rules/geometry.ts";
import { applyShieldHit, shieldHitKey } from "@upclass/shared/rules/monster-shield.ts";
import { GROUP_HITS, groupHitIndex, higherMonsterDamagePct } from "@upclass/shared/data/group-combat.ts";
import { playerAttackMultiplier } from "@upclass/shared/data/progression.ts";
import { attackFactor, defenseFactor, referenceCombatStats } from "@upclass/shared/rules/derived-stats.ts";
import { applyExpGain } from "@upclass/shared/rules/progression.ts";
import { noviceModeOn } from "../growth/novice-mode.ts";
import { noviceDefenseFactor, noviceClassOf, monsterArmorFactor } from "@upclass/shared/rules/novice.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { attackRate, castTimeFactor, speedsUp } from "@upclass/shared/rules/attack-speed.ts";
import { changeFirstClass } from "../growth/change-job.ts";
import { resetSkillPoints } from "../growth/skill-reset.ts";
import { moveForClass, NOVICE_SKILL_BOOK, noviceSkillDamage } from "@upclass/shared/data/novice-skills.ts";
import { isClassSkill, NOVICE_BREATH, NOVICE_SLASH, NOVICE_VIGOR, noviceSkillForMove } from "@upclass/shared/rules/novice-skills.ts";
import { seatHpRegen, seatMpRegen } from "../growth/combat-stats.ts";
// (ลูกทีม ก 14 ธ.ค. ขั้น 2) มานาและ Job EXP จากการล่า · ตัวเลขอยู่ใน data/growth.ts
import { bonusMove, bonusTier, guardSpeed, WARRIOR_BONUS_RULES as B } from "@upclass/shared/data/warrior-bonuses.ts";
import { GROWTH, SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { applyJobExpGain, jobExpFromBaseExp, jobMaxLevelOf, skillRankOf, skillRanksOf, type JobLevelResult } from "@upclass/shared/rules/growth.ts";
import { huntRefund, mpAfterRespawn, regenMp, REJECT_NO_MP, skillMpCost } from "@upclass/shared/rules/mana.ts";
import { randomBetween, type Rng } from "@upclass/shared/rules/random.ts";
import type { EquipDecision } from "../items/equipment-service.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import type { ItemService } from "../items/item-service.ts";
import { getServices } from "../services.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { admitToMap } from "../world/entry.ts";
import { linkLayoutFor } from "../world/layouts.ts";
import { LinkWatcher, placeArrival, readTransferTicket } from "../world/links.ts";
import { performWarp } from "../world/warp.ts";
import { performTownScroll, type ScrollBlock } from "../world/town-scroll.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { startsFight, warpCalmLeft } from "@upclass/shared/data/warp.ts";
import { assertNotElsewhere, getPresence, PendingWork, SETTLE_WAIT_MS, waitAtMost } from "../world/presence.ts";
import { sendQuestSnapshot, sendVisitedMaps } from "../world/world-services.ts";
import { loadLastSpot, loadLastVitals, SpotKeeper, standAt, type SpotPlayer } from "../world/last-spot.ts";
import { ATTACK_TURNS_BY_MAP, packRuleFor } from "@upclass/shared/data/monster-pack.ts";
import { packSenseFor, turnSenseFor } from "./monster-pack.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { answerRevive, backWhileDown, DeathSeat, fallDown, isSafe, leaveWhileDown, partyRescueReady, refuseRevive, waitDown, type DeathHost, type ReviveDecision } from "./death.ts";
import { DEATH } from "@upclass/shared/data/death.ts";
import { getPartyService } from "../party/party-service.ts";
import type { RescueResult } from "@upclass/shared";
import { RescuePulls } from "./rescue-pull.ts";
import { Surveys } from "./survey.ts";
import { SURVEY_STARTED } from "@upclass/shared/data/survey.ts";
import { tutorialFact } from "../tutorial/room-tutorial.ts";
import { TUTORIAL_LOOT_ITEM } from "@upclass/shared/data/tutorial.ts";
// (ลูกทีม ข 14 ธ.ค.) ระบบเติบโต: มานา Job สเตตัส แต้มสกิล ดู ../growth/room-growth.ts
import { flushGrowth, GrowthSeat, handleGrowthRequest, loadEntryGrowth, loadGrowthFor, refuseForeignMageSkill, sendGrowth } from "../growth/room-growth.ts";
import { seatCombatStats } from "../growth/combat-stats.ts";
import type { EntryGrowth } from "../growth/room-growth.ts";
import { killRewardId, roomClosed, roomOpened } from "../persistence/room-rewards.ts";
import { currentFieldRoomConfig, type FieldRoomConfig } from "./config.ts";
import { firePierce, pierceContacts, type PierceFlight } from "./pierce.ts";
import { handsAllowCast } from "@upclass/shared/data/equipment.ts";
import { countPulse, startPulse, type PulseSeries, type PulseShot } from "./archer-pulse.ts";
import { aimMark, contactMark, missMark, resetMark, type MarkAttempt, type MarkFocus } from "./archer-mark.ts";
import { PULSE, PULSE_MOVES, MARK, ROOTS, ROOT_GUARD, rootShieldPct, DEW, DEW_RESTORE, dewInterval, THORNS, ARCHER_THORNS, THORN_BLOOM, thornPercent, SEED, ARCHER_SEED, SEED_POD, seedPercent, BURST, burstDurationMs, FIRE_BURST, burstPercent, EMBER, emberPercent, RAIN, ARCHER_RAIN, FIRE_RAIN, rainDamage, BRAND, ARCHER_BRAND, FIRE_BRAND, brandDamage, ARCHER_TEMPEST, TEMPEST, STORM, tempestDamage, WING, WING_TIME, wingFactor, archerRangeFactor, ARCHER_BASIC, ARCHER_PIERCE, PIERCE, PIERCE_PATH, pierceDamage, ARCHER_SKILL_BOOK, ARCHER_VOLLEY, VOLLEY, VOLLEY_ECHO, volleyDamage, rangedTrial } from "@upclass/shared/data/archer.ts";
import { AIM_HEIGHT, MAGE_BASIC } from "@upclass/shared/data/mage.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { mageBonus, isEarthCast, ICE_LANCE, FROST_NOVA, CHAIN_LIGHTNING, CHAIN_LIMIT, CHAIN_INTERVAL, THUNDER_SPEAR, FIRE_BALL, FLAME_PILLAR, PILLAR_BURN_BONUS, trialMageAttack, trialMageCooldownId, trialMageTargets, type TrialMageAttack } from "@upclass/shared/data/mage-541.ts";
import { playtestIdentity, airShot, canCast, canShootAir, releaseAir, releaseArrow, releaseBolt, advanceBolt, mageMayReach, type MageFlight } from "./mage.ts";
import { BLOCK_PART, firstOnPath, flyAir, launchAir, part, type AirFlight } from "./shot-path.ts";
import { DashMotor } from "./dash.ts";
import { streamRuleFor, MonsterBrain, layoutSpawns, moveBodyNoSink, type MonsterHost, type PendingAttack } from "./monsters.ts";
import { planYoungleaf } from "./spawns.ts";
import { layoutDrops } from "../loot/drop-layout.ts";
import { DropState, FieldState, FieldStateNear, PlayerState } from "./state.ts";
import { OwnFields } from "./own-fields.ts";
import { NearMonsters, type NearPlayer } from "./near-monsters.ts";
import { AIM_MS, farFrom, type FightReach } from "./area-events.ts";
// (G11.2 G11.3 แชมป์ ทีม E) ปาร์ตี้: ตะขอห้อง และกติกาแบ่ง EXP/ของ
import { attachPartyRoom, type PartyRoomHandle } from "../party/party-room.ts";
import { planKillDrops, splitKillExp } from "@upclass/shared/rules/party.ts";
import { itemStackCap } from "../loot/loot-service.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { FASHION_ACTION } from "@upclass/shared/fashion.ts";
import { changeFashion, loadFashion } from "./fashion.ts";
import { copyGear, GearReads, loadEquipped, seatGearPower, syncGear, syncGearBonus } from "./gear.ts";
import { handleChooseName, sendNameRequired } from "../naming/name-messages.ts";
import { handleRemakeCharacter } from "../naming/remake-messages.ts";
import { attachChatRoom, type ChatRoomHandle } from "../chat/chat-room.ts";
import { attachFeedbackRoom } from "../feedback/feedback-room.ts";
import { attachBagRoom, type BagRoomHooks } from "../bag/bag-room.ts";
import { speciesOf } from "../guild/guild-offers.ts";
import { attachOnlineCount, sendOnline } from "../world/online-count.ts";
import { attachBattlePassRoom, sendBattlePass } from "../rooms/battle-pass-room.ts";
import { attachMarketRoom } from "../market/market-gate.ts";
import { attachHotbarRoom, sendHotbar } from "../hotbar/hotbar-room.ts";
import { attachMessageLimit } from "./message-limit.ts";
import { checkJoinOptions, dashSeqOf, parseAttack, parseDash, parseInput, parsePickup, parseRevive, RequestMemory } from "./validate.ts";

/** ลบของหมดเวลาและซิงก์ของบนพื้นทุกเท่านี้ · ทดลอง */
const LOOT_SWEEP_MS = 1000;

/** (ร้านยา) จำผลใช้ของล่าสุดต่อผู้เล่นไม่เกินเท่านี้ (requestId เดิมระหว่างทำหรือเพิ่งเสร็จได้งานเดิม เก่ากว่านั้นถามฐานข้อมูล) */
const USE_MEMORY = 64;

/** (ร้านยา) ผลใช้ของที่ตัดสินแล้ว · ตอนตอบเติมกระเป๋าปัจจุบัน */
type UseDecision = Omit<UseItemResult, "inventory">;

/** client.auth ของห้องนี้: ตัวละครที่โหลดแล้ว + ตั๋วย้ายแมพจากตัวเลือกตอนเข้า (ยังไม่ตรวจ) */
/** (G7.16) equipped = ของที่สวมที่บันทึกไว้ ใช้ตั้ง PlayerState.gear ก่อนผู้เล่นอื่นเห็นตัวละคร */
type FieldAuth = PlayerProgress & { clericTrial: boolean; assassinTrial: boolean; mageTrial: boolean; archerTrial: boolean; transferTicket: string | null; growth: EntryGrowth; equipped: EquippedItem[]; /** (G1.30) จุดยืนล่าสุดในแมพนี้ */ spot: Point | null; /** (G1.31) เลือดและมานาตอนออกจากแมพนี้ */ vitals: SavedVitals | null };

/** ข้อมูลของผู้เล่น 1 คนที่อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น */
/**
 * HP สูงสุด = HP ตามเลเวล × หัวใจเหล็ก (สวิตช์ค่าพลังปิด เท่าเดิม)
 * (G4.20 ทีม H) สวิตช์ UPCLASS_COMBAT_STATS เปิด: สูตร G4.20 (อาชีพ เลเวล VIT) · Mage ทดลองใช้แบบเดิมเสมอ
 */
function maxWarriorHp(level: number, seat: GrowthSeat) {
  return seatCombatStats(seat, level).maxHp;
}

interface KnifeStatus { spawn:number; until:number; rank:number }
import { pathSkill, archerIIPlayable } from "@upclass/shared/data/archer-ii.ts";
import * as Path from "./archer-ii.mjs";
export interface PlayerRuntime {
  venom?: Map<string, KnifeStatus>;
  shadows?: Map<string, KnifeStatus>;
  breathAt?: number;
  currentMove?: string;
  /** (G18.73 step 2) มอนที่ตีล่าสุดและนับว่ายังล็อกอยู่ถึงเมื่อไร (ผลฮิตของมอนตัวนั้นส่งถึงเสมอ) */
  aim?: { id: string; until: number };
  swordHits: number;
  sweeps: number;
  counters: number;
  guardEndedAt: number;
  rallyUntil: number;
  counterUntil: number;
  lastBreath: number;
  lastAttack: number;
  /** (G8.42) ครั้งล่าสุดที่ตี ดาเมจของเราโดนมอน หรือโดนมอนตี (รวมหลบได้) · เพิ่งเข้าแมพ = ยังไม่ได้สู้ */
  fightAt: number;
  /** (G11.57) ครั้งล่าสุดที่ตีโดนมอนหรือมอนตี (ไม่นับการประลองและการตีลม) · ใช้ตอนเริ่มประลอง */
  monsterAt?: number;
  burstNextAt?: number;
  brands: Map<string, {spawn:number; until:number}>;
  dewShots: number;
  pulse?: PulseSeries;
  markFocus?: MarkFocus;
  seeds: Map<string, {spawn:number; until:number}>;
  banners: Map<string, { pct: number; until: number }>;
  sessionId: string;
  playerId: string;
  state: PlayerState;
  move: Point;
  /** ท่าปัจจุบันจบเวลานี้ ก่อนหน้านั้นเริ่มท่าใหม่ไม่ได้ */
  actionEndsAt: number;
  comboIndex: number | null;
  comboEndsAt: number;
  skillReadyAt: Map<string, number>;
  /** คำขอที่กดก่อนท่าเดิมจบไม่เกิน inputBufferMs เริ่มทันทีที่ท่าเดิมจบ */
  buffered: AttackMessage | null;
  requests: RequestMemory;
  lastDamagedAt: number;
  /** (G3.7) ล้มแล้วเลือกลุกตรงนั้นหรือกลับเมือง (./death.ts) · รับช่วงตัวละครแล้วใช้ตัวเดิมต่อ */
  death: DeathSeat;
  regenCarry: number;
  reconnection: Deferred<Client> | null;
  /** บันทึกรางวัลต่อคิวทีละรายการ ค่าที่บันทึกจึงเรียงตามลำดับเสมอ */
  saves: Promise<unknown>;
  /** (ลูกทีม ก 13 ธ.ค.) Dash ดู rooms/dash.ts */
  dash: DashMotor;
  /** (ร้านยา) ใช้ของกลุ่มนี้ (cooldownGroup · รอบ 2: ยา HP ทุกขนาดใช้ร่วมกัน) ได้อีกเมื่อ (นาฬิกาเซิร์ฟเวอร์) · จองตอนรับคำขอ คืนเมื่อไม่สำเร็จ · อยู่ในห้องนี้เท่านั้น (ย้ายแมพ = เริ่มใหม่) */
  itemReadyAt: Map<string, number>;
  /** (ร้านยา) งานใช้ของต่อ requestId (ไม่เกิน USE_MEMORY) */
  itemUses: Map<string, Promise<UseDecision>>;
  /** (อุปกรณ์ขั้น B) งานสวม/ถอดต่อ requestId (equip และ unequip ใช้ชุดเดียว ไม่เกิน USE_MEMORY) */
  equips: Map<string, Promise<EquipDecision>>;
  /** (G7.16) อ่านกระเป๋าแล้วตั้ง state.gear ตามลำดับ ดู ./gear.ts · รับช่วงตัวละครแล้วใช้ตัวเดิมต่อ */
  gearReads: GearReads;
  /** (ลูกทีม ข 14 ธ.ค.) มานา Job EXP สเตตัส แต้มสกิล (ส่งให้เจ้าของคนเดียว) · ทีม ก แก้ค่าแล้วเรียก markDirty() */
  growth: GrowthSeat;
  /** (ลูกทีม ก 14 ธ.ค.) มานาที่ฟื้นไม่ถึง 1 ยกไปรอบหน้า */
  mpCarry: number;
  /** (G5.13 แชมป์) แทงเปิดทางที่กำลังพุ่ง · null = ไม่ได้พุ่ง */
  thrust: ThrustRun | null;
}

/** (G5.13) แทงเปิดทาง 1 ครั้ง: ทางพุ่งตัดสินตอนเริ่มท่า (หยุดที่กำแพงแล้ว) ตัวเคลื่อนตามเวลา โดนตัวที่ทางพุ่งผ่าน */
// Shared only by beats of one accepted cast. Collision retries never increment it.
class CastProgress {
  dewEvery = 0;
  pulse?: PulseShot;
  hunt?: MarkAttempt;
  emberTargets?: Set<string>;
  burst?: Point & {rank:number};
  contacts = 0;
  kills = 0;
  interrupted = false;
  constructor(readonly tier: number) {}
}

interface ThrustRun {
  cast: CastProgress;
  from: Point;
  angle: number;
  /** ระยะพุ่งจริง (ไม่เกิน beats[0].reach หยุดก่อนกำแพง) */
  limit: number;
  fromAt: number;
  toAt: number;
  actionId: string;
  move: MoveDef;
  baseDamage: number;
  /** ระยะตามแนวพุ่งที่ตรวจการโดนแล้ว */
  swept: number;
}

/** จังหวะโดนของผู้เล่นที่รอถึงเวลา */
interface PendingHit {
  soulSpell?: boolean; necroSource?:string;
  /** (G11.131) จังหวะ 3 ของคอมโบ Soul Binder: คมเคียวทมิฬ และวิญญาณจากบอสหรือคู่ประลอง */
  finish?: boolean;
  /** Original learned skill when a class reuses another move for damage calculation. */
  sourceSkillId?: string;
  pathTask?:()=>void;
  executeNight?:number;
  knife?: { victims:Map<string, number>; primary?:string; spawn?:number; bonus?:number; aim:Point };
  flight?: {
    origin:Point; to:Point; at:number; duration:number;
    wind?:{ previous:number; struck:Set<string> };
    pool?:Map<string,{next:number;count:number;spawn:number}>;
  };
  toxin?: KnifeStatus;
  assassinSpawn?: number;
  cast: CastProgress;
  /** (G2.17 + G3.14) ยิงลม: ไม่มีเป้า ลูกบินตรงไปทางเมาส์ โดนมอนตัวแรกที่บินผ่าน (./shot-path.ts) */
  air?: { flight?: AirFlight };
  mage?: MageFlight;
  volleyRank?: number;
  mage541?: { attack: TrialMageAttack; origin: Point; focus: Point; targetSpawn: number; pillar?: {center?:Point};
    line?: {origin?:Point; focus?:Point}; jumped?:Set<string>; dot?: boolean };
  windRank?: number;
  thornRank?: number;
  thornOrigin?: Point & {combo:boolean};
  seedRank?: number;
  seedOrigin?: Point;
  fireRank?: number;
  emberPct?: number;
  burstRank?: number;
  fireOrigin?: {x:number; y:number};
  storm?: { x:number; y:number; targets?: Map<string,number> };
  pierce?: PierceFlight;
  at: number;
  actionId: string;
  hitIndex: number;
  sessionId: string;
  move: MoveDef;
  beat: MoveBeat;
  /** (G6.87) แรงผลักที่หารด้วยตีไวแล้ว: ฟันถี่ขึ้นแต่ผลักรวมต่อวินาทีเท่าเดิม มอนจึงยังเข้าถึงตัว · ไม่มี = beat.push */
  push?: number;
  /** ตีปกติ: เป้าที่ล็อกไว้ */
  targetId?: string;
  /** สกิลกวาด: มุมที่ล็อกไว้ตอนเริ่มท่า */
  angle: number;
  /** (G5.13–G5.15) ดาเมจพื้นฐานตามระดับสกิลตอนเริ่มท่า · ไม่มี = beat.damage */
  baseDamage?: number;
}

const requestIdOf = (raw: unknown): string | undefined =>
  typeof raw === "object" && raw !== null && typeof (raw as { requestId?: unknown }).requestId === "string"
    ? (raw as { requestId: string }).requestId.slice(0, 64)
    : undefined;

/** (G18.69) ผู้เล่นในรูปที่ rooms/near-monsters.ts ใช้ */
const NOBODY_NEAR: readonly [string, PlayerState][] = [];
const nearPlayerOf = (rt: PlayerRuntime): NearPlayer => ({ sessionId: rt.sessionId, x: rt.state.x, y: rt.state.y, markTargetId: rt.state.markTargetId });

/** (G1.30 G1.31) สิ่งที่จดของคนในห้องนี้: จุดยืน เลือด มานา */
const spotOf = (rt: PlayerRuntime): SpotPlayer => ({ id: rt.playerId, x: rt.state.x, y: rt.state.y, hp: rt.state.hp, mp: rt.growth.mp });
function* spotsOf(all: Iterable<PlayerRuntime>): Iterable<SpotPlayer> {
  for (const rt of all) yield spotOf(rt);
}

import { clericField } from "./cleric-light.ts";
export class BaseFieldRoom extends Room<{ state: FieldState }> implements MonsterHost {
  override state = new FieldState();
  protected readonly fieldLayout: MapLayout = MEADOW_01;

  protected fieldConfig(): FieldRoomConfig {
    return currentFieldRoomConfig();
  }
  /** เวลาเซิร์ฟเวอร์ล่าสุดที่ห้องใช้ตัดสิน */
  now = 0;
  rng: Rng = Math.random;
  // (G3.12) protected ที่นี่และด้านล่าง: หุ่นวัดดาเมจในเมือง (../town/dummy-bout.ts) ใช้กติกาตีชุดนี้ทั้งชุด
  protected cfg: FieldRoomConfig = currentFieldRoomConfig();
  /** (G18.69) สวิตช์ nearMonsters เปิด: ใครได้รับมอนตัวไหน (rooms/near-monsters.ts) · ปิด = ไม่มี ทุกคนได้ครบเหมือนเดิม */
  private near?: NearMonsters;
  /** (G18.73) สวิตช์ UPCLASS_OWNER_FIELDS: ช่องส่วนตัวส่งเฉพาะเจ้าของ (rooms/own-fields.ts) · ปิด = ไม่ทำอะไร */
  private readonly own = new OwnFields();
  /** (G18.69) เวลาที่แต่ละคนขอจุดเกิดมอนล่าสุด (ลบตอนออกห้อง) */
  private readonly sitesAskedAt = new Map<string, number>();

  /** ขอบชนของแมพ (สมองมอนใช้ด้วย) */
  get collision(): CollisionWorld {
    return this.cfg.collision;
  }
  protected readonly runtimes = new Map<string, PlayerRuntime>();
  private readonly pinchedUntil=new WeakMap<PlayerRuntime,number>();
  private pinched(rt:PlayerRuntime){return this.now<(this.pinchedUntil.get(rt)??0);}
  private readonly monsterRoot=new WeakMap<PlayerRuntime,number>();
  private feetHeld(rt:PlayerRuntime){return this.now<(this.monsterRoot.get(rt)??0);}
  private readonly emberSlowReady=new WeakMap<PlayerRuntime,number>();
  private readonly emberPushReady=new WeakMap<PlayerRuntime,number>();
  private readonly knotReady=new WeakMap<PlayerRuntime,number>();
  private readonly prowPull=new WeakMap<PlayerRuntime,{id:string;until:number}>();
  private readonly hookReady = new WeakMap<PlayerRuntime,number>();
  private readonly grovePush = new WeakMap<PlayerRuntime,{hook?:number;pulse?:boolean;start:number;x:number;y:number;distance:number;ram?:boolean;fin?:boolean}>();
  private readonly pollenReady = {
    clapper:new WeakMap<PlayerRuntime,number>(),
    lotus:new WeakMap<PlayerRuntime,number>(),
    horn:new WeakMap<PlayerRuntime,number>(),
  };
  private readonly monsterSlow = new WeakMap<PlayerRuntime,{until:number;factor:number}>();
  private readonly fractured = new WeakMap<MonsterBrain, { spawn: number; until: number }>();
  protected readonly monsterBrains = new Map<string, MonsterBrain>();
  private pendingHits: PendingHit[] = [];
  private actionSeq = 0;
  /** (G9.92) นำหน้า actionId 4 ตัว: รหัสท่าไม่ซ้ำข้ามห้อง (ผู้เล่นวาร์ปไปมาได้หลายห้อง) */
  private readonly actionSalt = randomInt(36 ** 4).toString(36).padStart(4, "0");
  private nextLootSweepAt = 0;
  /** ของที่ห้องนี้สร้าง (ระบบของเป็นของทั้งเซิร์ฟเวอร์ จึงกรองเฉพาะของห้องนี้) */
  private readonly spawnedDrops = new Set<string>();
  private readonly visibleDrops = new Set<string>();
  /** จุดเชื่อมแมพ: เดินเข้าวงแล้วได้ตั๋วย้ายห้อง (ระบบของลูกทีม ข) */
  protected exits!: LinkWatcher;
  /** คำขอเก็บของที่ยังรอระบบบันทึก (ห้องถัดไปรอให้เสร็จก่อนโหลดกระเป๋า) */
  private readonly pickupWork = new PendingWork();
  /** งานบันทึกของผู้เล่นที่ออกไปแล้วแต่ยังไม่เสร็จ (ปิดห้องต้องรอ) */
  private readonly departing = new PendingWork();
  /** (G1.30) จดจุดยืนล่าสุด ดู ../world/last-spot.ts (สร้างใน onCreate: แมพของห้องมาจากคลาสลูก) */
  private spots!: SpotKeeper;
  /** (G11.2) ปาร์ตี้ (บริการกลาง ../party/) */
  private party?: PartyRoomHandle;

  /** (แชมป์ G11.4) ตะขอแชต · ต่อใน onCreate ถอดใน onDispose */
  private chat: ChatRoomHandle | undefined;
  /** (G9.77 แชมป์ ทีม G) ช่วงกันโดนตอนมาถึงแมพ ดู ./arrival-guard.ts */
  private readonly arrival = new ArrivalGuard();

  // (G9.77) ข้อความเล่นเกมจบช่วงกันโดนตอนมาถึง + ตัวรับ C2S.arrived (./arrival-guard.ts)
  override messages = guardArrivalMessages({
    archerPath:(client:Client,choice:unknown)=>{
      if (!archerIIPlayable) return;
      const rt=this.runtimes.get(client.sessionId);
      this.now=this.readClock();
      if(!rt?.state.archerTrial||this.duels.get(rt)||this.exits.isFrozen(rt.playerId,this.now)||this.pinched(rt))return;
      const ok=Path.choose(rt,choice,this.now);
      client.send("archerFx",{kind:"choice",ok,path:rt.state.archerPath});
    },
    // (G18.30) ปิดหน้าเกม: ซ่อนตัวแล้วตัดแบบหลุด ดู page-close.ts
    [C2S.closingPage]: (client: Client) => closePage(this, client.sessionId, this.runtimes.get(client.sessionId)?.state),
    [C2S.input]: (client: Client, msg: unknown) => this.handleInput(client, msg),
    [C2S.attack]: (client: Client, msg: unknown) => this.handleAttack(client, msg),
    [C2S.warp]: (client: Client, msg: unknown) => this.handleWarp(client, msg),
    [C2S.mageCancel]: (client: Client) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt || !rangedTrial(rt.state)) return;
      rt.buffered = null;
      resetMark(rt);
      this.cancelWindup(rt);
    },
    [C2S.pickup]: (client: Client, msg: unknown) => this.handlePickup(client, msg),
    [C2S.dash]: (client: Client, msg: unknown) => this.handleDash(client, msg),
    mailboxAction: (client: Client, msg: unknown) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt || rt.state.disconnected) return;
      try {
        const mayClaim = rt.state.hp > 0 && !this.exits.isFrozen(rt.playerId, this.readClock());
        const state = getServices().mailbox?.act(rt.playerId, msg, mayClaim);
        if (state) {
          client.send("mailboxState", state);
          if (state.result?.status === "claimed" || state.result?.status === "already-claimed") void this.sendInventory(this.holderOf(rt.playerId, client), rt.playerId);
        }
      } catch (error) {
        console.error("mailboxAction", error);
        this.reject(client, requestIdOf(msg), "save-error");
      }
    },
    boostAction: (client: Client, msg: unknown) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt || rt.state.disconnected || rt.state.hp <= 0 || this.exits.isFrozen(rt.playerId, this.readClock())) return;
      try {
        const state = getServices().boosts?.act(rt.playerId, client.sessionId, msg);
        if (state) {
          client.send("boostState", state);
          if (state.notice) void this.sendInventory(client, rt.playerId);
        }
      } catch (error) {
        console.error("boostAction",error);
        this.reject(client,requestIdOf(msg),"save-error");
      }
    },
    [C2S.useItem]: (client: Client, msg: unknown) => this.handleUseItem(client, msg),
    [C2S.revive]: (client: Client, msg: unknown) => this.handleRevive(client, msg),
    [C2S.rescue]: (client: Client, msg: unknown) => this.handleRescue(client, msg),
    // (อุปกรณ์ขั้น B) สวม/ถอดในทุ่งได้ · ล้มอยู่ = dead
    [FASHION_ACTION]: (client: Client,msg:unknown) => { const rt=this.runtimes.get(client.sessionId); if(rt && !this.exits.isFrozen(rt.playerId,this.readClock())) changeFashion(rt.state,rt.playerId,msg); },
    [C2S.equip]: (client: Client, msg: unknown) => this.handleEquip(client, msg, "equip"),
    [C2S.unequip]: (client: Client, msg: unknown) => this.handleEquip(client, msg, "unequip"),
    // (ร้านยา) ทุ่งไม่มีร้าน · มีตัวรับไว้ตอบปฏิเสธ (ห้องที่ไม่มีตัวรับข้อความจะตัดการเชื่อมต่อ)
    [C2S.buy]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    [C2S.brewPotion]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    [C2S.buyCart]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    // (คลัง N10) ทุ่งไม่มีเจ้าหน้าที่คลัง · ตอบปฏิเสธแบบเดียวกับร้าน
    [C2S.storageDeposit]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    [C2S.storageWithdraw]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    [C2S.storageAccountAccess]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    ["mainQuestAction"]: (client: Client, msg: unknown) => this.handleMainQuestAction(client,msg),
    [C2S.tutorialConfirm]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    // (ลูกทีม ข 14 ธ.ค.) ลงแต้มสเตตัส/สกิล
    [C2S.allocateStats]: (client: Client, msg: unknown) => this.handleGrowth("stats", client, msg),
    [C2S.changeJob]: (client: Client, msg: unknown) => this.handleClassChange(client,msg),
    [C2S.learnSkills]: (client: Client, msg: unknown) => this.handleGrowth("skills", client, msg),
    [C2S.resetSkills]: (client: Client, msg: unknown) => this.handleResetSkills(client, msg),
    // (แชมป์ 16 ธ.ค. G1.2) ตั้งชื่อตอนเข้าเกมครั้งแรก ทั้งเมืองและทุ่ง
    [C2S.chooseName]: (client: Client, msg: unknown) => this.handleName(client, msg),
    [C2S.remakeCharacter]: (client: Client, msg: unknown) => this.handleRemake(client, msg), // (G1.41)
    // (G18.69) จุดเกิดมอนทั้งแมพ: เครื่องผู้เล่นขอครั้งเดียวต่อห้อง · ตอบไม่ถี่กว่า 5 วินาทีต่อคน (กันขอซ้ำเพื่อดึงข้อมูลไม่หยุด)
    [C2S.monsterSites]: (client: Client) => {
      const last = this.sitesAskedAt.get(client.sessionId) ?? -Infinity;
      const now = this.readClock();
      if (now - last < 5000) return;
      this.sitesAskedAt.set(client.sessionId, now);
      client.send(S2C.monsterSitesResult, this.monsterSites());
    },
    // (G18.69) พื้นที่ล่าของ AUTO · สวิตช์ปิด = รับแล้วไม่ทำอะไร · มีผลแค่ว่าส่งมอนตัวไหน ไม่เปลี่ยนว่าตีอะไรได้
    [C2S.autoArea]: (client: Client, msg: unknown) => {
      const rt = this.runtimes.get(client.sessionId);
      if (rt && this.near) this.near.setAuto(nearPlayerOf(rt), msg, this.now);
    },
  }, (client, step) => {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    if (step === "play") this.arrival.end(rt);
    else this.arrival.arrived(rt, this.readClock());
  });

  // ---------- วงจรชีวิตห้อง ----------

  override onCreate() {
    // (G18.25) ใบรับรางวัลของห้องนี้ใช้อยู่จนห้องปิด: ตัวกวาดไม่ลบ
    roomOpened(this.roomId);
    this.chat = attachChatRoom(this);
    attachFeedbackRoom(this); // (G17.32) ปุ่มส่งความเห็น
    attachHotbarRoom(this); // (G2.26) จำแถบลัด
    const hands: Pick<BagRoomHooks, "busy" | "frozen" | "loading"> = {
      busy: (sid) => this.party?.busyWith(sid),
      frozen: (id) => this.exits.isFrozen(id, this.readClock()),
      loading: (sid) => { const rt = this.runtimes.get(sid); return !!rt && this.arrival.loading(rt, this.readClock()); },
    };
    attachBagRoom(this, { ...hands, room: this.fieldLayout.id, inventory: (id) => this.inventoryOf(id) }); // (G7.159 G7.161) จัดช่องและทิ้งของ
    attachOnlineCount(this);
    attachBattlePassRoom(this,{...hands,refreshBag:(client,id)=>void this.sendInventory(this.holderOf(id,client as Client),id)});
    attachMarketRoom(this, { // (G14.10) ตลาดโลก: ความถี่ เลเวลลงขาย ดวล แลก จอโหลด
      ...hands,
      refreshBag: (client, id) => void this.sendInventory(this.holderOf(id, client as Client), id),
      reject: (client, requestId, reason) => this.reject(client as Client, requestId, reason),
    });
    this.cfg = this.fieldConfig();
    attachMessageLimit(this, { limit: this.cfg.messageLimit, mapId: this.fieldLayout.id }); // (G18.74) ก่อนมีคนเข้า
    // (G18.69) สวิตช์เปิด: สถานะช่องเดียวกันแต่ monsters ส่งตามมุมมองของแต่ละคน · ต้องตั้งก่อนเขียนอะไรลงสถานะ
    if (this.cfg.nearMonsters) {
      this.state = new FieldStateNear();
      this.near = new NearMonsters(this.fieldLayout);
    }
    this.rng = this.cfg.random;
    this.now = this.readClock();
    this.exits = new LinkWatcher(this.fieldLayout.id, linkLayoutFor(this.fieldLayout.id) ?? this.fieldLayout);
    this.spots = new SpotKeeper(this.fieldLayout.id, "FieldRoom", (err) => saveFailed(this, "spot", err));
    this.state.mapId = this.fieldLayout.id;
    if(this.state.mapId===CRYSTAL_CAVERN.id && GEODE_OPEN){
      if(this.cfg.crystalMiniCalendar?.geode)this.mini=this.cfg.crystalMiniCalendar;
      else if(this.cfg.hourlyBoss!==false)this.mini=geodeFor(getServices());
    }
    if(this.state.mapId===AMBER_ROOT.id && COBRA_OPEN){
      if(this.cfg.amberMiniCalendar?.cobra)this.mini=this.cfg.amberMiniCalendar;
      else if(this.cfg.hourlyBoss!==false)this.mini=cobraFor(getServices());
    }
    if(this.state.mapId===WINDMILL_BLUFF.id && MARSHAL_OPEN){
      if(this.cfg.millMiniCalendar?.marshal)this.mini=this.cfg.millMiniCalendar;
      else if(this.cfg.hourlyBoss!==false)this.mini=marshalFor(getServices());
    }
    if(this.state.mapId===CARAVAN_CAMP.id && BELL_OPEN){
      if(this.cfg.campMiniCalendar?.bell)this.mini=this.cfg.campMiniCalendar;
      else if(this.cfg.hourlyBoss!==false)this.mini=bellFor(getServices());
    }
    if(this.state.mapId===WATCHTOWER.id){
      if(BASTION_TRIAL && this.cfg.towerMiniCalendar?.bastion)this.mini=this.cfg.towerMiniCalendar;
      else if(BASTION_OPEN && this.cfg.hourlyBoss!==false)this.mini=bastionFor(getServices());
      this.oak=this.cfg.watchtowerCalendar?.boar ? this.cfg.watchtowerCalendar : calendarFor(getServices(),false,false,true);
    }
    if(this.state.mapId===MEADOW_01.id){
      this.oak=calendarFor(getServices());
      if(this.cfg.meadowMiniCalendar?.dewdrop)this.mini=this.cfg.meadowMiniCalendar;
      else if(DEW_OPEN && this.cfg.hourlyBoss!==false)this.mini=dewdropFor(getServices());
    }
    if(this.state.mapId===FOREST_STAIRS.id){
      if(this.cfg.stairsMiniCalendar?.pine)this.mini=this.cfg.stairsMiniCalendar;
      else if(PINE_OPEN && this.cfg.hourlyBoss!==false)this.mini=twinpineFor(getServices());
    }
    if(QUEEN_OPEN && this.state.mapId===FOREST_STAIRS.id)this.oak=calendarFor(getServices(),false,true);
    if(this.state.mapId===HOLLOWWOOD_01.id){
      this.oak=calendarFor(getServices(),true);
      if(this.cfg.hollowMiniCalendar?.hornet)this.mini=this.cfg.hollowMiniCalendar;
      else if(WASP_OPEN && this.cfg.hourlyBoss!==false)this.mini=glasswingFor(getServices());
    }
    this.state.serverTime = this.now;
    // บ้านสไลม์อยู่ในเขตล่าฝั่งตะวันตกของลำธาร (HUNT_ZONE x 1840–4240) สุ่มด้วยตัวสุ่มของห้อง ทดสอบกำหนดเองได้ด้วย slimeSpawns
    // (G10.44) ชุดมอนตามช่วงเลเวลของเควสหลัก (G10.30) มาพร้อมเควสหลัก: ค่าเริ่ม = เปิดเมื่อมีบริการ mainQuest (สวิตช์ UPCLASS_TUTORIAL เปิด) และใช้นาฬิกาจริง
    // สวิตช์ปิด = ไม่มีบริการ mainQuest = มอนทุ่งของ main (สไลม์ใบไม้และ G6.3) เหมือนก่อนรวมบทสอน
    // (G6.2) ตัวเลือก ข (เลิกไล่แล้วเลือดเต็ม ไม่รับดาเมจตอนเดินกลับ เลิกไล่เมื่อเป้ายืนอีกฝั่งน้ำ) เฉพาะแผนที่ที่มีลำธาร (ทุ่งใบอ่อน)
    // แผนที่อื่นไม่มีลำธาร: ไม่ส่งค่า ข และไม่ส่งลำธาร มอนจึงทำเหมือนเดิมทุกอย่าง
    const { giveUp, stream } = streamRuleFor(this.fieldLayout.id, this.cfg.slimeGiveUpReset);
    if (this.fieldLayout.id === MEADOW_01.id && (this.cfg.questLevelBands ?? (!this.cfg.manualClock && getServices().mainQuest !== undefined))) {
      // (G6.76) ค่าเริ่ม: 32 จุดเควสหลัก + จุดเพิ่มทั่วทุ่ง (meadow-crowd.ts) เกิดใหม่ 4 วินาที ไม่โผล่ทับผู้เล่นหรือของบนพื้น
      // meadowCrowd: false = 32 จุดเดิม เกิดใหม่ 8 วินาทีแบบก่อน G6.76 (เทียบโหลดและทดสอบ)
      const crowd = this.cfg.meadowCrowd !== false;
      this.packsReturnTogether = crowd;
      // (G6.92) มอนเป็นกลุ่ม: ไม่เกิดทับเพื่อนในกลุ่มที่ยังมีชีวิตด้วย
      const clear = (p: { x: number; y: number }) => spawnClearOf(p, this.state.players.values(), this.state.drops.values(), aliveMonsters(this.monsterBrains.values()));
      for(const plan of crowd ? meadowCrowdPlans() : meadowVariants()){const home=nearestFree(this.cfg.collision,plan.home.x,plan.home.y,plan.def.bodyRadius);const brain=new MonsterBrain(plan.id,plan.def,home,this,giveUp,stream);if(crowd)brain.spawnClear=clear;this.monsterBrains.set(brain.id,brain);this.state.monsters.set(brain.id,brain.state);}
    }else{
    const homes = this.cfg.slimeSpawns ?? layoutSpawns(this.cfg.slimeCount, this.rng, this.cfg.collision, SLIME_LEAF);
    homes.forEach((spot, i) => {
      // จุดเกิดที่ตกในต้นไม้ หิน หรือน้ำ เลื่อนไปที่ว่างที่ใกล้ที่สุด เกิดใหม่ก็กลับมาที่จุดนี้
      const home = nearestFree(this.cfg.collision, spot.x, spot.y, SLIME_LEAF.bodyRadius);
      const brain = new MonsterBrain(`slime-${i + 1}`, SLIME_LEAF, home, this, giveUp, stream);
      this.monsterBrains.set(brain.id, brain);
      this.state.monsters.set(brain.id, brain.state);
    });
    // (G6.3 แชมป์ 15 ธ.ค.) มอนทุ่งใบอ่อน 5 ชนิด ชนิดละ 3 ตามจุดของ Codex · ห่างจุดเกิดผู้เล่นอย่างน้อย 402 ไม่ทับของกีดขวาง
    // (G6.78) แมพฟาร์ม (farm-crowd.ts): จุดเดิมของ Codex ตำแหน่งเดิม + จุดเพิ่ม เกิดใหม่ 4 วินาที ไม่โผล่ทับผู้เล่นหรือของบนพื้น (แบบ G6.76)
    // ค่ามอน (HP ดาเมจ EXP ของดรอป) เท่าเดิม เปลี่ยนแค่เวลาเกิดใหม่ · farmCrowd: false = แบบก่อน G6.78
    const farm = this.cfg.farmCrowd !== false && FARM_CROWD[this.fieldLayout.id] !== undefined;
    // (G6.83) จุดเดิมของ Codex ที่วางแล้วทับตัวอื่น ย้ายตาม FARM_CROWD[แมพ].moved (แมพฟาร์มเท่านั้น)
    // (G6.95) แมพที่จัดฝูงแล้ว: จุดเดิมทุกตัวย้ายเข้าฝูงตาม moved และเดินเล่นไม่เกิน FARM_PACK_WANDER (farmPackDef)
    const moved = farm ? FARM_CROWD[this.fieldLayout.id]!.moved ?? {} : {};
    const clearOfPlayers = (p: { x: number; y: number }) => spawnClearOf(p, this.state.players.values(), this.state.drops.values(), aliveMonsters(this.monsterBrains.values()));
    for (const plan of planYoungleaf(this.cfg.collision, this.cfg.playerSpawn, this.cfg.youngleafSites, this.cfg.youngleafMinDistance)) {
      const brain = new MonsterBrain(plan.id, farm ? farmPackDef(this.fieldLayout.id, plan.def) : plan.def, moved[plan.id] ?? plan.home, this, giveUp, stream);
      if (farm) brain.spawnClear = clearOfPlayers;
      this.monsterBrains.set(brain.id, brain);
      this.state.monsters.set(brain.id, brain.state);
    }
    // (G6.79) แมพที่ไม่มีมอนของ Codex (wild-crowd.ts): ยืมชนิดที่มีอยู่ ค่ามอนเท่าเดิม เกิดใหม่ 4 วินาที ไม่ทับผู้เล่นหรือของตก
    // farmCrowd: false = ไม่มีมอนแบบก่อน G6.79 · ห้องมีเฉพาะตอนสวิตช์แมพเปิด (app.ts)
    const wild = this.cfg.farmCrowd !== false ? wildCrowdPlans(this.fieldLayout.id) : [];
    this.packsReturnTogether = this.cfg.farmCrowd !== false && !!(farm ? FARM_CROWD[this.fieldLayout.id]!.packed : (WILD_CROWD[this.fieldLayout.id] ?? NATIVE_CROWD[this.fieldLayout.id])?.packed);
    for (const plan of farm ? farmCrowdPlans(this.fieldLayout.id) : wild) {
      const home = nearestFree(this.cfg.collision, plan.home.x, plan.home.y, plan.def.bodyRadius);
      const brain = new MonsterBrain(plan.id, plan.def, home, this, giveUp, stream);
      brain.spawnClear = clearOfPlayers;
      this.monsterBrains.set(brain.id, brain);
      this.state.monsters.set(brain.id, brain.state);
    }
    }
    // (G6.106) แมพที่จัดฝูงแล้ว: ทั้งฝูงกลับมาพร้อมกันหลังตายหมด · จุดห่างกันเดี่ยว ๆ (แมพที่ยังไม่จัดฝูง) เกิดใหม่เองตามเดิม
    if (this.packsReturnTogether) for (const pack of packsOf(this.monsterBrains.values())) if (pack.length > 1) for (const m of pack) m.packMates = pack;

    // (G6.93 G6.102) มอนช่วยกันสู้และเข้าตีก่อน ทุกแมพ · ทุ่งใบอ่อนเข้าตีก่อนแต่ไม่เรียกเพื่อน
    const packRule = this.cfg.monsterPack === undefined ? packRuleFor(this.fieldLayout.id) : this.cfg.monsterPack;
    if (packRule) {
      const pack = packSenseFor(packRule, linkLayoutFor(this.fieldLayout.id) ?? this.fieldLayout, this.cfg.collision, () => this.monsterBrains.values());
      for (const m of this.monsterBrains.values()) m.pack = pack;
    }
    // (G6.96) ผลัดกันตีผู้เล่นเลเวลต่ำ (ทุ่งใบอ่อน)
    const turnBands = this.cfg.attackTurns === undefined ? ATTACK_TURNS_BY_MAP[this.fieldLayout.id] : this.cfg.attackTurns;
    if (turnBands?.length) {
      const turns = turnSenseFor(turnBands, () => this.monsterBrains.values());
      for (const m of this.monsterBrains.values()) m.turns = turns;
    }
    // (G18.171) ข้อความที่รอบเดียวกันส่งให้คนเดียวกัน ออกไปด้วยการเขียนครั้งเดียว: ลำดับและเวลาเท่าเดิม
    this.autoBatchMessages = true;
    if (!this.cfg.manualClock) this.setFixedTimestep((ctx) => this.step(ctx.dtMs), 1000 / SERVER_TICK_MS);
    // (G11.2) รับข้อความ C2S.party* และลงทะเบียนห้องกับบริการปาร์ตี้ · มานาอยู่ใน GrowthSeat
    this.party = attachPartyRoom(this, { mpOf: (id) => this.mpOf(id), fightingOf: (id) => warpCalmLeft(this.runtimeByPlayerId(id)?.monsterAt ?? -Infinity, this.readClock()) > 0,
      restingOf: (id) => this.isResting(id) });
  }

  /** (G6.106) ห้องนี้ใช้กติกาฝูงกลับมาพร้อมกัน */
  private oak?:OakCalendar;
  private mini?:OakCalendar;
  private readonly bossAim=new BossAim();
  private bossHere(world?:OakCalendar){
    const m=world && this.monsterBrains.get(world.boss.type.typeId);
    return m instanceof OakBrain ? m : undefined;
  }
  private packsReturnTogether = false;

  /** ตรวจตัวเลือกและโหลดตัวละครก่อนให้ที่นั่ง ผลเก็บใน client.auth */
  override async onAuth(_client: Client, options: unknown): Promise<FieldAuth> {
    const check = checkJoinOptions(options);
    if (!check.ok) throw new ServerError(ErrorCode.AUTH_FAILED, check.reason);
    const { name } = check.value;
    const { playerKey, mageTrial, archerTrial, assassinTrial, clericTrial } = playtestIdentity(check.value.playerKey, options);
    // ตั๋วย้ายแมพ (ถ้ามี) ใช้ตอนเข้าห้อง · checkJoinOptions ไม่ส่งช่องนี้ต่อ
    const transferTicket = readTransferTicket(options);
    let progress = await getServices().save.loadOrCreatePlayer(playerKey, name);
    // ตัวละครเดียวอยู่ได้ห้องเดียว + ไม่มีตั๋วต้องเข้าแมพล่าสุด (ระบบของลูกทีม ข ใน ../world/entry.ts)
    const released = await admitToMap({ playerId: progress.playerId, mapId: this.fieldLayout.id, roomId: this.roomId, ticketId: transferTicket, now: this.readClock() });
    // ห้องเก่าเพิ่งปล่อยตัวละคร (บันทึกที่ค้างเสร็จแล้ว): อ่านค่าล่าสุดอีกครั้ง
    if (released) progress = await getServices().save.loadOrCreatePlayer(playerKey, name);
    // (G4.35) ตัวละครยังอยู่ในห้องนี้ (เปิดหน้าใหม่) = ไม่ตรวจคืนแต้ม ค่าในห้องคือค่าจริงและผ่านการตรวจตอนเข้ามาแล้ว
    const growth=await (this.runtimeByPlayerId(progress.playerId) ? loadGrowthFor(progress.playerId) : loadEntryGrowth(progress.playerId, progress.level, "FieldRoom")), job=noviceClassOf(growth.jobId);
    return { ...progress, clericTrial: noviceModeOn() ? job==="cleric" : !!clericTrial, assassinTrial: noviceModeOn() ? job==="assassin" : !!assassinTrial, mageTrial: noviceModeOn() ? (job==="mage"||job==="cleric") : mageTrial, archerTrial: noviceModeOn() ? job==="archer" : archerTrial, transferTicket, growth, equipped: await loadEquipped(getServices(), progress.playerId), spot: await loadLastSpot(progress.playerId, this.fieldLayout.id), vitals: await loadLastVitals(progress.playerId) };
  }

  override async onJoin(client: Client, options?: unknown) {
    const progress = client.auth as FieldAuth;
    this.now = this.readClock();
    // ตรวจซ้ำว่าตัวละครไม่ได้อยู่ห้องอื่น · จากบรรทัดนี้ถึง takeSeat ห้ามมี await
    assertNotElsewhere(progress.playerId, this.roomId);
    const existing = this.runtimeByPlayerId(progress.playerId);
    let rt: PlayerRuntime;
    if (existing) {
      // ตัวละครเดียวกันเล่นสองที่พร้อมกันไม่ได้ เพราะ EXP จะคำนวณจากค่าเก่าแล้วทับกัน: ในห้องมีตัวละครนี้ตัวเดียวเสมอ
      // หลุดแล้วเปิดหน้าเกมใหม่ (ไม่มีรหัสต่อใหม่) ภายในเวลารอ: รับสถานะเดิมมาทั้งหมด
      // (G18.26 แชมป์) หน้าเก่ายังต่ออยู่ (ลืมแท็บ อีกเครื่อง เบราว์เซอร์ค้างซ็อกเก็ต): หน้าใหม่รับช่วงแบบเดียวกัน
      // ไม่โหลดจากบันทึกใหม่ (ตัวละครในหน่วยความจำเล่นต่อ) แล้วตัดหน้าเก่าด้วย CLOSE_CODE_MOVED ทางเดียวกับ releasePlayer (หน้าเก่าไม่ต่อใหม่เอง)
      const live = existing.state.disconnected ? undefined : this.clients.getById(existing.sessionId);
      rt = this.takeOver(existing, client.sessionId);
      backWhileDown(rt, this.now); // (G3.7) เปิดหน้าใหม่ตอนล้มอยู่ = ไปเมือง
      live?.leave(CLOSE_CODE_MOVED);
    } else {
      rt = this.createRuntime(client.sessionId, progress);
      this.placeByTicket(rt.state, progress.transferTicket);
    }
    this.runtimes.set(rt.sessionId, rt);
    rt.state.guild = guildNameOf(rt.playerId); // (G11.85) ก่อนสถานะแรก
    this.state.players.set(rt.sessionId, rt.state);
    // (G18.69) มุมมองของคนนี้พร้อมมอนใกล้ตัว ก่อนห้องส่งสถานะแรก (ส่งหลัง onJoin จบ)
    if (this.near) client.view = this.near.join(nearPlayerOf(rt), this.nearList());
    // (G18.73) ช่องส่วนตัวของตัวเองอยู่ในมุมมองก่อนสถานะแรก (ใช้มุมมองมอนใกล้ตัวถ้ามี)
    this.own.show(client, rt.state);
    // (G9.77) ที่นั่งใหม่ทุกแบบ (ตั๋ว ส่งต่อ เข้าเกม เปิดหน้าใหม่) ไม่ถูกมอนเลือกจนกว่าจะเริ่มเล่น · ต่อใหม่ที่นั่งเดิม (onReconnect) ไม่เริ่มใหม่
    // (G17.77) รีเฟรชเพราะอัปเดตแต่ผู้เล่นยังไม่กลับมา: ไม่มีเวลาหมดจนกดอ่าน
    this.arrival.start(rt, this.now, wantsRest(options) ? ARRIVAL_REST_MS : this.cfg.arrivalGuardMs);
    this.takeSeat(rt.playerId);
    if (!existing) this.exits.arm(rt.playerId, rt.state);
    sendGrowth(client, rt.growth, rt.state.level);
    const boosts = getServices().boosts;
    if (boosts) client.send("boostState", boosts.join(rt.playerId, client.sessionId));
    const mailbox = getServices().mailbox;
    if (mailbox) client.send("mailboxState", mailbox.summary(rt.playerId));
    if (getServices().market) client.send("marketState", getServices().market!.act(rt.playerId, { action: "list" }));
    sendBattlePass(client,rt.playerId);
    sendOnline(client);
    await this.sendInventory(client, rt.playerId);
    this.resendTransfer(client, rt);
    await sendHotbar(client, rt.playerId); // (G2.26)
    await sendVisitedMaps(client, rt.playerId, this.fieldLayout.id);
    await sendQuestSnapshot(client, rt.playerId, "FieldRoom", this.fieldLayout.id);
    await sendNameRequired(client, rt.playerId, "FieldRoom");
    this.spawnTutorialJelly(rt,await getServices().tutorial?.pendingLoot(rt.playerId));
    if (!existing) await this.spots.arrive(spotOf(rt));
  }

  override onDrop(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    void this.spots.save(spotOf(rt)); // (G1.30)
    resetMark(rt);
    delete rt.pulse;
    getServices().boosts?.pause(rt.playerId, rt.sessionId);
    rt.state.disconnected = true;
    rt.move = { x: 0, y: 0 };
    rt.buffered = null;
    for (const m of this.monsterBrains.values()) m.forget(rt.sessionId);
    const reconnection = this.allowReconnection(client, this.cfg.reconnectWindowSeconds);
    // ห้องกำลังปิด (เช่นปิดเซิร์ฟเวอร์ขณะยังมีคนอยู่): Colyseus คืน promise ที่ล้มทันที แล้วเรียก onLeave ให้เอง
    // ต้องรับการล้มไว้ ไม่อย่างนั้นเป็น unhandled rejection · ส่วนหมดเวลารอปกติ Colyseus ดักเองและเรียก onLeave เหมือนเดิม
    reconnection.catch(() => {});
    rt.reconnection = reconnection;
  }

  override async onReconnect(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    rt.state.disconnected = false;
    rt.state.pageClosed = false;
    rt.reconnection = null;
    if (this.cfg.arrivalGuardMs > 0) this.arrival.back(rt, this.readClock()); // (G1.31) ต่อกลับมาแล้วมีเวลาตั้งตัว
    // (G3.7) ล้มอยู่ = เลือกต่อในเวลาที่เหลือ (townAt เดิม) · เลยเวลาแล้ว = รอบถัดไปพาไปเมือง
    this.keepOutOfObstacles(rt.state);
    if (this.near) {
      this.near.refresh(nearPlayerOf(rt), this.nearList());
      const view = this.near.viewOf(rt.sessionId);
      if (view) client.view = view;
    }
    // (G18.73) Client ใหม่ของการต่อใหม่ไม่มีมุมมองติดมา: ใส่ตัวเองกลับ (ได้ในสถานะแรกหรือ patch ถัดไป)
    this.own.show(client, rt.state);
    sendGrowth(client, rt.growth, rt.state.level);
    const boosts = getServices().boosts;
    if (boosts) client.send("boostState", boosts.join(rt.playerId, client.sessionId));
    const mailbox = getServices().mailbox;
    if (mailbox) client.send("mailboxState", mailbox.summary(rt.playerId));
    if (getServices().market) client.send("marketState", getServices().market!.act(rt.playerId, { action: "list" }));
    sendBattlePass(client,rt.playerId);
    sendOnline(client);
    await this.sendInventory(client, rt.playerId);
    this.resendTransfer(client, rt);
    await sendHotbar(client, rt.playerId); // (G2.26)
    await sendVisitedMaps(client, rt.playerId, this.fieldLayout.id);
    await sendQuestSnapshot(client, rt.playerId, "FieldRoom", this.fieldLayout.id);
    await sendNameRequired(client, rt.playerId, "FieldRoom");
    this.spawnTutorialJelly(rt,await getServices().tutorial?.pendingLoot(rt.playerId));
  }

  /** ออกเอง หรือหลุดแล้วไม่กลับภายในเวลารอ: นำตัวละครออกจากห้อง (ความคืบหน้าบันทึกไว้แล้ว) */
  override onLeave(client: Client) {
    // (G18.69) ทิ้งมุมมองและพื้นที่ AUTO ก่อน (หน้าเก่าที่ถูกแทนไม่มีตัวละครในห้องแล้ว)
    this.near?.leave(client.sessionId);
    this.own.leave(client.sessionId);
    this.sitesAskedAt.delete(client.sessionId);
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    leaveWhileDown(this.deathHost, rt); // (G3.7) ก่อนลืมตั๋ว
    this.exits.forget(rt.playerId);
    this.removeRuntime(rt);
    getPresence().stand(rt.playerId, this.roomId, this.departing.track(rt.playerId, this.settleLeaving(rt)));
  }

  /**
   * ปิดห้อง (รวมปิดเซิร์ฟเวอร์): รองานบันทึกที่ค้างของทุกคนก่อน (EXP และของที่เก็บ) เซิร์ฟเวอร์จึงปิดไฟล์บันทึกหลังงานเสร็จ
   * ตอนนี้ทุกคนผ่าน onLeave แล้ว (ห้องกำลังปิด Colyseus ไม่รอต่อใหม่) งานทั้งหมดจึงอยู่ใน departing
   */
  override async onDispose() {
    if(this.oak?.owner===this.roomId)delete this.oak.owner;
    if(this.mini?.owner===this.roomId)delete this.mini.owner;
    this.chat?.detach();
    this.party?.detach();
    getPresence().standRoom(this.roomId);
    await waitAtMost(this.departing.all(), SETTLE_WAIT_MS, `[FieldRoom ${this.roomId}] ปิดห้อง`);
    // (G18.25) งานบันทึกของห้องจบแล้ว: ใบรับรางวัลมอนของห้องนี้ลบได้หลังเวลารอ
    roomClosed(this.roomId);
  }

  /** (G11.12) มานาของผู้เล่นในห้องนี้ ให้กรอบปาร์ตี้ */
  private mpOf(playerId: string): { mp: number; maxMp: number } | undefined {
    const rt = this.runtimeByPlayerId(playerId);
    return rt ? { mp: rt.growth.mp, maxMp: rt.growth.maxMp } : undefined;
  }

  /** ทดสอบเท่านั้น: เดินเวลาทีละ SERVER_TICK_MS เมื่อตั้ง manualClock */
  advance(ms: number) {
    const clock = this.cfg.manualClock;
    if (!clock) throw new Error("advance() ใช้ได้เมื่อตั้ง manualClock เท่านั้น");
    const steps = Math.max(1, Math.round(ms / SERVER_TICK_MS));
    for (let i = 0; i < steps; i++) {
      clock.t += SERVER_TICK_MS;
      this.step(SERVER_TICK_MS);
    }
  }

  /** ทดสอบเท่านั้น: รอให้การบันทึกรางวัลที่ค้างของผู้เล่นทุกคนเสร็จ */
  async settleSaves() {
    await Promise.all([...this.runtimes.values()].map((rt) => rt.saves));
  }

  monster(id: string): MonsterBrain | undefined {
    return this.monsterBrains.get(id);
  }

  // ---------- ผู้เล่นเข้า ออก และรับช่วงตัวละคร ----------

  private readClock(): number {
    return this.cfg.manualClock ? this.cfg.manualClock.t : Date.now();
  }

  /** จุดเกิดและจุดฟื้นของผู้เล่น: สุ่มรอบจุดเกิด แล้วเลื่อนออกจากของกีดขวางไปที่ว่างที่ใกล้ที่สุด */
  private spawnPoint(): Point {
    const { playerSpawn: s, playerSpawnJitter: j } = this.cfg;
    const x = clamp(s.x + randomBetween(this.rng, -j, j), 0, this.fieldLayout.width);
    const y = clamp(s.y + randomBetween(this.rng, -j, j), 0, this.fieldLayout.height);
    return nearestFree(this.cfg.collision, x, y, PLAYER.bodyRadius);
  }

  /**
   * กันพลาดตอนกลับเข้าเกม (ต่อใหม่ หรือเปิดหน้าใหม่รับช่วงตัวละคร): ตำแหน่งในหน่วยความจำทับของ ให้ย้ายไปที่ว่างที่ใกล้สุด
   * ปกติไม่เกิด เพราะการเดินทุกทางผ่าน moveBodyNoSink · เข้าใหม่ใช้จุดที่บันทึกไว้ผ่าน standAt (../world/last-spot.ts)
   */
  private keepOutOfObstacles(p: PlayerState) {
    if (!isBlocked(this.cfg.collision, p.x, p.y, PLAYER.bodyRadius)) return;
    const at = nearestFree(this.cfg.collision, p.x, p.y, PLAYER.bodyRadius);
    p.x = at.x;
    p.y = at.y;
  }

  private createRuntime(sessionId: string, progress: FieldAuth): PlayerRuntime {
    const st = new PlayerState();
    st.starterOutfit = noviceModeOn();
    st.novice = st.starterOutfit && noviceClassOf(progress.growth.jobId) === "novice";
    st.mageTrial = progress.mageTrial;
    st.archerTrial = progress.archerTrial;
    st.assassinTrial = progress.assassinTrial;
    st.soulBinder = progress.growth.jobId === "soul-binder";
    st.clericTrial = progress.clericTrial;
    st.jobLevel = progress.growth.jobLevel;
    st.appearance = progress.appearance ?? "";
    syncGear(st.gear, progress.equipped, equipmentClassOf(st), st.forgeLevels);
    st.id = progress.playerId;
    loadFashion(st, progress.playerId);
    st.name = progress.name;
    st.level = progress.level;
    st.exp = progress.exp;
    st.expToNext = expToNextLevel(progress.level);
    const growth = new GrowthSeat(progress.growth, progress.level);
    growth.configureTrial(rangedTrial(progress),progress.archerTrial,progress.assassinTrial,progress.clericTrial);
    syncGearBonus(st, growth, true);

    st.sightRank = growth.sightRank;
    st.maxHp = maxWarriorHp(progress.level, growth);
    st.hp = st.maxHp;
    if (progress.vitals) {
      // (G1.31 G4.62) เลือดและมานาเท่าตอนออกจากแมพก่อน (เปลี่ยนแมพไม่เติมให้) · ไม่เคยเข้ามาแบบล้มอยู่
      st.hp = clamp(progress.vitals.hp, 1, st.maxHp);
      growth.refreshNoviceMp(progress.level);
      growth.mp = clamp(progress.vitals.mp, 0, growth.maxMp);
    }
    // (G1.30) เข้าเกมใหม่: ยืนที่เดิม · มีตั๋วที่ใช้ได้ placeByTicket ย้ายไปจุดมาถึงทีหลัง
    const at = progress.spot ? standAt(this.cfg.collision, progress.spot, linkLayoutFor(this.fieldLayout.id) ?? this.fieldLayout) : this.spawnPoint();
    st.x = at.x;
    st.y = at.y;
    return {
      sessionId,
      playerId: progress.playerId,
      state: st,
      move: { x: 0, y: 0 },
      actionEndsAt: 0,
      comboIndex: null,
      comboEndsAt: 0,
      skillReadyAt: new Map(),
      buffered: null,
      requests: new RequestMemory(),
      lastDamagedAt: 0,
      death: new DeathSeat(),
      regenCarry: 0,
      swordHits: 0, sweeps: 0, counters: 0, guardEndedAt: -Infinity, rallyUntil: 0, counterUntil: 0, lastBreath: this.now, lastAttack: this.now, fightAt: -Infinity, banners: new Map(), brands: new Map(), seeds: new Map(), dewShots: 0,
      reconnection: null,
      saves: Promise.resolve(),
      dash: new DashMotor(this.cfg.dash),
      itemReadyAt: new Map(),
      itemUses: new Map(),
      equips: new Map(),
      gearReads: new GearReads(),
      growth,
      mpCarry: 0,
      thrust: null,

    };
  }

  private takeOver(old: PlayerRuntime, sessionId: string): PlayerRuntime {
    const st = new PlayerState();
    resetMark(old);
    delete old.pulse;
    const o = old.state;
    st.id = o.id;
    st.name = o.name;
    st.appearance = o.appearance;
    st.x = o.x;
    st.y = o.y;
    st.mageTrial = o.mageTrial;
    st.novice = o.novice;
    st.starterOutfit = o.starterOutfit;
    st.archerTrial = o.archerTrial;
    st.assassinTrial = o.assassinTrial;
    st.soulBinder = o.soulBinder;
    st.clericTrial = o.clericTrial;
    st.sightRank = old.growth.sightRank;
    st.facing = o.facing;
    st.hp = o.hp;
    st.maxHp = o.maxHp;
    st.level = o.level;
    st.exp = o.exp;
    st.expToNext = o.expToNext;
    // ล้มอยู่หรือกำลังลุก: เปิดหน้าใหม่แล้วต้องเห็นท่าเดิมต่อ ไม่เริ่มนับใหม่
    st.downAt = o.downAt;
    st.townAt = o.townAt;
    st.upAt = o.upAt;
    st.rescueBy = o.rescueBy;
    st.rescueUntil = o.rescueUntil;
    // (ลูกทีม ก) เปิดหน้าใหม่แล้วคูลดาวน์ Dash ไม่เริ่มนับใหม่
    st.dashUntil = o.dashUntil;
    st.dashReadyAt = o.dashReadyAt;
    // (G5.114) บัฟ โล่ และคูลดาวน์ที่อยู่ในสถานะ เดินต่อเหมือนเดิม
    st.wingUntil = o.wingUntil;
    st.wingReadyAt = o.wingReadyAt;
    st.wingRank = o.wingRank;
    st.burstUntil = o.burstUntil;
    st.burstReadyAt = o.burstReadyAt;
    st.burstRank = o.burstRank;
    st.rootShield = o.rootShield;
    st.rootShieldUntil = o.rootShieldUntil;
    st.rootsReadyAt = o.rootsReadyAt;
    st.guardUntil = o.guardUntil;
    st.guardDefPct = o.guardDefPct;
    st.paceUntil = o.paceUntil;
    st.rallyShield = o.rallyShield;
    st.jobLevel = o.jobLevel;
    copyGear(o, st);
    this.keepOutOfObstacles(st);
    const pending = old.reconnection;
    this.removeRuntime(old);
    // ปิดที่นั่งรอต่อใหม่ของตัวเก่า ห้องจะเรียก onLeave ของตัวเก่า ซึ่งไม่มีอะไรให้ลบแล้ว
    pending?.reject(new Error("taken-over"));
    return { ...old, sessionId, state: st, move: { x: 0, y: 0 }, buffered: null, reconnection: null };
  }

  private removeRuntime(rt: PlayerRuntime) {
    this.runtimes.delete(rt.sessionId);
    getServices().boosts?.pause(rt.playerId, rt.sessionId);
    this.state.players.delete(rt.sessionId);
    this.pendingHits = this.pendingHits.filter((h) => h.sessionId !== rt.sessionId);
    for (const m of this.monsterBrains.values()) m.forget(rt.sessionId);
  }

  private runtimeByPlayerId(playerId: string): PlayerRuntime | undefined {
    for (const rt of this.runtimes.values()) if (rt.playerId === playerId) return rt;
    return undefined;
  }

  /**
   * (G7.16) กระเป๋าที่จะส่งให้เจ้าของ + ตั้ง PlayerState.gear ให้ทุกคนเห็นตาม equipped ล่าสุด
   * ตัวละครออกจากห้องแล้ว = อ่านอย่างเดียว
   */
  private inventoryOf(playerId: string): Promise<InventorySnapshot> {
    const rt = this.runtimeByPlayerId(playerId);
    if (!rt) return inventorySnapshot(getServices(), playerId);
    return rt.gearReads.snapshot(getServices(), playerId, () => this.runtimeByPlayerId(playerId)?.state).then(inventory => {
      const current = this.runtimeByPlayerId(playerId);
      if (current?.pulse && current.pulse.bow !== current.state.gear.get("left-hand")) delete current.pulse;
      if (current?.markFocus && current.markFocus.bow !== current.state.gear.get("left-hand")) resetMark(current);
      if (current) syncGearBonus(current.state, current.growth);
      return inventory;
    });
  }

  /** (แชมป์ 16 ธ.ค. G1.2) C2S.chooseName · สำเร็จแล้วเปลี่ยนชื่อบนหัวทันที (ตัวละครที่ยังอยู่ในห้อง) */
  private handleName(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const playerId = rt.playerId;
    void handleChooseName(client, raw, playerId, {
      reject: (requestId, reason) => this.reject(client, requestId, reason),
      applyName: (name, appearance) => {
        const now = this.runtimeByPlayerId(playerId);
        if (now) {
          now.state.name = name;
          now.state.appearance = appearance ?? "";
        }
      },
    }, "FieldRoom");
  }

  /** (G1.41) C2S.remakeCharacter · การ์ดเปลี่ยนชื่อและสีผม (naming/remake-messages.ts) */
  private handleRemake(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const { playerId } = rt;
    void handleRemakeCharacter(client, raw, playerId, {
      blocked: () => {
        const busy = this.party?.busyWith(rt.sessionId);
        return this.exits.isFrozen(playerId, this.readClock()) ? "transferring" : rt.state.hp <= 0 ? "dead"
          : busy ? (busy === "duel" ? "duel" : "trading") : warpCalmLeft(rt.fightAt, this.readClock()) > 0 ? "fighting" : undefined;
      },
      reject: (requestId, reason) => this.reject(client, requestId, reason),
      state: () => this.runtimeByPlayerId(playerId)?.state,
      refreshBag: () => this.sendInventory(this.holderOf(playerId, client), playerId),
    }, "FieldRoom");
  }

  private async sendInventory(client: Client, playerId: string) {
    try {
      client.send(S2C.inventory, await this.inventoryOf(playerId));
    } catch (err) {
      console.error("[FieldRoom] อ่านกระเป๋าไม่สำเร็จ", err);
    }
  }

  /**
   * (G18.26 แชมป์) หน้าที่ถือตัวละครนี้อยู่ตอนนี้: ระหว่างรอบันทึก หน้าที่ขอไว้อาจถูกหน้าใหม่รับช่วงไปแล้ว
   * กระเป๋าหลังงานเสร็จจึงส่งให้หน้าปัจจุบัน (ผลของคำขอยังส่งให้หน้าที่ขอ) · ตัวละครไม่อยู่ห้องนี้แล้วหรือหลุดอยู่ = หน้าที่ขอ
   */
  private holderOf(playerId: string, asked: Client): Client {
    const rt = this.runtimeByPlayerId(playerId);
    return (rt && this.clients.getById(rt.sessionId)) ?? asked;
  }

  private sendToPlayer(playerId: string, type: string, payload: unknown) {
    const rt = this.runtimeByPlayerId(playerId);
    if (!rt || rt.state.disconnected) return;
    this.clients.getById(rt.sessionId)?.send(type, payload);
  }

  private reject(client: Client, requestId: string | undefined, reason: AttackRejectReason | string) {
    const event: RejectedEvent = { reason };
    if (requestId !== undefined) event.requestId = requestId;
    client.send(S2C.rejected, event);
  }

  // ---------- ข้อความจากเครื่องผู้เล่น ----------

  private handleInput(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    const msg = parseInput(raw);
    // เก็บทิศไว้แม้ตายอยู่ ฟื้นแล้วเดินต่อได้ทันทีถ้ายังกดค้าง (เครื่องผู้เล่นส่งเฉพาะตอนทิศเปลี่ยน)
    if (!rt || !msg || rt.state.disconnected) return;
    rt.move = { x: msg.moveX, y: msg.moveY };
  }

  private cancelWindup(rt: PlayerRuntime) {
    const cancelled = new Set<CastProgress>();
    this.pendingHits = this.pendingHits.filter(h => {
      if (h.pathTask || h.sessionId !== rt.sessionId || h.toxin || h.flight || h.mage?.shot || h.air?.flight || h.mage541?.pillar?.center || h.mage541?.line?.origin || h.mage541?.jumped) return true;
      if (h.cast.hunt) cancelled.add(h.cast);
      return false;
    });
    for (const cast of cancelled) {
      if (!this.pendingHits.some(h => h.cast === cast)) missMark(rt,cast);
    }
  }

  protected duelOf(sid:string): DuelSeat | undefined { return this.party?.duelOf(sid); }
  /**
   * (G5.209 เจ้าของสั่ง 1 ม.ค. 2027) คนที่รับบัฟหรือฮีลของ rt ได้: ตัวเองก่อนเสมอ แล้วเพื่อนในปาร์ตี้ที่ยังยืนอยู่ในห้องนี้ ใกล้ center และไม่มีของบัง
   * (G11.97) กำลังประลอง: ช่วยได้เฉพาะตัวเอง และคนนอกช่วยคนที่ประลองอยู่ไม่ได้
   */
  protected partyNear(rt: PlayerRuntime, center: { x: number; y: number }, reach: number): PlayerRuntime[] {
    const eligible = this.duelOf(rt.sessionId) ? [] : this.party?.killPartyOf()(rt.playerId)?.eligible ?? [];
    return [rt, ...[...this.runtimes.values()].filter((t) => t !== rt && eligible.includes(t.playerId) && !this.duelOf(t.sessionId))].filter((t) =>
      this.runtimes.get(t.sessionId) === t && t.state.hp > 0 && !t.state.disconnected &&
      distance(center, t.state) <= reach && lineOfSight(this.cfg.sight, center, t.state));
  }
  protected duelist(sid:string):PlayerRuntime | undefined { return this.runtimes.get(sid); }
  /** (G11.97) ห้องที่ถือโล่และบัฟของผู้เล่นคนนี้ · ในเมืองแต่ละคนมีสนามของตัวเอง (dummy-bout.ts) */
  protected keeperOf(_sid:string):BaseFieldRoom { return this; }
  private readonly duels = new WeakMap<PlayerRuntime, DuelSeat>();
  private readonly rivals = new WeakMap<DuelSeat, DuelTarget>();
  private readonly noTargets = new Map<string,MonsterBrain>();

  /** Invalidate delayed hits, movement and queued inputs on both boundaries. */
  protected syncDuel(rt:PlayerRuntime) {
    const d=this.duelOf(rt.sessionId);
    const previous=this.duels.get(rt);
    if(previous!==d){
      this.pendingHits=this.pendingHits.filter(h=>h.sessionId!==rt.sessionId);
      rt.buffered=null;
      rt.thrust=null;
      rt.dash.stop(rt.state,this.now);
      rt.seeds.clear();
      rt.brands.clear();
      rt.venom?.clear();
      rt.shadows?.clear();
      if(d) this.duels.set(rt,d);
      else this.duels.delete(rt);
      if(rt.state.soulBinder)soul.duel(rt,!!d);
    }
    return d;
  }

  /** (G6.230) สกิล Soul Binder ตั้งรหัสท่าเอง: จดบอสที่เล็งก่อนเลือกเป้า แล้วคืนรหัสบอสตัวนั้น */
  protected aimSoul(rt:PlayerRuntime,msg:AttackMessage,actionId:string):string|undefined {
    for(const boss of [this.bossHere(this.oak),this.bossHere(this.mini)])this.bossAim.start(actionId,rt.playerId,rt.state,msg,boss,this.now);
    return this.bossAim["aims"].get(actionId)?.bossId;
  }

  private targets(rt:PlayerRuntime) {
    const d=this.duels.get(rt);
    if(!d) return this.bossAim.foes(this.monsterBrains,this.bossHere(this.oak),rt.playerId,this.bossHere(this.mini));
    const foe=this.duelist(d.rival.sid);
    const other=this.duelOf(d.rival.sid);
    if(!foe || foe.state.disconnected || rt.state.disconnected || !other || other.state!==d.state ||
      !d.ready(this.now) || !d.inside(foe.state) || !d.inside(rt.state)) return this.noTargets;
    let target=this.rivals.get(d);
    if(!target){
      target=new DuelTarget(this,foe,other);
      this.rivals.set(d,target);
    }
    return target.follow();
  }

  private handleAttack(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    this.now = this.readClock();
    const duel = this.syncDuel(rt);
    if (this.pinched(rt) || duel && (!duel.ready(this.now) || duel.stunUntil>this.now))
      return this.reject(client,requestIdOf(raw),"busy");
    let msg = parseAttack(raw);
    if (!msg) return this.reject(client, requestIdOf(raw), "bad-request");
    // requestId เดิมไม่ทำซ้ำ ไม่ตอบซ้ำ (ส่งซ้ำเพราะเน็ตไม่ดีแล้วต้องไม่ได้ตีสองครั้ง)
    if (!rt.requests.remember(msg.requestId)) return;
    if (rt.state.hp <= 0) return this.reject(client, msg.requestId, "dead");
    // ฟื้นแล้วกำลังเล่นท่าลุก PLAYER.getUpMs
    if (this.isGettingUp(rt.state)) return this.reject(client, msg.requestId, "getting-up");
    // ได้ตั๋วย้ายแมพแล้ว: ยืนรอเปลี่ยนห้อง ตีไม่ได้
    if (this.exits.isFrozen(rt.playerId, this.now)) return this.reject(client, msg.requestId, REJECT_TRANSFERRING);
    this.pulls.stop(rt.playerId, "acted"); // (G3.18) ตีหรือใช้สกิล = เลิกดึงเพื่อน
    this.surveys.stop(rt.playerId, "survey-acted"); // (G10.87)
    // (G5.81 แชมป์ ทีม H) Novice ใช้ได้เฉพาะสกิล Novice: สกิลอาชีพ = class-locked · ฟันฉับ/โล่ผลักเล่นท่าดาบกวาด/กระแทกโล่เดิม
    // (ระดับ มานา ดาเมจ คิดจากสกิล Novice ผ่าน skillRank skillCost) · พักหายใจลึก = ฟื้นเลือดทันที
    if (rt.state.soulBinder && msg.kind !== "basic") {
      if (msg.kind!=="skill" || !handsAllowCast(rt.state,rt.state.gear))return this.reject(client,msg.requestId,"class-locked");
      const reason=soul.cast(this,rt,msg);
      if(reason)this.reject(client,msg.requestId,reason);
      return;
    }
    if (advancedDagger(msg.skillId)) return this.reject(client,msg.requestId,"not-learned");
    const nextPath = msg.kind==="skill" && rt.state.archerTrial ? pathSkill(rt.state.archerPath,msg.skillId) : undefined;
    if (Path.advanced(msg.skillId) && (!nextPath || duel || !handsAllowCast(rt.state,rt.state.gear)))
      return this.reject(client,msg.requestId,"not-learned");
    if(nextPath?.type==="buff"){
      if(!canShootAir(rt.state,this.now))return this.reject(client,msg.requestId,"busy");
      if((rt.skillReadyAt.get(nextPath.id)??0)>this.now)return this.reject(client,msg.requestId,"cooldown");
      if(!this.spendMp(rt,nextPath.id))return this.reject(client,msg.requestId,REJECT_NO_MP);
      rt.skillReadyAt.set(nextPath.id,this.now+nextPath.cd);
      rt.death.safeUntil=0;
      Path.buff(this,rt,nextPath);
      return;
    }
    if (rt.growth.noviceTree && msg.kind === "skill") {
      // รหัสท่าเดิมที่สกิล Novice ใช้ (warrior.skill1 → ฟันฉับ · warrior.bash → โล่ผลัก) นับเป็นสกิล Novice: ช่องลัดและ AUTO รุ่นเก่ายังใช้ได้
      const id = msg.skillId ?? NOVICE_SLASH;
      const def = NOVICE_SKILL_BOOK.get(id) ?? noviceSkillForMove(id);
      if (!def) return this.reject(client, msg.requestId, isClassSkill(id) || WARRIOR_SKILLS[id] ? "class-locked" : "unknown-skill");
      if (def.kind !== "active") return this.reject(client, msg.requestId, "unknown-skill");
      if (this.skillRank(rt, def.id) < 1) return this.reject(client, msg.requestId, "not-learned");
      if (def.id === NOVICE_BREATH) return this.castBreath(client, rt, msg.requestId);
      msg = { ...msg, skillId: def.move! };
    }
    if (rt.growth.clericTrial && msg.kind !== "basic") return this.reject(client,msg.requestId,"unknown-skill");
    // Instant buffs have independent clocks and never replace a buffered arrow.
    if (rt.state.assassinTrial && msg.kind === "skill" && !KNIFE_MOVES.has(msg.skillId ?? '')) return this.reject(client, msg.requestId, "unknown-skill");
    if (rt.state.archerTrial && msg.kind === "skill" && (msg.skillId === WING.id || msg.skillId === BURST.id || msg.skillId === ROOTS.id)) {
      const p = rt.state;
      const rank = this.skillRank(rt, msg.skillId);
      if (!rank) return this.reject(client, msg.requestId, "not-learned");
      if (p.disconnected || p.dashUntil > this.now) return this.reject(client, msg.requestId, "busy");
      if (!handsAllowCast(p,p.gear)) return this.reject(client,msg.requestId,"mage-no-target");
      const fire = msg.skillId === BURST.id;
      const roots = msg.skillId === ROOTS.id;
      if ((roots ? p.rootsReadyAt : fire ? p.burstReadyAt : p.wingReadyAt) > this.now) return this.reject(client, msg.requestId, "cooldown");
      if (!this.spendMp(rt, msg.skillId)) return this.reject(client, msg.requestId, REJECT_NO_MP);
      rt.death.safeUntil = 0;
      if (roots) {
        this.castRoots(rt,rank);
      } else if (fire) {
        p.burstRank = rank;
        p.burstUntil = this.now + burstDurationMs(rank);
        p.burstReadyAt = this.now + FIRE_BURST.cooldownMs;
      } else {
        // (G5.209) ลมหนุนทั้งปาร์ตี้ · เพื่อนที่มีปีกระดับสูงกว่าอยู่ หรือเป็น Archer ที่เรียนท่านี้สูงกว่า ใช้ของตัวเอง
        for (const mate of this.partyNear(rt, p, PARTY_BUFF_REACH)) {
          const q = mate.state;
          if (mate !== rt && Math.max(q.wingUntil > this.now ? q.wingRank : 0, this.skillRank(mate, WING.id)) > rank) continue;
          q.wingRank = rank;
          q.wingUntil = this.now + WING_TIME.durationMs;
        }
        p.wingReadyAt = this.now + WING_TIME.cooldownMs;
      }
      return;
    }
    const experimental = this.mage541Attack(rt, msg);
    if (rt.state.mageTrial && msg.kind === "skill" && msg.skillId && MAGE_SKILL_BOOK.has(msg.skillId) && !experimental)
      return this.reject(client,msg.requestId,"not-learned");
    if (rangedTrial(rt.state)) {
      if (msg.kind !== "basic" && !experimental && !nextPath && !(rt.state.archerTrial && msg.skillId && ARCHER_SKILL_BOOK.get(msg.skillId)?.kind === "active")) return this.reject(client, msg.requestId, "unknown-skill");
      // (G2.17 แชมป์ 26 ธ.ค. 2026) คลิกพื้นว่าง: ยิงปกติแบบไม่มีเป้า = ยิงลมไปทางเมาส์ ไม่มีดาเมจ · มีเป้าแต่ยิงไม่ได้ = ปฏิเสธเหมือนเดิม
      if (!(airShot(msg) || experimental?.move.targeting==="self" ? canShootAir(rt.state, this.now) : canCast(rt.state, this.targets(rt).get(msg.targetId!), this.cfg.sight, this.now)))
        return this.reject(client, msg.requestId, "mage-no-target");
    }
    if (!rt.state.assassinTrial && !rangedTrial(rt.state) && msg.kind === "skill" && !WARRIOR_SKILLS[msg.skillId ?? WARRIOR_SKILL1.moveId])
      return this.reject(client, msg.requestId, "unknown-skill");
    if (msg.kind === "skill") {
      const skillId = msg.skillId ?? WARRIOR_SKILL1.moveId;
      // (G5.13–G5.16 แชมป์) ต้องเรียนระดับ 1 ขึ้นไป (สกิลที่เริ่มระดับ 0 ต้องลงแต้มก่อน)
      if (!experimental && !nextPath && this.skillRank(rt, skillId) < 1) return this.reject(client, msg.requestId, "not-learned");

    }
    // (ลูกทีม ก 14 ธ.ค. ขั้น 2) มานาไม่พอ: ไม่รับเข้าคิว (ตรวจก่อนคูลดาวน์และ busy) · หักจริงตอนท่าเริ่มใน startAttack
    if (msg.kind === "skill" && rt.growth.mp < this.skillCost(rt, msg.skillId ?? WARRIOR_SKILL1.moveId, experimental?.rank))
      return this.reject(client, msg.requestId, REJECT_NO_MP);

    this.flushBuffered(rt);
    const readyAt = this.readyAt(rt, msg);
    if (!rt.buffered && this.now >= readyAt) return this.startAttack(rt, msg, this.now);
    if (!rt.buffered && readyAt - this.now <= WARRIOR_COMBAT.inputBufferMs) {
      rt.buffered = msg;
      return;
    }
    const skillId = msg.skillId ?? WARRIOR_SKILL1.moveId;
    const onCooldown = msg.kind === "skill" && this.now < (rt.skillReadyAt.get(trialMageCooldownId(skillId)) ?? 0);
    this.reject(client, msg.requestId, onCooldown ? "cooldown" : "busy");
  }

  /** (ลูกทีม ก 13 ธ.ค.) Dash: ไม่ว่าง = ล้ม กำลังลุก ได้ตั๋วย้ายแมพแล้ว · กติกาทั้งหมดอยู่ใน rooms/dash.ts */
  private handleDash(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt || rt.state.disconnected) return;
    this.now = this.readClock();
    const p = rt.state;
    const duel=this.syncDuel(rt);
    const busy = this.feetHeld(rt) || this.pinched(rt) || !!(duel && Math.max(duel.rootUntil,duel.stunUntil)>this.now) || p.hp <= 0 || this.isGettingUp(p) || this.exits.isFrozen(rt.playerId, this.now);
    const outcome = rt.dash.request(p, parseDash(raw), this.now, busy);
    if (outcome === "started") {
      // Dash ตัดท่าตีของตัวเอง: จังหวะที่ยังไม่โดนถูกยกเลิก ไม่อย่างนั้นท่าตีจะไปโดนจากจุดที่พุ่งไปถึง (ระยะตีเพิ่มได้ถึง 180) · รอเจ้าของยืนยัน
      this.cancelWindup(rt);
      rt.buffered = null;
      if (!rangedTrial(p)) rt.actionEndsAt = Math.min(rt.actionEndsAt, this.now);
      // (G5.13) Dash ตัดแทงเปิดทางที่กำลังพุ่ง (V108: ไม่ล้างบัฟตั้งโล่)
      rt.thrust = null;
    } else if (outcome !== "resent") this.reject(client, dashSeqOf(raw), outcome);
  }

  /** (G10.87) จับเวลาสำรวจจุดของเควส */
  private readonly surveys = new Surveys<PlayerRuntime>({
    now: () => this.now,
    seatOf: (playerId) => this.runtimeByPlayerId(playerId),
    leaving: (rt) => this.exits.isFrozen(rt.playerId, this.now),
    started: (rt, msg) => this.sendToPlayer(rt.playerId, SURVEY_STARTED, msg),
    stopped: (playerId, requestId, reason) => this.sendToPlayer(playerId, "mainQuestResult", { requestId, ok: false, reason }),
    done: (rt, msg) => void this.runMainQuest(rt, { send: (type, payload) => this.sendToPlayer(rt.playerId, type, payload) }, msg, true),
  });

  private async handleMainQuestAction(client:Client,raw:unknown){
 const rt=this.runtimes.get(client.sessionId);if(!rt)return;
 await this.runMainQuest(rt,client,raw,false);
 }
  private async runMainQuest(rt:PlayerRuntime,client:{send(type:string,payload:unknown):void},raw:unknown,surveyed:boolean){
 // ครบเวลาสำรวจแล้ว = ผ่านแล้ว: ก้าวออกหรือได้ตั๋วย้ายแมพระหว่างรอคิวบันทึกไม่ทำให้เสียผล
 const at=surveyed?{x:rt.state.x,y:rt.state.y}:undefined;
 rt.saves=rt.saves.catch(err=>console.error("[mainQuest] previous save",err)).then(async()=>{
 await handleMainQuest(client,raw,{playerId:rt.playerId,mapId:this.fieldLayout.id,position:at??{x:rt.state.x,y:rt.state.y},frozen:!surveyed&&this.exits.isFrozen(rt.playerId,this.readClock()),surveyed,survey:msg=>{this.now=this.readClock();this.surveys.start(rt,msg);}});
 const tutorial=getServices().tutorial;
 if(tutorial){const p=await tutorial.progress(rt.playerId),up=p.level>rt.state.level;rt.state.level=p.level;rt.state.exp=p.exp;rt.state.expToNext=expToNextLevel(p.level);rt.growth.applyJob(applyJobExpGain(p.jobLevel,p.jobExp,0,rt.growth.jobId),rt.state);
 rt.state.maxHp=maxWarriorHp(p.level,rt.growth); /* (G10.44) สูตร HP ของ main (G4.20 G4.21) หลังอัปเดต Job */if(up)levelFill(rt.state,rt.growth);sendGrowth(client,rt.growth,p.level);}
 }).catch(err=>console.error("[mainQuest] action save",err));
 await rt.saves;
 }
  private async handlePickup(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const msg = parsePickup(raw);
    if (!msg) return this.reject(client, requestIdOf(raw), "bad-request");
    if (rt.state.hp <= 0) return this.reject(client, msg.requestId, "dead");
    // ได้ตั๋วย้ายแมพแล้ว: ยืนรอเปลี่ยนห้อง เก็บของไม่ได้ (ของยังอยู่บนพื้น)
    if (this.exits.isFrozen(rt.playerId, this.now)) return this.reject(client, msg.requestId, REJECT_TRANSFERRING);
    if (!this.spawnedDrops.has(msg.dropId)) {
      const notHere: PickupResult = { requestId: msg.requestId, dropId: msg.dropId, ok: false, reason: "not-found" };
      client.send(S2C.pickupResult, notHere);
      return;
    }
    const { loot } = getServices();
    try {
      const result = await this.pickupWork.track(rt.playerId, loot.pickup({
        requestId: msg.requestId,
        playerId: rt.playerId,
        playerX: rt.state.x,
        playerY: rt.state.y,
        dropId: msg.dropId,
        now: this.readClock(),
      }));
      client.send(S2C.pickupResult, result);
      if (result.ok) await this.sendInventory(this.holderOf(rt.playerId, client), rt.playerId);
      if (result.ok) await tutorialFact(this.holderOf(rt.playerId, client), rt.playerId, { kind: "pickup", itemTypeId: result.stack?.itemTypeId ?? "", qty: 1, key: msg.dropId }, "FieldRoom", this.fieldLayout.id);
    } catch (err) {
      console.error("[FieldRoom] เก็บของไม่สำเร็จ", err);
      this.reject(client, msg.requestId, "save-error");
    }
    this.syncDrops();
  }

  // ---------- (ร้านยา) ใช้ของ ----------

  /**
   * C2S.useItem: requestId ผิดรูป = bad-request · ไม่มีบริการ items = item-unavailable · คำขอใหม่ตอนถือตั๋ว = transferring
   * requestId เดิมระหว่างทำหรือหลังเสร็จ = ผลเดิม (ไม่หักของซ้ำ ไม่ฟื้นซ้ำ) · บันทึกพัง = save-error (ลืมงาน ส่งซ้ำได้)
   * งานจดใน pickupWork: ย้ายแมพแล้วห้องถัดไปรอให้เสร็จก่อนโหลดกระเป๋า
   */
  private async handleUseItem(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const requestId = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const items = getServices().items;
    if (!items) return this.reject(client, requestId, "item-unavailable");
    let job = rt.itemUses.get(requestId);
    if (!job) {
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const scroll = (raw as { itemTypeId?: unknown }).itemTypeId === ITEM.townScroll;
      const fresh = this.pickupWork.track(rt.playerId, scroll ? this.decideTownScroll(client, rt, requestId) : this.decideUse(rt, items, raw as Record<string, unknown>, requestId));
      job = fresh;
      rt.itemUses.set(requestId, fresh);
      if (rt.itemUses.size > USE_MEMORY) rt.itemUses.delete(rt.itemUses.keys().next().value!);
      fresh.catch(() => {
        if (rt.itemUses.get(requestId) === fresh) rt.itemUses.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const inventory = await this.inventoryOf(rt.playerId);
      client.send(S2C.useItemResult, { ...decision, inventory } satisfies UseItemResult);
      if (decision.ok) this.holderOf(rt.playerId, client).send(S2C.inventory, inventory);
    } catch (err) {
      console.error("[FieldRoom] ใช้ของไม่สำเร็จ (ระบบบันทึก)", err);
      this.reject(client, requestId, "save-error");
    } finally {
      const trip = this.scrollTrips.get(rt.playerId); // (G7.175) หักใบแล้ว ต้องได้ตั๋วแม้อ่านกระเป๋าไม่สำเร็จ
      if (trip) {
        this.scrollTrips.delete(rt.playerId);
        this.holderOf(rt.playerId, client).send(S2C.transfer, trip);
      }
    }
  }

  /**
   * (อุปกรณ์ขั้น B) C2S.equip / C2S.unequip: requestId ผิดรูป = bad-request · ไม่มีบริการ = item-unavailable · คำขอใหม่ตอนถือตั๋ว = transferring
   * ล้มอยู่ = dead (บริการตรวจหลังหาผลเดิม) · requestId เดิมระหว่างทำหรือหลังเสร็จ = ผลเดิม · บันทึกพัง = save-error
   * งานจดใน pickupWork: ย้ายแมพแล้วห้องถัดไปรอให้เสร็จก่อนโหลดกระเป๋า
   */
  private async handleEquip(client: Client, raw: unknown, kind: "equip" | "unequip") {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const body = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown; stackId?: unknown; slot?: unknown }) : {};
    const requestId = body.requestId;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const equipment = getServices().equipment;
    if (!equipment) return this.reject(client, requestId, "item-unavailable");
    let job = rt.equips.get(requestId);
    if (!job) {
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const fresh = this.pickupWork.track(
        rt.playerId,
        equipment.answer({ requestId, playerId: rt.playerId, role: equipmentClassOf(rt.state), kind, stackId: body.stackId, slot: body.slot, level: rt.state.level, dead: rt.state.hp <= 0, power: (worn) => seatGearPower(rt.state, rt.growth, worn) }),
      );
      job = fresh;
      rt.equips.set(requestId, fresh);
      if (rt.equips.size > USE_MEMORY) rt.equips.delete(rt.equips.keys().next().value!);
      fresh.catch(() => {
        if (rt.equips.get(requestId) === fresh) rt.equips.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const inventory = await this.inventoryOf(rt.playerId);
      client.send(S2C.equipResult, { ...decision, inventory } satisfies EquipResult);
      if (decision.ok) this.holderOf(rt.playerId, client).send(S2C.inventory, inventory);
      const worn = kind === "equip" && decision.ok ? inventory.equipped?.find((e) => e.slot === decision.slot) : undefined;
      if (worn) await tutorialFact(this.holderOf(rt.playerId, client), rt.playerId, { kind: "equip", itemTypeId: worn.itemTypeId }, "FieldRoom", this.fieldLayout.id);
    } catch (err) {
      console.error("[FieldRoom] สวม/ถอดไม่สำเร็จ (ระบบบันทึก)", err);
      this.reject(client, requestId, "save-error");
    }
  }

  /**
   * ตัดสินการใช้ของ: ใช้สำเร็จแล้ว (requestId เดิม) = ผลเดิมก่อนตรวจอย่างอื่น
   * แล้วตรวจ ของใช้ได้ไหม → ล้มอยู่ → HP เต็ม → คูลดาวน์ (จองทันที กันสองคำขอพร้อมกัน) → มีของไหม (ฐานข้อมูลหัก 1 ชิ้นพร้อมจดคำขอ)
   * ฟื้นหลังบันทึกสำเร็จ ไม่เกิน HP สูงสุด · ล้มระหว่างรอบันทึก = ของหักแล้วแต่ไม่ฟื้น (คนล้มฟื้นไม่ได้)
   * (ยา MP · ลูกทีม ข 14 ธ.ค.) ยา MP ตรวจ "มานาเต็ม" (full-mp) แทน HP เต็ม · เติมที่ growth.mp ไม่เกิน maxMp แล้ว markDirty (ห้องส่ง S2C.growth ท้ายรอบ)
   *   คูลดาวน์กลุ่ม "mp" แยกจากยา HP · บันทึกในตารางเดิม (healed = MP ที่ฟื้น · hp_after = MP หลังใช้) มานาไม่บันทึก ไม่แก้รุ่นไฟล์
   */
  /** (G7.175) ตั๋วจากใบวาปที่รอส่งหลังผลของคำขอ · playerId → ตั๋ว */
  private readonly scrollTrips = new Map<string, TransferEvent>();

  /**
   * (G7.175) ใบวาปกลับเมือง: ผลของคำขอส่งก่อน แล้วค่อยส่งตั๋วย้ายแมพ (หน้าเกมออกจากห้องทันทีที่ได้ตั๋ว)
   * ส่งซ้ำด้วย requestId เดิม = ผลเดิมจาก itemUses ไม่หักและไม่ออกตั๋วเพิ่ม · หลุดพอดี = onReconnect ส่งตั๋วเดิมซ้ำ
   */
  private async decideTownScroll(client: Client, rt: PlayerRuntime, requestId: string): Promise<UseDecision> {
    const base = { requestId, itemTypeId: ITEM.townScroll, healed: 0, readyAt: 0 };
    const ledger = getServices().townScroll;
    if (!ledger) return { ...base, ok: false, reason: "not-usable", hpAfter: rt.state.hp };
    this.now = this.readClock();
    const { playerId } = rt;
    const outcome = await performTownScroll({
      requestId, playerId, exits: this.exits, now: this.now, ledger,
      blocked: () => this.townScrollBlock(this.runtimeByPlayerId(playerId) ?? rt),
      onReturn: () => { if (this.runtimeByPlayerId(playerId)) void this.sendInventory(this.holderOf(playerId, client), playerId); },
    });
    const live = this.runtimeByPlayerId(playerId) ?? rt;
    if (!outcome.ok) {
      const { reason, leftMs } = outcome;
      return { ...base, ok: false, reason, hpAfter: live.state.hp, ...(leftMs === undefined ? {} : { leftMs }) };
    }
    live.move = { x: 0, y: 0 };
    live.buffered = null;
    live.dash.stop(live.state, this.now);
    this.scrollTrips.set(playerId, outcome.transfer);
    return { ...base, ok: true, hpAfter: live.state.hp };
  }

  private townScrollBlock(rt: PlayerRuntime): ScrollBlock | undefined {
    if (rt.state.hp <= 0 || this.isGettingUp(rt.state)) return { reason: "dead" };
    const busy = this.party?.busyWith(rt.sessionId);
    if (busy) return { reason: busy === "duel" ? "duel" : "trading" };
    if (this.pulls.helping(rt.playerId)) return { reason: "rescuing" };
    const leftMs = warpCalmLeft(rt.fightAt, this.readClock());
    return leftMs > 0 ? { reason: "in-combat", leftMs } : undefined;
  }

  private async decideUse(rt: PlayerRuntime, items: ItemService, raw: Record<string, unknown>, requestId: string): Promise<UseDecision> {
    const itemTypeId = typeof raw.itemTypeId === "string" ? raw.itemTypeId.slice(0, 64) : "";
    const fail = (reason: UseItemFailReason, readyAt = 0): UseDecision =>
      ({ requestId, ok: false, reason, itemTypeId, healed: 0, hpAfter: rt.state.hp, readyAt });
    const stored = await items.findUse(rt.playerId, requestId);
    if (stored && restoresMp(consumableOf(stored.itemTypeId)))
      return { requestId, ok: true, itemTypeId: stored.itemTypeId, healed: 0, hpAfter: rt.state.hp, readyAt: stored.readyAt, mpRestored: stored.healed, mpAfter: stored.hpAfter };
    if (stored) return { requestId, ok: true, itemTypeId: stored.itemTypeId, healed: stored.healed, hpAfter: stored.hpAfter, readyAt: stored.readyAt };

    if (isExpansionItem(itemTypeId)) {
      if (rt.state.hp <= 0) return fail("dead");
      const outcome = await items.use({requestId,playerId:rt.playerId,itemTypeId,healed:0,hpAfter:rt.state.hp,readyAt:0});
      return typeof outcome === "string" ? fail(outcome) : {requestId,ok:true,itemTypeId,healed:0,hpAfter:rt.state.hp,readyAt:0};
    }
    this.now = this.readClock();
    const def = consumableOf(itemTypeId);
    if (!def) return fail("not-usable");
    const p = rt.state;
    if (p.hp <= 0) return fail("dead");
    const forMp = restoresMp(def);
    const g = rt.growth;
    if (forMp && g.mp >= g.maxMp) return fail("full-mp");
    if (!forMp && p.hp >= p.maxHp) return fail("full-hp");
    // (ร้านยารอบ 2) คูลดาวน์นับตามกลุ่ม: ใช้ยาขนาดไหนก็นับรวม
    const group = def.cooldownGroup;
    const before = rt.itemReadyAt.get(group) ?? 0;
    if (this.now < before) return fail("cooldown", before);
    // ยา MP: healed/hpAfter ที่ส่งให้บันทึก = MP ที่ฟื้น / MP หลังใช้
    const healed = forMp ? Math.min(def.mp!, g.maxMp - g.mp) : Math.min(def.heal, p.maxHp - p.hp);
    const after = (forMp ? g.mp : p.hp) + healed;
    const readyAt = this.now + def.cooldownMs;
    rt.itemReadyAt.set(group, readyAt);
    const undo = () => {
      if (rt.itemReadyAt.get(group) === readyAt) rt.itemReadyAt.set(group, before);
    };
    let outcome: Awaited<ReturnType<ItemService["use"]>>;
    try {
      outcome = await items.use({ requestId, playerId: rt.playerId, itemTypeId, healed, hpAfter: after, readyAt });
    } catch (err) {
      undo();
      throw err;
    }
    if (typeof outcome === "string") {
      undo();
      return fail(outcome);
    }
    // ระหว่างรอบันทึกอาจโดนตี หรือเปิดหน้าใหม่รับช่วงตัวละคร (สถานะเป็นตัวใหม่): ฟื้นที่ตัวปัจจุบัน
    const liveRt = this.runtimeByPlayerId(rt.playerId) ?? rt;
    const live = liveRt.state;
    if (forMp) {
      const lg = liveRt.growth;
      if (live.hp > 0 && lg.mp < lg.maxMp) {
        lg.mp = Math.min(lg.maxMp, lg.mp + outcome.healed);
        lg.markDirty();
      }
      return { requestId, ok: true, itemTypeId, healed: 0, hpAfter: live.hp, readyAt, mpRestored: outcome.healed, mpAfter: lg.mp };
    }
    if (live.hp > 0) live.hp = Math.min(live.maxHp, live.hp + outcome.healed);
    return { requestId, ok: true, itemTypeId, healed: outcome.healed, hpAfter: live.hp, readyAt };
  }

  // ---------- โจมตีของผู้เล่น ----------

  private readyAt(rt: PlayerRuntime, msg: AttackMessage): number {
    if (msg.kind !== "skill") return rt.actionEndsAt;
    return Math.max(rt.actionEndsAt, rt.skillReadyAt.get(trialMageCooldownId(msg.skillId ?? WARRIOR_SKILL1.moveId)) ?? 0);
  }

  protected flushBuffered(rt: PlayerRuntime) {
    const duel=this.syncDuel(rt);
    if(this.pinched(rt) || duel && (!duel.ready(this.now) || duel.stunUntil>this.now)){rt.buffered=null;return;}
    const msg = rt.buffered;
    if (!msg) return;
    if (rt.state.hp <= 0 || rt.state.disconnected) {
      rt.buffered = null;
      return;
    }
    const readyAt = this.readyAt(rt, msg);
    if (this.now < readyAt) return;
    rt.buffered = null;
    // เริ่มตรงเวลาที่ท่าเดิมจบ จังหวะคอมโบจึงตรงตามตาราง แม้รอบคำนวณจะช้ากว่านิดหน่อย
    this.startAttack(rt, msg, readyAt);
  }

  private mage541Attack(rt: PlayerRuntime, msg: AttackMessage) {
    if (rt.growth.clericTrial || !rt.state.mageTrial || msg.kind!=="skill" || !msg.skillId) return;
    const rank=rt.growth.mageSkillRank(msg.skillId);
    if (rank>0) return trialMageAttack(msg.skillId,rank);
  }

  /** (G12.35) ระยะจากเป้าถึงจุดที่ท่าพุ่งเงาไปโผล่: ชิดหลังตัวเป้า (ตัวใหญ่ = ไกลขึ้นตามขนาดตัว) */
  private shadowGap(m: MonsterBrain) { return Math.max(52,m.def.bodyRadius+PLAYER.bodyRadius+3); }

  private shadowLanding(rt: PlayerRuntime, targetId?: string) {
    const p=rt.state, world=this.cfg.collision, radius=PLAYER.bodyRadius;
    const duel=this.duels.get(rt);
    if (p.disconnected || this.exits.isFrozen(rt.playerId,this.now)
      || this.feetHeld(rt) || this.pinched(rt) || (duel && Math.max(duel.rootUntil,duel.stunUntil)>this.now)) return;
    const targets=[...this.targets(rt).values()].filter(m=>m.alive && (!targetId || targetId===m.id)
      && distance(p,m.state)<=SHADOW_REACH && !m.shieldedFrom(p) && lineOfSight(world,p,m.state))
      .sort((a,b)=>distance(p,a.state)-distance(p,b.state));
    for (const m of targets) {
      const t=m.state;
      // Stay in the rear hemisphere, even when the central landing is obstructed.
      // (G12.35) เดิมตัวใหญ่กว่า SHADOW_SPLASH ถูกข้าม: ใช้กับราชินีและหมูป่าไม่ได้เลย
      const gap=this.shadowGap(m);
      for(const offset of [0,.42,-.42,.84,-.84,1.2,-1.2]){
        const angle=t.facing+offset;
        const x=t.x-gap*Math.cos(angle), y=t.y-gap*Math.sin(angle);
        if(x<radius || y<radius || x>world.width-radius || y>world.height-radius)continue;
        const end={x,y};
        if(isBlocked(world,x,y,radius) || (duel && !duel.inside(end)))continue;
        if(!lineOfSight(world,t,end) || !lineOfSight(world,p,end) || m.shieldedFrom(end))continue;
        return {target:t,x,y};
      }
    }
  }

  private startAttack(rt: PlayerRuntime, msg: AttackMessage, startAt: number) {
    const shot=msg.kind==="skill"&&rt.state.archerTrial?pathSkill(rt.state.archerPath,msg.skillId):undefined;
    if(Path.advanced(msg.skillId)&&(!shot||!msg.targetId||this.duels.get(rt)||!handsAllowCast(rt.state,rt.state.gear)))return;
    const actionId = this.newActionId();
    this.bossAim.start(actionId,rt.playerId,rt.state,msg,this.bossHere(this.oak),this.now);
    if(this.mini)this.bossAim.start(actionId,rt.playerId,rt.state,msg,this.bossHere(this.mini),this.now);
    const experimental = this.mage541Attack(rt, msg);
    const volley = rt.state.archerTrial && msg.kind === "skill" && msg.skillId === VOLLEY.id;
    const pierce = rt.state.archerTrial && msg.kind === "skill" && msg.skillId === PIERCE.id;
    const rain = rt.state.archerTrial && msg.kind === "skill" && msg.skillId === RAIN.id;
    const thorns = rt.state.archerTrial && msg.kind === "skill" && msg.skillId === THORNS.id;
    const seed = rt.state.archerTrial && msg.kind === "skill" && msg.skillId === SEED.id;
    const brand = rt.state.archerTrial && msg.kind === "skill" && msg.skillId === BRAND.id;
    const tempest = rt.state.archerTrial && msg.kind === "skill" && msg.skillId === TEMPEST.id;
    // A buffered shot may have lost its target before the start, so recheck before paying.
    const target = msg.targetId ? this.targets(rt).get(msg.targetId) : undefined;
    const air = rangedTrial(rt.state) && airShot(msg);
    if (rangedTrial(rt.state) && (this.exits.isFrozen(rt.playerId, this.now) ||
        !(air || experimental?.move.targeting==="self" ? canShootAir(rt.state, this.now) : canCast(rt.state, target, this.cfg.sight, this.now)))) {
      const client = this.clients.getById(rt.sessionId);
      if (client) this.reject(client, msg.requestId, "mage-no-target");
      return;
    }
    const throwing=rt.state.assassinTrial && msg.kind==="skill" && msg.skillId===D.maze.id;
    const throwTarget=throwing ? [...this.targets(rt).values()]
      .filter(m=>m.alive && (!msg.targetId || m.id===msg.targetId) && distance(rt.state,m.state)<=KNIFE_THROW_RANGE &&
        !m.shieldedFrom(rt.state) && lineOfSight(this.cfg.collision,rt.state,m.state))
      .sort((a,b)=>distance(rt.state,a.state)-distance(rt.state,b.state))[0] : undefined;
    if(throwing && !throwTarget){
      const client=this.clients.getById(rt.sessionId);
      if(client)this.reject(client,msg.requestId,"knife-no-target");
      return;
    }
    const blink=rt.state.assassinTrial && msg.kind==="skill" && msg.skillId===D.lunge.id;
    const landing=blink ? this.shadowLanding(rt,msg.targetId) : undefined;
    if(blink && !landing) {
      const client=this.clients.getById(rt.sessionId);
      if(client)this.reject(client,msg.requestId,"shadow-no-target");
      return;
    }
    // (ลูกทีม ก 14 ธ.ค. ขั้น 2) หักมานาตอนท่าเริ่มจริง ครั้งเดียวต่อคำขอ: คำขอที่รอคิวหักตอนเริ่ม · ส่ง requestId ซ้ำไม่ถึงที่นี่
    // ตีปกติไม่ใช้มานา · ระหว่างรอคิวไม่มีอะไรหักมานาได้ จึงพอเสมอ (ตรวจซ้ำกันพลาด)
    if (msg.kind === "skill" && !this.spendMp(rt, msg.skillId ?? WARRIOR_SKILL1.moveId, experimental?.rank)) {
      const client = this.clients.getById(rt.sessionId);
      if (client) this.reject(client, msg.requestId, REJECT_NO_MP);
      return;
    }
    // (G3.7) ออกท่าแล้ว: จบช่วงกันโดนหลังลุก
    rt.death.safeUntil = 0;
    const p = rt.state;
    // (G4.28) ตีไวและร่ายเวทไวของสาย Novice: อ่านครั้งเดียวตอนท่าเริ่ม ค่าที่เปลี่ยนกลางท่าไม่ขยับจังหวะที่ต่อคิวไว้
    const speedStats = rt.growth.noviceProfile ? seatCombatStats(rt.growth, p.level) : undefined;
    const speed = attackRate(speedStats) * stepFactor(p,this.now) * (p.soulBinder ? soul.attackRate(rt,this.now) : 1) * (archerIIPlayable&&p.archerPath&&!this.duels.get(rt)?Path.speed(rt,this.now):1);
    const aim = { x: msg.aimX, y: msg.aimY };
    const aimAngle = distance(p, aim) < 1 ? p.facing : angleTo(p, aim);
    const event: ActionEvent = {
      actionId,
      actorId: rt.sessionId,
      actorKind: "player",
      moveId: "",
      startedAt: startAt,
      resolvesAt: startAt,
      requestId: msg.requestId,
    };

    if (rangedTrial(p)) {
      if (experimental) {
        event.mageRank=experimental.rank;
        const passive=experimental.move.moveId.replace(/\.(1|2|advanced)$/, ".passive");
        const affinity=rt.growth.mageSkillRank(passive);
        if (affinity>0) event.mageAffinity=affinity;
      }
      if (experimental?.move.targeting==="self") {
        const {move}=experimental;
        const factor=castTimeFactor(speedStats);
        const haste=factor*(1-this.mageBoost(rt,"haste")/100);
        event.mageCooldownMs=move.cooldownMs*factor*(1-this.mageBoost(rt,"cooldown")/100);
        rt.skillReadyAt.set(move.moveId,startAt+event.mageCooldownMs);
        rt.actionEndsAt=startAt+move.durationMs;
        event.moveId=move.moveId;
        event.resolvesAt=startAt+move.beats[0]!.atMs*haste;
        const origin={x:p.x,y:p.y};
        const cast=new CastProgress(0);
        move.beats.forEach((beat,hitIndex)=>this.pendingHits.push({
          at:startAt+beat.atMs*haste,sessionId:rt.sessionId,actionId,hitIndex,move,beat,angle:p.facing,cast,baseDamage:beat.damage,
          mage541:{attack:experimental,origin,focus:origin,targetSpawn:0},
        }));
        rt.lastAttack=startAt;
        this.sendPlayerAction(rt,event);
        return;
      }
      if (air) {
        // (G2.17) ยิงลม: ท่าและจังหวะเท่ายิงปกติ (ตีไวเท่ากัน ยิงถี่ขึ้นไม่ได้) · ปล่อยลูกแล้วบินไปทางเมาส์จนสุดระยะ ไม่ตัดสินโดนใคร
        const move = p.archerTrial ? ARCHER_BASIC : rt.growth.clericTrial ? CLERIC_BASIC : MAGE_BASIC;
        p.facing = aimAngle;
        rt.actionEndsAt = startAt + move.durationMs / speed;
        event.moveId = move.moveId;
        event.angle = aimAngle;
        event.resolvesAt = startAt + move.beats[0]!.atMs / speed;
        if (rt.growth.clericTrial) event.rate = speed * CLERIC_CLOCK;
        else if (speed !== 1) event.rate = speed;
        this.pendingHits.push({ at: event.resolvesAt, sessionId: rt.sessionId, actionId, hitIndex: 0, move, beat: move.beats[0]!,
          angle: aimAngle, cast: new CastProgress(0), air: {} });
        rt.lastAttack = startAt;
        this.sendPlayerAction(rt, event);
        return;
      }
      const m = target!;
      if(shot){
        const cast=new CastProgress(0);
        aimMark(rt,cast,m.id,m.spawnSeq,VOLLEY.id,5);
        p.facing=angleTo(p,m.state);
        rt.skillReadyAt.set(shot.id,startAt+shot.cd);
        rt.actionEndsAt=startAt+shot.ms;
        rt.lastAttack=startAt;
        const move={...ARCHER_BASIC,moveId:shot.id,name:shot.name,durationMs:shot.ms,cooldownMs:shot.cd};
        this.sendPlayerAction(rt,{...event,moveId:shot.id,targetId:m.id,angle:p.facing,resolvesAt:startAt+shot.ms*.6});
        Path.launch(this,rt,{move,beat:ARCHER_BASIC.beats[0],actionId,cast,angle:p.facing},m,shot);
        return;
      }
      const move = experimental?.move ?? (thorns ? ARCHER_THORNS : seed ? ARCHER_SEED : rain ? ARCHER_RAIN : brand ? ARCHER_BRAND : tempest ? ARCHER_TEMPEST : pierce ? ARCHER_PIERCE : volley ? ARCHER_VOLLEY : p.archerTrial ? ARCHER_BASIC : rt.growth.clericTrial ? CLERIC_BASIC : MAGE_BASIC);
      const factor=experimental ? castTimeFactor(speedStats) : 1;
      const haste=experimental ? factor*(1-this.mageBoost(rt,"haste")/100) : 1;
      const rate=!experimental && speedsUp(msg.kind, move) ? speed : 1;
      if (experimental) {
        event.mageCooldownMs=move.cooldownMs*factor*(1-this.mageBoost(rt,"cooldown")/100);
        rt.skillReadyAt.set(trialMageCooldownId(move.moveId),startAt+event.mageCooldownMs);
      }
      const rank = volley || pierce || tempest ? this.skillRank(rt, move.moveId) : 0;
      if (pierce) rt.skillReadyAt.set(PIERCE.id, startAt + ARCHER_PIERCE.cooldownMs);
      if (!experimental && msg.kind === "skill" && move.cooldownMs > 0) rt.skillReadyAt.set(move.moveId,startAt + move.cooldownMs);
      p.facing = angleTo(p, m.state);
      rt.actionEndsAt = startAt + move.durationMs / rate;
      event.moveId = move.moveId;
      event.targetId = m.id;
      event.angle = p.facing;
      event.resolvesAt = startAt + move.beats[0]!.atMs*haste/rate;
      if (rt.growth.clericTrial) event.rate = rate * CLERIC_CLOCK;
      else if (rate !== 1) event.rate = rate;
      const cast = new CastProgress(0);
      if (p.archerTrial) aimMark(rt,cast,m.id,m.spawnSeq,move.moveId,this.skillRank(rt,MARK.id));
      if (PULSE_MOVES.has(move.moveId)) cast.pulse = startPulse(rt,this.skillRank(rt,PULSE.id));
      if (seed || thorns) cast.dewEvery = dewInterval(this.skillRank(rt,DEW.id));
      const pillar = move.moveId===FLAME_PILLAR || move.moveId.endsWith(".advanced") ? {} : undefined;
      const line = move.moveId===ICE_LANCE || move.moveId===THUNDER_SPEAR ? {} : undefined;
      move.beats.forEach((beat, hitIndex) => this.pendingHits.push({
        at: startAt + beat.atMs*haste/rate, sessionId: rt.sessionId, actionId, hitIndex, targetId: m.id,
        move, beat, angle: p.facing, cast, mage: { spawn: m.spawnSeq },
        ...(experimental ? { mage541: { attack: experimental, pillar, line, origin: { x:p.x,y:p.y }, focus: { x:m.state.x,y:m.state.y }, targetSpawn:m.spawnSeq }, baseDamage:beat.damage } : {}),
        ...(pierce ? { baseDamage: pierceDamage(rank) } : {}),
        ...(volley ? { volleyRank: rank, baseDamage: volleyDamage(rank, hitIndex) } : {}),
        thornRank: thorns ? this.skillRank(rt, THORNS.id) : undefined,
        seedRank: seed ? this.skillRank(rt, SEED.id) : undefined,
        emberPct: brand || rain ? emberPercent(this.skillRank(rt,EMBER.id)) : undefined,
        fireRank: brand || rain ? this.skillRank(rt,move.moveId) : undefined,
        windRank: rank,
      }));
    } else if (p.assassinTrial && msg.kind === "skill") {
      const move = KNIFE_MOVES.get(msg.skillId!)!;
      const reach = move.beats[0]!.reach;
      const pool = this.targets(rt);
      const candidates = landing || throwing ? [] : [...pool.values()]
        .filter(m => m.alive && distance(p,m.state) <= reach && !m.shieldedFrom(p) && lineOfSight(this.cfg.collision,p,m.state))
        .sort((a,b)=>distance(p,a.state)-distance(p,b.state));
      const marked = move.moveId === D.cross.id && candidates.find(m=>{
        const shadow = rt.shadows?.get(m.id);
        return shadow && shadow.spawn===m.spawnSeq && shadow.until>this.now;
      });
      if(landing){
        event.path={x:p.x,y:p.y,toX:landing.x,toY:landing.y,fromAt:startAt,toAt:startAt};
        p.x=landing.x; p.y=landing.y;
      }
      const target = move.moveId===D.mist.id ? candidates.find(m=>m.id===msg.targetId)?.state
        : throwTarget ? throwTarget.state : landing ? landing.target : marked ? marked.state : move.spread
        ? gustTarget(p,candidates.map(m=>m.state),reach,move.spread,move.cap,move.moveId===D.gust.id)
        : (candidates.find(m=>m.id===msg.targetId) ?? candidates[0])?.state;
      p.facing = target ? angleTo(p, target) : aimAngle;
      event.angle = p.facing;
      if (target) event.targetId = target.id;
      event.moveId = move.moveId;
      event.resolvesAt = startAt + move.beats[0]!.atMs;
      rt.comboIndex = null;
      rt.actionEndsAt = startAt + move.durationMs;
      rt.skillReadyAt.set(move.moveId, startAt + move.cooldownMs);
      const cast = new CastProgress(0);
      const knife = { victims:new Map<string,number>(), aim, primary:target?.id, spawn:target && pool.get(target.id)?.spawnSeq };
      const percent = move.percent(this.skillRank(rt,move.moveId));
      move.beats.forEach((beat, hitIndex) => this.pendingHits.push({
        cast, knife, move, beat, actionId, hitIndex, sessionId: rt.sessionId,
        at: startAt + beat.atMs, angle: p.facing,
        baseDamage: splitCut(percent,hitIndex,move.beats.length),
      }));
    } else if (p.assassinTrial && msg.kind === "basic") {
      const move = ASSASSIN_BASIC;
      const beat = move.beats[0]!;
      const tip = Math.max(...move.beats.map(b=>b.reach));
      const alive = [...this.targets(rt).values()].filter(m => m.alive && !m.shieldedFrom(p)
        && distance(p,m.state) <= tip + m.def.bodyRadius && lineOfSight(this.cfg.collision,p,m.state)).map(m => m.state);
      const target = pickLockTarget(p, aim, alive, Infinity, msg.targetId, 0);
      p.facing = target ? angleTo(p, target) : aimAngle;
      event.moveId = move.moveId;
      event.comboIndex = 0;
      event.resolvesAt = startAt + beat.atMs / speed;
      if (speed !== 1) event.rate = speed;
      rt.actionEndsAt = startAt + move.durationMs / speed;
      if (target) {
        event.targetId = target.id;
        const assassinSpawn = this.targets(rt).get(target.id)!.spawnSeq;
        const cast = new CastProgress(0);
        move.beats.forEach((cut, hitIndex) => this.pendingHits.push({
          at: startAt + cut.atMs / speed, sessionId: rt.sessionId, actionId, hitIndex,
          targetId: target.id, assassinSpawn, cast, move, beat: cut, angle: p.facing,
        }));
      }
    } else if (msg.kind === "basic") {
      const index = nextComboIndex({
        lastIndex: rt.comboIndex,
        lastEndsAt: rt.comboEndsAt,
        now: startAt,
        stageCount: WARRIOR_BASIC_COMBO.length,
        windowMs: WARRIOR_COMBAT.comboWindowMs,
      });
      const move = WARRIOR_BASIC_COMBO[index]!;
      const beat = move.beats[0]!;
      const alive = [...this.targets(rt).values()].filter((m) => m.alive).map((m) => m.state);
      const target = pickLockTarget(p, aim, alive, beat.reach, msg.targetId, WARRIOR_COMBAT.reachTolerance);
      p.facing = target ? angleTo(p, target) : aimAngle;
      rt.comboIndex = index;
      rt.comboEndsAt = startAt + move.durationMs / speed;
      rt.actionEndsAt = startAt + move.durationMs / speed;
      event.moveId = move.moveId;
      event.comboIndex = index;
      event.resolvesAt = startAt + beat.atMs / speed;
      if (speed !== 1) event.rate = speed;
      // ไม่มีมอนในระยะ: ยังฟันได้ (ฟันวืด) แต่ไม่มีจังหวะโดนให้ตัดสิน
      if (target) {
        event.targetId = target.id;
        // (G5.81) มือใหม่ไฟแรง (ติดตัว Novice): ตีธรรมดาแรงขึ้นตามเปอร์เซ็นต์ของระดับ
        const vigor = rt.growth.noviceValue(NOVICE_VIGOR);
        this.pendingHits.push({ cast: new CastProgress(0), at: event.resolvesAt, actionId, hitIndex: 0, sessionId: rt.sessionId, move, beat, push: beat.push / speed, targetId: target.id, angle: p.facing,
          ...(p.soulBinder && index === WARRIOR_BASIC_COMBO.length - 1 ? { finish: true } : {}),
          ...(vigor ? { baseDamage: Math.round(beat.damage * (100 + vigor) / 100) } : {}) });
      }
    } else {
      const base = WARRIOR_SKILLS[msg.skillId ?? WARRIOR_SKILL1.moveId]!;
      const rank = this.skillRank(rt, base.moveId);
      // (G5.110) Novice ไม่ได้โบนัสระดับ 5/10 ของ Warrior (กวาด 190 องศา คลื่นซ้ำ) และฟันฉับใช้พัดเล็กของตัวเอง
      const starter = rt.growth.noviceTree;
      const cast = new CastProgress(starter ? 0 : bonusTier(rank));
      const wave = base.moveId === WARRIOR_SKILL1.moveId && cast.tier === 2 && ++rt.sweeps === B.sweep.interval;
      if (wave) rt.sweeps = 0;
      const move = starter ? moveForClass(base, true) : bonusMove(base, rank, wave);
      // (ลูกทีม ง 14 ธ.ค. เจ้าของสั่ง) สกิลหันหามอนที่ใกล้ตัวที่สุดในระยะสกิล ไม่ดูเมาส์ · เป้าที่เครื่องผู้เล่นเสนอตรวจซ้ำที่นี่
      // ไม่มีมอนในระยะ = ไปทางเมาส์เหมือนเดิม · เลือกแค่ทิศของพัด ระยะ ความกว้าง ดาเมจ และเวลาเท่าเดิม
      // (G5.13–G5.16 แชมป์) ดาบกวาด กระแทกโล่ ผ่าหนัก: หันหาตัวใกล้สุดในระยะ · แทงเปิดทาง ตั้งโล่ คำราม: ทางเล็ง
      const faceNearest = move.targeting === "cone" || move.targeting === "disk" || move.moveId === WARRIOR_CLEAVE.moveId;
      const alive = [...this.targets(rt).values()].filter((m) => m.alive).map((m) => m.state);
      const bash = move.moveId === WARRIOR_BASH.moveId;
      const reach = skillReach(move) + (bash ? SHIELD_ADVANCE.distance : 0);
      // (G18.171) กระแทกโล่: ดูระยะก่อนลากเส้นสายตา (pickNearestInReach ไม่เลือกตัวที่ไกลกว่า reach อยู่แล้ว)
      const candidates = bash ? alive.filter(m => distance(p,m) <= reach && lineOfSight(this.cfg.sight,p,m)) : alive;
      const target = faceNearest ? pickNearestInReach(p, candidates, reach, msg.targetId,
        bash ? 0 : WARRIOR_COMBAT.reachTolerance) : undefined;
      const angle = target ? angleTo(p, target) : aimAngle;
      const novice = starter ? noviceSkillForMove(move.moveId) : undefined;
      // (G5.81) ฟันฉับ/โล่ผลัก: ดาเมจตามตาราง Novice (ฟังก์ชันเดียวกับที่หน้าต่างสกิลโชว์)
      const baseDamage = novice ? noviceSkillDamage(novice.id, rank) ?? 0
        : warriorSkillDamage(move.moveId, rank, move.beats[0]?.damage ?? 0);
      p.facing = angle;
      rt.comboIndex = null;
      rt.actionEndsAt = startAt + move.durationMs;
      rt.skillReadyAt.set(move.moveId, startAt + move.cooldownMs);
      event.moveId = move.moveId;
      event.resolvesAt = startAt + (move.beats[0]?.atMs ?? 0);
      event.angle = angle;
      if (target) event.targetId = target.id;
      // (G5.14 G5.15) พื้นที่ที่ภาพวาดให้ตรงกับที่ตัดสิน (ไม่ใช่วงเตือน) · ดาบกวาดคงแบบเดิม
      const area = move.targeting === "cone" ? undefined : skillArea(move, p, angle);
      if (area) event.area = area;
      if (move.targeting === "corridor") this.startThrust(rt, move, actionId, startAt, angle, baseDamage, event, cast);
      else {
        if (bash) {
          const length = target ? Math.max(0,Math.min(SHIELD_ADVANCE.distance,distance(p,target)-SHIELD_ADVANCE.stopGap)) : SHIELD_ADVANCE.distance;
          this.startThrust(rt,move,actionId,startAt,angle,baseDamage,event,cast,length);
          if(event.path) event.area = skillArea(move,{x:event.path.toX,y:event.path.toY},angle);
        }
        move.beats.forEach((beat, hitIndex) =>
          this.pendingHits.push({ cast, at: startAt + beat.atMs, actionId, hitIndex, sessionId: rt.sessionId, move, beat, angle,
            baseDamage: wave && hitIndex === 1 ? Math.round(baseDamage * B.sweep.wavePct / 100) : baseDamage }),
        );
      }
    }
    rt.currentMove = event.moveId;
    rt.lastAttack = startAt;
    this.sendPlayerAction(rt, event);
  }

  /** หักมานาของสกิล (พอ = หักแล้วคืน true · ไม่พอ = ไม่หัก คืน false) ห้องส่ง S2C.growth ท้ายรอบ */
  private spendMp(rt: PlayerRuntime, moveId: string, rank?: number): boolean {
    const g = rt.growth;
    const cost = this.skillCost(rt, moveId, rank);
    if (g.mp < cost) return false;
    if (cost > 0) {
      g.mp -= cost;
      g.markDirty();
    }
    return true;
  }

  /** ท่าที่ถึงเวลา แล้วสกิล Soul Binder (G11.131 อยู่ที่นี่ สนามประลองและหุ่นในเมืองจึงเดินด้วย) */
  protected resolveDueHits() {
    this.landDueHits();
    soul.tick.call(this);
  }
  private landDueHits() {
    if (this.pendingHits.length === 0) return;
    const due: PendingHit[] = [];
    const later: PendingHit[] = [];
    for (const h of this.pendingHits) (h.at <= this.now ? due : later).push(h);
    if (due.length === 0) return;
    this.pendingHits = later;
    due.sort((a, b) => a.at - b.at || a.hitIndex - b.hitIndex);
    for (const h of due) {
      try { this.resolveHit(h); } catch (err) { this.stepFailed("hit", err); }
    }
    // A cast can have several arrows still in flight. An area selects all its
    // victims on landing, so an absent lock is already a miss on that wave.
    if (due.some(h => h.cast.hunt)) {
      const flying = new Set(this.pendingHits.filter(h => h.cast.hunt).map(h => h.cast));
      for (const h of due) {
        if (!h.cast.hunt || (!h.storm && flying.has(h.cast))) continue;
        const owner = this.runtimes.get(h.sessionId);
        if (owner) missMark(owner,h.cast);
      }
    }
  }

  // The lead arrow sends two wind trails through the pack. Each follows one
  // distinct, visible spawn. Reuse the normal flight, hit, credit and loot rules.
  private splitVolley(rt: PlayerRuntime, primary: MonsterBrain, h: PendingHit, rank: number) {
    const origin = h.mage!.shot!;
    const p = rt.state;
    const pack = [...this.targets(rt).values()].filter(m =>
      m !== primary && distance(primary.state, m.state) <= VOLLEY_ECHO.reach &&
      canCast(p, m, this.cfg.sight, this.now) && lineOfSight(this.cfg.sight, primary.state, m.state)
    ).sort((a,b) => distance(primary.state, a.state) - distance(primary.state, b.state) || a.id.localeCompare(b.id));
    pack.slice(0, VOLLEY_ECHO.targets).forEach((m, index) => {
      const hitIndex = ARCHER_VOLLEY.beats.length + index;
      const shot = { x: origin.x, y: origin.y, lastAt: this.now, traveled: 0 };
      this.pendingHits.push({ ...h, at:this.now, hitIndex, targetId:m.id,
        baseDamage:volleyDamage(rank, hitIndex), mage:{spawn:m.spawnSeq, shot} });
      this.sendBolt(rt, {
        actionId:h.actionId, actorId:rt.sessionId, targetId:m.id, x:shot.x, y:shot.y,
        launchedAt:this.now, projectile:"arrow", arrowIndex:hitIndex,
      } satisfies import("@upclass/shared").MageBoltEvent);
    });
  }

  private mageBoost(rt:PlayerRuntime,key:"cooldown"|"haste"|"mana") {
    if (!rt.state.mageTrial) return 0;
    const id="mage541."+key;
    return mageBonus(id,rt.growth.mageSkillRank(id));
  }
  private readonly mageBurn = new WeakMap<MonsterBrain,{spawn:number;until:number}>();
  private readonly mageShock = new WeakMap<MonsterBrain,{spawn:number;until:number}>();

  private resolveMage541(rt: PlayerRuntime, h: PendingHit, cast: NonNullable<PendingHit["mage541"]>) {
    const p = rt.state;
    if (!p.mageTrial || p.disconnected || this.exits.isFrozen(rt.playerId,this.now)) return;
    const lock = h.targetId ? this.targets(rt).get(h.targetId) : undefined;
    if (cast.dot) {
      if (lock?.alive && !lock.shieldedFrom(p) && lock.spawnSeq === cast.targetSpawn) this.hitMonster(rt,lock,h,1+mageBonus("mage541.fire.passive",rt.growth.mageSkillRank("mage541.fire.passive"))/100);
      return;
    }
    if (h.move.moveId===FIRE_BALL) {
      if (!h.mage || !lock?.alive || lock.spawnSeq !== cast.targetSpawn || lock.shieldedFrom(p)) return;
      if (!h.mage.shot) {
        if (!canCast(p,lock,this.cfg.sight,this.now)) return;
        cast.origin = {x:p.x,y:p.y};
        const shot = h.mage.shot = releaseBolt(p,lock,h.at);
        this.sendBolt(rt,{actionId:h.actionId,actorId:rt.sessionId,targetId:lock.id,
          x:shot.x,y:shot.y,launchedAt:h.at,fireBall:true} satisfies MageBoltEvent);
      }
      const result = advanceBolt(h.mage.shot,lock,this.now);
      if (result !== "hit") {
        if (result === "fly") { h.at=this.now; this.pendingHits.push(h); }
        return;
      }
      h.at=this.now;
    }
    const current = lock?.alive && lock.spawnSeq === cast.targetSpawn ? lock.state : cast.focus;
    // Follow the target during windup. Once the ground erupts, sample the same area every beat.
    if (cast.pillar) cast.pillar.center ??= {x:current.x,y:current.y};
    const id=h.move.moveId;
    if (id===FROST_NOVA) {
      cast.origin={x:p.x,y:p.y};
      cast.focus=cast.origin;
    }
    if (cast.line) {
      cast.line.origin ??= {x:p.x,y:p.y};
      cast.line.focus ??= {x:current.x,y:current.y};
      cast.origin=cast.line.origin;
    }
    if (id===CHAIN_LIGHTNING && !cast.jumped) {
      if(!lock?.alive || lock.spawnSeq!==cast.targetSpawn || !canCast(p,lock,this.cfg.sight,this.now)) return;
      cast.origin={x:p.x,y:p.y};
      cast.focus={x:lock.state.x,y:lock.state.y};
    }
    const focus = id===FROST_NOVA || id===CHAIN_LIGHTNING ? cast.focus : cast.line?.focus ?? cast.pillar?.center ?? current;
    // (G18.171) ตัวที่ไกลเกินรูปของท่าโดนไม่ได้อยู่แล้ว: ตัดด้วยระยะก่อนลากเส้นสายตา (เดิมลากหามอนทั้งแมพทุกจังหวะ)
    const candidates = [...this.targets(rt).values()].filter(m =>
      m.alive && mageMayReach(cast.attack,cast.origin,focus,m.state) && !m.shieldedFrom(p) && lineOfSight(this.cfg.sight,cast.origin,m.state));
    const passive=id.slice(0,id.lastIndexOf("."))+".passive";
    const affinity=mageBonus(passive,rt.growth.mageSkillRank(passive))/100;
    const boost = (m: MonsterBrain) => {
      const shock = this.mageShock.get(m);
      const vulnerable = shock?.spawn === m.spawnSeq && shock.until > this.now ? 1.2 : 1;
      const burn = id===FLAME_PILLAR ? this.mageBurn.get(m) : undefined;
      const ignite = burn?.spawn === m.spawnSeq && burn.until > this.now ? 1+PILLAR_BURN_BONUS : 1;
      return ignite*vulnerable*(1+affinity);
    };
    if (id===CHAIN_LIGHTNING) {
      const jumped=cast.jumped ?? new Set<string>();
      const next=h.hitIndex===0 ? lock : candidates
        .filter(m=>!jumped.has(m.id) && distance(focus,m.state)<=cast.attack.size &&
          lineOfSight(this.cfg.sight,focus,m.state))
        .sort((a,b)=>distance(focus,a.state)-distance(focus,b.state))[0];
      if (!next) return;
      jumped.add(next.id);
      const point={x:next.state.x,y:next.state.y};
      this.hitMonster(rt,next,h,boost(next)*.9**h.hitIndex);
      if (jumped.size<CHAIN_LIMIT) {
        this.pendingHits.push({...h,at:h.at+CHAIN_INTERVAL,hitIndex:h.hitIndex+1,
          mage541:{...cast,focus:point,jumped}});
      }
      return;
    }
    // Snapshot the area before any victim is damaged, moved or removed.
    if (isEarthCast(id)) cast.focus={x:focus.x,y:focus.y};
    const targets = new Set(trialMageTargets(cast.attack,cast.origin,focus,candidates.map(m=>m.state)));
    for (const m of candidates) {
      if (!targets.has(m.state)) continue;
      // (G3.9) เวทเป้าเดี่ยวกระจายรอบจุดโดน · เวทวง เส้น โซ่ โดนหลายตัวอยู่แล้ว ไม่กระจายเพิ่ม
      const impact = { x: m.state.x, y: m.state.y };
      this.hitMonster(rt,m,h,boost(m));
      if (cast.attack.shape === "single") this.splashAround(rt, m, h, impact, (o) => boost(o) * GROUP_HITS.ranged.sidePct / 100);
    }
  }

  private applyMageStatus(m:MonsterBrain,h:PendingHit,cast:NonNullable<PendingHit["mage541"]>,hit:HitEvent) {
    const status=cast.attack.status;
    switch(status) {
      case "burn":
        this.mageBurn.set(m,{spawn:m.spawnSeq,until:this.now+1500});
        hit.mageStatus={kind:"burn",durationMs:1500};
        for (const tick of [1,2,3]) this.pendingHits.push({...h,
          at:this.now+tick*500,hitIndex:100+tick,targetId:m.id,
          baseDamage:Math.max(1,Math.round(h.beat.damage*.22)),
          mage541:{...cast,dot:true,targetSpawn:m.spawnSeq},
        });
        break;
      case "shock":
        if(this.rng()<.35) {
          this.mageShock.set(m,{spawn:m.spawnSeq,until:this.now+3500});
          hit.mageStatus={kind:"shock",durationMs:3500};
        }
        break;
      case "chill": case "freeze":
        if (h.move.moveId===ICE_LANCE || h.move.moveId===FROST_NOVA) {
          if (status==="freeze" && !m.def.boss) {
            m.stun(Math.max(m.state.stunUntil,this.now+1500));
            hit.mageStatus={kind:"freeze",durationMs:1500};
          } else {
            m.lanceChill(this.now+3000);
            hit.mageStatus={kind:"chill",durationMs:3000};
          }
          break;
        }
        m.mageChill(this.now+1800);
        hit.mageStatus={kind:"chill",durationMs:1800};
        if(status==="freeze" && this.rng()<.35) {
          if(m.def.boss) {
            if(m.interrupt()) hit.mageStatus={kind:"stagger",durationMs:480};
          } else {
            m.stun(Math.max(m.state.stunUntil,this.now+900));
            hit.mageStatus={kind:"freeze",durationMs:900};
          }
        }
        break;
      case "stun":
        if(m.def.boss) {
          if(m.interrupt()) hit.mageStatus={kind:"stagger",durationMs:480};
        } else {
          m.stun(Math.max(m.state.stunUntil,this.now+900));
          hit.mageStatus={kind:"stun",durationMs:900};
        }
        break;
      case "stagger":
        if(!m.def.boss && m.interrupt()) hit.mageStatus={kind:"stagger",durationMs:480};
        break;
    }
  }

  private spreadArrow(rt:PlayerRuntime, lock:MonsterBrain, h:PendingHit) {
    const area = h.thornRank ? THORN_BLOOM : h.seedRank ? SEED_POD : FIRE_BRAND;
    // Snapshot before dealing any damage. Only the shooter's current lock can empower the group.
    const pod = h.thornRank ? rt.seeds.get(lock.id) : undefined;
    const combo = !!pod && pod.spawn === lock.spawnSeq && pod.until > this.now;
    const origin = {x:lock.state.x,y:lock.state.y};
    // Lock the blast centre and all victims on impact, before the first kill or knockback.
    const nearby = [...this.targets(rt).values()].filter(m =>
      m !== lock && m.alive && !m.shieldedFrom(rt.state) && distance(origin,m.state) <= area.radius &&
      lineOfSight(this.cfg.sight,origin,m.state))
      .sort((a,b) => distance(origin,a.state)-distance(origin,b.state) || a.id.localeCompare(b.id));
    [lock,...nearby.slice(0,area.targets-1)].forEach((m,hitIndex) => {
      const hit = h.thornRank ? {thornOrigin:{...origin,combo}}
        : h.seedRank ? {seedOrigin:origin}
        : {fireOrigin:origin,baseDamage:brandDamage(h.fireRank!,hitIndex>0)};
      this.hitMonster(rt,m,{...h,hitIndex,targetId:m.id,...hit});
    });
    this.finishArrowBeat(rt,h);
  }

  // Resolve the original splash/wave first, even if several of its victims die.
  // Secondary hits share the kill/MP budget but carry no Brand, Ember or fire trigger.
  private finishArrowBeat(rt:PlayerRuntime, h:PendingHit) {
    const origin = h.cast.burst;
    if (!origin) return;
    h.cast.burst = undefined;
    const targets = [...this.targets(rt).values()]
      .filter(m => m.alive && !m.shieldedFrom(rt.state) && distance(origin,m.state) <= FIRE_BURST.radius &&
        lineOfSight(this.cfg.sight,origin,m.state))
      .sort((a,b) => distance(origin,a.state)-distance(origin,b.state) || a.id.localeCompare(b.id))
      .slice(0,FIRE_BURST.targets);
    // Reserve the full primary index range, including the two late Volley echoes.
    const hitIndex = Math.max(THORN_BLOOM.targets, SEED_POD.targets, FIRE_BRAND.targets, FIRE_RAIN.waves, STORM.pulses + 1,
      PIERCE_PATH.targets, ARCHER_VOLLEY.beats.length + VOLLEY_ECHO.targets) + h.hitIndex;
    for (const m of targets) this.hitMonster(rt,m,{
      cast:h.cast, sessionId:h.sessionId, actionId:h.actionId, hitIndex, targetId:m.id,
      at:this.now, angle:h.angle, move:h.move, beat:ARCHER_BASIC.beats[0], burstRank:origin.rank,
    });
  }

  private resolveArrowArea(rt: PlayerRuntime, h: PendingHit) {
    const p = rt.state;
    if (!p.archerTrial || p.disconnected || this.exits.isFrozen(rt.playerId, this.now)) return;
    const rain = h.move.moveId === RAIN.id;
    const area = rain ? FIRE_RAIN : STORM;
    const eye = h.storm;
    if (!eye) {
      const rank = rain ? h.fireRank : h.windRank;
      if (!h.mage || !h.targetId || !rank) return;
      const lock = this.targets(rt).get(h.targetId);
      if (!canCast(p,lock,this.cfg.sight,this.now) || lock.spawnSeq !== h.mage.spawn) return;
      p.facing = angleTo(p,lock.state);
      const grip = h.mage.shot = releaseArrow(p,lock,h.at);
      const storm = { x: lock.state.x, y: lock.state.y };
      const flightMs = rain ? FIRE_RAIN.flightMs : Math.max(140, Math.round(1000 * distance(grip,storm) / STORM.flightSpeed));
      this.sendBolt(rt, {
        actionId:h.actionId, actorId:rt.sessionId, targetId:lock.id, projectile:"arrow",
        x:grip.x, y:grip.y, launchedAt:h.at,
        ...(rain ? {rain:{...storm,flightMs}} : {tempest:{...storm,flightMs}}),
      } satisfies import("@upclass/shared").MageBoltEvent);
      const waves = rain ? FIRE_RAIN.waves : STORM.pulses+1;
      for (let i=0; i<waves; ++i) {
        this.pendingHits.push({...h, storm, at:h.at+flightMs+i*area.intervalMs, hitIndex:i,
          baseDamage:rain ? ARCHER_BASIC.beats[0].damage : tempestDamage(rank,i)});
      }
      return;
    }

    // Pick once on landing. Leaving the circle dodges subsequent beats. Never hit a respawn.
    const inside = (m:MonsterBrain) => m.alive && !m.shieldedFrom(p) &&
      distance(eye,m.state) <= area.radius && lineOfSight(this.cfg.sight,eye,m.state);
    if (!eye.targets) {
      const pack = [...this.targets(rt).values()].filter(inside)
        .sort((a,b) => distance(eye,a.state) - distance(eye,b.state) || a.id.localeCompare(b.id));
      eye.targets = new Map(pack.slice(0,area.targets).map(m => [m.id,m.spawnSeq]));
    }
    for (const [id,spawn] of eye.targets) {
      const m = this.targets(rt).get(id);
      if (m && m.spawnSeq === spawn && inside(m)) this.hitMonster(rt,m,{...h,targetId:id});
    }
    this.finishArrowBeat(rt,h);
  }

  /** (G3.14) ธนูตีปกติที่ล็อกเป้า: ตัวอื่นที่ยืนขวางแนวข้างหน้าเป้าในช่วงที่ลูกเพิ่งบินผ่าน */
  private arrowBlocker(rt: PlayerRuntime, flight: MageFlight, before: Point & { traveled: number }, target: MonsterBrain): MonsterBrain | undefined {
    const shot = flight.shot!, from = flight.from!;
    const left = distance(shot, { x: target.state.x, y: target.state.y - (AIM_HEIGHT[target.def.codexKey ?? ""] ?? 30) });
    const total = Math.max(1, shot.traveled + left);
    const reach = distance(from, target.state);
    const others = [...this.targets(rt).values()].filter((o) => o !== target && distance(from, o.state) < reach - 10);
    return firstOnPath(from, part({ a: from, b: target.state }, before.traveled / total, shot.traveled / total), { a: before, b: shot },
      others, this.cfg.sight, (o) => o.def.bodyRadius * BLOCK_PART);
  }

  /**
   * ลูกธนูหรือลูกเวทเป้าเดี่ยวถึงตัวมอน
   * (G3.14 เจ้าของสั่ง 27 ธ.ค.) ลูกธนูโดนตัวเดียว ไม่กระจาย · ลูกเวทแตกโดนตัวข้างรอบจุดโดน (G3.9) · ยิงกระจาย (volley) แตกเป็นหลายลูกอยู่แล้ว
   */
  private landBasicShot(rt: PlayerRuntime, m: MonsterBrain, h: PendingHit) {
    const impact = { x: m.state.x, y: m.state.y };
    this.hitMonster(rt, m, h);
    if (rt.state.archerTrial) this.finishArrowBeat(rt, h);
    else this.splashAround(rt, m, h, impact, () => GROUP_HITS.ranged.sidePct / 100);
  }

  pathFx(rt:PlayerRuntime,data:object){
    this.sendFight("archerFx",data,()=>({at:[rt.state],always:sid=>sid===rt.sessionId}));
  }
  pathEmber(rt:PlayerRuntime){return emberPercent(this.skillRank(rt,EMBER.id))}
  nightSight(a:Point,b:Point){return lineOfSight(this.cfg.sight,a,b)}
  pathLater(rt:PlayerRuntime,delay:number,task:()=>void){
    this.pendingHits.push({sessionId:rt.sessionId,at:this.now+delay,hitIndex:0,angle:0,actionId:"",
      move:ARCHER_BASIC,beat:ARCHER_BASIC.beats[0],cast:new CastProgress(0),pathTask:task});
  }
  private resolveHit(h: PendingHit) {
    const rt = this.runtimes.get(h.sessionId);
    if (!rt || rt.state.hp <= 0) return;
    const p = rt.state;
    const duel=this.duels.get(rt);
    if(duel && !duel.ready(this.now)) return;
    if(h.pathTask){
      if(!duel&&!p.disconnected&&!this.exits.isFrozen(rt.playerId,this.now))h.pathTask();
      return;
    }
    if (h.mage541) return this.resolveMage541(rt,h,h.mage541);
    if (h.air) {
      if (p.disconnected || this.exits.isFrozen(rt.playerId, this.now)) return;
      if (!h.air.flight) {
        const shot = releaseAir(p, h.angle, this.cfg.sight, this.now);
        this.sendBolt(rt, { actionId: h.actionId, actorId: rt.sessionId, targetId: "", x: shot.x, y: shot.y, launchedAt: h.at, air: shot.to,
          ...(p.archerTrial ? { projectile: "arrow" as const } : {}) } satisfies import("@upclass/shared").MageBoltEvent);
        h.air.flight = launchAir(p, shot, shot.to, p.archerTrial, h.at);
      }
      const met = flyAir(h.air.flight, this.now, this.targets(rt).values(), this.cfg.sight);
      h.at = this.now;
      if (met === "fly") this.pendingHits.push(h);
      else if (met !== "gone") this.landBasicShot(rt, met, { ...h, targetId: met.id });
      return;
    }
    if (h.move.moveId === TEMPEST.id || h.move.moveId === RAIN.id) return this.resolveArrowArea(rt,h);
    if (h.mage && h.targetId && h.move.moveId === PIERCE.id) {
      if (!p.archerTrial || p.disconnected || this.exits.isFrozen(rt.playerId, this.now)) return;
      if (!h.pierce) {
        const lock = this.targets(rt).get(h.targetId);
        if (!canCast(p, lock, this.cfg.sight, this.now) || lock.spawnSeq !== h.mage.spawn) return;
        p.facing = angleTo(p, lock.state);
        const grip = h.mage.shot = releaseArrow(p, lock, h.at);
        h.pierce = firePierce(p,lock.state,this.cfg.sight,h.at,archerRangeFactor(p,this.now));
        this.sendBolt(rt, {
          actionId:h.actionId, actorId:rt.sessionId, targetId:lock.id, projectile:"arrow",
          x:grip.x, y:grip.y, launchedAt:h.at, pierce:h.pierce.ray,
        } satisfies import("@upclass/shared").MageBoltEvent);
      }
      const flight = h.pierce;
      h.at = this.now;
      for (const {m} of pierceContacts(flight,this.now,this.targets(rt).values(),this.cfg.sight)) {
        const hitIndex = flight.pierced.size;
        flight.pierced.add(m.id);
        this.hitMonster(rt,m,{...h,hitIndex,targetId:m.id});
      }
      this.finishArrowBeat(rt,h);
      if (flight.traveled < flight.ray.length && flight.pierced.size < PIERCE_PATH.targets) this.pendingHits.push(h);
      return;
    }
    if (h.mage && h.targetId) {
      const m = this.targets(rt).get(h.targetId);
      if (!rangedTrial(p) || p.disconnected || this.exits.isFrozen(rt.playerId, this.now) ||
          !m?.alive || m.shieldedFrom(p) || m.spawnSeq !== h.mage.spawn) return;
      if (!h.mage.shot) {
        if (!canCast(p, m, this.cfg.sight, this.now)) return;
        p.facing = angleTo(p, m.state);
        const shot = h.mage.shot = (p.archerTrial ? releaseArrow : releaseBolt)(p, m, h.at);
        if (rt.growth.clericTrial) Object.assign(shot,clericTip(p,m.state,m.def.codexKey,!!p.gear.get("right-hand")));
        h.mage.from = { x: p.x, y: p.y };
        this.sendBolt(rt, {
          actionId: h.actionId, actorId: rt.sessionId, targetId: m.id, x: shot.x, y: shot.y, launchedAt: h.at,
          ...(p.archerTrial ? { projectile: "arrow" as const } : {}),
          ...(h.fireRank ? { fireArrow:true } : {}),
          ...(h.thornRank ? { thornArrow:true } : {}),
          ...(h.seedRank ? { seedArrow:true } : {}),
          ...(h.windRank ? { arrowIndex: h.hitIndex } : {}),
        } satisfies import("@upclass/shared").MageBoltEvent);
      }
      const before = { x: h.mage.shot.x, y: h.mage.shot.y, traveled: h.mage.shot.traveled };
      const result = advanceBolt(h.mage.shot, m, this.now, p.archerTrial);
      h.at = this.now;
      if (h.move.moveId === ARCHER_BASIC.moveId) {
        const blocker = this.arrowBlocker(rt, h.mage, before, m);
        if (blocker) return this.landBasicShot(rt, blocker, { ...h, targetId: blocker.id });
      }
      if (result === "fly") this.pendingHits.push(h);
      if (result === "hit") {
        if (h.thornRank || h.fireRank || h.seedRank) return this.spreadArrow(rt,m,h);
        if (h.windRank && h.hitIndex === 0) this.splitVolley(rt, m, h, h.windRank);
        this.landBasicShot(rt, m, h);
      }
      return;
    }
    if (h.knife || h.toxin) return this.resolveKnife(rt,h);
    if (h.assassinSpawn !== undefined) {
      const m = h.targetId ? this.targets(rt).get(h.targetId) : undefined;
      if (!m?.alive || m.spawnSeq !== h.assassinSpawn || !p.assassinTrial || m.shieldedFrom(p)) return;
      const t = m.state;
      if (distance(p,t) > h.beat.reach + m.def.bodyRadius || !lineOfSight(this.cfg.collision,p,t)) return;
      if ((t.x-p.x)*Math.cos(h.angle)+(t.y-p.y)*Math.sin(h.angle) < -PLAYER.bodyRadius) return;
      this.hitMonster(rt,m,h);
      return;
    }
    if (h.move.targeting === "lock") {
      const m = h.targetId ? this.targets(rt).get(h.targetId) : undefined;
      // เป้าต้องยังอยู่ในระยะตอนถึงจังหวะโดน ไม่อย่างนั้นฟันวืด
      if (!m || !m.alive || distance(p, m.state) > h.beat.reach + WARRIOR_COMBAT.reachTolerance) return;
      const swing: AreaShape = { shape: "cone", x: p.x, y: p.y, radius: h.beat.reach, angle: angleTo(p, m.state), spread: GROUP_HITS.melee.arcDeg * Math.PI / 180 };
      this.hitMonster(rt, m, h);
      // (G3.9) ตีปกติดาบและ Novice: ตัวอื่นในวงดาบ (พัดหน้าตัวไปทางตัวหลัก รัศมีเท่าระยะตีของจังหวะนี้) โดนด้วย
      this.groupHits(rt, m, h, (o) => isInArea(swing, o.state.x, o.state.y, o.def.bodyRadius), p, GROUP_HITS.melee.maxTargets, () => GROUP_HITS.melee.sidePct / 100);
      return;
    }
    // (G5.16) ตั้งโล่ คำรามท้ารบ: ไม่มีดาเมจ
    if (h.move.moveId === WARRIOR_VALOR.moveId) {
      const allies = this.duels.has(rt) ? [] : this.party?.killPartyOf()(rt.playerId)?.eligible ?? [];
      const pct = traitValue("valor", this.skillRank(rt, h.move.moveId));
      const area = skillArea(h.move, p, h.angle);
      if (!area) return;
      for (const other of this.runtimes.values()) {
        const q = other.state;
        if (q.hp <= 0 || q.disconnected || (other !== rt && (this.duels.has(other) || !allies.includes(other.playerId)))) continue;
        if (isInArea(area, q.x, q.y, 0)) other.banners.set(rt.playerId, { pct, until: h.at + (h.cast.tier === 2 ? B.valor.seconds * 1000 : 10000) });
      }
      return;
    }
    if (h.move.guard) return this.startGuard(rt, h);
    if (h.move.taunt) return this.rally(rt, h);
    if (h.move.targeting !== "cone") return this.resolveAreaHit(rt, h);
    const area: AreaShape = { shape: "cone", x: p.x, y: p.y, radius: h.beat.reach, angle: h.angle, spread: h.move.spread ?? Math.PI / 2 };
    const inside = [...this.targets(rt).values()]
      .filter((m) => m.alive && isInArea(area, m.state.x, m.state.y, m.def.bodyRadius))
      .sort((a, b) => distance(p, a.state) - distance(p, b.state))
      .slice(0, WARRIOR_COMBAT.maxTargetsPerBeat);
    // (G3.9 หัวหน้าสั่งคืน 25 ธ.ค.) ท่ากวาดโดนเต็มทุกตัว สูงสุด 8 เหมือนเดิม · ตัวข้าง 70% ใช้เฉพาะตีปกติและผ่าหนัก
    for (const m of inside) if (m.alive) this.hitMonster(rt, m, h);
  }

  /**
   * (G3.9 แชมป์ ทีม H 25 ธ.ค.) ตีหมู่: มอนตัวอื่นที่ inside บอกว่าโดน เรียงจากใกล้ from รวมตัวหลักไม่เกิน max ตัว · เซิร์ฟเวอร์เลือกเอง
   * ฮิตข้างได้รหัสจังหวะของตัวเอง (groupHitIndex) ดาเมจคูณ factorOf และไม่นับสะสม (hitMonster group)
   */
  private groupHits(rt: PlayerRuntime, main: MonsterBrain, h: PendingHit, inside: (m: MonsterBrain) => boolean, from: Point, max: number, factorOf: (m: MonsterBrain) => number) {
    const p = rt.state;
    [...this.targets(rt).values()]
      .filter((m) => m !== main && m.alive && !m.shieldedFrom(p) && inside(m) && lineOfSight(this.cfg.sight, from, m.state))
      .sort((a, b) => distance(from, a.state) - distance(from, b.state))
      .slice(0, Math.max(0, max - 1))
      .forEach((m, k) => { if (m.alive) this.hitMonster(rt, m, { ...h, hitIndex: groupHitIndex(h.hitIndex, k), targetId: m.id }, factorOf(m), true); });
  }

  /** (G3.9) ลูกเวทและเวท 541 เป้าเดี่ยว: กระจายรอบจุดโดน รัศมี GROUP_HITS.ranged.radius */
  private splashAround(rt: PlayerRuntime, main: MonsterBrain, h: PendingHit, impact: Point, factorOf: (m: MonsterBrain) => number) {
    const area: AreaShape = { shape: "circle", x: impact.x, y: impact.y, radius: GROUP_HITS.ranged.radius };
    this.groupHits(rt, main, h, (m) => isInArea(area, m.state.x, m.state.y, m.def.bodyRadius), impact, GROUP_HITS.ranged.maxTargets, factorOf);
  }

  // Each blade has its own sweep history. The shared cast still limits distinct victims.
  private flyingKnife(rt:PlayerRuntime,h:PendingHit,kind:"gust"|"mist"|"maze") {
    const p=rt.state, k=h.knife!, world=this.cfg.collision, mobs=this.targets(rt);
    const primary=k.primary ? mobs.get(k.primary) : undefined;
    const lock=primary?.alive && primary.spawnSeq===k.spawn ? primary : undefined;
    const visible=(m:MonsterBrain,from:Point)=>m.alive && !m.shieldedFrom(p) && lineOfSight(world,from,m.state);
    const cap=KNIFE_MOVES.get(h.move.moveId)!.cap;
    if(!h.flight){
      const origin={x:p.x,y:p.y};
      if(kind==="maze" && (!lock || distance(p,lock.state)>KNIFE_THROW_RANGE || !visible(lock,p)))return;
      const aim=lock?.state ?? k.aim;
      const angle=kind==="gust" ? h.angle : angleTo(p,aim);
      const reach=kind==="gust" ? WIND_BLADE.reach : Math.min(h.beat.reach,distance(p,aim));
      let length=0;
      const to={...origin};
      while(length<reach){
        const d=Math.min(reach,length+4);
        const x=p.x+d*Math.cos(angle),y=p.y+d*Math.sin(angle);
        if(x<0 || y<0 || x>=world.width || y>=world.height || isBlocked(world,x,y,1))break;
        to.x=x;to.y=y;length=d;
      }
      if(kind==="maze" && length<reach)return;
      const duration=kind==="gust" ? Math.max(1,(length-WIND_BLADE.close)*1000/WIND_BLADE.speed)
        : kind==="mist" ? 220+length*.55 : 145+length*.34;
      h.flight={origin,to,at:h.at,duration};
      if(kind==="gust")h.flight.wind={previous:0,struck:new Set()};
      if(kind==="mist")h.flight.pool=new Map();
      this.sendBolt(rt,{actionId:h.actionId, actorId:rt.sessionId, targetId:lock?.id??"",
        ...origin, launchedAt:h.at, knifeFlight:{kind,...to,flightMs:duration,index:h.hitIndex}} satisfies MageBoltEvent);
    }
    const f=h.flight, age=this.now-f.at;
    if(f.wind){
      const wave=f.wind;
      const front=Math.min(distance(f.origin,f.to),WIND_BLADE.close+WIND_BLADE.speed*age/1000);
      const touched=[...mobs.values()].filter(m=>!wave.struck.has(m.id) &&
        gustContact(f.origin,h.angle,m.state,wave.previous,front) && visible(m,f.origin))
        .sort((a,b)=>distance(f.origin,a.state)-distance(f.origin,b.state));
      for(const m of touched){
        if(!k.victims.has(m.id) && k.victims.size<cap) k.victims.set(m.id,m.spawnSeq);
        if(k.victims.get(m.id)!==m.spawnSeq)continue;
        wave.struck.add(m.id);
        this.hitMonster(rt,m,{...h,at:this.now});
      }
      wave.previous=front;
      if(age<f.duration && wave.struck.size<cap)this.pendingHits.push(h);
      return;
    }
    if(age<f.duration){
      h.at=f.at+f.duration;
      this.pendingHits.push(h);
      return;
    }
    if(!f.pool){
      if(lock && visible(lock,f.origin) && distance(f.origin,lock.state)<=KNIFE_THROW_RANGE)
        this.hitMonster(rt,lock,{...h,at:this.now});
      return;
    }
    // Sample occupancy every simulation tick. Entering mid-pulse damages immediately,
    // exiting stops ground damage, and re-entry never resets the per-spawn timer.
    if(age>=f.duration+POISON_POOL.durationMs)return;
    const inside=[...mobs.values()].filter(m=>distance(f.to,m.state)<=POISON_POOL.radius && visible(m,f.to))
      .sort((a,b)=>distance(f.to,a.state)-distance(f.to,b.state)).slice(0,cap);
    for(const m of inside){
      let contact=f.pool.get(m.id);
      if(!contact || contact.spawn!==m.spawnSeq){
        contact={next:this.now,count:0,spawn:m.spawnSeq};
        f.pool.set(m.id,contact);
      }
      if(this.now<contact.next)continue;
      contact.next=this.now+POISON_POOL.tickMs;
      this.hitMonster(rt,m,{...h,at:this.now,hitIndex:contact.count++});
    }
    h.at=this.now;
    this.pendingHits.push(h);
  }

  private resolveKnife(rt:PlayerRuntime,h:PendingHit) {
    const p=rt.state, pool=this.targets(rt);
    if (!p.assassinTrial || p.disconnected || this.exits.isFrozen(rt.playerId,this.now)) return;
    if (h.toxin) {
      const m=pool.get(h.targetId!);
      if (m?.alive && m.spawnSeq===h.toxin.spawn && !m.shieldedFrom(p) && rt.venom?.get(m.id)===h.toxin)
        this.hitMonster(rt,m,h);
      return;
    }
    const k=h.knife!, move=KNIFE_MOVES.get(h.move.moveId)!;
    if (move.moveId===D.step.id) {
      p.stepUntil=h.at+STEP_DURATION;
      p.stepRank=this.skillRank(rt,D.step.id);
      return;
    }
    if(move.moveId===D.gust.id)return this.flyingKnife(rt,h,"gust");
    if(move.moveId===D.mist.id)return this.flyingKnife(rt,h,"mist");
    if(move.moveId===D.maze.id)return this.flyingKnife(rt,h,"maze");
    const lunge=move.moveId===D.lunge.id;
    const primary=k.primary ? pool.get(k.primary) : undefined;
    const visible=(m:MonsterBrain)=>m.alive && !m.shieldedFrom(p) && lineOfSight(this.cfg.collision,p,m.state);
    if (lunge && (!primary || primary.spawnSeq!==k.spawn || !visible(primary) || distance(p,primary.state)>SHADOW_SPLASH+this.shadowGap(primary)-52)) return;
    const area:AreaShape=move.spread
      ? {shape:"cone",x:p.x,y:p.y,angle:h.angle,radius:h.beat.reach,spread:move.spread}
      : {shape:"circle",x:p.x,y:p.y,radius:h.beat.reach};
    const targets=[...pool.values()].filter(m=>
      (lunge ? distance(primary!.state,m.state)<=SHADOW_SPLASH : isInArea(area,m.state.x,m.state.y,0)) && visible(m))
      .sort((a,b)=>Number(b===primary)-Number(a===primary) || distance(p,a.state)-distance(p,b.state));
    for (const m of targets) {
      if (!k.victims.has(m.id) && k.victims.size<move.cap) k.victims.set(m.id,m.spawnSeq);
      if (k.victims.get(m.id)!==m.spawnSeq) continue;
      let factor=lunge && m!==primary ? .5 : 1;
      if (move.moveId===D.cross.id && m===primary && m.spawnSeq===k.spawn) {
        const shadow=rt.shadows?.get(m.id);
        if (shadow && shadow.spawn===m.spawnSeq && shadow.until>=h.at)
          k.bonus=markBonus(this.skillRank(rt,D.mark.id));
        factor+= (k.bonus??0)/100;
      }
      this.hitMonster(rt,m,h,factor);
    }
  }

  private knifeContact(rt:PlayerRuntime,m:MonsterBrain,h:PendingHit,hit:HitEvent,killed:boolean) {
    const id=h.move.moveId, k=h.knife;
    if (id===D.cross.id && k?.bonus && k.primary===m.id && k.spawn===m.spawnSeq && rt.shadows?.delete(m.id)) {
      hit.knife={consume:true,breakAt:{x:m.state.x,y:m.state.y}};
    }
    if (killed) {
      rt.shadows?.delete(m.id); rt.venom?.delete(m.id);
      const rank=this.skillRank(rt,D.breath.id);
      if (rank && !(m instanceof DuelTarget) && (rt.breathAt??0)<=this.now) {
        const before=rt.growth.mp;
        this.restoreMp(rt,breathMp(rank));
        rt.breathAt=this.now+breathDelay(rank);
        hit.knife={...hit.knife,mp:rt.growth.mp-before};
      }
      return;
    }
    if (!k) return;
    // One poison per caster. The floor deals separate damage, so its later
    // pulses must not keep postponing the three poison ticks.
    const poisons=id===D.venom.id || id===D.maze.id || (id===D.mist.id && h.hitIndex===0);
    const rank=poisons ? this.skillRank(rt,D.venom.id) : 0;
    if (rank) {
      const toxin={spawn:m.spawnSeq,until:h.at+3000,rank};
      (rt.venom??=new Map()).set(m.id,toxin);
      hit.knife={poison:true};
      const percent=poisonPercent(rank,this.skillRank(rt,D.deep.id));
      for (let i=1;i<=3;i++) this.pendingHits.push({
        ...h, knife:undefined, flight:undefined, toxin, at:h.at+1000*i, hitIndex:10+i,
        targetId:m.id, baseDamage:splitCut(percent,0,1),
      });
    }
    if (k.primary!==m.id || k.spawn!==m.spawnSeq) return;
    if (id===D.lunge.id) {
      (rt.shadows??=new Map()).set(m.id,{spawn:m.spawnSeq,until:h.at+4000,rank:1});
      hit.knife={mark:true};
    }
  }

  /**
   * ผู้เล่นตีโดนมอน 1 ครั้ง · factor = สัดส่วนดาเมจ (เป้ารองของผ่าหนัก)
   * (G6.10 แชมป์) มอนมีโล่และห้องเปิด BREAK: หักโล่ก่อน ส่วนเกินเข้า HP โล่แตก = สตัน (ใช้เวลาจังหวะโดน h.at)
   *   เครดิต EXP = โล่ที่หักจริง + HP ที่หักจริง (ชั่วคราว รอเจ้าของ · หัวหน้าตัดสิน 15 ธ.ค. 2026)
   * (G5.13–G5.15) ฮิตรหัสเดิม (ผู้ตี ท่า จังหวะ มอน รุ่นการเกิด) คิดครั้งเดียว · ตัวที่รอดได้ผลเสริมของจังหวะ (ขัดท่า กระเด็น สตัน)
   */
  private hitMonster(rt: PlayerRuntime, m: MonsterBrain, h: PendingHit, factor = 1, group = false) {
    if(m instanceof OakBrain && (!m.alive || this.now>=m.visit.ends || distance(rt.state,m.home)>BOSS_ARENA ||
      !this.bossAim.counts(m,rt.playerId,h.actionId)))return;
    if (!m.acceptHit(shieldHitKey(rt.playerId, h.actionId, h.hitIndex, m.id, m.spawnSeq))) return;
    rt.fightAt = this.now;
    if (!(m instanceof DuelTarget)) rt.monsterAt = this.now;
    // Commit only after acceptHit. Secondary lightning never increments the combo.
    // (G3.9) group = ฮิตข้างของตีหมู่: ไม่นับโต้กลับ ดาบคม ล่า ถ่าน น้ำค้าง ชีพจร ระเบิดตอนฆ่า และสถานะเวท
    const basic = h.move.moveId === "warrior.basic" && h.hitIndex === 0 && !group;
    const counter = basic && rt.counterUntil > h.at ? traitValue("riposte", this.skillRank(rt, "warrior.riposte")) : 0;
    if (counter && --rt.counters <= 0) rt.counterUntil = 0;
    const execute = h.move.moveId === "warrior.cleave" && h.cast.tier === 2 && m.state.hp * 100 < m.state.maxHp * B.cleave.executeBelow;
    const fracture = this.fractured.get(m);
    const vulnerable = fracture && fracture.spawn === m.spawnSeq && fracture.until > h.at;
    let banner = 0;
    for (const b of rt.banners.values()) if (b.until > h.at) banner = Math.max(banner, b.pct);
    const effects = gearEffectsOn();
    const stats = seatCombatStats(rt.growth, rt.state.level);
    // (G4.37) ออปชั่นดาเมจและลดโล่มอน: ทาง Novice (ทุกตัวละครออนไลน์) ใช้เสมอ เหมือน guard ตอนโดนตี
    const bonus = effects || rt.growth.noviceProfile ? rt.growth.worn.bonus : undefined;
    const baseline = warriorCombatStats({level:rt.state.level, jobId:rt.growth.jobId, stats:STAT_GROWTH.stats.base},false);
    const role = stats.openingClass;
    // Use one class-balance decision for normal arrows, skill shares and passive bonuses.
    // The released environment enables it; legacy rooms keep their original reference damage.
    const ranged = role ?? (rt.growth.noviceProfile ? (rt.state.archerTrial ? "archer" : rt.state.mageTrial ? "mage" : undefined) : undefined);
    // (G4.59 เจ้าของสั่ง 2 ม.ค. 2027) โจมตีปกติของ Mage และ Cleric ใช้พลังโจมตี (ATK) กับเจาะเกราะ ไม่ใช้ INT · สกิลใช้พลังโจมตีเวทเหมือนเดิม
    const wand = rt.growth.noviceProfile && rt.state.mageTrial && h.move.moveId === MAGE_BASIC.moveId && h.baseDamage === undefined && !h.sourceSkillId; // สกิลของ Cleric ใช้รหัสท่าเดียวกันแต่มีดาเมจของตัวเอง
    if(rt.state.soulBinder)factor*=soul.multiplier(rt,m,h,this.now);
    const magic = (rt.state.mageTrial && !wand) || !!h.soulSpell || h.necroSource==="summon";
    const basePower = wand ? NOVICE.casterBasic : (h.baseDamage ?? (ranged ? basicPower(ranged, h.move.moveId, h.beat.damage) : h.beat.damage)) * (ranged ? rangedSkillScale(h.move.moveId) : 1);
    const power = rt.growth.noviceProfile ? (magic ? stats.matk : stats.atk) / 10
      : role ? openingFactor(role,rt.state.level,stats) : rt.growth.combatLive ? attackFactor(stats.atk)
      : effects ? meadowAttackFactor(rt.state.level,rt.state.mageTrial,{atk:stats.atk-baseline.atk,matk:stats.matk-baseline.matk})
      : playerAttackMultiplier(rt.state.level) + (rt.state.mageTrial ? rt.growth.gearBonus.matk : rt.growth.gearBonus.atk) / referenceCombatStats().atk;
    const pathRoll=archerIIPlayable&&rt.state.archerPath&&!(m instanceof DuelTarget)?Path.roll(rt,h,this.now,m):undefined;
    const roll = rollPlayerDamage({
      baseDamage: Math.round(basePower * (pathRoll?.power??1) * factor * (execute ? 1 + B.cleave.executePct / 100 : 1) * (1 + (counter + banner) / 100) * (vulnerable ? 1.1 : 1)),
      level: rt.state.level,
      rng: this.rng,
      // (G4.28) สาย Novice: โอกาสและดาเมจคริติคอลจากค่าพลังเสมอ แม้สวิตช์ผลอุปกรณ์ปิด · ทางอื่นเหมือนเดิม
      criticalChance: (pathRoll?.extra??0)+(rt.growth.noviceProfile || effects ? stats.critPct / 100 : WARRIOR_COMBAT.criticalChance)
        + (rt.state.assassinTrial ? critPoints(this.skillRank(rt,D.critical.id))/100 : 0),
      criticalMultiplier: (pathRoll?.mult??0)+(rt.growth.noviceProfile ? (stats.critDamagePct ?? WARRIOR_COMBAT.criticalMultiplier * 100) / 100 : WARRIOR_COMBAT.criticalMultiplier),
      attackFactor: power,
    });
    // Rain uses the same roll as the shooter's basic attack, then takes one share.
    let damage = h.move.moveId === RAIN.id && h.fireRank
      ? rainDamage(h.fireRank, h.hitIndex, roll.damage) : roll.damage;
    if(h.executeNight&&pathRoll)damage+=Math.round(ARCHER_BASIC.beats[0].damage*power*h.executeNight/100);
    if (h.thornRank && h.thornOrigin) {
      damage=Math.round(roll.damage * thornPercent(h.thornRank,h.thornOrigin.combo) / 100);
    }
    if (h.seedRank) {
      const share=h.hitIndex===0 ? 1 : SEED_POD.splashPct/100;
      damage=Math.round(roll.damage*seedPercent(h.seedRank)*share/100);
    }
    const empowered = rt.state.archerTrial && !h.burstRank && rt.state.burstUntil > this.now;
    if (h.burstRank) damage = Math.round(roll.damage * burstPercent(h.burstRank) / 100);
    else if (empowered && h.move.moveId === ARCHER_BASIC.moveId) {
      damage = Math.round(roll.damage * (100 + FIRE_BURST.basicBonusPct) / 100);
    }
    // Check before Brand applies/refreshes its mark. Rain's three beats share
    // CastProgress, while overlapping casts have independent victim sets.
    const mark = h.emberPct && !group ? rt.brands.get(m.id) : undefined;
    const emberPct = mark && mark.spawn === m.spawnSeq && mark.until > this.now
      && !h.cast.emberTargets?.has(m.id) ? h.emberPct : 0;
    if (emberPct) {
      // A fixed share of a noncritical arrow, independent of splash, hit count and crit.
      const arrow = Math.round((ranged ? basicPower(ranged,ARCHER_BASIC.moveId,ARCHER_BASIC.beats[0].damage) : ARCHER_BASIC.beats[0].damage) * power);
      damage += Math.round(arrow * emberPct / 100);
    }
    damage += rt.growth.fractions.take("damage",damage,bonus?.damage ?? 0);
    const s = m.state;
    // (G6.91) มอนที่เลิกไล่ไม่รับดาเมจเฉพาะจากคนที่ยืนอีกฝั่งลำธาร
    const immune = m.shieldedFrom(rt.state);
    const hit: HitEvent = { actionId: h.actionId, hitIndex: h.hitIndex, targetId: m.id, targetKind: "monster", damage: 0, critical: roll.critical, hpAfter: 0, killed: false };
    if (h.mage541?.pillar?.center) hit.pillarCenter = h.mage541.pillar.center;
    const spell=h.mage541;
    if (spell && isEarthCast(h.move.moveId)) hit.magePath={from:spell.origin,to:spell.focus};
    if (spell?.line?.focus) hit.magePath={from:spell.origin,to:spell.line.focus};
    if (spell && h.move.moveId===FROST_NOVA) hit.magePath={from:spell.origin,to:spell.origin};
    if (spell && h.move.moveId===CHAIN_LIGHTNING) {
      hit.magePath={from:h.hitIndex===0 ? spell.origin : spell.focus,to:{x:m.state.x,y:m.state.y}};
    }
    if (h.cast.hunt && !group && !h.burstRank && !immune && damage > 0) {
      const arrowScale = ranged ? basicPower(ranged,ARCHER_BASIC.moveId,ARCHER_BASIC.beats[0].damage) / ARCHER_BASIC.beats[0].damage : 1;
      const hunt = contactMark(rt,h.cast,m.id,m.spawnSeq,power * arrowScale);
      if (hunt) {
        damage += hunt.bonus;
        hit.huntMark = {casterId:rt.sessionId,count:hunt.count,bonusPct:hunt.bonusPct,x:s.x,y:s.y};
      }
    }
    if ((factor !== 1 && !h.knife?.bonus) || group) hit.side = true;
    // (G4.28) เกราะมอนและเจาะเกราะของสาย Novice: คูณครั้งเดียวต่อการโดน ก่อนโล่และ BREAK
    // ส่วนที่มาจากการโดนนี้ (ฝน หนาม เมล็ด ระเบิด ถ่าน ล่า ผลอุปกรณ์ เวท 541 และไฟไหม้แต่ละจังหวะที่เข้าทางนี้) รวมอยู่ใน damage แล้ว
    if (!(m instanceof DuelTarget) && (rt.growth.noviceProfile || m instanceof OakBrain) && damage > 0) {
      // (G4.53) ตีด้วย MATK (สกิลของ Mage และ Cleric) ใช้เจาะเกราะเวท · อาชีพอื่นใช้เจาะเกราะ · (G4.59) โจมตีปกติของสองอาชีพนี้ใช้เจาะเกราะ
      const pen = (magic ? stats.magicPenetrationPct : stats.penetrationPct) ?? 0;
      const armor = monsterArmorFactor(m.def.level ?? 1, pen+(pathRoll?.pen??0), m instanceof OakBrain ? m.calendar.boss.defense : undefined);
      if (armor !== 1) damage = Math.max(1, Math.round(damage * armor));
      // (G3.10) มอนเลเวลสูงกว่าผู้เล่นเกิน HIGHER_MONSTER.freeLevels: ดาเมจลดตามระยะห่างเลเวล คูณครั้งเดียวต่อการโดน ก่อนโล่และ BREAK
      const over = higherMonsterDamagePct(rt.state.level, m.def.level ?? 1);
      if (over < 100) damage = Math.max(1, Math.round(damage * over / 100));
    }
    // (G3.5) ธาตุชนะทาง/แพ้ทาง: คูณครั้งเดียวต่อการโดน ก่อนโล่และ BREAK · Novice/Warrior ตีธรรมดา (×1) · ไฟไหม้แต่ละจังหวะคิดจากท่าต้นทางครั้งเดียว
    const attackElement = attackElementOf({ jobId: rt.growth.jobId, moveId: h.move.moveId, burst: !!h.burstRank });
    const elementSide = damage > 0 && !immune ? elementEdge(attackElement, m.def.element) : "normal";
    if (elementSide !== "normal") {
      damage = Math.max(1, Math.round(damage * ELEMENT_EDGE_MULTIPLIER[elementSide]));
      hit.element = { edge: elementSide, attack: attackElement };
    }
    const shieldDef = immune ? undefined : m.shieldForHit(h.at,rt.growth.worn.breakWindowPct);
    // BREAK can clear the windup, so resolve an interrupt before draining the shield.
    if (!immune && h.beat.interrupt && m.interrupt()) {
      hit.interrupted = true;
      const riposte = this.skillRank(rt, "warrior.riposte");
      if (riposte) {
        rt.counterUntil = h.at + (bonusTier(riposte) ? B.riposte.seconds * 1000 : 5000);
        rt.counters = bonusTier(riposte) === 2 ? B.riposte.attacks : 1;
      }
      if (h.cast.tier === 2 && !h.cast.interrupted) this.restoreMp(rt, B.bash.mp);
      h.cast.interrupted = true;
    }
    let killed: boolean;
    if (shieldDef) {
      const extra = s.shield > 0 ? rt.growth.fractions.take("break",damage,bonus?.break ?? 0) : 0;
      // (G3.10) ดาเมจแบ่งลงโล่กับเลือด: ตัวคูณโล่ของมอน (เสียหลัก > 1) เพิ่มแค่ส่วนที่ลงโล่ ไม่ล้นเป็นดาเมจเลือด · ตั้งการ์ด (< 1) ลดทั้งฮิตแบบเดิม
      const guard = s.shield > 0 ? m.shieldFactor(h.at,rt.state) : 1;
      const shieldDamage = m.absorbShell(guard < 1 ? Math.round(damage*guard) : damage);
      const r = applyShieldHit({ hp: s.hp, shield: s.shield, stunUntil: s.stunUntil }, shieldDef, shieldDamage, h.at,
        Math.max(0, guard - 1) + (h.move.moveId === "warrior.bash" && h.cast.tier ? B.bash.breakPct / 100 : 0) + extra / Math.max(1,damage),
        m instanceof OakBrain ? 65 : this.cfg.shieldSplitPct);
      s.hp = r.hpAfter;
      s.shield = r.shieldAfter;
      if (r.broke && !r.killed) m.shieldBroke(r.stunUntil);
      else s.stunUntil = r.stunUntil;
      m.onDamaged(rt.playerId, rt.sessionId, r.credit, rt.state, h.push ?? h.beat.push, this.now);
      hit.damage = r.absorbed + r.dealt;
      hit.absorbed = r.absorbed;
      hit.shieldAfter = s.shield;
      hit.broke = r.broke;
      hit.bonusPct = r.bonusPct;
      hit.stunUntil = r.stunUntil;
      killed = r.killed;
    } else {
      if (m instanceof DuelTarget) {
        const defender=m.defender;
        if (!m.seat.ready(this.now) || !m.seat.inside(defender.state) || !m.seat.inside(rt.state)) return;
        hit.targetKind="player";
        if(this.evades(defender,damage,rt.state.soulBinder && h.necroSource!=="summon" ? soul.sight(rt) : 0)) hit.dodged=true;
        else {
          const keeper=this.keeperOf(defender.sessionId);
          keeper.now=this.now;
          const reduced=keeper.defend(defender,damage,m.seat.self.hp);
          if(defender.state.soulBinder)soul.ward(defender,this.now,reduced);
          if(reduced.guarded || reduced.absorbed) hit.guarded=true;
          if(reduced.absorbed) hit.absorbed=reduced.absorbed;
          hit.damage=m.seat.hit(reduced.amount-reduced.absorbed,this.now,h.actionId);
        }
        s.hp=m.seat.self.hp;
        killed=false;
      } else {
        const dealt = immune ? 0 : Math.min(damage, s.hp); // ทีม ก: ตัวเลือก ข (ปิดอยู่ immune เป็น false เสมอ)
        s.hp -= dealt;
        m.onDamaged(rt.playerId, rt.sessionId, dealt, rt.state, h.push ?? h.beat.push, this.now);
        hit.damage = dealt;
        killed = s.hp <= 0;
      }
    }
    if(rt.state.soulBinder && hit.damage>0)soul.onHit(rt,m,h,this.now,()=>this.rng());
    if(hit.damage>0 && m.def.codexKey==="tp-wraith")m.counterStorm(this,rt.sessionId,rt.state);
    if (emberPct && hit.damage>0) {
      (h.cast.emberTargets ??= new Set()).add(m.id);
      hit.emberPct = emberPct;
    }
    if (hit.damage > 0 && !group && h.cast.dewEvery && !h.burstRank) this.applyDew(rt,h.cast,hit);
    if (hit.damage > 0 && !group && h.cast.pulse && !h.burstRank) {
      const step = countPulse(rt,h.cast,m.id);
      if (step) {
        const mp = rt.growth.mp;
        if (step.count === step.every) this.restoreMp(rt,step.mp);
        hit.hunterPulse = {casterId:rt.sessionId,count:step.count,every:step.every,mp:rt.growth.mp-mp};
      }
    }
    if (h.thornOrigin && hit.damage>0) {
      if (h.hitIndex===0 && h.thornOrigin.combo) rt.seeds.delete(m.id);
      hit.thorns={...h.thornOrigin,tx:s.x,ty:s.y,casterId:rt.sessionId};
    }
    if (h.seedOrigin && hit.damage>0) {
      const until=killed ? 0 : this.now+SEED_POD.markMs;
      if (!killed) rt.seeds.set(m.id,{spawn:m.spawnSeq,until});
      hit.seed={...h.seedOrigin,until,casterId:rt.sessionId};
    }
    if (killed) rt.seeds.delete(m.id);
    if (h.fireOrigin && hit.damage>0) {
      const until = killed ? 0 : h.at + FIRE_BRAND.markMs;
      if (killed) rt.brands.delete(m.id);
      else rt.brands.set(m.id,{spawn:m.spawnSeq,until});
      hit.brand = {...h.fireOrigin,until,casterId:rt.sessionId};
    }
    if ((h.knife || h.toxin) && hit.damage>0) this.knifeContact(rt,m,h,hit,killed);
    hit.hpAfter = s.hp;
    hit.killed = killed;
    if (h.burstRank) hit.burstHit = true;
    if (killed && empowered && !group && (rt.burstNextAt ?? 0) <= this.now) {
      rt.burstNextAt = this.now + FIRE_BURST.intervalMs;
      hit.burst = {x:s.x, y:s.y};
      h.cast.burst = {...hit.burst, rank:rt.state.burstRank};
    }
    if (!killed && !immune && !hit.dodged) {
      this.applyHitEffects(rt,m,h,hit);
      if (hit.damage>0 && !group && h.mage541 && !h.mage541.dot) this.applyMageStatus(m,h,h.mage541,hit);
    }
    if (m instanceof DuelTarget) this.sendPlayerHit(m.id,m.defender,rt.state,undefined,hit);
    else {
      this.sendMonsterHit(rt,m,hit,h.sourceSkillId??h.move.moveId);
      if(pathRoll)Path.contact(this,rt,m,h,hit,killed);
    }
    if (hit.damage && h.move.moveId === "warrior.thrust" && h.cast.tier === 2 && ++h.cast.contacts === B.thrust.contacts) this.restoreMp(rt, B.thrust.mp);
    if (killed) this.onMonsterKilled(m, rt.playerId, h.cast);
    const edge = basic && hit.damage ? this.skillRank(rt, "warrior.edge") : 0;
    if (edge > 0 && ++rt.swordHits >= (bonusTier(edge) === 2 ? B.edge.interval : 3)) {
      rt.swordHits = 0;
      const targets = [...this.targets(rt).values()]
        .filter(n => n !== m && n.alive && distance(s, n.state) <= 200 && lineOfSight(this.cfg.sight, s, n.state))
        .sort((a, b) => distance(s, a.state) - distance(s, b.state)).slice(0, bonusTier(edge) ? 1 + B.edge.extra : 1);
      targets.forEach((target, i) => this.hitMonster(rt, target, { ...h, hitIndex: i + 1, beat: { ...h.beat, push: 0 },
        baseDamage: warriorSkillDamage("warrior.edge", edge) }));
    }
  }

  /** (G5.14 แชมป์) ผลเสริมของจังหวะกับมอนที่รอด: ขัดท่าที่ง้าง (ไม่มีดาเมจจากท่านั้น) กระเด็นชนกำแพงหยุด สตัน */
  private applyHitEffects(rt: PlayerRuntime, m: MonsterBrain, h: PendingHit, hit: HitEvent) {
    const b = h.beat;
    if (h.move.moveId === WARRIOR_QUAKE.moveId) {
      this.fractured.set(m, { spawn: m.spawnSeq, until: h.at + (h.cast.tier ? B.quake.seconds * 1000 : 4000) });
      if (h.cast.tier === 2 && !m.def.boss) {
        hit.stunUntil = Math.max(m.state.stunUntil, h.at + B.quake.stunSec * 1000);
        m.stun(hit.stunUntil);
      }
    }
    if (b.knockback) {
      const to = m.knockBack(this.cfg.collision, rt.state, b.knockback.distance, b.knockback.ms, this.now);
      hit.knockback = { toX: to.x, toY: to.y, endsAt: this.now + b.knockback.ms };
    }
    if (b.stun) {
      // (G3.10) มอนเลเวลสูงกว่าผู้เล่นเกินช่วงฟรี: สตันจากท่าสั้นลงตามสัดส่วนเดียวกับดาเมจ (โล่แตกสตันเต็มเหมือนเดิม)
      const resist = rt.growth.noviceProfile ? higherMonsterDamagePct(rt.state.level, m.def.level ?? 1) : 100;
      m.skillStun(h.at, Math.round((m.def.skillStunMs ?? SKILL_STUN_FALLBACK_MS) * resist / 100));
      hit.stunUntil = m.state.stunUntil;
    }
  }

  /** (G5.14 G5.15) กระแทกโล่ (วงหน้าตัว) ผ่าหนัก (วงรีรอบตัว): ตัวในพื้นที่ที่มองเห็น (ไม่มีของแข็งกั้น น้ำไม่บัง) เรียงใกล้ก่อน ไม่เกิน maxTargetsPerBeat */
  private resolveAreaHit(rt: PlayerRuntime, h: PendingHit) {
    const p = rt.state;
    const area = skillArea(h.move, p, h.angle);
    if (!area) return;
    const inside = [...this.targets(rt).values()]
      .filter((m) => m.alive && isInArea(area, m.state.x, m.state.y, m.def.bodyRadius) && lineOfSight(this.cfg.sight, p, m.state))
      .sort((a, b) => distance(p, a.state) - distance(p, b.state))
      .slice(0, WARRIOR_COMBAT.maxTargetsPerBeat);
    // (G3.9 หัวหน้าสั่งคืน 25 ธ.ค.) ท่าพื้นที่โดนเต็มทุกตัว สูงสุด 8 เหมือนเดิม · ท่าที่ตั้ง sideFactor (ผ่าหนัก 70% โบนัสระดับ 5 90%) ตัวใกล้สุดเต็ม ตัวอื่นตามค่า (เดิมผ่าหนัก 50% ท่าอื่นเต็ม สูงสุด 8 ตัว)
    const side = h.beat.sideFactor;
    inside.forEach((m, i) => {
      if (m.alive) this.hitMonster(rt, m, h, i > 0 && side !== undefined ? side : 1);
    });
  }

  /** (G5.16 V108) ตั้งโล่เปิดบัฟ DEF ที่จังหวะ 432: ค่าและระยะเวลาตามระดับตอนนี้ (ค่าทดลอง ยังไม่อนุมัติ) · ไม่สะสม */
  private startGuard(rt: PlayerRuntime, h: PendingHit) {
    const buff = warriorGuardBuff(this.skillRank(rt, h.move.moveId));
    rt.state.guardDefPct = buff.defPct;
    rt.state.guardUntil = buff.durationMs > 0 ? h.at + buff.durationMs : 0;
  }

  /** (G5.16) บัฟตั้งโล่หมด (ครบเวลา หรือล้ม) */
  private endGuard(rt: PlayerRuntime) {
    if (rt.state.guardUntil !== 0) rt.state.guardUntil = 0;
    if (rt.state.guardDefPct !== 0) rt.state.guardDefPct = 0;
  }

  /** (G5.16) คำรามท้ารบ: มอนในวงรีรอบตัวหันมาไล่ผู้ใช้นานตามระดับ warriorTauntMs (ไม่ตรวจของกั้น · ไม่มีดาเมจ) */
  private rally(rt: PlayerRuntime, h: PendingHit) {
    const area = skillArea(h.move, rt.state, h.angle);
    if (!area || !h.move.taunt) return;
    // (G5.111) นานขึ้นทุกระดับ · อย่างน้อยเท่าระดับ 1
    const until = h.at + warriorTauntMs(Math.max(1, this.skillRank(rt, WARRIOR_RALLY.moveId)));
    if (h.cast.tier === 2) {
      rt.rallyUntil = h.at + B.rally.seconds * 1000;
      rt.state.rallyShield = Math.ceil(rt.state.maxHp * B.rally.shieldPct / 100);
    }
    for (const m of this.targets(rt).values())
      if (m.alive && isInArea(area, m.state.x, m.state.y, m.def.bodyRadius)) m.taunt(rt.sessionId, until, h.cast.tier ? 1 + B.rally.speedPct / 100 : 1);
  }

  /** (G5.13) เริ่มแทงเปิดทาง: ทางพุ่งตัดสินตอนนี้ หยุดก้าวแรกที่ชน (ไม่ไถลอ้อม) · ส่งทางพุ่งใน ActionEvent.path */
  private startThrust(rt: PlayerRuntime, move: MoveDef, actionId: string, startAt: number, angle: number, baseDamage: number, event: ActionEvent, cast: CastProgress, length = move.beats[0]?.reach ?? 0) {
    const p = rt.state;
    const from = { x: p.x, y: p.y };
    const travel = move.travel ?? { fromMs: 0, toMs: 0 };
    const limit = thrustTravelLimit(this.cfg.collision, from, angle, length, PLAYER.bodyRadius);
    const fromAt = startAt + travel.fromMs;
    const toAt = startAt + travel.toMs;
    rt.thrust = { cast, from, angle, limit, fromAt, toAt, actionId, move, baseDamage, swept: 0 };
    event.path = { x: from.x, y: from.y, toX: from.x + Math.cos(angle) * limit, toY: from.y + Math.sin(angle) * limit, fromAt, toAt };
  }

  /**
   * (G5.13) ทุกรอบระหว่างแทงเปิดทาง: ยืนง้างจนถึง fromAt แล้วพุ่งตามเส้นโค้ง thrustProgress ถึง toAt
   * โดนมอนที่ทางพุ่งผ่านในรอบนี้ (ตามแนวพุ่ง ห่างเส้นกลางไม่เกิน width/2 มองเห็นจากตัว) ตัวละ 1 ครั้ง · คืน true = ห้องไม่ขยับตัวด้วยทิศเดิน
   */
  private stepThrust(rt: PlayerRuntime): boolean {
    const t = rt.thrust;
    if (!t) return false;
    if (this.now < t.fromAt) return true;
    const p = rt.state;
    const u = t.toAt > t.fromAt ? (this.now - t.fromAt) / (t.toAt - t.fromAt) : 1;
    const d = t.limit * thrustProgress(u);
    p.x = t.from.x + Math.cos(t.angle) * d;
    p.y = t.from.y + Math.sin(t.angle) * d;
    p.facing = t.angle;
    if (t.move.moveId === WARRIOR_BASH.moveId) {
      if (u >= 1) rt.thrust = null;
      return true;
    }
    const width = t.move.width ?? 0;
    const crossed = [...this.targets(rt).values()]
      .map((m) => ({ m, along: m.alive ? inCorridor(t.from, t.angle, t.swept, d, width, m.state) : undefined }))
      .filter((c): c is { m: MonsterBrain; along: number } => c.along !== undefined && lineOfSight(this.cfg.sight, p, c.m.state))
      .sort((a, b) => a.along - b.along);
    t.swept = d;
    const beat = t.move.beats[0]!;
    const h: PendingHit = { cast: t.cast, at: this.now, actionId: t.actionId, hitIndex: 0, sessionId: rt.sessionId, move: t.move, beat, angle: t.angle, baseDamage: t.baseDamage };
    for (const c of crossed) if (c.m.alive) this.hitMonster(rt, c.m, h);
    if (u >= 1) rt.thrust = null;
    return true;
  }

  /** (G5.81) มานาของสกิล · ผัง Novice: ท่าดาบกวาด/กระแทกโล่ใช้มานาของฟันฉับ/โล่ผลัก · (G4.50) ตามระดับจริงของตัวละคร (เวท Mage ส่งระดับมาเอง) */
  private skillCost(rt: PlayerRuntime, moveId: string, rank = this.skillRank(rt, moveId)): number {
    const shot=pathSkill(rt.state.archerPath,moveId);
    if(shot)return shot.cost;
    const novice = rt.growth.noviceTree ? NOVICE_SKILL_BOOK.get(moveId) ?? noviceSkillForMove(moveId) : undefined;
    return skillMpCost(novice?.id ?? moveId, rank);
  }

  /** (G5.81) ผลของสกิล Novice ที่ระดับปัจจุบัน */
  private noviceEffect(rt: PlayerRuntime, id: string): number {
    return rt.growth.noviceValue(id);
  }

  /**
   * (G5.81) พักหายใจลึก: ฟื้น HP ทันทีตามเปอร์เซ็นต์ของ HP สูงสุด ไม่หยุดท่าที่ทำอยู่ · คูลดาวน์และมานาตาราง data/novice-skills.ts
   * ส่ง S2C.action moveId "novice.breath" พร้อม healed ให้หน้าจอเล่นแสงฟื้นเลือดเดิม
   */
  private castBreath(client: Client, rt: PlayerRuntime, requestId: string) {
    const p = rt.state;
    const health=this.duels.get(rt)?.self ?? p;
    const def = NOVICE_SKILL_BOOK.get(NOVICE_BREATH)!;
    if (p.disconnected || p.dashUntil > this.now) return this.reject(client, requestId, "busy");
    if ((rt.skillReadyAt.get(def.id) ?? 0) > this.now) return this.reject(client, requestId, "cooldown");
    if (health.hp >= health.maxHp) return this.reject(client, requestId, "full-hp");
    if (!this.spendMp(rt, def.id)) return this.reject(client, requestId, REJECT_NO_MP);
    const before = health.hp;
    const heal = Math.ceil(health.maxHp * this.noviceEffect(rt, def.id) / 100);
    const duel = this.duels.get(rt);
    if (duel) duel.heal(heal, this.now); // (G11.98) ลดตามสัดส่วนดาเมจประลอง
    else health.hp = Math.min(health.maxHp, health.hp + heal);
    rt.skillReadyAt.set(def.id, this.now + def.cooldownMs);
    this.sendPlayerAction(rt, { actionId: this.newActionId(), actorId: rt.sessionId, actorKind: "player", moveId: def.id,
      startedAt: this.now, resolvesAt: this.now, requestId, healed: health.hp - before });
  }

  /** (G4.8) รีเซ็ตแต้มสกิลทั้งหมด · กติกาทั้งหมดอยู่ใน ../growth/skill-reset.ts · ต่อท้ายงานเปลี่ยนอาชีพ (ทำทีละคำขอ) */
  /** (G4.41) รีเซ็ตแต้มสกิลได้เฉพาะแมพที่ครูนาเดียอยู่ (ทุ่งไม่มี) */
  private atTrainer(at: Point): boolean {
    return atClassTrainer(this.fieldLayout.id, at);
  }

  private handleResetSkills(client: Client, raw: unknown): void {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const previous = rt.growth.record.skillsLearned;
    const now = this.readClock();
    const work = rt.saves.then(() => resetSkillPoints(client, rt.growth, rt.state, raw, {
      playerId: rt.playerId, frozen: this.exits.isFrozen(rt.playerId, now),
      busy: rt.actionEndsAt > now || rt.state.dashUntil > now, room: "FieldRoom",
      atTrainer: this.atTrainer(rt.state),
      maxHp: () => maxWarriorHp(rt.state.level, rt.growth),
      refreshBag: () => this.sendInventory(this.holderOf(rt.playerId, client), rt.playerId),
    })).then(() => {
      rt.state.sightRank = rt.growth.sightRank;
      const learned = rt.growth.record.skillsLearned;
      if ((rt.markFocus || rt.pulse) && [...ARCHER_SKILL_BOOK.keys()].some((id) => previous[id] !== learned[id])) {
        resetMark(rt);
        delete rt.pulse;
      }
    }).catch((err) => console.error("[FieldRoom] skill reset failed", err));
    rt.saves = rt.growth.classWork = work;
  }

  /** ระดับสกิลที่เรียนแล้ว (รวมระดับเริ่ม) */
  private skillRank(rt: PlayerRuntime, skillId: string): number {
    if (rt.state.assassinTrial) {
      const skill = ASSASSIN_SKILL_BOOK.get(skillId);
      return skill ? skillRankOf(rt.growth.record.skillsLearned, skill) : 0;
    }
    // (G5.81) ผัง Novice: สกิล Novice หรือท่าเดิมที่สกิล Novice ใช้ (ดาบกวาด → ฟันฉับ) · สกิลอาชีพและติดตัว Warrior = 0
    if (rt.growth.noviceTree) {
      const def = NOVICE_SKILL_BOOK.get(skillId) ?? noviceSkillForMove(skillId);
      return def ? skillRankOf(rt.growth.record.skillsLearned, def) : 0;
    }
    if (rt.state.archerTrial) {
      const def = ARCHER_SKILL_BOOK.get(skillId);
      return def ? skillRankOf(rt.growth.record.skillsLearned, def) : 0;
    }
    if (rangedTrial(rt.state)) return 0;
    const skill = SKILL_BY_ID.get(skillId);
    return skill ? skillRankOf(rt.growth.record.skillsLearned, skill) : 0;
  }

  // ---------- มอนตาย: EXP และของดรอป ----------

  /** (G10.27 Codex) สิทธิ์เยลลี่บทสอน: กองถาวรของผู้เล่นคนนี้ (รหัส tutorial-jelly:<playerId>) · มีกองนี้อยู่แล้ว = ซิงก์เฉย ๆ */
  private spawnTutorialJelly(rt: PlayerRuntime, pending: { dropId: string; qty: number } | undefined) {
    if (!pending) return;
    const loot = getServices().loot;
    if (loot.listDrops().some((d) => d.dropId === pending.dropId)) {
      this.spawnedDrops.add(pending.dropId);
      this.syncDrops();
      return;
    }
    const [drop] = loot.spawnDrops({
      monsterId: "tutorial",
      x: rt.state.x,
      y: rt.state.y,
      topDamagePlayerId: rt.playerId,
      now: this.now,
      drops: [{ itemTypeId: TUTORIAL_LOOT_ITEM, qty: pending.qty, persistentId: pending.dropId, exclusive: true }],
    });
    this.spawnedDrops.add(drop!.dropId);
    this.syncDrops();
  }

  /** killerId = คนที่ตีปิด (G11.3 กติกาแยกตามผู้สังหาร) */
  private tickOak(world:OakCalendar){
    const respawning=world.hourly && world.data.next>0 && !world.data.visit;
    if(world.hourly && !world.data.visit && this.now>=world.data.next)world.tickHourly(this.now,Math.random,this.state.players.values());
    const bossId=world.boss.type.typeId, here=this.bossHere(world);
    this.bossAim.tick(this.now,here,id=>{
      const rt=this.runtimeByPlayerId(id);
      return !!rt && distance(rt.state,here!.home)<=BOSS_ARENA;
    });
    const current=this.monsterBrains.get(bossId);
    if(current && !current.alive && this.now-current.diedAt>=(world.queen?3200:1600)){
      this.nearCache=undefined;
      this.monsterBrains.delete(bossId);
      this.state.monsters.delete(bossId);
    }
    const v=world.data.visit;
    if(!v || (world.owner && world.owner!==this.roomId))return;
    if(this.now>=v.ends){
      world.finish(v.ends);
      this.nearCache=undefined;
      this.monsterBrains.delete(bossId);
      this.state.monsters.delete(bossId);
      this.broadcast(S2C.oakNotice,world.boar?"ราชันสี่เขี้ยวเตาเพลิงกลับสู่ลานใบสนิมแล้ว":world.queen?"ราชินีเคียวเมเปิลชาดหายไปจากลานนาฬิกาแดดแล้ว":world.guardian?"อสูรโพรงไม้บรรพกาลกลับสู่ตอไม้แล้ว":"ราชันรากโอ๊กกลับลงสู่ใต้ดินแล้ว");
      return;
    }
    if(this.now<v.arrives || current)return;
    world.owner=this.roomId;
    const boss=new OakBrain(this,world,v);
    this.nearCache=undefined;
    this.monsterBrains.set(bossId,boss);
    this.state.monsters.set(bossId,boss.state);
    if(world.hourly && !respawning)return;
    this.broadcast(S2C.oakNotice,world.hourly?world.boss.type.name+" กลับมาแล้ว ลองสำรวจตามมุมลับของแมพ":world.boar?"ราชันสี่เขี้ยวเตาเพลิงปรากฏที่ลานใบสนิม! เลือกบอสแล้วโจมตีเพื่อเริ่มสู้":world.queen?"ราชินีเคียวเมเปิลชาดปรากฏที่นาฬิกาแดด! เลือกบอสแล้วโจมตีเพื่อเริ่มสู้":world.guardian?"อสูรโพรงไม้บรรพกาลตื่นแล้ว! เลือกบอสแล้วโจมตีเพื่อเริ่มสู้":"สไลม์ราชันรากโอ๊กปรากฏตัวแล้ว! เลือกบอสแล้วโจมตีเพื่อเริ่มสู้");
  }

  /**
   * (G6.152 หัวหน้าตัดสิน 31 ธ.ค. 2026) เลือดที่ฟื้นให้เพื่อนจริง (ไม่นับส่วนล้น) นับเป็นส่วนร่วมกับบอส:
   * ปาร์ตี้เดียวกัน เพื่อนกำลังสู้บอสตัวนั้น และทั้งคู่อยู่ในลานบอส · รักษาตัวเองและตอนประลองไม่นับ
   */
  protected countBossHeal(rt:PlayerRuntime,t:PlayerRuntime,amount:number){
    if(rt===t || amount<=0)return;
    this.creditBossHeal(this.bossHere(this.oak),rt,t,amount);
    if(this.mini)this.creditBossHeal(this.bossHere(this.mini),rt,t,amount);
  }
  private creditBossHeal(m:OakBrain|undefined,rt:PlayerRuntime,t:PlayerRuntime,amount:number){
    if(!m || this.now>=m.visit.ends)return;
    const party=this.party?.partyIdOf(rt.playerId);
    if(!party || party!==this.party?.partyIdOf(t.playerId))return;
    if(distance(rt.state,m.home)>BOSS_ARENA || distance(t.state,m.home)>BOSS_ARENA || this.duelOf(rt.sessionId) || this.duelOf(t.sessionId))return;
    m.onHealed(rt.playerId,t.playerId,amount);
  }

  private rewardOak(m:OakBrain){
    if(m.calendar.data.visit!==m.visit)return;
    m.calendar.finish(this.now);
    m.die(this.now);
    this.broadcast(S2C.oakNotice,m.def.name+"ถูกโค่นแล้ว! เก็บรางวัลส่วนตัวที่จุดปราบบอส");
    const services=getServices();
    const total=[...m.damageBy.values()].reduce((a,b)=>a+b,0);
    const winners=new Map<string,{rt:PlayerRuntime;dealt:number}>();
    // (G6.152) ตัวหารเป็นดาเมจรวมเท่าเดิม: มีคนรักษาแล้วคนตีไม่เสียสิทธิ์
    for(const pid of m.fighterIds()){
      const damage=m.contribution(pid);
      const rt=this.runtimeByPlayerId(pid);
      if(!rt || rt.state.disconnected || distance(rt.state,m.home)>BOSS_ARENA || damage*100<total*3)continue;
      const account=services.oak?.account(pid)??pid;
      if((winners.get(account)?.dealt??0)<damage)winners.set(account,{rt,dealt:damage});
    }
    for(const {rt} of winners.values()){
      const pid=rt.playerId;
      const rewardId=(m.calendar.geode?"geode:":m.calendar.cobra?"cobra:":m.calendar.marshal?"marshal:":m.calendar.bell?"bell:":m.calendar.bastion?"bastion:":m.calendar.pine?"twinpine:":m.calendar.hornet?"glasswing:":m.calendar.dewdrop?"dewdrop:":m.calendar.boar?"boar:":m.calendar.queen?"queen:":m.calendar.guardian?"guardian:":"oak:")+m.visit.id+":"+pid;
      const level=m.def.level??12;
      const gap=(xp:number)=>expAfterLevelGap(xp,rt.state.level,level);
      // (G4.44) เลเวลห่าง: คิดก่อนให้ EXP เพราะ EXP ก้อนนี้อาจทำให้เลเวลอัป
      const {drop:dropPct}=levelGap(rt.state.level,level);
      this.grantKillExp(rt,m.id,rewardId,gap(m.def.exp),gap(m.def.exp/2),level,{species:speciesOf(m.def.typeId),monsterLevel:level,eventId:rewardId.slice(0,-pid.length)});
      const won=m.calendar.geode?rollMiniLoot(GEODE_LOOT,this.rng,dropPct,GEODE_HANDS.length):m.calendar.cobra?rollMiniLoot(COBRA_LOOT,this.rng,dropPct,COBRA_HANDS.length):m.calendar.marshal?rollMiniLoot(MARSHAL_LOOT,this.rng,dropPct,MARSHAL_HANDS.length):m.calendar.bell?rollMiniLoot(BELL_LOOT,this.rng,dropPct):m.calendar.bastion?rollMiniLoot(BASTION_LOOT,this.rng,dropPct):m.calendar.pine?rollMiniLoot(PINE_LOOT,this.rng,dropPct):m.calendar.hornet?rollWaspLoot(this.rng,dropPct):m.calendar.dewdrop?rollDewLoot(this.rng,dropPct):m.calendar.boss.loot.filter(row=>{
        const pct=row.chancePct*dropPct/100;
        return pct>=100 || this.rng()*100<pct;
      });
      if(!won.length)continue;
      const at=layoutDrops(this.cfg.collision,m.state,won.length);
      const drops=won.map(({id,qty},i)=>{
        const quality=rollDropQuality(id,newGearId(),this.rng);
        return {itemTypeId:id,qty,...at[i]!,ownerId:pid,personal:true,ownerForLife:true,
          ...(quality && {quality})};
      });
      const records=services.loot.spawnDrops({monsterId:m.id,x:m.state.x,y:m.state.y,
        topDamagePlayerId:pid,drops,now:this.now});
      for(const r of records)this.spawnedDrops.add(r.dropId);
    }
    this.syncDrops();
  }

  /** (G11.79) One dead monster for the killer's guild cards. Counted in memory; nothing is written or sent here. */
  private countForGuild(m: MonsterBrain, killerId: string, assist = false) {
    const level = m.def.level ?? 1;
    guildKill(killerId, {
      id: `${this.roomId}:${m.id}:${m.spawnSeq}`,
      typeId: m.def.typeId,
      mapId: this.fieldLayout.id,
      level,
      hunterLevel: this.runtimeByPlayerId(killerId)?.state.level ?? level,
      boss: m instanceof OakBrain,
      assist,
      pack: (m.packMates?.length ?? 0) > 2,
      together: () => {
        const party = this.party;
        if (!party) return false;
        const here = [...this.state.players.values()].filter((p) => !p.disconnected).map((p) => p.id);
        return guildmateBeside(killerId, here, (id) => party.partyIdOf(id));
      },
      sharers: () => this.party ? partySharers(killerId, [...this.state.players.values()].filter((p) => !p.disconnected && !this.isResting(p.id)), (id) => this.party!.partyIdOf(id)) : [],
    });
  }

  private onMonsterKilled(m: MonsterBrain, killerId?: string, cast?: CastProgress) {
    if (killerId) this.countForGuild(m, killerId);
    if(m instanceof OakBrain){
      // (G11.123) A boss counts for every guild that really fought it, with the 3 % its reward asks for. Once per guild.
      const total=[...m.damageBy.values()].reduce((a,b)=>a+b,0);
      for(const id of m.fighterIds())if(id!==killerId && m.contribution(id)*100>=total*3)this.countForGuild(m,id,true);
      this.rewardOak(m);return;
    }
    if(this.oak?.defeat(this.now,this.roomId,Math.random))
      this.broadcast(S2C.oakNotice,this.oak.boar?"เตาไฟลานใบสนิมลุกโชน อีก 60 วินาที ราชันสี่เขี้ยวเตาเพลิงจะปรากฏ!":this.oak.queen?"ใบเมเปิลเริ่มลุกเป็นไฟ อีก 60 วินาที ราชินีเคียวเมเปิลชาดจะปรากฏที่นาฬิกาแดด!":this.oak.guardian?"รากไม้เริ่มสั่น อีก 60 วินาที อสูรโพรงไม้บรรพกาลจะตื่นที่ตอไม้ยักษ์!":"หยดน้ำบนใบโอ๊กกำลังสั่น อีก 60 วินาที ราชันจะตื่นทางฝั่งกอบลิน!");
    const shares = [...m.damageBy].map(([playerId, damage]) => ({ playerId, damage }));
    const life = m.spawnSeq;
    const at = { x: m.state.x, y: m.state.y };
    m.die(this.now);
    for (const owner of this.runtimes.values()) if (owner.markFocus?.id === m.id) resetMark(owner);

    // (G7.21 · G11.3) ของตก: สิทธิ์ต่อกองตามกติกาของปาร์ตี้ที่ทำดาเมจรวมมากที่สุด · กลุ่มเดี่ยว = คนทำดาเมจมากสุด
    const partyOf = this.party?.killPartyOf({ ...at, hitBy: m.damageBy }) ?? (() => undefined);
    const meadowTrial = classTrialOn() && this.state.mapId === "meadow-01" && m.def.codexKey && MEADOW_DROPS[m.def.codexKey];
    const jobPool = meadowTrial ? openingJobExp(m.def.exp) : jobExpFromBaseExp(m.def.exp);
    const jobShare = new Map(splitKillExp(jobPool, shares, partyOf, killerId).map((r) => [r.playerId, r.exp]));
    const monsterLevel = m.def.level ?? 1;
    const rolled = planKillDrops({ boosted: id=>!!getServices().boosts?.active(id,"drop"), bonusPct: (id) => this.party?.bonusOf(id).dropPct ?? 0, dropPct: (id) => levelGap(this.runtimeByPlayerId(id)?.state.level ?? monsterLevel, monsterLevel).drop, table: fieldDrops(this.fieldLayout.id,m.def), level: m.def.level, shares, partyOf, rng: this.rng, stackCap: itemStackCap });
    /**
     * (G10.27) เยลลี่ธรรมดาที่เป็นของผู้เล่นคนนี้คนเดียวในการตายครั้งนี้ (ลำดับใน rolled)
     * กองที่สมาชิกปาร์ตี้คนอื่นเก็บได้ด้วย (ใครเก็บก่อนได้ก่อน) ไม่นับ จึงไม่ถูกเปลี่ยนเป็นของบทสอนส่วนตัว (ตรงกับ Codex PR #5)
     */
    const naturalJellyOf = (playerId: string) =>
      rolled.flatMap((d, i) =>
        d.itemTypeId === TUTORIAL_LOOT_ITEM && d.ownerId === playerId && !d.sharedWith?.some((id) => id !== playerId) ? [i] : [],
      );
    /** (G10.27) ลำดับกองเยลลี่ธรรมดาที่ถูกเปลี่ยนเป็นกองถาวรของบทสอนแล้ว: ไม่วางซ้ำ */
    const converted = new Set<number>();
    const lootJobs: Promise<unknown>[] = [];

    // กติกาทดลอง: แบ่ง EXP ตามสัดส่วนดาเมจ คนที่ออกจากห้องไปแล้วไม่ได้ส่วนของตัวเอง
    for (const row of splitKillExp(m.def.exp, shares, partyOf, killerId)) {
      const job = jobShare.get(row.playerId) ?? 0;
      if (row.exp <= 0 && job <= 0) continue;
      const rt = this.runtimeByPlayerId(row.playerId);
      if (!rt) continue;
      // รหัสรางวัลรวมรหัสห้อง เพราะรหัสมอนและลำดับชีวิตเริ่มใหม่ทุกครั้งที่เปิดห้องหรือเซิร์ฟเวอร์
      const rewardId = killRewardId(this.roomId, m.id, life, row.playerId);
      // (G4.27 G4.43 G4.44) อัตราล่าตามเลเวลและเลเวลห่างจากมอน คิดแยกรายคนในปาร์ตี้ · ได้ 0 ก็ยังนับเควสด้านล่าง
      const gap = (exp: number) => expAfterLevelGap(exp, rt.state.level, monsterLevel);
      this.grantKillExp(rt, m.id, rewardId, gap(row.exp), gap(job), monsterLevel, row.byDamage ? {species:speciesOf(m.def.typeId),monsterLevel,eventId:killRewardId(this.roomId,m.id,life,"battle-pass")} : undefined);
      // (G11.3) คืนมานาจากการล่าเฉพาะคนที่ตีเอง · ส่วนแบ่งปาร์ตี้ได้ EXP อย่างเดียว (ไม่มีปาร์ตี้ = ทุกแถวตีเอง)
      if (!row.byDamage) continue;
      this.refundHuntMp(rt, row.playerId === killerId ? cast : undefined);
      // (G10.2 · ตกลงกับทีม E) บทสอนนับล่าและสิทธิ์เยลลี่เฉพาะคนที่ตีเอง: สมาชิกปาร์ตี้ที่ไม่ได้ตีได้ EXP แต่ไม่ได้ยอดบทสอน
      const tutorial = getServices().tutorial;
      if (tutorial && m.def.typeId === SLIME_LEAF.typeId) {
        const mine = naturalJellyOf(rt.playerId);
        const natural = mine.reduce((n, i) => n + rolled[i]!.qty, 0);
        lootJobs.push(
          tutorial.killLoot(rt.playerId, rewardId, natural).then((r) => {
            if (r.consumedNatural) for (const i of mine) converted.add(i);
            this.spawnTutorialJelly(rt, r.pending);
          }),
        );
      }
      // (G10.2 · G10.30) นับล่าบทสอนและเควสหลักหลังบันทึกรางวัล (ต่อคิวบันทึกของผู้เล่นคนนี้) · รหัสรางวัลกันนับซ้ำ
      // (G10.44) สวิตช์บทสอนปิด = ไม่มีบริการ tutorial และ mainQuest จึงไม่ต่อคิวนับล่า
      if (!getServices().tutorial && !getServices().mainQuest) continue;
      const playerId = rt.playerId;
      const send = { send: (t: string, p: unknown) => this.sendToPlayer(playerId, t, p) };
      const fact = { kind: "kill", typeId: m.def.typeId, key: rewardId } as const;
      rt.saves = rt.saves
        .then(async () => {
          await tutorialFact(send, playerId, fact, "FieldRoom", this.fieldLayout.id);
          await getServices().mainQuest?.kill(playerId, { key: rewardId, typeId: m.def.typeId, level: m.def.level ?? 1, mapId: this.fieldLayout.id });
          await sendMainQuest(send, playerId);
        })
        // (G10.35) งานนับพลาดต้องไม่ค้างคิวบันทึกถัดไปของผู้เล่น
        .catch((err) => console.error("[FieldRoom] นับล่าภารกิจไม่สำเร็จ", err));
    }

    // (G10.27) วางของตกหลังรู้ผลสิทธิ์เยลลี่ (ไม่มีงานบทสอน = รอบถัดไปทันที) · เยลลี่ที่ถูกเปลี่ยนเป็นกองถาวรไม่วางซ้ำ
    // (G10.44) ไม่มีงานบทสอน (สวิตช์ปิด หรือไม่ใช่สไลม์ใบไม้) = วางทันทีในรอบเดียวกับที่มอนตายเหมือน main
    const placeDrops = () => {
        const remaining = rolled.filter((_, i) => !converted.has(i));
        if (remaining.length === 0) return;
        const spots = layoutDrops(this.cfg.collision, at, remaining.length);
        const drops = remaining.map((d, i) => {
          const quality = d.qty === 1 ? rollDropQuality(d.itemTypeId, newGearId(), this.rng) : undefined;
          return { ...d, ...(quality && {quality}), x: spots[i]!.x, y: spots[i]!.y };
        });
        const records = getServices().loot.spawnDrops({
          monsterId: m.id,
          x: at.x,
          y: at.y,
          topDamagePlayerId: topDamagePlayer(shares),
          drops,
          now: this.now,
        });
        for (const r of records) this.spawnedDrops.add(r.dropId);
        this.syncDrops();
    };
    if (lootJobs.length === 0) placeDrops();
    else void Promise.allSettled(lootJobs).then(placeDrops).catch((err) => console.error("[FieldRoom] วางของตกไม่สำเร็จ", err));
  }

  /**
   * EXP และ Job EXP ของรางวัลเดียวกัน บันทึกในรายการเดียว (rewardId เดิมไม่บวกซ้ำ ค่าไม่ถอยหลัง)
   * Job Lv ตันที่ jobMaxLevelOf (G4.39 อาชีพ 50 · ก่อนเปลี่ยนอาชีพ 10) · ตัวละคร Lv สูงสุดแล้วยังได้ Job EXP ต่อ · Job ขึ้นได้แต้มสกิลเอง (คิดจาก Job Lv ใน S2C.growth)
   */
  private grantKillExp(rt: PlayerRuntime, monsterId: string, rewardId: string, gained: number, jobGained: number, monsterLevel: number, battlePassKill?: import("@upclass/shared/battle-pass.ts").BattlePassKill) {
    const p = rt.state;
    const expPct = levelGap(p.level, monsterLevel).exp;
    const above = monsterLevel > p.level;
    const boosts = getServices().boosts;
    if (boosts?.active(rt.playerId,"base")) gained = Math.floor(gained * 1.5);
    if (boosts?.active(rt.playerId,"job")) jobGained = Math.floor(jobGained * 1.5);
    const r = applyExpGain(p.level, p.exp, gained);
    p.level = r.level;
    p.exp = r.exp;
    p.expToNext = r.expToNext;
    if (r.leveledUp) {
      p.maxHp = maxWarriorHp(r.level, rt.growth);
      levelFill(p, rt.growth);
      // (G4.20) แต้มสเตตัสและค่าพลังในหน้าต่างขึ้นกับเลเวล: ส่ง S2C.growth ใหม่ท้ายรอบ (แม้ Job เต็มแล้ว)
      rt.growth.markDirty();
    }
    let job: JobLevelResult | undefined;
    // Job เต็มแล้ว (ก่อนเปลี่ยนอาชีพ Job 10 · Warrior Mage Archer Job 50): ไม่ได้ Job EXP อีก รางวัลจึงไม่บอกและไม่บันทึกส่วน Job
    if (jobGained > 0 && rt.growth.jobLevel < jobMaxLevelOf(rt.growth.jobId)) {
      job = applyJobExpGain(rt.growth.jobLevel, rt.growth.jobExp, jobGained, rt.growth.jobId);
      // ตั้ง Job Lv ในสถานะห้องด้วย (ทุกคนเห็น) และส่ง S2C.growth ท้ายรอบ
      rt.growth.applyJob(job, p);
    }
    const reward: RewardEvent = {
      playerId: rt.playerId,
      monsterId,
      expGained: gained,
      ...(expPct < 100 ? { expPct, ...(above ? { monsterAbove: true as const } : {}) } : {}),
      level: r.level,
      exp: r.exp,
      expToNext: r.expToNext,
      leveledUp: r.leveledUp,
      ...(job ? { jobExpGained: jobGained, jobLevel: job.jobLevel, jobLeveledUp: job.leveledUp } : {}),
    };
    const rewardJobId=rt.growth.noviceProfile?rt.growth.jobId:undefined;
    const jobSave = job ? { jobExpGained: jobGained, newJobLevel: job.jobLevel, newJobExp: job.jobExp, rewardJobId } : {};
    const { save } = getServices();
    const playerId = rt.playerId;
    // (G4.44) เลเวลห่างเกินไป ไม่ได้อะไรเลย: ไม่มีอะไรต้องบันทึก บอกผู้เล่นอย่างเดียว
    if (gained <= 0 && !job) {
      rt.saves = rt.saves.then(() => this.sendToPlayer(playerId, S2C.reward, reward));
      return;
    }
    rt.saves = rt.saves
      .then(() => save.applyKillReward({ rewardId, playerId, expGained: gained, newLevel: r.level, newExp: r.exp, ...jobSave, battlePassKill }))
      .then(() => this.sendToPlayer(playerId, S2C.reward, rewardJobId!==undefined && rewardJobId!==rt.growth.jobId
        ? {...reward,jobExpGained:0,jobLevel:rt.growth.jobLevel,jobLeveledUp:false} : reward))
      // (G17.43) บันทึกไม่ได้ (เช่นดิสก์เต็ม): เตือนคนในห้อง · EXP ในห้องยังอยู่ และลงเซฟพร้อมรางวัลถัดไปที่บันทึกได้
      .then(saveWorked, (err) => saveFailed(this, "reward", err));
  }

  /** (ลูกทีม ก 14 ธ.ค.) สกิลติดตัว "แรงใจนักล่า" คืนมานาเมื่อได้ส่วนแบ่งจากมอน · ปิดในตาราง (GROWTH.mp.huntRefund) = ไม่ทำอะไร */
  private refundHuntMp(rt: PlayerRuntime, cast?: CastProgress) {
    if (!GROWTH.mp.huntRefund.enabled) return;
    // (G5.81) ผัง Novice ไม่มีแรงใจนักล่า (แต้ม Warrior ที่เคยลงก่อน G5.81 ไม่ทำงาน)
    const ranks = rt.growth.noviceTree ? {} : skillRanksOf(rt.growth.record.skillsLearned);
    const tier = bonusTier(ranks["warrior.hunt"] ?? 0);
    const triple = tier > 0 && cast && ++cast.kills === B.hunt.kills;
    if (triple && tier === 2 && rt.state.hp > 0) {
      rt.state.hp = Math.min(rt.state.maxHp, rt.state.hp + Math.ceil(rt.state.maxHp * B.hunt.hpPct / 100));
    }
    this.restoreMp(rt, huntRefund(ranks) + (triple ? B.hunt.mp : 0));
  }

  private castRoots(rt:PlayerRuntime, rank:number) {
    const p=rt.state;
    p.rootShield = Math.ceil(p.maxHp * rootShieldPct(rank) / 100);
    p.rootShieldUntil = this.now + ROOT_GUARD.shieldMs;
    p.rootsReadyAt = this.now + ROOT_GUARD.cooldownMs;
    // The client cannot select the centre or supply targets. Resistant mobs
    // do not consume any of the four slots, even when closest to the caster.
    const targets = [...this.targets(rt).values()]
      .filter(m => m.alive && !m.shieldedFrom(p) && !m.def.boss &&
        distance(p,m.state) <= ROOT_GUARD.radius && lineOfSight(this.cfg.sight,p,m.state))
      .sort((a,b) => distance(p,a.state)-distance(p,b.state) || a.id.localeCompare(b.id))
      .slice(0,ROOT_GUARD.targets);
    for (const m of targets) m.root(this.now + ROOT_GUARD.holdMs);
  }

  private applyDew(rt:PlayerRuntime, cast:CastProgress, hit:HitEvent) {
    const every=cast.dewEvery;
    cast.dewEvery=0; // The same cast is shared by every splash contact.
    const p=rt.state;
    // (G11.57) กำลังประลอง: คืนเลือดประลอง ไม่ใช่เลือดจริง (แบบเดียวกับ castBreath)
    const health=this.duels.get(rt)?.self ?? p;
    if (!p.archerTrial || health.hp<=0 || p.disconnected) return;
    if (++rt.dewShots < every) return;
    rt.dewShots=0;
    const hp=health.hp, mp=rt.growth.mp;
    const heal=Math.ceil(health.maxHp*DEW_RESTORE.hpPct/100), duel=this.duels.get(rt);
    if(duel) duel.heal(heal,this.now); // (G11.98) ลดตามสัดส่วนดาเมจประลอง
    else health.hp=Math.min(health.maxHp,hp+heal);
    this.restoreMp(rt,DEW_RESTORE.mp);
    hit.dew={casterId:rt.sessionId,hp:health.hp-hp,mp:rt.growth.mp-mp};
  }

  private restoreMp(rt: PlayerRuntime, amount: number) {
    const g = rt.growth;
    const next = Math.min(g.maxMp, g.mp + amount);
    if (next === g.mp) return;
    g.mp = next;
    g.markDirty();
  }

  // ---------- ของบนพื้น ----------

  private syncDrops() {
    const { loot } = getServices();
    const live = new Set<string>();
    for (const d of loot.listDrops()) {
      if (!this.spawnedDrops.has(d.dropId)) continue;
      live.add(d.dropId);
      let s = this.state.drops.get(d.dropId);
      if (!s) {
        s = new DropState();
        s.id = d.dropId;
        s.itemTypeId = d.itemTypeId;
        s.grade = d.quality?.grade ?? "";
        s.qty = d.qty;
        s.x = d.x;
        s.y = d.y;
        s.priorityOwnerId = d.priorityOwnerId ?? "";
        s.priorityUntil = d.priorityUntil;
        s.priorityParty = d.priorityParty ?? "";
        s.personal = d.personal === true;
        s.expiresAt = d.priorityUntil === Number.MAX_SAFE_INTEGER ? 0 : d.expiresAt;
        this.state.drops.set(d.dropId, s);
        this.visibleDrops.add(d.dropId);
        continue;
      }
      if (s.qty !== d.qty) s.qty = d.qty;
      if (s.x !== d.x) s.x = d.x;
      if (s.y !== d.y) s.y = d.y;
      const owner = d.priorityOwnerId ?? "";
      if (s.priorityOwnerId !== owner) s.priorityOwnerId = owner;
      if (s.priorityUntil !== d.priorityUntil) s.priorityUntil = d.priorityUntil;
    }
    for (const id of [...this.visibleDrops]) {
      if (live.has(id)) continue;
      this.visibleDrops.delete(id);
      this.state.drops.delete(id);
    }
  }

  // ---------- รอบคำนวณ ----------

  /** 1 รอบคำนวณ ห้องเรียกเองทุก SERVER_TICK_MS (หรือทดสอบเรียกผ่าน advance) */
  private step(dtMs: number) {
    this.now = this.readClock();
    this.state.serverTime = this.now;
    const dt = dtMs / 1000;
    try { this.pulls.tick(); } catch (err) { this.stepFailed("rescue", err); }
    try { this.surveys.tick(); } catch (err) { this.stepFailed("survey", err); }
    for (const rt of this.runtimes.values()) {
      try { this.flushBuffered(rt); this.updatePlayer(rt, dt); showDuel(rt.state, this.duelOf(rt.sessionId)); } catch (err) { this.stepFailed("player", err); }
    }
    if(this.oak)this.tickOak(this.oak);
    if(this.mini)this.tickOak(this.mini);
    try { this.resolveDueHits(); } catch (err) { this.stepFailed("hits", err); }
    for (const m of this.monsterBrains.values()) {
      try { m.update(this, dt); } catch (err) { this.stepFailed("monster", err); }
    }
    try { this.sweepLoot(); } catch (err) { this.stepFailed("loot", err); }
    this.spots.tick(this.now, spotsOf(this.runtimes.values())); // (G1.30) จุดยืนของคนที่ขยับ (G1.31) หรือเลือดมานาเปลี่ยน
    // (ลูกทีม ข) ค่าเติบโตที่เปลี่ยนรอบนี้ (มานา Job EXP · ทีม ก ขั้น 2) ส่งให้เจ้าของไม่เกินรอบละครั้ง
    for (const rt of this.runtimes.values()) {
      try { if (rt.growth.dirty) flushGrowth(this.clients.getById(rt.sessionId), rt.growth, rt.state.level); } catch (err) { this.stepFailed("growth", err); }
    }
    // (G18.69) ท้ายรอบ: ปรับว่าใครได้รับมอนตัวไหนจากตำแหน่งล่าสุด (กฎของเกมในรอบนี้ใช้มอนครบไปแล้ว)
    if (this.near) this.near.tick(this.nearPlayers(), this.nearList());
  }

  /** (G17.44) ผู้เล่น มอน หรือฮิตตัวเดียวพัง: จดแล้วทำตัวถัดไปต่อ · เทสต์ที่เดินนาฬิกาเองยังเห็นข้อผิดพลาด */
  private stepFailed(where: string, err: unknown) {
    if (this.cfg.manualClock) throw err;
    logRoomError(`FieldRoom.step.${where}`, err);
  }

  /** (G17.44) ข้อผิดพลาดที่หลุดจากรอบคำนวณ ตัวจับเวลา หรือข้อความของห้องนี้ ต้องไม่ปิดเซิร์ฟเวอร์ */
  override onUncaughtException(error: Error, methodName: string) {
    roomUncaught("FieldRoom", error, methodName);
  }

  private sweepLoot() {
    if (this.now >= this.nextLootSweepAt) {
      this.nextLootSweepAt = this.now + LOOT_SWEEP_MS;
      const expired=getServices().loot.expire(this.now, this.spawnedDrops);
      // (G6.110) ของที่หมดเวลาแล้วเลิกจำ (ของสงวนถูกวางใหม่ด้านล่าง) และของทั่วไปเกินเพดานห้อง ชิ้นเก่าสุดหายก่อน
      for (const id of expired) if (!id.startsWith("tutorial-jelly:")) this.spawnedDrops.delete(id);
      for (const id of getServices().loot.crowdOut?.(this.spawnedDrops, DROP_ROOM_MAX) ?? []) this.spawnedDrops.delete(id);
      for(const id of expired)if(id.startsWith("tutorial-jelly:")){const rt=this.runtimeByPlayerId(id.slice("tutorial-jelly:".length));if(rt)rt.saves=rt.saves.then(async()=>{this.spawnTutorialJelly(rt,await getServices().tutorial?.pendingLoot(rt.playerId));}).catch((err)=>logRoomError("FieldRoom.tutorialJelly",err));}
      this.syncDrops();
    }
  }

  /** (G18.69) มอนทุกตัวที่อยู่ในสถานะห้อง (สไลม์ซ่อนของ Mage เข้าเมื่อเผยตัว) */
  private nearList(): readonly MonsterBrain[] {
    // (G18.171) รายการเปลี่ยนเฉพาะตอนบอสมาหรือไป (ที่นั่นล้าง nearCache) หรือจำนวนเปลี่ยน · เดิมสร้างใหม่ทุกรอบ
    const held = this.nearCache;
    if (held && held.brains === this.monsterBrains.size && held.states === this.state.monsters.size) return held.list;
    const list = [...this.monsterBrains.values()].filter((b) => this.state.monsters.get(b.id) === b.state);
    this.nearCache = { list, brains: this.monsterBrains.size, states: this.state.monsters.size };
    return list;
  }
  private nearCache: { list: readonly MonsterBrain[]; brains: number; states: number } | undefined;

  private *nearPlayers(): Iterable<NearPlayer> {
    for (const rt of this.runtimes.values()) yield nearPlayerOf(rt);
  }

  /** (G18.69) สวิตช์ปิด = รายการว่าง (AUTO และปุ่มนำทางเหมือนเดิมทุกอย่าง) · เฉพาะมอนที่อยู่ในสถานะห้องแล้ว (สไลม์ซ่อนของ Mage ยังไม่นับ) */
  private monsterSites(): MonsterSitesEvent {
    const sites: MonsterSitesEvent["sites"] = [];
    if (this.near) for (const b of this.nearList()) if(!(b instanceof OakBrain)) sites.push([b.state.typeId, Math.round(b.site.x), Math.round(b.site.y)]);
    return { mapId: this.fieldLayout.id, sites };
  }

  protected updatePlayer(rt: PlayerRuntime, dt: number) {
    const p = rt.state;
    if (p.hp <= 0) {
      rt.thrust = null;
      this.endGuard(rt);
      waitDown(this.deathHost, rt);
      return;
    }
    for (const marks of [rt.brands,rt.seeds]) for (const [id, mark] of marks) {
      const m = this.targets(rt).get(id);
      if (mark.until<=this.now || !m?.alive || m.spawnSeq!==mark.spawn) marks.delete(id);
    }
    for (const [caster, b] of rt.banners) if (b.until <= this.now) rt.banners.delete(caster);
    // (G5.16) ตั้งโล่ครบเวลา
    if (p.guardUntil > 0 && this.now >= p.guardUntil) {
      rt.guardEndedAt = p.guardUntil;
      const tier = bonusTier(this.skillRank(rt, "warrior.pace"));
      p.paceUntil = tier ? p.guardUntil + 1000 * (tier === 2 ? B.pace.maxSeconds : B.pace.seconds) : 0;
      this.endGuard(rt);
    }
    if (p.rootShield && this.now >= p.rootShieldUntil) p.rootShield = 0;
    if (p.rallyShield && this.now >= rt.rallyUntil) p.rallyShield = 0;
    if (p.paceUntil && this.now >= p.paceUntil) p.paceUntil = 0;
    if (p.disconnected) return;
    this.regenMana(rt, dt);

    const len = Math.hypot(rt.move.x, rt.move.y);
    // กำลังลุก: ยืนนิ่งจนท่าลุกจบ (ยังจำทิศที่กดค้างไว้ ลุกเสร็จแล้วเดินต่อทันที)
    // ได้ตั๋วย้ายแมพแล้ว: ยืนรอเปลี่ยนห้องในวงจุดเชื่อม
    // (ลูกทีม ก) กำลัง Dash: พุ่งแทนการเดินรอบนี้ (ทิศเดินที่กดค้างยังจำไว้ พุ่งจบแล้วเดินต่อ)
    // (G5.13) แทงเปิดทาง: เซิร์ฟเวอร์ขยับตัวเองแทนการเดินรอบนี้
    const duel=this.duels.get(rt);
    const held=this.feetHeld(rt) || this.pinched(rt) || duel && Math.max(duel.rootUntil,duel.stunUntil)>this.now;
    const beforeX=p.x, beforeY=p.y;
    if(held){
      rt.thrust=null;
      rt.dash.stop(p,this.now);
    }
    const dashed = held || this.stepThrust(rt) || rt.dash.step(this.cfg.collision, p, this.now);
    const gust=this.grovePush.get(rt);
    if(gust){
      if(dashed || this.isGettingUp(p) || this.exits.isFrozen(rt.playerId,this.now) || this.now-gust.start>(gust.pulse?500:350)){
        this.grovePush.delete(rt);
      }else{
        const t=Math.min(1,(this.now-gust.start)/(gust.hook!==undefined?200:gust.pulse||gust.fin?370:gust.ram?240:180));
        const distance=gust.hook!==undefined?gust.hook*t:gust.pulse?72*t:gust.fin?88*t:gust.ram?86.4*t*(2-t):54*t;
        // Stop at the first obstacle, even on a long server tick.
        while(gust.distance<distance){
          const step=Math.min(3,distance-gust.distance);
          const x=p.x+step*gust.x, y=p.y+step*gust.y;
          if(isBlocked(this.cfg.collision,x,y,PLAYER.bodyRadius)){this.grovePush.delete(rt);break;}
          p.x=x; p.y=y; gust.distance+=step;
        }
        if(t>=1)this.grovePush.delete(rt);
      }
    }
    if (!dashed && len > 0 && !this.isGettingUp(p) && !this.exits.isFrozen(rt.playerId, this.now)) {
      const attacking = this.now < rt.actionEndsAt;
      const pace = rt.growth.record.skillsLearned["warrior.pace"] ?? 0;
      const factor = guardSpeed(this.now, p.guardUntil, p.paceUntil, this.skillRank(rt, "warrior.guard"));
      const slow = this.monsterSlow.get(rt);
      const speed = PLAYER.walkSpeed * (duel ? duel.walk(this.now) : 1) * (p.soulBinder ? soul.walkRate(rt,this.now) : 1) * (slow && slow.until > this.now ? slow.factor : 1) * factor * stepFactor(p,this.now) * wingFactor(p,this.now) * (attacking ? warriorMoveFactor(rt.currentMove, PLAYER.attackMoveFactor, pace) : 1);
      // ชนต้นไม้ หิน น้ำ แล้วไถลไปตามขอบ และไม่ออกนอกแมพ
      const next = moveBodyNoSink(this.cfg.collision, p.x, p.y, (rt.move.x / len) * speed * dt, (rt.move.y / len) * speed * dt, PLAYER.bodyRadius);
      p.x = next.x;
      p.y = next.y;
      if (!attacking) p.facing = Math.atan2(rt.move.y, rt.move.x);
    }
    if(duel){
      if (!duel.inside(p)){
        p.x=beforeX; p.y=beforeY;
        rt.dash.stop(p,this.now);
        rt.thrust=null;
      }
    }else this.watchExit(rt);

    const breath = rt.growth.record.skillsLearned["warrior.breather"] ?? 0;
    const rested = Math.max(rt.lastDamagedAt, rt.lastAttack);
    const firstDelay = bonusTier(breath) ? B.breather.delaySec * 1000 : 5000;
    const nextBreath = rt.lastBreath > rested ? rt.lastBreath + 5000 : rested + firstDelay;
    if (breath && this.now >= nextBreath) {
      if (bonusTier(breath) === 2) this.restoreMp(rt, Math.ceil(rt.growth.maxMp * B.breather.mpPct / 100));
      rt.lastBreath = this.now;
      p.hp = Math.min(p.maxHp, p.hp + Math.ceil(p.maxHp * traitValue("breather", breath) / 100));
    }
    // (G4.36 แชมป์ ทีม H 27 ธ.ค. เจ้าของสั่ง) ทาง Novice ทุกอาชีพ: เลือดฟื้นตลอดเวลาที่ยังไม่ล้ม รวมตอนโดนตีและตอนสู้ ตามเลเวลและ VIT
    // ไม่ตีและไม่โดน 5 วินาที (กติกาเดียวกับมานา) = ฟื้นเร็วขึ้น · ตัวละครแบบเดิม: 3% ต่อวินาทีหลังไม่โดนตี 4 วินาที
    const perSecond = seatHpRegen(rt.growth, p.level, this.now - rested >= 5000);
    if (p.hp >= p.maxHp) rt.regenCarry = 0;
    else if (perSecond !== undefined || this.now - rt.lastDamagedAt >= PLAYER.regenDelayMs) {
      rt.regenCarry += (perSecond ?? p.maxHp * PLAYER.regenPerSecond) * dt;
      const whole = Math.floor(rt.regenCarry);
      if (whole > 0) {
        rt.regenCarry -= whole;
        p.hp = Math.min(p.maxHp, p.hp + whole);
      }
    }
  }

  /**
   * (ลูกทีม ก 14 ธ.ค. ขั้น 2) มานาฟื้นตามเวลา ตอนยืนอยู่ (ล้มหรือหลุด = ไม่ฟื้น เหมือน HP) · อัตราใน GROWTH.mp.regenPerSecond
   * ส่ง S2C.growth เฉพาะรอบที่เลขจำนวนเต็มเปลี่ยน (ท้ายรอบ ไม่เกินรอบละครั้ง)
   */
  private regenMana(rt: PlayerRuntime, dt: number) {
    const g = rt.growth;
    g.refreshNoviceMp(rt.state.level);
    const normalRate=seatMpRegen(g,this.now-Math.max(rt.lastAttack,rt.lastDamagedAt)>=5000);
    const regen=this.mageBoost(rt,"mana");
    const rate=regen ? (normalRate ?? GROWTH.mp.regenPerSecond ?? 0)+regen : normalRate;
    const r = regenMp(g.mp, g.maxMp, rt.mpCarry, dt * 1000, rate);
    rt.mpCarry = r.carry;
    if (r.mp === g.mp) return;
    g.mp = r.mp;
    g.markDirty();
  }

  // ---------- ย้ายแมพ (ระบบของลูกทีม ข ใน ../world) ----------

  /** เข้าห้องพร้อมตั๋วที่ใช้ได้: ยืนที่จุดมาถึงแทนจุดเกิด · ไม่มีตั๋ว ตั๋วผิด ใช้แล้ว หรือหมดอายุ = จุดเกิดปกติ */
  private placeByTicket(p: PlayerState, ticketId: string | null) {
    const radius = PLAYER.bodyRadius;
    const { at } = placeArrival({ ticketId, playerId: p.id, mapId: this.fieldLayout.id, now: this.now, world: this.cfg.collision, radius });
    if (!at) return;
    p.x = at.x;
    p.y = at.y;
  }

  /** (G8.18) วาร์ปจากหน้าแผนที่โลก: เสียเหรียญแล้วได้ตั๋วย้ายแมพ */
  private async handleWarp(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    this.now = this.readClock();
    const { result, transfer } = await performWarp({ raw, playerId: rt.playerId, alive: rt.state.hp > 0 && !this.isGettingUp(rt.state), exits: this.exits, now: this.now,
      calmLeftMs: () => this.duelOf(rt.sessionId) ? 1000 : warpCalmLeft((this.runtimeByPlayerId(rt.playerId) ?? rt).fightAt, this.readClock()),
      onRefund: () => { if (this.runtimeByPlayerId(rt.playerId)) void this.sendInventory(this.holderOf(rt.playerId, client), rt.playerId); } });
    client.send(S2C.warpResult, result);
    if (!transfer) return;
    rt.move = { x: 0, y: 0 };
    rt.buffered = null;
    rt.dash.stop(rt.state, this.now);
    client.send(S2C.transfer, transfer);
  }

  /** เดินเข้าวงจุดเชื่อม: ส่งตั๋วให้ผู้เล่นคนนั้นและหยุดเดิน (ยืนรอจนตั๋วหมดอายุ แล้วต้องเดินออกก่อนขอใหม่) */
  private watchExit(rt: PlayerRuntime) {
    const transfer = this.exits.update(rt.playerId, rt.state, this.now);
    if (!transfer) return;
    rt.move = { x: 0, y: 0 };
    rt.buffered = null;
    rt.dash.stop(rt.state, this.now);
    this.clients.getById(rt.sessionId)?.send(S2C.transfer, transfer);
  }

  /** ลงทะเบียนว่าตัวละครอยู่ห้องนี้ (ห้องอื่นสั่งปล่อยได้เมื่อผู้เล่นถือตั๋วย้ายออกจากที่นี่) */
  private takeSeat(playerId: string) {
    getPresence().sit({
      playerId,
      mapId: this.fieldLayout.id,
      roomId: this.roomId,
      roomName: this.roomName,
      release: () => this.releasePlayer(playerId),
    });
  }

  /**
   * ผู้เล่นเข้าห้องอื่นด้วยตั๋ว: เอาตัวละครออก ปิดที่นั่งรอต่อใหม่ ตัดหน้าเก่า (CLOSE_CODE_MOVED)
   * แล้วรอ EXP ที่กำลังบันทึกให้เสร็จ ห้องใหม่จึงโหลดค่าล่าสุด · ของอยู่ในระบบบันทึก ไม่มีอะไรตกพื้น
   */
  private async releasePlayer(playerId: string): Promise<void> {
    const rt = this.runtimeByPlayerId(playerId);
    getPresence().stand(playerId, this.roomId);
    if (!rt) return;
    const client = this.clients.getById(rt.sessionId);
    const pending = rt.reconnection;
    this.exits.forget(playerId);
    this.removeRuntime(rt);
    pending?.reject(new Error("moved"));
    client?.leave(CLOSE_CODE_MOVED);
    await this.departing.track(playerId, this.settleLeaving(rt));
  }

  /** (G1.30) ออกจากห้อง: จดจุดยืนครั้งสุดท้าย แล้วรองานที่ค้างของคนนี้ */
  private settleLeaving(rt: PlayerRuntime): Promise<void> {
    const spot = this.spots.leave(spotOf(rt));
    return Promise.all([spot, this.settleOf(rt)]).then(() => {});
  }

  /** งานบันทึกที่ค้างของผู้เล่น (EXP + ของที่กำลังเก็บ + ลงแต้ม) ไม่ล้ม */
  private settleOf(rt: PlayerRuntime): Promise<void> {
    return Promise.allSettled([rt.saves, this.pickupWork.of(rt.playerId), rt.growth.settle()]).then(() => {});
  }

  /** (ลูกทีม ข 14 ธ.ค.) ลงแต้มสเตตัส/สกิล · กติกาทั้งหมดอยู่ใน ../growth/room-growth.ts */
  private async handleGrowth(kind: "stats" | "skills", client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    if (kind === "skills" && rt.state.mageTrial && !rt.growth.clericTrial && refuseForeignMageSkill(client, raw)) return;
    const previous = rt.growth.record.skillsLearned;
    await handleGrowthRequest(kind, client, rt.growth, raw, {
      playerId: rt.playerId,
      level: rt.state.level,
      frozen: this.exits.isFrozen(rt.playerId, this.readClock()),
      room: "FieldRoom",
    });
    // หัวใจเหล็ก (สกิล) และ VIT (G4.20 เมื่อสวิตช์เปิด) เปลี่ยน HP สูงสุด: HP ปัจจุบันเพิ่มเท่าที่สูงสุดเพิ่ม
    const p = rt.state;
    p.sightRank = rt.growth.sightRank;
    if ((rt.markFocus || rt.pulse) && kind === "skills") {
      const learned = rt.growth.record.skillsLearned;
      for (const id of ARCHER_SKILL_BOOK.keys()) if (previous[id] !== learned[id]) {
        resetMark(rt);
        delete rt.pulse;
        break;
      }
    }
    const max = maxWarriorHp(p.level, rt.growth);
    if (p.hp > 0) p.hp = Math.min(max, p.hp + Math.max(0, max - p.maxHp));
    p.maxHp = max;
  }

  private handleClassChange(client:Client,raw:unknown):void {
    const rt=this.runtimes.get(client.sessionId);if(!rt)return;
    const work=rt.saves.then(()=>changeFirstClass(client,rt.growth,rt.state,raw,{
      playerId:rt.playerId,frozen:this.exits.isFrozen(rt.playerId,this.readClock()),
      busy:rt.actionEndsAt>this.readClock()||rt.state.dashUntil>this.readClock(),
      refreshGear:()=>this.sendInventory(this.holderOf(rt.playerId,client),rt.playerId),
    })).catch(err=>console.error("[FieldRoom] class change failed",err));
    rt.saves=rt.growth.classWork=work;
  }

  /** ตั๋วที่ยังไม่หมดอายุส่งซ้ำ (ต่อใหม่ หรือเปิดหน้าใหม่รับช่วงตัวละคร) */
  private resendTransfer(client: Client, rt: PlayerRuntime) {
    const pending = this.exits.pendingTransfer(rt.playerId, this.readClock());
    if (pending) client.send(S2C.transfer, pending);
  }

  /** ลุกแล้วเล่นท่าลุก: เดินและตียังไม่ได้จนครบ PLAYER.getUpMs */
  private isGettingUp(p: PlayerState): boolean {
    return p.upAt > 0 && this.now < p.upAt + PLAYER.getUpMs;
  }

  // ---------- (G3.7) ล้มแล้วเลือก · กติกาอยู่ใน ./death.ts ----------

  private readonly deathHost: DeathHost<PlayerRuntime> = {
    now: () => this.now,
    holdsTicket: (rt) => this.exits.isFrozen(rt.playerId, this.now),
    seatOf: (playerId) => this.runtimeByPlayerId(playerId),
    standUp: (rt) => this.standUp(rt),
    sendToTown: (rt) => {
      const ticket = this.exits.pendingTransfer(rt.playerId, this.now) ?? this.exits.warp(rt.playerId, TOWN_MAP_ID, this.now);
      if (ticket) this.sendToPlayer(rt.playerId, S2C.transfer, ticket);
    },
    tell: (rt, result) => this.sendToPlayer(rt.playerId, S2C.reviveResult, result),
    saveExpLoss: (rt) => {
      const { playerId, state: { level, exp } } = rt;
      rt.saves = rt.saves
        .then(() => getServices().save.applyDeathLoss?.({ playerId, level, exp }))
        .then(saveWorked, (err) => saveFailed(this, "death", err));
    },
  };

  /** (G3.18) ดึงเพื่อนที่ล้มขึ้น 5 วินาที */
  private readonly pulls = new RescuePulls<PlayerRuntime>({
    death: this.deathHost,
    partyOf: (playerId) => getPartyService().partyIdOf(playerId),
    tell: (playerId, result) => this.sendToPlayer(playerId, S2C.rescueResult, result),
  });

  /** C2S.revive · งานจดใน pickupWork: ย้ายแมพแล้วห้องถัดไปรอให้หักของเสร็จก่อนโหลดกระเป๋า */
  private async handleRevive(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    this.now = this.readClock();
    const msg = parseRevive(raw);
    if (!msg) return client.send(S2C.reviveResult, refuseRevive(raw) satisfies ReviveResult);
    let result: ReviveDecision;
    try {
      result = await this.pickupWork.track(rt.playerId, answerRevive(this.deathHost, rt, msg, getServices().items));
    } catch (err) {
      console.error("[FieldRoom] ลุกด้วยหยาดรุ่งอรุณไม่สำเร็จ (ระบบบันทึก)", err);
      return client.send(S2C.reviveResult, refuseRevive(raw, "save-error") satisfies ReviveResult);
    }
    if (result.mode === "town") {
      client.send(S2C.reviveResult, result satisfies ReviveResult);
      const live = result.ok ? this.runtimeByPlayerId(rt.playerId) : undefined;
      if (live && live.state.hp <= 0) this.deathHost.sendToTown(live);
      return;
    }
    // ผลของคำขอสำเร็จไปแล้ว: อ่านกระเป๋าไม่ได้ก็ยังต้องตอบ
    const inventory = result.ok || result.reason === "no-item"
      ? await this.inventoryOf(rt.playerId).catch((err) => void console.error("[FieldRoom] อ่านกระเป๋าไม่สำเร็จ", err)) : undefined;
    client.send(S2C.reviveResult, { ...result, ...(inventory ? { inventory } : {}) } satisfies ReviveResult);
    if (result.ok && inventory) this.holderOf(rt.playerId, client).send(S2C.inventory, inventory);
  }

  /** A rescue is tied to a particular fall and current party, never to a client-supplied position. */
  private handleRescue(client: Client, raw: unknown): void {
    const msg = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
    const action = msg.action === "assist" ? "assist" : "request";
    const requestId = isRequestId(msg.requestId) ? msg.requestId as string : "";
    const targetId = typeof msg.targetId === "string" ? msg.targetId : undefined;
    const reply = (ok: boolean, reason?: RescueResult["reason"]) => client.send(S2C.rescueResult, { requestId, action, ok, reason, targetId } satisfies RescueResult);
    if (requestId && msg.action === "cancel") {
      const helper = this.runtimes.get(client.sessionId);
      if (helper) this.pulls.stop(helper.playerId, "cancelled");
      return;
    }
    if (!requestId || (msg.action !== "request" && msg.action !== "assist") || typeof msg.downAt !== "number" || !Number.isSafeInteger(msg.downAt)) return reply(false, "bad-request");
    const rt = this.runtimes.get(client.sessionId);
    if (!rt || rt.state.disconnected) return reply(false, "busy");
    this.now = this.readClock();
    const service = getPartyService();
    const partyId = service.partyIdOf(rt.playerId);
    if (!partyId) return reply(false, "not-party");
    if (action === "request") {
      if (!partyRescueReady(this.deathHost, rt, msg.downAt)) return reply(false, "not-down");
      if (rt.death.rescueParty === partyId && this.now - rt.death.rescueAskedAt < DEATH.partyRescueRetryMs) return reply(true);
      const sent = service.notifyRescue({ partyId, playerId: rt.playerId, name: rt.state.name, mapId: this.state.mapId, downAt: rt.state.downAt, expiresAt: rt.state.townAt });
      if (!sent) return reply(false, "no-helper");
      rt.death.rescueParty = partyId;
      rt.death.rescueAskedAt = this.now;
      return reply(true);
    }
    this.surveys.stop(rt.playerId, "survey-acted"); // (G10.87) ไปดึงเพื่อนแทน
    client.send(S2C.rescueResult, this.pulls.start(rt, { requestId, targetId, downAt: msg.downAt }));
  }

  /** ลุกตรงที่ล้ม HP และมานาเต็ม · แมพล่าสุดกลับมาเป็นแมพนี้ */
  private standUp(rt: PlayerRuntime) {
    const p = rt.state;
    this.now = this.readClock();
    this.keepOutOfObstacles(p);
    p.hp = p.maxHp;
    p.downAt = 0;
    p.townAt = 0;
    p.upAt = this.now;
    void this.pickupWork.track(rt.playerId, this.spots.arrive(spotOf(rt)));
    rt.lastDamagedAt = this.now;
    rt.regenCarry = 0;
    // (ลูกทีม ก 14 ธ.ค.) มานาหลังฟื้น: ตาม GROWTH.mp.refillOnRespawn (ตอนนี้เต็มเหมือน HP · รอเจ้าของ)
    const g = rt.growth;
    const mp = mpAfterRespawn(g.mp, g.maxMp);
    rt.mpCarry = 0;
    if (mp !== g.mp) {
      g.mp = mp;
      g.markDirty();
    }
  }

  private onPlayerKilled(rt: PlayerRuntime) {
    // (G3.7) ล้มลงแล้วนอนรอเลือก (./death.ts) · แมพล่าสุดเป็นเมืองทันที: ออกเกมหรือเซิร์ฟเวอร์ดับตอนล้ม = กลับมาที่เมือง
    rt.brands.clear();
    resetMark(rt);
    rt.seeds.clear();
    delete rt.pulse;
    rt.dewShots=0;
    rt.state.rootsReadyAt = rt.state.rootShieldUntil = rt.state.rootShield = 0;
    // End class effects at death, including any delayed poison or blades.
    if(rt.state.assassinTrial)this.pendingHits=this.pendingHits.filter(h=>h.sessionId!==rt.sessionId);
    rt.state.stepUntil = rt.state.stepRank = 0;
    rt.venom?.clear(); rt.shadows?.clear();
    rt.state.wingReadyAt = rt.state.wingUntil = rt.state.wingRank = 0;
    rt.state.burstReadyAt = rt.state.burstUntil = rt.state.burstRank = 0;
    fallDown(rt, this.now);
    void this.pickupWork.track(rt.playerId, this.spots.fall(spotOf(rt), TOWN_MAP_ID));
    rt.buffered = null;
    rt.comboIndex = null;
    rt.dash.stop(rt.state, this.now);
    this.pendingHits = this.pendingHits.filter((h) => h.sessionId !== rt.sessionId);
    for (const m of this.monsterBrains.values()) m.forget(rt.sessionId);
  }

  // ---------- สิ่งที่สมองมอนเรียกใช้ (MonsterHost) ----------

  targetablePlayer(sessionId: string): PlayerState | undefined {
    const rt = this.runtimes.get(sessionId);
    return rt && this.isHittablePlayer(rt) ? rt.state : undefined;
  }

  *targetablePlayers(): Iterable<[string, PlayerState]> {
    for (const [sid, rt] of this.runtimes) if (this.isHittablePlayer(rt)) yield [sid, rt.state];
  }

  /** (G18.171) มอนทุกตัวถามทุก 200 ms: ส่วนใหญ่ไม่มีใครใกล้ จึงคืนรายการว่างอันเดิม */
  playersNear(at: Point, reach: number): Iterable<[string, PlayerState]> {
    const ax = at.x, ay = at.y, far = (reach + 1) ** 2;
    let near: [string, PlayerState][] | undefined;
    for (const [sid, rt] of this.runtimes) {
      const dx = rt.state.x - ax, dy = rt.state.y - ay;
      if (dx * dx + dy * dy <= far && this.isHittablePlayer(rt)) (near ??= []).push([sid, rt.state]);
    }
    return near ?? NOBODY_NEAR;
  }

  sessionOfPlayer(playerId: string): string | undefined {
    return this.runtimeByPlayerId(playerId)?.sessionId;
  }

  /** (G6.231) มอนธรรมดาสู้ทหารกระดูกที่ใกล้กว่าหรือเพิ่งตีมันก่อน · บอสเลือกเป้าเอง */
  soldierFor(m: MonsterBrain, p: PlayerState) {
    return m instanceof OakBrain ? undefined : soldierFor(this, m, p);
  }

  /** ทหารกระดูกของคนนี้โดนตี: ส่งเลือดใหม่ให้เห็นทันที */
  soldierHurt(rt: PlayerRuntime) {
    soul.order(rt).next = 0;
  }

  newActionId(): string {
    this.actionSeq += 1;
    return `${this.actionSalt}${this.actionSeq.toString(36)}`;
  }

  /** ท่าของมอน (ท่าเตือน ท่าชน) จาก monsters.ts · (G18.73 step 2) สวิตช์ areaEvents: กล่องเอาออก เป้าได้เสมอ */
  broadcastAction(event: ActionEvent) {
    if (event.actorKind !== "monster") {
      this.broadcast(S2C.action, event);
      return;
    }
    this.sendFight(S2C.action, event, () => {
      const m = this.monsterBrains.get(event.actorId);
      const at: Point[] = [];
      if (m) at.push(m.state);
      if (event.area) at.push(event.area);
      const party = this.partyOfAny([event.targetId ? this.runtimes.get(event.targetId) : undefined]);
      return { at, wide: true, always: (sid) => sid === event.targetId || party(sid) || this.locksOn(sid, m) };
    });
  }

  // ---------- (G18.73 step 2, แชมป์ E) เหตุการณ์ต่อสู้ส่งเฉพาะคนใกล้ · กติกาและเหตุผลอยู่ใน rooms/area-events.ts ----------

  /** สวิตช์ areaEvents ปิด = ทุกคนเหมือนเดิม · เปิด = เข้ารหัสครั้งเดียว ข้ามคนที่ไกล (ไม่มีจุดหรือไม่มีคนไกล = ทุกคน) */
  private sendFight(type: string, msg: unknown, reach: () => FightReach): void {
    if (!this.cfg.areaEvents) {
      this.broadcast(type, msg);
      return;
    }
    const except = farFrom(this.clients, (sid) => this.runtimes.get(sid)?.state, this.fieldLayout, reach());
    if (except.length) this.broadcast(type, msg, { except });
    else this.broadcast(type, msg);
  }

  /** (G5.249) ทหารและท่าของ Soul Binder ให้คนที่อยู่ใกล้จอ · เจ้าของใช้ soul:state ของตัวเอง */
  protected showSoul(rt:PlayerRuntime,view:unknown):void {
    const except = farFrom(this.clients, (sid) => sid===rt.sessionId ? undefined : this.runtimes.get(sid)?.state, this.fieldLayout, { at: [rt.state], always: () => false });
    const own = this.clients.getById(rt.sessionId);
    if (own) except.push(own);
    if (except.length < this.clients.length) this.broadcast("soul:view", view, { except });
  }

  /** คนที่อยู่ปาร์ตี้เดียวกับผู้เล่นใน players (ผู้ทำ หรือคนที่โดน) */
  private partyOfAny(players: ReadonlyArray<PlayerRuntime | undefined>): (sid: string) => boolean {
    const party = this.party;
    if (!party) return () => false;
    const ids = new Set<string>();
    for (const rt of players) {
      const id = rt ? party.partyIdOf(rt.playerId) : undefined;
      if (id) ids.add(id);
    }
    if (!ids.size) return () => false;
    return (sid) => {
      const rt = this.runtimes.get(sid);
      const id = rt ? party.partyIdOf(rt.playerId) : undefined;
      return id !== undefined && ids.has(id);
    };
  }

  /** sid ล็อกมอนตัวนี้อยู่ (เป้าของผู้เล่น ไม่ใช่เป้าของมอน): ตีล่าสุดไม่เกิน AIM_MS ตีตรา (Archer) หรือยั่ว */
  private locksOn(sid: string, m: MonsterBrain | undefined): boolean {
    if (!m) return false;
    if (m.state.tauntBy === sid) return true;
    const rt = this.runtimes.get(sid);
    if (!rt) return false;
    return (rt.aim?.id === m.id && rt.aim.until > this.now) || rt.state.markTargetId === m.id;
  }

  /** ท่าของผู้เล่น: จุดของผู้ทำ เป้า จุดเริ่มวงท่า ปลายทางพุ่ง · ผู้ทำ ปาร์ตี้ และคนที่ล็อกเป้าเดียวกันได้เสมอ */
  private sendPlayerAction(rt: PlayerRuntime, event: ActionEvent): void {
    if (startsFight(event.moveId)) rt.fightAt = Math.max(rt.fightAt, event.startedAt);
    const m = event.targetId ? this.monsterBrains.get(event.targetId) : undefined;
    if (m) rt.aim = { id: m.id, until: this.now + AIM_MS };
    this.sendFight(S2C.action, event, () => {
      const at: Point[] = [rt.state];
      if (m) at.push(m.state);
      if (event.area) at.push(event.area);
      if (event.path) at.push({ x: event.path.toX, y: event.path.toY });
      const party = this.partyOfAny([rt]);
      return { at, always: (sid) => sid === rt.sessionId || party(sid) || this.locksOn(sid, m) };
    });
  }

  /** ลูกศร ลูกไฟ: จุดเริ่ม เป้า ปลายทางแทงทะลุ จุดกลางพายุหรือฝนไฟ · ผู้ยิง ปาร์ตี้ และคนที่ล็อกเป้าได้เสมอ */
  private sendBolt(rt: PlayerRuntime, bolt: Pick<MageBoltEvent, "targetId" | "x" | "y" | "pierce" | "tempest" | "rain" | "air" | "knifeFlight"> & Record<string, unknown>): void {
    this.sendFight(S2C.mageBolt, bolt, () => {
      const m = this.monsterBrains.get(bolt.targetId);
      const at: Point[] = [rt.state, { x: bolt.x, y: bolt.y }];
      if (m) at.push(m.state);
      if (bolt.pierce) at.push({ x: bolt.pierce.x + bolt.pierce.dx * bolt.pierce.length, y: bolt.pierce.y + bolt.pierce.dy * bolt.pierce.length });
      const field = bolt.tempest ?? bolt.rain ?? bolt.air ?? bolt.knifeFlight;
      if (field) at.push(field);
      const party = this.partyOfAny([rt]);
      return { at, always: (sid) => sid === rt.sessionId || party(sid) || this.locksOn(sid, m) };
    });
  }

  /** ผลฮิตบนมอน · ฆ่า = ทุกคนที่ยังเห็นมอนตัวนั้น (มอนใกล้ตัวเปิด: อยู่ในมุมมอง · ปิด: ทุกคนมีมอนในสถานะ จึงได้ทุกคน) */
  protected sendMonsterHit(rt: PlayerRuntime, m: MonsterBrain, hit: HitEvent, _moveId?: string): void {
    const near = this.near;
    if (hit.killed && !near) {
      this.broadcast(S2C.hit, hit);
      return;
    }
    this.sendFight(S2C.hit, hit, () => {
      const party = this.partyOfAny([rt]);
      const sees = hit.killed && near ? (sid: string) => near.viewOf(sid)?.has(m.state) === true : () => false;
      return { at: [m.state, rt.state], always: (sid) => sid === rt.sessionId || party(sid) || this.locksOn(sid, m) || sees(sid) };
    });
  }

  /** ผลฮิตบนผู้เล่น (โดน หลบ) · คนที่โดน ปาร์ตี้ของเขา และคนที่ล็อกมอนที่ตีได้เสมอ */
  private sendPlayerHit(sid: string, rt: PlayerRuntime, from: Point, by: MonsterBrain | undefined, hit: HitEvent): void {
    this.sendFight(S2C.hit, hit, () => {
      const party = this.partyOfAny([rt]);
      return { at: [rt.state, from], always: (s) => s === sid || party(s) || this.locksOn(s, by) };
    });
  }

  /**
   * ท่ามอนถึงเวลาโดน
   * - ทุบ (มีวงเตือน): โดนเฉพาะผู้เล่นที่ยังอยู่ในวงตอนนี้ (เดินออกทันแล้วไม่โดน · เกณฑ์ข้อ 8)
   * - ชน (ล็อกเป้า): โดนเฉพาะผู้เล่นที่มอนล็อกไว้ ถ้ายังอยู่ในระยะชน (ถอยออกทันแล้วไม่โดน)
   */
  pullToMaw(sid:string, source:Point, amount:number, prowAction?:string){
    const rt=this.runtimes.get(sid);
    if(!rt||!this.isHittablePlayer(rt)||this.exits.isFrozen(rt.playerId,this.now))return;
    const p=rt.state,d=distance(p,source);
    if(d>250||d<54||!lineOfSight(this.cfg.sight,source,p))return;
    if(prowAction){
      const last=this.prowPull.get(rt);
      if(last?.id!==prowAction){
        if(last && last.until>this.now)return;
        this.prowPull.set(rt,{id:prowAction,until:this.now+4000});
      }
    }
    for(let left=Math.min(amount,d-53);left>0;left-=3){
      const step=Math.min(3,left),a=Math.atan2(source.y-p.y,source.x-p.x);
      const x=p.x+step*Math.cos(a),y=p.y+step*Math.sin(a);
      if(isBlocked(this.cfg.collision,x,y,PLAYER.bodyRadius))break;
      p.x=x;p.y=y;
    }
  }
  resolveMonsterAttack(m: MonsterBrain, attack: PendingAttack) {
    const beat = attack.move.beats[attack.ringPass??0];
    if (!beat) return;
    if (!(m instanceof OakBrain)) strikeSoldiers(this, m, attack, beat, (area, u) => isInArea(area, u.x, u.y, 12), (rt: PlayerRuntime, damage) =>
      Math.max(1, Math.round(hitFromMonster(damage, m.def.typeId) * noviceDefenseFactor(seatCombatStats(rt.growth, rt.state.level).def))));
    if(m.def.codexKey==="iq-cart"){
      const sid=attack.cartContact,rt=sid && this.runtimes.get(sid);
      if(sid && rt && this.isHittablePlayer(rt) && distance(m.state,rt.state)<=beat.reach &&
         lineOfSight(this.cfg.sight,m.state,rt.state))this.hitPlayer(sid,rt,attack,beat.damage,m.state,m.def.codexKey,m);
      return;
    }
    if (attack.area) {
      const area = attack.area;
      const roots=attack.move.moveId==="cobra.roots" && attack.bossSweep && area.shape==="cone"
        ? rootBand(attack.bossSweep.to,attack.bossSweep.from):undefined;
      const lanes=attack.move.moveId==="cobra.fan" && area.shape==="cone"?leafFan(area):attack.move.moveId==="bell.rift" && area.shape==="rect"?bellLanes(area):undefined;
      const other=attack.move.moveId==="glasswing.cross" && area.shape==="rect"?crossOther(area):undefined;
      for (const [sid, rt] of this.runtimes) {
        // Only active fighters can be hit in field encounters.
        if(m.def.typeId===GEODE_ID || m.def.typeId===COBRA_ID || m.def.typeId===MARSHAL_ID || m.def.typeId===BELL_ID || m.def.typeId===BASTION_ID || m.def.typeId===PINE_ID || m.def.typeId===WASP_ID || m.def.typeId===DEW_ID || m.def.typeId===BOAR_ID || m.def.typeId===OAK_ID || m.def.typeId===GUARDIAN_ID){
          // (G6.152) คนที่รักษาเพื่อนที่สู้อยู่ก็เป็นผู้ร่วมสู้
          if(!(m instanceof OakBrain ? m.isFighter(rt.playerId) : m.damageBy.has(rt.playerId)) || !this.isHittablePlayer(rt))continue;
          const sweep=attack.bossSweep;
          if(sweep?.hit.has(rt.playerId))continue;
          if(roots){
            const d=distance(area,rt.state);
            if(d+PLAYER.bodyRadius<roots.innerRadius || d-PLAYER.bodyRadius>roots.radius)continue;
          }
          if(lanes ? !lanes.some(l=>isInArea(l,rt.state.x,rt.state.y,PLAYER.bodyRadius)) :
            !isInArea(area,rt.state.x,rt.state.y,PLAYER.bodyRadius) &&
            !(other && isInArea(other,rt.state.x,rt.state.y,PLAYER.bodyRadius)))continue;
          sweep?.hit.add(rt.playerId);
          const damage=m.def.typeId===BOAR_ID && attack.sweep?.pass===1?BOAR_COMBAT.afterburnDamage:beat.damage;
          this.hitPlayer(sid,rt,attack,damage,m.state,m.def.codexKey,m);
          continue;
        }
        if(area.shape==="circle" && area.queen){
          const sweep=attack.bossSweep;
          if(!this.isHittablePlayer(rt) || sweep?.hit.has(rt.playerId) ||
            !queenContact(area as QueenArea,rt.state,sweep?.from,sweep?.to))continue;
          sweep?.hit.add(rt.playerId);
          this.hitPlayer(sid,rt,attack,beat.damage,m.state,m.def.codexKey,m);
          continue;
        }
        if(m.def.codexKey?.startsWith("wc-")){
          const damage=whitecrownContact(m.def.codexKey,area,rt.state,beat.damage);
          if(damage!==undefined && this.isHittablePlayer(rt) && lineOfSight(this.cfg.sight,m.state,rt.state))this.hitPlayer(sid,rt,attack,damage,m.state,m.def.codexKey,m);
          continue;
        }
        if((m.def.codexKey?.startsWith("sr-")||m.def.codexKey?.startsWith("pb40-")) && !isInArea(area,rt.state.x,rt.state.y,0))continue;
        if(m.def.codexKey?.startsWith("sv-")){
          if(!isInArea(area,rt.state.x,rt.state.y,0)||attack.pillarHits?.has(rt.playerId))continue;
        }
        if(m.def.codexKey?.startsWith("fg-")){
          if(!isInArea(area,rt.state.x,rt.state.y,0))continue;
          if(m.def.codexKey==="fg-chime" && area.shape==="circle" &&
            (distance(area,rt.state)<74)!==(area.radius===74))continue;
        }
        if(m.def.codexKey?.startsWith("sw-")){
          if(!isInArea(area,rt.state.x,rt.state.y,0))continue;
          if(m.def.codexKey==="sw-bell" && area.shape==="circle" &&
            (distance(m.state,rt.state)<64)!==(area.radius===64))continue;
        }
        if(/^(fg|sw|iq|wr|mm|tp|jc|ec)-/.test(m.def.codexKey??"") && area.shape==="rect"){
          const dx=rt.state.x-area.x,dy=rt.state.y-area.y;
          const forward=dx*Math.cos(area.angle)+dy*Math.sin(area.angle);
          const side=Math.abs(dy*Math.cos(area.angle)-dx*Math.sin(area.angle));
          if(forward<0 || forward>area.length || side>area.width/2 || (!attack.sweep && Math.hypot(dx,dy)>area.length))continue;
          if(!this.isHittablePlayer(rt)||!lineOfSight(this.cfg.sight,m.state,rt.state))continue;
          const token=attack.sweep?.pass+":"+sid;
          if(attack.sweep?.hit.has(token))continue;
          attack.sweep?.hit.add(token);
          this.hitPlayer(sid,rt,attack,beat.damage,m.state,m.def.codexKey,m);
          continue;
        }
        if(area.shape==="cone" && /^(iq|jc|ec)-/.test(m.def.codexKey??"") && !isInArea(area,rt.state.x,rt.state.y,0))continue;
        if (this.isHittablePlayer(rt) && isInArea(area, rt.state.x, rt.state.y, PLAYER.bodyRadius) && (!m.def.typeId.startsWith("hollow.") || lineOfSight(this.cfg.sight,m.state,rt.state))) this.hitPlayer(sid, rt, attack, beat.damage, m.state, m.def.codexKey, m);
      }
      return;
    }
    if (attack.soldier) return;
    const rt = this.runtimes.get(attack.targetSession);
    if (rt && this.isHittablePlayer(rt) && distance(m.state, rt.state) <= beat.reach) this.hitPlayer(attack.targetSession, rt, attack, beat.damage, m.state, m.def.codexKey, m);
  }

  /** (G17.77) ยืนพักหลังอัปเดต: ไม่โดนตี และไม่ได้ส่วนแบ่งปาร์ตี้ */
  private isResting(playerId: string): boolean {
    const rt = this.runtimeByPlayerId(playerId);
    return !!rt && this.arrival.resting(rt);
  }

  private isHittablePlayer(rt: PlayerRuntime): boolean {
    return !this.duelOf(rt.sessionId) && rt.state.hp > 0 && !rt.state.disconnected && !this.arrival.active(rt, this.now) && !isSafe(rt, this.now);
  }

  /** aim = ความแม่นยำของคนตี (เปอร์เซ็นต์) หักจากโอกาสหลบ */
  private evades(rt:PlayerRuntime,damage:number,aim=0){
    const p=rt.state;
    const noviceDodge = damage > 0 && rt.growth.noviceProfile ? seatCombatStats(rt.growth, p.level).dodgePct ?? 0 : 0;
    return (rt.dash.dodging(this.now) || (damage > 0 && openingClass(rt.growth) && this.rng() < (dodgePct(equippedStats(rt.growth).agi) - aim) / 100)
      || (noviceDodge > aim && this.rng() < (noviceDodge - aim) / 100));
  }

  private defend(rt:PlayerRuntime,damage:number,health:number){
    const p=rt.state;
    const guarded = p.guardUntil > this.now && p.guardDefPct > 0 && damage > 0;
    const steadfast = this.skillRank(rt, "warrior.steadfast");
    const afterGuard = bonusTier(steadfast) === 2 ? B.steadfast.maxReduction : B.steadfast.reduction;
    const resistance = guarded ? traitValue("steadfast", steadfast)
      : bonusTier(steadfast) && this.now < rt.guardEndedAt + 1000 * B.steadfast.seconds ? afterGuard : 0;
    const heart = bonusTier(this.skillRank(rt, "warrior.heart"));
    const bonusDef = heart && health * 100 < p.maxHp * (heart === 2 ? B.heart.maxBelow : B.heart.below) ? B.heart.defPct : 0;
    const def = (guarded ? p.guardDefPct : 0) + bonusDef;
    // (G4.20 ทีม H) สวิตช์ค่าพลังเปิด: DEF ของตัวละครลดดาเมจก่อน แล้วบัฟตั้งโล่/หัวใจเหล็กคูณต่อเหมือนเดิม (ปัดครั้งเดียวท้ายสุด)
    const defense = (gearEffectsOn() || rt.growth.combatLive || rt.growth.gearBonus.def > 0) ? defenseFactor(seatCombatStats(rt.growth, p.level).def) : 1;
    const raw = rt.growth.noviceProfile ? damage * noviceDefenseFactor(seatCombatStats(rt.growth, p.level).def) : damage * (rt.growth.combatLive ? defense : 1);
    let amount = damage > 0 ? Math.max(1, Math.round(guardedDamage(raw, def) * (1 - resistance / 100))) : 0;
    if ((gearEffectsOn() || rt.growth.combatLive || rt.growth.gearBonus.def > 0) && amount > 1) {
      if (!rt.growth.combatLive) amount -= rt.growth.fractions.take("defense", amount, Math.round((1 - defense) * 10000));
      amount = Math.max(1, amount - rt.growth.fractions.take("guard", amount, rt.growth.worn.bonus?.guard ?? 0));
    }

    const rootsAbsorbed = p.rootShieldUntil > this.now ? Math.min(p.rootShield, amount) : 0;
    p.rootShield -= rootsAbsorbed;
    const rallyAbsorbed = rt.rallyUntil > this.now ? Math.min(p.rallyShield, amount-rootsAbsorbed) : 0;
    p.rallyShield -= rallyAbsorbed;
    const absorbed = rootsAbsorbed + rallyAbsorbed;
    return {guarded,amount,absorbed};
  }

  private hitPlayer(sid: string, rt: PlayerRuntime, attack: PendingAttack, damage: number, from: Point, sourceKey?:string, by?: MonsterBrain) {
    const p = rt.state;
    rt.fightAt = rt.monsterAt = this.now;
    // (ลูกทีม ก 13 ธ.ค.) ช่วงหลบของ Dash: ท่าพลาด ดาเมจ 0 ไม่ตัดการฟื้นเลือด ทุกคนเห็นว่าหลบ
    // (G4.28) สาย Novice หลบตามค่าหลบ (สุ่มเฉพาะตัวที่มีโอกาส) · คลาสทดลองเดิมและตัวเดิมเหมือนเดิมทุกอย่าง
    if(this.evades(rt,damage)){
      const miss: HitEvent = { actionId: attack.actionId, hitIndex: attack.ringPass ?? attack.sweep?.pass ?? 0, targetId: sid, targetKind: "player", damage: 0, critical: false, hpAfter: p.hp, killed: false, dodged: true };
      this.sendPlayerHit(sid, rt, from, by, miss);
      return;
    }
    // (G5.16 V108) บัฟตั้งโล่: DEF +guardDefPct ทุกทิศ → ดาเมจ × 100 ÷ (100 + DEF%) (ขั้นต่ำ 1)
    attack.landed = true;
    attack.pillarHits?.add(rt.playerId);
    // W-05 · shared per victim across the pack. A dodge never consumes the passive.
    if(sourceKey?.startsWith("pb40-")){
      const ready=this.pollenReady, d=distance(from,p);
      if(sourceKey==="pb40-clapper" && d>=70 && d<=98 && (ready.clapper.get(rt)??0)<=this.now && !this.exits.isFrozen(rt.playerId,this.now)){
        const dx=3*(p.x-from.x)/d,dy=3*(p.y-from.y)/d;
        for(let step=0;step<8;step++){
          if(isBlocked(this.cfg.collision,p.x+dx,p.y+dy,PLAYER.bodyRadius))break;
          p.x+=dx;p.y+=dy;
        }
        ready.clapper.set(rt,this.now+5000);
      }
      if(sourceKey==="pb40-lotus" && d>=96 && d<=146 && (ready.lotus.get(rt)??0)<=this.now){
        const old=this.monsterSlow.get(rt);
        if(!old||old.until<=this.now||old.factor>=.8)
          this.monsterSlow.set(rt,{factor:.8,until:this.now+1200});
        ready.lotus.set(rt,this.now+6000);
      }
      if(sourceKey==="pb40-horn" && !attack.ringPass && (ready.horn.get(rt)??0)<=this.now){
        this.pullToMaw(sid,from,32);
        ready.horn.set(rt,this.now+7000);
      }
    }
    if(sourceKey==="sr-codex" && !attack.ringPass)this.pullToMaw(sid,from,38);
    if(sourceKey==="sr-vine" && distance(from,p)>=110 && distance(from,p)<=164 &&
      (this.knotReady.get(rt)??0)<=this.now && (this.monsterSlow.get(rt)?.until??0)<=this.now){
      this.knotReady.set(rt,this.now+6000);
      this.monsterSlow.set(rt,{until:this.now+1300,factor:.82});
    }
    if(sourceKey==="sv-gate")this.pullToMaw(sid,from,30,attack.actionId);
    if(sourceKey==="sv-thorn" && attack.rootStrike && (this.knotReady.get(rt)??0)<=this.now){
      this.knotReady.set(rt,this.now+6000);
      this.monsterSlow.set(rt,{until:this.now+1000,factor:.8});
    }
    if((sourceKey==="sw-knot" || (sourceKey==="fg-pine" && attack.rootStrike)) && (this.knotReady.get(rt)??0)<=this.now){
      this.knotReady.set(rt,this.now+4000);
      this.monsterSlow.set(rt,{until:this.now+1200,factor:.8});
    }
    // (G6.223) ยางรากคำสาป: โดนซ้ำต่อเวลาใหม่ ไม่สะสมแรง
    if(sourceKey==="jc-root")this.monsterSlow.set(rt,{until:this.now+700,factor:.7});
    if(sourceKey==="iq-hook" && (this.hookReady.get(rt)??0)<=this.now){
      this.hookReady.set(rt,this.now+3000);
      const angle=Math.atan2(from.y-p.y,from.x-p.x);
      this.grovePush.set(rt,{start:this.now,x:Math.cos(angle),y:Math.sin(angle),distance:0,hook:clamp(distance(p,from)-53,0,48)});
    }
    if(sourceKey==="mm-moon-lotus"||sourceKey==="tp-jaw"){
      this.monsterRoot.set(rt,Math.max(this.monsterRoot.get(rt)??0,this.now+(sourceKey==="tp-jaw"?650:1200)));
    }
    if((sourceKey==="mm-moon-harp" && attack.ringPass===1)||sourceKey==="tp-coil"&&attack.flight){
      const a=attack.angle??Math.atan2(p.y-from.y,p.x-from.x);
      this.grovePush.set(rt,{start:this.now,x:Math.cos(a),y:Math.sin(a),distance:0,pulse:true});
    }
    if(sourceKey==="bp-resin-spider")this.monsterSlow.set(rt,{until:this.now+2000,factor:.6});
    if(sourceKey==="bp-bell-tortoise"){
      this.pinchedUntil.set(rt,Math.max(this.pinchedUntil.get(rt)??0,this.now+760));
      rt.buffered=null;
    }
    if(sourceKey==="bp-needle-fin"){
      const a=Math.atan2(p.y-from.y,p.x-from.x);
      this.grovePush.set(rt,{start:this.now,x:Math.cos(a),y:Math.sin(a),distance:0,fin:true});
    }
    if(sourceKey==="wr-crab" && attack.area?.shape==="rect"){
      const a=attack.area;
      if(Math.abs((p.y-a.y)*Math.cos(a.angle)-(p.x-a.x)*Math.sin(a.angle))<=26){
        this.pinchedUntil.set(rt,this.now+650);
        rt.buffered=null;
      }
    }
    if(sourceKey==="wr-ram" && attack.area?.shape==="rect"){
      const a=attack.area.angle;
      this.grovePush.set(rt,{start:this.now,x:Math.cos(a),y:Math.sin(a),distance:0,ram:true});
    }
    if(sourceKey==="grove-birch-whistler"){
      const angle=Math.atan2(p.y-from.y,p.x-from.x);
      this.grovePush.set(rt,{start:this.now,x:Math.cos(angle),y:Math.sin(angle),distance:0});
    }
    if(sourceKey==="wr-silk" || sourceKey==="grove-goldfish-bell" || sourceKey==="tower-cistern-toad")this.monsterSlow.set(rt,{until:this.now+1200,factor:.85});
    if(sourceKey==="camp-pollen-maw" || sourceKey==="mill-samara-scorpion")this.monsterSlow.set(rt,{until:this.now+1250,factor:.82});
    const defense=this.defend(rt,hitFromMonster(damage,by?.def.typeId),p.hp);
    if(p.soulBinder)soul.ward(rt,this.now,defense);
    const {guarded,amount,absorbed}=defense;
    const dealt = Math.min(amount - absorbed, p.hp);
    p.hp -= dealt;
    if(dealt>0 && p.hp>0 && sourceKey==="ec-bloom" && (this.emberSlowReady.get(rt)??0)<=this.now){
      this.emberSlowReady.set(rt,this.now+5000);
      this.monsterSlow.set(rt,{until:this.now+800,factor:.8});
    }
    if(dealt>0 && p.hp>0 && sourceKey==="ec-imp" && (this.emberPushReady.get(rt)??0)<=this.now){
      this.emberPushReady.set(rt,this.now+5000);
      const angle=Math.atan2(p.y-from.y,p.x-from.x);
      for(let remaining=28;remaining>0;remaining-=4){
        const x=p.x+4*Math.cos(angle),y=p.y+4*Math.sin(angle);
        if(isBlocked(this.cfg.collision,x,y,PLAYER.bodyRadius))break;
        p.x=x;p.y=y;
      }
    }
    rt.lastDamagedAt = this.now;
    if (!rt.growth.noviceProfile) rt.regenCarry = 0; // (G4.36) ทาง Novice ฟื้นระหว่างสู้: โดนตีแล้วเศษที่ฟื้นไว้ไม่หาย
    const killed = p.hp <= 0;
    const hit: HitEvent = {
      actionId: attack.actionId,
      hitIndex: attack.ringPass ?? attack.sweep?.pass ?? 0,
      targetId: sid,
      targetKind: "player",
      damage: dealt,
      critical: false,
      hpAfter: p.hp,
      killed,
    };
    if (guarded || absorbed) hit.guarded = true;
    if (absorbed) hit.absorbed = absorbed;
    // (G6.186) เท้าติดจากฮิตนี้หรือก่อนหน้า (ตรึงหรือหนีบ): บอกเวลาที่เดินได้อีก หน้าเกมจะได้ยืนรอ
    const feetUntil = Math.max(this.monsterRoot?.get(rt) ?? 0, this.pinchedUntil?.get(rt) ?? 0); // ห้องย่อในเทสต์ไม่มีสองตัวนี้
    if (!killed && feetUntil > this.now) hit.feetUntil = feetUntil;
    this.sendPlayerHit(sid, rt, from, by, hit);
    if (killed) {
      rt.banners.clear();
      rt.swordHits = rt.sweeps = rt.counterUntil = rt.counters = 0;
      rt.rallyUntil = p.paceUntil = p.rallyShield = 0;
      rt.guardEndedAt = -Infinity;
      this.onPlayerKilled(rt);
    }
  }
}

// Room selection is server-owned. Keep the meadow's original combat and travel
// lifecycle without inheriting its spawn tables or obstacles in the forest.
export class FieldRoom extends clericField(BaseFieldRoom) {}

abstract class EmptyHuntingField extends FieldRoom {

  protected override fieldConfig(): FieldRoomConfig {
    const collision = compileCollision(this.fieldLayout);
    return {
      ...super.fieldConfig(),
      collision, sight: collision,
      playerSpawn: this.fieldLayout.spawn, playerSpawnJitter: 0,
      slimeCount: 0, slimeSpawns: [], youngleafSites: [],
    };
  }
}

export class HollowwoodRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = HOLLOWWOOD_01;
  protected override fieldConfig() { return {...super.fieldConfig(), youngleafSites: FOREST_SITES}; }
}

export class ForestStairsRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = FOREST_STAIRS;
  protected override fieldConfig() { return {...super.fieldConfig(), youngleafSites: STAIRS_SITES}; }
}

export class WatchtowerRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = WATCHTOWER;
  protected override fieldConfig() { return {...super.fieldConfig(), youngleafSites:TOWER_SITES}; }
}

export class CaravanCampRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = CARAVAN_CAMP;
  protected override fieldConfig() { return {...super.fieldConfig(), youngleafSites:CAMP_SITES}; }
}

export class WindmillBluffRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = WINDMILL_BLUFF;
  protected override fieldConfig() { return {...super.fieldConfig(), youngleafSites:MILL_SITES}; }
}

export class AmberRootRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = AMBER_ROOT;
  protected override fieldConfig() { return {...super.fieldConfig(), youngleafSites:AMBER_SITES}; }
}

export class WildwoodRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = WILDWOOD;
}

export class SunRuinsRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = SUN_RUINS;
}

export class PlumRidgeRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = PLUM_RIDGE;
}

export class BellPinesRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = BELL_PINES;
}

export class CrystalCavernRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = CRYSTAL_CAVERN;
}

export class DawnsteamGorgeRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = DAWNSTEAM_GORGE;
}
export class CloudwingRidgeRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = CLOUDWING_RIDGE;
}
export class JadecragValleyRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = JADECRAG_VALLEY;
}
export class WhitecrownGlacierRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = WHITE_CROWN_GLACIER;
}
export class WinterstormPassRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = WINTERSTORM_PASS;
}
export class ShadowveilPavilionRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = SHADOWVEIL_PAVILION;
}
export class EmbercliffFlatsRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = EMBERCLIFF_FLATS;
}
export class FrostglassBasinRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = FROSTGLASS_BASIN;
}
export class SpiritWreckRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = SPIRIT_WRECK;
}
export class IronwhorlQuarryRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = IRONWHORL_QUARRY;
}
export class ThunderPlateauRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = THUNDER_PLATEAU;
}
export class MoonMirrorRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = MOON_MIRROR;
}
export class WindRiseRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = WIND_RISE;
}
export class PollenRoom extends EmptyHuntingField {
  protected override readonly fieldLayout = POLLEN;
}
