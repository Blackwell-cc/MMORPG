import * as soulPlayer from "../art/soul/player.mjs";
import { onRoom } from "../net/room-hook.ts";
import { atWorldMarket, WORLD_MARKET_NPC, WORLD_MARKET_NOTICE } from "@upclass/shared/data/world-market-site.ts";
import { StorageIntroControl } from "../logic/storage-intro-control.ts";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import * as PathFX from "../art/world/archer-ii-fx.mjs";
import * as PathUI from "../ui/archer-ii.mjs";
import {pathSkill} from "@upclass/shared/data/archer-ii.ts";
import { GuildPanel } from "../ui/guild-panel.ts";
import { guildNoticeText } from "../logic/guild-quest-text.ts";
import { CLERIC_PATH } from "../ui/cleric-career.ts";
import { avatarOfPlayer } from "@upclass/shared/avatar.ts";
import { DAGGERS, KNIFE_HOLD, KNIFE_MOVES, stepFactor } from "@upclass/shared/data/assassin.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { sparHeld } from "../logic/spar-result.ts";
import { SparWards } from "../logic/spar-ward.ts";
import type { ForgeDecision, ForgeMessage } from "@upclass/shared/data/forge.ts";
import { WARP_CALM_MS, WARP_COST, type WarpResult } from "@upclass/shared/data/warp.ts";
// ฉากทุ่งล่า · ฐานจากหัวหน้า ลูกทีม ค เป็นเจ้าของต่อ
// ฉากนี้รวมตรรกะฝั่งผู้เล่น: อ่านสถานะจากเซิร์ฟเวอร์ รับปุ่ม ส่งคำขอ และสั่งตัววาดผ่าน interface ใน src/view/
// ฉากไม่สร้างรูปทรงเอง (ยกเว้นจุดที่กล้องตามซึ่งมองไม่เห็น) Codex จึงเปลี่ยนภาพได้โดยไม่แตะไฟล์นี้
//
// กติกาที่ฉากรักษาไว้:
// - ผลทุกอย่าง (ดาเมจ HP EXP ของ) มาจากเซิร์ฟเวอร์ ฉากเล่นภาพรอยฟันไปก่อนได้เท่านั้น
// - เลขดาเมจขึ้นครั้งเดียวต่อ (actionId, hitIndex, targetId)
// - ทุกภาพผูกกับรหัสในสถานะ และสร้างใหม่จากสถานะทุกเฟรม จึงไม่วาดซ้ำแม้ต่อใหม่
import Phaser from "phaser";
import { followLoader, startArrival } from "../ui/loading.ts";
import { holdMapPictures } from "../art/ui/map-picture.ts";
import { holdBoardPicture, pictureItems, setCoverRush, setCoverUp, setLineBusy } from "../art/ui/board-picture.ts";
import { setMonsterLabelLevel } from "../art/world/monster-mark.ts";
import { ARRIVAL_MAX_MS, ARRIVAL_TOWN_MAX_MS } from "../logic/loading.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";

import { NoviceChoice } from "../ui/class-choice.ts";

import { AutoControl } from "./auto-control.ts";
import { distance as huntDistance, type HuntOrder } from "../logic/auto-hunt.ts";
import { HOTBAR_KEYS, hotbarJob, isHotbarKey, slotText } from "../logic/hotbar-items.ts";
import type { BarKey } from "@upclass/shared/hotbar.ts";
import {
  FIRST_MAP,
  SERVER_TICK_MS,
  type ActionEvent,
  type AttackKind,
  type AttackMessage,
  type HitEvent,
  type InteractionEvent,
  type EquippedItem,
  type GrowthSnapshot,
  type InventorySnapshot,
  type ItemStack,
  type PickupResult,
  type PlayerView,
  type QuestEvent,
  type RejectedEvent,
  type RewardEvent,
  type TransferEvent,
  type MonsterSitesEvent,
} from "@upclass/shared";
import { NPC_BY_ID, TALK_RANGE, atClassTrainer, type NpcDef, npcsOnMap } from "@upclass/shared/data/npcs.ts";
import { GuildRoundSeen } from "../logic/button-notices.ts";
import { playerSlot } from "../logic/player-slot.ts";
import { mainQuestMarker, questPointNpc, questMapPins, type QuestMapPin, type MainQuestMarker } from "../logic/main-quest-marker.ts";
import { npcInit } from "../logic/town-markers.ts";
import { afterHunt, questHunt, tutorialHunt } from "../logic/quest-hunt.ts";
import { NEXT_CHOOSE_CLASS, nextGoal, nextHop } from "../logic/next-goal.ts";
import { PotionHint, hasSellableDrops, hpPotionCount } from "../logic/potion-hint.ts";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { DASH } from "@upclass/shared/data/dash.ts";
import { getMove, type MoveDef } from "@upclass/shared/data/moves.ts";
import { skillReach } from "@upclass/shared/rules/combat.ts";
import { attackRate, eventRate, spellTimeOf } from "@upclass/shared/rules/attack-speed.ts";
import { WARRIOR_THRUST } from "@upclass/shared/data/warrior.ts";
import { REJECT_NO_MP } from "@upclass/shared/rules/mana.ts";
import { NOVICE_BREATH } from "@upclass/shared/rules/novice-skills.ts";
import { noviceClassOf } from "@upclass/shared/rules/novice.ts";
import { moveForClass, NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import { skillMoveOf, skillMpOf } from "../logic/novice-tree.ts";
import { ITEM, isSkillResetCard } from "@upclass/shared/data/items.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { classOfSkill, skillCooldownMs, skillOf } from "@upclass/shared/data/class-books.ts";
import { keyOf as clericKeyOf, supports as clericSupports } from "@upclass/shared/data/cleric-plan.ts";
import { BLESSING_REACH } from "../logic/auto-buff.ts";
import { clericII } from "@upclass/shared/data/cleric-ii.ts";
import { trialMageAttack, trialMageCooldownId } from "@upclass/shared/data/mage-541.ts";
import { mage541Picker } from "./mage-541-picker.ts";
import { ArcherSightMeter } from "../ui/archer-sight.ts";
import { MARK, ROOTS, ROOT_GUARD, THORNS, ARCHER_THORNS, SEED, ARCHER_SEED, BURST, FIRE_BURST, ARCHER_RAIN, RAIN, BRAND, ARCHER_BRAND, ARCHER_SKILL_BOOK, WING_TIME, ARCHER_PIERCE, PIERCE, ARCHER_BASIC, WING, wingFactor, ARCHER_VOLLEY, VOLLEY, TEMPEST, ARCHER_TEMPEST, rangedTrial } from "@upclass/shared/data/archer.ts";
import { SHOT_INSIDE, shotLands, shotRange } from "../logic/archer-reach.ts";
import { volleyReady, volleyTapUntil } from "../logic/archer-volley.ts";
import { MAGE_BASIC, MAGE_PERIOD_MS, MAGE_RANGE } from "@upclass/shared/data/mage.ts";
import { GAME_RULES, TUNING } from "../config/tuning.ts";
import { reviveView } from "../logic/field-revive.ts";
import { ReviveChoice, dawnDropCount } from "../logic/revive-choice.ts";
import { surveyBar } from "../logic/survey.ts";
import { OwnPull, pullBar, pulledBy, rescueNews } from "../logic/rescue-pull.ts";
import { PartyRescuePanel, type RescueRow } from "../ui/party-rescue-panel.ts";
import type { RescueNotice, RescueResult } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { mapArt } from "../art/hud/assets.ts";
import { FpsBox } from "../debug/fps-box.ts";
import { ActionGate, type ActionPlan } from "../logic/action-gate.ts";
import { CLICK_STOP, ClickMover, type ClickMoveTarget } from "../logic/click-move.ts";
import { ClickAttack, fingerGrow, monsterUnder, type ChaseStep } from "../logic/click-attack.ts";
import { SkillQueue } from "../logic/skill-queue.ts";
import { isSoulSkill, SOUL_MARGIN_MS, soulBusyMs } from "../logic/soul-cast.ts";
import { waterBetween } from "../logic/auto-water.ts";
import { AwayWatch } from "../logic/away.ts";
import { guardTyping } from "../logic/typing-guard.ts";
import { sightFor } from "../logic/clear-target.ts";
import { isFieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { BossFight, nearestFirst, shotTarget, swordTarget, type BossView } from "../logic/soft-target.ts";
import { FRAME_BROKEN, FRAME_BROKEN_EVENT, FrameGuard } from "../logic/frame-guard.ts";
import { clientErrors } from "../logic/client-errors.ts";
import { AutoWalk, type AutoWalkHost } from "./auto-walk.ts";
import { WalkMarkers } from "../logic/walk-marker.ts";
import { equipmentClassOf, activeEquipment, handsAllowCast } from "@upclass/shared/data/equipment.ts";
import { skillBoardOf } from "../logic/skill-reset.ts";
import type { ArcherResetDeps } from "../ui/archer-skill-board.ts";
import { fashionGear, readFashion } from "@upclass/shared/fashion.ts";
import { gearOfEquipped, gearOfRemote } from "../logic/warrior-look.ts";
import { journalEntries } from "../logic/quest-journal.ts";
import { FirstPaintPieces } from "../ui/first-paint-pieces.ts";
import { townMark } from "../logic/quest-box.ts";
import { firstQuestNews } from "../logic/quest-news.ts";
import { playerStorage } from "../logic/player-storage.ts";
import { GO_ON, questGo, questKey, type QuestKeyAct } from "../logic/quest-key.ts";
import type { TalkAction } from "../logic/quest-offer.ts";
import { QuestNav, type QuestNavOwner } from "../logic/quest-nav.ts";
import { KeyTaps } from "../logic/key-taps.ts";
import { isSkillMove, thrustPoint, wardRankOf, type ThrustPath } from "../logic/warrior-skills.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { DEFAULT_DASH_OPTIONS, DashControl, dashDirection, type DashBlock } from "../logic/dash.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { DashTrails, RoomBufferClock } from "../logic/dash-trail.ts";
import { durationS as DASH_FX_S } from "../art/world/codex/dash-v82/paint-dash.mjs";
import { debugFlags } from "../logic/debug-flags.ts";
import { displaySettings } from "../logic/display-settings.ts";
import { RoomSeen, SeenOnce } from "../logic/dedupe.ts";
import { FrameStats } from "../logic/frame-stats.ts";
import { HeldKeyBlock, inputVector, InputSender, MOVE_STALE_MS, usableMoveKeys, type MoveKeys, type Vec2 } from "../logic/input.ts";
import { SnapshotBuffer } from "../logic/interpolation.ts";
import { lifeLockedUntil, lifePoseAt } from "../logic/life-pose.ts";
import { collisionFor, layoutFor } from "../logic/map-collision.ts";
import { LocalPredictor } from "../logic/prediction.ts";
import { createRequestIdFactory, PendingRequests } from "../logic/requests.ts";
import { ServerClock, telegraphProgress } from "../logic/server-clock.ts";
import { SERVER_DELAY_DEFAULTS, ServerDelay, ownStepMs, releaseCreditMs } from "../logic/server-delay.ts";
import { WalkPickup } from "../logic/walk-pickup.ts";
import { aimAngle, pickNearestTarget, type TargetCandidate } from "../logic/targeting.ts";
import { playerAt, type ContextPlayer } from "../logic/player-context.ts";
import { formatSeconds, itemName, QUIET_REJECTS, rejectText, TH, type LinkStatus } from "../logic/text-th.ts";
import { menuShortcut } from "../logic/menu-shortcuts.ts";
import { gateLegs, WorldJourney } from "../logic/world-journey.ts";
import { worldMapMarkers, worldMapNpcs } from "../logic/world-map.ts";
import { isTownMap, nearestInteractable, newlyCompleted, npcAt, questLines, townNpcs, withinTalkRange, type TrackerLine } from "../logic/town.ts";
import { QuestBoard, TalkDialog } from "../ui/town-panels.ts";
import { TalkUnderWindow, walkedAway } from "../logic/talk-step.ts";
import { MapLoadingScreen } from "../ui/map-loading.ts";
import { itemsCoverage, mapCoverLimit } from "../logic/map-loading.ts";
import { restShare, type RestItems } from "../logic/entry-rest.ts";
import { LineCalm } from "../logic/line-calm.ts";
import { EntryPictures, questMonsterSheetUrl, talkPictureUrls } from "../art/ui/entry-pictures.ts";
import { UiSounds } from "../ui/ui-sounds.ts";
import { dropClaim, dropHidden } from "../logic/world-rules.ts";
import { MAIN_QUEST_NEXT_PAGE, MainQuestControl } from "./main-quest-control.ts";
import { ClassPathControl } from "../logic/class-path-control.ts";
import { ClassPathPage } from "../ui/class-path-page.ts";
import { classPaths } from "../logic/class-path.ts";
import { Level30GiftControl } from "../logic/level30-gift-control.ts";
import { LEVEL30_GIFT_TEXT } from "@upclass/shared/data/level30-gift.ts";
import { ClassChangeWatch, classGear, classKitGears, jobKeyOf, type ClassRun, type JobKey } from "../logic/class-change.ts";
import { StandStill } from "../logic/quiet-warm.ts";
import { ClassChangeTitle } from "../art/world/class-change-title.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { CLASS_CHOICE_LEVEL, classPointsReady, classStatsReady } from "../logic/novice-choice.ts";
import { WARRIOR_PATH } from "../ui/warrior-career.ts";
import { MAGE_PATH } from "../ui/mage-career.ts";
import { ASSASSIN_PATH } from "../ui/assassin-career.ts";
import { ARCHER_PATH } from "../ui/archer-career.ts";
import { CLASS_TRAINER_ID } from "@upclass/shared/data/class-path-quest.ts";
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { TutorialControl } from "./tutorial-control.ts";

import type { FieldStateLike, GameLink } from "../net/link.ts";
import { MonsterPanelTracker, labelKeepOut, numberKeepOut } from "../logic/monster-panel.ts";
import { hotbarWarmCooldown, panelWarmTypes, panelWarmView } from "../logic/window-warm.ts";
import { MonsterPanel } from "../ui/monster-panel.ts";
import { DummyPanel } from "../ui/dummy-panel.ts";
import { WarpCalm } from "../logic/warp-calm.ts";
import { UpdateControl } from "../ui/update-notice.ts";
import { FarmBack, setFarmSource, type Farm } from "../logic/farm-resume.ts";
import { dummyClickCounts, dummyMeterView } from "../logic/dummy-meter.ts";
import { PAGE_AUDIO, silentByChoice } from "../logic/page-audio.ts";
import { soundSettings } from "../logic/sound-settings.ts";
import {CLASS_POWER_ID} from "@upclass/shared/data/class-power-quest.ts";
import { TOWN_DUMMY, isTownDummy, nearDummy, type DummyRound } from "@upclass/shared/data/town-dummy.ts";
import { readShop, sellInventory, type SellResult, type ShopInfo } from "../net/shop-protocol.ts";
import { ShopRequests } from "../logic/shop-requests.ts";
import { EquipControl } from "./equip-control.ts";
import { StorageControl } from "./storage-control.ts";
// (G11.2 G11.12 แชมป์ ทีม E) ปาร์ตี้: หน้าต่าง กรอบ HUD คำเชิญ ติดตาม
import { PartyControl } from "./party-control.ts";
import { SocialControl } from "./social-control.ts";
import { PARTY } from "@upclass/shared/data/party.ts";
import { NameControl } from "./name-control.ts";
import { ChatControl } from "./chat-control.ts";
import { StorageWindow } from "../ui/storage-window.ts";
import { bagLimit, setBagStrength } from "../logic/bag-room.ts";
import { PotionControl } from "./potion-control.ts";
import { HotbarControl, skillNameOf } from "./hotbar-control.ts";
import { BagControl } from "./bag-control.ts";
import { bagNews } from "../logic/bag-new.ts";
import { handWords, touchMode } from "../logic/touch-mode.ts";
import { adventurerCount } from "../logic/town-adventurers.ts";
import { loadingHidden, playsHidden } from "../logic/hidden-loop.ts";
import { TouchControls } from "../ui/touch-controls.ts";
import { emailReminder } from "../ui/settings-security.ts";
import { TouchSlotPicker } from "../ui/touch-slots.ts";
import { guardSpeed } from "@upclass/shared/data/warrior-bonuses.ts";
import { warriorMoveFactor } from "@upclass/shared/data/warrior.ts";
import { GrowthControl } from "./growth-control.ts";
import { cooldownFace, formatCount, type CooldownFace } from "../art/hud/hud-math.ts";
import { WorldMap, type WorldMapDot } from "../ui/world-map.ts";
import { CameraZoom } from "./camera-zoom.ts";
import type {
  DashFx,
  DropSprite,
  HudMenuId,
  HudView,
  LifePose,
  MinimapDot,
  MonsterSprite,
  NpcSprite,
  PlayerSprite,
  QuestLine,
  QuestGuide,
  RendererFactory,
  FirstUseWarmer,
  SwingSpec,
  TelegraphHandle,
  WorldRenderer,
} from "../view/renderer.ts";

/** (G10.87) AUTO เริ่มสำรวจเองแล้วไม่สำเร็จ: ลองใหม่ได้หลังเท่านี้ */
const AUTO_SURVEY_RETRY_MS = 6000;
/** (G16.40) กดสกิลที่เหลือเวลารอเกินนี้ถึงมีเสียงทำไม่ได้ (กดก่อนพร้อมนิดเดียวยังส่งล่วงหน้าได้) */
const SKILL_DENY_MS = 300;
/** (G9.87) ภาพกล่องคุย ใบเควส และผู้พูดในบท */
const TALK_PICTURES = talkPictureUrls();
/** (G16.40) เสียงทำไม่ได้ดังห่างกันอย่างน้อยเท่านี้ ไม่รัวตอนกดซ้ำ */
const DENY_GAP_MS = 600;
/** (G4.45) บอก "ไม่ได้ EXP และของ" ซ้ำได้ทุกเท่านี้ (AUTO ฆ่าหลายตัวต่อนาที) */
const NO_REWARD_CHAT_MS = 30_000;

export interface FieldSceneDeps {
  link: GameLink;
  createRenderer: RendererFactory;
  /** โหลดไฟล์ภาพของตัววาดก่อนเริ่มฉาก (ตัววาดภาพจริงใช้ ตัววาดชั่วคราวไม่ต้องมี) */
  preloadRenderer?: (scene: Phaser.Scene) => void;
}

/** ข้อความที่ castMage541 คืนเมื่อส่งคำสั่งร่ายสำเร็จ · AUTO ใช้ดูว่าร่ายออกแล้วหรือยัง */
const MAGE_CASTING = "กำลังร่าย…";
/** (G2.18) ข้อความที่ castMage541 คืนเมื่อท่าเดิมยังไม่จบ · กดเองแล้วเจอข้อความนี้ = จำสกิลไว้ร่ายต่อ */
const MAGE_BUSY = "กำลังจบท่าเดิม ลองกดอีกครั้ง";

type KeyName = "W" | "A" | "S" | "D" | "E" | "O" | "ESC" | "F8" | "F9" | "SHIFT" | HotbarKeyName;
/** (ร้านยารอบ 2) ช่องลัด 3–7 ใช้ยาที่วางไว้ · เลิกปุ่ม 1 */
/** (ลูกทีม ง เฟส 2) ปุ่มเลข 1–8 ของแถบลัด (ร้านยารอบ 2 ใช้ 3–7) · ไม่ผูกเลข 0 และล้อเมาส์ */
type HotbarKeyName = "ONE" | "TWO" | "THREE" | "FOUR" | "FIVE" | "SIX" | "SEVEN" | "EIGHT" | "NINE" | "ZERO";
const HOTBAR_KEY_NAMES: ReadonlyArray<[HotbarKeyName, BarKey]> = [
  ["ONE", "1"],
  ["TWO", "2"],
  ["THREE", "3"],
  ["FOUR", "4"],
  ["FIVE", "5"],
  ["SIX", "6"],
  ["SEVEN", "7"],
  ["EIGHT", "8"],
  ["NINE", "9"],
  ["ZERO", "0"],
];
/** ช่อง 1 ของแถบลัด · (G2.12 เจ้าของสั่ง 25 ธ.ค.) เลิกปุ่ม Q: กดเลข 1 ใช้สกิลช่อง 1 ตามปกติ กด Q ไม่ทำอะไร (เว้นไว้ใช้อย่างอื่น) */
const Q_SLOT_KEY = "1";
const ARCHER_HELP = "WASD เดิน · คลิกมอนล็อกยิง · 1–0 ใช้สกิลหรือยา · Z AUTO · K ลากจัดสกิล · Esc เลิกล็อก";
/** (G5.113) เวทหรือธนูยิงไม่ถึงเพราะมีของบัง */
const SHOT_BLOCKED = "ขยับให้พ้นสิ่งกีดขวางหรือเข้าใกล้เป้าหมาย";
const RIVAL_FAR = "คู่ประลองอยู่ไกลเกินไป เข้าใกล้อีกนิด";
/** (G15.53) ปุ่ม F7 ไม่มีบนมือถือ */
const soundWords = (text: string) => handWords(text, text.replace("กด F7 เพื่อเปิด", "เปิดได้ที่ เมนู › ตั้งค่า › เสียง"));
const RANGED_HELP = "WASD/คลิกขวา เดิน · คลิกมอนล็อกยิง · 1–0 เวทและยา · Z AUTO · Esc เลิกล็อก · Shift พุ่ง · เดินทับเก็บของ";
/** (แชมป์ 1.2.8) ปุ่มที่ทำงานครั้งต่อการกด (ไม่ใช่กดค้าง) · นับจากเหตุการณ์กดลงทั้งหมด ไม่ใช้ JustDown (logic/key-taps.ts) */
/** (G11.19 แชมป์ ทีม E) O = เปิด/ปิดรายชื่อเพื่อน (ยังไม่มีปุ่มในเมนู HUD) */
const ONE_SHOT_KEYS = ["ESC", "E", "O", "SHIFT", "F8", "F9"] as const satisfies readonly KeyName[];
/** (G10.10 · แชมป์ 16 ธ.ค.) การกดลงของ WASD: แตะสั้นกว่าหนึ่งเฟรม (กดและปล่อยระหว่างเฟรม) ก็หยุดเดินตามคลิก (G10.44 รวมเข้า main) */
const MOVE_TAPS = ["W", "A", "S", "D"] as const satisfies readonly KeyName[];
/**
 * การกดของแถบลัด: เลขบนแป้น "1"–"0" = ช่องของหน้าที่เปิดอยู่ (G2.27) · คลิกหรือแตะช่อง = "#" + ช่องนั้นตรง ๆ
 * (ปุ่มบนมือถือมีของได้ทั้งสองหน้า จึงบอกช่องจริง ไม่ใช่เลขปุ่ม)
 */
const SLOT_TAP = "#";
const HOTBAR_TAPS: ReadonlySet<string> = new Set([...HOTBAR_KEY_NAMES.map(([, key]) => key), ...HOTBAR_KEYS.map((slot) => SLOT_TAP + slot)]);

interface Remote<S> {
  sprite: S;
  buffer: SnapshotBuffer;
  lastX: number;
  lastY: number;
  /** ตำแหน่งที่วาดเฟรมนี้ */
  rx: number;
  ry: number;
}

interface LiveTelegraph {
  handle: TelegraphHandle;
  startedAt: number;
  resolvesAt: number;
  /** ลบทิ้งแน่ ๆ เมื่อเลยเวลานี้ (เวลาเครื่องเรา) กันค้างถ้านาฬิกาเพี้ยน */
  dieAtLocal: number;
  /** (G6.10) ผู้ทำท่า · ท่ามอนที่ถูกยกเลิกเพราะโล่แตก/สตัน ลบวงเตือนทันที */
  actorId: string;
  hostile: boolean;
}

interface PendingAttack {
  kind: AttackKind;
}

/** ภาพรอยฟันของเราที่รอเล่นตอนท่าเริ่มจริง (ถ้าต้องรอท่าเดิมจบก่อน) */
interface QueuedSwing {
  at: number;
  requestId: string;
  angle: number;
  /** เป้าที่ล็อกตอนกด (บันทึกไว้ให้เทสต์อ่าน) */
  targetId?: string;
  spec: Omit<SwingSpec, "from" | "angle" | "own">;
  /** (G16.8) มุมที่เซิร์ฟเวอร์ใช้ตรวจโดน (ActionEvent.angle) ถ้าประกาศมาก่อนภาพเริ่ม */
  hitAngle?: number;
}

interface PendingPickup {
  dropId: string;
  itemTypeId: string;
  qty: number;
  /** ตำแหน่งของตอนขอเก็บ ใช้เล่นภาพของลอยเข้าตัวเมื่อเซิร์ฟเวอร์ยืนยัน */
  x: number;
  y: number;
}

/** ชื่อแผนที่บนมินิแมป แผนที่ใหญ่ และจอเปลี่ยนแมพ · ชื่อจากงานของ Codex ยังไม่ใช่ชื่อที่เจ้าของล็อก */
const mapNameOf = (mapId: string): string => TH.mapNames[mapId] ?? TH.hud.mapFallback;
/** เดินห่าง NPC เกินระยะคุยไปอีกเท่านี้ กล่องบทพูด/แผงกระดานปิดเอง */
const TALK_CLOSE_SLACK = 60;
/** (G12.31) ห่างจุดหมายของเควสไม่เกินนี้ = ถึงแถวจุดล่าแล้ว (โดนมอนตีในวงนี้ หยุดเดินแล้วเปิด AUTO เลย) */
const QUEST_HUNT_NEAR = 400;
/** จำรหัสท่าย้อนหลังเท่านี้ ใช้หาว่าใครเป็นผู้ตีของแต่ละการโดน */
const ACTION_ACTORS_MAX = 256;

/** บันทึกการโดนที่ได้จากเซิร์ฟเวอร์ ใช้เทียบกับตัวเลขบนจอ (เกณฑ์ข้อ 2) */
export interface HitLogEntry {
  burst?: {x:number; y:number};
  burstHit?:true;
  hunterPulse?:HitEvent["hunterPulse"];
  dew?:HitEvent["dew"];
  huntMark?:HitEvent["huntMark"];
  thornCombo?:boolean;
  seedUntil?:number;
  emberPct?: number;
  receivedAt: number;
  actionId: string;
  hitIndex: number;
  targetId: string;
  damage: number;
  critical: boolean;
  hpAfter: number;
  killed: boolean;
  shown: boolean;
  /** โดนตอนพุ่ง (ช่วงหลบ HitEvent.dodged): ไม่หักเลือด ไม่มีท่าเจ็บหรือเลข 0 · ตัววาดโลกลอยคำว่า "หลบ" แทน */
  dodged?: boolean;
}

const HIT_LOG_MAX = 300;
/** ภาพรอยฟันที่เล่น (ของเราและของคนอื่น) ไว้ให้เทสต์อ่านทิศ · ลูกทีม ง 14 ธ.ค. */
interface SwingLogEntry {
  at: number;
  own: boolean;
  actorId?: string;
  moveId?: string;
  angle: number;
  requestId?: string;
  actionId?: string;
  targetId?: string;
}
const SWING_LOG_MAX = 40;
/** คลิกที่ยังติดคูลดาวน์ จำไว้ใช้ทันทีที่คูลดาวน์หมดภายในเวลานี้ */
const CLICK_BUFFER_MS = 250;
/** (G2.17) คลิกพื้นว่าง: ฟันโดนเฉพาะมอนในระยะตีปกติของดาบ (ไกลกว่านี้ = ฟันลมไปทางเมาส์) */
const CLICK_SWING_PX = 165;
/** (G2.21) ปุ่มตีบนจอมือถือวิ่งไปหามอนใกล้สุดได้ไกลเท่านี้ (ราวครึ่งจอ) · ไกลกว่านี้ = ฟันลมไปทางที่หัน */
const TOUCH_SEEK_PX = 360;

/** เผื่อทางเดินก่อนพุ่ง (เริ่มเก็บทางคนอื่นก่อน 40 ms × เดิน 242 px/s ≈ 10 px) ในความยาวสูงสุดของเส้นลม */
const DASH_TRAIL_LEAD_PX = 10;

onRoom(soulPlayer.connect);

export class FieldScene extends Phaser.Scene {
  private readonly link: GameLink;
  /** (G9.95) ปิงนิ่งและไม่ได้สู้อยู่ = โหลดแมพข้างเคียงล่วงหน้าได้ */
  private readonly lineCalm = new LineCalm();
  private readonly createRenderer: RendererFactory;
  private readonly preloadRenderer: ((scene: Phaser.Scene) => void) | undefined;
  private world!: WorldRenderer;
  private hud!: HudView;
  private keys!: Record<KeyName, Phaser.Input.Keyboard.Key>;
  /** (ร้านยา) ซื้อในแท็บซื้อของร้าน D2 และปุ่ม 1 ใช้ยา HP */
  private potions!: PotionControl;
  /** (ลูกทีม ง เฟส 2) ฝั่งสกิลของแถบลัด 1–8 (แถบเดียวกับยา) */
  private hotbar!: HotbarControl;
  /** (Session B อุปกรณ์ขั้น B) สวม/ถอด */
  private equips!: EquipControl;
  /** (G7.159–G7.161) จัดช่องและทิ้งของ */
  private bagCtl!: BagControl;
  /** (G4.4 · แชมป์) ลงแต้มสเตตัส */
  private growthReq!: GrowthControl;
  /** (will N10 คลัง · หน้าต่างชั่วคราว) ฝาก/ถอน */
  private storage!: StorageControl;
  /** (G11.2 แชมป์ ทีม E) ปาร์ตี้ */
  private party!: PartyControl;
  /** (G11.16 G11.17 G11.19 G11.21) เพื่อน คำขอ โปรไฟล์ */
  private social!: SocialControl;
  /** (G11.2) ทางเดินตามคลิกตอนนี้มาจากการติดตามสมาชิก */
  private followSteering = false;
  /** (แชมป์ G1.2) หน้าตั้งชื่อครั้งแรก */
  private naming?: NameControl;
  /** (แชมป์ G11.4) แชตผู้เล่น · ต่อเมื่อ HUD มีแผงแชต A */
  private chat?: ChatControl;
  private guild?: GuildPanel;
  private storageWin: StorageWindow | undefined;
  private followProxy!: Phaser.GameObjects.Zone;
  /** ซูมกล้อง V80 (ล้อเมาส์ 100–150% · ปุ่ม 0) · ลูกทีม ก รอบ 9 */
  private cameraZoom!: CameraZoom;

  private readonly clock = new ServerClock();
  /** สถานะเซิร์ฟเวอร์ชุดหนึ่งตรงกับทางเดินของเราตรงไหน (ลูกทีม ง รอบ 10) */
  private readonly serverDelay = new ServerDelay(SERVER_DELAY_DEFAULTS(SERVER_TICK_MS));
  private readonly moves = new InputSender();
  /** ปุ่มเดินที่ค้างมาจากก่อนย้ายแมพ ไม่นับจนกว่าจะปล่อย (13 ธ.ค.) */
  private readonly heldBlock = new HeldKeyBlock();
  // ---------- คลิกขวาเดิน และพุ่ง (ลูกทีม ง 13 ธ.ค.) ตรรกะอยู่ใน logic/click-move.ts และ logic/dash.ts ----------
  private readonly clickMove = new ClickMover({ radius: GAME_RULES.bodyRadius });
  /** (G10.20) นำทางบทสอน: ใช้ตัวเดินตามคลิกตัวเดียวกัน · ข้อมูลจากฉากผ่าน autoWalkHost() · ตัวคุมบทสอนของทีม C รับผ่าน deps.autoWalk */
  private readonly autoWalk = new AutoWalk(this.autoWalkHost());
  /** แสงจุดคลิกเดิน V96.4 ของตัวเรา (ลูกทีม ง 14 ธ.ค.) ภาพอย่างเดียว · ClickMover บอกเมื่อหยุด (ติดจริง = กากบาท) */
  private readonly walkMarks = new WalkMarkers();
  /** (ไว้ตรวจ) ตารางหาทางของคลิกขวาที่ใช้อยู่ · "map" = โลกชนจริงของแมพ */
  private plannerMode: "map" | "open" | "boxed" = "map";
  /** เวลาจากเฟรมก่อน (ms ของ performance.now ไม่ใช่ delta ของ Phaser ที่ถูกเกลี่ย) · แสงจุดคลิกใช้แยกหน้าเว็บค้างจากติดจริง */
  private frameGapMs = 0;
  private gapFrameAt: number | undefined;
  private readonly dash = new DashControl({ distance: DASH.distance, durationMs: DASH.durationMs, cooldownMs: DASH.cooldownMs });
  /** คลิกขวาที่ยังไม่ได้ใช้ (จุดในโลกตอนคลิก) */
  private rightClick: Vec2 | undefined;
  /** (G2.11) คลิกขวาบนแผนที่ใหญ่ที่ยังไม่ได้ใช้ (จุดในโลก) และบันทึกการเดินจากแผนที่ที่ยังเดินอยู่ (ไว้ซ่อนหมุดตอนหยุด) */
  private mapClick: Vec2 | undefined;
  private mapWalk: object | undefined;
  private journey: WorldJourney | undefined;
  /** (G2.17) มอนที่คลิกซ้ายไว้ (วิ่งไปตีจนตาย) · คลิกซ้ายที่ยังไม่ได้ใช้ (จุดในโลก) · บันทึกการเดินเข้าหามอนตัวนั้น */
  private readonly clickAttack = new ClickAttack();
  private leftClick: Vec2 | undefined;
  private chaseWalk: object | undefined;
  /** (G2.17) คลิกพื้นว่างแล้วธนู/เวทยังไม่พร้อมยิง: จำไว้ถึงเวลานี้ */
  private airQueuedUntil = 0;
  /** ห้องนี้รองรับการพุ่ง (สถานะตัวเรามี dashReadyAt) · ไม่รองรับแล้วส่ง "dash" ไป ห้องจะตัดการเชื่อมต่อ */
  private dashSupported = false;
  private dashHudReadyAt = Number.NaN;
  /** ภาพท่าพุ่ง V82 ทุกคน (ลูกทีม ง รอบ 11) ทางต่อคนต่อครั้ง ตรรกะอยู่ใน logic/dash-trail.ts */
  private readonly dashTrails = new DashTrails({ showMs: DASH_FX_S * 1000, moveMs: DASH.durationMs, maxLengthPx: DASH.distance + DASH_TRAIL_LEAD_PX });
  private readonly dashTrailKeys = new Set<string>();
  private readonly dashClock = new RoomBufferClock();
  /** เวลาเครื่องของ stepSelf ครั้งก่อน (เดินและพุ่งใช้เวลาจริงระหว่างเฟรม) */
  private lastSelfStepAt: number | undefined;
  /** ทิศและความเร็วที่ตัวเราเดินเฟรมล่าสุด (ใช้ตอนปล่อยปุ่มในเฟรมที่ค้าง · รอบ 13) */
  private lastWalk: { dir: Vec2; scale: number } | undefined;
  /** ทดสอบ: เฟรมที่ปล่อยปุ่มล่าสุดยาวเท่าไร เดินชดเชยไปเท่าไร (ms) */
  private releaseNote: { frameMs: number; creditMs: number } | undefined;
  private dialogWasOpen = false;
  /** ทดสอบ: การกด Shift แต่ละครั้ง (ส่งหรือไม่ เพราะอะไร) */
  readonly dashLog: Array<{ at: number; sent: boolean; block?: DashBlock; seq?: number; dir?: Vec2; from?: Vec2; rejected?: string }> = [];
  /** ทดสอบ: ทุกครั้งที่ตัวเราหยุดเดิน (ปล่อยปุ่มหรือเดินตามคลิกจบ) ตำแหน่งที่ทายไว้ตอนหยุด ใช้วัดว่าเซิร์ฟเวอร์หยุดห่างแค่ไหน */
  readonly stopLog: Array<{
    at: number;
    x: number;
    y: number;
    by: "keys" | "click";
    frameMs?: number;
    creditMs?: number;
    /** (ไว้ตรวจ ข้อ 14) จุดเริ่มเดิน · ส่วนแก้ที่ใช้ระหว่างเดิน · ส่วนแก้ที่ยังค้างตอนหยุด · ค่าเทียบล่าสุด */
    from?: Vec2;
    corrected?: Vec2;
    pending?: Vec2;
    lagMs?: number;
    leadMs?: number;
  }> = [];
  private walkingBy: "keys" | "click" | undefined;
  /** (ไว้ตรวจ ข้อ 14) ตอนเริ่มเดินครั้งนี้: ตำแหน่งและส่วนแก้รวม ณ ตอนนั้น */
  private walkStart: { x: number; y: number; cx: number; cy: number } | undefined;
  /** ทดสอบ: ค่าที่ใช้เทียบกับเซิร์ฟเวอร์ครั้งล่าสุด */
  private lastReconcile = { lagMs: 0, leadMs: 0, errPx: 0 };
  private readonly predictor = new LocalPredictor({
    speed: GAME_RULES.walkSpeed,
    bounds: { width: FIRST_MAP.width, height: FIRST_MAP.height },
    // ชนของกีดขวางด้วยกติกาเดียวกับเซิร์ฟเวอร์ (rules/collision.ts) เปลี่ยนตามแมพใน applyMap()
    collision: { world: collisionFor(FIRST_MAP.id, FIRST_MAP), radius: GAME_RULES.bodyRadius },
    ...TUNING.prediction,
  });
  private mapId = "";
  private readonly flags = debugFlags(location.search);
  /** ท่าล้ม/ลุกของเราเฟรมนี้ */
  private selfPose: LifePose = { kind: "alive" };
  /** เวลาเซิร์ฟเวอร์ที่เห็น HP หมดครั้งแรก ของผู้เล่นที่เซิร์ฟเวอร์ยังไม่ส่ง downAt (เซิร์ฟเวอร์รุ่นเก่า) */
  private readonly seenDownAt = new Map<string, number>();
  /** เวลาแต่ละเฟรม สำหรับ ?fps=1 และ __upclass.stats() */
  private readonly frames = new FrameStats();
  private lastFrameAt = Number.NaN;
  private lastFpsShowAt = 0;
  private fpsBox: FpsBox | undefined;
  /** แผนที่ใหญ่ (ปุ่ม M) */
  private worldMap: WorldMap | undefined;
  private lastWorldMapAt = 0;
  private self: { key: string; sprite: PlayerSprite } | undefined;
  private selfFacing = 0;
  private facingLockedUntil = 0;
  private lastReconcileTime = Number.NaN;
  /** (G12.18) serverTime ล่าสุดที่เห็น และเวลาเครื่องเราตอนเห็น · ไม่ได้สถานะใหม่นานเกิน MOVE_STALE_MS = พักการส่งทิศใหม่ */
  private stateSeenTime = Number.NaN;
  private stateSeenAt = 0;
  private lastSelfX = Number.NaN;
  private lastSelfY = Number.NaN;

  private readonly others = new Map<string, Remote<PlayerSprite>>();
  private readonly monsters = new Map<string, Remote<MonsterSprite>>();
  /** (G18.69) จุดเกิดมอนของห้องปัจจุบัน (ขอครั้งเดียวต่อห้อง) · AUTO เดินอิสระและปุ่มนำทางเควสใช้เมื่อไม่เห็นมอนชนิดนั้น */
  private monsterSites: MonsterSitesEvent | undefined;
  private sitesKey = "";
  private siteRows(): MonsterSitesEvent["sites"] {
    return this.monsterSites && this.monsterSites.mapId === this.mapId ? this.monsterSites.sites : [];
  }
  private readonly drops = new Map<string, DropSprite>();
  private readonly telegraphs = new Map<string, LiveTelegraph>();
  private readonly seenKeys = new Set<string>();
  private targetedId: string | undefined;
  private meleeTarget: {id:string; until:number} | undefined;
  /** (ลูกทีม ง 14 ธ.ค.) มอนที่สกิลล็อกไว้ แสดงเครื่องหมายเป้าที่ตัวนี้จนท่าสกิลจบ */
  private skillLockId: string | undefined;
  private skillLockUntil = 0;
  readonly swingLog: SwingLogEntry[] = [];
  private readonly walkPickup = new WalkPickup();
  private pickupCandidate: string | undefined;

  /** (G9.92) ท่า ดาเมจ รางวัลที่แสดงแล้วของห้องนี้ · clearWorld ลืมทั้งหมด */
  private readonly roomSeen = new RoomSeen();
  /** (G6.186) เราเดินไม่ได้ถึงเวลานี้ (เวลาเซิร์ฟเวอร์ จาก HitEvent.feetUntil) */
  private feetUntil = 0;
  private readonly pendingAttacks = new PendingRequests<PendingAttack>();
  private readonly pendingPickups = new PendingRequests<PendingPickup>();
  /** รหัสท่า -> ผู้ทำท่า (รหัสในห้อง) */
  private readonly actionActors = new Map<string, string>();
  /** (G5.89) รหัสท่า -> รหัสท่าในตาราง (moveId) ให้ภาพผลโดนเป็นของท่าที่ทำให้โดนจริง */
  private readonly actionMoves = new Map<string, string>();
  /** เลเวลล่าสุดที่เห็นของผู้เล่นแต่ละคน ใช้เล่นแสงเลเวลอัปเมื่อสถานะเซิร์ฟเวอร์เพิ่มเลเวล */
  private readonly levels = new Map<string, number>();
  private lastMinimapAt = 0;
  private readonly newRequestId = createRequestIdFactory();
  /** (G3.8) ล้มแล้วเลือก: ลุกตรงนี้ หรือกลับเมือง */
  private readonly reviveChoice = new ReviveChoice((msg) => this.link.sendRevive?.(msg) ?? false, () => this.newRequestId(), msg => this.link.sendRescue?.(msg) ?? false);
  private readonly chooseRevive = (mode: "here" | "town") => void this.reviveChoice.choose(mode, performance.now());
  private readonly askRescue = () => void this.reviveChoice.askRescue(performance.now());
  private readonly rescueNotices = new Map<string, RescueNotice>();
  /** (G3.18) เรากำลังดึงเพื่อนขึ้นอยู่ */
  private readonly ownPull = new OwnPull();
  private rescuePanel?: PartyRescuePanel;
  private readonly bag = new Map<string, ItemStack>();
  /** (อุปกรณ์ขั้น B) ของที่สวมอยู่ ตามที่เซิร์ฟเวอร์ยืนยัน (ไม่อยู่ใน bag) */
  private forging?: ForgeMessage;
  private forgeOutcome?: ForgeDecision;
  private equipped: EquippedItem[] = [];
  /** (G7.178) ได้กระเป๋าแล้วแต่ยังไม่รู้รหัสตัวละคร */
  private bagUnnoted = false;
  private observedFashion?: string;
  /** ของที่เพิ่งเก็บสำเร็จ แต่สถานะยังไม่ทันลบออกจากพื้น ไม่ขอเก็บซ้ำ (dropId → หมดอายุเมื่อ) */
  private readonly claimedDrops = new Map<string, number>();
  private readonly gate = new ActionGate({
    basicMoveId: GAME_RULES.basicMoveId,
    skillMoveId: GAME_RULES.skillMoveId,
    comboStages: GAME_RULES.comboStages,
    comboWindowMs: GAME_RULES.comboWindowMs,
    sendEarlyMs: GAME_RULES.inputBufferMs - TUNING.sendSafetyMs,
  });
  private queuedSwing: QueuedSwing | undefined;
  /** ช่วงที่ตัวเราฟันอยู่ (นาฬิกาเครื่อง) เซิร์ฟเวอร์ให้เดินช้าลงช่วงนี้ ฝั่งเกมจึงทายแบบเดียวกัน */
  private selfAttackFrom = Number.NEGATIVE_INFINITY;
  private selfAttackUntil = Number.NEGATIVE_INFINITY;
  private confirmedAttackUntil = Number.NEGATIVE_INFINITY;
  /** (G5.19) ท่าที่เราส่งล่าสุด (แทงเปิดทาง: ยืนนิ่งจนเซิร์ฟเวอร์ส่งทางพุ่งมา) */
  private selfAttackMoveId: string | undefined;
  /** (G5.19) แทงเปิดทางของเรา: ทางที่เซิร์ฟเวอร์พาตัวไป (เวลาเซิร์ฟเวอร์) · ตัวเราเลื่อนตามทางนี้ ไม่เทียบตำแหน่งจนผลกลับมา */
  private thrust: { path: ThrustPath; holdUntil: number } | undefined;
  /** เวลาเซิร์ฟเวอร์โดยประมาณของเฟรมนี้ */
  private serverNow = 0;
  private auto!: AutoControl;
  private autoRoute: { id:string; x:number; y:number; until:number } | undefined;
  private maxMp = 0;
  /** (G4.28) ตีไวของเรา (attackSpeedPct ÷ 100 จาก S2C.growth ล่าสุด) ใช้ทายท่าที่ยังไม่ได้คำตอบ · เวลาที่ยืนยันแล้วมาจาก ActionEvent.rate */
  private ownRate = 1;
  private noviceJobLabel: string | undefined;
  private novicePanel: NoviceChoice | undefined;
  private noviceGrowth: GrowthSnapshot | undefined;
  /** (G10.62) อาชีพจาก S2C.growth ล่าสุด · ยังไม่มา = ยังไม่บอกเป้าถัดไป */
  private growthJob: string | undefined;
  /**
   * (G5.91) เปลี่ยนอาชีพสด ไม่โหลดหน้าใหม่: จับจากสถานะผู้เล่น (novice → อาชีพ) ทุกคนในแมพ · หน้าตาเดิมจนแสงสว่างสุด
   * ข้อความกลางจอเฉพาะตัวเรา · ภาพอาชีพโหลดไว้ก่อนตั้งแต่ Novice Lv 10 หรือเควสเลือกอาชีพเปิด (jobArtAsked)
   */
  private readonly classWatch = new ClassChangeWatch<ClassLook>();
  private classTitle: ClassChangeTitle | undefined;
  private jobArtAsked = false;
  /** (G5.91) ชุดบนตัวเราค้างเป็นชุดเดิมอยู่ (รอจังหวะสลับ) */
  private gearHeld = false;
  /** (G5.91) อาชีพที่เพิ่งเปลี่ยนสดในหน้านี้: ภาพสกิลเตรียมเงียบ ๆ หลังข้อความจาง */
  private liveClass: JobKey | undefined;
  /** (G5.91) ตัวเรายืนนิ่งอยู่ไหม: ภาพสกิลเตรียมเฉพาะตอนยืน (ชิ้นหนึ่งค้างจอได้ เดินอยู่จะเห็นกระตุก) */
  private readonly standStill = new StandStill();
  /** (G10.63) ยา HP หมดแล้วบอกให้ขายของที่โทบี้ แล้วซื้อยาที่พริม */
  private readonly potionHint = new PotionHint();
  /** (G15.35) กรอบมอนบนกลางจอ */
  private readonly monsterTrack = new MonsterPanelTracker();
  /** (G18.80 รอบ 4 แชมป์) เฟรมของกรอบมอนที่เปิดใต้จอโหลดแรก · -1 = ไม่ได้เตรียม (กรอบตามการตีจริง) */
  private panelWarm = -1;
  /** (G18.80 รอบ 5) เฟรมของการเตรียมแถบลัดวาดเฉพาะช่องใต้จอโหลด · -1 = ไม่ได้เตรียม */
  private hotbarWarm = -1;
  private monsterPanel: MonsterPanel | undefined;
  private noRewardAt = -Infinity;
  /** (G3.12) หุ่นวัดดาเมจ: อยู่ในระยะตีไหม (คิดครั้งเดียวต่อเฟรม) และผลรอบล่าสุดจากห้อง */
  private atDummy = false;
  private dummyRound: DummyRound | undefined;
  private dummyPanel: DummyPanel | undefined;
  /** (G3.12) ต่อสู้ไม่ได้ตอนนี้: อยู่ในเมืองและไม่ได้ยืนใกล้หุ่นวัดดาเมจ */
  private get rivalId(){
    const duel=this.social?.duel;
    return duel?.spar.fighters[duel.me===0?1:0].sid;
  }
  /** (G11.97) โล่ของสองฝ่ายในประลอง · playtest/cleric-light.ts ส่งข้อความโล่ให้ */
  readonly sparWards = new SparWards();
  /** (G11.99) เหตุผลที่ยังใช้ท่าในประลองไม่ได้: นับถอยหลังก่อนเริ่ม หรือประกาศผลอยู่ · undefined = สู้ได้ (หรือไม่ได้ประลอง) */
  private get duelHeld(): string | undefined {
    const duel=this.social?.duel;
    const held=duel && sparHeld(duel.spar,duel.now);
    return held==="over" ? "การประลองจบแล้ว" : held==="wait" ? "รอสัญญาณเริ่มประลองก่อน" : undefined;
  }
  private combatTarget(id:string){
    return this.rivalId===id ? this.others.get(id) : this.monsters.get(id);
  }
  private previousDuel:string|undefined;
  private get peaceful(): boolean { return this.town && !this.atDummy && !this.social?.duel; }
  private basicQueuedAt = Number.NEGATIVE_INFINITY;
  /** (ลูกทีม ก 14 ธ.ค.) มานาล่าสุดจาก S2C.growth · ยังไม่รู้ = ไม่ทาย ให้เซิร์ฟเวอร์ตัดสิน (แถบมานาเป็นงานทีม ค) */
  private knownMp: number | undefined;
  /** (ลูกทีม ง เฟส 2) ระดับสกิลจาก S2C.growth ล่าสุด · ยังไม่ได้ = ไม่ตัดสิน */
  private sightMeter?: ArcherSightMeter;
  private knownSkillRanks: Record<string, number> | undefined;
  /**
   * (แชมป์ 1.2.8) การกดปุ่มทุกปุ่มที่ทำงานครั้งต่อการกด (แถบลัด 1–8 Q Esc E M Shift F8 F9) · จำจากเหตุการณ์กดลง ไม่ใช้ JustDown
   * เพราะ Phaser ล้างค่า "เพิ่งกด" ตอนปล่อยปุ่ม: แตะเร็ว ๆ ที่กดและปล่อยในเฟรมเดียวกัน (เฟรมสะดุดนานกว่าการแตะ) จะหายไป
   * ชื่อการกด = เลขช่อง "1"–"8" หรือชื่อปุ่มใน ONE_SHOT_KEYS
   */
  private readonly keyTaps = new KeyTaps<string>();
  private mpBlocked = 0;
  private lastPerfAt = 0;
  private wasDisconnected = false;
  private readonly unsubscribe: Array<() => void> = [];

  // ---------- เมือง (ลูกทีม ค 12 ธ.ค.) ----------
  /** แมพนี้เป็นเมือง: ไม่มีการต่อสู้ คลิก/E = คุยกับ NPC */
  private town = false;
  /** (G15.88) จำนวน NPC นักผจญภัย ตัดสินครั้งเดียวหลังเข้าเมือง · undefined = ยังไม่ตัดสินหรือไม่มี */
  private strollers: number | undefined;
  private npcs: NpcDef[] = [];
  private readonly npcSprites = new Map<string, NpcSprite>();
  /** NPC ที่กด E แล้วจะคุย (อยู่ในระยะ ใกล้ที่สุด) */
  private npcInRange: string | undefined;
  private talk: TalkDialog | undefined;
  /** (G10.70) จุดที่ยืนตอนเปิดบทเควสหลัก (ผู้พูดไม่ใช่ id ของ NPC จึงวัดระยะจาก NPC ไม่ได้) เดินห่างแล้วปิดเอง */
  private talkFrom: Vec2 | undefined;
  private readonly talkUnder = new TalkUnderWindow();
  private uiSounds: UiSounds | undefined;
  private board: QuestBoard | undefined;
  /** (G9.77) จอโหลดเปลี่ยนแมพ (หน้าตาจอแรก) แทนการ์ดย้ายพื้นที่เดิม */
  private transferScreen: MapLoadingScreen | undefined;
  /** (G9.87) ภาพกล่องคุยและใบเควส พร้อมก่อนจอโหลดเปิด · restOpen = จอโหลดขึ้นอยู่และของในจอครบแล้ว */
  private readonly entryPictures = new EntryPictures();
  private restOpen = false;
  /** (G18.12) ภาพที่จ่ายแค่ครั้งแรก เตรียมใต้จอโหลดหลังของในจอครบ (ตัววาดชั่วคราวไม่มี) */
  private firstUse: FirstUseWarmer | undefined;
  /** แมพปลายทางระหว่างย้ายแมพ (จอเปลี่ยนแมพแสดงอยู่) */
  private transferTo: string | undefined;
  /** ได้ห้องใหม่แล้วหลังได้ตั๋ว (ห้องปลายทาง หรือห้องที่เซิร์ฟเวอร์พาไปแทน) */
  private transferJoined = false;
  /** (G9.82) เวลาที่ได้ห้องใหม่ครั้งแรกของการย้ายนี้ (performance.now): จอเปลี่ยนแมพนับเพดานจากตอนนี้ */
  private transferJoinedAt: number | undefined;
  private trackerLines: TrackerLine[] = [];
  /** (แชมป์ G10.19) บทสอน V109b ฝั่งหน้าจอ · ไม่มีเมื่อ HUD ไม่มีราง */
  private tutorial?: TutorialControl;
  private mainQuest?: MainQuestControl;
  /** (แชมป์ G10.65) เควสเลือกเส้นทางอาชีพ: Novice Lv 10 ไปคุยกับครูนาเดีย */
  private classPath?: ClassPathControl;
  /** (G10.84) เควสของขวัญ Lv 30 จากพริม */
  private gift30?: Level30GiftControl;
  private storageIntro?: StorageIntroControl;
  private bagMaxSlots=BAG_MAX_STACKS;
  /** (G10.65) เปิดหน้าเลือกอาชีพ (ตัวที่ NoviceChoice ส่งให้ปุ่มในหน้าตัวละคร) · undefined = ยังเลือกไม่ได้ */
  private classChoiceOpen?: () => void;
  /** (G5.84) หน้าเส้นทางอาชีพ · growth ล่าสุดที่หน้านั้นอ่าน */
  private classPathPage?: ClassPathPage;
  private lastGrowth?: GrowthSnapshot;
  private pendingMainPoint?: MainQuestPoint;
  /** (G10.62) แมพที่เริ่มเดินไปประตูทอดนี้ · ข้ามมาแมพอื่นแล้ว = เดินทอดถัดไปต่อ */
  private pendingMainFrom?: string;
  private mainWalkActive=false;
  /** (แชมป์ G10.67) การนำทางตอนนี้เป็นของกล่องเควสไหน (quest-nav.ts) · กล่องนั้นเท่านั้นขึ้น "หยุดนำทาง" กล่องอื่นกดสลับไปได้ */
  private readonly questNav = new QuestNav(
    () => !!this.pendingMainPoint || this.mainWalkActive || this.autoWalk.autoWalking,
    () => {
      this.cancelMainNavigation();
      this.autoWalk.stopAutoWalk();
    },
    () => this.clickMove.log?.at(-1)?.stop === "arrived",
  );
  /** (แชมป์ G10.60) ! / ? ของเควสหลักเหนือป้ายชื่อ NPC ที่เป็นจุดหมาย (เฉพาะในเมือง) */
  private mainQuestMark: MainQuestMarker["mark"];
  private readonly pendingInteracts = new PendingRequests<{ npcId: string }>();
  /** (r8) ร้านรับซื้อที่เปิดอยู่ และคำขอขายที่รอผล (ส่งซ้ำด้วยรหัสเดิมหลังต่อใหม่ เซิร์ฟเวอร์ไม่ขายซ้ำ) */
  private shop: (ShopInfo & { title: string }) | undefined;
  /** (รอบ 11 ร้าน D2) ขายทั้งตะกร้า ซื้อคืน และล็อกของ ที่รอผล (logic/shop-requests.ts) */
  private readonly shopReq = this.makeShopRequests();
  private readonly pendingSells = new PendingRequests<{ npcId: string; itemTypeId: string; qty: number }>();
  /** รหัสขายที่ได้ผลแล้ว: ผลซ้ำของรหัสเดิม (ส่งซ้ำหลังจบไปแล้ว) อัปเดตกระเป๋าตามเซิร์ฟเวอร์เงียบ ๆ ไม่บอกว่าขายอีกครั้ง */
  private readonly sellsDone = new SeenOnce(256);
  /** ทดสอบ: ผลขายที่ได้รับ (duplicate = ผลซ้ำของคำขอที่จบไปแล้ว ไม่นับซ้ำ) */
  readonly sellLog: Array<{ at: number; requestId: string; ok: boolean; reason?: string; itemTypeId: string; qty: number; coinsGained: number; duplicate: boolean }> = [];
  /** (r8) แมพล่าสุดที่บอกในแชทแล้ว และได้ความคืบหน้าภารกิจชุดแรกแล้วหรือยัง (ชุดแรกตอนเข้าห้องไม่ขึ้นแชท) */
  private chatMapId: string | undefined;
  private questsSeen = false;
  /** ทดสอบ: ผลการคุยที่ได้จากเซิร์ฟเวอร์ และตั๋วย้ายแมพที่ได้รับ */
  readonly interactLog: Array<{ at: number; requestId: string; npcId: string; ok: boolean; kind?: string; reason?: string }> = [];
  readonly transferLog: Array<{ at: number; from: string; to: string; roomName: string; linkId: string; joinedAt?: number; arrivedAt?: number; arrivedMap?: string; heldBlocked?: boolean }> = [];
  private readonly questLog: Array<{ at: number; quests: TrackerLine[] }> = [];

  /** ใช้ตรวจเกณฑ์ข้อ 2 และ 9 ผ่านหน้าต่าง DevTools */
  readonly hitLog: HitLogEntry[] = [];
  /** ผลการเก็บของที่ได้จากเซิร์ฟเวอร์ (ตอนพัฒนา) ใช้ในเทสต์ 2 หน้าต่าง */
  readonly pickupLog: Array<{ receivedAt: number; dropId: string; ok: boolean; reason?: string; itemTypeId?: string }> = [];
  duplicateHitsIgnored = 0;

  constructor(deps: FieldSceneDeps) {
    super("field");
    this.link = deps.link;
    this.createRenderer = deps.createRenderer;
    this.preloadRenderer = deps.preloadRenderer;
  }

  /** (G17.42) รายการอัปเดตและนับถอยหลังก่อนปิดอัปเดต */
  private readonly updates = new UpdateControl((text) => this.hud.addChat?.({ kind: "system", text }));
  private arrival: ReturnType<typeof startArrival>;
  private cardWaiting = false;
  /** (G9.80 ต่อ) เริ่มโหลดเสียงจริงแล้ว (ครั้งแรกที่ภาพแผนที่ทั้งแมพเริ่มได้หลังจอแรกเปิด) */
  private soundsStarted = false;
  /** (G16.51) เข้าเกมแล้วเงียบ: บอกเหตุหนึ่งครั้ง (ปิดเสียงไว้ หรือเบราว์เซอร์ยังไม่ให้เสียงดัง) · F7 บอกทุกครั้งที่สลับ · ?mute=1 ไม่บอก */
  private watchSound(): void {
    if (soundSettings.testMute) return;
    const quiet = silentByChoice(soundSettings.get());
    if (quiet) this.hud.notice(soundWords(quiet), "info");
    let on = soundSettings.get().on;
    this.unsubscribe.push(soundSettings.subscribe((s) => {
      if (s.on === on) return;
      on = s.on;
      this.hud.notice(on ? "เปิดเสียงเกมแล้ว" : soundWords("ปิดเสียงเกมแล้ว · กด F7 เพื่อเปิด"), "info");
    }));
    PAGE_AUDIO.watchBlocked(() => soundSettings.audible && !silentByChoice(soundSettings.get()), (text) => this.hud.notice(text, "info"));
  }
  private readonly meetClerk = {
    label: "คุยกับมีนา", walking: false,
    onPress: () => {
      if (!this.talk?.isOpen && !this.board?.isOpen && this.npcInRange === "guild-clerk")
        this.requestInteract("guild-clerk", performance.now(), this.link.status === "connected");
    },
  };
  private showingClerkHelp = false;
  private get canMeetClerk() {
    return this.tutorial?.flow.event?.step === "join-guild" && this.npcInRange === "guild-clerk";
  }

  preload(): void {
    this.arrival = startArrival();
    this.preloadRenderer?.(this);
    // (G18.60) เน็ตช้าครั้งแรก: จอแรกบอกเปอร์เซ็นต์ไฟล์ที่โหลดจริง และนับไบต์ที่เข้ามาเป็นความคืบหน้า (ปุ่มลองใหม่ไม่ขึ้นระหว่างโหลด)
    followLoader(this.arrival, this.load);
  }

  create(): void {
    if (this.arrival) {
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.arrival.close);
    }
    const r = this.createRenderer(this);
    this.world = r.world;
    this.hud = r.hud;
    this.monsterPanel = new MonsterPanel(this.game.canvas?.parentElement ?? document.body);
    this.dummyPanel = new DummyPanel(this.game.canvas?.parentElement ?? document.body);
    this.classTitle = new ClassChangeTitle(this.game.canvas?.parentElement ?? document.body);
    // (G15.44 แชมป์) เลขดาเมจไม่เริ่มใต้กรอบ HUD: ฉากส่งกรอบเป็นพิกัดจอ ตัววาดโลกไม่ต้องรู้จัก HUD
    this.world.setNumberKeepOut?.(() => numberKeepOut(this.scale.width, this.scale.height, this.hud.hudPercent?.() ?? 85));
    // (G15.66) ป้ายชื่อมอนและคนอื่นไม่ทับแถบสกิล ปุ่ม แชต แผนที่ย่อ และกรอบมอนตอนที่ขึ้นอยู่
    this.world.setLabelKeepOut?.(() => labelKeepOut(this.scale.width, this.scale.height, this.hud.hudPercent?.() ?? 85, !!this.monsterPanel?.visible, !!this.social?.duel));
    this.firstUse = r.warm;
    // (G18.82 รอบ 2 แชมป์) แผนที่และปาร์ตี้เปิดครั้งแรกใต้จอโหลดแรก (ทางเดียวกับปุ่ม M/P) · เปิดแล้วไม่ส่งอะไร ไม่เดินบทสอน
    //   ปาร์ตี้: เฉพาะเมื่อห้องส่งข้อความปาร์ตี้ได้ (ไม่ได้ = toggleWindow ขึ้นป้าย "ต้องมีเซิร์ฟเวอร์" ค้างหลังจอโหลด)
    const pieces = new FirstPaintPieces(this.game.canvas?.parentElement ?? document.body);
    this.firstUse?.setWindows?.({
      map: { open: () => this.onHudMenu("map"), close: () => this.worldMap?.close(), isOpen: () => !!this.worldMap?.isOpen },
      party: {
        open: () => { if (this.link.sendParty && !this.party.windowOpen) this.party.toggleWindow(); },
        close: () => { if (this.party.windowOpen) this.party.escape(); },
        isOpen: () => this.party.windowOpen,
      },
      // (G18.80 รอบ 4) กรอบมอน: ตีค้างครั้งแรกทำให้ Chrome วาดกรอบซ้ำทับของเดิม (แบบ msaa load) ค้าง 27–61 ms · ไม่ส่ง ไม่เดินบทสอน
      panel: {
        open: () => { if (this.monsterPanel) { this.panelWarm = 0; this.warmPanelFrame(this.link.state as FieldStateLike | undefined); } },
        close: () => { this.panelWarm = -1; this.monsterTrack.clear(); this.monsterPanel?.update(undefined); },
        isOpen: () => this.panelWarm >= 0 && !!this.monsterPanel?.read().shown,
      },
      // (G18.80 รอบ 5) แถบลัดวาดเฉพาะช่อง (G18.85): วงคูลดาวน์ปลอมสลับทุกเฟรม · ปิดแล้วค่าจริงกลับมาในเฟรมถัดไป (พุ่ง: บังคับส่งใหม่)
      // (G18.119 G18.120) พร้อมกันนั้น ชิ้นตัวอย่างของวงคูลดาวน์และหน้ารายละเอียดเควส: เห็นครั้งแรกตอนเล่นค้าง 0.15–0.35 วินาที
      hotbar: pieces.alongside({
        open: () => { this.hotbarWarm = 0; },
        close: () => { this.hotbarWarm = -1; this.dashHudReadyAt = Number.NaN; },
        isOpen: () => this.hotbarWarm >= 0,
      }),
    });
    if (import.meta.env?.DEV && new URLSearchParams(location.search).get("sight") === "1") {
      this.sightMeter = new ArcherSightMeter();
    }
    const host = this.game.canvas.parentElement ?? document.body;
    this.worldMap = new WorldMap(host);
    this.worldMap.onTravel = path => this.beginJourney(path);
    this.worldMap.onCancelTravel = () => this.cancelJourney();
    this.worldMap.onWarp = (mapId) => this.requestWarp(mapId);
    this.worldMap.onWalk = (p) => {
      this.cancelJourney();
      // (G12.25) หน้าตั้งค่า AUTO เปิดค้างอยู่ก็เดินได้ (เดิมกดแล้วไม่เดิน และ AUTO ล่าต่อ)
      this.auto.stop("กลับมาควบคุมเอง");
      this.mapClick = p;
    };
    // (G10.43 · G10.44) รูปผู้เล่นในกล่องบทพูด: ลำดับเดียวกับหน้าตัวละคร (ชุดที่สวม → Mage/Archer ทดลอง → รูปเริ่มของกล่อง)
    this.talk = new TalkDialog(host, () => {
      const me = this.link.state?.players?.get(this.link.sessionId);
      if (!me) return undefined;
      return this.world.outfitPortrait?.()?.url ?? (rangedTrial(me) ? this.world.rangedPortrait?.(!!me.archerTrial)?.url : undefined);
    }, () => this.mainQuest?.follow());
    // (G16.48) เสียงปุ่ม หน้าต่าง แท็บ ทั้งเกม (ปุ่มในกล่องคุยก็ใช้ตัวนี้)
    this.uiSounds = new UiSounds((k) => this.uiSound(k));
    this.board = new QuestBoard(host, () => [...(this.storageIntro?.entry ? [this.storageIntro.entry] : []), ...(this.gift30?.entry ? [this.gift30.entry] : []), ...journalEntries(this.tutorial?.flow.event, this.mainQuest?.view, this.tutorial?.tally, this.classPath?.line, (id) => this.mainQuest?.track(id))], {
      state: () => this.guild?.state,
      send: (msg) => this.link.sendGuild?.(msg) ?? false,
      mapName: mapNameOf,
      openGuild: () => this.onHudMenu("guild"),
      windowOpen: () => this.guild?.isOpen === true,
      viewed: () => this.guild?.roundsViewed(),
    });

    this.transferScreen = new MapLoadingScreen();
    this.game.events.on(FRAME_BROKEN_EVENT, this.frameBroken);
    this.naming = new NameControl(host, {
      link: this.link,
      newRequestId: () => this.newRequestId(),
      notice: (text) => { if (!this.arrival) this.hud.notice(text, "good"); },
      remake: {
        self: () => {
          const me = this.link.state?.players?.get(this.link.sessionId);
          return me && { name: me.name, look: me.appearance, job: jobKeyOf(me), gear: this.activeGear() };
        },
        done: (text) => { this.hud.notice(text, "good"); this.hud.addChat?.({ kind: "system", text }); },
      },
    });
    // (แชมป์ G10.19) บทสอนใช้ตัวติดตามภารกิจเดิม (G10-c6) จึงมีเฉพาะ HUD ที่มีตัวติดตาม
    if (this.hud.setQuests) {
      this.tutorial = new TutorialControl(host, {
        link: this.link,
        newRequestId: () => this.newRequestId(),
        autoWalk: this.autoWalk,
        bagOpen: () => !!this.arrival || (this.hud.bagOpen?.() ?? false),
        openBag: () => this.hud.openBag?.(),
        sound: (k) => this.uiSound(k),
        notice: (t, tone) => {
          if (!this.canMeetClerk || tone !== "info") this.hud.notice(t, tone);
        },
        // (G10.67) ปุ่มนำทางในกล่องบทสอน: การเดินเป็นของกล่องนี้เท่านั้น
        walking: () => this.questNav.isWalking("tutorial"),
        onNavigate: () => this.beginQuestWalk("tutorial"),
        nextPage: (title, lines, go) => { this.talk?.open(this.questFace("tutorial-next"), title, lines, go); this.talkFrom = this.selfPos(); },
        huntNear: (typeId) => {
          const me = this.selfPos();
          let near = false;
          if (me) this.link.state?.monsters?.forEach((m) => { near ||= m.typeId === typeId && m.hp > 0 && Math.hypot(m.x - me.x, m.y - me.y) <= 260; });
          return near;
        },
        // (G10.50) ธงจบบทสอนวางบนหน้าต่าง ส่วนโลกวาดบนแคนวาส: แปลงพิกัดด้วยตำแหน่งแคนวาส
        headSlot: () => {
          const b = this.world.levelUpSlot?.();
          if (!b) return undefined;
          const c = this.game.canvas.getBoundingClientRect();
          return { x: b.x + c.left, y: b.y + c.top, w: b.w, h: b.h };
        },
      });
      this.world.setBannerBox?.(() => {
        const b = this.tutorial?.flag.box();
        if (!b) return undefined;
        const c = this.game.canvas.getBoundingClientRect();
        return { x: b.x - c.left, y: b.y - c.top, w: b.w, h: b.h };
      });
      this.tutorial.frame(); // Hold the first prompt until the arrival screen has closed.
    }
    // (G10.67) นำทางหยุดเองเพราะติดหรือประตูไม่พาไป: บอกเหตุคำเดียวกับการเดินจากแผนที่
    this.autoWalk.onAutoWalkEnd = why => {
      if(why !== "arrived")this.pendingMainPoint=undefined;
      if(why === "blocked")this.hud.notice("เส้นทางถูกกีดขวาง","warn");
      // (G12.31) บทสอนของมีนา: เดินถึงสไลม์แล้ว
      const at=this.selfPos();
      this.huntTried=false;
      if(why === "arrived" && at && this.autoWalk.log.at(-1)?.target.kind === "monster")this.huntArrival={mapId:this.mapId,x:at.x,y:at.y};
    };
    this.mainQuest = new MainQuestControl({
      connected:()=>this.link.status==="connected",position:()=>this.selfPos(),mapId:()=>this.mapId,
      walking:()=>this.questNav.isWalking("main"),
      stopNavigation:()=>this.cancelMainNavigation(),
      navigate:p=>{this.beginQuestWalk("main");this.navigateMainQuest(p);},send:a=>this.link.sendMainQuestAction?.(a)??false,
      requestId:()=>this.newRequestId(),notice:t=>this.hud.notice(t,"warn"),
      firstNews:id=>firstQuestNews(playerStorage,this.link.state?.players?.get(this.link.sessionId)?.id,id),
      // (G16.43) เปิดหน้าคุยเควสหลัก = เสียงพลิกหน้า k2 · รับเควสสำเร็จ = a10 · ไม่สำเร็จ = เสียงทำไม่ได้
      // (G10.79) หน้าคุยของเควส: ข้อความหมดแล้วขั้นต่อไปอยู่ที่อื่น = ปุ่ม E "ไปต่อ"
      talk:(id,title,lines,action)=>{this.questNav.settle();if(!id.startsWith("main-quest-"))this.uiSound("talk");this.talk?.open(id===MAIN_QUEST_NEXT_PAGE?this.questFace(id):id,title,lines,action,undefined,()=>this.questGoOn());this.talkFrom=this.selfPos();},
      sound:k=>this.uiSound(k),
      // (G10.62) จบเควสหลักตอนสุดท้ายแล้ว: กล่องเควสบอกเป้าถัดไป · เลเวลจากห้อง อาชีพจาก growth (ยังไม่มา = ยังไม่บอก)
      nextGoal:()=>{const lv=this.link.state?.players?.get(this.link.sessionId)?.level;return lv===undefined||this.growthJob===undefined?undefined:nextGoal({novice:this.growthJob==="novice",level:lv,mapName:mapNameOf,story:this.mainQuest?.view?.nextStory});},
      halt:()=>this.haltSelf(true),good:t=>this.hud.notice(t,"good"),
      say:t=>this.world.showSpeech?.(this.link.sessionId,t||undefined),
      // ปุ่มเดียวกับรูปโปรไฟล์ซ้ายบน (กด C ได้ผลเดียวกัน)
      openCharacter:()=>document.querySelector<HTMLElement>('[data-hud="portrait"]')?.click(),
      openShop:id=>this.requestInteract(id,performance.now(),this.link.status==="connected",true),
    });
    this.classPath = new ClassPathControl({
      jobId:()=>this.growthJob,level:()=>this.link.state?.players?.get(this.link.sessionId)?.level,mapId:()=>this.mapId,
      position:()=>this.selfPos(),navigate:p=>{this.beginQuestWalk("class");this.navigateMainQuest(p);},walking:()=>this.questNav.isWalking("class"),
      stopNavigation:()=>this.cancelMainNavigation(),talk:id=>this.requestInteract(id,performance.now(),this.link.status==="connected"),
      // (G10.67) คุยกับครูแล้ว: ปุ่มในกล่องเปิดหน้าเส้นทางอาชีพ (เลือกอาชีพในหน้านั้น)
      openPath:()=>this.openClassPath(),
    });
    this.storageIntro = new StorageIntroControl({
      level:()=>this.link.state?.players?.get(this.link.sessionId)?.level,job:()=>this.growthJob,mapId:()=>this.mapId,
      position:()=>this.selfPos(),navigate:p=>{this.beginQuestWalk("storage");this.navigateMainQuest(p);},walking:()=>this.questNav.isWalking("storage"),
      stopNavigation:()=>this.cancelMainNavigation(),talk:id=>this.requestInteract(id,performance.now(),this.link.status==="connected"),
    });
    this.gift30 = new Level30GiftControl({
      level:()=>this.link.state?.players?.get(this.link.sessionId)?.level,mapId:()=>this.mapId,
      position:()=>this.selfPos(),navigate:p=>{this.beginQuestWalk("gift");this.navigateMainQuest(p);},walking:()=>this.questNav.isWalking("gift"),
      stopNavigation:()=>this.cancelMainNavigation(),talk:id=>this.requestInteract(id,performance.now(),this.link.status==="connected"),
    });
    if (this.hud.chat) {
      this.chat = new ChatControl({
        link: this.link,
        panel: this.hud.chat,
        newRequestId: () => this.newRequestId(),
        notice: (text, tone) => this.hud.notice(text, tone),
        selfId: () => {
          const st = this.link.state;
          return (st && this.myView(st)?.id) || undefined;
        },
        // (G11.41) ข้อความแชตโลกเด้งบนหัว: หาตัวในฉากจากรหัสผู้เล่น (ไม่อยู่แมพนี้ = ไม่มี)
        bubble: (playerId, text) => this.link.state?.players?.forEach((p, key) => {
          if (p.id === playerId) this.world.showSpeech?.(key, text);
        }),
        // (G11.39 G11.31 แชมป์ ทีม E) เมนูชื่อ: ดูโปรไฟล์ เพิ่มเพื่อน เชิญเข้าปาร์ตี้
        nameMenuExtras: (t) => this.social?.chatMenu(t) ?? [],
      });
    }
    this.guild = new GuildPanel({send: msg => this.link.sendGuild?.(msg) ?? false, chat: () => this.hud.chat?.openGuildChat(), mapName: mapNameOf, notice: text => this.hud.notice(text,"info"), membership: id => this.hud.chat?.setGuildAvailable(id), badge: count => this.hud.setGuildRequests?.(count), boardOpen: () => this.board?.guild?.open === true, rounds: new GuildRoundSeen(() => playerSlot()), goToBoard: () => this.goToGuildBoard()});
    this.hud.onTrackerOpen?.(() => this.openQuestList());
    this.hud.onMenu?.((id) => this.onHudMenu(id));
    this.potions = new PotionControl({
      link: this.link,
      hud: this.hud,
      scene: this,
      newRequestId: () => this.newRequestId(),
      shopNpcId: () => this.shop?.npcId,
      refreshShop: () => this.refreshShop(),
      applyInventory: (s) => this.onInventory(s),
      bag: () => this.bag.values(),
      inField: () => !this.town,
      serverNow: () => this.serverNow,
      selfPos: () => this.selfPos(),
      // (G7.175) ใบวาปกลับเมือง: กติกาหลังสู้และการหยุด AUTO เดียวกับวาร์ปจากแผนที่
      scrollWait: (leftMs) => {
        const now = performance.now();
        if (leftMs !== undefined) this.warpCalm.refused(leftMs, now);
        return this.warpCalm.text(now, this.auto.active) ?? (leftMs !== undefined ? TH.atlas.fighting(1) : undefined);
      },
      scrollSent: () => {
        this.cancelJourney();
        this.auto.stop("กลับเมือง");
      },
    });
    this.potions.slots.connect((layout) => this.link.sendHotbar?.(layout)); // (G2.26)
    this.hotbar = new HotbarControl({
      hud: this.hud,
      slots: this.potions.slots,
      skillCooldown: (skillId) => this.skillCooldownFace(skillId),
      skillRanks: () => this.knownSkillRanks,
    });
    this.bagCtl = new BagControl({
      link: this.link,
      hud: this.hud,
      newRequestId: () => this.newRequestId(),
      bag: () => this.bag.values(),
      applyInventory: (s) => this.onInventory(s),
      refresh: () => this.refreshBag(),
    });
    this.equips = new EquipControl({
      link: this.link,
      hud: this.hud,
      newRequestId: () => this.newRequestId(),
      applyInventory: (s) => this.onInventory(s),
      ownItemType: (stackId) => (this.bag.get(stackId) ?? this.equipped.find((e) => e.stackId === stackId))?.itemTypeId,
      equippedType: (slot) => this.equipped.find((e) => e.slot === slot)?.itemTypeId,
      sound: (k) => this.uiSound(k),
    });
    this.growthReq = new GrowthControl({
      link: this.link,
      hud: this.hud,
      newRequestId: () => this.newRequestId(),
      applyGrowth: (g) => this.onGrowth(g),
      // (G5.112) หน้าต่าง Mage ไม่ได้อยู่ใน HUD: หมดเวลารอหรือถูกปฏิเสธ ก็ต้องเลิกขึ้น "กำลังบันทึก…"
      failed: (kind, text) => {
        if (kind === "skills") this.showLearnResult(false, text);
        else if (kind === "reset") this.showResetResult(text);
      },
    });
    this.storage = new StorageControl({
      link: this.link,
      hud: this.hud,
      newRequestId: () => this.newRequestId(),
      applyInventory: (s, quietType) => this.onInventory(s, quietType),
      bagLines: () => [...this.bag.values()],
      get bagCapacity() { return bagLimit(); },
    });
    this.storageWin = new StorageWindow(host, {
      onDeposit: (stackId, qty) => this.storage.requestDeposit(stackId, qty),
      onWithdraw: (slot, qty) => this.storage.requestWithdraw(slot, qty),
      onClose: () => this.closeStorage(),
      onDepositAll: (keep) => this.storage.startBulk("deposit", keep),
      onWithdrawAll: (keep) => this.storage.startBulk("withdraw", keep),
      onClosed: () => this.storage.cancelBulk(),
      onScope: scope => this.storage.select(scope),
      onAccess: action => this.storage.requestAccess(action),
    });
    this.storage.onChange((v) => this.storageWin?.update(v));
    this.rescuePanel = new PartyRescuePanel(host, notice => this.assistRescue(notice), () => { if (this.ownPull.canCancel(performance.now())) this.cancelRescue(); });
    this.party = new PartyControl({
      link: this.link,
      hud: this.hud,
      refreshBag: () => this.refreshBag(),
      host,
      newRequestId: () => this.newRequestId(),
      selfId: () => (this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId)?.id : undefined) || undefined,
      mapId: () => this.mapId,
      serverNow: () => this.serverNow,
      selfPos: () => this.selfPos(),
      posOf: (id) => this.partyMemberPos(id),
      mapName: (id) => mapNameOf(id),
      selfLevel: () => (this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId)?.level : undefined),
      hudPercent: () => this.hud.hudPercent?.() ?? 85,
      profile: (t) => this.social.openProfile(t),
      friends: () => this.social.open(),
      askJoin: (t) => this.social.askJoin(t),
    });
    this.social = new SocialControl({
      onDuel: () => this.auto.stop("เริ่มประลองฝึกฝน"),
      onDuelResult: (won) => { if (won) this.uiSound("quest"); },
      shieldOf: (sid) => this.sparWards.of(sid, performance.now()),
      link: this.link,
      hud: this.hud,
      host,
      party: this.party,
      newRequestId: () => this.newRequestId(),
      selfId: () => (this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId)?.id : undefined) || undefined,
      selfName: () => (this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId)?.name : undefined) ?? "",
      // (G11.61) อาชีพ ทรง และชุดจริงของคนในแมพนี้
      inRoom: (match) => {
        let found: { avatar: string; level: number; inParty: boolean; guildName: string } | undefined;
        this.link.state?.players?.forEach((p) => {
          if (!found && match({ playerId: p.id, name: p.name })) found = { avatar: avatarOfPlayer(p), level: p.level, inParty: p.inParty === true, guildName: p.guild ?? "" };
        });
        return found;
      },
      canGuildInvite: () => this.guild?.canInvite === true,
      guildInvite: (name) => this.guild?.invitePlayer(name),
      serverNow: () => this.serverNow,
      mapName: (id) => mapNameOf(id),
      hudPercent: () => this.hud.hudPercent?.() ?? 85,
    });
    // (G11.39 แชมป์ ทีม E) รายชื่อเพื่อนใช้บล็อกและกระซิบของแชต (บล็อกบันทึกถาวรที่เซิร์ฟเวอร์)
    const chat = this.chat;
    if (chat) {
      const blocked = () => chat.blockedPlayers();
      this.social.setBlocks({
        isBlocked: (id) => blocked().some((b) => b.playerId === id),
        list: () => [...blocked()],
        block: (playerId, name) => chat.setBlock({ playerId, name }, true),
        unblock: (playerId) => chat.setBlock({ playerId, name: blocked().find((b) => b.playerId === playerId)?.name ?? "" }, false),
      });
      this.social.setWhisper((who) => {
        // (G11.66) มือถือหน้าต่างเต็มจอ: ปิดก่อน แชตจึงอยู่บนสุดและพิมพ์ได้ในการแตะเดียว
        if (touchMode()) {
          this.social.closeWindows();
          this.party.closeWindow();
        }
        chat.whisperTo(who);
      });
    }
    this.auto = new AutoControl(host, {
      dueling: () => !!this.social?.duel,
      clericPortrait: () => {
        const state = this.link.state;
        return state && this.myView(state)?.clericTrial ? this.world.outfitPortrait?.()?.url : undefined;
      },
      hud: this.hud, party: this.party, potions: this.potions,
      read: () => {
        const state = this.link.state;
        return {
          state, me: state?.players && this.myView(state), ranks: this.knownSkillRanks,
          mp:this.knownMp, maxMp:this.maxMp, bag:this.bag.values(), serverNow:this.serverNow,
          connected: this.link.status === "connected" && this.transferTo === undefined,
          blocked: !!(this.naming?.open || this.cameraZoomBlocked() || this.hud.windowOpen?.() || this.party.windowOpen),
        };
      },
      mapName: id => mapNameOf(id),
      sites: () => this.siteRows(),
      sitesReady: () => this.link.state?.nearMonsters !== true || this.monsterSites?.mapId === this.mapId,
      sessionId: () => this.link.sessionId,
      sendArea: area => this.link.status === "connected" && this.transferTo === undefined && (this.link.sendAutoArea?.(area) ?? false),
      purse: () => soulPlayer.purse(this.serverNow),
      available: id => isSoulSkill(id) ? soulPlayer.ready(id, this.serverNow) : this.gate.skillReadyAtServer(id) <= this.serverNow,
      rangedSkillReady: id => this.rangedSkillReady(id),
      offCooldown: id => !this.skillCooldownFace(id).active,
      feet: () => this.selfPos(),
      requested: id => this.claimedDrops.has(id) || !!this.pendingPickups.find(p => p.dropId === id),
      castBusy: () => performance.now() < this.skillBusyUntil,
      questHunt: () => this.trackedHunt(),
      afterHunt: id => afterHunt(this.mainQuest?.view, id),
      helping: () => this.helping(performance.now()) || (!!this.mainQuest?.surveying && "กำลังสำรวจ"),
      cancel: () => this.haltSelf(document.hidden),
      act: (order,now) => this.huntInput(order,now),
    });
    this.wireShopActions();
    if (!this.arrival) this.applyMap(FIRST_MAP.id);
    if (this.flags.showFps) this.fpsBox = new FpsBox(host);

    // กล้อง V80 (เจ้าของอนุมัติ 13 ธ.ค.): 100% = สเกล 0.805 (1 หน่วยโลก = 0.805 พิกเซล CSS) ซูมเข้าด้วยล้อได้ถึง 150% (scenes/camera-zoom.ts)
    // ตามตัวเราตลอดและหยุดที่ขอบแมพ (setBounds) ขนาดแมพเปลี่ยนตามแมพใน applyMap() · ข้ามประตูคงระดับซูม (ฉากเดิม)
    this.cameraZoom = new CameraZoom(this, { blocked: () => this.cameraZoomBlocked() });
    this.followProxy = this.add.zone(FIRST_MAP.width / 2, FIRST_MAP.height / 2, 1, 1);
    this.cameraZoom.follow(this.followProxy);

    this.keys = this.input.keyboard!.addKeys("W,A,S,D,E,O,ESC,F8,F9,SHIFT,ONE,TWO,THREE,FOUR,FIVE,SIX,SEVEN,EIGHT,NINE,ZERO") as Record<KeyName, Phaser.Input.Keyboard.Key>;
    // (แชมป์ 1.2.8) จำการกดจากเหตุการณ์กดลง (ปุ่มค้างไม่นับซ้ำ) · ปุ่มถูกทำลายพร้อมฉาก ตัวฟังหายไปด้วย · WASD ยังอ่านแบบกดค้าง (isDown)
    this.keyTaps.clear();
    this.hud.onArcherSkill?.(key => { if (this.rangedPlayer()?.archerTrial) this.queueArcher(key); });
    // (G2.14 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) คลิกช่องแถบลัด = กดเลขช่องนั้น (คิวเดียวกัน readHotbarKeys อ่านเฟรมถัดไป)
    // กล่อง Shift = กด Shift: พุ่ง · (G2.16 เจ้าของสั่ง 26 ธ.ค.) นำทาง เดินทางข้ามแมพ และ AUTO ไปต่อหลังพุ่ง
    this.hud.onSlotPress?.(key => {
      if (key === "dash") {
        this.keyTaps.push("SHIFT");
        return;
      }
      if (!isHotbarKey(key)) return;
      this.cancelMainNavigation();
      this.keyTaps.push(SLOT_TAP + key);
    });
    for (const [name, key] of HOTBAR_KEY_NAMES) this.keyTaps.watch(key, this.keys[name], Phaser.Input.Keyboard.Events.DOWN);
    for (const name of ONE_SHOT_KEYS) this.keyTaps.watch(name, this.keys[name], Phaser.Input.Keyboard.Events.DOWN);
    for (const name of MOVE_TAPS) this.keyTaps.watch(name, this.keys[name], Phaser.Input.Keyboard.Events.DOWN);
    // Cancel queued main-quest travel even while transfer blocks movement.
    // (G10.44) ไม่มีปุ่ม F แล้วบน main (เก็บของเมื่อเดินชน) · ใส่ F จะอ่านปุ่มที่ไม่ได้ลงทะเบียน
    for(const name of new Set<KeyName>([...MOVE_TAPS,...HOTBAR_KEY_NAMES.map(([name])=>name)])){
      this.keys[name].on(Phaser.Input.Keyboard.Events.DOWN,()=>this.cancelMainNavigation());
    }
    // Menus and switching tabs do not take control of the character.
    // (G12.10) Only walking takes control back: attacks, skills and potions run alongside AUTO.
    // (G2.16) Shift (dash) no longer does: AUTO and travel go on after the dash.
    const manual: KeyName[] = ["W", "A", "S", "D"];
    for (const key of manual) {
      this.keys[key].on(Phaser.Input.Keyboard.Events.DOWN, (_key: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        this.cancelJourney();
        this.auto.stop("กลับมาควบคุมเอง");
      });
    }
    if (touchMode()) this.startTouch(host);
    // Use physical DOM key codes so shortcuts work in Thai and stay out of text inputs.
    window.addEventListener("keydown", this.onMenuKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, guardTyping()); // (G14.17) พิมพ์ในช่องได้ทุกปุ่ม
    setFarmSource(() => this.auto.farm); // (G12.49)
    this.awayWatch = new AwayWatch((stillSeen) => this.stopWalkAway(stillSeen), undefined, (hidden) => touchMode() || (hidden && !playsHidden()));
    this.input.mouse?.disableContextMenu();
    // จำการคลิกไว้จากเหตุการณ์ ไม่ใช่แค่ดูปุ่มตอนวาดเฟรม: คลิกเร็ว ๆ ที่กดและปล่อยระหว่างสองเฟรมจะได้ไม่หาย
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (this.auto.open) return;
      // G11.42: a context menu is a social action, so it does not cancel walking or AUTO.
      if (p.rightButtonDown() && this.openClickedPlayer(p)) return;
      // (G9.56) คลิกซ้ายหรือขวา = เลิกเดินทางข้ามแมพที่สั่งจากแผนที่โลก
      if (p.leftButtonDown() || p.rightButtonDown()) this.cancelJourney();
      // (G12.10) คลิกขวาเดิน = หยุด AUTO · คลิกซ้ายตีไม่หยุด AUTO ปล่อยให้ AUTO เลือกเป้าเอง
      if (p.rightButtonDown()) this.auto.stop("กลับมาควบคุมเอง");
      // (G10.20) คลิกซ้ายตีเอง = หยุดนำทางเควส
      if (p.leftButtonDown()) this.cancelMainNavigation();
      if (p.leftButtonDown() && !this.peaceful) {
        const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
        const id = monsterUnder(w, this.targetCandidates());
        this.auto.pointed(id && this.link.state?.monsters?.get(id)?.typeId); // (G12.42)
      }
      if (p.leftButtonDown() && !this.auto.active) {
        this.basicQueuedAt = performance.now();
        // (G2.17) จำจุดในโลกตอนคลิก: เฟรมถัดไปดูว่าอยู่บนมอนไหม
        const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
        this.leftClick = this.peaceful ? undefined : { x: w.x, y: w.y };
      }
      if (p.rightButtonDown()) this.queueRightClick(p);
    });

    this.onStatus(this.link.status);

    const l = this.link;
    this.unsubscribe.push(
      l.on("fieldPatch", () => this.onFieldPatch()),
      l.on("status", (s, detail, canRetry) => this.onStatus(s, detail, canRetry)),
      l.on("reconnected", () => this.onReconnected()),
      l.on("roomChanged", () => this.onRoomChanged()),
      l.on("reconnected", () => {this.tutorial?.onReconnected();this.mainQuest?.reconnect();}),
      l.on("roomChanged", () => {this.tutorial?.onReconnected();this.mainQuest?.reconnect();}),
      l.on("mainQuest", e => {this.questChanged(() => this.mainQuest?.receive(e));this.talk?.refresh();if(this.board?.isOpen)this.board.update(this.questTrackerLines());}),
      l.on("surveyStarted", e => this.mainQuest?.surveyStarted(e)),
      l.on("mainQuestResult", e => this.mainQuest?.result(e)),
      l.on("tutorial", (e) => {
        this.questChanged(() => this.tutorial?.onTutorial(e));
        if (this.board?.isOpen) this.board.update(this.questTrackerLines());
      }),
      l.on("tutorialResult", (e) => this.tutorial?.onResult(e)),
      l.on("oakNotice", (text) => { this.hud.notice(text, "good"); this.hud.addChat?.({kind:"system",text}); }),
      l.on("action", (e) => this.onAction(e)),
      l.on("mageBolt", (e) => { if (!document.hidden) this.world.rangedBolt?.(e, Math.max(0, this.serverNow-e.launchedAt)); }),
      l.on("hit", (e) => this.onHit(e)),
      l.on("reward", (e) => this.onReward(e)),
      l.on("monsterSites", (e) => { this.monsterSites = e; }),
      l.on("dummyMeter", (e) => { this.dummyRound = e; }),
      // (ลูกทีม ก 14 ธ.ค.) เก็บแค่มานาไว้ทาย "no-mp" ก่อนส่งสกิล
      l.on("growth", (g) => this.onGrowth(g)),
      l.on("allocateStatsResult", (e) => this.growthReq.onResult(e)),
      l.on("hotbar", (e) => { this.potions.slots.fromServer(e); this.showFilled(); }), // (G2.26)
      l.on("learnSkillsResult", (e) => {
        this.growthReq.onLearnResult(e);
        this.showLearnResult(e.ok,e.ok ? (e.spent===0 ? "คืนแต้มสกิลแล้ว" : TH.skills.learnedNow) : (e.reason && TH.skills.reasons[e.reason]) || TH.skills.fail);
      }),
      // (G4.8) ผลรีเซ็ตแต้มสกิล: ข้อมูลเติบโตใหม่ไปทุกหน้าต่างสกิล (Mage ใช้ setGrowth จาก onGrowth)
      l.on("resetSkillsResult", (e) => {
        this.growthReq.onResetResult(e);
        if (!e.statReset) this.showResetResult(e.ok ? TH.skills.resetPoints.done(e.refunded, e.ticketUsed) : (e.reason && TH.skills.resetPoints.reasons[e.reason]) || TH.skills.resetPoints.fail);
      }),
      // (G10.65) เซิร์ฟเวอร์บอกตอนเข้าห้องว่าคุยกับครูนาเดียแล้วหรือยัง
      l.on("classPath",e=>{if(this.classPath)this.classPath.talked=e.talked===true;this.classPathPage?.update();}),
      // (G5.91 เจ้าของสั่ง 25 ธ.ค.) ไม่โหลดหน้าใหม่แล้ว: เซิร์ฟเวอร์เปลี่ยนสถานะผู้เล่นสด (novice archerTrial mageTrial HP MP ของที่สวม)
      //   แสง สลับชุด และข้อความกลางจอ เล่นจากสถานะที่เปลี่ยน (syncPlayers · classWatch) · คำตอบซ้ำไม่เปลี่ยนสถานะ = ไม่เล่นซ้ำ
      // (G10.84) เข้าห้องแล้วเซิร์ฟเวอร์บอกว่ารับของขวัญ Lv 30 แล้วหรือยัง
      l.on("level30Gift",e=>{if(this.gift30)this.gift30.claimed=e.claimed===true;}),
      l.on("changeJobResult",e=>{
        this.novicePanel?.result(e);this.classPathPage?.result(e);this.onGrowth(e.growth);
        // หน้าต่างเลือกอาชีพปิดเองใน result() · ไม่สำเร็จหรือซ้ำ = ไม่มีแสง เลิกค้างชุดเดิม
        if(!e.ok||e.repeated)this.classWatch.settle();
        // (G5.108) แต้มสกิลที่ได้คืนพร้อมลงแล้ว · อยู่ในแชตด้วย ข้อความเด้งหายเร็วกว่าแสงเปลี่ยนอาชีพ
        else{const text=classPointsReady(e.growth.skillPoints);this.hud.notice(text,"good");this.hud.addChat?.({kind:"system",text});}
        // (G4.42) แต้มสเตตัสที่คืนให้ และค่าหลักของอาชีพใหม่
        const job=noviceClassOf(e.growth.jobId);
        if(e.ok&&!e.repeated&&job!=="novice"){const said=classStatsReady(job,e.statsRefunded??0,e.growth.statPoints);this.hud.notice(said,"good");this.hud.addChat?.({kind:"system",text:said});}
      }),
      l.on("pickupResult", (e) => this.onPickupResult(e)),
      l.on("inventory", (e) => this.onInventory(e)),
      l.on("rejected", (e) => this.onRejected(e)),
      l.on("interaction", (e) => this.onInteraction(e)),
      l.on("quest", (e) => this.onQuest(e)),
      l.on("transfer", (e) => this.onTransfer(e)),
      l.on("sellResult", (e) => { this.onSellResult(e); this.resultSound(e.ok, "sell", e.requestId); }),
      l.on("sellCartResult", (e) => { if (this.shopReq.onSellCart(e)) this.resultSound(e.ok, "sell", e.requestId); }),
      l.on("buybackResult", (e) => { this.shopReq.onBuyback(e); this.resultSound(e.ok, "buy", e.requestId); }),
      l.on("lockResult", (e) => this.shopReq.onLock(e)),
      l.on("buyResult", (e) => { this.potions.onBuyResult(e); this.resultSound(e.ok, "buy", e.requestId); }),
      l.on("mailboxState", (state) => this.hud.setMailbox?.(state, action => l.sendMailbox?.(action) ?? false)),
      l.on("battlePassState", (state) => this.hud.setBattlePass?.(state, action => l.sendBattlePass?.(action) ?? false)),
      l.on("marketState", (state) => this.hud.setMarket?.(state, action => l.sendMarket?.(action) ?? false)),
      l.on("boostState", (state) => {
        this.hud.setBoosts?.(state, () => l.sendBoost?.({action:"claim"}), () => this.refreshBag(), action => l.sendBoost?.({action}) ?? false);
        if (state.notice) this.hud.notice(state.notice, "info");
      }),
      l.on("useItemResult", (e) => { this.potions.onUseItemResult(e); this.auto.used(e); if (!e.ok || e.itemTypeId !== ITEM.townScroll) this.resultSound(e.ok, "potion", e.requestId); }), // (G7.175) ใบวาปมีเสียงวาร์ปแล้ว
      l.on("warpResult", (e) => this.onWarpResult(e)),
      l.on("mapsSeen", (e) => {
        this.worldMap?.setVisited(e.maps);
        // (G9.107) มาถึงครั้งแรก: บอกว่าแมพนี้เปิดแล้ว · อยู่ในแชตด้วย ข้อความเด้งอาจหายไประหว่างจอโหลด
        if (e.opened) this.hud.addChat?.({ kind: "system", text: TH.atlas.opened(mapNameOf(e.opened)) });
      }),
      l.on("reviveResult", (e) => {
        const lost = this.reviveChoice.onResult(e);
        // แจ้งในแชตด้วย: ข้อความแจ้งเตือนอาจหายไประหว่างย้ายไปเมือง
        if (lost) { this.hud.notice(lost, "warn"); this.hud.addChat?.({ kind: "system", text: lost }); }
        if (e.inventory) this.onInventory(e.inventory);
      }),
      l.on("rescueNotice", e => {
        this.rescueNotices.set(e.playerId, e);
        this.hud.addChat?.({ kind: "system", text: `[ปาร์ตี้] ${e.name} ขอให้เพื่อนช่วยชุบ` });
      }),
      l.on("rescueResult", e => this.onRescueResult(e)),
      l.on("forgeResult", e => {
        if (this.forging?.requestId !== e.requestId) return;
        this.forging = undefined;
        this.forgeOutcome = e;
        this.onInventory(e.inventory);
        this.refreshShop();
        if (!this.shop && e.ok) this.hud.notice((e.success ? "ตีบวกสำเร็จ +" : "ตีบวกพลาด ระดับ +") + e.after, "info");
      }),
      l.on("brewPotionResult", (e) => this.potions.brew.result(e)),
      l.on("buyCartResult", (e) => { this.potions.onBuyCartResult(e); this.resultSound(e.ok, "buy", e.requestId); }),
      l.on("equipResult", (e) => this.equips.onResult(e)),
      l.on("bagCells", (e) => this.bagCtl.onCells(e)),
      l.on("discardResult", (e) => this.bagCtl.onDiscard(e)),
      l.on("storageResult", (e) => this.storage.onResult(e)),
      l.on("party", (e) => this.party.onSnapshot(e)),
      l.on("partyInvites", (e) => this.party.onInvites(e)),
      l.on("partyResult", (e) => this.party.onResult(e)),
      l.on("partyEvent", (e) => this.party.onEvent(e)),
      l.on("partyList", (e) => this.party.onList(e)),
      l.on("reconnected", () => this.party.resend()),
      l.on("roomChanged", () => this.party.resend()),
      l.on("friends", (e) => { this.social.onFriends(e); this.hud.setFriendRequests?.(e.incoming.length); }),
      l.on("guildState", e => { this.guild?.update(e); this.board?.guild?.update(); }),
      l.on("guildProgress", e => { this.guild?.progress(e); this.board?.guild?.update(); }),
      l.on("guildResult", e => { this.guild?.result(e); this.board?.guild?.result(e); }),
      l.on("guildNotice", e => this.hud.chat?.guildNotice(e.id, guildNoticeText(e, mapNameOf), e.at)),
      l.on("reconnected", () => { this.guild?.resync(); this.board?.guild?.reconnected(); }),
      l.on("roomChanged", () => this.guild?.resync()),
      l.on("friendResult", (e) => this.social.onFriendResult(e)),
      l.on("friendEvent", (e) => this.social.onFriendEvent(e)),
      l.on("profileResult", (e) => this.social.onProfileResult(e)),
      l.on("reconnected", () => this.social.resend()),
      l.on("roomChanged", () => this.social.resend()),
      l.on("nameRequired", (e) => this.naming?.onRequired(e)),
      l.on("reconnected", () => this.naming?.onReconnected()),
      l.on("roomChanged", () => this.naming?.onReconnected()),
      l.on("nameResult", (e) => this.naming?.onResult(e)),
      l.on("remakeResult", (e) => this.naming?.remake.onResult(e)), // (G1.41)
      l.on("remakeCardWaiting", () => { this.cardWaiting = true; this.hud.addChat?.({ kind: "system", text: TH.remake.waiting }); }),
      l.on("updateNotice", (e) => this.updates.on(e)), // (G17.42)
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("keydown", this.onMenuKey);
      this.awayWatch?.destroy();
      this.awayWatch = undefined;
      this.uiSounds?.destroy();
      this.uiSounds = undefined;
      this.unsubscribe.splice(0).forEach((u) => u());
      this.touch?.destroy();
      this.touch = undefined;
      this.touchSlots?.destroy();
      this.mage541Window?.destroy();
      this.sightMeter?.destroy();
      this.monsterPanel?.destroy();
      this.monsterPanel = undefined;
      this.dummyPanel?.destroy();
      this.dummyPanel = undefined;
      this.sightMeter = undefined;
      this.auto.destroy();
      this.updates.destroy();
      this.firstUse?.destroy?.();
      this.world.destroy?.();
      this.hud.destroy?.();
      this.fpsBox?.destroy();
      this.fpsBox = undefined;
      this.cancelJourney();
      this.worldMap?.destroy();
      this.worldMap = undefined;
      this.novicePanel?.destroy();this.novicePanel=undefined;this.noviceGrowth=undefined;
      this.classTitle?.destroy();this.classTitle=undefined;this.classWatch.clear();
      this.talk?.destroy();
      this.board?.destroy();
      this.storageWin?.destroy();
      this.storageWin = undefined;
      this.party.destroy();
      this.rescuePanel?.destroy();
      this.social.destroy();
      this.guild?.destroy();
      this.naming?.destroy();
      this.chat?.destroy();
      this.naming = undefined;
      this.game.events.off(FRAME_BROKEN_EVENT, this.frameBroken);
      this.transferScreen?.destroy();
      this.talk = this.board = this.transferScreen = undefined;
      this.tutorial?.destroy();
      this.tutorial = undefined;
      for (const s of this.npcSprites.values()) s.destroy();
      this.npcSprites.clear();
    });

    // ClickMover หยุดเดิน (ทุกเหตุ) → แสงจุดคลิก: ติดจริงของคำสั่งล่าสุด = กากบาทครั้งเดียว · เหตุอื่นลืมจุดหมาย
    // เฟรมที่ห่างจากเฟรมก่อนนาน (หน้าเว็บค้าง) ทำให้ ClickMover รายงาน blocked ทั้งที่ไม่ได้ติด: ส่งช่วงห่างไปให้ไม่วาดกากบาท
    this.clickMove.onStop = (rec) => {
      this.mainWalkActive=false;
      // (G12.31) นำทางเควสเดินถึงจริงเท่านั้น · เดินเอง ถูกขวาง ล้ม = ไม่เปิด AUTO
      if (rec === this.questWalk?.rec) {
        if (rec.stop === "arrived") this.huntArrival = this.questWalk.point;
        this.questWalk = undefined;
        this.huntTried = false;
      }
      if (rec.stop) this.walkMarks.stopped(rec, rec.stop, performance.now(), this.frameGapMs);
      if (rec === this.mapWalk) {
        this.mapWalk = undefined;
        this.worldMap?.setPin(undefined);
        if (rec.stop === "arrived") this.journey?.reachedGate(performance.now());
        else if (rec.stop !== "transfer") this.cancelJourney(rec.stop === "blocked" ? "เส้นทางถูกกีดขวาง" : undefined);
      }
      // (G2.17) การวิ่งไปหามอนถูกแทนที่หรือถูกหยุด (WASD คลิกขวา นำทาง ล้ม ย้ายแมพ) = เลิกไล่ · ถึงแล้ว ติด หรือเริ่มตี = ยังเป็นเป้าอยู่
      if (rec === this.chaseWalk) {
        this.chaseWalk = undefined;
        if (rec.stop !== "arrived" && rec.stop !== "blocked" && rec.stop !== "attack") this.clickAttack.clear();
      }
      this.autoWalk.onClickStop(rec, performance.now());
    };
    if (import.meta.env.DEV) this.exposeDebug();
    this.link.start();
  }

  // Phaser stops requesting frames in a hidden tab. HiddenLoop (G12.47) steps the whole game there;
  // without it room patches keep AUTO moving, no timers, HUD drawing or catch-up attacks.
  private lastBackgroundAt = 0;
  private onFieldPatch(): void {
    if (!document.hidden || !this.auto.active || playsHidden()) return;
    const now = performance.now();
    const delta = this.lastBackgroundAt ? Math.min(100, now - this.lastBackgroundAt) : 0;
    this.lastBackgroundAt = now;
    const state = this.link.state;
    if (this.transferTo !== undefined) {
      this.auto.stop("ออกจากพื้นที่ล่า");
      return;
    }
    // (G12.15) สถานะห้องหรือสัญญาณหายชั่วครู่: AUTO นับเวลาเองใน tick (รอได้ราว 2 วินาที) ไม่หยุดทันที
    if (!state?.players || !state.monsters || !state.drops || this.link.status !== "connected") {
      this.auto.tick(now);
      return;
    }
    this.clock.observe(state.serverTime, now);
    this.serverNow = this.clock.now(now) + this.link.rttMs() / 2;
    this.keyTaps.clear();
    this.syncPlayers(state, now, delta, true);
    this.syncMonsters(state, now);
    this.playQueuedSwing(now);
    this.updateTelegraphs(this.serverNow, now);
    this.expirePending(now);
    this.auto.tick(now);
  }

  /** (G17.44) เฟรมเดียวพัง = ข้ามเฟรมนั้น เล่นต่อ · พังติดกันนาน = กล่องเดิมของการเชื่อมต่อ ให้รีเฟรช */
  private readonly frameGuard = new FrameGuard(
    (err) => {
      console.error("[field] a frame failed", err);
      clientErrors.report("frame", err); // (G9.124)
    },
    (on) => this.frameBroken(on),
  );
  /** (G9.123) จอโหลดเปลี่ยนแมพบังกล่องข้อความอยู่: จอโหลดขึ้นปุ่มลองใหม่ (โหลดหน้าใหม่) เอง */
  private readonly frameBroken = (on: boolean): void => {
    if (on) this.hud.setConnection("stopped", FRAME_BROKEN.text, FRAME_BROKEN.hint, FRAME_BROKEN.action);
    else if (this.link.status === "connected") this.hud.setConnection("connected", TH.status.connected);
    if (on) this.transferScreen?.stuck();
  };

  override update(_time: number, delta: number): void {
    this.frameGuard.run(() => this.frame(delta));
  }

  /** (G2.22) เฝ้าพับแท็บและเสียโฟกัส · AUTO ปิดอยู่ = ยืนรอจนกลับมา (ปลายทางที่สั่งไว้ยังอยู่ เดินต่อเอง) */
  private awayWatch: AwayWatch | undefined;

  /** (G2.22) บอกห้องให้หยุดทันที: ลูปเกมหยุดตอนพับ ไม่มีเฟรมถัดไปมาส่งให้ · ยืนอยู่แล้วไม่ส่ง */
  private stopWalkAway(stillSeen = false): void {
    if (this.auto.active) return;
    this.input.keyboard?.resetKeys();
    if (stillSeen) return; // ยังเห็นเกมอยู่ข้าง ๆ: เฟรมถัดไปหยุดเองเมื่อไม่มีปุ่มกด
    const idle = this.moves.next({ x: 0, y: 0 });
    if (!idle || this.link.status !== "connected" || this.transferTo !== undefined) return;
    this.link.sendInput(idle);
    this.serverDelay.sent({ x: 0, y: 0 }, performance.now());
  }

  private frame(delta: number): void {
    if (document.hidden && this.auto.active && !playsHidden()) return;
    this.lastBackgroundAt = 0;
    const now = performance.now();
    this.frameGapMs = this.gapFrameAt === undefined ? 0 : now - this.gapFrameAt;
    this.gapFrameAt = now;
    this.measureFrame(now);
    this.frameTouch(now);
    if (this.naming?.open) {
      const player = this.link.state?.players?.get(this.link.sessionId);
      if (player) this.naming.setClass(player.clericTrial ? "cleric" : player.assassinTrial ? "assassin" : player.archerTrial ? "archer" : player.mageTrial ? "mage" : "warrior");
    }
    if (this.arrival?.waitForName(this.link.status, this.link.entryName, !!this.naming?.open)) {
      this.keyTaps.clear();
      return;
    }
    this.frameMainQuest();
    if (this.tutorial) {
      this.tutorial.frame();
      if (this.showingClerkHelp !== this.canMeetClerk) {
        this.showingClerkHelp = this.canMeetClerk;
        if (this.town) this.hud.setHelp(this.showingClerkHelp
          ? "กด E คุยกับมีนา  ›  เลือก “เควส”  ›  อ่านรายละเอียดแล้วกด “รับเควส”"
          : TH.helpTown);
      }
      // (G10.67) เควสละกล่อง ปุ่มนำทางของแต่ละเควสอยู่ใน QuestLine.guide ของกล่องนั้น
      this.questNav.tick();
      this.hud.setQuests?.(this.questTrackerLines());
      // (แชมป์ G10.19) ! / ? เหนือหัว NPC ที่ขั้นนี้ต้องไปหา (เฉพาะในเมือง) · (G10.65) ! เหนือครูนาเดียเมื่อเควสเลือกเส้นทางอาชีพเปิด
      this.updateQuestSigns();
    } else this.updateQuestSigns();
    // (แชมป์ 1.2.8) การกดตั้งแต่เฟรมก่อนเป็นของเฟรมนี้ · ต้องมาก่อนทุกที่ที่อ่านปุ่ม (syncPlayers อ่าน Shift)
    if (this.auto.open) this.keyTaps.clear();
    this.keyTaps.beginFrame();
    // Colyseus สร้างวัตถุสถานะก่อนได้ข้อมูลชุดแรก (รายการผู้เล่น/มอน/ของยังไม่มี) รอจนครบก่อนใช้
    const raw = this.link.state;
    const state = raw && raw.players && raw.monsters && raw.drops ? raw : undefined;
    const connected = this.link.status === "connected";
    if (state) this.clock.observe(state.serverTime, now);
    // ค่าที่ประมาณได้ช้ากว่าความจริงราวเวลาเดินทางขาเดียว จึงบวกครึ่งรอบไปกลับ
    const serverNow = this.clock.now(now) + this.link.rttMs() / 2;
    this.serverNow = serverNow;

    if (state) {
      if (state.mapId && state.mapId !== this.mapId) this.applyMap(state.mapId);
      this.chatMapEntered(state.mapId, connected);
      // (G18.69) ขอจุดเกิดมอนครั้งเดียวต่อห้อง (รหัสในห้องเปลี่ยน = ห้องใหม่) · เมืองไม่ส่ง
      const sitesKey = `${state.mapId}|${this.link.sessionId}`;
      if (connected && state.mapId && this.sitesKey !== sitesKey && this.link.requestMonsterSites?.()) this.sitesKey = sitesKey;
      this.syncPlayers(state, now, delta, connected);
      this.stepDashTrails(state, now);
      this.syncMonsters(state, now);
      this.syncDrops(state, serverNow, now, connected);
    }
    if (this.arrival) {
      const map = this.self && state?.mapId;
      const coverage = map ? (this.world.arrivalCoverage?.() ?? 1) : undefined;
      // (G9.80 ต่อ) ไบต์ของไฟล์ภาพที่ยังเข้ามา = ยังคืบหน้า (ปุ่มลองใหม่ไม่ขึ้นระหว่างนั้น)
      // (G9.80 ต่อ 2 · หัวหน้าสั่ง) เพดานจอแรก: แมพที่มีมอน 55 วินาที (เปิดก่อนช่วงกันโดน 60 วินาทีของห้องหมดเสมอ) · เมือง (ไม่มีมอน) 75 วินาที
      const maxMs = map === TOWN_MAP_ID ? ARRIVAL_TOWN_MAX_MS : ARRIVAL_MAX_MS;
      const rest = this.coverRest(coverage !== undefined && coverage >= 1);
      if (this.arrival.tick(this.link.status, map ? mapNameOf(map) : undefined, coverage, this.world.artBytesAt?.(), maxMs, rest, map || undefined)) {
        this.arrival = undefined;
        // (G9.77) จอแรกปิดแล้ว: จบช่วงกันโดนตอนเข้าเกม (ห้องทุ่งเท่านั้น)
        this.link.sendArrived?.();
        // (G7.115) ภาพหน้าต่างที่ยังไม่รีบ (พื้นหลังหน้าตัวละคร) โหลดตอนว่างหลังจอแรกปิด
        this.hud.arrived?.();
        PathUI.mount(this);PathFX.reset(this);
      }
    }
    // (G9.78) จอโหลดขึ้นอยู่ (เข้าเกม/เปลี่ยนแมพ): ภาพแมพโหลดเฉพาะของในจอที่จุดมาถึง ของรอบจอรอจนจอเปิด
    // (G9.80 ต่อ) จอแรก: แถบรอบจอ 200 พิกเซลรอจนของในจอครบทุกไฟล์
    this.world.setArrivalFocus?.(!!this.arrival || !!this.transferScreen?.isShown, !!this.arrival);
    // (G9.80 ต่อ 4 · หัวหน้าสั่ง) ได้ตั๋วย้ายแมพแล้ว: ภาพของแมพเดิมหยุดโหลดจนห้องใหม่มา (ห้องใหม่เป็นแมพเดิม = โหลดต่อ · แมพใหม่สร้างภาพชุดใหม่)
    const roomMap = this.transferJoined ? this.link.state?.mapId : undefined;
    this.world.setArtLeaving?.(this.transferTo !== undefined && roomMap !== this.mapId);
    // (G9.95 หัวหน้าสั่ง) โหลดแมพข้างเคียงล่วงหน้าเริ่มเมื่อปิงนิ่งแล้ว และพักระหว่างปิงสูงหรือกำลังสู้ (logic/line-calm.ts)
    this.lineCalm.ping(this.link.rttMs(), this.link.rttSampleAt?.() ?? 0);
    this.world.setLineHeld?.(this.lineCalm.held(now), this.lineCalm.fighting(now));
    // (G9.80) ภาพแผนที่ทั้งแมพ (มินิแมป) รอจอแรกและจอเปลี่ยนแมพเปิด ไม่แย่งเน็ตกับของที่จอโหลดรอ
    // (G9.80 ต่อ) หลังจอเปิดยังรอจนไฟล์ภาพในจอและรอบจอมาครบ หรือ 10 วินาที (ไฟล์เดียวกับภาพรองของพื้น ดู MapArt.picturesFree)
    const picturesFree = !this.arrival && !this.transferScreen?.isShown && (this.world.mapPicturesFree?.() ?? true);
    // (G9.87 เจ้าของสั่ง) จอโหลดขึ้นอยู่และของในจอครบแล้ว: ภาพของทุกหน้าต่างและมินิแมปโหลดใต้จอ ไม่รอจอเปิด
    const coverUp = !!this.arrival || !!this.transferScreen?.isShown;
    if (!coverUp) this.restOpen = false;
    loadingHidden(coverUp);
    // (G1.41) ป้ายการ์ดที่รอแจกขึ้นหลังจอโหลดปิด ไม่งั้นหมดเวลาใต้จอโหลด
    if (!coverUp && this.cardWaiting) { this.cardWaiting = false; this.hud.notice(TH.remake.waiting, "warn"); }
    setCoverRush(this.restOpen);
    holdMapPictures(!picturesFree && !this.restOpen);
    // (G9.80 ต่อ) กรอบกระดาน quest-board.png (กระดานภารกิจ AUTO คลัง ร้าน กระเป๋า) รอแบบเดียวกัน · เปิดหน้าต่างก่อนนั้น = โหลดทันที มีกรอบสำรอง
    holdBoardPicture(!picturesFree && !this.restOpen);
    // (G5.91) Novice Lv 10 ขึ้นไปหรือเควสเลือกอาชีพเปิด: โหลดภาพอาชีพแรกไว้เงียบ ๆ หลังจอโหลดปิดและภาพของแมพเข้าครบ (ไม่แย่งการเข้าแมพ)
    if (!this.jobArtAsked && !coverUp && picturesFree && this.wantsJobArt()) { this.jobArtAsked = true; this.world.preloadJobArt?.(classKitGears()); }
    this.frameUpdates(!coverUp && connected);
    this.classTitle?.frame(performance.now() / 1000);
    // (G9.80 ต่อ 5 · หัวหน้าสั่ง) ภาพที่ปล่อยแล้วทยอยทีละ 2 ไฟล์ ไฟล์ในจอของแมพมาก่อน
    setLineBusy(this.world.mapViewLoading?.() ?? false);
    // (G18.12) เตรียมภาพเฉพาะตอนจอโหลดบังอยู่และของในจอครบ · จอเริ่มจางออก = หยุดทันที
    this.firstUse?.setActive(this.restOpen);
    // (G9.100) ของที่จอโหลดไม่รอ (แผ่นหมวกเมื่อไม่มีใครในแมพสวม) เริ่มเมื่อจอปิดและภาพที่ปล่อยแล้วไหลได้
    setCoverUp(coverUp);
    this.warmClassArt(!coverUp && picturesFree && !this.lineCalm.fighting(now), this.standStill.still(this.predictor.x, this.predictor.y, now));
    // (G15.88) NPC นักผจญภัยในเมือง: สร้างหลังจอโหลดปิดและภาพของแมพเข้าครบ · ออกจากเมืองหรือหลุด = เอาออก
    if (!this.town || coverUp || !connected) this.strollers = undefined;
    else if (picturesFree) this.strollers ??= adventurerCount(touchMode());
    this.world.setAdventurers?.(this.strollers === undefined ? undefined : { serverNow, count: this.strollers, touch: touchMode() });
    // (G9.80) เสียงจริงโหลดหลังจอแรกเปิด · (G9.80 ต่อ) พร้อมภาพแผนที่ทั้งแมพ (ต้องใช้เสียงก่อนนั้น cue() เริ่มเอง)
    if (picturesFree && !this.soundsStarted) {
      this.soundsStarted = true;
      this.world.arrived?.();
      this.watchSound();
    }
    this.playQueuedSwing(now);
    this.updateTelegraphs(serverNow, now);
    // Esc อ่านครั้งเดียวต่อเฟรม (หยิบได้ครั้งเดียวต่อการกด) แล้วแจกให้ทุกแผงที่ปิดด้วย Esc
    // (G11.2) หน้าต่าง/เมนูปาร์ตี้ที่เปิดอยู่ใช้ Esc ก่อน
    // (G11.19) หน้าต่างเพื่อน/โปรไฟล์อยู่ชั้นบนกว่า ใช้ Esc ก่อนปาร์ตี้
    const esc = this.keyTaps.take("ESC") && !this.social.escape() && !this.party.escape();
    if (this.keyTaps.take("O") && this.transferTo === undefined) this.social.toggle();
    // (ลูกทีม ง เฟส 2) เลข 1–8 ใช้ของในช่องนั้น: ยา = ทางเดิมของร้านยา · สกิล = ทางเดียวกับ Q · Q = สกิลช่อง 1
    // (G12.10) Read the bar during AUTO too: potions and skills pressed by hand do not stop it.
    const duel=this.social.duel;
    // (G11.99) เริ่ม ได้ผล และจบ: ล้างเป้าและท่าที่รอคิวทุกครั้ง
    const duelStage=duel && duel.id+(duel.spar.winner===null ? "" : ":over");
    if(this.previousDuel!==duelStage){
      this.previousDuel=duelStage;
      this.hud.setHelp(duel && duel.spar.winner!==null ? this.duelHeld ?? "" : duel ? "คลิกคู่ประลองเพื่อโจมตี · ใช้สกิลจากแถบเดิม · Shift พุ่ง" :
        this.town ? TH.helpTown : this.rangedPlayer()?.archerTrial ? ARCHER_HELP : this.isRanged() ? RANGED_HELP : TH.help);
      this.stopChase();
      this.releaseRanged();
      this.swordQueue.clear();
      this.soulQueue.clear();
      this.mageQueue.clear();
      this.leftClick=undefined;
      this.hud.setCombatAvailable?.(!this.peaceful);
    }
    if(duel && this.auto.active) this.auto.stop("กำลังประลอง");
    this.updateDummyRange(state);
    if (esc) this.swordQueue.clear();
    soulPlayer.bindScene(this);
    const skillPressed = this.heldSwordSkill(this.readHotbarKeys(), now);
    if (esc) this.mageQueue.clear();
    this.runMageQueue();
    if (esc) this.soulQueue.clear();
    this.runSoulQueue(now);
    if (this.talk?.isOpen && walkedAway(this.talkFrom, this.selfPos())) this.talk.close();
    if (this.talkUnder.update(!!this.hud.windowOpen?.(), !!this.talk?.isOpen)) this.talk?.close();
    if (!this.talk?.isOpen) this.talkFrom = undefined;
    // (G1.39) จอโหลดแรกยังบังอยู่: กดเมาส์ค้างบนจอโหลดไม่นับเป็นการตี ไม่งั้นห้องเลิกกันโดนทั้งที่ผู้เล่นยังมองไม่เห็น (G1.31)
    //   ตอนเปลี่ยนแมพ transferTo กันอยู่แล้ว · จอปิดแล้วยังกดค้างอยู่ = ตีได้ตามปกติ
    if (this.arrival || this.duelHeld){
      this.leftClick=undefined;
      this.basicQueuedAt=Number.NEGATIVE_INFINITY;
    } else if (this.town && !duel) {
      this.handleTownInput(now, connected, esc);
      if (this.atDummy) this.handleDummyInput(now, connected, esc, skillPressed);
    } else {
      // นอกเมืองเปิดได้แค่รายการภารกิจจากตัวติดตาม (อ่านอย่างเดียว) Esc ปิด
      if (esc) {
        this.closeMage541();
        this.board?.close();
        this.talk?.close();
        this.stopChase();
        if (this.isRanged()) {
          this.releaseRanged();
          this.volleySuppressed = HOTBAR_KEY_NAMES.some(([name])=>this.keys[name].isDown);
        }
      }
      // (G10.70) ในทุ่ง: E ทำเควสต่อที่จุดของเควส (ป้ายเก่า ทางอ้อม) เหมือนกดปุ่ม "ตรวจ" ในกล่องเควส · (G10.79) อยู่ที่อื่น = นำทางไป
      const fieldNpc=nearestInteractable(this.npcs,this.selfPos());
      if(this.npcInRange!==fieldNpc?.id){if(this.npcInRange)this.npcSprites.get(this.npcInRange)?.setInRange(false);this.npcInRange=fieldNpc?.id;this.questNpcDone=undefined;if(fieldNpc)this.npcSprites.get(fieldNpc.id)?.setInRange(true);}
      if((this.mainQuestMark||this.mainQuest?.surveyPoint||this.npcs.length) && now-this.basicQueuedAt<=CLICK_BUFFER_MS){
        const p=this.touchTap??this.input.activePointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
        const hit=this.world.questMarkAt?.(p)??npcAt(this.npcs,p,layoutFor(this.mapId))?.id;
        if(hit||this.world.surveyMarkAt?.(p)){
          this.touchTap=undefined;this.basicQueuedAt=Number.NEGATIVE_INFINITY;this.leftClick=undefined;
          if(!hit||hit===this.mainQuestMark?.npcId)this.mainQuest?.press();else this.openFieldContact(hit);
        }
      }
      if (this.talk?.isOpen) {
        if (this.keyTaps.take("E")) this.talk.next();
      } else if (this.keyTaps.take("E")) this.pressQuestKey(now, connected);
      if (this.auto.active) {
        if (!this.castDuringAuto(now, connected, skillPressed)) this.auto.tick(now);
      } else if (!this.auto.open) this.handleCombatInput(now, connected, skillPressed);
    }
    this.potions.updateSlots();
    this.hotbar.update();
    PathUI.tick();
    this.updateSpeaker();
    this.expirePending(now);
    // (G9.77) จอโหลดเปลี่ยนแมพขึ้นอยู่ = กำลังเข้าแมพถัดไป ไม่ใช่ติดประตู (เน็ตช้าโหลดแมพนานได้)
    // (G9.96) ถึงประตูในเครื่องแล้วแต่ห้องยังเห็นเรานอกวง (ห้องออกตั๋วจากตำแหน่งของห้องเอง): เดินเข้าใหม่ ไม่รอ 5 วินาทีแล้วเลิก
    if (!this.transferScreen?.isShown && this.journey) {
      const room = this.roomSelf();
      const gateStep = this.journey.gateStep(performance.now(), room);
      if (gateStep === "rewalk") {
        console.info("[journey] the room has us outside the gate ring, walking in again", room, this.journey.current?.gate.id);
        this.walkToGate();
      } else if (gateStep === "timeout") this.cancelJourney("หยุดนำทาง เพราะยังผ่านประตูไม่ได้");
    }
    this.checkArrival(connected, state);
    this.autoWalk.update(now);
    this.updateHud(now, state);
    if (this.hotbarWarm >= 0) this.warmHotbarFrame();
    this.hud.update(now, this.scale.width, this.scale.height);
    this.party.update(now, this.scale.width, this.scale.height);
    this.social.update(now, this.scale.width, this.scale.height);
    this.updateRevive(state);
    this.updateMonsterPanel(now, state);
    this.updateDummyPanel();
    this.updateWorldMap(now, state, esc);

    if (import.meta.env.DEV && this.keyTaps.take("F9")) this.link.debugDrop();
    // โหมดจำลองเท่านั้น: ให้ตัวเราและเพื่อนจำลองล้มทันที ไว้ดูท่าล้ม-ลุก
    if (import.meta.env.DEV && this.keyTaps.take("F8")) this.link.debugKnockDown?.();
  }

  /** ไม่รับล้อซูม/ปุ่ม 0 ตอนมีหน้าต่างเปิด (บทสนทนา กระดาน แผนที่ใหญ่) หรือกำลังย้ายแมพ · ลูกทีม ก รอบ 9 */
  private cameraZoomBlocked(): boolean {
    return !!(this.worldMap?.isOpen || this.talk?.isOpen || this.board?.isOpen || this.transferTo !== undefined);
  }

  /** เปลี่ยนแมพ: ใช้โลกชนของแมพนี้ในการทายตำแหน่ง และให้ตัววาดวาดของประกอบ/เส้นขอบชน */
  private applyMap(mapId: string): void {
    if (this.mapId && this.mapId !== mapId) this.auto.stop("เปลี่ยนแผนที่");
    this.hud.closeMarket?.();
    this.mapId = mapId;
    this.warpCalm.reset();
    this.feetUntil = 0;
    this.autoWalk.onMapChanged(mapId, performance.now());
    const collision = collisionFor(mapId, FIRST_MAP);
    this.predictor.setWorld(collision, GAME_RULES.bodyRadius);
    this.clickMove.setWorld(collision, this.gateRings(mapId));
    this.plannerMode = "map";
    // แสงจุดคลิกของแมพเดิมไม่ตามมา
    this.walkMarks.clear();
    this.world.setWalkMarkers?.([]);
    const layout = layoutFor(mapId);
    // พื้นตามขนาดแมพนี้ (เมือง 1920×1080 · ทุ่ง 7680×4320)
    this.world.createGround(collision.width, collision.height);
    if (layout) this.world.setMapLayout?.(layout, { collision, showColliders: this.flags.showColliders });
    this.applyTown(mapId);
    // กล้องหยุดที่ขอบของแมพนี้ · แผนที่ใหญ่ที่เปิดอยู่เปลี่ยนเป็นแมพนี้
    this.cameras.main.setBounds(0, 0, collision.width, collision.height);
    if (this.worldMap?.isOpen) this.worldMap.open(this.worldMapView());
  }

  /** เมือง: สร้าง NPC ของแมพนี้ ปิดแผงคุยเดิม เปลี่ยนคำแนะนำปุ่ม (ไม่มีการต่อสู้ในเมือง) */
  private applyTown(mapId: string): void {
    this.town = isTownMap(mapId);
    this.atDummy = false;
    this.dummyRound = undefined;
    for (const s of this.npcSprites.values()) s.destroy();
    this.npcSprites.clear();
    this.npcInRange = undefined;
    this.npcs = townNpcs(mapId);
    for (const n of this.npcs) {
      const sprite = this.world.createNpc?.(npcInit(n));
      if (sprite) this.npcSprites.set(n.id, sprite);
    }
    this.talk?.close();
    this.board?.close();
    // (G5.92) ปุ่มร่ายเวทในหน้าสกิล Mage ขึ้นตามแมพที่เปิด: เปลี่ยนแมพแล้วปิด เปิดใหม่ได้ปุ่มที่ถูก
    this.closeMage541();
    const help = this.town ? TH.helpTown : this.rangedPlayer()?.archerTrial ? ARCHER_HELP : this.isRanged() ? RANGED_HELP : TH.help;
    this.hud.setHelp(this.link.isFake ? `${help}\n${TH.helpFake}` : help);
    this.hud.setCombatAvailable?.(!this.town);
    this.hud.setLockAvailable?.(this.lockAvailable());
  }

  /** เก็บเวลาเฟรม และอัปเดตกล่อง ?fps=1 ทุกครึ่งวินาที */
  private measureFrame(now: number): void {
    if (Number.isFinite(this.lastFrameAt)) this.frames.push(now - this.lastFrameAt);
    this.lastFrameAt = now;
    if (this.fpsBox && now - this.lastFpsShowAt >= 500) {
      this.lastFpsShowAt = now;
      this.fpsBox.show(this.frames.summary());
    }
  }

  /** (G18.80 รอบ 4) กรอบมอนใต้จอโหลดแรก: ชนิดมอนตัวแรกของแมพ เลือด/เกราะสลับทุกเฟรม */
  /**
   * (G18.80 รอบ 5) ใต้จอโหลด: ทุกช่องที่มีของ (คลิก พุ่ง สกิล ยา) ได้วงคูลดาวน์ปลอม หลังฉากส่งค่าจริงและก่อน HUD วาด
   * HUD จึงวาดเฉพาะช่องทับของเดิมทุกเฟรม · ไม่ส่งอะไรถึงห้อง ไม่แตะคูลดาวน์จริง
   */
  private warmHotbarFrame(): void {
    const { remainingMs, totalMs } = hotbarWarmCooldown(this.hotbarWarm++);
    const face = cooldownFace(remainingMs, totalMs);
    this.hud.setCooldown?.("basic", remainingMs, totalMs);
    if (this.dashSupported) this.hud.setDash?.({ readyAtMs: performance.now() + remainingMs, cooldownMs: totalMs });
    this.hud.setSkillSlots?.(this.potions.slots.skillFaces(() => face, this.knownSkillRanks));
    this.hud.setItemSlots?.(this.potions.slots.faces([...this.bag.values()], this.serverNow, this.serverNow + remainingMs));
  }

  private warmPanelFrame(state: FieldStateLike | undefined): void {
    const panel = this.monsterPanel;
    if (!panel) return;
    // (G18.80 รอบ 6) ทุกเฟรมเปลี่ยนชนิดมอน: ของแมพนี้ก่อน แล้วครบทุกธาตุ (แถวธาตุสร้างใหม่ทับของเดิม เหมือนตีตัวแรกจริง)
    const types = panelWarmTypes(this.mapMonsterTypes());
    const typeId = types[this.panelWarm % types.length]!;
    panel.place(this.scale.width, this.scale.height, this.hud.hudPercent?.() ?? 85);
    panel.update(panelWarmView(this.panelWarm++, typeId, this.growthJob, state?.players?.get(this.link.sessionId)?.level));
  }

  /** (G15.35) มอนที่ตีล่าสุดหรือเล็งอยู่ · อ่านสถานะห้องอย่างเดียว */
  private updateMonsterPanel(now: number, state: FieldStateLike | undefined): void {
    this.bossFight.update(this.selfPos(), this.bossView);
    const panel = this.monsterPanel;
    if (!panel) return;
    if (this.panelWarm >= 0) return this.warmPanelFrame(state);
    const t = performance.now();
    // (G15.37) เล็งอย่างเดียวไม่เปิดกรอบ: กรอบขึ้นหลังการตีของเราโดน (monsterTrack.hit) · เล็งตัวเดิมต่อ = กรอบไม่หาย
    this.monsterTrack.aim(this.rangedLock ?? (this.meleeTarget && this.meleeTarget.until > now ? this.meleeTarget.id : undefined), t);
    panel.place(this.scale.width, this.scale.height, this.hud.hudPercent?.() ?? 85);
    // (G15.38) สีชื่อตามเลเวลเราจากสถานะห้อง: เลเวลอัปแล้วเปลี่ยนเฟรมถัดไป
    const myLevel = state?.players?.get(this.link.sessionId)?.level;
    setMonsterLabelLevel(myLevel);
    panel.update(state ? this.monsterTrack.view(t, (id) => state.monsters.get(id), this.selfPos(), this.growthJob, myLevel) : undefined);
  }

  /** (G3.6 แชมป์) แผงฟื้นแบบ C ของตัวเรา · (G3.8) เซิร์ฟเวอร์ให้เลือก = มีปุ่ม ทุกแมพ · เซิร์ฟเวอร์รุ่นเก่า = นับถอยหลังเดิม ทุ่งใบอ่อนเท่านั้น */
  private updateRevive(state: FieldStateLike | undefined): void {
    const sid = this.link.sessionId;
    const mine = sid ? state?.players?.get(sid) : undefined;
    this.updateRescue(state, mine);
    const pull = pulledBy(mine, this.serverNow);
    const helper = pull && { ...pull, name: this.playerById(pull.helperId, state)?.name ?? "เพื่อน" };
    const view = this.reviveChoice.frame({ helper, self: mine, serverNow: this.serverNow, now: performance.now(), owned: dawnDropCount(this.bag.values()), party: (this.party?.brief()?.size ?? 0) > 1, partyId: this.party?.partyId() })
      ?? reviveView({ mapId: this.mapId, self: mine, serverNow: this.serverNow });
    // (G10.63) ยาขวดสุดท้ายหมด หรือล้มตอนไม่มียา: บอกให้ขายของแล้วซื้อยา หลังหน้าฟื้นปิดแล้วเท่านั้น
    if (mine) {
      const hint = this.potionHint.frame({ now: performance.now(), down: mine.hp <= 0 || view.show, potions: hpPotionCount(this.bag.values()),
        sellable: () => hasSellableDrops(this.bag.values()), shopOpen: !!this.shop || !!this.storageWin?.isOpen });
      if (hint) { this.hud.notice(hint, "info"); this.hud.addChat?.({ kind: "system", text: hint }); }
    }
    if (!this.hud.setRevive) return;
    if (!view.show) return this.hud.setRevive(view, undefined);
    const cam = this.cameras.main;
    const p = this.selfPos() ?? (mine ? { x: mine.x, y: mine.y } : undefined);
    this.hud.setRevive(view, p ? { x: (p.x - cam.worldView.x) * cam.zoom, y: (p.y - cam.worldView.y) * cam.zoom } : undefined, this.chooseRevive, this.askRescue);
  }

  private updateRescue(state: FieldStateLike | undefined, mine: PlayerView | undefined): void {
    const rows: RescueRow[] = [];
    const helping = this.helping(performance.now()) ? this.ownPull.targetId : undefined;
    for (const [id, notice] of this.rescueNotices) {
      const target = this.playerById(id, state);
      // (G3.18) มีคนดึงอยู่ตอนครบเวลา: การ์ดอยู่ต่อจนจบการดึง
      const pull = pulledBy(target, this.serverNow);
      if ((this.serverNow >= notice.expiresAt && !pull) || this.party?.partyId() !== notice.partyId || !this.party.isMember(id)) {
        this.rescueNotices.delete(id);
        continue;
      }
      if (target && target.upAt >= notice.downAt && target.hp > 0) { this.rescueNotices.delete(id); continue; }
      if (!mine || mine.hp <= 0) continue;
      const near = !!target && !target.disconnected && target.hp <= 0 && Math.hypot(mine.x - target.x, mine.y - target.y) <= DEATH.partyRescueRange;
      if (id === helping) {
        const bar = pullBar(this.ownPull.until ?? this.serverNow + DEATH.partyRescuePullMs, this.serverNow);
        rows.push({ ...notice, seconds: bar.seconds, enabled: this.ownPull.canCancel(performance.now()), hint: "ยืนนิ่งไว้ · เดินหรือตีจะหยุดช่วย", pull: { mine: true, fraction: bar.fraction } });
        continue;
      }
      if (pull) {
        rows.push({ ...notice, seconds: pull.seconds, enabled: false, hint: `${this.playerById(pull.helperId, state)?.name ?? "เพื่อน"} กำลังช่วยอยู่`, pull: { mine: false, fraction: pull.fraction } });
        continue;
      }
      rows.push({ ...notice, seconds: Math.ceil((notice.expiresAt - this.serverNow) / 1000), enabled: near && !helping,
        hint: helping ? "กำลังช่วยอีกคนอยู่" : near ? "พร้อมช่วยชุบ" : this.mapId !== notice.mapId ? `อยู่ที่ ${mapNameOf(notice.mapId)}` : "เข้าไปใกล้เพื่อนเพื่อชุบ" });
    }
    this.rescuePanel?.update(rows);
  }

  private assistRescue(notice: RescueNotice): void {
    const now = performance.now();
    if (this.helping(now)) return;
    this.haltSelf(true); // (G3.18) หยุดเดินก่อนขอ ไม่งั้นเซิร์ฟเวอร์เห็นว่ายังเดินอยู่
    const requestId = this.newRequestId();
    if (this.link.sendRescue?.({ requestId, action: "assist", targetId: notice.playerId, downAt: notice.downAt })) this.ownPull.begin(requestId, notice.playerId, now);
  }

  private playerById(id: string, state: FieldStateLike | undefined = this.link.state): PlayerView | undefined {
    let found: PlayerView | undefined;
    state?.players?.forEach(p => { if (p.id === id) found = p; });
    return found;
  }

  /** (G3.18) เรากำลังดึงเพื่อนขึ้น: AUTO และการเดินตามปาร์ตี้พักไว้ */
  private helping(now: number): boolean {
    if (!this.ownPull.targetId) return false;
    const me = this.link.state?.players?.get(this.link.sessionId)?.id;
    return this.ownPull.active(now, this.link.status === "connected" && this.transferTo === undefined, id => !!me && this.playerById(id)?.rescueBy === me);
  }

  private cancelRescue(): void {
    this.link.sendRescue?.({ requestId: this.newRequestId(), action: "cancel" });
    this.ownPull.clear();
  }

  private onRescueResult(result: RescueResult): void {
    this.reviveChoice.onRescueResult(result);
    if (result.action !== "assist") return;
    this.ownPull.onResult(result, performance.now());
    if (result.ok && result.phase !== "start" && result.targetId) this.rescueNotices.delete(result.targetId);
    const news = rescueNews(result);
    if (news) this.hud.notice(news.text, news.tone);
  }

  /** ท่าล้ม/ลุกของผู้เล่นคนนี้ตอนนี้ จาก downAt/upAt กับนาฬิกาเซิร์ฟเวอร์ */
  private poseOf(key: string, p: PlayerView): LifePose {
    if (p.hp <= 0 && !(p.downAt > 0)) {
      if (!this.seenDownAt.has(key)) this.seenDownAt.set(key, this.serverNow);
    } else {
      this.seenDownAt.delete(key);
    }
    const seen = this.seenDownAt.get(key);
    return lifePoseAt(p, this.serverNow, { getUpMs: GAME_RULES.getUpMs, ...(seen !== undefined ? { seenDownAt: seen } : {}) });
  }

  // ---------- สถานะจากเซิร์ฟเวอร์ → ภาพ ----------

  private syncPlayers(state: FieldStateLike, now: number, delta: number, connected: boolean): void {
    const sid = this.link.sessionId;
    const mine = sid ? state.players.get(sid) : undefined;
    const myId = mine?.id || undefined;
    if (this.bagUnnoted && myId) {
      this.noteBag();
      this.refreshBag();
    }

    const seen = this.seenKeys;
    seen.clear();
    const nowS = performance.now() / 1000;
    state.players.forEach((p, key) => {
      if (key === sid) return;
      // ตัวละครเดียวกับเราที่ค้างจากการเชื่อมต่อเก่า ไม่วาดซ้ำ
      if (myId !== undefined && p.id === myId) return;
      // (G18.30) ปิดหน้าเกมแล้ว (รอต่อใหม่): ไม่วาด · หลุดธรรมดายังวาดจาง
      if (p.pageClosed) return;
      seen.add(key);
      let r = this.others.get(key);
      if (!r) {
        r = this.newRemote(this.world.createPlayer({ id: key, isSelf: false }), p.x, p.y, now);
        this.others.set(key, r);
      } else {
        this.feedRemote(r, p.x, p.y, now);
      }
      this.placeRemote(r, now);
      r.sprite.setPosition(r.rx, r.ry);
      r.sprite.setFacing(p.facing);
      const opponent=this.rivalId===key ? this.social.duel?.spar.fighters.find(f=>f.sid===key) : undefined;
      // (G11.128 เจ้าของสั่ง 2 ม.ค. 2027) คนรอบนอกเห็นเลือดในประลองของทั้งสองคนลดจริง พร้อมตัวเลข
      const watching = !opponent && (p.duelHp ?? 0) > 0;
      r.sprite.setHp(opponent?.hp ?? (watching ? p.duelHp! : p.hp), opponent?.maxHp ?? (watching ? p.duelMaxHp! : p.maxHp));
      r.sprite.setDuel?.(watching);
      r.sprite.setLabel(p.name, p.level);
      r.sprite.setGuild?.(p.guild ?? "");
      r.sprite.setDisconnected(p.disconnected);
      r.sprite.setLifePose?.(this.poseOf(key, p));
      // (G16.8) ชุดบนตัวคนอื่นจาก PlayerState.gear (ทีม B · G7.16) · ยังไม่มีฟิลด์ = ชุดเริ่มต้น
      // (G5.91) เพิ่งเปลี่ยนอาชีพ: หน้าตาเดิมจนแสงสว่างสุด (look) · แสงของคนอื่นก็จับจากสถานะเดียวกัน
      const look = this.classWatch.observe(key, jobKeyOf(p), lookOf(p, gearOfRemote(p)), nowS, (job, l) => this.world.jobArtReady?.(job, l.gear) ?? true);
      r.sprite.setAppearance?.(look.appearance);
      r.sprite.setSoulBinder?.(!!p.soulBinder && !look.novice);
      r.sprite.setAssassinTrial?.(look.assassinTrial,(p.stepUntil??0)>this.serverNow);
      r.sprite.setMageTrial?.(look.mageTrial, look.clericTrial);
      r.sprite.setStarterOutfit?.(look.starterOutfit);
      r.sprite.setNovice?.(look.novice);
      r.sprite.setRootShield?.((p.rootShieldUntil ?? 0)-this.serverNow,p.rootShield ?? 0);
      r.sprite.setArcherTrial?.(look.archerTrial, (p.wingUntil ?? 0) - this.serverNow, (p.burstUntil ?? 0) - this.serverNow, p.burstRank);
      r.sprite.setGear?.(look.gear);
      r.sprite.setForgeGlow?.(look.forge);
      r.sprite.setClassFx?.(this.classWatch.view(key, nowS));
      // (V108) บัฟตั้งโล่ของคนอื่น · ระดับภาพจาก guardDefPct
      r.sprite.setWard?.((p.guardUntil ?? 0) - this.serverNow, wardRankOf(p.guardDefPct));
      this.noteLevel(key, p.level);
    });
    for (const [key, r] of this.others) {
      if (!seen.has(key)) {
        r.sprite.destroy();
        this.others.delete(key);
        this.seenDownAt.delete(key);
        this.classWatch.forget(key);
      }
    }

    if (!mine) {
      if (this.self) {
        this.classWatch.forget(this.self.key);
        this.self.sprite.destroy();
        this.self = undefined;
        this.predictor.stop();
      }
      return;
    }
    const wireFashion=mine.fashion ?? "";
    if(this.observedFashion!==wireFashion){
      this.observedFashion=wireFashion;
      this.hud.setFashion?.(readFashion(wireFashion));
      this.self?.sprite.setGear?.(this.appearanceGear());
    }
    if (!this.self || this.self.key !== sid) {
      if (this.self) this.classWatch.forget(this.self.key);
      this.self?.sprite.destroy();
      this.self = { key: sid, sprite: this.world.createPlayer({ id: sid, isSelf: true }) };
      if (rangedTrial(mine) && !this.town) this.hud.setHelp(mine.archerTrial ? ARCHER_HELP : RANGED_HELP);
      this.self.sprite.setGear?.(this.appearanceGear());
      // (G5.91) ตัวใหม่ (ต่อใหม่ระหว่างรอคำตอบ) เริ่มจากของที่สวมจริง ไม่ค้างชุดเดิม
      this.classWatch.settle();
      this.gearHeld = false;
      this.predictor.reset(mine.x, mine.y, now);
      this.cameraZoom.centerOn(mine.x, mine.y); // (G2.25) มือถือ: ตัวเราต่ำกว่ากลางจอ
      this.followProxy.setPosition(mine.x, mine.y);
    }
    if (!this.predictor.isStarted) this.predictor.reset(mine.x, mine.y, now);

    // ย้ายแมพอยู่ (ได้ตั๋วแล้วยังไม่ถึง): ไม่ส่งคำสั่งเดิน · ถึงแล้วปุ่มที่ค้างมาไม่นับจนกว่าจะปล่อย
    // (G18.11) จอเปลี่ยนแมพยังบังอยู่ = ปุ่มที่กดตอนนี้ก็ไม่นับจนกว่าจะปล่อย
    const usable = usableMoveKeys(this.heldBlock, this.rawMoveKeys(), this.transferTo !== undefined || !!this.transferScreen?.isShown);
    const canMove = connected && this.transferTo === undefined;
    const pose = this.poseOf(sid, mine);
    this.selfPose = pose;
    this.observeDash(mine, now);
    // ปุ่ม WASD ชนะเสมอ ไม่กดปุ่มใช้ทางที่คลิกขวาไว้ (ลูกทีม ง) · ย้ายแมพอยู่/หลุด หยุดเดินตามคลิก
    if (!canMove) this.clickMove.cancel(this.transferTo !== undefined ? "transfer" : "disconnected", this.selfPos(), now);
    const keysDir = this.auto.open || document.hidden ? { x:0, y:0 } : this.stickDir() ?? inputVector(usable);
    if (keysDir.x || keysDir.y || this.rightClick || this.mapClick) this.auto.stop("กลับมาควบคุมเอง");
    // (G3.18) สั่งเดินหรือไล่ตีเองระหว่างดึงเพื่อน = เลิกดึง (AUTO และการเดินตามปาร์ตี้พักอยู่ ไม่เข้ามาตรงนี้)
    if (this.helping(now) && (keysDir.x || keysDir.y || this.rightClick || this.mapClick || this.clickMove.active || this.clickAttack.target)) this.cancelRescue();
    // (G5.19) แทงเปิดทาง: ตั้งแต่ส่งคำขอจนพุ่งถึงปลายทาง เซิร์ฟเวอร์ไม่รับคำสั่งเดิน · ตัวเราไม่เดินเอง
    const ownT = this.serverNow + this.link.rttMs() / 2;
    const thrusting = this.thrustActive(ownT, pose);
    const thrustHold = thrusting || (this.selfAttackMoveId === WARRIOR_THRUST.moveId && now >= this.selfAttackFrom && now < this.selfAttackUntil);
    // (G2.22) ไม่ได้อยู่กับเกม: ไม่เดินตามคลิก นำทาง หรือเดินต่อหลังพุ่ง จนกลับมา
    const away = !!this.awayWatch?.away && !this.auto.active;
    // (G6.186) เท้าติด: ยังส่งทิศเดิม (เซิร์ฟเวอร์เดินต่อเองเมื่อพ้น) แต่ตัวบนจอยืนรอ และการเดินตามคลิกไม่นับว่าติด
    const feetHeld = ownT < this.feetUntil;
    if (feetHeld) this.clickMove.held(now);
    const dir = canMove && !thrustHold && !away ? this.controlDir(keysDir, now, pose, mine) : { x: 0, y: 0 };
    this.world.setWalkMarkers?.(this.walkMarks.live(now));
    // (G12.21) วงระยะล่าของ AUTO: พื้นและมินิแมปใช้ค่าเดียวกัน
    const duelRing=this.social?.duel?.spar;
    this.huntRing = duelRing ? {x:duelRing.x,y:duelRing.y,r:SPAR.radius,strong:true} : this.auto.ring(this.mapId, this.selfPos(), this.cameras.main.worldView);
    this.world.setHuntRing?.(this.huntRing);
    this.creditRelease(dir, canMove && keysDir.x === 0 && keysDir.y === 0, now, delta);
    this.noteWalk(dir, keysDir, now);
    if (Number.isFinite(state.serverTime) && state.serverTime !== this.stateSeenTime) {
      this.stateSeenTime = state.serverTime;
      this.stateSeenAt = now;
    }
    if (canMove) {
      // (G12.18) ทิศใหม่ไม่ถี่กว่าจังหวะละข้อความ · หยุดส่งทันที · เน็ตค้าง (ไม่ได้สถานะเกิน 1 วินาที) ไม่ส่งทิศกองไว้
      const stale = Number.isFinite(this.stateSeenTime) && now - this.stateSeenAt > MOVE_STALE_MS;
      const msg = this.moves.next(dir, now, stale);
      if (msg) {
        this.link.sendInput(msg);
        this.serverDelay.sent({ x: msg.moveX, y: msg.moveY }, now);
      }
    }
    // (G12.18) ตัวที่ทายเดินด้วยทิศที่ส่งไปจริง (ทิศที่ยังรอส่งยังไม่เดิน) เซิร์ฟเวอร์จึงเดินแบบเดียวกัน ไม่ดึงตัวกลับ
    const stepDir = canMove ? this.moves.current : dir;
    // กติกาเดียวกับเซิร์ฟเวอร์: ล้มอยู่หรือกำลังลุกไม่เดินและไม่ตี ระหว่างฟันเดินช้าลง
    this.gate.lockUntil(lifeLockedUntil(mine, pose, GAME_RULES.getUpMs));
    const attacking = now >= this.selfAttackFrom && now < this.selfAttackUntil;
    const guardFactor = guardSpeed(this.serverNow, mine.guardUntil ?? 0, mine.paceUntil ?? 0, this.knownSkillRanks?.["warrior.guard"] ?? 0);
    const speedScale = pose.kind !== "alive" || feetHeld ? 0 : guardFactor * stepFactor(mine,this.serverNow) * wingFactor(mine,this.serverNow) * (mine.soulBinder ? soulPlayer.walkRate(this.serverNow) : 1) * (attacking ? warriorMoveFactor(this.selfAttackMoveId, GAME_RULES.attackMoveFactor, this.knownSkillRanks?.["warrior.pace"] ?? 0) : 1);
    if (thrusting && this.thrust) {
      const at = thrustPoint(this.thrust.path, ownT);
      this.predictor.reset(at.x, at.y, now);
      this.lastSelfStepAt = now;
    } else this.stepSelf(stepDir, delta, now, speedScale);

    // ทุกครั้งที่ได้สถานะชุดใหม่ เทียบตำแหน่งของเรากับที่เซิร์ฟเวอร์ยืนยัน
    if (state.serverTime !== this.lastReconcileTime || mine.x !== this.lastSelfX || mine.y !== this.lastSelfY) {
      this.lastReconcileTime = state.serverTime;
      this.lastSelfX = mine.x;
      this.lastSelfY = mine.y;
      // ดูว่าสถานะชุดนี้เทียบกับทางเดินของเราตรงไหน (logic/server-delay.ts)
      this.serverDelay.observe(mine.x, mine.y, state.serverTime, now, this.link.rttMs());
      // ช่วงพุ่ง (และผลที่ยังเดินทางกลับมา) ไม่เทียบ: ตอนเลื่อนเร็วจังหวะเริ่มต่างกันนิดเดียวก็คลาดหลายพิกเซล
      if (!this.dash.holdReconcile(now) && !(this.thrust && ownT < this.thrust.holdUntil)) {
        const w = this.serverDelay.window(delta);
        const errPx = this.predictor.reconcile(mine.x, mine.y, now, w.lagMs, w.leadMs);
        this.lastReconcile = { lagMs: w.lagMs, leadMs: w.leadMs, errPx };
      }
    }

    if ((dir.x !== 0 || dir.y !== 0) && now >= this.facingLockedUntil && pose.kind === "alive") this.selfFacing = Math.atan2(dir.y, dir.x);
    const s = this.self.sprite;
    // (G5.91) ตัวเราเพิ่งเปลี่ยนอาชีพ: หน้าตาเดิม (รวมของที่สวมเดิม) จนแสงสว่างสุดและภาพของอาชีพครบ · สลับ = onClassSwap
    const look = this.classWatch.observe(sid, jobKeyOf(mine), lookOf(mine, undefined), nowS,
      (job) => this.classBodyReady(job, this.activeGear()), (run) => this.onClassSwap(run));
    // ชุดของตัวเรามาจากกระเป๋า (ไม่ใช่สถานะ): พ้นช่วงค้างแล้วตั้งชุดที่สวมจริงครั้งเดียว ในเฟรมเดียวกับที่หน้าตาเปลี่ยน
    if (this.classWatch.holding(sid, nowS)) this.gearHeld = true;
    else if (this.gearHeld) {
      this.gearHeld = false;
      s.setGear?.(this.appearanceGear());
    }
    s.setAppearance?.(look.appearance);
    this.gate.setAssassin(!!mine.assassinTrial);
    if(mine.assassinTrial)this.gate.setRate(this.ownRate*stepFactor(mine,this.serverNow));
    else if(mine.soulBinder)this.gate.setRate(this.ownRate*soulPlayer.attackRate(this.serverNow)); // (G5.249) คมเคียวทมิฬ
    s.setSoulBinder?.(!!mine.soulBinder && !look.novice);
    s.setAssassinTrial?.(look.assassinTrial,(mine.stepUntil??0)>this.serverNow);
    s.setMageTrial?.(look.mageTrial, look.clericTrial);
    s.setStarterOutfit?.(look.starterOutfit);
    s.setNovice?.(look.novice);
    s.setRootShield?.((mine.rootShieldUntil ?? 0)-this.serverNow,mine.rootShield ?? 0);
    s.setArcherTrial?.(look.archerTrial, (mine.wingUntil ?? 0) - this.serverNow, (mine.burstUntil ?? 0) - this.serverNow, mine.burstRank);
    s.setClassFx?.(this.classWatch.view(sid, nowS));
    const arena=this.social?.duel?.spar;
    if(arena && Math.hypot(this.predictor.x-arena.x,this.predictor.y-arena.y)>SPAR.radius){
      // Stop the predicted dash at the last legal server position too.
      this.predictor.reset(mine.x,mine.y,now);
    }
    s.setPosition(this.predictor.x, this.predictor.y);
    s.setFacing(this.selfFacing);
    const duel=this.social?.duel;
    const practice=duel?.spar.fighters[duel.me];
    s.setHp(practice?.hp ?? mine.hp, practice?.maxHp ?? mine.maxHp);
    this.hud.setTownRest?.(this.town ? mine.maxHp : 0, this.town ? this.maxMp : 0); // (G4.62)
    s.setLabel(mine.name, mine.level);
    s.setGuild?.(mine.guild ?? "");
    s.setDisconnected(false);
    s.setLifePose?.(pose);
    // (G5.19 · V108) บัฟตั้งโล่ตามเซิร์ฟเวอร์ (ภาพอย่างเดียว) · ระดับภาพจาก guardDefPct ของบัฟที่มีผลจริง
    s.setForgeGlow?.(look.forge);
    s.setWard?.((mine.guardUntil ?? 0) - this.serverNow, wardRankOf(mine.guardDefPct));
    // (G16.8) ท่าเดินของโครง V99g: เดินเฉพาะเฟรมที่มีคำสั่งเดินและเดินได้ ไม่มีคำสั่ง = ท่ายืนในเฟรมนี้
    s.setWalking?.(speedScale > 0 && (stepDir.x !== 0 || stepDir.y !== 0));
    this.noteLevel(sid, mine.level);
    this.followProxy.setPosition(this.predictor.x, this.predictor.y);
  }

  /** (G5.91) Novice ที่ใกล้เปลี่ยนอาชีพ: Lv ถึงเกณฑ์ หรือเควสเลือกอาชีพเปิดอยู่ */
  private wantsJobArt(): boolean {
    const me = this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId) : undefined;
    return !!me?.novice && (me.level >= NOVICE.changeLevel || !!this.classPath?.open);
  }

  /** (G5.91) ภาพของอาชีพนี้กับของที่สวมครบ และตัวของอาชีพวาดนอกจอไว้แล้วหนึ่งครั้ง (เฟรมที่สลับชุดจึงไม่ค้าง) */
  private classBodyReady(job: JobKey, gear: ReturnType<FieldScene["activeGear"]>): boolean {
    if (!(this.world.jobArtReady?.(job, gear) ?? true)) return false;
    const me = this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId) : undefined;
    return this.firstUse?.bodyReady?.(job, { gear, starterOutfit: !!me?.starterOutfit, ...(me?.appearance ? { appearance: me.appearance } : {}) }) ?? true;
  }

  /**
   * (G5.91) เตรียมภาพของการเปลี่ยนอาชีพสดทีละชิ้น · free = ไม่มีจอโหลด ภาพของแมพครบ ไม่ได้สู้ · still = ตัวเรายืนนิ่ง
   * ก่อนยืนยัน: ตัวของอาชีพที่เปิดดูอยู่ (อาชีพเดียว) · หลังข้อความจางหมดและยืนนิ่ง: ภาพสกิลของอาชีพใหม่
   */
  private warmClassArt(free: boolean, still: boolean): void {
    const sid = this.link.sessionId;
    const me = sid ? this.link.state?.players?.get(sid) : undefined;
    const run = !!sid && !!this.classWatch.run(sid);
    const looking = this.classPathPage?.looking ?? this.novicePanel?.looking;
    if (free && looking && me?.novice && !run) this.classBodyReady(looking, classGear(looking, this.activeGear()));
    this.firstUse?.quietSkills?.(this.liveClass, free && still && !!this.liveClass && !run && !this.classTitle?.visible);
  }

  /** (G5.91) ขอเปลี่ยนอาชีพ (ทั้งสองหน้าต่าง): กระเป๋าใหม่ถึงก่อนสถานะอาชีพ ชุดบนตัวจึงค้างตั้งแต่ส่ง */
  private sendClassChange(jobId: import("@upclass/shared/data/novice.ts").FirstClass): boolean {
    const sent = this.link.sendChangeJob?.({ requestId: this.newRequestId(), jobId }) ?? false;
    if (sent) this.classWatch.ask(performance.now() / 1000);
    return sent;
  }

  /**
   * (G5.91) แสงสว่างสุดของตัวเรา: เสียงเลเวลอัป · ข้อความใหญ่กลางจอ (ชุดและอาวุธใหม่ตั้งใน syncPlayers เฟรมเดียวกัน)
   * คำช่วยของ HUD ตามอาชีพใหม่ (เดิมตั้งครั้งเดียวตอนสร้างตัว) · ส่วนอื่น (แถบสกิล หน้าสกิล หน้า C ภาพ HUD) อ่านสถานะ/growth สดอยู่แล้ว
   */
  private onClassSwap(run: ClassRun<ClassLook>): void {
    this.classWatch.settle();
    this.liveClass = run.to;
    this.world.playSound?.("levelUp");
    const path = classPaths({ warrior: WARRIOR_PATH, archer: ARCHER_PATH, mage: MAGE_PATH, assassin:ASSASSIN_PATH,cleric:CLERIC_PATH }).find((c) => c.id === run.to);
    if (path) this.classTitle?.show(run.to, path.name, path.english, performance.now() / 1000);
    if (!this.town) {
      const help = run.to === "archer" ? ARCHER_HELP : run.to === "mage" ? RANGED_HELP : TH.help;
      this.hud.setHelp(this.link.isFake ? `${help}\n${TH.helpFake}` : help);
    }
  }

  /** เลเวลในสถานะเซิร์ฟเวอร์เพิ่มขึ้น: เล่นแสงเลเวลอัป (ครั้งแรกที่เห็นไม่เล่น) */
  private noteLevel(key: string, level: number): void {
    const before = this.levels.get(key);
    this.levels.set(key, level);
    if (before !== undefined && level > before) this.world.playLevelUp?.(key);
  }

  private syncMonsters(state: FieldStateLike, now: number): void {
    const seen = this.seenKeys;
    seen.clear();
    state.monsters.forEach((m, key) => {
      seen.add(key);
      let r = this.monsters.get(key);
      if (!r) {
        r = this.newRemote(this.world.createMonster({ id: key, typeId: m.typeId }), m.x, m.y, now);
        this.monsters.set(key, r);
      } else {
        this.feedRemote(r, m.x, m.y, now);
      }
      this.placeRemote(r, now);
      r.sprite.setPosition(r.rx, r.ry);
      r.sprite.setFacing(m.facing);
      r.sprite.setLevel?.(m.level);
      r.sprite.setHp(m.hp, m.maxHp);
      r.sprite.setMode(m.mode);
      r.sprite.setTaunted?.((m.tauntUntil ?? 0) > this.serverNow);
      // (G6.10) โล่และสตันจากสถานะห้อง · สตัน = ท่าที่ง้างอยู่ถูกยกเลิก (ห้องไม่ส่งฮิตตามมา) ลบวงเตือน
      r.sprite.setShield?.(m.shield ?? 0, m.shieldMax ?? 0);
      const stunLeft = (m.stunUntil ?? 0) - this.serverNow;
      r.sprite.setRoot?.((m.rootUntil ?? 0)-this.serverNow);
      r.sprite.setStun?.(stunLeft > 0 ? stunLeft : 0);
      if (m.mode === "stunned") this.cancelTelegraphsOf(key);
    });
    for (const [key, r] of this.monsters) {
      if (!seen.has(key)) {
        r.sprite.destroy();
        this.monsters.delete(key);
        if (this.targetedId === key) this.targetedId = undefined;
      }
    }
  }

  private huntRing: ReturnType<AutoControl["ring"]>;

  private syncDrops(state: FieldStateLike, serverNow: number, now: number, connected: boolean): void {
    const player = this.myView(state);
    const myId = player?.id || undefined;
    const partyId = this.party.partyId();
    const canCollect = connected && myId && player && player.hp > 0 && !player.disconnected &&
      !this.town && !this.transferTo && !this.naming?.open && !this.auto.active && !this.auto.open;
    const eligible: Array<{ id: string; x: number; y: number }> = [];
    const seen = this.seenKeys;
    seen.clear();
    state.drops.forEach((d, key) => {
      // (G11.3) ของ "ใครของมัน" ของเพื่อน ไม่แสดงบนจอเรา
      if (dropHidden(d, myId)) return;
      seen.add(key);
      let sprite = this.drops.get(key);
      if (!sprite) {
        sprite = this.world.createDrop({ ...(d.grade && {grade:d.grade}), id: key, itemTypeId: d.itemTypeId, qty: d.qty });
        this.drops.set(key, sprite);
      }
      sprite.setPosition(d.x, d.y);
      const claim = dropClaim(d, myId, serverNow, partyId);
      sprite.setClaim(claim);
      sprite.setLeft?.(d.expiresAt ? d.expiresAt - serverNow : undefined);
      const pending = !!this.pendingPickups.find(p => p.dropId === key);
      sprite.setInRange(pending);
      if (canCollect && !pending && claim !== "other" && !this.claimedDrops.has(key)) {
        eligible.push({ id: key, x: d.x, y: d.y });
      }
    });
    // Use the room's feet position even when local movement prediction is ahead.
    this.pickupCandidate = canCollect ? this.walkPickup.next(now, player, eligible) : undefined;
    if (this.pickupCandidate) this.tryPickup(now, this.pickupCandidate);
    for (const [key, sprite] of this.drops) {
      if (!seen.has(key)) {
        sprite.destroy();
        this.drops.delete(key);
      }
    }
  }

  /** (G6.10) ท่ามอนที่ยังไม่ถึงจังหวะโดนของมอนตัวนี้ถูกยกเลิก (โล่แตก/สตัน): ลบวงเตือนทันที ไม่ค้างจนหมดเวลา */
  private cancelTelegraphsOf(actorId: string): void {
    for (const [id, t] of this.telegraphs) {
      if (t.hostile && t.actorId === actorId && this.serverNow < t.resolvesAt) {
        t.handle.destroy();
        this.telegraphs.delete(id);
      }
    }
  }

  private updateTelegraphs(serverNow: number, now: number): void {
    for (const [id, t] of this.telegraphs) {
      t.handle.setProgress(telegraphProgress(serverNow, t.startedAt, t.resolvesAt));
      if (serverNow > t.resolvesAt + TUNING.telegraphLingerMs || now > t.dieAtLocal) {
        t.handle.destroy();
        this.telegraphs.delete(id);
      }
    }
  }

  // ---------- ปุ่ม → คำขอ ----------

  /**
   * (ลูกทีม ง เฟส 2) อ่านเลข 1–8 ครั้งเดียวต่อเฟรม (G2.12 เลิกปุ่ม Q) · ยาใช้ทันที (ร้านยารอบ 2: ในเมืองบอกว่าใช้ได้ในทุ่ง)
   * คืนสกิลที่กด (ฉากส่งทางเดียวกับ Q ในทุ่ง · ในเมืองไม่ทำอะไรเหมือน Q เดิม) · ช่องว่างไม่ทำอะไร
   */
  private readHotbarKeys(): string | undefined {
    let skill: string | undefined;
    // (G11.99) ก่อนเริ่มและหลังได้ผลประลอง: กดสกิลแล้วไม่ส่ง บอกเหตุผลแทน · ยายังใช้ทางเดิม
    const held = this.duelHeld;
    const press = (key: string) => {
      const e = this.potions.slots.entry(key);
      if (e?.kind === "item") this.potions.useSlot(key);
      else if (e?.kind === "skill" && !this.peaceful) skill ??= this.hotbar.usableSkillAt(key);
    };
    for (const pressed of this.keyTaps.takeAll(HOTBAR_TAPS)) {
      const tap = pressed.startsWith(SLOT_TAP) ? pressed.slice(SLOT_TAP.length) : this.potions.slots.slotOfKey(pressed as BarKey);
      if (held && this.potions.slots.entry(tap)?.kind === "skill") {
        this.hud.notice(held, "info");
        continue;
      }
      if (this.rangedPlayer()?.archerTrial) {
        const id = this.hotbar.usableSkillAt(tap);
        if (id) this.queueArcher(id);
        else if (this.potions.slots.entry(tap)?.kind==="item") this.potions.useSlot(tap);
        continue;
      }
      // (G15.89) Soul Binder ใช้แถบกลางเหมือนทุกอาชีพ: ช่องที่เป็นยาตกไปทางเดิมด้านล่าง
      const soul = this.hotbar.skillAt(tap);
      if (isSoulSkill(soul)) {
        this.pressSoul(soul);
        continue;
      }
      const mageSlot=this.isMage541() ? this.hotbar.skillAt(tap) : undefined;
      const spellClass=classOfSkill(mageSlot);
      if (mageSlot && (spellClass==="mage" || spellClass==="cleric") && !this.naming?.open && !this.hud.windowOpen?.()
        && !document.activeElement?.closest("input,textarea,select,[contenteditable]") && !document.querySelector("dialog[open]")) {
        this.hud.notice(this.pressMage541(mageSlot),"info");
        continue;
      }
      if (this.isRanged() && tap === Q_SLOT_KEY && this.hotbar.skillAt(Q_SLOT_KEY)) {
        this.rangedNearest = true;
        continue;
      }
      press(tap);
    }
    // (G2.12) สกิล Novice บนแถบ: พักหายใจลึกไม่มีท่า ส่งทางแยก · ฟันฉับ/โล่ผลัก ส่งและเล่นเป็นท่าเดิม (ดาบกวาด/กระแทกโล่)
    if (skill === NOVICE_BREATH) {
      this.castBreath();
      return undefined;
    }
    return skill === undefined ? undefined : skillMoveOf(skill);
  }

  /** (G2.12) พักหายใจลึกพร้อมอีกครั้ง (เวลาเซิร์ฟเวอร์) · ตั้งจากผลท่าของเรา */
  private breathReadyAt = 0;
  /** (G2.12) ผังสกิลจากเซิร์ฟเวอร์ (growth.skillTree) · "novice" = มานาของฟันฉับ/โล่ผลักตามตาราง Novice */
  private skillTree: string | undefined;

  /**
   * (G2.12 แชมป์ 25 ธ.ค.) พักหายใจลึก: สกิล Novice ที่ไม่มีท่า ส่ง C2S.attack kind "skill" skillId "novice.breath"
   * เซิร์ฟเวอร์ทีม H ฟื้นเลือดทันทีแล้วตอบ S2C.action moveId "novice.breath" พร้อม healed · ปฏิเสธ (HP เต็ม คูลดาวน์ มานา) ขึ้นข้อความทางเดิม
   * ในเมือง ล้มอยู่ ยังไม่ต่อ คูลดาวน์ มานาไม่พอ: ไม่ส่ง (บอกหรือเสียงทำไม่ได้)
   */
  private castBreath(): void {
    const me = this.selfPos();
    if (this.peaceful || this.duelHeld || !me) return;
    if (this.link.status !== "connected" || this.transferTo !== undefined) return void this.hud.notice(TH.notConnected, "warn");
    if (this.selfPose.kind !== "alive") return void (this.selfPose.kind === "down" && this.hud.notice(rejectText("dead"), "warn"));
    if (this.breathReadyAt - this.serverNow > SKILL_DENY_MS) return void this.uiSound("deny");
    if (this.knownMp !== undefined && this.knownMp < skillMpOf(NOVICE_BREATH, this.knownSkillRanks)) return void this.hud.notice(rejectText(REJECT_NO_MP), "warn");
    this.link.sendAttack({ requestId: this.newRequestId(), kind: "skill", skillId: NOVICE_BREATH, aimX: Math.round(me.x), aimY: Math.round(me.y) });
  }

  /** (G4.50) มานาของสกิลอาชีพที่ระดับปัจจุบัน ตัวเดียวกับที่เซิร์ฟเวอร์หัก */
  private mpFor(id: string): number {
    return skillMpOf(id, this.knownSkillRanks);
  }

  /** หน้าคูลดาวน์ของสกิลบนแถบลัด · (G5.19) คูลดาวน์แยกท่าตามที่เซิร์ฟเวอร์ยืนยัน */
  private skillCooldownFace(skillId: string): CooldownFace {
    const mageMove=trialMageAttack(skillId)?.move;
    if(mageMove) return cooldownFace((this.mage541Ready.get(trialMageCooldownId(skillId)) ?? 0)-this.serverNow,mageMove.cooldownMs);
    // (G5.128) เวท Cleric: คูลดาวน์นับจากท่าที่เซิร์ฟเวอร์ยืนยัน ลดตามระดับระฆังศักดิ์สิทธิ์
    if (classOfSkill(skillId) === "cleric") return cooldownFace((this.clericReady.get(skillId) ?? 0) - this.serverNow, skillCooldownMs(skillId, this.knownSkillRanks));
    if (isSoulSkill(skillId)) return cooldownFace(soulPlayer.readyAt(skillId) - this.serverNow, skillCooldownMs(skillId, this.knownSkillRanks));
    if (skillId===ROOTS.id) return cooldownFace(Math.min(ROOT_GUARD.cooldownMs,(this.rangedPlayer()?.rootsReadyAt ?? 0)-this.serverNow),ROOT_GUARD.cooldownMs);
    if (skillId===BURST.id) return cooldownFace(Math.min(FIRE_BURST.cooldownMs,(this.rangedPlayer()?.burstReadyAt ?? 0)-this.serverNow),FIRE_BURST.cooldownMs);
    if (skillId===WING.id) return cooldownFace(Math.min(WING_TIME.cooldownMs,(this.rangedPlayer()?.wingReadyAt ?? 0)-this.serverNow),WING_TIME.cooldownMs);
    if (skillId===TEMPEST.id) return cooldownFace(this.tempestReady-this.serverNow,ARCHER_TEMPEST.cooldownMs);
    if (skillId===THORNS.id) return cooldownFace(this.thornReady-this.serverNow,ARCHER_THORNS.cooldownMs);
    if (skillId===PIERCE.id) return cooldownFace(this.pierceReady-this.serverNow,ARCHER_PIERCE.cooldownMs);
    if (skillId===RAIN.id) return cooldownFace(this.rainReady-this.serverNow,ARCHER_RAIN.cooldownMs);
    if (skillId===BRAND.id) return cooldownFace(this.brandReady-this.serverNow,ARCHER_BRAND.cooldownMs);
    if (skillId===VOLLEY.id) return cooldownFace(this.volleyReadyAt-this.serverNow,ARCHER_VOLLEY.cooldownMs);
    if (skillId===SEED.id) return cooldownFace(this.selfAttackUntil-performance.now(),this.rangedPeriod);
    // (G2.12) สกิล Novice: พักหายใจลึกจากผลท่าของเรา · ฟันฉับ/โล่ผลัก ใช้คูลดาวน์ของท่าเดิมที่เซิร์ฟเวอร์ยืนยัน
    if (skillId === NOVICE_BREATH) return cooldownFace(this.breathReadyAt - this.serverNow, NOVICE_SKILL_BOOK.get(NOVICE_BREATH)?.cooldownMs ?? 0);
    const moveId = skillMoveOf(skillId);
    if (!isSkillMove(moveId)) return cooldownFace(0, 0);
    return cooldownFace(this.gate.skillReadyAtServer(moveId) - this.serverNow, getMove(moveId)?.cooldownMs ?? 0);
  }

  private thornReady = 0;
  private thornQueuedUntil = 0;
  private seedQueuedUntil = 0;
  private rainQueuedUntil = 0;
  private rainReady = 0;
  private brandQueuedUntil = 0;
  private brandReady = 0;
  private volleyQueuedUntil = 0;
  /** (G5.109) เวลาเซิร์ฟเวอร์ที่สามศรไล่เงายิงได้อีก */
  private volleyReadyAt = 0;
  private pierceQueuedUntil = 0;
  private pierceReady = 0;
  private tempestQueuedUntil = 0;
  private tempestReady = 0;
  private volleySuppressed = false;
  private rangedPeriod: number = ARCHER_BASIC.durationMs;
  private holdingArcher(id:string) {
    const { slots } = this.potions;
    const at = (slot: string) => { const e = slots.entry(slot); return e?.kind === "skill" && e.id === id; };
    return [...this.touchHeld].some(at) || HOTBAR_KEY_NAMES.some(([name,n])=>this.keys[name].isDown && at(slots.slotOfKey(n)));
  }

  /** auto = AUTO ร่ายบัฟ (ใช้ได้แม้หน้าต่างเปิด) · คืน true เมื่อส่งบัฟหรือต่อคิวท่ายิงแล้ว */
  private queueArcher(id:string, auto = false): boolean {
    if (this.peaceful || this.duelHeld || (!auto && (this.hud.windowOpen?.() || document.hidden))) return false;
    const skill = ARCHER_SKILL_BOOK.get(id);
    if (!skill || skill.kind === "passive" || !this.knownSkillRanks?.[id]) return false;
    if (id === WING.id || id === BURST.id || id === ROOTS.id) {
      const me = this.rangedPlayer();
      if (!me?.archerTrial || me.hp <= 0 || (me.dashUntil ?? 0) > this.serverNow) return false;
      if (((id===ROOTS.id ? me.rootsReadyAt : id===BURST.id ? me.burstReadyAt : me.wingReadyAt) ?? 0) > this.serverNow) return false;
      if ((this.knownMp ?? 0) < this.mpFor(id)) { this.hud.notice("มานาไม่พอสำหรับ"+skill.name, "info"); return false; }
      return this.link.sendAttack({kind:"skill",skillId:id,requestId:this.newRequestId(),aimX:0,aimY:0});
    }
    if (id === THORNS.id && this.serverNow + GAME_RULES.inputBufferMs < this.thornReady) return false;
    if (id === RAIN.id && this.serverNow + GAME_RULES.inputBufferMs < this.rainReady) return false;
    if (id === BRAND.id && this.serverNow + GAME_RULES.inputBufferMs < this.brandReady) return false;
    // A fresh down event (or a slot click) ends the suppression of keys held during Esc.
    this.volleySuppressed = false;
    const now = performance.now();
    if (id === TEMPEST.id) {
      if (this.serverNow < this.tempestReady) return false;
      if ((this.knownMp ?? 0) < this.mpFor(id)) { this.hud.notice("มานาไม่พอสำหรับศรพายุเวหา", "info"); return false; }
    }
    this.tempestQueuedUntil = id === TEMPEST.id ? now + 850 : 0;
    this.pierceQueuedUntil = id === PIERCE.id ? now + ARCHER_PIERCE.cooldownMs + 100 : 0;
    // A basic shot may already be in flight when Brand lands. Allow one
    // recovery period before the tap expires, even if the next frame is late.
    // A new selection, Esc or loss of lock still clears the pending fire skill.
    const recovery = this.rangedRequest || this.serverNow < this.rangedReady ? ARCHER_BASIC.durationMs : 0;
    this.thornQueuedUntil = id === THORNS.id ? now + recovery + 850 : 0;
    this.seedQueuedUntil = id === SEED.id ? now + recovery + 850 : 0;
    this.rainQueuedUntil = id === RAIN.id ? now + recovery + 850 : 0;
    this.brandQueuedUntil = id === BRAND.id ? now + recovery + 850 : 0;
    // (G5.109) แตะระหว่างคูลดาวน์: ยิงปกติต่อ แล้วสามศรออกเองเมื่อพร้อม
    this.volleyQueuedUntil = id === VOLLEY.id ? volleyTapUntil(now, this.serverNow, this.volleyReadyAt, ARCHER_BASIC.durationMs) : 0;
    return true;
  }
  private rangedLock?: string;
  private rangedReady = 0;
  private rangedRequest?: string;
  private retiredArcherRequest?: string;
  private rangedNearest = false;
  private rangedNoticeAt = 0;

  private rangedPlayer() {
    const sid = this.link.sessionId;
    return sid && !this.peaceful ? this.link.state?.players?.get(sid) : undefined;
  }

  private appearanceGear() {
    const state=this.link.state;
    const me=state?.players && this.myView(state);
    return fashionGear(this.activeGear(),readFashion(me?.fashion),equipmentClassOf(me??{}));
  }

  private activeGear() {
    const state = this.link.state;
    const me = state?.players && this.myView(state);
    const role = me ? equipmentClassOf(me) : undefined;
    return gearOfEquipped(this.equipped.filter(e => role
      ? activeEquipment(e.slot, e.itemTypeId, role)
      : e.slot !== "left-hand" && e.slot !== "right-hand"));
  }

  private isRanged(): boolean { return rangedTrial(this.rangedPlayer()); }

  private releaseRanged(): void {
    PathUI.stop();
    if (this.rangedLock) {
      // (G5.128) เวท Cleric ที่ร่ายอยู่ไม่ผูกกับเป้าที่ล็อก: ปล่อยล็อก (AUTO เปลี่ยนเป้า เดินเก็บของ) ไม่ยกเลิกฮีล โล่ หรือเวทที่จ่ายมานาแล้ว
      if (performance.now() >= this.clericCastUntil) {
        this.link.cancelMage?.();
        if (this.self) this.world.cancelRanged?.(this.self.key);
      }
      this.monsters.get(this.rangedLock)?.sprite.setTargeted(false);
      this.targetedId = undefined;
    }
    // A canceled buffer gets no action confirmation. Discard its network timeout,
    // retaining the recovery of the last confirmed shot when immediately relocking.
    if (this.rangedRequest && this.rangedPlayer()?.archerTrial) {
      this.rangedReady = this.serverNow + Math.max(0, this.selfAttackUntil - performance.now());
    }
    this.rangedLock = undefined;
    this.thornQueuedUntil = this.seedQueuedUntil = this.rainQueuedUntil = this.brandQueuedUntil = this.tempestQueuedUntil = this.volleyQueuedUntil = this.pierceQueuedUntil = 0;
    this.rangedRequest = undefined;
    this.rangedNearest = false;
  }

  private mage541Choice = "mage541.fire.1";
  private mageSkillPoints=0;
  private mageSkillReset=false;
  /** (G4.8) รีเซ็ตแต้มสกิลตอนนี้ต้องใช้ตั๋ว (S2C.growth.skillResetNeedsTicket) */
  private resetNeedsTicket=false;

  /** (G4.8) ตั๋วคืนวิชาในกระเป๋า */
  private resetTickets(): number {
    let n = 0;
    for (const s of this.bag.values()) if (isSkillResetCard(s.itemTypeId)) n += s.qty;
    return n;
  }
  /** (G4.8 G4.41) สิ่งที่ปุ่มรีเซ็ตแต้มต้องรู้ก่อนกด */
  private resetInfo() {
    const me = this.selfPos();
    return { pending: this.growthReq.learnBusy, canSend: this.growthReq.canReset, tickets: this.resetTickets(), atTrainer: !!me && atClassTrainer(this.mapId, me) };
  }
  /** (G4.41) รีเซ็ตแต้มสกิลได้ที่ครูนาเดียเท่านั้น: พาไปหา */
  private goReset(): void {
    if (!this.classPath) return;
    this.hud.notice(TH.skills.resetPoints.going, "info");
    this.classPath.goTo();
  }
  /** (G4.47) ทางรีเซ็ตเดียวกันสำหรับผังที่อยู่นอก HUD (playtest/cleric-light.ts) */
  readonly skillReset: ArcherResetDeps = { info: () => this.resetInfo(), send: () => this.growthReq.requestReset(), go: () => this.goReset() };
  /** (G15.72) ยืนยันอัปสกิลจากผังที่อยู่นอก HUD (playtest/cleric-light.ts) ทางเดียวกับทุกอาชีพ · false = ไม่ได้ส่ง */
  readonly sendSkills = (ranks: Record<string, number>): boolean => this.growthReq.requestLearn(ranks);
  /** (G15.72) ผลอัปสกิลของผังที่ฉากเปิดเอง (Mage Cleric) · ผังใน HUD รู้จาก growthOutcome */
  private showLearnResult(ok: boolean, text: string): void {
    this.mage541Window?.outcome(ok, text);
    this.events.emit("cleric:learned", ok, text);
  }
  /** (G4.8 G4.47) ผลรีเซ็ตของผังที่ฉากเปิดเอง (Mage Cleric) · ผังใน HUD รู้จาก growthOutcome */
  private showResetResult(text: string): void {
    this.mage541Window?.resetOutcome(text);
    this.events.emit("cleric:reset", text);
  }
  /** (G4.41) ปุ่มในหน้าคุยของครูนาเดีย: เปิดผังสกิลของอาชีพนี้พร้อมกล่องถามรีเซ็ต */
  private openSkillReset(): void {
    this.hud.openSkillReset?.();
    const me = this.link.state?.players?.get(this.link.sessionId);
    const board = skillBoardOf(me && equipmentClassOf(me));
    if (board === "cleric") return void this.events.emit("cleric:skills", true);
    if (board !== "mage") return;
    if (!this.mageWindowOpen) this.openMage541();
    this.mage541Window?.askReset();
  }
  private mage541Window?: ReturnType<typeof mage541Picker>;
  private mage541Request?: string;
  /** (G5.112) เวทที่กำลังร่ายสั่งจากปุ่มในหน้าต่าง: เริ่มร่ายแล้วซ่อนหน้าต่าง (กดจากแถบลัดหรือ AUTO ไม่ซ่อน) */
  private mageWindowCast = false;
  /** (G5.112) หน้าต่างที่ซ่อนอยู่ไม่นับว่าเปิด */
  private get mageWindowOpen(): boolean {
    return !!this.mage541Window && !this.mage541Window.panel.hidden;
  }
  /** (G2.18) สกิลที่กดระหว่างท่าเดิม และมอนที่คลิกไว้ก่อนร่าย */
  private readonly mageQueue = new SkillQueue();
  private mageResume: string | undefined;
  /** (G6.85) ส่งหรือร่ายสกิลของ Archer/Mage ค้างถึงเวลานี้ (เวลาเครื่อง) · AUTO ไม่ถอยก่อนพ้นเวลานี้ */
  private skillBusyUntil = 0;
  private mage541Action?: string;

  private isMage541(): boolean {
    return !!this.rangedPlayer()?.mageTrial;
  }

  /** (G5.92) เป็น Mage หรือไม่ นับในเมืองด้วย (isMage541 ใช้กับการร่าย จึงจริงเฉพาะในทุ่ง) */
  private isMageClass(): boolean {
    return !!this.link.state?.players?.get(this.link.sessionId)?.mageTrial;
  }

  private closeMage541(): void {
    this.mage541Window?.destroy();
    this.mage541Window=undefined;
  }

  private toggleMage541(): void {
    // (G5.128) Cleric มีผังสกิลของตัวเอง (playtest/cleric-light.ts เปิดให้)
    if (this.lastGrowth?.jobId === "cleric") return void this.events.emit("cleric:skills");
    this.openMage541();
  }

  private openMage541(): void {
    if (this.mage541Window?.panel.hidden) {this.mage541Window.panel.hidden=false;return;}
    if (this.mage541Window) return this.closeMage541();
    // (G5.92) ในเมืองเปิดลงแต้มและจัดแถบลัดได้ · การร่ายยังเฉพาะในทุ่ง (canCast) · (G3.12) และใกล้หุ่นวัดดาเมจ
    if (!this.isMageClass()) return;
    if (!this.peaceful) this.releaseRanged();
    this.mage541Window=mage541Picker({
      career:{
        player:()=>{const me=this.link.state?.players?.get(this.link.sessionId);return me?{name:me.name,level:me.level}:undefined;},
        growth:()=>this.lastGrowth,
      },
      canCast:!this.peaceful,
      cast:id=>this.pressMage541(id,true),
      beginSkillDrag:(id,event)=>this.hud.beginSkillDrag?.(id,event),
      learn:ranks=>this.growthReq.requestLearn(ranks),
      close:()=>this.closeMage541(),
      selected:this.mage541Choice,
      ranks:this.knownSkillRanks ?? {},
      points:this.mageSkillPoints,
      needsTicket:this.resetNeedsTicket,
      resetSkills:()=>this.growthReq.requestReset(),
      resetInfo:()=>this.resetInfo(),
      goReset:()=>this.goReset(),
    });
  }

  /** ท่าเดิมจบแล้ว (หรือเหลือไม่ถึงช่วงที่เซิร์ฟเวอร์รับล่วงหน้า) */
  private mageFree(): boolean { return this.serverNow+80>=this.rangedReady; }

  /** (G2.18) ผู้เล่นกดสกิล Mage เอง: ท่าเดิมยังไม่จบ = จำไว้ แล้วร่ายต่อให้ทันที (เดิมปุ่มที่กดระหว่างตีปกติหายไป) */
  private pressMage541(id:string, fromWindow=false): string {
    const said=this.castSpell(id);
    this.mageWindowCast=fromWindow && (said===MAGE_CASTING || said===MAGE_BUSY);
    if (said!==MAGE_BUSY) {
      this.mageQueue.clear();
      return said;
    }
    this.mageQueue.hold(id,performance.now(),this.rangedReady-this.serverNow);
    return "จบท่านี้แล้วร่ายต่อทันที";
  }

  /** (G2.18) ทุกเฟรมก่อนตีปกติ: ร่ายสกิลที่จำไว้เมื่อท่าเดิมจบ */
  private runMageQueue(): void {
    if (this.duelHeld || this.selfPose.kind!=="alive" || !this.isMage541()) return this.mageQueue.clear();
    const id=this.mageQueue.take(performance.now(),()=>this.mageFree());
    if (id) this.hud.notice(this.castSpell(id),"info");
  }

  /** (G5.128) ร่ายเวทของสกิลนี้ตามอาชีพเจ้าของ · ally = ผู้รับฮีลหรือโล่ (รหัสห้อง) "" = ตัวเอง ไม่ใส่ = ที่ผู้เล่นเลือกไว้ */
  private castSpell(id: string, ally?: string): string {
    if (this.duelHeld) return this.duelHeld;
    return classOfSkill(id) === "cleric" ? this.castCleric(id, ally) : this.castMage541(id);
  }

  /** (G5.128) เวท Cleric ที่ส่งไปแล้ว รอเซิร์ฟเวอร์ยืนยัน */
  private clericRequest: { requestId: string; skillId: string } | undefined;
  private readonly clericReady = new Map<string, number>();
  /** กำลังร่ายถึงเวลานี้ (เวลาเครื่อง) */
  private clericCastUntil = 0;
  /** คนที่เลือกรับพรแห่งวารี (ไม่เลือก = คนที่เจ็บที่สุด) มอนที่ติดตราแสง และผังสกิลเปิดอยู่ไหม (playtest/cleric-light.ts ตั้งให้) */
  clericFriend: string | undefined;
  clericMarks: ReadonlyMap<string, number> | undefined;
  clericBoardOpen = false;

  /**
   * (G5.128 เจ้าของสั่ง 30 ธ.ค. 2026) เวท Cleric จากแถบลัดและ AUTO · ตอบ MAGE_CASTING เมื่อส่งแล้ว นอกนั้น = เหตุผลที่ใช้ไม่ได้
   * ท่าโจมตีต้องมีมอนในระยะ · พรแห่งวารีเลือกเพื่อนในปาร์ตี้ได้ · มหาธาราและวิหารอยู่รอบตัวเรา · เซิร์ฟเวอร์ตัดสินทุกอย่างซ้ำ
   */
  private castCleric(id: string, ally: string | undefined = this.clericFriend): string {
    const def = skillOf(id);
    if (!def || def.kind === "passive") return "สกิลติดตัวทำงานอัตโนมัติ";
    // (G11.97) ในประลองใช้ได้ทุกท่า ทั้งในทุ่งและในเมือง · รักษาและโล่ลงตัวเองเท่านั้น
    const duel = !!this.rivalId;
    // (G10.92) ท่าโจมตีใช้กับหุ่นวัดดาเมจในเมืองได้เหมือนทุกอาชีพ (เควสพลังแห่งอาชีพ) · ท่ารักษาและโล่ใช้ในทุ่ง
    if (this.town && !duel && (!this.atDummy || clericSupports.includes(clericKeyOf(id)))) return clericSupports.includes(clericKeyOf(id)) ? "ท่ารักษาและโล่ใช้ได้ในทุ่งล่าเท่านั้น" : "ใช้เวทโจมตีได้ในทุ่งล่า หรือใกล้หุ่นวัดดาเมจในเมือง";
    if (!this.knownSkillRanks?.[id]) return "ต้องเรียนสกิลนี้ก่อน";
    const me = this.selfPos();
    if (!me || !this.isMage541() || this.selfPose.kind !== "alive" || this.link.status !== "connected" || this.transferTo) return "ยังร่ายเวทไม่ได้ในตอนนี้";
    if (this.serverNow < (this.clericReady.get(id) ?? 0)) return "สกิลยังติดคูลดาวน์";
    if (this.knownMp !== undefined && this.knownMp < this.mpFor(id)) return "มานาไม่พอ";
    if (!this.mageFree()) return MAGE_BUSY;
    const gear: Partial<Record<string, string>> = this.activeGear();
    if (!handsAllowCast(this.rangedPlayer() ?? {}, { get: (slot) => gear[slot] })) return "อาวุธในมือใช้ร่ายเวทไม่ได้";
    const key = clericKeyOf(id);
    let targetId: string | undefined;
    let aim: Vec2 = me;
    if (clericSupports.includes(key)) {
      // (G5.209) โล่ วิหาร และมหาธาราถึงทั้งปาร์ตี้เอง · พรแห่งวารีที่ไม่ได้เลือกใคร เซิร์ฟเวอร์ให้คนที่เจ็บที่สุด
      const friend = ally && !duel && key === "blessing" ? this.link.state?.players?.get(ally) : undefined;
      if (friend && friend.hp > 0) {
        if (Math.hypot(friend.x - me.x, friend.y - me.y) > BLESSING_REACH || !this.shotClear(me, friend)) return `${friend.name} อยู่ไกลเกินไปหรือมีสิ่งกีดขวาง`;
        targetId = ally;
        aim = friend;
      }
    } else {
      const candidates = [...this.targetCandidates()].filter((t) => t.alive && Math.hypot(t.x - me.x, t.y - me.y) <= MAGE_RANGE);
      const marked = key === "verdict" || key === "sun" ? candidates.find((t) => this.clericMarks?.has(t.id))?.id : undefined;
      const { target, nearest } = shotTarget(me, candidates, MAGE_RANGE, (t) => this.shotClear(me, t), this.bossApart, this.rangedLock ?? this.clickAttack.target ?? marked);
      if (!nearest) return duel ? RIVAL_FAR : "ไม่พบมอนสเตอร์ในระยะร่าย";
      if (!target) return SHOT_BLOCKED;
      targetId = target.id;
      aim = target;
    }
    if (targetId) this.selfFacing = Math.atan2(aim.y - me.y, aim.x - me.x);
    // ร่ายจบแล้วกลับไปตีมอนที่คลิกไว้ต่อ แบบเดียวกับ Mage (G2.18)
    this.mageResume = this.clickAttack.target;
    this.releaseRanged();
    const requestId = this.newRequestId();
    if (!this.link.sendAttack({ kind: "skill", skillId: id, requestId, aimX: Math.round(aim.x), aimY: Math.round(aim.y), ...(targetId ? { targetId } : {}) })) return "ส่งคำสั่งไม่สำเร็จ";
    this.clericRequest = { requestId, skillId: id };
    this.rangedRequest = requestId;
    this.rangedReady = this.serverNow + 1300;
    this.skillBusyUntil = this.clericCastUntil = performance.now() + 1300;
    this.stopMapWalk(performance.now());
    return MAGE_CASTING;
  }

  private castMage541(id:string): string {
    const def=MAGE_SKILL_BOOK.get(id);
    const rank=def ? this.knownSkillRanks?.[id] ?? def.startRank : 0;
    if (!this.isMage541()) return "ใช้เวทนี้ได้เฉพาะ Mage ในทุ่งล่า หรือใกล้หุ่นวัดดาเมจในเมือง";
    if (!rank) return "ต้องเรียนสกิลนี้ก่อน";
    const skill=trialMageAttack(id,rank);
    if (!skill) return "สกิลติดตัวทำงานอัตโนมัติ";
    this.mage541Choice=id;
    const me=this.selfPos();
    if (!me || this.selfPose.kind!=="alive" || this.link.status!=="connected" || this.transferTo) return "ยังร่ายเวทไม่ได้ในตอนนี้";
    if (this.serverNow < (this.mage541Ready.get(trialMageCooldownId(id)) ?? 0)) return "สกิลยังติดคูลดาวน์";
    if (this.knownMp !== undefined && this.knownMp < this.mpFor(id)) return "มานาไม่พอ";
    if (!this.mageFree()) return MAGE_BUSY;
    let targetId: string | undefined;
    let aim=me;
    const meView=this.rangedPlayer();
    const gear: Partial<Record<string,string>>=this.activeGear();
    if (!handsAllowCast(meView ?? {},{get:slot=>gear[slot]})) return "อาวุธในมือใช้ร่ายเวทไม่ได้";
    if (skill.move.targeting!=="self") {
      // (G5.113) ตัวที่ล็อกหรือคลิกไว้ก่อน แล้วใกล้สุดที่ไม่มีของบัง · ถูกบังทุกตัว = บอกทันที ไม่ส่ง ไม่ล็อกการตี
      const {target,nearest}=shotTarget(me,this.targetCandidates(),MAGE_RANGE,t=>this.shotClear(me,t),this.bossApart,this.rangedLock ?? this.clickAttack.target);
      if (!nearest) return this.rivalId ? RIVAL_FAR : "ไม่พบมอนสเตอร์ในระยะร่าย";
      if (!target) return SHOT_BLOCKED;
      targetId=target.id;
      aim=target;
      this.selfFacing=Math.atan2(aim.y-me.y,aim.x-me.x);
    }
    // (G2.18) ร่ายจบแล้วกลับไปตีมอนที่คลิกไว้ต่อ (ล็อกตอนร่ายไม่ได้ ปล่อยล็อก = ยกเลิกเวทที่กำลังร่าย)
    this.mageResume=this.clickAttack.target;
    this.releaseRanged();
    const requestId=this.newRequestId();
    if (!this.link.sendAttack({kind:"skill",skillId:id,requestId,aimX:Math.round(aim.x),aimY:Math.round(aim.y),...(targetId ? {targetId} : {})})) return "ส่งคำสั่งไม่สำเร็จ";
    this.mage541Request=this.rangedRequest=requestId;
    this.rangedReady=this.serverNow+1300;
    this.skillBusyUntil=performance.now()+1300;
    this.stopMapWalk(performance.now());
    return MAGE_CASTING;
  }
  private readonly mage541Ready = new Map<string, number>();

  /** (G5.113) เส้นยิงโล่งตามโลกบังสายตาของเซิร์ฟเวอร์ */
  private shotClear(from: Vec2, to: Vec2): boolean {
    return lineOfSight(sightFor(this.mapId, FIRST_MAP), from, to);
  }

  /**
   * (21 ธ.ค.) AUTO ถามว่าสกิล Archer/Mage ยิงได้ไหม: มานาพอ และคูลดาวน์ของท่านั้นหมด
   * ไม่ดูว่ากำลังจบท่าเดิมอยู่ไหม: Archer ต่อคิวไว้ล่วงหน้าได้ (ไม่งั้นลูกศรธรรมดาแทรกก่อนตาต่อไป) Mage แค่ลองอีกรอบถัดไป
   */
  private rangedSkillReady(id: string): boolean {
    const mp = this.knownMp ?? 0;
    // (G12.14 แชมป์) ทุกท่าโจมตีของ Archer: เรียนแล้ว มานาพอ คูลดาวน์หมด (เกณฑ์เดียวกับ queueArcher และ rangedInput)
    const shot = ARCHER_SKILL_BOOK.get(id);
    if (shot) {
      if (shot.kind !== "active" || (this.knownSkillRanks?.[id] ?? shot.startRank) <= 0 || mp < this.mpFor(id)) return false;
      if (id === TEMPEST.id) return this.serverNow >= this.tempestReady;
      const readyAt = id === PIERCE.id ? this.pierceReady : id === BRAND.id ? this.brandReady : id === RAIN.id ? this.rainReady : id === THORNS.id ? this.thornReady : 0;
      if (id === VOLLEY.id) return volleyReady(this.serverNow, this.volleyReadyAt);
      const buffer = id === PIERCE.id ? Math.max(0, GAME_RULES.inputBufferMs - TUNING.sendSafetyMs) : GAME_RULES.inputBufferMs;
      return this.serverNow + buffer >= readyAt;
    }
    if (classOfSkill(id) === "cleric") return (this.knownSkillRanks?.[id] ?? 0) > 0 && mp >= this.mpFor(id) && this.serverNow >= (this.clericReady.get(id) ?? 0);
    const def = MAGE_SKILL_BOOK.get(id);
    const spell = def ? trialMageAttack(id, this.knownSkillRanks?.[id] ?? def.startRank) : undefined;
    return !!spell && (this.knownSkillRanks?.[id] ?? def?.startRank ?? 0) > 0 && mp >= this.mpFor(id) &&
      this.serverNow >= (this.mage541Ready.get(trialMageCooldownId(id)) ?? 0);
  }

  /** (G2.17) clicked = คลิกซ้ายเฟรมนี้ (มอนใต้เมาส์อยู่ใน clickAttack แล้ว) · chase = ผลของเป้าที่คลิกไว้ · held = กดซ้ายค้าง */
  private rangedInput(now: number, mouse: Vec2, connected: boolean, clicked = false, chase?: ChaseStep, held = false): void {
    const me = this.selfPos();
    const click = clicked;
    this.basicQueuedAt = Number.NEGATIVE_INFINITY;
    if (!me || !connected || this.selfPose.kind !== "alive" || this.transferTo !== undefined || (document.hidden && !this.auto.active)) {
      this.releaseRanged();
      return;
    }
    const hint = (message: string) => {
      if (now < this.rangedNoticeAt) return;
      this.hud.notice(message, "info");
      this.rangedNoticeAt = now + 1600;
    };
    const player = this.rangedPlayer();
    const archer = player?.archerTrial;
    const reach = archer ? shotRange(player,this.serverNow) : MAGE_RANGE;
    if (click) this.thornQueuedUntil = this.seedQueuedUntil = this.rainQueuedUntil = this.brandQueuedUntil = this.tempestQueuedUntil = this.volleyQueuedUntil = this.pierceQueuedUntil = 0;
    if (!HOTBAR_KEY_NAMES.some(([name])=>this.keys[name].isDown)) this.volleySuppressed = false;
    const manual = archer && !this.volleySuppressed && !this.hud.windowOpen?.() && !document.hidden;
    const wantsThorns = manual && !!this.knownSkillRanks?.[THORNS.id] && (now < this.thornQueuedUntil || this.holdingArcher(THORNS.id));
    const wantsSeed = manual && !!this.knownSkillRanks?.[SEED.id] && (now < this.seedQueuedUntil || this.holdingArcher(SEED.id));
    const wantsVolley = manual && (now < this.volleyQueuedUntil || this.holdingArcher(VOLLEY.id));
    const wantsRain = manual && !!this.knownSkillRanks?.[RAIN.id] && (now < this.rainQueuedUntil || this.holdingArcher(RAIN.id));
    const wantsBrand = manual && !!this.knownSkillRanks?.[BRAND.id] && (now < this.brandQueuedUntil || this.holdingArcher(BRAND.id));
    const wantsPierce = manual && !!this.knownSkillRanks?.[PIERCE.id] && (now < this.pierceQueuedUntil || this.holdingArcher(PIERCE.id));
    const wantsTempest = manual && now < this.tempestQueuedUntil && this.serverNow >= this.tempestReady;
    if ((wantsThorns || wantsSeed || wantsRain || wantsBrand || wantsTempest || wantsVolley || wantsPierce) && !this.rangedLock && !this.auto.active) this.rangedNearest = true;
    if (click) {
      // (G2.17) คลิกมอน = ล็อกตัวนั้น (ไกลไปวิ่งเข้าหาเอง) · คลิกพื้นว่าง = เลิกล็อกแล้วยิงลมไปทางเมาส์
      const picked = this.clickAttack.target;
      if (this.rangedLock && picked !== this.rangedLock) this.releaseRanged();
      this.rangedLock = picked;
      this.rangedNearest = false;
      this.airQueuedUntil = picked ? 0 : now + CLICK_BUFFER_MS;
    } else if (this.rangedNearest) {
      this.rangedNearest = false;
      let closest = Infinity;
      for (const t of this.targetCandidates()) {
        if (!t.alive) continue;
        closest = Math.min(closest, Math.hypot(t.x-me.x,t.y-me.y));
      }
      // (G5.113) ใกล้สุดที่ไม่มีของบังก่อน · ถูกบังทุกตัว = ใกล้สุดตามเดิม (เซิร์ฟเวอร์ปฏิเสธแล้วบอกให้ขยับ)
      const pick = shotTarget(me, this.targetCandidates(), reach + .01, (t) => this.shotClear(me, t), this.bossApart);
      const selected = (pick.target ?? pick.nearest)?.id;
      if (this.rangedLock && selected !== this.rangedLock) this.releaseRanged();
      this.rangedLock = selected;
      if (!selected) hint(archer && Number.isFinite(closest)
        ? `เป้าใกล้สุด ${Math.ceil(closest)} · ระยะยิง ${reach} · ขยับอีก ${Math.ceil(closest-reach)}`
        : "ยังไม่มีมอนสเตอร์ในระยะยิง");
    }
    if (this.mageResume && this.serverNow >= this.rangedReady) {
      // เป้าที่คลิกยังเป็นตัวเดิม: ตีต่อ (ไกลไปแล้ววิ่งตาม) · คลิกที่อื่น เดินเอง หรือ Esc ล้าง clickAttack ไปแล้ว = ไม่ตีต่อ
      if (!this.rangedLock && this.clickAttack.target === this.mageResume) this.rangedLock = this.mageResume;
      this.mageResume = undefined;
    }
    const id = this.rangedLock;
    if (!id) {
      if (held || now < this.airQueuedUntil) this.shootAir(now, me, mouse, hint);
      return;
    }
    this.airQueuedUntil = 0;
    const target = this.combatTarget(id);
    if (!target || !this.isAliveMonster(id)) return this.releaseRanged();
    this.monsters.get(id)?.sprite.setTargeted(true);
    this.targetedId = id;
    const dx = target.rx-me.x, dy = target.ry-me.y;
    // (G12.26) Archer วัดถึงมอนตามที่ห้องส่งมา (ภาพมอนตามหลังเล็กน้อย) ให้ตรงกับที่ AUTO และห้องวัด
    const real = archer ? this.link.state?.monsters?.get(id) : undefined;
    const d = real ? Math.hypot(real.x-me.x, real.y-me.y) : Math.hypot(dx,dy);
    if (d > 1100) return this.releaseRanged();
    // (G2.17) กำลังวิ่งเข้าหา (ไกลไป หรือมีของบัง): ยังไม่ยิง หันตามทางที่วิ่ง
    if (chase !== undefined && chase !== "attack") return;
    this.selfFacing = Math.atan2(dy,dx);
    if (d > reach) {
      hint(archer ? `ระยะยิง ${reach} · ขยับอีก ${Math.ceil(d-reach)} เพื่อยิง` : "เข้าใกล้เป้าหมายอีกนิดเพื่อยิง");
      return;
    }
    // (G12.26) เพิ่งหยุดวิ่งที่สุดระยะ: รอห้องเห็นเราถึงระยะก่อน ไม่ส่งลูกที่ห้องจะปฏิเสธ
    if (real && !shotLands(reach, this.roomSelf(), real)) return;
    // (G7.64) ถืออาวุธของอาชีพตัวเองได้ · กฎเดียวกับเซิร์ฟเวอร์ (canCast → handsAllowCast)
    const gear: Partial<Record<string, string>> = this.activeGear();
    if (!handsAllowCast(this.rangedPlayer() ?? {}, { get: (slot) => gear[slot] })) {
      hint(archer ? "ถอดของที่ Archer ใช้ไม่ได้ออกจากมือก่อนใช้ธนู" : "ถอดของที่ Mage ใช้ไม่ได้ออกจากมือก่อนใช้คทา");
      return this.releaseRanged();
    }
    if (this.serverNow < this.rangedReady) return;
    const buffer = Math.max(0,GAME_RULES.inputBufferMs-TUNING.sendSafetyMs);
    // A tap takes priority over a held key. Avoid starting a normal shot when
    // it would delay the next fire cast (both spells have independent clocks).
    const fire = wantsRain && (!wantsBrand || now < this.rainQueuedUntil || (now >= this.brandQueuedUntil && this.rainReady < this.brandReady))
      ? RAIN : wantsBrand ? BRAND : undefined;
    const untilFire = (fire === RAIN ? this.rainReady : this.brandReady)-this.serverNow;
    const thornsReady = wantsThorns && this.serverNow + buffer >= this.thornReady;
    const advanced = manual ? PathUI.take() : undefined;
    const requested = thornsReady && now < this.thornQueuedUntil ? THORNS
      : wantsSeed && now < this.seedQueuedUntil ? SEED : wantsTempest ? TEMPEST
      : wantsPierce && this.serverNow + buffer >= this.pierceReady ? PIERCE
      : fire && untilFire <= buffer ? fire : thornsReady ? THORNS : wantsVolley && volleyReady(this.serverNow, this.volleyReadyAt) ? VOLLEY : wantsSeed ? SEED : undefined;
    const shotMs = ARCHER_BASIC.durationMs / this.ownRate;
    if (wantsThorns && !requested && this.thornReady-this.serverNow < shotMs+buffer && (this.knownMp ?? 0)>= this.mpFor(THORNS.id)) return;
    if (fire && !requested && untilFire < shotMs+buffer && (this.knownMp ?? 0) >= this.mpFor(fire.id)) return;
    const requestId = this.newRequestId();
    const skill = advanced ? advanced : requested && (this.knownMp ?? 0) >= this.mpFor(requested.id) ? requested : undefined;
    if (requested && !skill) hint("มานาไม่พอ · ยิงปกติระหว่างรอฟื้น");
    if (this.link.sendAttack({kind:skill ? "skill" : "basic", ...(skill ? {skillId:skill.id} : {}),
      requestId,targetId:id,aimX:Math.round(target.rx),aimY:Math.round(target.ry)})) {
      this.thornQueuedUntil = this.seedQueuedUntil = this.rainQueuedUntil = this.brandQueuedUntil = 0;
      if (requested === VOLLEY) this.volleyQueuedUntil = 0;
      if (skill === TEMPEST) this.tempestQueuedUntil = 0;
      if (skill === PIERCE) this.pierceQueuedUntil = 0;
      this.rangedRequest = requestId;
      if (skill) this.skillBusyUntil = performance.now() + 1300;
      if (!archer) this.stopMapWalk(performance.now());
      // Confirmation replaces this timeout with the authoritative cast clock.
      this.rangedReady = this.serverNow + 1300;
    }
  }

  /** (G2.17) ธนูและเวทยิงลมไปทางเมาส์ (คลิกพื้นว่าง) · เซิร์ฟเวอร์ปล่อยลูกและตัดสิน บินผ่านมอนตัวแรก = โดน (G3.14) จังหวะเท่ายิงปกติ */
  private shootAir(now: number, me: Vec2, mouse: Vec2, hint: (message: string) => void): void {
    const archer = this.rangedPlayer()?.archerTrial;
    const gear: Partial<Record<string, string>> = this.activeGear();
    if (!handsAllowCast(this.rangedPlayer() ?? {}, { get: (slot) => gear[slot] })) {
      hint(archer ? "ถอดของที่ Archer ใช้ไม่ได้ออกจากมือก่อนใช้ธนู" : "ถอดของที่ Mage ใช้ไม่ได้ออกจากมือก่อนใช้คทา");
      this.airQueuedUntil = 0;
      return;
    }
    if (this.serverNow < this.rangedReady || this.dash.dashing(now)) return;
    const requestId = this.newRequestId();
    if (!this.link.sendAttack({ kind: "basic", requestId, aimX: Math.round(mouse.x), aimY: Math.round(mouse.y) })) return;
    this.airQueuedUntil = 0;
    this.selfFacing = aimAngle(me, mouse, this.selfFacing);
    this.rangedRequest = requestId;
    this.stopMapWalk(now);
    this.rangedReady = this.serverNow + 1300;
  }

  /**
   * (G2.17 เจ้าของสั่ง 26 ธ.ค.) มอนที่คลิกซ้ายไว้: ไกลไปวิ่งเข้าหา (ทางอ้อมของกีดขวาง ตัวเดินเดียวกับคลิกขวา) ถึงระยะแล้วหยุดวิ่งและตี
   * undefined = ไม่มีเป้าที่คลิกไว้ (ตายแล้ว หายไป หรือไปไม่ถึง)
   */
  private chaseStep(now: number, me: Vec2 | undefined): ChaseStep | undefined {
    const id = this.clickAttack.target;
    if (!id) return undefined;
    const r = this.combatTarget(id);
    if (!r || !me || !this.isAliveMonster(id) || this.selfPose.kind !== "alive") {
      this.stopChase();
      return undefined;
    }
    const shooter = this.isRanged() ? this.rangedPlayer() : undefined;
    const at = { x: r.rx, y: r.ry };
    const assassin = this.link.state?.players?.get(this.link.sessionId)?.assassinTrial;
    const range = assassin ? KNIFE_HOLD.far : shooter ? (shooter.archerTrial ? shotRange(shooter, this.serverNow) : MAGE_RANGE) : undefined;
    // (G12.26) Archer: ระยะถึงมอนตัวจริงในห้อง และหยุดวิ่งที่เกือบสุดระยะ เลขเดียวกับ AUTO
    const real = shooter?.archerTrial ? this.link.state?.monsters?.get(id) ?? at : at;
    const sight = collisionFor(this.mapId, FIRST_MAP);
    const step = this.clickAttack.step({
      now, distance: Math.hypot(real.x - me.x, real.y - me.y), ...(range !== undefined ? { range } : {}), ...(assassin ? {approach:KNIFE_HOLD.near} : shooter?.archerTrial ? { inside: SHOT_INSIDE } : {}),
      // ยิงข้ามลำธารแล้วเลือดมอนเต็มกลับ (AUTO ก็อ้อมไปเหมือนกัน G12.17)
      clear: lineOfSight(sight, me, at) && !waterBetween(this.mapId)?.(me, at),
      walking: this.chaseWalk !== undefined,
    });
    if (step === "attack") {
      if (this.chaseWalk) this.clickMove.cancel("attack", me, now);
    } else if (step === "walk") {
      this.autoWalk.stopAutoWalk();
      this.party.ownMove();
      this.followSteering = false;
      if (this.clickMove.start(me, this.monsterWalk(id, assassin ? KNIFE_HOLD.stop : range === undefined ? CLICK_STOP.monster : 60), now)) this.chaseWalk = this.clickMove.walking;
    } else if (step === "give-up") {
      this.hud.notice(this.rivalId ? "ไปหาคู่ประลองไม่ได้" : "ไปหามอนตัวนี้ไม่ได้", "info");
      this.stopChase();
      return undefined;
    }
    return step;
  }

  /** (G2.17) เลิกไล่ตีมอนที่คลิกไว้ (หยุดวิ่งด้วยถ้ากำลังวิ่งไปหา) · ล็อกยิงของธนู/เวทไม่แตะ เดินไปยิงไปได้เหมือนเดิม */
  private stopChase(): void {
    this.clickAttack.clear();
    this.leftClick = undefined;
    if (this.chaseWalk) this.clickMove.cancel("replaced", this.selfPos(), performance.now());
  }

  /** หยุดเดิน เลิกนำทาง และเลิกตีที่ค้างอยู่ · release = ส่งคำสั่งหยุดเดินทันที ไม่รอเฟรมถัดไป */
  private haltSelf(release: boolean): void {
    this.autoRoute = undefined;
    // (G12.25) เริ่ม AUTO = เลิกนำทางทุกแบบ (เควส ข้ามแมพ ยืนรอประตู) และเลิกไล่ตีตัวที่คลิกไว้ ไม่ทำงานพร้อมกัน
    this.stopChase();
    this.cancelJourney();
    this.pendingMainPoint = undefined;
    this.autoWalk.stopAutoWalk();
    // No following frame to release movement when supplies run out in another tab.
    if (release) {
      const idle = this.moves.next({ x: 0, y: 0 });
      if (idle && this.link.status === "connected" && !this.transferTo) this.link.sendInput(idle);
    }
    this.clickMove.cancel("replaced", this.selfPos(), performance.now());
    this.rightClick = undefined;
    this.basicQueuedAt = Number.NEGATIVE_INFINITY;
    this.releaseRanged();
    this.targetIfChanged(undefined);
  }

  private huntInput(order:HuntOrder, now:number):boolean {
    const me = this.selfPos();
    if (!me || this.selfPose.kind !== "alive") return false;
    if (order.kind === "buff") return this.castAutoBuff(order.skill, me, now, order.ally);
    // (G12.22) เก็บของไม่หยุดเดินและไม่ปล่อยเป้า เหมือนเดินเก็บเอง
    if (order.kind === "pickup") {
      this.tryPickup(now, order.id);
      return true;
    }
    if (order.kind !== "attack") {
      if (this.rangedLock) this.releaseRanged();
      this.targetIfChanged(undefined);
    }
    if (order.kind === "approach") {
      const path = this.autoRoute;
      if (this.clickMove.active && path && path.id === order.id &&
          (now < path.until || huntDistance(order.point,path) < 40)) return true;
      this.autoRoute = {id:order.id,x:order.point.x,y:order.point.y,until:now+500};
      return this.clickMove.start(me,{x:order.point.x,y:order.point.y,stopWithin:order.gap},now);
    }
    if (this.autoRoute) {
      this.clickMove.cancel("replaced",me,now);
      this.autoRoute = undefined;
    }
    if (order.kind === "attack") {
      const target = order.target;
      if (this.isRanged()) {
        if (this.rangedLock !== target.id) {
          this.releaseRanged();
          this.rangedLock = target.id;
        }
        const skill = order.skill;
        if (skill && this.isMage541()) {
          // Mage Cleric: ร่ายสกิลตรง ๆ (ใช้เป้าที่ล็อกไว้) · ร่ายไม่ได้ในจังหวะนี้ = ยิงธรรมดาตามเดิม
          if (this.castSpell(skill) === MAGE_CASTING) return true;
        } else if (skill) {
          // (G12.14 แชมป์) Archer: ต่อคิวทุกท่าผ่าน queueArcher ทางเดียวกับกดปุ่มบนแถบลัด
          this.queueArcher(skill);
        }
        this.rangedInput(now,target,true);
      } else if (isSoulSkill(order.skill)) {
        // (G12.48) ท่าเดิมยังไม่จบ = รอ ไม่แทรกตีธรรมดา ไม่งั้นท่าที่ถึงคิวไม่ได้ออกเลย
        this.targetIfChanged(target.id);
        this.castSoul(order.skill, target.id, true);
      } else {
        this.targetIfChanged(target.id);
        this.tryAttack(order.skill ? "skill" : "basic",target,target.id,now,true,false,order.skill);
      }
    }
    return true;
  }

  /** (G12.23) AUTO ร่ายบัฟทางเดียวกับกดบนแถบลัด · false = จังหวะนี้ยังร่ายไม่ได้ */
  private castAutoBuff(id: string, me: Vec2, now: number, ally = ""): boolean {
    if (id === NOVICE_BREATH) this.castBreath();
    else if (isSoulSkill(id)) return this.castSoul(id, undefined, true);
    else if (this.isMage541()) return this.castSpell(id, ally) === MAGE_CASTING;
    // (G12.26) ส่งขอจริงเท่านั้นจึงนับว่าร่าย · หน้าต่างเปิดหรือพับแท็บอยู่ AUTO ยังล่า บัฟจึงต้องต่อได้ด้วย
    else if (this.isRanged()) return this.queueArcher(id, true);
    else return this.tryAttack("skill", me, undefined, now, true, false, id);
    return true;
  }

  /** (G2.18) สกิลดาบที่กดกลางท่าเดิม (Novice Warrior) */
  private readonly swordQueue = new SkillQueue();

  /** (G15.89) สกิล Soul Binder ที่กดกลางท่าเดิม และเวลาที่ท่าล่าสุดจบ (เวลาเครื่อง) */
  private readonly soulQueue = new SkillQueue();
  private soulBusyUntil = 0;

  /** (G15.89) สกิล Soul Binder ในช่องนี้ (รหัสสั้นของ art/soul) */
  soulSkillAt(key: string): string | undefined {
    const id = this.hotbar?.skillAt(key);
    return isSoulSkill(id) ? id.slice(5) : undefined;
  }

  /** (G15.89) กดช่องสกิล Soul Binder: ท่าเดิมยังไม่จบ = จำไว้แล้วร่ายต่อ */
  private pressSoul(id: string): void {
    if (this.peaceful || this.hud.windowOpen?.() || document.activeElement?.closest("input,textarea,select,[contenteditable]")) return;
    if (!this.hotbar.usableSkill(id)) return;
    const now = performance.now(), wait = this.soulWait(now);
    if (wait > 0) this.soulQueue.hold(id, now, wait);
    else this.castSoul(id, monsterUnder(this.aimPoint(), this.targetCandidates()) ?? this.clickAttack.target);
  }

  private soulWait(now: number): number {
    return Math.max(this.soulBusyUntil, this.selfAttackUntil + SOUL_MARGIN_MS) - now;
  }

  private runSoulQueue(now: number): void {
    const id = this.soulQueue.take(now, () => this.soulWait(now) <= 0);
    if (id) this.castSoul(id, monsterUnder(this.aimPoint(), this.targetCandidates()) ?? this.clickAttack.target);
  }

  /** (G12.48) ส่งขอร่ายสกิล Soul Binder · ห้องตัดสินเป้า มานา วิญญาณ และคูลดาวน์ · auto = ส่งเฉพาะตอนที่ห้องน่าจะรับ */
  private castSoul(id: string, targetId: string | undefined, auto = false): boolean {
    const now = performance.now();
    if (this.link.status !== "connected" || this.transferTo !== undefined || this.peaceful || this.duelHeld || this.selfPose.kind !== "alive") return false;
    if (auto && (this.soulWait(now) > 0 || !soulPlayer.ready(id, this.serverNow) || (this.knownMp ?? 0) < this.mpFor(id))) return false;
    const aim = this.aimPoint();
    const msg: AttackMessage = { requestId: this.newRequestId(), kind: "skill", skillId: id, aimX: Math.round(aim.x), aimY: Math.round(aim.y) };
    if (targetId) msg.targetId = targetId;
    if (!this.link.sendAttack(msg)) return false;
    this.stopMapWalk(now);
    this.soulBusyUntil = now + soulBusyMs(id) + SOUL_MARGIN_MS;
    return true;
  }

  /** ห้องไม่รับท่า: ปลดล็อกแล้วบอกเหตุผล (ระหว่าง AUTO ไม่บอก AUTO ลองใหม่เอง) */
  soulRefused(text: string): void {
    this.soulBusyUntil = 0;
    if (!this.auto.active) this.hud.notice(text, "warn");
  }

  /** ห้องร่ายให้แล้ว: AUTO เวียนไปท่าถัดไป */
  soulCast(id: string): void {
    this.auto.acted({ moveId: id, resolvesAt: this.serverNow });
    if (!this.town) this.warpCalm.acted(id, performance.now());
  }

  /**
   * (G2.18) กดสกิลตอนท่าเดิมยังไม่จบ: จำไว้ แล้วคืนให้ใช้ในเฟรมแรกที่ส่งได้ ก่อนตีปกติครั้งถัดไป (เดิมการกดนั้นหายไปเงียบ ๆ)
   * มานาไม่พอ หรือคูลดาวน์นานกว่าท่าที่เล่นอยู่ = ไม่จำ ให้ทางเดิมบอกหรือเล่นเสียงทำไม่ได้ทันที
   */
  private heldSwordSkill(pressed: string | undefined, now: number): string | undefined {
    if (this.duelHeld) {
      this.swordQueue.clear();
      return undefined;
    }
    if (this.selfPose.kind !== "alive" || this.peaceful || this.isRanged()) {
      this.swordQueue.clear();
      return pressed;
    }
    const free = (id: string) => this.gate.plan("skill", this.serverNow + this.link.rttMs() / 2, id) !== null;
    if (pressed === undefined) return this.swordQueue.take(now, free);
    this.swordQueue.clear();
    if (!isSkillMove(pressed) || free(pressed)) return pressed;
    const wait = Math.max(0, this.selfAttackUntil - now);
    const cooldown = this.gate.skillReadyAtServer(pressed) - this.serverNow;
    if (cooldown > Math.max(wait, SKILL_DENY_MS)) return pressed;
    if (this.knownMp !== undefined && this.knownMp < skillMpOf(pressed, this.knownSkillRanks, this.skillTree === "novice")) return pressed;
    this.swordQueue.hold(pressed, now, Math.max(wait, cooldown));
    return undefined;
  }

  /** (G12.10) A skill pressed by hand while AUTO runs: cast it the same way as without AUTO, then AUTO carries on. */
  private castDuringAuto(now: number, connected: boolean, skillPressed: string | undefined): boolean {
    // The mage's Q only re-picks the nearest target; AUTO already chooses targets.
    if (this.isRanged()) {
      this.rangedNearest = false;
      return false;
    }
    if (skillPressed === undefined || !isSkillMove(skillPressed)) return false;
    const me = this.selfPos();
    const mouse = this.aimPoint();
    this.tryAttack("skill", mouse, me ? this.skillTargetFrom(me, skillPressed) : undefined, now, connected, true, skillPressed);
    return true;
  }

  /** aimed = เมาส์นับเป็นการตีไหม · ในเมืองนับเฉพาะที่หุ่นวัดดาเมจ (handleDummyInput) */
  private handleCombatInput(now: number, connected: boolean, skillPressed: string | undefined, aimed = true): void {
    const pointer = this.input.activePointer;
    const mouse = this.aimPoint(skillPressed);
    const me = this.selfPos();

    // ตีปกติล็อกตัวที่ใกล้เมาส์ · สกิล (Q) ล็อกตัวที่ใกล้ตัวละครที่สุดในระยะสกิล (เจ้าของสั่ง 14 ธ.ค.)
    // (G2.17) คลิกซ้ายบนมอน = จำเป็นเป้า วิ่งไปตีจนตาย · คลิกพื้นว่าง = เลิกเป้าเดิม ตี/ยิงลมทันที ไม่เดิน
    const clicked = this.leftClick;
    this.leftClick = undefined;
    const held = aimed && (pointer.leftButtonDown() || !!this.touch?.attackHeld);
    const under = clicked || (held && !this.clickAttack.target && !this.rangedLock && this.isRanged()) ? monsterUnder(clicked ?? mouse, this.targetCandidates()) : undefined;
    if (under) {
      if (this.clickAttack.target !== under) this.stopChase();
      this.clickAttack.set(under);
      this.basicQueuedAt = Number.NEGATIVE_INFINITY;
    } else if (clicked) this.stopChase();
    const chase = this.chaseStep(now, me);
    if (this.isRanged()) {
      this.rangedInput(now, mouse, connected, !!clicked || !!under, chase, held);
      return;
    }
    const chased = this.clickAttack.target;
    // ตีลม: หันไปทางเมาส์ โดนมอนที่อยู่ในระยะตีอยู่แล้วเท่านั้น (เดิมหันหาตัวที่ห่างได้ถึง 420)
    const target = chased ?? (me ? pickNearestTarget(this.targetCandidates(), mouse, me, CLICK_SWING_PX) : undefined);

    const clickQueued = now - this.basicQueuedAt <= CLICK_BUFFER_MS;
    // สกิลจากแถบลัด (เลข 1–8 หรือ Q = ช่อง 1) · วันนี้ส่งได้แค่ดาบกวาด (สกิลอื่นยังไม่มีในเกม จึงวางบนแถบไม่ได้)
    if (skillPressed !== undefined && isSkillMove(skillPressed)) {
      // (G16.40) กดสกิลที่ยังไม่พร้อม = เสียงทำไม่ได้
      if (this.gate.skillReadyAtServer(skillPressed) - this.serverNow > SKILL_DENY_MS) this.uiSound("deny");
      this.tryAttack("skill", mouse, me ? this.skillTargetFrom(me, skillPressed) : undefined, now, connected, true, skillPressed);
    } else if (chased) {
      const m = this.combatTarget(chased);
      if (chase === "attack" && m) this.tryAttack("basic", { x: m.rx, y: m.ry }, chased, now, connected, false);
    } else if (clickQueued || held) {
      if (this.tryAttack("basic", mouse, target, now, connected, clickQueued)) this.basicQueuedAt = Number.NEGATIVE_INFINITY;
    }

    // เครื่องหมายเป้า (ภาพเดียวกับตีปกติ): ระหว่างท่าสกิลอยู่ที่ตัวที่สกิลล็อก นอกนั้นอยู่ที่ตัวที่ตีปกติจะล็อก
    const lock = this.skillLockId;
    const shown = lock !== undefined && now < this.skillLockUntil && this.isAliveMonster(lock) ? lock
      : chased ?? monsterUnder(mouse, this.targetCandidates()) ?? target;
    this.targetIfChanged(shown);
  }

  private targetIfChanged(shown:string | undefined) {
    if (shown !== this.targetedId) {
      if (this.targetedId) this.monsters.get(this.targetedId)?.sprite.setTargeted(false);
      if (shown) this.monsters.get(shown)?.sprite.setTargeted(true);
      this.targetedId = shown;
    }
  }

  /**
   * เป้าของสกิล: มอนที่ยังมีชีวิตซึ่งใกล้ตัวละครที่สุดภายในระยะสกิล ไม่สนเมาส์
   * กติกาเดียวกับเซิร์ฟเวอร์ (pickNearestInReach ใน shared/rules/combat.ts) · ไม่มีในระยะ = undefined (ฟันไปทางเมาส์)
   * (G5.19) เฉพาะท่าที่หันหาตัวใกล้สุด (ดาบกวาด กระแทกโล่ ผ่าหนัก) ในระยะของท่านั้น · แทง ตั้งโล่ คำราม ไปทางเมาส์เสมอ
   */
  private skillTargetFrom(me: Vec2, skillId: string = GAME_RULES.skillMoveId): string | undefined {
    const mouse = this.input.activePointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const clicked = this.clickAttack.target;
    const lock = clicked && this.isAliveMonster(clicked) ? clicked : undefined;
    const sight = collisionFor(this.mapId, FIRST_MAP);
    return swordTarget({
      me, skillId, novice: !!this.isNovice(this.self?.key), all: [...this.targetCandidates()], lock,
      pointed: monsterUnder(mouse, this.targetCandidates()),
      current: this.meleeTarget && this.meleeTarget.until > performance.now() ? this.meleeTarget.id : undefined,
      sight: (t) => lineOfSight(sight, me, t), apart: this.bossApart,
      lockedBoss: lock && !this.auto.active && isFieldBoss(this.bossView(lock)?.typeId ?? "") ? lock : undefined,
    });
  }

  /** (G6.165) บอสที่เรากำลังสู้ */
  private readonly bossFight = new BossFight();
  private readonly bossView = (id: string): BossView | undefined => this.link.state?.monsters?.get(id);
  /** (G6.165) เล่นเอง: บอสที่ไม่ได้คลิก ไม่ได้ล็อก และไม่ได้สู้อยู่ หน้าจอไม่เลือกให้ถ้ามีมอนอื่นในระยะ · AUTO เลือกแบบเดิม */
  private readonly bossApart = (id: string): boolean => !this.auto.active && id !== this.clickAttack.target && id !== this.rangedLock
    && !this.bossFight.has(id) && isFieldBoss(this.bossView(id)?.typeId ?? "");

  /** (G5.110) ผู้เล่นคนนี้เป็น Novice ไหม (สถานะที่เซิร์ฟเวอร์ส่งให้ทุกคน) */
  private isNovice(id: string | undefined): boolean {
    return id !== undefined && !!this.link.state?.players?.get(id)?.novice;
  }

  private isAliveMonster(id: string): boolean {
    if(this.rivalId) return id===this.rivalId && this.others.has(id);
    const m = this.link.state?.monsters?.get(id);
    return this.monsters.has(id) && !!m && m.mode !== "dead" && m.hp > 0;
  }

  /**
   * เมือง: E คุยกับ NPC ที่อยู่ในระยะ (กล่องบทพูดเปิดอยู่ = บรรทัดถัดไป) · คลิกที่ NPC/กระดาน = คุย/เปิด
   * ไม่มีการโจมตีในเมือง คลิกที่อื่นไม่ส่งอะไร · เซิร์ฟเวอร์ตรวจระยะและชนิด NPC เอง
   */
  private handleTownInput(now: number, connected: boolean, esc: boolean): void {
    const me = this.selfPos();
    const near = this.questNpcHere(me) ?? nearestInteractable(this.npcs, me);
    if (near?.id !== this.npcInRange) {
      if (this.npcInRange) this.npcSprites.get(this.npcInRange)?.setInRange(false);
      if (near) this.npcSprites.get(near.id)?.setInRange(true);
      this.npcInRange = near?.id;
      this.questNpcDone = undefined;
    }
    // เดินออกห่างแล้ว ปิดกล่องคุย/กระดานเอง
    const far = (id: string | undefined) => {
      const n = id ? NPC_BY_ID.get(id) : undefined;
      return n !== undefined && !withinTalkRange(n, me, TALK_RANGE + TALK_CLOSE_SLACK);
    };
    if (this.talk?.isOpen && far(this.talk.npcId)) this.talk.close();
    // รายการที่เปิดจากตัวติดตามไม่ผูกกับกระดาน เดินไปไหนก็ยังเปิดอยู่
    if (this.board?.isOpen && this.board.source === "board" && far("quest-board")) this.board.close();
    if (this.shop && far(this.shop.npcId)) this.closeShop();
    if (this.town && this.storageWin?.isOpen && far(STORAGE_NPC_ID)) this.closeStorage();
    if (esc) {
      this.closeMage541();
      this.talk?.close();
      this.board?.close();
      this.closeShop();
    }
    if (this.board?.isOpen) return;
    if (this.keyTaps.take("E") && !esc) {
      if (this.talk?.isOpen) {
        if (this.talk.canStep) this.uiSound("click");
        this.talk.next();
      }
      else this.pressQuestKey(now, connected);
    }
    if (now - this.basicQueuedAt <= CLICK_BUFFER_MS) {
      const tap = this.touchTap;
      this.touchTap = undefined;
      const mouse = tap ?? this.input.activePointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
      // (แชมป์ G10.19) คลิกเครื่องหมาย ! / ? = กด E กับ NPC นั้น ไกลไป = เดินไปหา (ถ้ามีระบบเดินอัตโนมัติ)
      const markId = this.world.questMarkAt?.(mouse);
      const marked = markId ? NPC_BY_ID.get(markId) : undefined;
      const hit = marked ?? npcAt(this.npcs, mouse, layoutFor(this.mapId));
      // (G3.12) ใกล้หุ่นวัดดาเมจ: คลิกที่ไม่โดน NPC เป็นการตีหุ่น (handleDummyInput อ่านต่อ)
      if (hit || !this.atDummy) {
        this.basicQueuedAt = Number.NEGATIVE_INFINITY;
        this.leftClick = undefined;
      }
      // (แชมป์ G10.60) ! / ? ของเควสหลัก = กดเควสหลัก (ใกล้ = เปิดบทพูด ไกล = นำทางไปหา)
      if (marked && markId === this.mainQuestMark?.npcId && (!this.tutorial?.questMark || this.townMark?.main)) this.mainQuest?.press();
      else if (marked && this.selectQuestAt(marked.id)) { /* switch to the quest at this contact */ }
      else if (marked && !withinTalkRange(marked, me)) {
        if (!this.tutorial?.walkToMark() && !(tap && this.walkToNpc(marked.id))) this.hud.notice(TH.town.tooFar, "info");
      } else if (hit) {
        if (withinTalkRange(hit, me)) this.requestInteract(hit.id, now, connected);
        else if (!((tap || hit.market) && this.walkToNpc(hit.id))) this.hud.notice(TH.town.tooFar, "info");
      }
    }
  }

  /** (G3.12) เข้าหรือออกจากระยะตีหุ่นวัดดาเมจ · ห้องตรวจระยะเดียวกันซ้ำ (nearDummy) */
  private updateDummyRange(state: FieldStateLike | undefined): void {
    const me = this.selfPos();
    const mine = this.town && state ? this.myView(state) : undefined;
    const near = !!me && !!mine && mine.hp > 0 && !!state?.monsters?.get(TOWN_DUMMY.id) &&
      nearDummy({ x: me.x, y: me.y, archerTrial: !!mine.archerTrial, mageTrial: !!mine.mageTrial, sightRank: mine.sightRank ?? 0, wingUntil: mine.wingUntil ?? 0, wingRank: mine.wingRank ?? 0 }, this.serverNow);
    if (near === this.atDummy) return;
    // เดินออก: ปล่อยเป้าและเวทที่ร่ายค้างก่อนปิดการต่อสู้ แล้วกรอบผลหายไป
    if (!near) {
      this.stopChase();
      this.releaseRanged();
      this.targetIfChanged(undefined);
      this.dummyRound = undefined;
    }
    this.atDummy = near;
    this.hud.setCombatAvailable?.(!this.peaceful);
  }

  /** (G3.12) ตีหุ่นในเมือง: ทางเดียวกับการตีในทุ่ง · เปิดหน้าคุย/ร้านอยู่ หรือคลิกห่างหุ่น = ไม่ตี */
  private handleDummyInput(now: number, connected: boolean, esc: boolean, skillPressed: string | undefined): void {
    if (esc && this.isRanged()) {
      this.releaseRanged();
      this.volleySuppressed = HOTBAR_KEY_NAMES.some(([name]) => this.keys[name].isDown);
    }
    const me = this.selfPos();
    const busy = this.talk?.isOpen || this.board?.isOpen || this.shop || this.storageWin?.isOpen;
    const mouse = this.aimPoint();
    const ranged = this.isRanged();
    // คลิกที่ตัวหุ่น = เลือกหุ่นเป็นเป้า (G2.17 ไกลไปวิ่งเข้าหาเอง) · คลิกที่อื่น = เลิกเป้า · ธนูและเวทไม่ยิงลมในเมือง
    const aimed = !!me && dummyClickCounts(mouse, ranged ? undefined : me);
    if (this.leftClick) {
      if (dummyClickCounts(this.leftClick)) this.leftClick = { x: TOWN_DUMMY.x, y: TOWN_DUMMY.y };
      else if (!aimed) {
        this.stopChase();
        if (ranged) this.releaseRanged();
      }
    }
    const swings = !!me && (ranged || aimed || !!this.clickAttack.target || (skillPressed !== undefined && isSkillMove(skillPressed)));
    if (!busy && swings) return this.handleCombatInput(now, connected, skillPressed, aimed);
    this.basicQueuedAt = Number.NEGATIVE_INFINITY;
    if (busy) {
      this.stopChase();
      this.releaseRanged();
    }
    this.targetIfChanged(undefined);
  }

  /** (G3.12) กรอบผล: ขึ้นเมื่อโดนหุ่นครั้งแรก หายเมื่อเดินออกจากระยะ */
  private updateDummyPanel(): void {
    const panel = this.dummyPanel;
    if (!panel) return;
    if (this.town) panel.place(this.scale.width, this.scale.height, this.hud.hudPercent?.() ?? 85);
    panel.update(this.atDummy ? dummyMeterView(this.dummyRound, this.serverNow) : undefined);
  }

  /**
   * ภาพผู้พูด (v72): คนในฉากที่ยืนตรงจุดของ NPC ที่เซิร์ฟเวอร์ยืนยันว่ากำลังคุย ใช้ภาพและทิศของตัวนั้น
   * ภาพยังไม่พร้อม = ถามใหม่เฟรมถัดไป · ได้คำตอบแล้ววาดครั้งเดียว ไม่ถามซ้ำจนเปลี่ยนคนคุย
   */
  private updateSpeaker(): void {
    const talk = this.talk;
    if (!talk?.needsSpeaker) return;
    const n = NPC_BY_ID.get(talk.npcId);
    const art = n ? this.world.speakerArt?.({ x: n.x, y: n.y }) : undefined;
    if (art === "loading") return;
    talk.setSpeaker(art);
  }

  /** แตะตัวติดตามภารกิจ: เปิดรายการภารกิจแบบอ่านอย่างเดียว ไม่ส่งคำขอ (รับ/ส่งภารกิจยังต้องไปที่กระดาน) */
  private openQuestList(): void {
    if (this.transferTo) return;
    this.talk?.close();
    this.board?.open(this.questTrackerLines(), "tracker");
  }

  /** ขอคุย/เปิดกระดาน 1 ครั้ง (คำขอเดิมยังรอคำตอบอยู่ไม่ส่งซ้ำ) */
  private openWorldMarket(): void {
    const self = this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId) : undefined;
    this.hud.openMarket?.({
      near: atWorldMarket(this.mapId, self), inTown: this.town, level: self?.level ?? 0,
      navigate: () => { if (!this.walkToNpc(WORLD_MARKET_NPC)) this.hud.notice(WORLD_MARKET_NOTICE,"info"); },
    });
  }

  private requestInteract(npcId: string, now: number, connected: boolean, shopOnly=false): void {
    if (!connected) {
      this.hud.notice(TH.notConnected, "warn");
      return;
    }
    // (G10.64) คลิกคนที่เควสหลักให้มาคุย (มีนา ไค ลูน่า) = เปิดบทเควสหลัก · คนอื่นคุยตามปกติ
    const mainPoint=this.mainQuest?.point;
    // (G10.84) ของขวัญ Lv 30 ที่พริมมาก่อนเควสหลักที่พริม
    if(!shopOnly&&this.storageIntro?.npcHere!==npcId&&this.gift30?.npcHere!==npcId&&mainPoint&&this.mainQuest?.near&&questPointNpc(mainPoint,this.npcs)===npcId){this.mainQuest.press();return;}
    if (this.pendingInteracts.find((p) => p.npcId === npcId)) return;
    const requestId = this.newRequestId();
    if (!this.link.sendInteract({ requestId, targetId: npcId })) return;
    this.pendingInteracts.add(requestId, { npcId }, now);
  }

  private onInteraction(e: InteractionEvent): void {
    // คำตอบของคำขอที่ไม่รอแล้ว (ตอบซ้ำหลังส่งซ้ำ หรือหมดเวลารอ) ไม่เปิดแผงซ้ำ
    if (!this.pendingInteracts.take(e.requestId)) return;
    this.questNav.settle();
    this.interactLog.push({ at: performance.now(), requestId: e.requestId, npcId: e.targetId, ok: true, kind: e.kind });
    // (คลัง N10) คุยกับเจ้าหน้าที่คลัง: เซิร์ฟเวอร์ส่งของในคลังมาด้วย → เปิดหน้าต่างคลัง
    // (G10.91) รับใบขยายคลังแล้ว = เสร็จธุระกับเรน: กด E ครั้งต่อไปไปเควสที่ติดตาม ไม่เปิดคลังวนซ้ำ
    if(e.storageIntro){if(this.storageIntro)this.storageIntro.claimed=true;this.questNpcDone=e.targetId;this.hud.notice("ปลดล็อกคลังแล้ว รับใบขยายคลัง 1 ใบทางจดหมาย","good");}
    if (e.market) {this.openWorldMarket();return;}
    if (this.storage.onInteraction(e)) return this.openStorage();
    const shop = readShop(e);
    if (e.level30Gift) return this.showGift30(e, shop);
    if (shop) return this.openShop(shop);
    // (G16.43) เปิดหน้าคุยหรือกระดานภารกิจ = เสียงพลิกหน้ากระดาษ k2
    this.uiSound("talk");
    if (e.kind === "board") {
      this.talk?.close();
      this.board?.open(this.questTrackerLines(), "board");
      return;
    }
    this.board?.close();
    // (G10.65) คุยกับครูนาเดียแล้วเซิร์ฟเวอร์ปลดล็อก: เควสหายจากกรอบ ปุ่มในหน้าคุยเปิดหน้าเลือกอาชีพ
    if (e.classPath && this.classPath) { this.questChanged(() => { this.classPath!.talked = true; }); this.classPathPage?.update(); }
    // (G5.84) ปุ่มในหน้าคุยเปิดหน้าเส้นทางอาชีพ (เลือกอาชีพได้ในหน้านั้น)
    const classAction = e.classPath ? { label: "ดูเส้นทางอาชีพ", onPress: () => { this.talk?.close(); this.openClassPath(); } } : undefined;
    this.talkFrom = undefined;
    const questLines = this.tutorial?.dialogue(e.targetId);
    this.talk?.open(e.targetId, NPC_BY_ID.get(e.targetId)?.name ?? e.targetId, questLines ?? e.lines ?? [], this.tutorial?.talkAction(e.targetId) ?? classAction,
      // (G4.41 เจ้าของสั่ง 30 ธ.ค. 2026) รีเซ็ตแต้มสกิลที่ครูนาเดีย
      e.targetId === CLASS_TRAINER_ID ? { label: TH.skills.resetPoints.talk, onPress: () => this.openSkillReset() } : undefined,
      // (G10.79) มีนาพูดเรื่องบทสอน = หน้าคุยของเควส · พ่อค้าและคนทั่วไปคุยจบแล้ว E ไม่พาไปไหน
      questLines && (() => this.questGoOn()));
  }

  /** (G10.84) พริมให้การ์ด Lv 30: บอกว่าได้อะไร คุยครั้งต่อไปเปิดร้าน · ช่องเต็ม: บอกเหตุผล และเปิดร้านขายของได้จากหน้าคุย */
  private showGift30(e: InteractionEvent, shop: ShopInfo | undefined): void {
    this.board?.close();
    this.closeShop();
    this.talkFrom = undefined;
    if (e.level30Gift === "given") {
      if (this.gift30) this.gift30.claimed = true;
      this.questNpcDone = e.targetId; // (G10.91) กติกาเดียวกับเรน
      this.hud.notice(LEVEL30_GIFT_TEXT.got, "good");
      this.hud.addChat?.({ kind: "system", text: LEVEL30_GIFT_TEXT.got });
      this.uiSound("quest");
    } else this.uiSound("talk");
    this.talk?.open(e.targetId, NPC_BY_ID.get(e.targetId)?.name ?? e.targetId, e.lines ?? [],
      shop && { label: "เปิดร้าน", onPress: () => { this.talk?.close(); this.openShop(shop); } });
  }

  // ---------- (G10.79 เจ้าของสั่ง 30 ธ.ค. 2026) ปุ่ม E ปุ่มเดียวทำเควสทั้งวง · กติกาอยู่ใน logic/quest-key.ts ----------

  /** NPC ที่เควสเพิ่งเสร็จธุระด้วยและยังยืนอยู่ตรงนี้: E ไปต่อ ไม่เปิดคุยคนเดิมซ้ำ */
  private questNpcDone: string | undefined;

  /** คนของเควสที่อยู่ในระยะคุยมาก่อนคนที่ใกล้กว่า (มีนา ไค ลูน่า ยืนติดกัน) · เสร็จธุระแล้วยังเป็นคนเดิมจนเดินออก */
  private questNpcHere(me: Vec2 | undefined): NpcDef | undefined {
    for (const id of [this.storageIntro?.npcHere, this.gift30?.npcHere, this.townMark?.mark.npcId, this.questNpcDone]) {
      const n = id === undefined ? undefined : this.npcs.find((x) => x.id === id);
      if (n && withinTalkRange(n, me)) return n;
    }
    return undefined;
  }

  /** หน้า "ไปต่อ" มีหน้าของคนที่เพิ่งคุยด้วย · ในทุ่งไม่มีคน = ใช้ชื่อหน้าเอง */
  private questFace(page: string): string {
    return (this.town && this.npcInRange) || page;
  }

  /** ข้อมูลเควสกำลังเปลี่ยน: คนใกล้ตัวที่เควสเคยให้มาหา แล้วไม่ต้องหาแล้ว = เสร็จธุระ */
  private questChanged(change: () => void): void {
    const here = this.npcInRange;
    const wanted = () => {
      const p = this.mainQuest?.point;
      return here !== undefined && [p && questPointNpc(p, this.npcs), this.tutorial?.questMark?.npcId, this.classMark?.npcId].includes(here);
    };
    const before = wanted();
    change();
    if (wanted()) this.questNpcDone = undefined;
    else if (before) this.questNpcDone = here;
  }

  /** "ไปต่อ" = นำทางไปขั้นถัดไป (ทางเดียวกับปุ่มนำทางในกล่องเควส) · undefined = ไม่มีที่ต้องไป หรือยังรอเซิร์ฟเวอร์ (ไม่ข้ามขั้น) */
  private questGoOn(): TalkAction | undefined {
    if (this.mainQuest?.waiting || this.tutorial?.waiting) return undefined;
    const status = this.mainQuest?.view?.status;
    const go = this.tutorial?.onward();
    return questGo({
      tutorial: !!this.tutorial?.active, tutorialGo: go, intro: !!this.tutorial?.intro, introGo: go,
      classOpen: !!this.classPath?.open, classGo: this.classPath?.onward(),
      giftOpen: !!this.storageIntro?.open || !!this.gift30?.open, giftGo: this.storageIntro?.open ? this.storageIntro.onward() : this.gift30?.onward(),
      main: status === "locked" ? undefined : status, mainGo: this.mainQuest?.onward(),
    });
  }

  /**
   * (G12.37 เจ้าของสั่ง 31 ธ.ค. 2026 "กดออโต้แล้วหยุดเอง") AUTO ล่าอยู่ = E ไม่พาไปไหน ไม่ว่าล่าให้เควสไหนหรือล่าเอง
   * (เดิมกันเฉพาะตอนล่าให้เควสที่ติดตาม เผลอกด E แล้วเริ่มนำทางและ AUTO หยุด) · ปุ่มนำทางในกล่องเควสยังใช้ได้
   * ไปต่อได้เมื่อรอบนี้ล่าให้เควสหรือบทสอนครบแล้วเท่านั้น
   */
  private get autoHuntsQuest(): boolean {
    if (!this.auto.active) return false;
    const step = this.tutorial?.active ? this.tutorial.flow.event?.step : undefined;
    return step === "hunt-slime" || step === "collect-loot" || !this.auto.questDone;
  }

  /** E (หรือปุ่มแตะบนมือถือ) ทำอะไรตอนนี้ เมื่อไม่มีหน้าคุยเปิดอยู่ */
  private questKeyAct(): QuestKeyAct {
    const npc = this.npcInRange;
    const open = this.shop?.npcId ?? (this.storageWin?.isOpen ? STORAGE_NPC_ID : undefined);
    // ร้านของคนที่เควสเสร็จธุระแล้วไม่กันการไปต่อ (ไปต่อ = ปิดร้านให้) · หน้าต่างอื่นเปิดอยู่ ไม่เดิน
    const covered = !(open !== undefined && open === this.questNpcDone) && (this.touchBlocked() || !!this.classPathPage?.isOpen);
    return questKey({
      waiting: !!this.mainQuest?.waiting || !!this.tutorial?.waiting || !!this.pendingInteracts.find(() => true),
      walking: this.questNav.active || !!this.journey,
      atQuest: !!this.mainQuest?.ready && !this.gift30?.npcHere,
      npc, npcDone: this.questNpcDone, npcOpen: npc !== undefined && npc === open,
      unfinished: this.questNav.unfinished,
      autoHunting: this.autoHuntsQuest,
      canGo: this.link.status === "connected" && this.transferTo === undefined && this.selfPose.kind === "alive" && !this.rivalId && !covered,
      go: !!this.questGoOn(),
    });
  }

  private pressQuestKey(now: number, connected: boolean): void {
    // ช่องตัวเลขหรือช่องพิมพ์: E เป็นตัวอักษร
    if (document.activeElement?.closest("input:not([type=checkbox],[type=radio],[type=range]),textarea,[contenteditable]")) return;
    if (this.helping(now)) return; // (G3.18) E ไม่พาเดินออกระหว่างดึงเพื่อน และไม่กดปุ่มยกเลิก
    const act = this.questKeyAct();
    if (act === "quest") this.mainQuest?.press();
    else if (act === "talk") {if(this.town)this.requestInteract(this.npcInRange!,now,connected);else this.openFieldContact(this.npcInRange!);}
    else if (act === "go") {
      this.uiSound("click");
      const go = this.questGoOn();
      this.closeShop();
      this.closeStorage();
      go?.onPress();
    } else if (act === "nobody" && this.town) this.hud.notice(TH.town.nothingNear, "info");
    else if (act === "none" && this.autoHuntsQuest && !this.questNav.active && this.questGoOn()) this.hud.notice(TH.r8.autoKeepsE, "info");
  }

  /** ความคืบหน้าภารกิจจากเซิร์ฟเวอร์ (ส่งตอนเข้าห้องและเมื่อเปลี่ยน) ตัวติดตามและกระดานแสดงตามนี้อย่างเดียว */
  private onQuest(e: QuestEvent): void {
    const before = this.trackerLines;
    this.trackerLines = questLines(e?.quests ?? []);
    this.questLog.push({ at: performance.now(), quests: this.trackerLines });
    if (this.questLog.length > 50) this.questLog.shift();
    const done = newlyCompleted(before, this.trackerLines);
    for (const q of done) this.hud.notice(TH.town.questComplete(q.title), "good");
    if (done.length > 0) this.uiSound("quest");
    this.chatQuestProgress(before, this.trackerLines);
    this.hud.setQuests?.(this.questTrackerLines());
    if (this.board?.isOpen) this.board.update(this.questTrackerLines());
  }

  /**
   * (แชมป์ G10.19) บรรทัดในตัวติดตามภารกิจ: ระหว่างบทสอน = ขั้นปัจจุบัน (ตัวเลขจากเซิร์ฟเวอร์) · ธงจบกำลังขึ้น = ว่าง
   * หลังจากนั้น = ภารกิจเดิมจาก S2C.quest (หัวหน้า 16 ธ.ค.)
   */
  private cancelMainNavigation():void {
    this.huntArrival=undefined;
    if(!this.pendingMainPoint&&!this.mainWalkActive)return;
    this.pendingMainPoint=undefined;this.mainWalkActive=false;
    this.autoWalk.stopAutoWalk();this.clickMove.cancel("replaced",this.selfPos(),performance.now());
  }
  /** (แชมป์ G5.84) หน้าเส้นทางอาชีพ Novice → Warrior / Archer / Mage · สร้างครั้งแรกที่เปิด */
  private openClassPath():void {
    this.classPathPage??=new ClassPathPage(document.body,{
      player:()=>{const me=this.link.state?.players?.get(this.link.sessionId);return me?{name:me.name,level:me.level}:undefined;},
      growth:()=>this.lastGrowth,
      paths:()=>classPaths({warrior:WARRIOR_PATH,archer:ARCHER_PATH,mage:MAGE_PATH,assassin:ASSASSIN_PATH,cleric:CLERIC_PATH}),
      state:()=>{
        const level=this.link.state?.players?.get(this.link.sessionId)?.level??0;
        if(this.growthJob!=="novice")return "classed";
        if(level<CLASS_CHOICE_LEVEL)return "level";
        return this.classPath?.locked?"trainer":"ready";
      },
      choose:job=>this.sendClassChange(job),
      goToTrainer:()=>this.goToTrainer(),
      // (G15.49) ภาพ Novice ช่องซ้าย = ภาพเดียวกับหน้าตัวละคร (เฉพาะตอนยังเป็น Novice)
      portrait:()=>this.growthJob==="novice"?this.world.outfitPortrait?.()?.url:undefined,
    });
    this.classPathPage.show();
  }
  /** (G10.65) ! เหนือครูนาเดียตอนเควสเลือกเส้นทางอาชีพเปิด */
  /** เครื่องหมายเหนือหัว NPC ในเมืองตอนนี้ (มีได้จุดเดียว) */
  private get townMark() {
    return this.town ? townMark({ classMark: this.classMark ?? this.storageIntro?.mark ?? this.gift30?.mark, tutorial: this.tutorial?.questMark, intro: this.tutorial?.intro, main: this.mainQuestMark }) : this.mainQuestMark ? {mark:this.mainQuestMark,main:true} : undefined;
  }
  private get classMark():{npcId:string;kind:"accept"}|undefined {
    return this.classPath?.open?{npcId:CLASS_TRAINER_ID,kind:"accept"}:undefined;
  }
  /** (G10.65) กดปุ่มเลือกอาชีพก่อนคุยกับครู: บอกเหตุผลแล้วพาไปหาครูนาเดีย (ข้ามแมพได้) */
  private goToTrainer():void {
    this.hud.notice("ไปคุยกับครูนาเดียที่ลานฝึกในเมืองก่อน แล้วจึงเลือกอาชีพได้","warn");
    this.classPath?.press();
  }
  /** (G11.121) หัวหน้าหรือรองหัวหน้ากด "นำทางไปกระดาน" ในหน้าต่างกิลด์ (ข้ามแมพได้) */
  private goToGuildBoard():void {
    const board=NPC_BY_ID.get("quest-board");
    if(!board)return;
    this.beginQuestWalk("guild");
    this.navigateMainQuest({id:board.id,mapId:board.mapId,x:board.x,y:board.y,label:board.name});
  }
  /** (G10.67) ยืนรอประตูอยู่ ตัวเดินตามคลิกหยุดแล้ว จึงไม่มี onStop มาบอกว่าผู้เล่นคุมเอง ล้ม หรือหลุด */
  private dropGateWalk():void {
    this.pendingMainPoint=undefined;
    if(this.autoWalk.waiting)this.autoWalk.stopAutoWalk();
  }
  /**
   * (G10.67) ปุ่ม "นำทาง" ในกล่องเควส = ผู้เล่นสั่งเดินเอง ใช้ทางเดียวกับคลิกขวาเดิน: หยุด AUTO (ข้อความเดิมของ AUTO)
   * เลิกเดินทางจากแผนที่โลก และเลิกติดตามสมาชิก · เดิม AUTO แย่งเดินทันที ปุ่มเหมือนไม่ทำงาน
   */
  private beginQuestWalk(owner:QuestNavOwner):void {
    this.huntArrival=undefined;
    this.cancelJourney();
    this.auto.stop("กลับมาควบคุมเอง");
    this.party.ownMove();
    this.followSteering=false;
    this.questNav.take(owner);
  }
  private navigateMainQuest(point:MainQuestPoint):void {
    this.talk?.close();
    const me=this.selfPos();if(!me)return;
    if(point.mapId!==this.mapId){
      this.pendingMainPoint=undefined;
      // (G10.62) แมพที่ไม่ติดกัน (เช่นเมือง → ป่า): เดินไปประตูของแมพถัดไปในเส้นทางก่อน ถึงแล้วค่อยเดินทอดต่อ
      const hop=nextHop(this.mapId,point.mapId)??point.mapId;
      if(this.autoWalk.startAutoWalk({kind:"gate",mapId:this.mapId,toMapId:hop})){this.pendingMainPoint=point;this.pendingMainFrom=this.mapId;}
    }else{
      this.mainWalkActive=this.clickMove.start(me,this.clickTarget(point),performance.now());
      const rec=this.mainWalkActive?this.clickMove.log.at(-1):undefined;
      this.questWalk=rec&&{rec,point};
    }
  }
  /** (G12.31) การเดินของกล่องเควสที่ไปจุดหมายบนแมพนี้ */
  private questWalk?:{rec:unknown;point:{mapId:string;x:number;y:number}}|undefined;
  /** (G12.31) เดินถึงจุดหมายของเควสแล้ว รอเปิด AUTO ให้ (ถ้าขั้นนี้เป็นล่ามอน) */
  private huntArrival?:{mapId:string;x:number;y:number}|undefined;
  private huntTried=false;
  /** มอนที่เควสในกล่องให้ล่าตอนนี้บนแมพนี้: บทสอนของมีนาก่อน ไม่งั้นเควสหลักหรือเควสภูมิภาคที่ตามอยู่ */
  private trackedHunt() {
    if(this.mainQuest?.view?.questId===CLASS_POWER_ID)return questHunt(this.mainQuest.view,this.mapId);
    return this.tutorial?.active?tutorialHunt(this.tutorial.flow.event,this.mapId):questHunt(this.mainQuest?.view,this.mapId);
  }
  /** (G12.31) ถึงจุดล่า หรือโดนมอนตีตอนใกล้ถึง (ในวง QUEST_HUNT_NEAR) = เปิด AUTO ให้ทำเควสนั้น */
  private frameQuestHunt():void {
    const me=this.selfPos();
    if(!me||this.transferTo!==undefined)return;
    const near=(p:{mapId:string;x:number;y:number})=>p.mapId===this.mapId&&Math.hypot(p.x-me.x,p.y-me.y)<=QUEST_HUNT_NEAR;
    if(this.auto.hurtNow&&!this.huntTried){
      const mob=this.autoWalk.autoWalking&&this.autoWalk.log.at(-1)?.target.kind==="monster"?this.clickMove.route?.at(-1):undefined;
      const goal=mob?{mapId:this.mapId,x:mob.x,y:mob.y}:this.questWalk?.point;
      if(goal&&near(goal)&&this.trackedHunt())this.huntArrival=goal;
    }
    const at=this.huntArrival;
    if(!at)return;
    // ถึงแล้วแต่ผู้เล่นสั่งเดินไปที่อื่นเอง (ระหว่างรอปิดหน้าต่าง) = ไม่เปิด
    const left=this.clickMove.active&&!this.questWalk&&!this.autoWalk.autoWalking;
    const hunt=!left&&near(at)&&this.selfPose.kind==="alive"?this.trackedHunt():undefined;
    if(!hunt)this.huntArrival=undefined;
    else if(this.auto.startForQuest(hunt)){
      this.huntArrival=undefined;
      // เปิดไม่ได้และบอกเหตุผลแล้ว: โดนตีซ้ำระหว่างเดินรอบนี้ไม่บอกอีก
      this.huntTried=!this.auto.active;
    }
  }
  private frameMainQuest():void {
    this.frameQuestHunt();
    const pend=this.pendingMainPoint;
    if(pend&&this.transferTo===undefined&&(pend.mapId===this.mapId||(this.mapId!==this.pendingMainFrom&&!this.autoWalk.autoWalking))){
      this.pendingMainPoint=undefined;this.navigateMainQuest(pend);
    }
    this.frameSurvey();
    const point=this.mainQuest?.point;
    this.mainQuestMark=undefined;
    if(!point||point.mapId!==this.mapId||this.tutorial?.ownsTracker)return;
    // (แชมป์ G10.60 G10.64) จุดหมายที่เป็นคน: ! / ? เหนือป้ายชื่อ · จุดอื่นไม่มีป้ายลอย (นำทาง กรอบเควส แผนที่ย่อ)
    this.mainQuestMark=mainQuestMarker(point,this.npcs,!!this.mainQuest?.view?.canAccept).mark;
  }
  /** (G10.87) จุดสำรวจของเควส: แสง ไอคอน แถบเวลา · AUTO ที่ล่าอยู่ในระยะจุดเริ่มสำรวจเอง */
  private frameSurvey():void {
    const q=this.mainQuest,point=this.tutorial?.ownsTracker?undefined:q?.surveyPoint;
    const until=q?.surveyUntil;
    this.world.setSurvey?.(point&&{point,...(until===undefined?{}:{bar:surveyBar(until,this.serverNow)})});
    const now=performance.now();
    if(!point||!this.auto.active||now<this.autoSurveyAt||!q?.surveyReady||this.selfPose.kind!=="alive"||this.helping(now))return;
    const me=this.link.state?.players?.get(this.link.sessionId);
    // เลือดน้อย: ให้ AUTO สู้หรือดื่มยาก่อน ไม่ยืนนิ่งกลางฝูง
    if(!me||me.hp*2<me.maxHp)return;
    this.autoSurveyAt=now+AUTO_SURVEY_RETRY_MS;
    q.press();
  }
  private autoSurveyAt=0;
  private questTrackerLines(): QuestLine[] {
    const t = this.tutorial;
    // (G10.67) เควสละกล่อง ปุ่มของเควสไหนอยู่ในกล่องของเควสนั้น
    const withGuide = (line: QuestLine, guide: QuestGuide | undefined): QuestLine => (guide ? { ...line, guide } : line);
    // (G10.65) เควสเลือกเส้นทางอาชีพขึ้นบนสุดเมื่อเปิด (แม้เควสหลักยังไม่จบ)
    const classLine = this.classPath?.line;
    const out: QuestLine[] = classLine ? [withGuide(classLine, this.classPath?.guide)] : [];
    // (G10.84) ของขวัญ Lv 30 ต่อจากเควสเลือกเส้นทางอาชีพ
    const storageLine=this.storageIntro?.line;
    if(storageLine)out.push(withGuide(storageLine,this.storageIntro?.guide));
    const giftLine = this.gift30?.line;
    if (giftLine) out.push(withGuide(giftLine, this.gift30?.guide));
    if (!t?.ownsTracker) {
      const line = this.mainQuest?.line;
      // (G10.72) เควสเลือกทำรู้จักร้านยา: กล่องของตัวเอง เควสหลักยังอยู่ครบ
      const potion = t?.intro ? t.questLine : undefined;
      if (potion) out.push(withGuide(potion, t!.guide));
      if (!line) return [...out, ...this.trackerLines];
      // (G10.68) กล่องเลือกเส้นทางอาชีพบอกการเลือกอาชีพแล้ว ไม่ขึ้นกล่อง "ก้าวต่อไป · กด C" ซ้ำ
      if (classLine && line.questId === NEXT_CHOOSE_CLASS) return out;
      return [...out, withGuide(line, this.mainQuest?.guide)];
    }
    if(this.mainQuest?.view?.questId===CLASS_POWER_ID&&this.mainQuest.line)out.push(withGuide(this.mainQuest.line,this.mainQuest.guide));
    const line = t.questLine;
    if (line && this.canMeetClerk) return [...out, withGuide({ ...line, objective: handWords("กด E คุยกับมีนาเพื่อรับเควส", "แตะปุ่มคุยเพื่อรับเควสจากมีนา") }, this.meetClerk)];
    return [...out, ...(line ? [withGuide(line, t.guide)] : [])]; // ถึง Lv 10 ทั้งที่ยังไม่ทำเควสแรก: เห็นทั้งสองเควส
  }

  /** ได้ตั๋วย้ายแมพ: link ออกห้องเดิมแล้วเข้าห้องใหม่เอง ฉากแสดงจอเปลี่ยนแมพจนตัวเราโผล่ในแมพใหม่ */
  /** ปุ่มเดินที่กดอยู่จริงตอนนี้ */
  private rawMoveKeys(): MoveKeys {
    return { up: this.keys.W.isDown, down: this.keys.S.isDown, left: this.keys.A.isDown, right: this.keys.D.isDown };
  }

  /** (G8.42) เวลาที่เหลือก่อนวาร์ปได้ */
  private readonly warpCalm = new WarpCalm();

  /** (G8.18) กดวาร์ปในหน้าแผนที่โลก */
  private requestWarp(mapId: string): void {
    if (this.link.status !== "connected" || this.transferTo !== undefined) return this.hud.notice("รอสักครู่ แล้วลองใหม่", "info");
    // (G8.42) ยังสู้อยู่: บอกเวลา ไม่หยุด AUTO หรือนำทางทิ้งเปล่า ๆ
    const wait = this.warpCalm.text(performance.now(), this.auto.active);
    if (wait) return this.hud.notice(wait, "info");
    this.cancelJourney();
    this.auto.stop("วาร์ป");
    if (!this.link.sendWarp?.({ requestId: this.newRequestId(), toMapId: mapId })) this.hud.notice("วาร์ปไม่ได้ในตอนนี้", "info");
  }

  private onWarpResult(e: WarpResult): void {
    if (e.ok) {
      this.worldMap?.close();
      this.hud.notice(`วาร์ปแล้ว · -${e.cost} เหรียญ`, "info");
      return;
    }
    if (e.reason === "in-combat") {
      const now = performance.now();
      this.warpCalm.refused(e.leftMs ?? WARP_CALM_MS, now);
      this.hud.notice(this.warpCalm.text(now, this.auto.active) ?? TH.atlas.fighting(1), "info");
      return;
    }
    const why: Record<string, string> = {
      coins: `เหรียญไม่พอ ต้องใช้ ${WARP_COST} เหรียญ`, busy: "กำลังย้ายแมพอยู่", dead: "ตัวละครล้มอยู่ วาร์ปไม่ได้",
      "same-map": "อยู่ที่แมพนี้แล้ว", "bad-map": "วาร์ปไปที่นี่ไม่ได้", "not-visited": TH.atlas.notVisited, unavailable: "ระบบวาร์ปยังใช้ไม่ได้",
    };
    this.hud.notice(why[e.reason ?? ""] ?? "วาร์ปไม่สำเร็จ", "info");
  }

  private onTransfer(e: TransferEvent): void {
    this.uiSound("warp");
    this.mapClick = undefined;
    if (this.journey && !this.journey.transfer(e.fromMapId, e.toMapId, e.linkId, performance.now())) {
      this.cancelJourney("หยุดนำทาง เพราะเข้าประตูอื่น");
    }
    this.auto.stop("เปลี่ยนแผนที่");
    this.transferTo = e.toMapId;
    this.transferJoined = false;
    this.transferJoinedAt = undefined;
    // ลืมทิศที่ส่งไปแล้ว: ห้องใหม่ได้ "หยุด" ตอนเข้า ไม่ได้ทิศที่ค้างจากแมพเก่า
    this.moves.force({ x: 0, y: 0 });
    this.heldBlock.blockHeld(this.rawMoveKeys());
    this.clickMove.cancel("transfer", this.selfPos(), performance.now());
    this.transferLog.push({ at: performance.now(), from: e.fromMapId, to: e.toMapId, roomName: e.roomName, linkId: e.linkId });
    if (this.transferLog.length > 20) this.transferLog.shift();
    this.talk?.close();
    this.board?.close();
    this.worldMap?.close();
    this.closeShop();
    this.closeStorage();
    this.transferScreen?.show(mapNameOf(e.toMapId), e.toMapId);
  }

  /**
   * ถึงแมพใหม่แล้ว (เข้าห้องใหม่และห้องส่งตัวเรามา) จางจอเปลี่ยนแมพออก
   * ไม่ผูกกับแมพปลายทางในตั๋ว: ถ้าเซิร์ฟเวอร์พาไปห้องอื่นแทน (JOIN_REDIRECT_CODE) ก็บอกชื่อแมพที่ถึงจริง
   * (G9.77) จอโหลดเปิดเมื่อของในจอที่จุดมาถึง (พื้น ของประกอบ ประตู คน มอน) โหลดและวาดลงจอแล้วเท่านั้น
   *   ระหว่างนั้น transferTo ยังอยู่: ไม่ส่งเดิน/ตี ไม่นับปุ่ม นำทางข้ามแมพรอ แล้วไปต่อเมื่อจอปิด
   */
  private checkArrival(connected: boolean, state: FieldStateLike | undefined): void {
    if (!this.transferTo) return;
    const here = this.transferJoined && connected && state?.mapId && this.self ? state.mapId : undefined;
    const screen = this.transferScreen;
    if (screen?.isShown) {
      // ฉากสร้างแมพที่ตัวเราอยู่แล้ว (applyMap) ถึงนับของในจอ
      const items = here !== undefined && this.mapId === here ? (this.world.mapChangeItems?.() ?? { done: 1, total: 1, failures: 0 }) : undefined;
      const open = screen.tick(
        this.link.status,
        {
          joined: this.transferJoined && connected,
          ...(here ? { mapId: here, mapName: mapNameOf(here) } : {}),
          ...(items ? { items, rest: this.coverRest(itemsCoverage(items) >= 1) } : {}),
          // (G9.82) เพดานเท่าจอแรก: แมพมีมอน 55 วินาที เมือง 75 วินาที นับจากได้ห้องใหม่
          ...(this.transferJoinedAt !== undefined ? { joinedAt: this.transferJoinedAt } : {}),
          maxMs: mapCoverLimit(here ?? this.transferTo),
        },
        () => this.world.retryArt?.() ?? 0,
      );
      if (!open) return;
    }
    if (!here || !state?.mapId) return;
    // ปุ่มที่กดค้างตอนมาถึง (รวมที่กดระหว่างจอเปลี่ยนแมพ) ต้องปล่อยก่อนถึงจะเดินได้
    this.heldBlock.blockHeld(this.rawMoveKeys());
    this.transferTo = undefined;
    this.transferJoined = false;
    this.transferJoinedAt = undefined;
    // (G9.77) จอโหลดเปิดแล้ว: บอกห้องว่าเริ่มเล่น (จบช่วงกันโดนตอนมาถึง ห้องทุ่งเท่านั้น)
    this.link.sendArrived?.();
    // (G9.77) ระหว่างจอขึ้นปุ่มถูกกันไว้ทั้งหมด: ทิ้งปุ่มที่กดค้างไว้ในคิว ไม่ให้ทำงานตอนจอปิด
    this.keyTaps.clear();
    const last = this.transferLog[this.transferLog.length - 1];
    if (last && last.arrivedAt === undefined) {
      last.arrivedAt = performance.now();
      last.arrivedMap = state.mapId;
      last.heldBlocked = this.heldBlock.active;
    }
    const result = this.journey?.arrive(state.mapId);
    if (result === "next") this.walkToGate();
    else if (result === "unexpected") this.cancelJourney("หยุดนำทาง เพราะแผนที่เปลี่ยน");
    else if (result === "done") {
      this.cancelJourney();
      this.hud.notice("ถึง" + mapNameOf(state.mapId) + "แล้ว", "good");
    }
  }

  /**
   * (G9.87 เจ้าของสั่ง 24 ธ.ค.) ของที่จอโหลดรอหลังของในจอครบ 0–1: กล่องคุย ใบเควส ภาพผู้พูดของแมพนี้
   * ภาพของหน้าต่างที่รออยู่ในคิว และไฟล์ที่เหลือของแมพ (G9.88) · กล่องคุยเริ่มโหลดพร้อมของในจอ
   */
  // (G9.100) แผ่นหมวก (hatSheetItems) นับเฉพาะเมื่อมีคนในแมพสวมหมวกฝึก · ไม่มีใครสวม = โหลดหลังจอปิด
  private coverRest(viewReady: boolean): number {
    this.entryPictures.start(TALK_PICTURES);
    if (!viewReady) return 0;
    this.restOpen = true;
    this.entryPictures.start([questMonsterSheetUrl()]);
    const faces: RestItems = { done: 0, total: this.npcs.length };
    for (const n of this.npcs) if (this.world.speakerArt?.({ x: n.x, y: n.y }) !== "loading") faces.done++;
    // (G18.12) ภาพที่จ่ายแค่ครั้งแรก: สกิลของอาชีพเรา ภาพโดน สตัน ตายของมอนชนิดในแมพ เลขดาเมจ เลเวลอัป แสงของตก
    // ตัวลองอาชีพ (?archer=1 / ?mage=1) มีรหัสอาชีพเดิม (hunter-trainee) แต่เล่นด้วยท่าของอาชีพที่ลอง
    const me = this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId) : undefined;
    // (G18.119) Cleric มี mageTrial ด้วย (ร่ายทางเดียวกับ Mage): ถาม clericTrial ก่อน ไม่งั้นเตรียมเวทของ Mage แทน
    const jobId = me?.archerTrial ? "archer" : me?.assassinTrial ? "assassin" : me?.clericTrial ? "cleric" : me?.mageTrial ? "mage" : this.growthJob;
    this.firstUse?.plan({ jobId, monsterTypes: this.mapMonsterTypes() });
    return restShare(this.entryPictures.items(), pictureItems(), faces, this.world.hatSheetItems?.(), this.world.mapRestItems?.(), this.firstUse?.items());
  }

  /** (G18.12) ชนิดมอนที่ห้องนี้ส่งมา (ห้องที่ส่งเฉพาะมอนใกล้ตัว = ชนิดรอบตัวเรา) */
  private mapMonsterTypes(): string[] {
    const types = new Set<string>();
    this.link.state?.monsters?.forEach((m) => { if (!isTownDummy(m)) types.add(m.typeId); });
    return [...types];
  }

  private *targetCandidates(): Generator<TargetCandidate> {
    const id=this.rivalId;
    if(id){
      const rival=this.others.get(id);
      if(rival) yield {id,x:rival.rx,y:rival.ry,alive:true};
      return;
    }
    const state = this.link.state;
    for (const [key, r] of this.monsters) {
      const m = state?.monsters?.get(key);
      if (!m) continue;
      yield { id: key, x: r.rx, y: r.ry, alive: m.mode !== "dead" && m.hp > 0 };
    }
  }

  /** คืน true เมื่อส่งคำขอแล้ว */
  private tryAttack(kind: AttackKind, mouse: Vec2, targetId: string | undefined, now: number, connected: boolean, fresh: boolean, skillId: string = GAME_RULES.skillMoveId): boolean {
    const me = this.selfPos();
    if (!me) return false;
    if (!connected) {
      if (fresh) this.hud.notice(TH.notConnected, "warn");
      return false;
    }
    // ล้มอยู่: บอกครั้งเดียวต่อคลิก · กำลังลุก (ไม่ถึงครึ่งวินาที): เงียบไว้ กดค้างก็ออกท่าเองเมื่อลุกเสร็จ
    if (this.selfPose.kind !== "alive") {
      if (fresh && this.selfPose.kind === "down") this.hud.notice(rejectText("dead"), "warn");
      return false;
    }
    // (ลูกทีม ก 14 ธ.ค.) มานาไม่พอ: ไม่ส่ง ไม่เล่นท่าที่เซิร์ฟเวอร์จะปฏิเสธ · เซิร์ฟเวอร์ตรวจก่อนคูลดาวน์ ที่นี่จึงตรวจก่อนเหมือนกัน
    // (G2.12) ผัง Novice: ดาบกวาด/กระแทกโล่ = ฟันฉับ/โล่ผลัก ใช้มานาตามตาราง Novice (เท่าที่เซิร์ฟเวอร์หัก)
    if (kind === "skill" && this.link.state?.players?.get(this.link.sessionId)?.assassinTrial && (!skillId || !KNIFE_MOVES.has(skillId) || !this.knownSkillRanks?.[skillId])) return false;
    if (kind === "skill" && this.knownMp !== undefined && this.knownMp < skillMpOf(skillId, this.knownSkillRanks, this.skillTree === "novice")) {
      if (fresh) this.hud.notice(rejectText(REJECT_NO_MP), "warn");
      this.mpBlocked += 1;
      return false;
    }
    // (G15.89) ท่า Soul Binder ยังไม่จบ: ห้องไม่รับตีธรรมดา
    if (kind === "basic" && performance.now() < this.soulBusyUntil) return false;
    // ส่งเมื่อคาดว่าเซิร์ฟเวอร์จะรับ (ท่าเดิมจบ หรือเหลือไม่เกินช่วงที่เซิร์ฟเวอร์จำคำขอไว้) กดค้างไว้ก็ออกท่าเองเมื่อถึงเวลา
    const plan = this.gate.plan(kind, this.serverNow + this.link.rttMs() / 2, skillId);
    if (!plan) return false;

    // หันไปทางเป้าที่ล็อก (ตีปกติ = ตัวที่ใกล้เมาส์ · สกิล = ตัวที่ใกล้ตัวละครที่สุดในระยะ) ไม่มีเป้า = ไปทางเมาส์
    const targetPos = targetId ? this.combatTarget(targetId) : undefined;
    const aimPoint = targetPos ? { x: targetPos.rx, y: targetPos.ry } : mouse;
    const angle = aimAngle(me, aimPoint, this.selfFacing);
    const requestId = this.newRequestId();
    const msg: AttackMessage = { requestId, kind, aimX: Math.round(mouse.x), aimY: Math.round(mouse.y) };
    if (targetId) msg.targetId = targetId;
    if (kind === "skill") msg.skillId = skillId;
    if (!this.link.sendAttack(msg)) return false;
    if (targetId) this.meleeTarget = { id:targetId, until:now+2000 };
    this.stopMapWalk(now);
    // (G10.20) ตี/ใช้สกิลเอง = ผู้เล่นคุมเอง หยุดนำทาง
    this.pendingMainPoint=undefined;
    this.autoWalk.stopAutoWalk();

    this.pendingAttacks.add(requestId, { kind }, now);
    this.gate.sent(requestId, plan);
    // เล่นภาพรอยฟันตอนที่ท่าจะเริ่มจริง (รอท่าเดิมจบถ้ายังไม่จบ) ไม่รอคำตอบจากเซิร์ฟเวอร์ · เลขดาเมจรอ HitEvent
    const startLocal = now + plan.waitMs;
    if (now >= this.selfAttackUntil) this.selfAttackFrom = startLocal;
    this.selfAttackUntil = startLocal + plan.move.durationMs / plan.rate;
    this.selfAttackMoveId = plan.moveId;
    this.facingLockedUntil = this.selfAttackUntil;
    if (kind === "skill") {
      this.skillLockId = targetId;
      this.skillLockUntil = this.selfAttackUntil;
    }
    // Blink needs a confirmed landing and facing before starting its single cut.
    if(plan.moveId===DAGGERS.lunge.id || plan.moveId===DAGGERS.maze.id)return true;
    this.queueSwing({ at: startLocal, requestId, angle, spec: this.swingSpecFor(moveForClass(plan.move, this.isNovice(this.self?.key)), plan, plan.rate), ...(targetId ? { targetId } : {}) }, now);
    return true;
  }

  private queueSwing(q: QueuedSwing, now: number): void {
    if (this.queuedSwing) this.playQueuedSwing(Number.POSITIVE_INFINITY);
    this.queuedSwing = q;
    this.playQueuedSwing(now);
  }

  private playQueuedSwing(now: number): void {
    const q = this.queuedSwing;
    if (!q || now < q.at) return;
    this.queuedSwing = undefined;
    const from = this.selfPos();
    if (!from) return;
    this.selfFacing = q.angle;
    const actorId = this.self?.key;
    if (!document.hidden) {
      this.world.playSwing({ ...q.spec, from, angle: q.angle, own: true, ...(actorId ? { actorId } : {}) });
      if (actorId && q.hitAngle !== undefined) this.world.setSwingAngle?.(actorId, q.spec.moveId, q.hitAngle);
    }
    this.noteSwing({ at: performance.now(), own: true, moveId: q.spec.moveId, angle: q.angle, requestId: q.requestId, ...(q.targetId ? { targetId: q.targetId } : {}) });
  }

  /** ภาพรอยฟันจากตารางท่า: ระยะไกลสุดของจังหวะในท่า ความกว้างพัดของสกิล */
  private swingSpecFor(move: MoveDef, plan: Pick<ActionPlan, "kind" | "comboIndex">, rate = 1): QueuedSwing["spec"] {
    const reach = Math.max(0, ...move.beats.map((b) => b.reach));
    const spec: QueuedSwing["spec"] = {
      kind: plan.kind,
      moveId: move.moveId,
      durationMs: Math.min(move.durationMs / rate, TUNING.maxSwingMs),
      reach,
      arc: move.spread ?? TUNING.basicSwingArc,
    };
    if (plan.comboIndex !== null) spec.comboIndex = plan.comboIndex;
    // (G4.28) ตีไว: ท่าทางเล่นเร็วขึ้นเท่าที่เซิร์ฟเวอร์ใช้ (ท่าของเราที่ทายไว้ใช้ค่าจาก S2C.growth)
    if (rate !== 1) spec.rate = rate;
    return spec;
  }

  /** แปลงเวลาเซิร์ฟเวอร์เป็นเวลาเครื่องฝั่งที่เรากดปุ่ม (ปุ่มที่กดตอนนี้ไปถึงเซิร์ฟเวอร์ช้ากว่าครึ่งรอบไปกลับ) */
  private toLocal(serverTime: number, now: number): number {
    return now + (serverTime - this.serverNow) - this.link.rttMs() / 2;
  }

  private tryPickup(now: number, dropId: string): void {
    if (this.link.status !== "connected") return;
    const drop = this.link.state?.drops?.get(dropId);
    if (!drop || this.claimedDrops.has(dropId)) return;
    if (this.pendingPickups.find((p) => p.dropId === dropId)) return; // ขอชิ้นนี้ไปแล้ว รอคำตอบ
    const requestId = this.newRequestId();
    if (!this.link.sendPickup({ requestId, dropId })) return;
    // Walking over loot is passive. Keep the current route, including the next leg after a gate.
    this.pendingPickups.add(requestId, { dropId, itemTypeId: drop.itemTypeId, qty: drop.qty, x: drop.x, y: drop.y }, now);
  }

  private expirePending(now: number): void {
    for (const [id, until] of this.claimedDrops) if (now >= until) this.claimedDrops.delete(id);
    for (const { requestId } of this.pendingAttacks.expire(now, TUNING.pendingTimeoutMs)) this.forgetAttack(requestId);
    if (this.pendingPickups.expire(now, TUNING.pendingTimeoutMs).length > 0) this.hud.notice(TH.requestTimeout, "warn");
    if (this.pendingInteracts.expire(now, TUNING.pendingTimeoutMs).length > 0) this.hud.notice(TH.requestTimeout, "warn");
    if (this.pendingSells.expire(now, TUNING.pendingTimeoutMs).length > 0) {
      this.hud.notice(TH.requestTimeout, "warn");
      this.hud.shopOutcome?.({ kind: "sell", ok: false });
      this.refreshShop();
    }
    this.shopReq.expire(now, TUNING.pendingTimeoutMs);
    this.potions.expire(now);
    this.equips.expire(now);
    this.bagCtl.tick(now);
    this.growthReq.expire(now);
    this.storage.expire(now);
  }

  // ---------- ข้อความจากเซิร์ฟเวอร์ ----------

  private onAction(e: ActionEvent): void {
    if (!this.roomSeen.firstAction(e.actionId)) return;
    this.actionActors.set(e.actionId, e.actorId);
    if (this.actionActors.size > ACTION_ACTORS_MAX) this.actionActors.delete(this.actionActors.keys().next().value!);
    this.actionMoves.set(e.actionId, e.moveId);
    if (this.actionMoves.size > ACTION_ACTORS_MAX) this.actionMoves.delete(this.actionMoves.keys().next().value!);
    const own = e.actorId === this.link.sessionId;
    // (G5.128) เวท Cleric มาเป็นท่ายิงไม้เท้าปกติ รู้ว่าเป็นท่าไหนจากรหัสคำขอของเรา
    const clericSpell = own && e.requestId !== undefined && this.clericRequest?.requestId === e.requestId ? this.clericRequest.skillId : undefined;
    if (own) this.auto.acted(clericSpell ? { ...e, moveId: clericSpell } : e);
    // (G12.29) มอนง้างท่าใส่เรา: AUTO สู้กลับ
    if (e.actorKind === "monster" && e.targetId === this.link.sessionId) this.auto.struck(e.actorId);
    // (G8.42) ในเมืองมีแต่หุ่นซ้อม ไม่นับว่าสู้
    if (own && !this.town) this.warpCalm.acted(e.moveId, performance.now());
    // (G9.95) เราออกท่า หรือมอนออกท่าใส่เรา = กำลังสู้: โหลดแมพข้างเคียงล่วงหน้าพัก (พักหายใจลึกไม่นับ)
    if (e.moveId !== NOVICE_BREATH && (own || (e.actorKind === "monster" && e.targetId === this.link.sessionId))) this.lineCalm.fight(performance.now());
    // (G2.12) พักหายใจลึก: ไม่มีท่าให้เล่น · ของเรา = คูลดาวน์บนแถบ + บอก HP ที่ฟื้น (HP บนจอมาจากสถานะของเซิร์ฟเวอร์)
    if (e.moveId === NOVICE_BREATH) {
      // (G5.85) วงแสงใบไม้รอบตัวคนใช้ ทุกคนใกล้ ๆ เห็นเหมือนกัน
      if (!document.hidden) this.world.playBreath?.(e.actorId, this.serverNow - e.startedAt);
      if (own) {
        this.breathReadyAt = e.startedAt + (NOVICE_SKILL_BOOK.get(NOVICE_BREATH)?.cooldownMs ?? 0);
        this.hud.notice(TH.hotbar.breathHealed(e.healed ?? 0), "good");
        this.uiSound("potion", e.requestId);
      }
      return;
    }
    const trial = trialMageAttack(e.moveId);
    const pathAction=pathSkill(PathUI.pathOf(e.actorId),e.moveId);
    if ((pathAction || trial || e.moveId === MAGE_BASIC.moveId || e.moveId === ARCHER_BASIC.moveId || e.moveId === VOLLEY.id || e.moveId === PIERCE.id || e.moveId === TEMPEST.id || e.moveId === THORNS.id || e.moveId === SEED.id || e.moveId === BRAND.id || e.moveId === RAIN.id) && e.actorKind === "player") {
      // (G4.28) ตีไว: ยิงปกติ ศรสามดอก ศรฝังเมล็ด ร่ายปกติ สั้นลงตาม ActionEvent.rate (ท่าอื่นไม่มี rate)
      if(own&&pathAction)PathUI.ack(e);
      const duration = (pathAction ? pathAction.ms : trial ? trial.move.durationMs : e.moveId === THORNS.id ? ARCHER_THORNS.durationMs : e.moveId === SEED.id ? ARCHER_SEED.durationMs : e.moveId === RAIN.id ? ARCHER_RAIN.durationMs : e.moveId === BRAND.id ? ARCHER_BRAND.durationMs : e.moveId === TEMPEST.id ? ARCHER_TEMPEST.durationMs : e.moveId === PIERCE.id ? ARCHER_PIERCE.durationMs : e.moveId === VOLLEY.id ? ARCHER_VOLLEY.durationMs :
        e.moveId === ARCHER_BASIC.moveId ? ARCHER_BASIC.durationMs : MAGE_PERIOD_MS) / eventRate(e);
      if (own) {
        if (trial) {
          // (G4.28) คูลดาวน์ตามตัวเร่งที่เซิร์ฟเวอร์ใช้จริง (บัฟเร่ง × ร่ายเวทไว) อ่านจากจังหวะแรกของเหตุการณ์นี้
          this.mage541Ready.set(trialMageCooldownId(e.moveId),e.startedAt+(e.mageCooldownMs ?? trial.move.cooldownMs*spellTimeOf(e,trial.move)));
          if(e.requestId===this.mage541Request) {
            this.mage541Request=undefined;
            this.mage541Action=e.actionId;
            this.mage541Window?.showResult("เริ่มร่ายเวท");
            if(this.mageWindowCast) this.mage541Window?.hide();
            this.mageWindowCast=false;
          }
        }
        if (e.moveId === THORNS.id) this.thornReady = e.startedAt + ARCHER_THORNS.cooldownMs;
        if (clericSpell) {
          this.clericRequest = undefined;
          this.clericReady.set(clericSpell, e.startedAt + skillCooldownMs(clericSpell, this.knownSkillRanks));
          this.clericCastUntil = this.toLocal(e.resolvesAt, performance.now()) + SERVER_TICK_MS;
        }
        if (e.moveId === RAIN.id) this.rainReady = e.startedAt + ARCHER_RAIN.cooldownMs;
        if (e.moveId === BRAND.id) this.brandReady = e.startedAt + ARCHER_BRAND.cooldownMs;
        if (e.moveId === TEMPEST.id) this.tempestReady = e.startedAt + ARCHER_TEMPEST.cooldownMs;
        if (e.moveId === VOLLEY.id) this.volleyReadyAt = e.startedAt + ARCHER_VOLLEY.cooldownMs;
        if (e.moveId === PIERCE.id) this.pierceReady = e.startedAt + ARCHER_PIERCE.cooldownMs;
        this.rangedPeriod = duration;
        this.rangedRequest = undefined;
        this.rangedReady = e.startedAt + duration - Math.max(0,GAME_RULES.inputBufferMs-TUNING.sendSafetyMs);
        const local = performance.now();
        this.selfAttackFrom = this.toLocal(e.startedAt,local);
        this.selfAttackUntil = this.toLocal(e.startedAt+duration,local);
        this.facingLockedUntil = this.selfAttackUntil;
        // (G6.85) ท่าสกิล (ไม่ใช่ยิงธรรมดา) กำลังเล่น: AUTO ยังไม่ถอยจนจบท่า · ยิงธรรมดายืนยันแล้ว = ไม่ค้าง
        this.skillBusyUntil = !clericSpell && (e.moveId === ARCHER_BASIC.moveId || e.moveId === MAGE_BASIC.moveId) ? 0 : this.selfAttackUntil;
      }
      if (!document.hidden && (!own || trial || this.rangedLock === e.targetId)) this.world.rangedCast?.(e,Math.max(0,this.serverNow-e.startedAt));
      this.noteSwing({at:performance.now(),own,moveId:e.moveId,actorId:e.actorId,actionId:e.actionId,angle:e.angle ?? 0,targetId:e.targetId});
      return;
    }
    const matched = own && this.pendingAttacks.take(e.requestId) !== undefined;
    if (own && e.actorKind === "player") this.confirmOwnAction(e, matched);
    // (G5.19) แทงเปิดทางของเรา: เซิร์ฟเวอร์พาตัวไปตามทางนี้ (หยุดก่อนกำแพงแล้ว) ตัวเราเลื่อนตามโดยไม่เทียบตำแหน่ง
    const blink=e.moveId===DAGGERS.lunge.id && e.path;
    if(blink){
      const now=performance.now();
      if(own){
        this.predictor.reset(blink.toX,blink.toY,now);
        this.lastSelfStepAt=now;
        this.selfFacing=e.angle??this.selfFacing;
        this.skillLockId=e.targetId;
      } else {
        const remote=this.others.get(e.actorId);
        if(remote){
          remote.buffer.reset(now,blink.toX,blink.toY);
          remote.rx=blink.toX;remote.ry=blink.toY;
        }
      }
    }
    if (own && e.actorKind === "player" && e.path) {
      this.thrust = { path: e.path, holdUntil: e.path.toAt + this.link.rttMs() + SERVER_TICK_MS + 50 };
    }
    // State has been applied. Do not queue hidden swings, particles or sound for the return frame.
    if (document.hidden) return;
    // ภาพทางพุ่ง (ของทุกคน) · ภาพยังไม่เริ่มก็เก็บไว้ใช้ตอนเริ่ม
    if (e.actorKind === "player" && e.path) this.world.setStrikePath?.(e.actorId, e.moveId, e.path);

    if (e.area) {
      const warnings=[{area:e.area,resolvesAt:e.resolvesAt},...(e.followup?[e.followup]:[])];
      warnings.forEach((warning,index)=>{
        const id=index?e.actionId+":"+index:e.actionId;
        const life=Math.max(0,warning.resolvesAt-e.startedAt)+TUNING.telegraphLingerMs+2000;
        this.telegraphs.set(id,{
          handle:this.world.createTelegraph(warning.area,{hostile:e.actorKind==="monster",...(index===0?{actorId:e.actorId}:{}),moveId:e.moveId,actionId:id}),
          startedAt:e.startedAt,resolvesAt:warning.resolvesAt,dieAtLocal:performance.now()+life,actorId:e.actorId,hostile:e.actorKind==="monster",
        });
      });
    }

    // ท่าของมอนที่ไม่มีวงเตือน (เช่น สไลม์เบียด) ให้ตัววาดเล่นท่าทาง ผลโดนยังมาจาก HitEvent
    if (e.actorKind === "monster" && !e.area) {
      this.world.playMonsterMove?.({
        actorId: e.actorId,
        moveId: e.moveId,
        elapsedMs: Math.max(0, this.serverNow - e.startedAt),
        ...(e.targetId ? { targetId: e.targetId } : {}),
      });
    }

    // ท่าของผู้เล่นที่เรายังไม่ได้เล่นภาพไปก่อน (ของคนอื่น หรือของเราหลังรีเฟรช)
    if (e.actorKind !== "player" || (matched && !blink && e.moveId!==DAGGERS.maze.id)) return;
    const from = own ? this.selfPos() : this.remotePos(this.others.get(e.actorId));
    if (!from) return;
    const target = e.targetId ? this.entityPos(e.targetId) : undefined;
    const fallback = own ? this.selfFacing : (this.link.state?.players?.get(e.actorId)?.facing ?? 0);
    const angle = target
      ? aimAngle(from, target, fallback)
      : (e.angle ?? (e.area && "angle" in e.area ? e.area.angle : fallback));
    const move = moveForClass(getMove(e.moveId, e.comboIndex ?? 0), this.isNovice(e.actorId));
    if (!move) return;
    const kind: AttackKind = isSkillMove(e.moveId) ? "skill" : "basic";
    const spec = this.swingSpecFor(move, { kind, comboIndex: kind === "basic" ? (e.comboIndex ?? 0) : null }, eventRate(e));
    this.world.playSwing({ ...spec, from, angle, own, actorId: e.actorId, elapsedMs: Math.max(0, this.serverNow - e.startedAt) });
    if (kind === "skill" && e.angle !== undefined) this.world.setSwingAngle?.(e.actorId, e.moveId, e.angle);
    if (e.path && !blink) this.world.setStrikePath?.(e.actorId, e.moveId, e.path);
    this.noteSwing({ at: performance.now(), own, actorId: e.actorId, moveId: e.moveId, angle, actionId: e.actionId, ...(e.targetId ? { targetId: e.targetId } : {}) });
  }

  private noteSwing(s: SwingLogEntry): void {
    this.swingLog.push(s);
    if (this.swingLog.length > SWING_LOG_MAX) this.swingLog.shift();
  }

  /** ท่าของเราที่เซิร์ฟเวอร์ประกาศ: จังหวะคอมโบ เวลาจบท่า และคูลดาวน์ที่แท้จริงมาจากตรงนี้ */
  private confirmOwnAction(e: ActionEvent, matched: boolean): void {
    const move = this.gate.confirm(e);
    if (!move) return;
    const now = performance.now();
    const endLocal = this.toLocal(this.gate.endOf(e, move), now);
    if (!matched) this.selfAttackFrom = Math.min(this.selfAttackFrom, this.toLocal(e.startedAt, now));
    this.selfAttackUntil = Math.max(endLocal, this.queuedSwing ? this.selfAttackUntil : endLocal);
    this.confirmedAttackUntil = endLocal;
    // ภาพที่ยังรอเล่นของคำขอนี้: ใช้จังหวะคอมโบที่เซิร์ฟเวอร์เลือกจริง
    const q = this.queuedSwing;
    if (q && q.requestId === e.requestId) {
      const kind: AttackKind = isSkillMove(e.moveId) ? "skill" : "basic";
      q.spec = this.swingSpecFor(moveForClass(move, this.isNovice(e.actorId)), { kind, comboIndex: kind === "basic" ? (e.comboIndex ?? 0) : null }, eventRate(e));
      if (e.angle !== undefined) q.hitAngle = e.angle;
    } else if (matched && e.angle !== undefined) {
      // (G16.8) ภาพเริ่มไปแล้ว: พัดดาบกวาดใช้มุมที่เซิร์ฟเวอร์ตรวจโดน
      this.world.setSwingAngle?.(e.actorId, e.moveId, e.angle);
    }
  }

  /** คำขอโจมตีที่ไม่ได้เกิดขึ้น (ถูกปฏิเสธ หรือหมดเวลา) */
  private forgetAttack(requestId: string): void {
    this.gate.drop(requestId);
    if (this.queuedSwing?.requestId === requestId) this.queuedSwing = undefined;
    this.selfAttackUntil = this.confirmedAttackUntil;
  }

  private onHit(e: HitEvent): void {
    if (!this.roomSeen.firstHit(e)) {
      this.duplicateHitsIgnored++;
      return;
    }
    // (G12.29) โดนมอนตีจริง (รวมที่ท่าเดียวโดนหลายคน): AUTO สู้กลับตัวนั้น
    const striker = e.targetId === this.link.sessionId ? this.actionActors.get(e.actionId) : undefined;
    if (striker !== undefined && this.monsters.has(striker)) this.auto.struck(striker, !e.dodged);
    if (e.targetId === this.link.sessionId) {
      if (e.killed) this.auto.fell(); // (G12.42)
      // (G6.186) มอนตรึงเท้าเรา: ตัวบนจอยืนรอถึงเวลานี้ · ท่าแทงเปิดทางที่ค้างถูกเซิร์ฟเวอร์ตัดแล้ว
      if (e.feetUntil !== undefined && e.feetUntil > this.feetUntil) {
        this.feetUntil = Math.min(e.feetUntil, this.serverNow + 5000);
        this.thrust = undefined;
      }
    }
    // (G3.12) ในเมืองมีแต่หุ่นวัดดาเมจ ซึ่งมีกรอบของตัวเอง
    if (!this.town) this.monsterTrack.hit(e, performance.now(), this.actionActors.get(e.actionId) === this.link.sessionId, isFieldBoss((this.link.state as FieldStateLike | undefined)?.monsters?.get(e.targetId)?.typeId ?? ""));
    // (G8.42) มอนตีเรา (รวมหลบได้) หรือลูกและไฟไหม้ของเราเพิ่งโดนมอน = ยังสู้อยู่
    if (!this.town && (e.targetId === this.link.sessionId || (e.targetKind === "monster" && this.actionActors.get(e.actionId) === this.link.sessionId))) this.warpCalm.fought(performance.now());
    if (e.targetKind === "monster" && this.actionActors.get(e.actionId) === this.link.sessionId) this.bossFight.hit(e.targetId, this.bossView(e.targetId));
    if(e.knife && this.actionActors.get(e.actionId)===this.link.sessionId)this.world.knifeContact?.(e.targetId,e.knife);
    if (e.huntMark && e.huntMark.casterId === this.link.sessionId && !document.hidden) {
      this.world.confirmMark?.(e.targetId,e.huntMark);
    }
    if (e.hunterPulse && e.hunterPulse.casterId === this.link.sessionId && !document.hidden) {
      this.world.hunterPulse?.(e.hunterPulse);
    }
    if (e.dew && !document.hidden) this.world.dewRestore?.(e.dew);
    if (e.burst && !document.hidden) this.world.fireBurst?.(e.burst);
    if (!e.burstHit) this.world.rangedImpact?.(e.actionId, e.hitIndex, e.targetId, e.mageStatus, e.brand ? { ...e.brand, finisher:!!e.burst, remaining:Math.max(0,e.brand.until-this.serverNow) } : undefined,
      e.seed ? {...e.seed, remaining:Math.max(0,e.seed.until-this.serverNow), own:e.seed.casterId===this.link.sessionId} : undefined, e.thorns, e.pillarCenter, e.magePath);
    // A killing shot can arrive one state update before the dead target disappears.
    // Cancel the follow-up and ignore only its stale out-of-range rejection.
    if (e.killed && e.targetKind==="monster" && e.targetId===this.rangedLock && this.rangedPlayer()?.archerTrial) {
      this.retiredArcherRequest = this.rangedRequest;
      this.releaseRanged();
    }
    if (e.actionId===this.mage541Action && e.damage>0) this.mage541Window?.showResult(`โดนเป้า · ${e.damage} ดาเมจ`);
    const onSelf = e.targetId === this.link.sessionId;
    const at = document.hidden ? undefined : onSelf ? this.selfPos() : this.entityPos(e.targetId);
    this.sparWards.absorbed(e.targetId, e.absorbed);
    this.hitLog.push({
      receivedAt: Date.now(),
      actionId: e.actionId,
      hitIndex: e.hitIndex,
      targetId: e.targetId,
      damage: e.damage,
      critical: e.critical,
      hpAfter: e.hpAfter,
      killed: e.killed,
      shown: at !== undefined,
      ...(e.huntMark ? {huntMark:e.huntMark} : {}),
      ...(e.hunterPulse ? {hunterPulse:e.hunterPulse} : {}),
      ...(e.dew ? {dew:e.dew} : {}),
      ...(e.thorns ? {thornCombo:e.thorns.combo} : {}),
      ...(e.seed ? {seedUntil:e.seed.until} : {}),
      ...(e.burst ? {burst:e.burst} : {}),
      ...(e.burstHit ? {burstHit:e.burstHit} : {}),
      ...(e.emberPct ? { emberPct: e.emberPct } : {}),
      ...(e.dodged ? { dodged: true } : {}),
      // (G6.23 e2e) ส่วนโล่ โล่แตก โบนัส สตัน ตามที่ห้องส่ง
      ...(e.absorbed !== undefined ? { absorbed: e.absorbed } : {}),
      ...(e.shieldAfter !== undefined ? { shieldAfter: e.shieldAfter } : {}),
      ...(e.broke ? { broke: true } : {}),
      ...(e.bonusPct ? { bonusPct: e.bonusPct } : {}),
      ...(e.stunUntil ? { stunUntil: e.stunUntil } : {}),
    });
    if (this.hitLog.length > HIT_LOG_MAX) this.hitLog.shift();
    // หลบได้ตอนพุ่ง: ตัววาดโลกลอยคำว่า "หลบ" แทนท่าเจ็บ/เลข 0 ให้ทุกคนเห็น (ลูกทีม ค)
    // คนที่หลบได้: แชท [ต่อสู้] (ลูกทีม ค) + ข้อความสั้น "หลบได้!" (ลูกทีม ง)
    if (e.dodged && onSelf) {
      this.hud.addChat?.({ kind: "combat", text: TH.r8.chatDodged });
      // (G15.16) สวิตช์ "แจ้งเตือนเมื่อหลบสำเร็จ" ปิด = ไม่มีข้อความเด้ง (แชทต่อสู้ยังบันทึก)
      if (displaySettings.on("dodgeText")) this.hud.notice(TH.dash.dodged, "good");
    }
    if (!at) return;
    const attackerId = this.actionActors.get(e.actionId);
    const moveId = this.actionMoves.get(e.actionId);
    this.world.showDamage({
      at,
      amount: e.damage,
      ...(e.burstHit ? {burstHit:true} : {}),
      ...(e.emberPct ? { ember: { actionId:e.actionId, percent:e.emberPct } } : {}),
      critical: e.critical,
      targetKind: e.targetKind,
      onSelf,
      targetId: e.targetId,
      killed: e.killed,
      ...(attackerId ? { attackerId } : {}),
      // (G5.89) ท่าของผลโดนนี้: ภาพเป็นของท่านี้แม้ผู้โจมตีเริ่มท่าใหม่แล้ว
      ...(moveId ? { moveId } : {}),
      actionId: e.actionId,
      ...(e.dodged ? { dodged: true } : {}),
      // (G6.10) ส่วนโล่ โล่แตก โบนัส และสตันที่เหลือ (มีเฉพาะมอนที่มีโล่)
      ...(e.absorbed !== undefined ? { absorbed: e.absorbed } : {}),
      ...(e.broke ? { broke: true } : {}),
      ...(e.bonusPct ? { bonusPct: e.bonusPct } : {}),
      ...(e.stunUntil ? { stunLeftMs: Math.max(0, e.stunUntil - this.serverNow) } : {}),
    });
    if (e.targetKind === "monster") this.monsters.get(e.targetId)?.sprite.flashHit(e.critical);
    if (e.targetKind === "monster" && (e.broke || (e.stunUntil ?? 0) > this.serverNow)) this.cancelTelegraphsOf(e.targetId);
  }

  private onReward(e: RewardEvent): void {
    if (!this.roomSeen.firstReward(e)) return;
    // (G15.39 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) EXP ไม่ขึ้นกลางจออีก: บอกในแชตบรรทัดเดียว Base + Job · เลเวลอัปยังขึ้นกลางจอ
    if (e.leveledUp) this.hud.notice(TH.levelUp(e.level), "good");
    // (G4.45) เลเวลห่างจนได้ 0: บอกเหตุผล ไม่ซ้ำทุกตัวที่ฆ่า
    if (e.expPct === 0) {
      const now = performance.now();
      if (now - this.noRewardAt > NO_REWARD_CHAT_MS) {
        this.noRewardAt = now;
        this.hud.addChat?.({ kind: "combat", text: TH.r8.chatNoReward });
      }
    } else this.hud.addChat?.({ kind: "combat", text: TH.r8.chatExp(e.expGained, e.expPct, e.jobExpGained, e.monsterAbove) });
    if (e.leveledUp) this.hud.addChat?.({ kind: "system", text: TH.r8.chatLevel(e.level) });
  }

  private onPickupResult(r: PickupResult): void {
    if (import.meta.env.DEV) {
      this.pickupLog.push({ receivedAt: Date.now(), dropId: r.dropId, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), ...(r.stack ? { itemTypeId: r.stack.itemTypeId } : {}) });
      if (this.pickupLog.length > 100) this.pickupLog.shift();
    }
    if (r.ok && r.stack) {
      this.bag.set(r.stack.stackId, r.stack);
      this.noteBag();
      this.refreshBag();
    }
    if (r.ok) this.claimedDrops.set(r.dropId, performance.now() + 2000);
    const pending = this.pendingPickups.take(r.requestId);
    if (!pending) return; // คำตอบซ้ำของคำขอเดิม ไม่แจ้งซ้ำ
    if (r.ok) {
      // (G4.26) เงินรอบ AUTO: เซิร์ฟเวอร์ให้ทั้งกองหรือไม่ให้เลย จึงนับจำนวนของกองนั้นตรง ๆ (เทียบกับกระเป๋าจะนับขาดเมื่อเก็บหลายกองติดกัน)
      if (r.stack) this.auto.picked(r.requestId, r.stack.itemTypeId, pending.qty);
      // (G15.36) แถวเล็กเหนือแชต สีตามระดับของ (อุปกรณ์ใช้เกรดของชิ้นนั้น)
      const gotId = r.stack?.itemTypeId ?? pending.itemTypeId;
      if (this.hud.loot) this.hud.loot({ itemTypeId: gotId, name: itemName(gotId), qty: pending.qty, grade: r.stack?.quality?.grade });
      else this.hud.notice(TH.picked(itemName(gotId), pending.qty), "good");
      this.hud.addChat?.({ kind: "loot", text: TH.r8.chatPicked(itemName(r.stack?.itemTypeId ?? pending.itemTypeId), pending.qty) });
      const actorId = this.self?.key;
      if (!document.hidden && actorId) this.world.playPickup?.({ at: { x: pending.x, y: pending.y }, itemTypeId: pending.itemTypeId, actorId });
    }
    else {
      this.walkPickup.failed(r.dropId, r.reason === "bag-full", performance.now());
      this.auto.pickupFailed(r.dropId,r.reason === "bag-full");
      this.hud.notice(r.reason ? TH.pickupFail[r.reason] : rejectText("unknown"), "warn");
    }
  }

  /** (G7.178) จำว่าของชิ้นไหนเพิ่งเข้ากระเป๋า · ยังไม่รู้รหัสตัวละคร = รอ syncPlayers */
  private noteBag(quietType?: string): void {
    const id = this.link.sessionId ? this.link.state?.players?.get(this.link.sessionId)?.id : undefined;
    this.bagUnnoted = !id;
    if (id) bagNews.update(id, this.bag.values(), this.equipped, quietType);
  }

  private onInventory(s: InventorySnapshot, quietType?: string): void {
    if(s.capacity){this.bagMaxSlots=s.capacity.bagSlots;if(this.storageIntro)this.storageIntro.claimed=s.capacity.storageIntro;}
    this.bag.clear();
    for (const stack of s.stacks) this.bag.set(stack.stackId, stack);
    this.bagCtl.cells.fromInventory(s);
    // ผลร้าน/ซื้อ/ใช้ยาบางทางส่งมาเฉพาะกอง: ไม่มี equipped = ของที่สวมไม่เปลี่ยน
    if (Array.isArray(s.equipped)) {
      this.equipped = s.equipped.map((e) => ({ ...e }));
      // (G5.91) กำลังเปลี่ยนอาชีพ: ชุดเดิมบนตัวไว้ก่อน (syncPlayers ตั้งชุดใหม่ตอนสลับ)
      if (this.self && !this.classWatch.holding(this.self.key, performance.now() / 1000)) this.self.sprite.setGear?.(this.appearanceGear());
      this.hud.setEquipped?.(this.equipped.map((e) => ({ ...e, name: itemName(e.itemTypeId) + (e.forgeLevel ? " +" + e.forgeLevel : "") })));
    }
    this.noteBag(quietType);
    this.refreshBag();
  }

  /** ข้อมูลเติบโตของเรา (S2C.growth และผลลงแต้มที่มีข้อมูลทั้งก้อน) · ทุกที่ใช้ค่าล่าสุดจากเซิร์ฟเวอร์ */
  private onGrowth(g: GrowthSnapshot): void {
    if (g.combat?.profile === "novice") {
      this.noviceGrowth=g;
      // (G15.32) ไม่มีแถบเขียวซ้ายจอแล้ว: ปุ่ม "เลือกอาชีพ" ในหน้าตัวละคร (Lv.10 ขึ้นไป) · ปุ่มทดลองเฉพาะ ?novicelab=1 ในเครื่อง
      // (G10.65) ปุ่มเลือกอาชีพในกระเป๋าและหน้าตัวละคร: ยังไม่ได้คุยกับครูนาเดีย = พาไปหาครูก่อน (เซิร์ฟเวอร์ล็อกอยู่แล้ว)
      this.novicePanel ??= new NoviceChoice(action=>{this.link.sendNoviceLab?.({requestId:this.newRequestId(),action});},jobId=>this.sendClassChange(jobId),{
        notice:(text,tone)=>this.hud.notice(text,tone),
        setClassChoice:open=>{this.classChoiceOpen=open&&(()=>this.classPath?.locked?this.goToTrainer():this.openClassPath());this.hud.setClassChoice?.(this.classChoiceOpen);},
      });
      this.novicePanel.update(g,this.link.state?.players?.get(this.link.sessionId)?.level??1);
    }
    this.growthJob = g.jobId;
    this.lastGrowth = g;
    this.classPathPage?.update();
    this.noviceJobLabel = g.combat?.profile === "novice" ? ({novice:"Novice",warrior:"Warrior",mage:"Mage",archer:"Archer",assassin:"Assassin",cleric:"Cleric","soul-binder":"Soul Binder"}[g.jobId] ?? "Novice") : undefined;
    this.ownRate = attackRate(g.combat);
    this.gate.setRate(this.ownRate);
    // (ลูกทีม ก 14 ธ.ค.) เก็บแค่มานาไว้ทาย "no-mp" ก่อนส่งสกิล
    this.maxMp = g.maxMp;
    this.knownMp = g.mp;
    // (ลูกทีม ง เฟส 2) ระดับสกิลใช้ตัดสินว่าสกิลไหนวางบนแถบลัดได้ (เรียนแล้ว)
    if (this.sightMeter) this.sightMeter.dex = g.stats.dex;
    const before = this.skillTree === g.skillTree ? this.knownSkillRanks : undefined;
    this.knownSkillRanks = { ...g.skillRanks };
    this.mageSkillPoints=g.skillPoints;
    this.mageSkillReset=g.mageSkillReset===true;
    this.resetNeedsTicket=g.skillResetNeedsTicket===true;
    this.mage541Window?.setGrowth(this.knownSkillRanks,this.mageSkillPoints,this.resetNeedsTicket);
    // (G5.77 แชมป์) แถบลัดรู้อาชีพจากเซิร์ฟเวอร์: Archer/Mage ที่เปลี่ยนอาชีพจาก Novice ไม่มี ?archer=1 ใน URL
    this.potions.slots.setJob(hotbarJob(g, this.link.state?.players?.get(this.link.sessionId)));
    // (G4.48) รีเซ็ตแต้มแล้ว: สกิลที่ไม่ได้เรียนแล้วออกจากแถบ (AUTO ใช้เฉพาะท่าที่เรียนแล้วบนแถบ)
    if (before && this.potions.slots.forget(before, this.knownSkillRanks)) this.hotbar?.update();
    this.potions.slots.syncArcher(this.knownSkillRanks);
    // (G5.79) Mage ที่เปลี่ยนอาชีพ: สกิลที่เรียนแล้วลงช่องว่างครั้งเดียว (ตัว ?mage=1 ไม่เปลี่ยน)
    this.potions.slots.syncMage(this.knownSkillRanks);
    // (G2.12) ผัง Novice ใช้สกิล Novice บนแถบ (ดาบกวาดที่ค้างในช่อง → ฟันฉับ) · ผัง Warrior กลับกัน
    this.skillTree = g.skillTree;
    this.potions.slots.syncTree(g.skillTree, this.knownSkillRanks);
    this.potions.slots.jobKnown(this.knownSkillRanks); // (G2.26)
    this.showFilled();
    if (before) this.placeLearned(before, this.knownSkillRanks);
    this.hud.setGrowth?.(g);
    if (setBagStrength(g.stats.str)) this.refreshBag(); // (G7.3) STR เปลี่ยน = ความจุกระเป๋าเปลี่ยน
    this.world.setOwnMp?.(g.mp, g.maxMp);
    this.potions.onGrowth(g); // (ยา MP · ลูกทีม ข) รู้มานาไว้ทาย "full-mp"
  }

  /** (G5.121 เจ้าของสั่ง 29 ธ.ค.) สกิลที่เพิ่งเรียนลงแถบและ AUTO เอง · อัปทีละหลายสกิล = ข้อความเดียว */
  private placeLearned(before: Readonly<Record<string, number>>, after: Readonly<Record<string, number>>): void {
    const { fresh, placed, full } = this.potions.slots.learned(before, after);
    if (!fresh.length) return;
    this.auto.learned(fresh);
    this.hotbar?.update();
    const text = full.length ? TH.hotbar.barFull(full.map(skillNameOf).join(" "))
      : placed.length ? TH.hotbar.autoPlaced(placed.map((p) => `${skillNameOf(p.id)} ช่อง ${slotText(p.key)}`).join(" · ")) : undefined;
    if (text) this.hud.notice(text, full.length ? "warn" : "good");
  }

  /** (G5.128) แถบเพิ่งรู้จักอาชีพนี้: สกิลที่เรียนไว้ก่อนแล้วลงช่องว่างให้ครั้งเดียว ติ๊ก AUTO ด้วย แล้วบอกผู้เล่น */
  private showFilled(): void {
    const ids = this.potions.slots.takeFilled();
    if (!ids.length) return;
    this.auto.learned(ids);
    this.hotbar?.update();
    this.hud.notice(TH.hotbar.classFilled(ids.length), "good");
  }

  /** (G16.40) เสียงคำตอบร้านค้าและยา: สำเร็จ = เสียงของเรื่องนั้น · ไม่สำเร็จ = เสียงทำไม่ได้ */
  private resultSound(ok: boolean, kind: string, requestId: string): void {
    this.uiSound(ok ? kind : "deny", requestId);
  }

  /** (G16.40) เสียงของตัวเรา · คำขอเดียวกันดังครั้งเดียว · เสียงทำไม่ได้ห่างกันอย่างน้อย DENY_GAP_MS */
  private uiSound(kind: string, requestId?: string): void {
    if (requestId) {
      if (this.soundedRequests.has(requestId)) return;
      this.soundedRequests.add(requestId);
      if (this.soundedRequests.size > 64) this.soundedRequests.delete(this.soundedRequests.values().next().value as string);
    }
    if (kind === "deny") {
      const t = performance.now();
      if (t < this.denySoundAt) return;
      this.denySoundAt = t + DENY_GAP_MS;
    }
    this.world.playSound?.(kind);
  }
  private readonly soundedRequests = new Set<string>();
  private denySoundAt = 0;

  private onRejected(e: RejectedEvent): void {
    // (G12.35) AUTO พักท่าที่ห้องปฏิเสธซ้ำ ๆ ไม่กดท่าเดิมค้างจนไม่ได้ใช้ท่าอื่น
    this.auto.refused(e.requestId && this.link.skillOfRequest?.(e.requestId), e.reason);
    const asked = e.requestId ? this.link.skillOfRequest?.(e.requestId) : undefined;
    // (G15.89) สกิล Soul Binder: ห้องบอกเหตุผลเป็นข้อความเองแล้ว (soul:error) ไม่บอกซ้ำ
    if (isSoulSkill(asked) && (this.auto.active || e.reason === "busy" || e.reason === REJECT_NO_MP)) return;
    // (G5.128) เวท Cleric ไม่ได้ร่าย: ปลดล็อกแล้วบอกเหตุผล (ระหว่าง AUTO ไม่บอก AUTO ลองใหม่เอง)
    if (e.requestId && this.clericRequest?.requestId === e.requestId) {
      this.clericRequest = undefined;
      this.skillBusyUntil = this.clericCastUntil = 0;
      if (this.rangedRequest === e.requestId) {
        this.rangedRequest = undefined;
        this.rangedReady = this.serverNow + 180;
      }
      if (!this.auto.active && !QUIET_REJECTS.has(e.reason) && performance.now() >= this.rangedNoticeAt) {
        this.hud.notice(e.reason === "mage-no-target" ? SHOT_BLOCKED : rejectText(e.reason), "info");
        this.rangedNoticeAt = performance.now() + 1800;
      }
      return;
    }
    if (e.requestId && this.mage541Request===e.requestId) {
      this.mage541Request=undefined;
      // (G15.72) กดร่ายจากผังแล้วไม่ได้ร่าย: ท่าต่อไปของ AUTO ไม่ปิดผัง
      this.mageWindowCast=false;
      this.skillBusyUntil=0;
      // (G5.113) ไม่ได้ร่าย: ปลดล็อกเหมือน Archer ข้างล่าง ไม่ค้างรอ 1.3 วินาที
      if (this.rangedRequest===e.requestId) {
        this.rangedRequest=undefined;
        this.rangedReady=this.serverNow+180;
      }
      const why=e.reason === "mage-no-target"
        ? "เป้าอยู่นอกระยะหรือมีสิ่งกีดขวาง"
        : e.reason === "unknown-skill" ? "เซิร์ฟเวอร์นี้ยังไม่ได้เปิด Mage 5–4–1" : rejectText(e.reason);
      if (this.mageWindowOpen) this.mage541Window?.showResult(why);
      else if (!this.auto.active && !QUIET_REJECTS.has(e.reason) && performance.now()>=this.rangedNoticeAt) {
        this.hud.notice(e.reason === "mage-no-target" ? SHOT_BLOCKED : why,"info");
        this.rangedNoticeAt=performance.now()+1800;
      }
      return;
    }
    if (e.requestId && this.forging?.requestId === e.requestId) {
      this.forging = undefined;
      this.hud.notice("ตีบวกไม่ได้ ลองเปิดร้านอีกครั้ง", "warn");
      this.refreshShop();
      return;
    }
    if (e.requestId && e.requestId===this.retiredArcherRequest && e.reason==="mage-no-target") {
      this.retiredArcherRequest=undefined;
      return;
    }
    if (e.requestId && this.rangedRequest === e.requestId) {
      this.rangedRequest = undefined;
      this.rangedReady = this.serverNow + 180;
      this.skillBusyUntil = 0;
      if (e.reason === "mage-no-target") {
        if (performance.now() >= this.rangedNoticeAt) {
          this.hud.notice(SHOT_BLOCKED, "info");
          this.rangedNoticeAt = performance.now()+1800;
        }
        return;
      }
    }
    if (e.reason.startsWith("dash-")) this.onDashRejected(e.reason, e.requestId);
    const talk = e.requestId ? this.pendingInteracts.take(e.requestId) : undefined;
    if (talk) {
      this.interactLog.push({ at: performance.now(), requestId: e.requestId!, npcId: talk.npcId, ok: false, reason: e.reason });
      if (QUIET_REJECTS.has(e.reason)) return;
      this.hud.notice(e.reason === "too-far" ? TH.town.tooFar : rejectText(e.reason), "warn");
      return;
    }
    if (this.naming?.onRejected(e)) return;
    if (this.shopReq.onRejected(e.requestId, e.reason)) return;
    if (this.potions.onRejected(e)) return;
    if (this.equips.onRejected(e)) return;
    if (this.growthReq.onRejected(e)) return;
    if (this.storage.onRejected(e)) return;
    if (e.requestId && this.pendingSells.take(e.requestId)) {
      this.hud.shopOutcome?.({ kind: "sell", ok: false });
      this.refreshShop();
      if (!QUIET_REJECTS.has(e.reason)) this.hud.notice(e.reason === "too-far" ? TH.town.tooFar : rejectText(e.reason), "warn");
      return;
    }
    if (e.requestId && this.pendingAttacks.take(e.requestId)) this.forgetAttack(e.requestId);
    this.pendingPickups.take(e.requestId);
    // ถือตั๋วย้ายแมพอยู่ (REJECT_TRANSFERRING): จอเปลี่ยนแมพบอกแล้ว ไม่ขึ้นเป็นข้อผิดพลาด
    if (QUIET_REJECTS.has(e.reason)) return;
    this.hud.notice(rejectText(e.reason), "warn");
  }

  private onStatus(status: LinkStatus, detail?: string, canRetry?: boolean): void {
    if (status !== "connected" && status !== "transferring") this.cancelJourney();
    if (status === "offline" || status === "moved" || status === "stopped") this.dropGateWalk();
    // (G12.15) หลุดแล้วต่อใหม่ภายในราว 2 วินาที AUTO ล่าต่อ · ย้ายห้อง ถูกย้าย หรือเลิกต่อ หยุด "ขาดการเชื่อมต่อ" ทันที
    this.auto.linkStatus(status, performance.now());
    // (ลูกทีม ก รอบ 19) เข้าห้องหมดเวลาติดกัน: ข้อความพร้อมปุ่มลองอีกครั้ง
    const retry = status === "stopped" && canRetry && this.link.retryNow ? () => void this.link.retryNow?.() : undefined;
    const text = retry ? TH.status.joinFailed : status === "reconnecting" && detail ? detail : TH.status[status];
    const hint = status === "offline" || status === "moved" || status === "stopped" ? detail : undefined;
    this.hud.setConnection(status, text, hint, retry ? { label: TH.status.retry, run: retry } : undefined);
    if (status === "connected") {
      if (this.wasDisconnected) this.hud.notice(TH.status.backOnline, "good");
      this.wasDisconnected = false;
    } else if (status === "reconnecting" || status === "offline") {
      this.wasDisconnected = true;
    }
  }

  /** กลับเข้าห้องเดิม: ส่งทิศเดินปัจจุบันและคำขอเก็บของที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ต้องไม่ให้ของซ้ำ) */
  private onReconnected(): void {
    this.link.sendInput(this.moves.force(this.moves.current));
    for (const { requestId, data } of this.pendingPickups.resendAll(performance.now())) {
      this.link.sendPickup({ requestId, dropId: data.dropId });
    }
    // คุยค้างอยู่: ส่งซ้ำด้วยรหัสเดิม เซิร์ฟเวอร์ตอบผลเดิม ภารกิจไม่นับซ้ำ
    for (const { requestId, data } of this.pendingInteracts.resendAll(performance.now())) {
      this.link.sendInteract({ requestId, targetId: data.npcId });
    }
    // ขายค้างอยู่: ส่งซ้ำด้วยรหัสเดิม เซิร์ฟเวอร์ตอบผลเดิม ไม่ขายซ้ำ
    for (const { requestId, data } of this.pendingSells.resendAll(performance.now())) {
      this.link.sendSell?.({ requestId, ...data });
    }
    this.shopReq.resend();
    this.potions.resend();
    this.equips.resend();
    this.bagCtl.resend();
    this.growthReq.resend();
    this.storage.resend();
    this.classNoAnswer();
  }

  /** (G5.117) คำขอเลือกอาชีพไม่ส่งซ้ำ: ต่อเน็ตใหม่หรือเปลี่ยนห้องแล้วปล่อยปุ่ม ไม่ค้างรอคำตอบที่หายไป */
  private classNoAnswer(): void {
    this.classPathPage?.noAnswer();
    this.novicePanel?.noAnswer();
  }

  /** ได้ห้องใหม่: ล้างภาพทั้งหมด แล้วให้เฟรมถัดไปสร้างใหม่จากสถานะใหม่ */
  private onRoomChanged(): void {
    this.potions.onRoomChanged();
    this.equips.onRoomChanged();
    this.bagCtl.resend();
    // (G4.4) เซิร์ฟเวอร์จำคำขอลงแต้มที่สำเร็จข้ามห้อง: ส่งรหัสเดิมซ้ำที่ห้องใหม่ ได้ผลเดิม ไม่หักซ้ำ
    this.growthReq.resend();
    this.storage.onRoomChanged();
    this.storageWin?.close();
    if (this.transferTo) {
      this.transferJoined = true;
      // (G9.82) ห้องเริ่มช่วงกันโดนตอนเราเข้า ก่อนคำตอบนี้มาถึงไม่นาน · ห้องถัดไป (ถูกพาไปห้องอื่น) เริ่มหลังนี้ = นับจากครั้งแรกปลอดภัยกว่า
      // (G9.82 ต่อ · หัวหน้าสั่ง 23 ธ.ค.) "ไม่นาน" ไม่จริงเมื่อเน็ตเต็ม: คำตอบรอคิวหลังไฟล์อื่นได้เกิน 5 วินาที (เพดาน 55 กับช่วงกันโดน 60)
      // นับจากตอนที่ครั้งที่ได้ห้องเริ่มขอแทน (ก่อนเซิร์ฟเวอร์รับเราเสมอ) · ไม่รู้ = ตอนนี้เหมือนเดิม
      this.transferJoinedAt ??= this.link.joinStartedAt ?? performance.now();
      const last = this.transferLog[this.transferLog.length - 1];
      if (last && last.joinedAt === undefined) last.joinedAt = this.transferJoinedAt;
    }
    // (ลูกทีม ก) ห้องใหม่ส่ง growth ตอนเข้า · ระหว่างนั้นไม่ทายมานา
    this.knownMp = undefined;
    this.clearWorld();
    this.link.sendInput(this.moves.force(this.moves.current));
    this.classNoAnswer();
  }

  private clearWorld(): void {
    this.releaseRanged();
    this.rangedReady = this.thornReady = this.rainReady = this.brandReady = this.pierceReady = this.volleyReadyAt = this.tempestReady = 0;
    // (G5.115) เซิร์ฟเวอร์เริ่มคูลดาวน์ใหม่ทุกห้อง: เวท Mage และพักหายใจลึกก็พร้อมใหม่ · คำสั่งที่ค้างจากแมพเดิมไม่ร่ายต่อ
    this.mage541Ready.clear();
    this.breathReadyAt = this.skillBusyUntil = 0;
    this.clericCastUntil = 0;
    this.clericReady.clear();
    this.clericRequest = undefined;
    this.mageQueue.clear();
    this.swordQueue.clear();
    this.soulQueue.clear();
    this.soulBusyUntil = 0;
    this.mageResume = this.mage541Request = undefined;
    this.self?.sprite.destroy();
    this.self = undefined;
    for (const r of this.others.values()) r.sprite.destroy();
    for (const r of this.monsters.values()) r.sprite.destroy();
    for (const d of this.drops.values()) d.destroy();
    for (const t of this.telegraphs.values()) t.handle.destroy();
    this.others.clear();
    this.monsters.clear();
    this.drops.clear();
    this.telegraphs.clear();
    this.predictor.stop();
    this.pendingAttacks.clear();
    this.gate.reset();
    this.queuedSwing = undefined;
    this.selfAttackFrom = Number.NEGATIVE_INFINITY;
    this.selfAttackUntil = Number.NEGATIVE_INFINITY;
    this.confirmedAttackUntil = Number.NEGATIVE_INFINITY;
    this.selfAttackMoveId = undefined;
    this.thrust = undefined;
    this.pendingPickups.clear();
    this.walkPickup.reset();
    this.pickupCandidate = undefined;
    this.pendingInteracts.clear();
    this.claimedDrops.clear();
    this.clock.reset();
    this.serverDelay.reset();
    this.targetedId = undefined;
    this.skillLockId = undefined;
    this.pickupCandidate = undefined;
    this.roomSeen.roomChanged();
    this.actionActors.clear();
    this.levels.clear();
    this.seenDownAt.clear();
    this.selfPose = { kind: "alive" };
    this.lastReconcileTime = Number.NaN;
    this.stateSeenTime = Number.NaN;
    this.clickMove.cancel("map", undefined, performance.now());
    this.rightClick = undefined;
    this.dash.reset();
    this.dashSupported = false;
    this.dashHudReadyAt = Number.NaN;
    this.dashTrails.clear();
    this.dashClock.reset();
  }

  // ---------- HUD ----------

  /** ขนาดแมพปัจจุบัน (จากผังแมพ ไม่มีผังใช้ขนาดแมพแรก) */
  private mapSize(): { width: number; height: number } {
    const layout = layoutFor(this.mapId);
    return layout ? { width: layout.width, height: layout.height } : { width: FIRST_MAP.width, height: FIRST_MAP.height };
  }

  /** แผนที่ใหญ่: M เปิด/ปิด, Esc ปิด · เปิดอยู่ขยับจุดผู้เล่นทุก 100 มิลลิวินาที (เดินต่อได้ระหว่างเปิด) */
  private updateWorldMap(now: number, state: FieldStateLike | undefined, esc: boolean): void {
    const map = this.worldMap;
    if (!map) return;
    if (esc) map.close();
    if (!map.isOpen || now - this.lastWorldMapAt < 100) return;
    this.lastWorldMapAt = now;
    map.setFight(this.warpCalm.text(performance.now(), this.auto.active));
    map.setQuestPins(this.currentQuestPins());
    const sid = this.link.sessionId;
    const others: WorldMapDot[] = [];
    state?.players?.forEach((p, key) => {
      if (key !== sid && !p.disconnected) others.push({ id: key, x: p.x, y: p.y });
    });
    map.update(this.selfPos(), others, state ? this.myView(state)?.level : undefined);
  }

  private updateQuestSigns():void {
    const primary=this.townMark?.mark;
    const marks: {npcId:string;kind:"accept"|"report"}[] = primary?[primary]:[];
    if(!this.tutorial?.ownsTracker)for(const pin of this.currentQuestPins()){
      if(pin.kind==="survey")continue;
      const npc=questPointNpc({...pin,label:pin.label},this.npcs);
      if(npc&&!marks.some(m=>m.npcId===npc))marks.push({npcId:npc,kind:pin.kind});
    }
    if(this.world.setQuestMarks)this.world.setQuestMarks(marks);else this.world.setQuestMark?.(primary);
  }

  private openFieldContact(npcId:string):void {
    if(this.selectQuestAt(npcId))return;
    const npc=this.npcs.find(n=>n.id===npcId&&n.fieldArt);
    if(!npc)return;
    if(!withinTalkRange(npc,this.selfPos())){this.walkToNpc(npc.id);return;}
    this.uiSound("talk");this.talk?.open(npc.id,npc.name,[npc.name.split(" · ")[0]+" — "+npc.lines[0]]);this.talkFrom=this.selfPos();
  }

  private selectQuestAt(npcId:string):boolean {
    if(this.tutorial?.ownsTracker)return false;
    const pin=this.currentQuestPins().find(p=>p.questId&&p.kind!=="survey"&&questPointNpc({...p,label:p.label},this.npcs)===npcId);
    if(!pin?.questId)return false;
    if(this.mainQuest?.view?.questId===pin.questId)this.mainQuest.press();
    else this.mainQuest?.track(pin.questId);
    return true;
  }

  private currentQuestPins(): QuestMapPin[] {
    const extra:QuestMapPin[]=[];
    for(const mark of [this.classMark,this.storageIntro?.mark,this.gift30?.mark,this.tutorial?.questMark]){
      if(!mark)continue;
      const npc=NPC_BY_ID.get(mark.npcId);
      if(npc)extra.push({id:npc.id,mapId:npc.mapId,x:npc.x,y:npc.y,kind:mark.kind,label:npc.name});
    }
    return questMapPins(this.tutorial?.ownsTracker?undefined:this.mainQuest?.view,this.mainQuest?.surveyPoint,extra).filter(p=>p.mapId===this.mapId);
  }

  private worldMapView() {
    const layout = layoutFor(this.mapId);
    const size = this.mapSize();
    return {
      mapId: this.mapId || FIRST_MAP.id,
      mapName: mapNameOf(this.mapId || FIRST_MAP.id),
      width: size.width,
      height: size.height,
      imageUrl: mapArt(this.mapId || FIRST_MAP.id).url,
      markers: layout ? worldMapMarkers(layout) : [],
      npcs: worldMapNpcs(npcsOnMap(this.mapId)),
      questPins: this.currentQuestPins(),
    };
  }

  private updateHud(now: number, state: FieldStateLike | undefined): void {
    const mine = state ? this.myView(state) : undefined;
    if (mine) {
      const rangedPortrait = rangedTrial(mine) ? this.world.rangedPortrait?.(!!mine.archerTrial) : undefined;
      if(this.noviceGrowth)this.novicePanel?.update(this.noviceGrowth,mine.level);
      const duel=this.social.duel;
      const practice=duel?.spar.fighters[duel.me];
      this.hud.setPlayerStats({ appearance:mine.appearance, jobLabel: mine.soulBinder ? "Soul Binder" : mine.clericTrial && clericII ? clericII.title : mine.assassinTrial ? "Assassin" : this.noviceJobLabel, equipmentClass: equipmentClassOf(mine), outfitPortrait: this.world.outfitPortrait?.(), rangedPortrait, name: mine.name, level: mine.level, exp: mine.exp, expToNext: mine.expToNext, hp: practice?.hp ?? mine.hp, maxHp: practice?.maxHp ?? mine.maxHp });
    }
    this.hud.setGuardStatus?.(mine && !this.peaceful && mine.hp>0 ? (mine.guardUntil ?? 0)-this.serverNow : 0, mine?.guardDefPct ?? 0);
    const left = Math.max(0, this.gate.skillReadyAtServer() - this.serverNow);
    this.hud.setSkillText(left > 0 ? TH.skillWait(formatSeconds(left)) : TH.skillReady, left === 0);
    const marked = mine?.archerTrial && mine.hp>0 && !this.peaceful && this.knownSkillRanks?.[MARK.id]
      ? this.rangedLock : undefined;
    this.world.trackMark?.(marked, marked && mine?.markTargetId===marked ? mine.markCount ?? 0 : 0);
    this.sightMeter?.update(now, this.serverNow,
      mine?.archerTrial && !this.peaceful && !this.naming?.open && !this.hud.windowOpen?.() ? mine : undefined,
      this.selfPos(), this.targetCandidates(), this.rangedLock);
    this.hud.setRootsStatus?.(mine?.archerTrial && !this.peaceful ? this.knownSkillRanks?.[ROOTS.id] ?? 0 : 0,
      (mine?.rootShieldUntil ?? 0)-this.serverNow,mine?.rootShield ?? 0);
    this.hud.setBurstStatus?.(mine?.archerTrial && !this.peaceful ? mine.burstRank ?? 0 : 0,(mine?.burstUntil ?? 0)-this.serverNow);
    const wingMs = (mine?.wingUntil ?? 0) - this.serverNow;
    this.hud.setStepStatus?.(mine?.assassinTrial ? mine.stepRank??0 : 0,Math.max(0,(mine?.stepUntil??0)-this.serverNow));
    // (G5.209) เพื่อน Archer ในปาร์ตี้ให้ปีกแก่เราได้ ทุกอาชีพจึงเห็นไอคอน
    this.hud.setWingStatus?.(mine && !this.peaceful ? mine.wingRank ?? 0 : 0,wingMs,!!mine?.archerTrial);
    if (this.rangedPlayer()?.archerTrial) this.hud.setCooldown?.("skill1", Math.max(0,this.pierceReady-this.serverNow), ARCHER_PIERCE.cooldownMs);
    else this.hud.setCooldown?.("skill1", left, getMove(GAME_RULES.skillMoveId)?.cooldownMs ?? 0);
    if (this.isRanged()) this.hud.setCooldown?.("basic", Math.max(0, this.selfAttackUntil-now), this.rangedPeriod);
    else this.hud.setCooldown?.("basic", 0, 0);
    this.updateDashHud();
    if (state && now - this.lastMinimapAt >= 200) {
      this.lastMinimapAt = now;
      this.updateMinimap(state);
    }
    if (now - this.lastPerfAt >= 250) {
      this.lastPerfAt = now;
      this.hud.setPerf({
        fps: this.game.loop.actualFps,
        // (G15.86 เจ้าของสั่ง 2 ม.ค. 2027) ผู้เล่นทั้งเซิร์ฟเวอร์ ไม่ใช่เฉพาะแมพนี้ · เลขมอนเอาออก
        players: this.link.onlineCount?.() ?? state?.players?.size ?? 0,
        played: this.link.playedCount?.(),
        pingMs: this.link.rttMs(),
      });
    }
  }

  /** (G9.105) หน้า NPC บนแผนที่ย่อ: ชุดเดียวกับแผนที่ใหญ่ คำนวณครั้งเดียวต่อแมพ */
  private miniNpcList: { mapId: string; list: ReturnType<typeof worldMapNpcs> } | undefined;
  private miniNpcs(): ReturnType<typeof worldMapNpcs> {
    if (this.miniNpcList?.mapId !== this.mapId) this.miniNpcList = { mapId: this.mapId, list: worldMapNpcs(npcsOnMap(this.mapId)) };
    return this.miniNpcList.list;
  }

  /** มินิแมปจากสถานะเซิร์ฟเวอร์ (ตัวเราใช้ตำแหน่งที่เห็นบนจอ) */
  private updateMinimap(state: FieldStateLike): void {
    if (!this.hud.setMinimap) return;
    const sid = this.link.sessionId;
    const players: MinimapDot[] = [];
    state.players.forEach((p, key) => {
      if (key !== sid && !p.disconnected) players.push({ id: key, x: p.x, y: p.y });
    });
    const monsters: (MinimapDot & { typeId: string })[] = [];
    state.monsters.forEach((m, key) => {
      if (m.mode !== "dead" && !isTownDummy(m)) monsters.push({ id: key, typeId: m.typeId, x: m.x, y: m.y });
    });
    const drops: MinimapDot[] = [];
    state.drops.forEach((d, key) => drops.push({ id: key, x: d.x, y: d.y }));
    const me = this.selfPos();
    const size = this.mapSize();
    const wv = this.cameras.main.worldView;
    this.hud.setMinimap({
      mapId: this.mapId || FIRST_MAP.id,
      mapName: mapNameOf(this.mapId || FIRST_MAP.id),
      width: size.width,
      height: size.height,
      ...(me ? { self: me } : {}),
      view: { x: wv.x, y: wv.y, width: wv.width, height: wv.height },
      ...(this.huntRing ? { ring: this.huntRing } : {}),
      players,
      monsters,
      drops,
      npcs: this.miniNpcs(),
      questPins: this.currentQuestPins(),
    });
  }

  private refreshBag(): void {
    this.walkPickup.bagChanged();
    let coins = 0;
    for (const s of this.bag.values()) if (s.itemTypeId === ITEM.coin) coins += s.qty;
    this.hud.setWallet?.(coins);
    const cells = this.bagCtl.cellOf();
    const lines = [...this.bag.values()].map((s) => ({ ...s, cell: cells.get(s.stackId), name: itemName(s.itemTypeId) + (s.forgeLevel ? " +" + s.forgeLevel : "") }));
    lines.sort((a, b) => a.name.localeCompare(b.name, "th"));
    this.hud.setBag(lines,this.bagMaxSlots);
    this.storageWin?.setBag(lines);
  }

  // ---------- คลิกขวาเดิน และพุ่ง (ลูกทีม ง 13 ธ.ค.) ----------

  /** G11.42: ดูตัวละครที่วาดอยู่ตรงเมาส์ก่อนส่งคลิกขวาไปให้ระบบเดิน */
  private openClickedPlayer(pointer: Phaser.Input.Pointer): boolean {
    const rect = this.game.canvas.getBoundingClientRect();
    return this.openPlayerAt(pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2,
      rect.left + pointer.x * rect.width / this.scale.width, rect.top + pointer.y * rect.height / this.scale.height);
  }

  private openPlayerAt(point: Vec2, clientX: number, clientY: number): boolean {
    if (!this.link.sendParty || this.link.status !== "connected" || this.naming?.open ||
        this.hud.windowOpen?.() || this.social.anyOpen || this.party.windowOpen || this.talk?.isOpen || this.board?.isOpen) return false;
    const candidates: ContextPlayer[] = [];
    const selfId = this.link.sessionId;
    this.link.state?.players?.forEach((player, key) => {
      if (!player.id || player.disconnected || player.pageClosed) return;
      const self = key === selfId;
      const pos = self ? this.selfPos() : this.remotePos(this.others.get(key));
      if (pos) candidates.push({ ...pos, playerId: player.id, name: player.name, level: player.level, self });
    });
    const selected = playerAt(point, candidates);
    if (!selected) return false;
    return this.social.openPlayerMenu(selected, clientX, clientY);
  }

  // ---------- (G2.21 เจ้าของสั่ง 28 ธ.ค.) เล่นด้วยนิ้ว: ปุ่มบนจอทำทางเดียวกับคีย์บอร์ดและเมาส์ ----------

  private touch: TouchControls | undefined;
  private touchSlots: TouchSlotPicker | undefined;
  /** ช่องลัดที่นิ้วกดค้างอยู่ (สกิลธนูยิงซ้ำ) */
  private readonly touchHeld = new Set<string>();
  /** จุดในโลกที่นิ้วแตะในเมือง รอ handleTownInput */
  private touchTap: Vec2 | undefined;

  private startTouch(host: HTMLElement): void {
    const hud = this.hud.touch;
    if (!hud) return;
    // ปุ่มและการแตะอ่านจาก DOM เอง: Phaser ไม่ต้องนับนิ้วเป็นคลิกซ้าย · เมาส์ยังใช้ได้
    if (this.input.manager.touch) this.input.manager.touch.enabled = false;
    this.touch = new TouchControls(host, this.game.canvas, {
      view: () => ({
        ...hud.faces(),
        blocked: this.touchBlocked(),
        combat: !this.peaceful,
        auto: this.auto.active,
        ...this.touchTalk(),
        noMana: (id) => this.knownMp !== undefined && this.knownMp < skillMpOf(skillMoveOf(id), this.knownSkillRanks, this.skillTree === "novice"),
      }),
      press: (key) => {
        if (key === "dash" || key === "talk") return this.keyTaps.push(key === "dash" ? "SHIFT" : "E");
        this.cancelMainNavigation();
        this.touchHeld.add(key);
        this.keyTaps.push(SLOT_TAP + key);
      },
      release: (key) => this.touchHeld.delete(key),
      attack: () => this.touchAttack(),
      auto: (settings) => settings ? this.auto.openSettings() : this.auto.press(),
      steer: () => {
        this.cancelMainNavigation();
        this.cancelJourney();
        this.auto.stop("กลับมาควบคุมเอง");
      },
      tap: (x, y) => this.tapScene(x, y),
      hold: (x, y) => { this.openPlayerAt(this.worldAt(x, y), x, y); },
      zoom: (steps) => { if (!this.cameraZoomBlocked()) this.cameraZoom.step(steps); },
      skillIcon: hud.skillIcon,
      icon: hud.icon,
      tip: hud.tip,
    });
    this.touchSlots = new TouchSlotPicker({
      faces: hud.faces,
      icon: hud.skillIcon,
      name: (s) => "skillId" in s ? skillNameOf(s.skillId) : itemName(s.itemTypeId),
      drop: hud.drop,
      open: () => !!(this.hud.windowOpen?.() || this.mageWindowOpen || this.clericBoardOpen),
    });
    hud.onPick((source) => this.touchSlots?.pick(source));
  }

  private frameTouch(now: number): void {
    if (!this.touch) return;
    this.touch.update(now, this.scale.width, this.scale.height);
    this.touchSlots?.update();
    // กดปุ่มตีค้าง: มอนตายแล้วไปตัวถัดไป
    if (this.touch.attackHeld && !this.clickAttack.target && !this.rangedLock) this.touchAttack();
  }

  /** หน้าต่าง กล่องคุย จอโหลด ล้มอยู่ หรือกำลังพิมพ์: ซ่อนปุ่มบนจอ */
  private touchBlocked(): boolean {
    return !!(this.arrival || this.cameraZoomBlocked() || this.transferScreen?.isShown || this.hud.windowOpen?.() || this.mageWindowOpen || this.clericBoardOpen || this.shop
      || this.storageWin?.isOpen || this.social.anyOpen || this.party.windowOpen || this.naming?.open || this.auto.open || this.selfPose.kind !== "alive"
      || document.documentElement.classList.contains("win-open") // หน้าต่างบนจอเล็ก (G15.51)
      || document.querySelector("dialog[open]") || document.activeElement?.closest("input,textarea,select,[contenteditable]"));
  }

  /** ปุ่มแตะแทน E: ตรวจ คุย หรือไปต่อ ตามกติกาเดียวกับ E (G10.79) */
  private touchTalk(): { talk: string | undefined; go: string | undefined } {
    const act = this.rivalId ? "none" : this.questKeyAct(); // กำลังประลอง = ไม่มีปุ่ม
    return { talk: act === "quest" ? (this.mainQuest?.surveyPoint ? TH.touch.survey : TH.touch.check) : act === "talk" ? TH.touch.talk : undefined, go: act === "go" ? GO_ON : undefined };
  }

  private stickDir(): Vec2 | undefined {
    const d = this.touch?.dir;
    return d && (d.x !== 0 || d.y !== 0) ? d : undefined;
  }

  private worldAt(clientX: number, clientY: number): Vec2 {
    const r = this.game.canvas.getBoundingClientRect();
    const p = this.cameras.main.getWorldPoint((clientX - r.left) * this.scale.width / r.width, (clientY - r.top) * this.scale.height / r.height);
    return { x: p.x, y: p.y };
  }

  /** จุดที่เล็ง: เมาส์ · เล่นด้วยนิ้ว = มอนที่ใกล้ตัว ไม่มี = ทางที่หัน */
  private aimPoint(skillId?: string): Vec2 {
    const me = this.selfPos();
    if (!this.touch?.usingFinger || !me) return this.input.activePointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const move = skillId ? getMove(skillId) : undefined;
    return this.nearestMonster(me, this.touchSeek, move && skillReach(move)) ?? { x: me.x + Math.cos(this.selfFacing) * 60, y: me.y + Math.sin(this.selfFacing) * 60 };
  }

  /** ประลอง: คู่อยู่ตรงไหนในวงก็ไปหาได้ */
  private get touchSeek(): number { return this.rivalId ? SPAR.radius * 2 : TOUCH_SEEK_PX; }

  /** มอนที่ใกล้สุด มอนทั่วไปก่อนบอส (G6.165) · กำลังประลอง = คู่ประลองคนเดียว */
  private nearestMonster(me: Vec2, within: number, reach?: number): Vec2 | undefined {
    return nearestFirst(me, this.targetCandidates(), within, this.bossApart, reach);
  }

  /** ปุ่มตี: คลิกมอนตัวที่ใกล้สุดให้ (วิ่งไปตีจนตาย) · กำลังลากแป้นเดิน = ตีเฉพาะตัวที่ถึง ไม่แย่งทิศ */
  private touchAttack(): void {
    const me = this.selfPos();
    if (!me || this.auto.open || this.auto.active || this.peaceful) return;
    this.cancelJourney();
    this.cancelMainNavigation();
    this.basicQueuedAt = performance.now();
    if (this.clickAttack.target) return;
    const walking = !!this.stickDir();
    const ranged = this.isRanged();
    if (walking && !ranged) return;
    const shooter = walking ? this.rangedPlayer() : undefined;
    const at = this.nearestMonster(me, !walking ? this.touchSeek : shooter?.archerTrial ? shotRange(shooter, this.serverNow) : MAGE_RANGE);
    if (at || ranged) this.leftClick = at ?? this.aimPoint();
  }

  /** แตะบนฉาก: มอน = ล็อกและเข้าไปตี · NPC = เดินไปคุย · พื้นและของ = เดินไป (ถึงของแล้วเก็บเอง) */
  private tapScene(clientX: number, clientY: number): void {
    if (this.auto.open) return;
    const p = this.worldAt(clientX, clientY);
    if(!this.rivalId&&(this.world.questMarkAt?.(p)||this.world.surveyMarkAt?.(p))){
      this.auto.stop("กลับมาควบคุมเอง");
      this.cancelJourney();this.cancelMainNavigation();
      this.touchTap=p;this.basicQueuedAt=performance.now();
      return;
    }
    const id = this.peaceful ? undefined : monsterUnder(p, this.targetCandidates(), fingerGrow(this.cameras.main.zoom));
    const m = id ? this.combatTarget(id) : undefined; // มอน หรือคู่ประลอง
    if (m) {
      this.auto.pointed(id && this.link.state?.monsters?.get(id)?.typeId); // (G12.42)
      // AUTO เลือกเป้าเอง เหมือนคลิกซ้ายของเมาส์
      if (this.auto.active) return;
      this.cancelJourney();
      this.cancelMainNavigation();
      this.basicQueuedAt = performance.now();
      this.leftClick = { x: m.rx, y: m.ry };
      return;
    }
    if (!this.rivalId && (this.world.surveyMarkAt?.(p) || this.world.questMarkAt?.(p) || npcAt(this.npcs, p, layoutFor(this.mapId)))) {
      this.auto.stop("กลับมาควบคุมเอง");
      this.cancelJourney();
      this.cancelMainNavigation();
      this.touchTap = p;
      this.basicQueuedAt = performance.now();
      return;
    }
    this.auto.stop("กลับมาควบคุมเอง");
    this.cancelJourney();
    this.cancelMainNavigation();
    this.rightClick = this.dropNear(p) ?? p;
  }

  /** แตะใกล้ของบนพื้น = เดินไปที่ของพอดี */
  private dropNear(p: Vec2): Vec2 | undefined {
    let best: Vec2 | undefined;
    let bestD = Math.max(44, 26 / this.cameras.main.zoom); // นิ้ว: อย่างน้อย 26 px บนจอ
    this.link.state?.drops?.forEach((d) => {
      const far = Math.hypot(d.x - p.x, d.y - p.y);
      if (far < bestD) { best = { x: d.x, y: d.y }; bestD = far; }
    });
    return best;
  }

  private walkToNpc(npcId: string): boolean {
    return this.autoWalk.startAutoWalk({ kind: "npc", mapId: this.mapId, npcId });
  }

  /** จำคลิกขวาเป็นจุดในโลกตอนคลิก ใช้ในเฟรมถัดไป (คลิกใหม่ก่อนใช้ = ใช้อันใหม่) */
  private queueRightClick(p: Phaser.Input.Pointer): void {
    this.cancelMainNavigation();
    const w = p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    this.rightClick = { x: w.x, y: w.y };
  }

  /**
   * ทิศเดินเฟรมนี้: กด WASD = ใช้ปุ่มและเลิกเดินตามคลิกทันที · ไม่กด = ทางที่คลิกขวาไว้ (ถ้ามี)
   * Shift = พุ่งไปทางที่กำลังเดิน (ยืนนิ่ง = ทางที่หัน) · (G2.16) เดินตามคลิก นำทาง หรือ AUTO อยู่ = พุ่งตามทางแล้วเดินต่อ
   */
  private controlDir(keys: Vec2, now: number, pose: LifePose, confirmed: Vec2): Vec2 {
    const me = this.selfPos();
    const pressed = keys.x !== 0 || keys.y !== 0;
    // (G10.10) แตะ WASD สั้นมาก: ปุ่มปล่อยก่อนเฟรมนี้อ่าน (keys ว่าง) แต่มีการกดลงค้างในเฟรม = ยังนับว่ากด
    const tapped = MOVE_TAPS.filter((k) => this.keyTaps.take(k)).length > 0;
    if (pressed || tapped || pose.kind !== "alive" || this.auto.active) this.cancelJourney();
    if (pressed || tapped) this.clickMove.cancel("keys", me, now);
    else if (pose.kind !== "alive") this.clickMove.cancel("down", me, now);
    const dialogOpen = !!(this.talk?.isOpen || this.board?.isOpen);
    if (dialogOpen && !this.dialogWasOpen && !this.auto.active) this.clickMove.cancel("dialog", me, now);
    const talked = dialogOpen && !this.dialogWasOpen;
    this.dialogWasOpen = dialogOpen;
    const click = this.rightClick;
    this.rightClick = undefined;
    const mapClick = this.mapClick;
    this.mapClick = undefined;
    // (G10.67) คุมเอง เปิดบทพูด หรือล้ม ระหว่างยืนรอประตู: เลิกนำทางทันที
    if (pressed || tapped || click || mapClick || talked || pose.kind !== "alive") {
      this.dropGateWalk();
      this.stopChase();
    }
    // (G11.2) ขยับเอง = หยุดติดตามสมาชิก · ไม่ขยับ = เดินตามสมาชิกที่ติดตาม (ระบบเดินตามคลิก)
    if (pressed || click || mapClick) {
      this.party.ownMove();
      this.followSteering = false;
    }
    else if (!this.auto.active && !this.auto.open && me && pose.kind === "alive" && !dialogOpen && !this.clickAttack.target && !this.mainQuest?.surveying && !this.helping(now)) this.steerFollow(me, now);
    if (click && me && !pressed && pose.kind === "alive") {
      const target = this.clickTarget(click);
      const ok = this.clickMove.start(me, target, now);
      // แสงจุดคลิก V96.4: เฉพาะคลิกพื้นของตัวเรา หลังหาทาง ก่อน steer (คลิก NPC/มอน และคลิกที่ข้ามไปไม่มีแสง)
      if (target.kind === "ground") this.noteWalkMarker(ok, now);
    }
    else if (mapClick && me && !pressed && pose.kind === "alive") this.startMapWalk(me, mapClick, now);
    const route = me ? this.clickMove.steer(me, now, { x: confirmed.x, y: confirmed.y }) : { x: 0, y: 0 };
    // (G7.162) คลังหรือหน้าแลกของเปิดอยู่: Shift = แบ่งครึ่งกอง ไม่พุ่ง (พุ่งแล้วห่างเจ้าหน้าที่ หน้าต่างปิดเอง)
    if (this.storageWin?.isOpen || this.social.trading) this.keyTaps.take("SHIFT");
    if (this.keyTaps.take("SHIFT")) this.tryDash(pressed ? keys : (me && this.clickMove.dashDir(me, DASH.distance)) ?? route, now, pose);
    if (pressed) return keys;
    return this.clickMove.active ? route : { x: 0, y: 0 };
  }

  /** แสงที่ปลายทางของคำสั่งเดินบนพื้นที่เพิ่งเริ่ม: ปลายทางจริงของทาง (direct/adjusted) หรือจุดคลิก (no-route) */
  /**
   * (G2.11) คลิกขวาบนแผนที่ใหญ่: เดินด้วยทางเดียวกับคลิกพื้น (เป้าเป็นพื้นเสมอ ไม่เลือก NPC/มอนใต้จุด)
   * หมุดอยู่ที่ปลายทางจริง (จุดที่เดินไม่ได้ = จุดเดินได้ใกล้สุด) · หยุดด้วยเหตุใดก็ซ่อนหมุด (onStop)
   */
  private startMapWalk(me: Vec2, p: Vec2, now: number): void {
    const ok = this.clickMove.start(me, { x: p.x, y: p.y, kind: "ground" }, now);
    const result = this.noteWalkMarker(ok, now);
    const end = ok ? this.clickMove.route?.at(-1) : undefined;
    this.mapWalk = end ? this.clickMove.log[this.clickMove.log.length - 1] : undefined;
    this.worldMap?.setPin(end, result === "adjusted" ? "adjusted" : "direct");
  }

  private beginJourney(path: string[]): boolean {
    if (this.transferTo || this.link.status !== "connected" ||
        this.selfPose.kind !== "alive" || !this.selfPos()) return false;
    const legs = gateLegs(this.mapId, path);
    if (!legs.length) return false;
    this.cancelJourney();
    this.auto.stop("กลับมาควบคุมเอง");
    // (G10.67) ยืนรอประตูของเควสอยู่: คำสั่งเดินทางใหม่แทนที่ ไม่ให้เควสพาเดินต่อหลังข้ามแมพ
    this.dropGateWalk();
    this.party.ownMove();
    this.followSteering = false;
    this.rightClick = undefined;
    this.mapClick = undefined;
    this.journey = new WorldJourney(legs);
    this.walkToGate();
    return true;
  }

  /** (G9.96) ตำแหน่งของเราที่ห้องยืนยันล่าสุด (ไม่ใช่ตำแหน่งที่เครื่องทาย) */
  private roomSelf(): { x: number; y: number } | undefined {
    const id = this.link.sessionId;
    const me = id ? this.link.state?.players?.get(id) : undefined;
    return me ? { x: me.x, y: me.y } : undefined;
  }

  private walkToGate(): void {
    const journey = this.journey, leg = journey?.current;
    const me = this.selfPos();
    if (!journey || !leg || !me || leg.from !== this.mapId || this.selfPose.kind !== "alive") {
      this.cancelJourney("หยุดนำทาง");
      return;
    }
    this.startMapWalk(me, leg.gate, performance.now());
    const end = this.clickMove.route?.at(-1);
    if (!this.mapWalk || !end || Math.hypot(end.x - leg.gate.x, end.y - leg.gate.y) > leg.gate.radius) {
      this.cancelJourney("ไม่พบทางไปประตู " + leg.gate.label);
      return;
    }
    const via = leg.to === journey.destination ? "" : " ผ่าน" + mapNameOf(leg.to);
    this.worldMap?.showJourney("ไป" + mapNameOf(journey.destination) + via + " · " + journey.progress);
  }

  private cancelJourney(reason?: string): void {
    if (!this.journey) return;
    this.journey = undefined;
    this.worldMap?.showJourney();
    if (this.mapWalk) this.clickMove.cancel("replaced", this.selfPos(), performance.now());
    if (reason) this.hud.notice(reason, "warn");
  }

  /** (G2.11) ตีหรือใช้สกิล = เลิกเดินที่สั่งจากแผนที่ใหญ่ (คลิกพื้นและเดินล่ามอนของ AUTO ไม่เกี่ยว) */
  private stopMapWalk(now: number): void {
    if (this.mapWalk) this.clickMove.cancel("attack", this.selfPos(), now);
  }

  private noteWalkMarker(ok: boolean, now: number) {
    const rec = this.clickMove.log[this.clickMove.log.length - 1];
    const grid = this.clickMove.grid();
    if (!rec || !grid) return;
    return this.walkMarks.click(rec, rec.clicked, ok ? this.clickMove.route : undefined, (p) => grid.cellOf(p), now).result;
  }

  /** สิ่งที่คลิกขวา: NPC (เมือง) หรือมอนที่ยังอยู่ = เดินไปหาแล้วหยุดใกล้ ๆ (ไม่คุย ไม่ตีเอง) · อื่น ๆ = พื้น */
  private clickTarget(p: Vec2): ClickMoveTarget {
    if (this.rivalId) return { x:p.x,y:p.y,kind:"ground" };
    if (this.town) {
      const npc = npcAt(this.npcs, p, layoutFor(this.mapId));
      if (npc) return { x: npc.x, y: npc.y, stopWithin: TALK_RANGE - CLICK_STOP.npcInsideTalkRange, kind: "npc", id: npc.id };
    }
    const state = this.link.state;
    let best: { id: string; d: number } | undefined;
    for (const [id, r] of this.monsters) {
      const m = state?.monsters?.get(id);
      if (!m || m.mode === "dead" || m.hp <= 0) continue;
      const d = Math.min(Math.hypot(p.x - r.rx, p.y - r.ry), Math.hypot(p.x - r.rx, p.y - (r.ry - 16)));
      if (d <= CLICK_STOP.monsterPickPx && (!best || d < best.d)) best = { id, d };
    }
    if (!best) return { x: p.x, y: p.y, kind: "ground" };
    return this.monsterWalk(best.id, CLICK_STOP.monster);
  }

  /** เดินไปหามอนตัวนี้แล้วหยุดห่าง stopWithin (ตามตำแหน่งใหม่เมื่อมันขยับ) */
  private monsterWalk(id: string, stopWithin: number): ClickMoveTarget {
    const r = this.combatTarget(id)!;
    const follow = () => {
      const now = this.combatTarget(id);
      if(id===this.rivalId && now) return {x:now.rx,y:now.ry};
      const m = this.link.state?.monsters?.get(id);
      return now && m && m.mode !== "dead" && m.hp > 0 ? { x: now.rx, y: now.ry } : undefined;
    };
    return { x: r.rx, y: r.ry, stopWithin, follow, kind: "monster", id };
  }

  /** (G10.20) สิ่งที่ตัวนำทางอ่านจากฉาก · เรียกตอนสร้างฟิลด์ ใช้ฟังก์ชันลูกศรอ่านค่าปัจจุบันทุกครั้ง */
  private autoWalkHost(): AutoWalkHost {
    const live = (key: string) => {
      const m = this.link.state?.monsters?.get(key);
      const r = this.monsters.get(key);
      return m && r && m.mode !== "dead" && m.hp > 0 ? { m, r } : undefined;
    };
    return {
      mapId: () => this.mapId,
      canWalk: () =>
        this.link.status === "connected" &&
        this.transferTo === undefined &&
        this.selfPose.kind === "alive" &&
        !this.talk?.isOpen &&
        !this.board?.isOpen &&
        !this.worldMap?.isOpen,
      transferring: () => this.transferTo !== undefined,
      me: () => this.selfPos(),
      links: () => layoutFor(this.mapId)?.links ?? [],
      npcs: () => this.npcs,
      sites: () => this.siteRows(),
      monsters: () => {
        const out: { id: string; typeId: string; x: number; y: number; alive: boolean }[] = [];
        this.link.state?.monsters?.forEach((m, key) => {
          const r = this.monsters.get(key);
          const alive = m.mode !== "dead" && m.hp > 0;
          out.push({ id: key, typeId: m.typeId, x: r?.rx ?? m.x, y: r?.ry ?? m.y, alive });
        });
        return out;
      },
      monsterPos: (id) => {
        const v = live(id);
        return v ? { x: v.r.rx, y: v.r.ry } : undefined;
      },
      drops: () => {
        const out: { id: string; itemTypeId: string; x: number; y: number; mine: boolean }[] = [];
        const st = this.link.state;
        const myId = st ? this.myView(st)?.id || undefined : undefined;
        st?.drops?.forEach((d, key) => {
          const claim = dropClaim(d, myId, this.serverNow);
          if (claim !== "other") out.push({ id: key, itemTypeId: d.itemTypeId, x: d.x, y: d.y, mine: claim === "mine" });
        });
        return out;
      },
      walk: (target, now) => {
        const me = this.selfPos();
        if (!me || !this.clickMove.start(me, target, now)) return undefined;
        // บันทึกของการเดินนี้เอง (ตัวเดียวกับที่ onStop ส่งตอนหยุด)
        return this.clickMove.walking;
      },
      stopWalk: (now) => this.clickMove.cancel("replaced", this.selfPos(), now),
      interact: (npcId) => this.requestInteract(npcId, performance.now(), this.link.status === "connected"),
    };
  }

  /** เหตุที่พุ่งไม่ได้ตอนนี้ (ไม่ส่งคำขอ) · undefined = พุ่งได้ */
  private dashBlock(now: number, pose: LifePose): DashBlock | undefined {
    if (this.link.status !== "connected") return "disconnected";
    if (this.transferTo !== undefined) return "transfer";
    if (!this.dashSupported) return "unsupported";
    if (pose.kind !== "alive") return "down";
    if (this.serverNow + this.link.rttMs() / 2 < this.feetUntil) return "held";
    if (!this.dash.ready(now)) return "cooldown";
    return undefined;
  }

  /** กด Shift: ส่งคำขอพุ่งและเริ่มทายการพุ่งทันที · ติดคูลดาวน์ = ไม่ทำอะไร (HUD บอกเวลาเอง) */
  private tryDash(walk: Vec2, now: number, pose: LifePose): void {
    const block = this.dashBlock(now, pose);
    if (block) {
      if (block === "unsupported") this.hud.notice(TH.dash.unsupported, "info");
      if (block === "cooldown" || block === "held") this.uiSound("deny");
      this.noteDash({ at: now, sent: false, block });
      return;
    }
    // (ลูกทีม ก รอบ 19) ยืนนิ่งอยู่: เริ่มทายการพุ่งจากจุดเดียวกับเซิร์ฟเวอร์ (ส่วนต่างเล็กกว่า deadZone
    // ทำให้พุ่งชนมุมริมน้ำแล้วไถลคนละทาง จบห่างกัน 25 px แล้วตัวไหลไปหาที่เซิร์ฟเวอร์หลังพุ่ง · e2e 15c)
    const mine = this.link.state?.players?.get(this.link.sessionId);
    if (mine) this.predictor.settleTo(mine.x, mine.y, now);
    const from = this.selfPos();
    const dir = dashDirection(walk, this.selfFacing);
    // ช่วงไม่เทียบตำแหน่งหลังพุ่ง ยาวอย่างน้อยเท่าที่ใช้เทียบย้อนจริง (ไม่งั้นสถานะหลังพุ่งไปเทียบกับช่วงที่ยังพุ่งอยู่)
    const holdLagMs = Math.max(this.link.rttMs() + SERVER_TICK_MS, this.serverDelay.window(this.game.loop.delta).lagMs);
    const msg = this.dash.start(dir, now, holdLagMs);
    this.serverDelay.cancel();
    if (!msg) {
      this.noteDash({ at: now, sent: false, block: "no-direction" });
      return;
    }
    if (!this.link.sendDash(msg)) {
      this.dash.reject("not-sent", now);
      this.noteDash({ at: now, sent: false, block: "disconnected" });
      return;
    }
    // (G2.16 เจ้าของสั่ง 26 ธ.ค. แทนกติกา G10.20) การเดินที่สั่งไว้ยังอยู่: พุ่งจบหาทางใหม่จากจุดที่ไปถึงแล้วเดินต่อ
    this.clickMove.dashed(now + DASH.durationMs + DEFAULT_DASH_OPTIONS.walkPauseMs);
    this.autoWalk.dashed();
    this.uiSound("dash");
    this.cutAttackForDash(now);
    // หันไปทางพุ่งจนพุ่งจบ (ภาพใช้ท่าวิ่งเดิมของนักรบ ขาวิ่งตามระยะที่เลื่อน)
    this.selfFacing = Math.atan2(dir.y, dir.x);
    this.facingLockedUntil = now + DASH.durationMs;
    this.noteDash({ at: now, sent: true, seq: msg.seq, dir, ...(from ? { from } : {}) });
    this.startOwnDashTrail(now, from);
  }

  /**
   * เซิร์ฟเวอร์ (ลูกทีม ก) ตัดท่าตีของเราเมื่อพุ่ง: จบท่าตอนคำขอพุ่งไปถึง ทิ้งคำขอตีที่รอคิวโดยไม่ตอบ
   * ฝั่งเกมทำตาม: เดินเร็วปกติทันที (ไม่ช้าลงเพราะท่าตี) และลืมคำขอตีที่ถูกทิ้ง ตีต่อได้ทันทีหลังพุ่ง
   */
  private cutAttackForDash(now: number): void {
    if (this.isRanged() && this.self) {
      this.world.cancelRanged?.(this.self.key);
      this.rangedReady = Math.max(this.rangedReady,this.serverNow+DASH.durationMs);
    }
    const dropped = this.gate.cutForDash(this.serverNow + this.link.rttMs() / 2);
    if (dropped && this.pendingAttacks.take(dropped)) this.forgetAttack(dropped);
    this.selfAttackUntil = Math.min(this.selfAttackUntil, now);
    this.confirmedAttackUntil = Math.min(this.confirmedAttackUntil, now);
    // (G5.19) พุ่งตัดแทงเปิดทาง (เซิร์ฟเวอร์ rt.thrust = null)
    this.thrust = undefined;
  }

  private noteDash(entry: FieldScene["dashLog"][number]): void {
    this.dashLog.push(entry);
    if (this.dashLog.length > 30) this.dashLog.shift();
  }

  /** เซิร์ฟเวอร์ไม่รับคำขอพุ่ง (requestId = seq): หยุดภาพพุ่ง ให้การเทียบตำแหน่งดึงตัวกลับแบบนุ่ม */
  private onDashRejected(reason: string, requestId: string | undefined): void {
    if (!this.dash.reject(reason, performance.now(), requestId)) return;
    this.dropOwnDashTrail();
    const entry = [...this.dashLog].reverse().find((d) => d.sent && (requestId === undefined || String(d.seq) === requestId));
    if (entry && !entry.rejected) entry.rejected = reason;
  }

  // ---------- ภาพท่าพุ่ง V82 (ลูกทีม ง รอบ 11) · ภาพอย่างเดียว ไม่ตัดสินผล ----------

  /** ตัวเรากดพุ่งและส่งคำขอแล้ว: ภาพเริ่มตอนกด ที่ตำแหน่งก่อนเริ่มเคลื่อน (เวลาเดียวกับที่ toLocal ชี้เวลาห้องที่เริ่มพุ่ง) */
  private startOwnDashTrail(now: number, from: Vec2 | undefined): void {
    const sid = this.link.sessionId;
    if (sid && from) this.dashTrails.startOwn(sid, now, from.x, from.y);
  }

  /** เซิร์ฟเวอร์ไม่รับการพุ่งของเรา: ไม่มีการพุ่งจริง ทิ้งภาพ */
  private dropOwnDashTrail(): void {
    const sid = this.link.sessionId;
    if (sid) this.dashTrails.drop(sid);
  }

  /**
   * ทุกเฟรมหลังวางตำแหน่งผู้เล่น: เก็บทางของทุกคน ทิ้งตามกติกา (ล้ม เซิร์ฟเวอร์หยุดกลางทาง ออก) แล้วส่งให้ตัววาด
   * ตัวเรา = ตำแหน่งที่ทายและวาดอยู่ · คนอื่น = เส้นตำแหน่งที่วาดย้อนหลังจากบัฟเฟอร์ (เริ่มจาก dashUntil − DASH.durationMs)
   */
  private stepDashTrails(state: FieldStateLike, now: number): void {
    const trails = this.dashTrails;
    const keys = this.dashTrailKeys;
    keys.clear();
    this.dashClock.observe(state.serverTime, now);
    const sid = this.link.sessionId;
    const mine = sid ? state.players.get(sid) : undefined;
    if (sid && mine && this.self) {
      keys.add(sid);
      // ตัวเราเริ่มภาพจากการกด (startOwnDashTrail) ค่าจากเซิร์ฟเวอร์ใช้แค่รู้ว่าหยุดกลางทางหรือล้ม
      if (trails.noteDashUntil(sid, Number(mine.dashUntil) || 0) === "stop" || mine.hp <= 0) trails.drop(sid);
      if (this.predictor.isStarted) trails.recordOwn(sid, now, this.predictor.x, this.predictor.y);
      this.self.sprite.setDash?.(this.dashFxOf(sid, now));
    }
    for (const [key, r] of this.others) {
      const p = state.players.get(key);
      if (!p) continue;
      keys.add(key);
      const dashUntil = Number(p.dashUntil) || 0;
      const change = trails.noteDashUntil(key, dashUntil);
      if (change === "new") trails.startRemote(key, dashUntil, state.serverTime, now, TUNING.interpDelayMs, this.dashClock);
      if (change === "stop" || p.hp <= 0) trails.drop(key);
      trails.noteRoomTime(key, state.serverTime, now);
      trails.recordRemote(key, now, TUNING.interpDelayMs, (from, to) => r.buffer.between(from, to));
      r.sprite.setDash?.(this.dashFxOf(key, now));
    }
    trails.retain(keys);
  }

  private dashFxOf(key: string, now: number): DashFx | null {
    const v = this.dashTrails.view(key, now);
    return v ? { startAt: v.startAt, path: v.path, moveS: DASH.durationMs / 1000, town: this.town } : null;
  }

  /** (ไว้ตรวจ) ทางที่เก็บอยู่ และสิ่งที่ชั้นท่าพุ่งวาดไป · reset = เริ่มบันทึกของตัววาดใหม่ */
  private dashFxDebug(reset: boolean): unknown {
    const now = performance.now();
    const sid = this.link.sessionId;
    const keys = [...(sid && this.self ? [sid] : []), ...this.others.keys()];
    const world = this.world as { dashLayerDebug?: (reset: boolean) => unknown };
    return {
      self: sid,
      town: this.town,
      interpDelayMs: TUNING.interpDelayMs,
      clockOffsetMs: this.dashClock.offsetMs() ?? null,
      trails: keys.map((key) => ({
        key,
        self: key === sid,
        ageMs: this.dashTrails.ageOf(key, now) ?? null,
        detail: this.dashTrails.debugOf(key) ?? null,
        recent: key === sid ? null : this.others.get(key)?.buffer.between(now - 1500, now) ?? null,
      })),
      now,
      layer: world.dashLayerDebug?.(reset) ?? null,
    };
  }

  /**
   * (ไว้วัดเวลาเท่านั้น) ภาพท่าพุ่งปลอม n ภาพรอบตัวเราหนึ่งรอบ (ไม่ใช่ผู้เล่นจริง ไม่ส่งอะไรไปเซิร์ฟเวอร์) · n = 0 ล้าง
   * ทางยาวเต็มระยะพุ่งตั้งแต่เฟรมแรก (หนักกว่าของจริงที่ทางค่อย ๆ ยาวขึ้น)
   */
  private dashFxStress(n: number): number {
    const world = this.world as { debugDashes?: (list: ReadonlyArray<{ id: string; fx: DashFx }>) => void };
    const me = this.selfPos();
    if (!world.debugDashes || !me) return 0;
    const now = performance.now();
    const list: Array<{ id: string; fx: DashFx }> = [];
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n)) * Math.PI * 2;
      const ox = me.x + Math.cos(a) * 160;
      const oy = me.y + Math.sin(a) * 110;
      const d = { x: Math.cos(a + 1.3), y: Math.sin(a + 1.3) };
      const path = [
        { x: ox, y: oy },
        { x: ox + d.x * 120, y: oy + d.y * 120 },
        { x: ox + d.x * 120 + d.y * 25, y: oy + d.y * 120 - d.x * 25 + d.y * 55 },
      ];
      list.push({ id: String(i), fx: { startAt: now, path, moveS: DASH.durationMs / 1000, town: this.town } });
    }
    world.debugDashes(list);
    return list.length;
  }

  /** (ไว้ตรวจ) แสงจุดคลิกเดิน: ที่ยังจาง จุดหมายที่รอรับ blocked บันทึก และสิ่งที่ชั้นวาดวาดไป */
  private walkMarkerDebug(reset: boolean): unknown {
    const now = performance.now();
    const world = this.world as { walkLayerDebug?: (reset: boolean) => unknown };
    return {
      now,
      planner: this.plannerMode,
      live: this.walkMarks.live(now).map((m) => ({ ...m, ageS: (now - m.startAt) / 1000 })),
      destination: this.walkMarks.destination ?? null,
      stalledBlocked: this.walkMarks.stalledBlocked,
      log: [...this.walkMarks.log],
      layer: world.walkLayerDebug?.(reset) ?? null,
    };
  }

  /**
   * (ไว้ตรวจเท่านั้น ใช้จาก __upclass ตอนพัฒนา) เปลี่ยนตารางหาทางของคลิกขวาในเครื่องนี้ ตัวทายตำแหน่งและเซิร์ฟเวอร์ยังใช้โลกชนจริง
   * open = หาทางแบบไม่มีของกีดขวาง (คลิกข้ามน้ำแล้วตัวติดฝั่งจริง = ทดสอบ blocked)
   * boxed = กล่องรอบตัวเรา (คลิกไกลนอกกล่อง = หาทางไม่ได้ ทดสอบ no-route) · map = กลับโลกชนจริง · ย้ายแมพก็กลับเอง
   */
  private debugWalkPlanner(mode: "map" | "open" | "boxed"): string {
    const real = collisionFor(this.mapId, FIRST_MAP);
    const me = this.selfPos();
    let world: CollisionWorld = real;
    if (mode === "open") world = { width: real.width, height: real.height, circles: [], rects: [] };
    else if (mode === "boxed" && me) {
      const h = 160;
      const w = 40;
      const [x0, y0, x1, y1] = [me.x - h, me.y - h, me.x + h, me.y + h];
      world = {
        width: real.width,
        height: real.height,
        circles: [],
        rects: [
          { x0, y0, x1, y1: y0 + w },
          { x0, y0: y1 - w, x1, y1 },
          { x0, y0, x1: x0 + w, y1 },
          { x0: x1 - w, y0, x1, y1 },
        ],
      };
    }
    this.clickMove.setWorld(world, this.gateRings(this.mapId));
    this.plannerMode = world === real ? "map" : mode;
    return this.plannerMode;
  }

  /** (G5.19) ตัวเรากำลังแทงเปิดทาง (เวลาเซิร์ฟเวอร์ของฝั่งเรา t) · หมดช่วงไม่เทียบแล้ว ล้าง · ล้ม = เลิก */
  private thrustActive(t: number, pose: LifePose): boolean {
    const th = this.thrust;
    if (!th) return false;
    if (pose.kind !== "alive" || t >= th.holdUntil) {
      this.thrust = undefined;
      return false;
    }
    return t < th.path.toAt;
  }

  /** อ่านการพุ่งจากสถานะตัวเรา: รองรับไหม ยืนยันแล้วหรือยัง พุ่งได้อีกเมื่อไร */
  private observeDash(mine: PlayerView, now: number): void {
    const readyAt = (mine as Partial<PlayerView>).dashReadyAt;
    this.dashSupported = typeof readyAt === "number";
    if (typeof readyAt !== "number") return;
    this.dash.observe(Number(mine.dashUntil) || 0, readyAt, now, (t) => this.toLocal(t, now));
  }

  /**
   * เดินตัวเราหนึ่งเฟรม: ช่วงที่พุ่งเลื่อนตามทิศพุ่งด้วยความเร็วพุ่ง · หลังพุ่งจบหยุดเดินราวหนึ่งจังหวะเซิร์ฟเวอร์
   * (เซิร์ฟเวอร์ไม่เดินในจังหวะที่มีการพุ่ง) · ช่วงอื่นเดินตามปุ่ม · กติกาชนเดียวกันทุกช่วง
   */
  private stepSelf(dir: Vec2, delta: number, now: number, speedScale: number): void {
    // ช่วงพุ่งนับเวลาจริงตั้งแต่เฟรมก่อน ไม่ใช่ delta ที่ Phaser เกลี่ยแล้ว (รอบ 11): เฟรมสะดุด (โหลด ถ่ายภาพหน้าจอ)
    // ไม่ทำให้เวลาพุ่งบางส่วนหายไปจนระยะพุ่งที่ทายสั้นกว่าเซิร์ฟเวอร์ · เดินปกติก็ใช้เวลาจริงแล้ว (รอบ 13 · ownStepMs)
    const real = this.lastSelfStepAt !== undefined ? Math.min(250, Math.max(0, now - this.lastSelfStepAt)) : delta;
    const walkMs = ownStepMs(now, this.lastSelfStepAt, delta);
    this.lastSelfStepAt = now;
    this.lastWalk = (dir.x !== 0 || dir.y !== 0) && speedScale > 0 ? { dir: { x: dir.x, y: dir.y }, scale: speedScale } : undefined;
    const s = this.dash.split(now, real);
    if ((s.dashMs <= 0 && s.pauseMs <= 0) || speedScale <= 0) {
      // เดินปกติก็ใช้เวลาจริง (รอบ 13): เซิร์ฟเวอร์เดินตามเวลาจริง เฟรมค้างแล้วตัวเราไม่ตามหลัง
      this.predictor.step(dir, walkMs, now, speedScale);
      return;
    }
    let t = now - real;
    const run = (d: Vec2, ms: number, scale: number) => {
      if (ms <= 0) return;
      t += ms;
      this.predictor.step(d, ms, t, scale);
    };
    run(dir, s.beforeMs, speedScale);
    run(s.dir, s.dashMs, this.dash.speed / GAME_RULES.walkSpeed);
    run({ x: 0, y: 0 }, s.pauseMs, speedScale);
    run(dir, s.afterMs, speedScale);
  }

  /** คูลดาวน์พุ่งบน HUD (ลูกทีม ค วาด) ส่งเมื่อค่าเปลี่ยน */
  private updateDashHud(): void {
    if (!this.dashSupported || !this.hud.setDash) return;
    const readyAt = Number.isFinite(this.dash.readyAt) ? this.dash.readyAt : 0;
    if (Math.abs(readyAt - this.dashHudReadyAt) < 20) return;
    this.dashHudReadyAt = readyAt;
    this.hud.setDash({ readyAtMs: readyAt, cooldownMs: DASH.cooldownMs });
  }

  /**
   * ปล่อยปุ่มเดินในเฟรมที่ยาวกว่าปกติ (เครื่องค้าง): ปุ่มหยุดออกไปตอนเฟรมนี้ เซิร์ฟเวอร์เดินต่อตลอดช่วงค้าง
   * ตัวเราจึงเดินทิศเดิมต่อเท่าส่วนที่เกินเฟรมปกติก่อนหยุด (logic/server-delay.ts releaseCreditMs)
   * เฉพาะปล่อยปุ่มเอง (released) · เดินตามคลิกถึงที่หมาย / พุ่ง / ล้ม / ย้ายแมพ ไม่ชดเชย
   */
  private creditRelease(dir: Vec2, released: boolean, now: number, delta: number): void {
    const walk = this.lastWalk;
    const stopping = dir.x === 0 && dir.y === 0 && this.walkingBy !== undefined;
    if (!stopping) return;
    this.releaseNote = undefined;
    if (!released || this.walkingBy !== "keys" || !walk || !this.predictor.isStarted || this.dash.active) return;
    const frameMs = ownStepMs(now, this.lastSelfStepAt, delta);
    const creditMs = releaseCreditMs(frameMs, delta);
    if (creditMs > 0) this.predictor.step(walk.dir, creditMs, now, walk.scale);
    this.releaseNote = { frameMs, creditMs };
  }

  /** จดจุดที่ตัวเราหยุดเดิน (ก่อนเดินเฟรมนี้ = ตำแหน่งปลายเฟรมสุดท้ายที่ยังเดิน) */
  private noteWalk(dir: Vec2, keys: Vec2, now: number): void {
    const walking = dir.x !== 0 || dir.y !== 0;
    if (!walking && this.walkingBy && this.predictor.isStarted) {
      const ws = this.walkStart;
      const c = this.predictor.corrected;
      this.stopLog.push({
        at: now,
        x: this.predictor.x,
        y: this.predictor.y,
        by: this.walkingBy,
        frameMs: this.releaseNote?.frameMs,
        creditMs: this.releaseNote?.creditMs,
        from: ws ? { x: ws.x, y: ws.y } : undefined,
        corrected: ws ? { x: c.x - ws.cx, y: c.y - ws.cy } : undefined,
        pending: this.predictor.pendingCorrection,
        lagMs: this.lastReconcile.lagMs,
        leadMs: this.lastReconcile.leadMs,
      });
      this.releaseNote = undefined;
      if (this.stopLog.length > 30) this.stopLog.shift();
    }
    if (walking && !this.walkingBy) {
      const c = this.predictor.corrected;
      this.walkStart = { x: this.predictor.x, y: this.predictor.y, cx: c.x, cy: c.y };
    }
    this.walkingBy = walking ? (keys.x !== 0 || keys.y !== 0 ? "keys" : "click") : undefined;
  }

  private controlsDebug() {
    const now = performance.now();
    const a = this.dash.active;
    return {
      now,
      clickActive: this.clickMove.active,
      route: this.clickMove.route ? [...this.clickMove.route] : undefined,
      clickLog: [...this.clickMove.log],
      stops: [...this.stopLog],
      reconcile: { ...this.lastReconcile, hiddenMs: this.serverDelay.hiddenMs(), ageExtraMs: this.serverDelay.ageExtraMs(), tickMs: this.serverDelay.tickMs(), rttMs: this.serverDelay.rttMs(), samples: [...this.serverDelay.samples], ticks: [...this.serverDelay.ticks] },
      dash: {
        supported: this.dashSupported,
        readyAt: Number.isFinite(this.dash.readyAt) ? this.dash.readyAt : null,
        ready: this.dash.ready(now),
        dashing: this.dash.dashing(now),
        holdReconcile: this.dash.holdReconcile(now),
        active: a ? { ...a } : null,
        log: [...this.dashLog],
        hudReadyAt: Number.isFinite(this.dashHudReadyAt) ? this.dashHudReadyAt : null,
      },
    };
  }

  // ---------- ตัวช่วย ----------

  private newRemote<S>(sprite: S, x: number, y: number, now: number): Remote<S> {
    const buffer = new SnapshotBuffer({ nominalIntervalMs: SERVER_TICK_MS });
    buffer.reset(now, x, y);
    return { sprite, buffer, lastX: x, lastY: y, rx: x, ry: y };
  }

  private feedRemote<S>(r: Remote<S>, x: number, y: number, now: number): void {
    if (x === r.lastX && y === r.lastY) return;
    r.buffer.push(now, x, y);
    r.lastX = x;
    r.lastY = y;
  }

  private placeRemote<S>(r: Remote<S>, now: number): void {
    const p = r.buffer.sample(now - TUNING.interpDelayMs);
    if (p) {
      r.rx = p.x;
      r.ry = p.y;
    }
  }

  private remotePos<S>(r: Remote<S> | undefined): Vec2 | undefined {
    return r ? { x: r.rx, y: r.ry } : undefined;
  }

  /** (G11.2 แชมป์ ทีม E) ตำแหน่งสมาชิกปาร์ตี้ในห้องนี้ (ภาพที่เห็น · ค่าจากสถานะห้อง) */
  private partyMemberPos(playerId: string): Vec2 | undefined {
    const st = this.link.state;
    const sid = this.link.sessionId;
    if (!st?.players) return undefined;
    let found: Vec2 | undefined;
    st.players.forEach((p, key) => {
      if (found || key === sid || p.id !== playerId || p.disconnected) return;
      found = this.remotePos(this.others.get(key)) ?? { x: p.x, y: p.y };
    });
    return found;
  }

  /** (G11.2) ติดตามสมาชิก: ห่างเกิน followGap × 1.5 และไม่ได้เดินอยู่ = เดินไปหาแล้วหยุดใกล้ ๆ (เป้าหมายขยับ ทางปรับตาม) */
  /** (G2.10) วงประตูที่ย้ายแมพได้ของแมพนี้ (to ไม่ว่าง): คลิกขวาไม่เดินผ่านวงที่ไม่ใช่ที่หมาย */
  private gateRings(mapId: string): { x: number; y: number; radius: number }[] {
    return (layoutFor(mapId)?.links ?? []).filter((l) => l.to).map((l) => ({ x: l.x, y: l.y, radius: l.radius }));
  }

  private steerFollow(me: Vec2, now: number): void {
    const t = this.party.followPos();
    // เลิกติดตาม (ปุ่มหยุด เป้าหมายออกจากพื้นที่): หยุดทางที่เดินตามอยู่ ไม่เดินต่อไปจุดเดิม
    if (!t) {
      if (this.followSteering && this.clickMove.active) this.clickMove.cancel("replaced", me, now);
      this.followSteering = false;
      return;
    }
    if (this.clickMove.active) return;
    this.followSteering = true;
    if (Math.hypot(t.x - me.x, t.y - me.y) <= PARTY.followGap * 1.5) return;
    this.clickMove.start(me, { x: t.x, y: t.y, stopWithin: PARTY.followGap, follow: () => this.party.followPos() }, now);
  }

  private selfPos(): Vec2 | undefined {
    return this.self && this.predictor.isStarted ? { x: this.predictor.x, y: this.predictor.y } : undefined;
  }

  private entityPos(id: string): Vec2 | undefined {
    if (id === this.link.sessionId) return this.selfPos();
    return this.remotePos(this.monsters.get(id)) ?? this.remotePos(this.others.get(id));
  }

  private myView(state: FieldStateLike): PlayerView | undefined {
    const sid = this.link.sessionId;
    return sid ? state.players.get(sid) : undefined;
  }

  // ---------- r8: เมนู HUD แชทระบบ ร้านรับซื้อ (ลูกทีม ค) ----------

  private readonly onMenuKey = (e: KeyboardEvent): void => {
    const action = menuShortcut(e);
    if (!action || this.transferTo || this.naming?.open || this.auto.open || this.storageWin?.isOpen ||
        this.talk?.isOpen || this.social.anyOpen || document.querySelector("dialog[open]")) return;
    const target = e.target;
    if (target instanceof Element && target.closest("input,textarea,select,[contenteditable],[role=textbox]")) return;
    e.preventDefault();
    // (G2.15) Z = กดปุ่ม AUTO · พิมพ์แชตอยู่ไม่ทำงาน (ช่องพิมพ์ด้านบน) · หน้าต่างอื่นที่เปิดอยู่ AUTO บอกเอง
    if (action === "auto") return void this.auto.press();
    if (this.worldMap?.isOpen) {
      this.worldMap.close();
      if (action === "map") return;
    }
    if (this.board?.isOpen) {
      this.board.close();
      if (action === "quest") return;
    }
    if (this.party.windowOpen && action !== "party") {
      this.party.escape();
      if (this.party.windowOpen) return;
    }
    if (this.hud.pressShortcut) this.hud.pressShortcut(action);
    else if (action === "quest" || action === "map" || action === "party") this.onHudMenu(action);
  };

  /** ปุ่มเมนูของ HUD ที่ฉากทำเอง (กระเป๋าและตั้งค่า HUD เปิดเอง) */
  private onHudMenu(id: HudMenuId): void {
    if (this.transferTo) return;
    if(id==="market"){this.openWorldMarket();return;}
    if(id==="storage"){
      if(this.storageWin?.isOpen){this.closeStorage();return;}
      if(!this.town){this.hud.notice("กลับเมืองและคุยกับเรน เจ้าหน้าที่คลัง","info");return;}
      const clerk=NPC_BY_ID.get(STORAGE_NPC_ID);
      if(clerk&&withinTalkRange(clerk,this.selfPos()))this.requestInteract(STORAGE_NPC_ID,performance.now(),this.link.status==="connected");
      else if(!this.walkToNpc(STORAGE_NPC_ID))this.hud.notice("ไปหาเรน เจ้าหน้าที่คลัง","info");
      return;
    }
    if (id === "guild") { if (!this.naming?.open && !document.querySelector("dialog[open]")) this.guild?.toggle(); return; }
    if (id === "friends") {
      if (!this.naming?.open && !document.querySelector("dialog[open]")) this.social.toggle();
      return;
    }
    if (id === "mage-skills") return this.toggleMage541();
    if (id === "map") {
      if (this.naming?.open || this.auto.open || this.storageWin?.isOpen ||
          this.talk?.isOpen || this.social.anyOpen || document.querySelector("dialog[open]")) return;
      if (this.board?.isOpen) this.board.close();
      if (this.party.windowOpen) {
        this.party.escape();
        if (this.party.windowOpen) return;
      }
    }
    if (id === "party") this.party.toggleWindow();
    else if (id === "quest") this.openQuestList();
    else if (this.worldMap && !this.worldMap.isOpen) {
      this.worldMap.open(this.worldMapView());
      this.lastWorldMapAt = 0;
    }
  }

  /** (G15.73 G17.69) จำนวนบันทึกอัปเดตที่ยังไม่อ่านบนปุ่ม และบอกในแชตครั้งเดียวต่อรุ่น */
  private frameUpdates(playing: boolean): void {
    const me = playing && this.self ? this.link.state?.players?.get(this.link.sessionId) : undefined;
    const free = !!me && me.hp > 0 && this.warpCalm.left(performance.now()) <= 0 && !this.naming?.open && !this.talk?.isOpen && !document.querySelector("dialog[open]");
    const unread = me?.name ? this.hud.unreadNews?.(me.level) : undefined;
    // (G12.49 เจ้าของสั่ง 3 ม.ค. 2027) เปิด AUTO ทิ้งไว้ตอนอัปเดต: กลับไปล่าต่อที่เดิมเอง ไม่รอใครกด
    const farm = me?.name ? this.farmBack.frame({ name: me.name, map: this.mapId }, performance.now(), (f, first) => this.farmOn(f, first)) : undefined;
    if (farm === "on") {
      this.link.endRest?.();
      this.updates.farmAgain();
    }
    if (farm) return;
    // (G17.77) เพิ่งรีเฟรชเพราะอัปเดต: ยืนพัก มอนตีไม่โดน จนกดอ่าน
    if (this.updates.frameRest(this.link.resting === true, !!me?.name, this.town, () => { this.farmBack.stop(); this.hud.readNews?.(); this.link.endRest?.(); })) return;
    this.updates.frame(playing, unread, free);
  }

  private readonly farmBack = new FarmBack();
  private farmOn(farm: Farm, first: boolean): boolean {
    if (farm.friend) this.party.followAgain(farm.friend);
    const hunt = farm.quest ? this.trackedHunt() : undefined;
    return !(farm.quest && !hunt && first) && this.auto.resume(farm, hunt); // เควสมาช้ากว่าแมพเล็กน้อย
  }

  /** แชท: บอกครั้งเดียวต่อแมพเมื่อตัวเราอยู่ในแมพนั้นแล้วจริง (เข้าห้องสำเร็จ) */
  private chatMapEntered(mapId: string | undefined, connected: boolean): void {
    if (!connected || !mapId || !this.self || mapId === this.chatMapId) return;
    this.chatMapId = mapId;
    this.hud.addChat?.({ kind: "system", text: TH.r8.chatEntered(mapNameOf(mapId)) });
    // (G1.42) เตือนผูกอีเมลครั้งเดียวต่อการเปิดหน้าเกม
    void emailReminder().then((text) => { if (text) this.hud.addChat?.({ kind: "system", text }); });
  }

  /** แชท: ความคืบหน้าภารกิจที่เปลี่ยน (ชุดแรกตอนเข้าห้องเป็นของเดิม ไม่ขึ้นแชท) */
  private chatQuestProgress(before: readonly TrackerLine[], after: readonly TrackerLine[]): void {
    if (!this.questsSeen) {
      this.questsSeen = true;
      return;
    }
    for (const q of after) {
      const old = before.find((b) => b.questId === q.questId);
      if (old && old.progress === q.progress && old.completed === q.completed) continue;
      const text = q.completed ? TH.r8.chatQuestDone(q.title) : TH.r8.chatQuest(q.title, q.progress, q.goal);
      this.hud.addChat?.({ kind: "system", text });
    }
  }

  /** เปิดร้าน (เซิร์ฟเวอร์ยืนยันแล้วว่าเราอยู่ในระยะ) · ราคา สินค้า และรายการซื้อคืนมาจากเซิร์ฟเวอร์ (S2C.interaction) */
  private openShop(info: ShopInfo): void {
    const npcId = info.npcId;
    this.talk?.close();
    this.board?.close();
    this.shop = { ...info, title: NPC_BY_ID.get(npcId)?.name ?? TH.r8.shopTitle };
    this.hud.openShop?.(
      this.shopView(),
      (itemTypeId, qty) => this.requestSell(itemTypeId, qty),
      () => {
        // หน้าต่างปิดเอง (Esc ปุ่มปิด คลิกพื้นหลัง): ร้านนี้ปิดแล้ว ผลขายที่ค้างยังอัปเดตกระเป๋าตามปกติ
        if (this.shop?.npcId === npcId) this.shop = undefined;
      },
    );
  }

  /** (คลัง N10) เปิด/ปิดหน้าต่างคลัง · ผลจริงมาจากเซิร์ฟเวอร์ (StorageControl) */
  private openStorage(): void {
    const snapshot = this.storage.current;
    if (!snapshot) return;
    this.talk?.close();
    this.board?.close();
    this.closeShop();
    this.storageWin?.open({ storage: snapshot, busy: this.storage.busy });
  }

  private closeStorage(): void {
    this.storageWin?.close();
  }

  private closeShop(): void {
    if (!this.shop) return;
    this.shop = undefined;
    this.hud.closeShop?.();
  }

  private shopView() {
    const s = this.shop!;
    const pending = this.pendingSells.find(() => true) !== undefined || this.shopReq.cartPending;
    return {
      npcId: s.npcId, title: s.title, npcName: s.title, offers: s.offers, stock: s.stock, buyback: s.buyback, cart: s.cart,
      pending, buyPending: this.potions.buyPending, buyCart: this.link.sendBuyCart !== undefined,
      canBrew: s.npcId === "potion-seller" && this.link.sendBrewPotion !== undefined,
      brewPending: this.potions.brew.pending,
      ...(s.npcId === "smith" ? {
        forgeBag: { stacks: [...this.bag.values()], equipped: this.equipped },
        forgePending: !!this.forging, forgeOutcome: this.forgeOutcome,
      } : {}),
    };
  }

  private refreshShop(): void {
    if (this.shop) this.hud.updateShop?.(this.shopView());
  }

  /**
   * ขอขาย 1 ครั้ง (มีคำขอขายค้างอยู่ไม่ส่งเพิ่ม) · เหรียญและกระเป๋าเปลี่ยนเมื่อเซิร์ฟเวอร์ตอบเท่านั้น
   * requestId ใส่ได้เพื่อทดสอบส่งซ้ำ: รหัสที่ยังรออยู่ส่งซ้ำได้ เซิร์ฟเวอร์ต้องขายครั้งเดียว
   */
  private requestSell(itemTypeId: string, qty: number, requestId?: string): boolean {
    const shop = this.shop;
    if (!shop || !this.link.sendSell) return false;
    if (this.link.status !== "connected") {
      this.hud.notice(TH.notConnected, "warn");
      return false;
    }
    const repeat = requestId !== undefined && this.pendingSells.has(requestId);
    if (!repeat && this.pendingSells.find(() => true) !== undefined) return false;
    const id = requestId ?? this.newRequestId();
    const msg = { requestId: id, npcId: shop.npcId, itemTypeId, qty };
    if (!this.link.sendSell(msg)) return false;
    if (!repeat) this.pendingSells.add(id, { npcId: shop.npcId, itemTypeId, qty }, performance.now());
    this.refreshShop();
    return true;
  }

  /**
   * ผลการขาย: บอกผู้เล่นครั้งเดียวต่อรหัสคำขอ (ผลซ้ำจากการส่งซ้ำไม่ขึ้นแจ้งหรือแชทซ้ำ)
   * เหรียญและของในกระเป๋ามาจากกระเป๋าที่เซิร์ฟเวอร์ส่งมาเสมอ ไม่บวกเองฝั่งเครื่องผู้เล่น
   */
  private onSellResult(r: SellResult): void {
    const pending = this.pendingSells.take(r.requestId);
    const fresh = pending !== undefined && this.sellsDone.first(r.requestId);
    this.sellLog.push({ at: performance.now(), requestId: r.requestId, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), itemTypeId: r.itemTypeId, qty: r.qty, coinsGained: r.coinsGained, duplicate: !fresh });
    if (this.sellLog.length > 50) this.sellLog.shift();
    if (!pending) return;
    const stacks = sellInventory(r);
    if (stacks) this.onInventory({ stacks });
    if (Array.isArray(r.buyback) && this.shop?.npcId === pending.npcId) this.shop.buyback = r.buyback;
    this.refreshShop();
    if (!fresh) return;
    this.hud.shopOutcome?.({ kind: "sell", ok: r.ok });
    if (!r.ok) {
      this.hud.notice((r.reason && TH.r8.sellReasons[r.reason]) || TH.r8.sellFail, "warn");
      return;
    }
    const name = itemName(r.itemTypeId);
    this.hud.notice(TH.r8.sold(name, r.qty, formatCount(r.coinsGained)), "good");
    this.hud.addChat?.({ kind: "trade", text: TH.r8.chatSold(name, r.qty, formatCount(r.coinsGained)) });
  }

  // ---------- ร้าน D2 (ลูกทีม ค รอบ 11) ----------

  /** สร้างตอนประกาศฟิลด์ (ก่อน constructor ตั้ง link) จึงอ่าน link ผ่าน getter */
  private makeShopRequests(): ShopRequests {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const scene = this;
    return new ShopRequests({
      get link() {
        return scene.link;
      },
      newRequestId: () => this.newRequestId(),
      now: () => performance.now(),
      shop: () => (this.shop ? { npcId: this.shop.npcId, cart: this.shop.cart } : undefined),
      lockAvailable: () => this.lockAvailable(),
      applyInventory: (stacks) => this.onInventory({ stacks }),
      applyBuyback: (npcId, entries) => {
        if (this.shop?.npcId === npcId) this.shop.buyback = entries;
      },
      refreshShop: () => this.refreshShop(),
      notice: (text, tone) => this.hud.notice(text, tone),
      chat: (line) => this.hud.addChat?.(line),
      outcome: (o) => this.hud.shopOutcome?.(o),
      nameOf: (id) => itemName(id),
    });
  }

  /** ล็อกของได้เฉพาะในเมืองรอบนี้ (หัวหน้ากำหนด) · ทุ่งแสดงว่าใช้ไม่ได้แทนการส่ง */
  private lockAvailable(): boolean {
    return this.town && typeof this.link.sendLockItem === "function";
  }

  /** ปุ่มยืนยันในหน้าต่าง D2 → คำขอ 1 ครั้ง · เซิร์ฟเวอร์ที่ยังไม่รองรับตะกร้า: ขายแบบเดิมได้ครั้งละ 1 บรรทัด */
  private wireShopActions(): void {
    this.hud.setShopActions?.({
      forge: (stackId, level) => {
        if (this.shop?.npcId !== "smith" || this.forging || this.link.status !== "connected") return false;
        const msg: ForgeMessage = { npcId: "smith", stackId, level, requestId: this.newRequestId() };
        if (!this.link.sendForge?.(msg)) return false;
        this.forging = msg;
        this.forgeOutcome = undefined;
        this.refreshShop();
        // One replay of the same receipt if the original reply went missing.
        this.time.delayedCall(4000, () => {
          if (this.forging === msg) this.link.sendForge?.(msg);
        });
        this.time.delayedCall(10000, () => {
          if (this.forging !== msg) return;
          this.forging = undefined;
          this.hud.notice("ยังไม่ได้รับผล โปรดเข้าเกมใหม่เพื่อตรวจระดับ", "warn");
          this.closeShop();
        });
        return true;
      },
      sellCart: (lines) => {
        if (this.shop?.cart) return this.shopReq.sellCart(lines);
        const one = lines.length === 1 ? lines[0] : undefined;
        const stack = one ? this.bag.get(one.stackId) : undefined;
        return one && stack ? this.requestSell(stack.itemTypeId, one.qty) : false;
      },
      buyback: (lines) => this.shopReq.buyback(lines),
      lock: (stackId, locked) => this.shopReq.lock(stackId, locked),
      buy: (lines) => !this.potions.brew.pending && this.potions.buyLines(lines),
      brew: (itemTypeId, qty) => !this.potions.buyPending && !this.shopReq.cartPending && this.potions.brew.request(itemTypeId, qty),
      useBoost: (stackId) => !!this.link.sendBoost?.({action:"use",stackId, requestId:this.newRequestId()}),
      setFashion: settings => this.link.status === "connected" && !!this.link.sendFashion?.(settings),
      useStatResetCard: (stackId) => this.growthReq.requestReset(undefined, stackId),
      resetStatsFree: () => this.growthReq.requestReset(undefined, undefined, true),
      openSkillResetCard: () => { this.openSkillReset(); return true; },
      useExpansion: id=>this.potions.useItem(id),
      useTownScroll: () => this.potions.useItem(ITEM.townScroll), // (G7.175)
      openRemake: () => {
        if (this.link.status !== "connected" || this.selfPose.kind !== "alive" || !this.naming?.remake.start()) return false;
        this.auto.stop(TH.remake.name); // ล่าอยู่ = เพิ่งสู้เสมอ ใช้การ์ดไม่ได้
        return true;
      },
      moveStack: (stackId, cell) => this.bagCtl.move(stackId, cell),
      arrangeBag: () => this.bagCtl.auto(),
      discard: (stackId, qty, sure) => this.bagCtl.discard(stackId, qty, sure),
      canDiscard: () => this.bagCtl.canDiscard,
      equip: (stackId, slot) => this.equips.requestEquip(stackId, undefined, slot),
      unequip: (slot) => this.equips.requestUnequip(slot),
      allocateStats: (add) => this.growthReq.requestAllocate(add),
      learnSkills: (ranks) => this.growthReq.requestLearn(ranks),
      // (G4.8) ปุ่มรีเซ็ตแต้มของหน้าต่างสกิลทุกอาชีพ
      resetSkills: () => this.growthReq.requestReset(),
      // (G5.84) ปุ่ม "เส้นทางอาชีพ" ในหน้าสกิลของ Novice
      openClassPath: () => this.openClassPath(),
      resetInfo: () => this.resetInfo(),
      goReset: () => this.goReset(),
    });
  }

  private exposeDebug(): void {
    (globalThis as Record<string, unknown>).__upclass = {
      scene: this,
      link: this.link,
      /** (แชมป์ G10.19) บทสอน: read() control (confirm ส่งคำขอยืนยัน) */
      tutorial: () => this.tutorial,
      mainQuest: () => this.mainQuest,
      /** (ร้านยา) buyLog useLog requestBuy requestCart useItem useSlot slots (รอบ 2) */
      potion: () => this.potions,
      /** (G11.2 แชมป์ ทีม E) ปาร์ตี้: debug() = สถานะ คำเชิญ แถว คำขอ log · toggle() เปิด/ปิดหน้าต่าง */
      party: { debug: () => this.party.debug(), toggle: () => this.party.toggleWindow() },
      social: {
        debug: () => this.social.debug(),
        toggle: () => this.social.toggle(),
        open: (tab?: "all" | "favorite" | "requests" | "blocked") => this.social.open(tab),
        profile: (target: { playerId?: string; name: string }) => this.social.openProfile(target),
        addFriend: (target: { playerId?: string; name: string }) => this.social.askAddFriend(target),
        invite: (target: { playerId: string; name: string; level?: number }) => this.social.askInvite(target),
      },
      /**
       * (ลูกทีม ง เฟส 2) แถบลัด 1–8 · slots() ทุกช่อง · place(key, skillId) วางสกิลแบบหน้าต่างสกิล (ทีม ค ยังทำอยู่)
       * armSkillDrag(skillId): pointerdown ครั้งถัดไปเริ่มลากสกิลจริง (e2e ลากด้วยเมาส์จริงได้โดยไม่มีหน้าต่าง) · drops = ผลการลากวาง
       */
      hotbar: {
        slots: () => this.potions.slots.entries(),
        place: (key: string, skillId: string) => this.hotbar.place(key, skillId),
        drops: () => this.hotbar.dropLog,
        ranks: () => this.knownSkillRanks,
        armSkillDrag: (skillId: string) => {
          // กดครั้งนี้เป็นการหยิบสกิล ไม่ใช่การตี/เดิน: กันทั้ง pointerdown และ mousedown ที่ตามมา (Phaser อ่าน mousedown) แบบ keepClickFromGame
          const stopMouse = (e: MouseEvent) => {
            document.removeEventListener("mousedown", stopMouse, true);
            e.preventDefault();
            e.stopPropagation();
          };
          const start = (e: PointerEvent) => {
            if (e.button !== 0) return;
            document.removeEventListener("pointerdown", start, true);
            document.addEventListener("mousedown", stopMouse, true);
            e.stopPropagation();
            this.hud.beginSkillDrag?.(skillId, e);
          };
          document.addEventListener("pointerdown", start, true);
        },
      },
      /** (อุปกรณ์ขั้น B) log requestEquip requestUnequip */
      equip: () => this.equips,
      /** (G7.159 G7.161) move auto discard log cells */
      bag: () => this.bagCtl,
      /** (G4.4) log requestAllocate */
      growth: () => this.growthReq,
      /** (G10.20) นำทางบทสอน: startAutoWalk(target) stopAutoWalk() autoWalking log */
      autoWalk: this.autoWalk,
      /** (คลัง N10 · ชั่วคราว) log requestDeposit requestWithdraw current · window.read() */
      storage: () => this.storage,
      storageWindow: () => this.storageWin,
      /** (แชมป์ G1.2) หน้าตั้งชื่อ: read() log submit() */
      naming: () => this.naming,
      /** (แชมป์ G11.4) แชต: __upclass.chat().log / __upclass.hud.chat() */
      chat: () => this.chat,
      /** (คลัง N10) โหมดจำลองไม่มีเมือง: เรียก __upclass.openStorage() เพื่อคุยกับเจ้าหน้าที่คลังจำลอง */
      openStorage: () => this.requestInteract(STORAGE_NPC_ID, performance.now(), this.link.status === "connected"),
      equipped: () => this.equipped,
      hits: this.hitLog,
      /** (ลูกทีม ง 14 ธ.ค.) ภาพรอยฟันที่เล่น: ทิศ เป้าที่ล็อก ของเราหรือของคนอื่น */
      swings: this.swingLog,
      pickups: this.pickupLog,
      /** ของที่กำลังขอเก็บเมื่อเดินทับ */
      pickupCandidate: () => this.pickupCandidate,
      duplicates: () => this.duplicateHitsIgnored,
      /** (ลูกทีม ก 14 ธ.ค.) มานาที่ฉากรู้ (S2C.growth ล่าสุด) และจำนวนครั้งที่กด Q แล้วไม่ส่งเพราะทายว่ามานาไม่พอ */
      mana: () => ({ mp: this.knownMp, blocked: this.mpBlocked }),
      drop: () => this.link.debugDrop(),
      clockOffsetMs: () => this.clock.offsetMs,
      serverNow: () => this.clock.now(performance.now()),
      predicted: () => this.selfPos(),
      camera: () => ({ x: this.cameras.main.scrollX, y: this.cameras.main.scrollY }),
      /** ซูมกล้อง V80 (tools/e2e/camera.mjs): อ่านระดับ ป้าย จำนวนล้อที่รับ/ไม่รับ · ตั้งระดับหรือคืน 100% แทนการหมุนล้อ */
      zoom: {
        read: () => this.cameraZoom.debug(),
        set: (percent: number) => this.cameraZoom.setPercent(percent),
        reset: () => this.cameraZoom.reset(),
      },
      /**
       * ตรวจกล้อง (สคริปต์ทดสอบ): ซูม ขนาดที่เห็นเทียบขนาดหน้าต่าง กลางจอเทียบตัวเรา
       * และค่าที่กล้องถูกบีบเมื่อตัวเราอยู่มุมแมพ (ใช้ clampX/clampY ของ Phaser ไม่ย้ายกล้องจริง)
       * clamp* = ขอบซ้าย/บนของส่วนที่เห็น (worldView) ตอนกล้องชิดมุมแมพ: ซ้ายบน 0 · ขวาล่าง = ขนาดแมพ − ขนาดที่เห็น
       * (รอบ 9 ลูกทีม ก: ซูมไม่ใช่ 1 แล้ว ค่า scroll ของ Phaser ไม่ตรงขอบที่เห็น จึงแปลงเป็นขอบที่เห็นก่อนส่ง ชื่อช่องเดิม)
       */
      cameraProbe: () => {
        const cam = this.cameras.main;
        const me = this.selfPos();
        const canvas = this.game.canvas;
        const size = this.mapSize();
        // scroll → ขอบซ้าย/บนที่เห็น (Phaser ซูมรอบกลางกล้อง) · ปัด 3 ตำแหน่งกันเศษทศนิยม
        const r3 = (v: number) => Math.round(v * 1000) / 1000;
        const edgeX = (scroll: number) => r3(scroll + (cam.width - cam.displayWidth) / 2);
        const edgeY = (scroll: number) => r3(scroll + (cam.height - cam.displayHeight) / 2);
        return {
          zoom: cam.zoom,
          /** ระดับซูมที่ผู้เล่นเลือก (%) · สเกลกล้อง = 0.805 × ระดับ / 100 */
          zoomLevel: this.cameraZoom.percent,
          view: { x: cam.worldView.x, y: cam.worldView.y, width: cam.worldView.width, height: cam.worldView.height },
          canvasCss: { width: canvas.clientWidth, height: canvas.clientHeight },
          window: { width: window.innerWidth, height: window.innerHeight },
          map: size,
          self: me,
          centerOffset: me ? { x: cam.worldView.centerX - me.x, y: cam.worldView.centerY - me.y } : undefined,
          clampTopLeft: { x: edgeX(cam.clampX(-1e6)), y: edgeY(cam.clampY(-1e6)) },
          clampBottomRight: { x: edgeX(cam.clampX(1e6)), y: edgeY(cam.clampY(1e6)) },
          expectBottomRight: { x: r3(size.width - cam.displayWidth), y: r3(size.height - cam.displayHeight) },
        };
      },
      /** แผนที่ใหญ่: เปิด ปิด และอ่านสิ่งที่แสดง */
      worldMap: {
        open: () => this.worldMap?.open(this.worldMapView()),
        close: () => this.worldMap?.close(),
        read: () => this.worldMap?.debug(),
      },
      monsters: () => [...this.monsters].map(([id, r]) => ({ id, x: r.rx, y: r.ry })),
      /** (G15.35) กรอบมอนบนกลางจอ */
      monsterPanel: () => this.monsterPanel?.read(),
      /** (G3.12) หุ่นวัดดาเมจในเมือง */
      dummy: () => ({ near: this.atDummy, round: this.dummyRound, panel: this.dummyPanel?.read() }),
      /** เมือง: NPC ที่อยู่ในระยะ แผงที่เปิดอยู่ ภารกิจ และสั่งคุยแทนการกด (ใช้ใน tools/e2e/town.mjs) */
      town: {
        isTown: () => this.town,
        npcs: () => this.npcs.map((n) => ({ id: n.id, name: n.name, role: n.role, x: n.x, y: n.y, drawn: this.npcSprites.has(n.id) })),
        inRange: () => this.npcInRange,
        dialog: () => this.talk?.read(),
        board: () => this.board?.read(),
        quests: () => this.trackerLines,
        questLog: () => this.questLog,
        interactLog: () => this.interactLog,
        sellLog: () => this.sellLog,
        shopOpen: () => this.shop?.npcId,
        /** ขายด้วยรหัสที่กำหนด (ทดสอบส่งซ้ำ: รหัสเดิม 2 ครั้งต้องขายครั้งเดียว) */
        sell: (itemTypeId: string, qty: number, requestId?: string) => this.requestSell(itemTypeId, qty, requestId),
        /** (รอบ 11 ร้าน D2) ส่งตะกร้า/ซื้อคืนด้วยรหัสที่กำหนด (ทดสอบส่งซ้ำ) และอ่านผล/คำขอที่ส่งไป */
        sellCart: (lines: { stackId: string; qty: number }[], requestId?: string) => this.shopReq.sellCart(lines, requestId),
        buyback: (lines: { entryId: string; qty: number }[], requestId?: string) => this.shopReq.buyback(lines, requestId),
        shopLog: () => this.shopReq.log,
        shopSent: () => this.shopReq.sent,
        shopInfo: () => (this.shop ? { npcId: this.shop.npcId, cart: this.shop.cart, stock: this.shop.stock, buyback: this.shop.buyback } : undefined),
        bagStacks: () => [...this.bag.values()].map((st) => ({ ...st })),
        transferLog: () => this.transferLog,
        transferScreen: () => this.transferScreen?.read(),
        /** จุดบนจอ (เทียบมุมซ้ายบนของผืนเกม) ของ NPC ไว้ให้สคริปต์คลิกเมาส์จริง */
        screenOf: (id: string) => {
          const n = NPC_BY_ID.get(id);
          const cam = this.cameras.main;
          if (!n) return undefined;
          const y = n.role === "board" ? n.y - 100 : n.y - 60;
          return { x: (n.x - cam.worldView.x) * cam.zoom, y: (y - cam.worldView.y) * cam.zoom };
        },
      },
      targeted: () => this.targetedId,
      /** (ลูกทีม ง) คลิกขวาเดินและพุ่ง: สถานะและบันทึก (tools/e2e/two-players.mjs) */
      controls: () => this.controlsDebug(),
      /** แสงจุดคลิกเดิน V96.4 (ลูกทีม ง 14 ธ.ค.): ที่ยังจาง บันทึก และสิ่งที่วาด · walkPlanner ไว้ทดสอบ blocked/no-route */
      walkMarkers: (reset = false) => this.walkMarkerDebug(reset),
      walkPlanner: (mode: "map" | "open" | "boxed") => this.debugWalkPlanner(mode),
      /** ภาพท่าพุ่ง V82 (ลูกทีม ง รอบ 11): ทางที่เก็บ สิ่งที่วาด เวลาที่ชั้นนี้ใช้ · stress(n) ภาพปลอมไว้วัดเวลา */
      dashFx: (reset = false) => this.dashFxDebug(reset),
      dashFxStress: (n: number) => this.dashFxStress(n),
      /** จุดบนจอ (เทียบมุมซ้ายบนของผืนเกม) ของจุดในโลก ไว้ให้สคริปต์คลิกเมาส์จริง */
      screenOf: (x: number, y: number) => {
        const cam = this.cameras.main;
        return { x: (x - cam.worldView.x) * cam.zoom, y: (y - cam.worldView.y) * cam.zoom };
      },
      /** ล้างตัววัดเฟรมก่อนเริ่มช่วงที่จะวัด */
      resetFrames: () => this.frames.reset(),
      /** โหมดจำลอง: ล้มทันที (เหมือนกด F8) */
      knockDown: () => this.link.debugKnockDown?.(),
      /** ภาพรวมที่สคริปต์ทดสอบ 2 หน้าต่างอ่าน (tools/e2e/two-players.mjs) · ตำแหน่งจอเทียบมุมซ้ายบนของผืนเกม */
      view: () => {
        const st = this.link.state;
        const sid = this.link.sessionId;
        const cam = this.cameras.main;
        const toScreen = (p: Vec2 | undefined) =>
          p ? { x: (p.x - cam.worldView.x) * cam.zoom, y: (p.y - cam.worldView.y) * cam.zoom } : undefined;
        const players: unknown[] = [];
        st?.players?.forEach((p, key) => {
          const drawn = key === sid ? this.selfPos() : this.remotePos(this.others.get(key));
          players.push({ key, id: p.id, name: p.name, appearance: p.appearance, level: p.level, exp: p.exp, hp: p.hp, maxHp: p.maxHp, x: p.x, y: p.y, facing: p.facing, downAt: p.downAt, upAt: p.upAt, self: key === sid, drawn, screen: toScreen(drawn) });
        });
        const monsters: unknown[] = [];
        st?.monsters?.forEach((m, key) => {
          const drawn = this.remotePos(this.monsters.get(key));
          monsters.push({ key, typeId: m.typeId, hp: m.hp, maxHp: m.maxHp, mode: m.mode, x: m.x, y: m.y, drawn, screen: toScreen(drawn), shield: m.shield, shieldMax: m.shieldMax, stunUntil: m.stunUntil });
        });
        const drops: unknown[] = [];
        st?.drops?.forEach((d, key) => drops.push({ key, itemTypeId: d.itemTypeId, qty: d.qty, x: d.x, y: d.y, owner: d.priorityOwnerId, screen: toScreen(d) }));
        return {
          status: this.link.status,
          sessionId: sid,
          mapId: this.mapId,
          pose: this.selfPose,
          players,
          monsters,
          drops,
          bag: [...this.bag.values()],
          hitCount: this.hitLog.length,
        };
      },
      /**
       * ตำแหน่งผู้เล่นตามชื่อแบบเบา (สคริปต์ทดสอบเก็บทุกเฟรม): x, y = ที่เซิร์ฟเวอร์ส่งมาล่าสุด, drawn = ที่วาดบนจอ
       * ข้ามตัวที่หลุดการเชื่อมต่อ (ตัวผีที่รอต่อใหม่จากรอบก่อน)
       */
      playerByName: (name: string) => {
        const st = this.link.state;
        const sid = this.link.sessionId;
        let found: { x: number; y: number; drawn: Vec2 | undefined; self: boolean } | undefined;
        st?.players?.forEach((p, key) => {
          if (found || p.name !== name || p.disconnected) return;
          found = { x: p.x, y: p.y, drawn: key === sid ? this.selfPos() : this.remotePos(this.others.get(key)), self: key === sid };
        });
        return found;
      },
      stats: () => ({
        frames: this.frames.summary(),
        fps: this.game.loop.actualFps,
        status: this.link.status,
        sessionId: this.link.sessionId,
        players: this.others.size + (this.self ? 1 : 0),
        monsters: this.monsters.size,
        drops: this.drops.size,
        telegraphs: this.telegraphs.size,
        displayObjects: this.children.length,
        /** ตัววาดชั่วคราว (?art=0): ของประกอบที่สร้างภาพอยู่ / ทั้งแมพ */
        props: (this.world as { propCounts?: () => { live: number; total: number } }).propCounts?.(),
        /** หน่วยความจำ JS ของหน้า (Chrome เท่านั้น ค่าละเอียดต้องเปิด Chrome ด้วย --enable-precise-memory-info) */
        jsHeapMB: (() => {
          const m = (performance as { memory?: { usedJSHeapSize: number } }).memory;
          return m ? Math.round((m.usedJSHeapSize / 1_048_576) * 10) / 10 : undefined;
        })(),
        bag: [...this.bag.values()],
      }),
    };
  }
}

/** (G5.91) หน้าตาที่ฉากส่งให้ตัววาด (ชุด อาชีพ อาวุธ แสงอาวุธ) · ระหว่างแสงเปลี่ยนอาชีพใช้ค่าก่อนเปลี่ยน */
interface ClassLook {
  appearance: Parameters<NonNullable<PlayerSprite["setAppearance"]>>[0];
  mageTrial: boolean;
  clericTrial: boolean;
  starterOutfit: boolean;
  novice: boolean;
  assassinTrial: boolean;
  archerTrial: boolean;
  gear: Parameters<NonNullable<PlayerSprite["setGear"]>>[0];
  forge: number;
}
function lookOf(p: { appearance?: unknown; assassinTrial?: boolean; clericTrial?: boolean; mageTrial?: boolean; starterOutfit?: boolean; novice?: boolean; archerTrial?: boolean; forgeLevels?: { get(slot: string): number | undefined } }, gear: ClassLook["gear"]): ClassLook {
  return {
    appearance: p.appearance as ClassLook["appearance"],
    mageTrial: !!p.mageTrial,
    clericTrial: !!p.clericTrial,
    starterOutfit: !!p.starterOutfit,
    novice: !!p.novice,
    assassinTrial: !!p.assassinTrial,
    archerTrial: !!p.archerTrial,
    gear,
    forge: p.forgeLevels?.get(p.archerTrial ? "left-hand" : "right-hand") ?? 0,
  };
}
