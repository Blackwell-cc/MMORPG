import * as soulPlayer from "../soul/player.mjs";
import * as soul from "./soul-look.ts";
import { DODGE_SIZE, dodgeWordUrl } from "./dodge-word.ts";
import { GeodeView } from "./geode-view.ts";
import { CobraView } from "./cobra-view.ts";
import { MarshalView, millGust } from "./marshal-view.ts";
import { BellView, ringBell } from "./bell-view.ts";
import * as PathFX from "./archer-ii-fx.mjs";
import { lookFor, type AvatarJob } from "@upclass/shared/avatar.ts";
import { isAppearance } from "@upclass/shared/rules/appearance.ts";
import {BoarView} from "./boar-view.ts";
import {QueenView} from "./queen-view.ts";
import { GuardianView } from "./guardian-view.ts";
import * as cleric from "./cleric-art.ts";
import { BastionView } from "./bastion-view.ts";
import { TwinpineView } from "./twinpine-view.ts";
import { GlasswingView } from "./glasswing-view.ts";
import { DewView } from "./dew-view.ts";
import { OakView } from "./oak-view.ts";
import { paintAreaWarning } from "./warn-area.ts";
import { KnifeFlights } from "./assassin-flights.ts";
import { statusGlyph, breakShadow } from './assassin-fx.ts';
import { DAGGERS, KNIFE_MOVES } from "@upclass/shared/data/assassin.ts";
import { renderScale } from "../../logic/render-scale.ts";
import { touchMode } from "../../logic/touch-mode.ts";
import { ON_GPU } from "../steady-canvas.ts";
import { paintMageCast, paintMageGround, paintMageImpact, paintMageStatus } from "./mage-battle-fx.ts";
import { affinity } from "./mage-aura.ts";
import { isEarthCast, CHAIN_LIGHTNING, elementSpell, FIRE_BALL, FLAME_PILLAR, trialMageAttack } from "@upclass/shared/data/mage-541.ts";
import { fireBlast } from "./mage-fire.ts";
import { spellTimeOf } from "@upclass/shared/rules/attack-speed.ts";
import type { HitEvent } from "@upclass/shared";
import { ForestView, retryForestSheets } from "./forest-view.ts";
import { TownDummyView } from "./town-dummy-view.ts";
import { TOWN_DUMMY } from "@upclass/shared/data/town-dummy.ts";
import { lastSheetBytesAt } from "./sheet-fetch.ts";
import { lastDecodeBytesAt, sharedBitmapDecoder } from "./bitmap-decode.ts";
import { NeighbourPreload, type NeighbourGate } from "./neighbour-preload.ts";
import { layoutFor } from "../../logic/map-collision.ts";
// ตัววาดโลกด้วยภาพที่เจ้าของอนุมัติ: วาดลงผืนผ้าใบ 2D ที่วางทับกล้อง Phaser ด้วยฟังก์ชันวาดของ Codex
// ทำไมใช้ผืนผ้าใบ 2D: ภาพต้นแบบของ Codex ทั้งตัวละคร เอฟเฟกต์ เลข และเสียง เขียนด้วย Canvas 2D
// เรียกโค้ดเดิมได้ตรงตัว จึงได้ภาพตรงต้นแบบที่สุดโดยไม่วาดใหม่ Phaser ยังดูแลฉาก กล้อง และการกดปุ่มเหมือนเดิม
//
// กติกา: ทุกอย่างที่วาดมาจากข้อมูลที่ฉากส่งมา (ผลที่เซิร์ฟเวอร์ยืนยัน หรือท่าที่เริ่มแล้ว) ตัววาดไม่ตัดสินผลใด ๆ
import { vitalMeter } from "../vital-meter.ts";
import Phaser from "phaser";
import type { AreaShape, MonsterMode } from "@upclass/shared";
import { getMove } from "@upclass/shared/data/moves.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { DropGlowPainter, dropGlowTier, type DropTier } from "./drop-glow.ts";
import { dropFade } from "./drop-fade.ts";
import { drawElement, monsterCaption, monsterLevelCaption, monsterNameColor } from "./monster-mark.ts";
import { LABEL_LAYOUT, MonsterLabelLayout, boxesHit, labelLines, type LabelBox, type LabelCandidate, type LabelMode, type LabelPlace } from "../../logic/monster-labels.ts";
import { NUMBER_MAX_LIFT, NUMBER_RISE, liveNumberBox, numberKeepOutBoxes, numberSides, placeNumber, type NumberBox } from "../../logic/number-lift.ts";
import { MoonRipples } from "./paint-moon.ts";
import { paintWind } from "./paint-wind.ts";
// (G9.75) ตัววาดเกสรรุ่นเร็วของเรา ภาพเหมือน paint-pollen.ts ของ Codex ที่ไม่แก้
import { paintPollenFast } from "./pollen-paint.ts";
import { mapLevels } from "../../logic/map-levels.ts";
import { paintMeadow } from "./paint-meadow.ts";
import { paintVillage } from "./paint-village.ts";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import type { DropClaim } from "../../logic/world-rules.ts";
import type {
  DamageSpec,
  DropSprite,
  MonsterSprite,
  LifePose,
  NpcInit,
  NpcSprite,
  PlayerSprite,
  DashFx,
  SpeakerArt,
  SwingSpec,
  TelegraphHandle,
  ScreenRect,
  Vec2,
  WorldRenderer,
} from "../../view/renderer.ts";
import {
  MAP,
  ellipse,
  makeLootPainters,
  paintAscension,
  paintBasicGlint,
  paintBlade,
  paintBladeEdge,
  paintCharge,
  paintNumbers,
  paintSlamImpact,
  paintSlamWarning,
  paintSparks,
  paintWarriorGround,
  paintWarriorHurt,
  playWarriorSound,
  SKY_START,
} from "./codex/painters.js";
import { paintDash, durationS as DASH_FX_S } from "./codex/dash-v82/paint-dash.mjs";
import { paintWalkMarker, durationS as WALK_FX_S } from "./codex/walk-marker-v96/paint-walk-marker.mjs";
import { ICON_COIN, iconRect, worldImages, worldPicture, type WorldImages } from "./assets.ts";
import * as assassin from "./assassin-art.ts";
import { ArcherArt } from "./archer-art.ts";
import { BurstArt } from "./archer-burst.ts";
import { RootArt } from "./archer-roots.ts";
import { HunterPulseArt, type PulseStep } from "./archer-pulse.ts";
import { DewArt, type DewGain } from "./archer-dew.ts";
import { EmberArt } from "./archer-fire.ts";
import { MageArt } from "./mage-art.ts";
import { makeAction, poseTime, WarriorView } from "./warrior.ts";
import { RIG_ON, type RigArt } from "./warrior-rig.ts";
import { NOVICE_HIT_S, paintNoviceHit } from "./novice-fx.ts";
import { profiles as GAIT, scale as GAIT_SCALE } from "./codex/warrior-v99g/warrior-gait-v99c/gait.mjs";

/** (G16.49) ฝีเท้านักธนู/นักเวท: ครึ่งรอบก้าววิ่งเท่านักรบ (พิกเซลโลก) · ขยับเกินนี้ในเฟรมเดียว = วาร์ป ไม่ใช่ก้าว */
const RANGED_HALF_STRIDE = (GAIT.jog.stride * GAIT_SCALE) / 2;
const RANGED_JUMP_PX = 65;

import {noviceReady} from "./novice-outfit.mjs";
import { lookItems, roomForAntlers } from "./character-look.ts";
import { arrivalShare } from "../../logic/loading.ts";

import { IMPACT_GRACE_S, isNoviceStrike, strikeOf, type StrikeRun } from "./warrior-strikes.ts";
import { hitCast, hitLook, type HitCast } from "./hit-cast.ts";
import { markers as rallyMarkers } from "./codex/warrior-v99g/warrior-play-v103/effects.mjs";
import { trainingCapOn, lookBits, type WornGear } from "../../logic/warrior-look.ts";
import { hatSheetWatch } from "../../logic/hat-sheet-need.ts";
import { MarkArt } from "./archer-mark.ts";
import { SLIME_ART_SCALE, SlimeView } from "./slime.ts";
import { bakeStats, retryYoungleafAtlas, YoungleafView } from "./youngleaf-view.ts";
import { splitDamage, YOUNGLEAF_LOOKS, youngleafKey } from "./youngleaf-look.ts";
import { CENTER, monsterTag, NOVICE_HIT_MAX, NoviceHitSpread, noviceSfx, placeFor, SFX, SFX_GATE, sfxFor, type NoviceBeat, type SfxPlace } from "./sfx-bank.ts";
import { linePictures, picturesFree as windowPicturesFree, whenPicturesFree, windowPicturesLoading } from "../ui/board-picture.ts";
import { toDemo, toWorld, UNIT } from "./units.ts";
import { warmSkillFx } from "../skill-warmup.ts";
import { PropLayer } from "./props.ts";
import { downloadBytes, hasMapArt, MapArt, type MapArtStats } from "./map-art.ts";
import { NpcArtView } from "../town/npc-view.ts";
import { TownAdventurers } from "../town/adventurers.ts";
import { paintQuestGroundGlow } from "../ui/quest-sign-art.ts";
import { drawTownTag, QUEST_MARK_HIT, questMarkCenter, townTagWidth } from "../town/town-tags.ts";
import { levelUpLabelBox, townTagBox, underFlag } from "../../logic/tutorial-flag-layout.ts";
import { plateLabel, type QuestMarkKind } from "../../logic/tutorial.ts";
import { shownMarkers } from "../../logic/town-markers.ts";
import { stackPlates, type Plate, type PlateBounds } from "../../logic/nameplates.ts";
import { GUILD_TAG, guildTagText, plateHeight } from "../../logic/guild-tag.ts";
import { SpeechBoard } from "../../logic/chat-bubble.ts";
import { paintSpeech, type SpeechAnchor, type SpeechBox } from "./chat-bubble.ts";
import { levelUpPlateAlpha } from "../../logic/level-up-plate.ts";
import { overheadMpFraction, type OwnMp } from "../../logic/overhead-mp.ts";
import { WALK_MARKER, type WalkMarkerResult, type WalkMarkerView } from "../../logic/walk-marker.ts";
import type { HuntRing } from "../../logic/hunt-ring.ts";
import { paintHuntRing } from "./hunt-ring.ts";
import type { SurveyMark } from "../../logic/survey.ts";
import { clearOf, paintSurveyGlow, paintSurveyMark, surveyMarkBox } from "./survey-point.ts";
import { groupVolume, PREVIEW_CUE, SOUND_GROUPS, soundGroup, soundSettings, type SoundGroup, type SoundSettings } from "../../logic/sound-settings.ts";
import { PAGE_AUDIO } from "../../logic/page-audio.ts";
import { DECODE_SCALE_KEY, plateShrink, townTagText } from "../../logic/camera-zoom.ts";
import { displaySettings } from "../../logic/display-settings.ts";
import { TH } from "../../logic/text-th.ts";
import { itemWorldArt } from "../ui/item-art.ts";
import { outfitReady } from "./outfit-layers.ts";
import { NULL_CTX, isNullCanvas } from "./null-canvas.ts";
import { TextWidths } from "./text-widths.ts";
import { boxOutside, outsideView, reachOf, type ViewRect } from "./player-reach.ts";
import { paintClassChange } from "./class-change-fx.ts";
import type { ClassFxView, JobKey } from "../../logic/class-change.ts";
import { drawFiltered, type LocalBox } from "./filter-plate.ts";

/** (ลูกทีม ค รอบ 12) ภาพของตก V93 ที่โหลดแล้ว ตามรหัสไอเทม · ความสูงตัววุ้นเดิมของ loot.mjs ที่ s = 1 (y −18 ถึง 16) */
/** (G12.35) ภาพของบอสทุ่งแต่ละตัว · บอสทุกตัวในทะเบียน shared/data/field-bosses.ts ต้องมีแถวที่นี่ (field-bosses.test.ts) */
export const BOSS_VIEWS: Readonly<Record<string, new (id: string, typeId: string) => SlimeView>> = {
  "crystal-geode": GeodeView,
  "amber-cobra": CobraView,
  "mill-marshal": MarshalView,
  "camp-bell": BellView,
  "tower-bastion": BastionView,
  "stairs-twinpine": TwinpineView,
  "hollow-glasswing": GlasswingView,
  "meadow-dewdrop": DewView,
  "oakheart-slime": OakView,
  "guardian-hollowwood": GuardianView,
  "queen-maple": QueenView,
  "furnace-boar": BoarView,
};
const DROP_ART = new Map<string, HTMLImageElement>();
const DROP_ICON_HEIGHT = 34;
/** (G9.77) มอนที่ยืนห่างขอบกล้องไม่เกินเท่านี้ (พิกเซลโลก) นับว่าอยู่ในจอ: ตัวสูงยื่นเข้าจอได้ */
const MONSTER_VIEW_PAD = 160;

/**
 * G7.27 ขยายสองเท่าจาก 0.4 โดยไม่แตะระยะเก็บของ
 * ใช้กับเงา วงแสง ไอคอน ระยะเด้ง และภาพลอยเข้าตัว · ระยะเก็บของไม่เกี่ยว (กติกาเซิร์ฟเวอร์)
 */
export const DROP_ART_SCALE = 0.8;
const DROP_LABEL = { size: (13 * 0.8) / UNIT, below: 17, height: 18 / UNIT, pad: 7 / UNIT } as const;

/** มุมนอนของท่าล้มชั่วคราว (เรเดียน) เกือบราบพื้น */
const LIE_ANGLE = Math.PI * 0.46;
/** (G18.86) เผื่อรอบกรอบป้ายชื่อตอนคัดป้ายนอกกล้อง (หน่วยป้าย ×k×s): ตัวอักษรกับเส้นขอบล้นกรอบได้ราว 4 · เผื่อ 16 */
const PLATE_PAD = 16;
/** ช่วงล้มของท่าชั่วคราว ตรงกับที่ขอ Codex ราว 0.6 วินาที */
const FALL_MS = 600;

/** 0 = ยืน 1 = นอนราบ · null = ไม่ได้อยู่ในท่าล้มหรือลุก */
function lifeTilt(life: LifePose): number | null {
  if (life.kind === "down") {
    const t = Math.min(1, Math.max(0, life.elapsedMs / FALL_MS));
    // ล้มเร็วขึ้นตอนท้าย แล้วเด้งเล็กน้อยตอนแตะพื้น
    const fall = t * t;
    const bounce = t >= 1 ? 0 : Math.max(0, (t - 0.85) / 0.15) * 0.06;
    return Math.min(1, fall + bounce);
  }
  if (life.kind === "getUp") {
    const t = Math.min(1, Math.max(0, life.elapsedMs / PLAYER.getUpMs));
    return t >= 1 ? null : (1 - t) ** 2;
  }
  return null;
}

const NAME_FONT = '"Prompt", "Leelawadee UI", "Noto Sans Thai", Tahoma, sans-serif';
const nowS = (): number => performance.now() / 1000;

/**
 * (ลูกทีม ก รอบ 20 · T12) ระบบเสียงที่สร้างไว้ตั้งแต่โหลดเกม: การสร้างใช้เวลา 50–200 ms (วัดใน Chrome)
 * เดิมสร้างตอนผู้เล่นกดปุ่ม/คลิกครั้งแรก เฟรมนั้นจึงค้าง (Q ครั้งแรกของ e2e) · สร้างก่อนกดได้ แต่จะหยุดอยู่ (suspended)
 * จนผู้เล่นกดครั้งแรก แล้ว resume() ซึ่งใช้ไม่ถึง 1 ms
 */
export function prepareAudio(): void {
  // (G16.51) ตัวเดียวของทั้งหน้า (logic/page-audio.ts): ฟังการกดตั้งแต่จอโหลด ปลุกซ้ำจนเสียงเดินจริง
  PAGE_AUDIO.start();
}
/**
 * (G15.5) ทางเสียงของแต่ละกลุ่ม: ตัวเล่นเสียงของ Codex (playWarriorSound) ต่อเข้า audio.destination เสมอ
 * จึงส่ง "บริบทเสียง" ที่ destination ชี้ไปยังระดับของกลุ่มแทน ส่วนอื่นเรียกบริบทจริง (ไม่ต้องแก้ไฟล์ของ Codex)
 */
function makeMixer(audio: AudioContext): Record<SoundGroup, { gain: GainNode; audio: AudioContext }> {
  const out = {} as Record<SoundGroup, { gain: GainNode; audio: AudioContext }>;
  for (const g of SOUND_GROUPS) {
    const gain = audio.createGain();
    gain.connect(audio.destination);
    const routed = new Proxy(audio, {
      get(target, prop) {
        if (prop === "destination") return gain;
        const v: unknown = Reflect.get(target, prop, target);
        return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
      },
    });
    out[g] = { gain, audio: routed };
  }
  return out;
}

/** ผู้เล่นตั้งค่าลดการเคลื่อนไหวในเครื่อง ใช้โหมดแสงเบาแบบเดียวกับกล่อง "ลดแสง" ในเดโม */
const CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** (G9.88 ต่อ 3) ?preload=0 = ไม่โหลดแมพข้างเคียงล่วงหน้า (วัดเวลาเปลี่ยนแมพ/เฟรมแบบเปิด-ปิด) */
const NEIGHBOURS_OFF = typeof location !== "undefined" && new URLSearchParams(location.search).get("preload") === "0";
/** (G9.88 ต่อ 3) เบราว์เซอร์/ผู้เล่นตั้งประหยัดเน็ต (อ่านทุกครั้ง เปลี่ยนระหว่างเล่นได้) */
function saveData(): boolean {
  return typeof navigator !== "undefined" && (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
}
/** ชั้นท่าพุ่งอ่านค่านี้ทุกเฟรม (ผู้เล่นเปลี่ยนการตั้งค่าเครื่องแล้วเห็นผลทันที · e2e จำลองได้โดยไม่โหลดหน้าใหม่) */
const REDUCED_MOTION = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
/** ระยะ (พิกเซลโลก) ที่ได้ยินเสียงของคนอื่นหรือมอน */
const HEAR_RANGE = 700;

interface DropView {
  id: string;
  itemTypeId: string;
  qty: number;
  wx: number;
  wy: number;
  claim: DropClaim;
  inRange: boolean;
  bornAt: number;
  /** (G7.74) ระดับแสงตามเกรดของชนิดไอเทม คิดครั้งเดียวตอนของเกิด */
  tier: DropTier;
  /** (G6.110) เหลือเวลาบนพื้นกี่มิลลิวินาที */
  left?: number | undefined;
}

interface WarningView {
  area: AreaShape;
  actorId: string | undefined;
  hostile: boolean;
  progress: number;
  /** นาฬิกาวาดตอนครบเวลา (กระแทก) */
  landedAt: number | null;
  warnS: number;
  alive: boolean;
}

/**
 * (G15.16 · แชมป์) ภาพคำว่า "หลบ" แบบ A ที่เจ้าของเลือก (public/art/v95/dodge-th.png วาด 96 × 40 พิกเซลจอ 13 KB)
 * เริ่มโหลดตอนสร้างตัววาดโลก คนแรกที่หลบได้จึงเห็นภาพเลย · ถ้ายังโหลดไม่เสร็จใช้ตัวอักษรเดิม
 */
const DODGE_ART = { ...DODGE_SIZE, gap: 28 } as const;
let dodgeImage: HTMLImageElement | undefined;
function dodgeArt(): HTMLImageElement | undefined {
  if (!dodgeImage) {
    dodgeImage = new Image();
    dodgeImage.decoding = "async";
    dodgeImage.src = dodgeWordUrl();
  }
  return dodgeImage.complete && dodgeImage.naturalWidth > 0 ? dodgeImage : undefined;
}

/** คำว่าหลบลอยเหนือตัว (HitEvent.dodged) · ภาพ dodge-th ของ V95 (G15.16) */
interface DodgeFx {
  time: number;
  x: number;
  y: number;
  actorId: string;
}

interface PickupFx {
  time: number;
  x: number;
  y: number;
  itemTypeId: string;
  actorId: string;
}

/** effect ในรูปแบบเดียวกับอาร์เรย์ effects ของเดโม (slash / hit / death) */
type DemoEffect = Record<string, unknown> & { type: string; time: number };

export class ArtWorld implements WorldRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private img: WorldImages | undefined;
  private ground: HTMLCanvasElement | undefined;
  private props: PropLayer | undefined;
  /** (G9.78) จอโหลดบังแมพอยู่ (ฉากตั้งทุกเฟรม): ภาพแมพโหลดเฉพาะของในจอที่จุดมาถึง */
  private arrivalFocus = false;
  /** (G9.95) เกมต้องใช้เน็ต (ปิงยังไม่นิ่งหรือสูง กำลังสู้): โหลดแมพข้างเคียงพัก · ฉากตั้งทุกเฟรม (logic/line-calm.ts) */
  private lineHeld = false;
  private lineCut = false;
  /** (G9.80 ต่อ) จอโหลดที่ขึ้นอยู่คือจอแรกตอนเข้าเกม (แถบรอบจอรอของในจอครบทุกไฟล์) */
  private arrivalEntry = false;
  /** ระยะยกป้ายชื่อล่าสุด (ไว้ให้ e2e อ่าน) */
  /** ป้ายชื่อล่าสุด (ไว้ให้ e2e ตรวจว่าไม่ทับกัน) · กล่อง = ตำแหน่งหลังยกแล้ว พิกเซลโลก */
  /** (G15.16) ระยะยกป้ายชื่อของแต่ละคนในเฟรมนี้ (คำว่าหลบยึดเหนือป้ายที่ยกแล้ว) */
  private plateLiftOf = new Map<WarriorView, number>();
  private plateLifts: Array<{ name: string; self: boolean; lift: number; box?: { x: number; top: number; width: number; height: number } }> = [];
  /** ผังแมพปัจจุบัน (จุดเชื่อมใช้ตัดสินป้ายทางออก) · ลูกทีม ค เพิ่ม 13 ธ.ค. */
  private layout: MapLayout | undefined;
  /**
   * (G9.88 ต่อ 3 · หัวหน้าสั่ง) โหลดแมพข้างเคียงล่วงหน้าแบบเงียบ (neighbour-preload.ts) ระหว่างยืนหรือเดิน
   * เฉพาะตอนไม่มีอะไรที่ผู้เล่นต้องใช้กำลังโหลด (neighbourBusy) · ?preload=0 หรือเบราว์เซอร์ตั้งประหยัดเน็ต (Save-Data) = ไม่โหลด
   */
  private readonly neighbours = new NeighbourPreload({
    busy: () => this.neighbourBusy(),
    walking: () => this.props?.art?.walking ?? false,
    held: () => this.lineHeld,
    cut: () => this.lineCut,
    gates: () => this.neighbourGates(),
    files: (g) => {
      const dest = layoutFor(g.to);
      const v = this.lastView;
      return dest ? MapArt.neighbourFiles(dest, g.at, { width: v?.width ?? 1920, height: v?.height ?? 1080 }) : Promise.resolve({ arrival: [], rest: [] });
    },
    download: downloadBytes,
  });
  /** NPC ของเซิร์ฟเวอร์ในเมือง (createNpc) ตัวคนวาดเป็นฉากโดย MapArt ตรงนี้ใช้แค่ป้ายและปุ่ม E · ลูกทีม ค */
  private readonly npcs = new Set<NpcArtView>();
  private worldW = 0;
  private worldH = 0;
  private readonly mage = new MageArt();
  private readonly archer = new ArcherArt();
  /** (G5.91) แสงเปลี่ยนอาชีพต่อผู้เล่น (ฉากส่งมาทุกเฟรมจาก logic/class-change.ts) */
  private readonly classFx = new Map<string, ClassFxView>();

  /** (G5.91) โหลดภาพอาชีพแรกไว้เงียบ ๆ (Novice Lv 10 / เควสเลือกอาชีพ): ตัวของนักธนูกับนักเวท และชุดที่จะได้ · นักดาบใช้โครงเดียวกับ Novice */
  preloadJobArt(gears: readonly WornGear[] = []): void {
    this.archer.preload();
    this.mage.preload();
    for (const gear of gears) this.gearReady(gear);
  }

  /** (G5.91) ภาพของอาชีพนี้และของที่สวมครบ วาดได้ทั้งตัวไหม (ไม่ครบ = แสงค้างรอก่อนสลับชุด) */
  jobArtReady(job: JobKey, gear?: WornGear): boolean {
    const worn = this.gearReady(gear);
    if (job === "soul-binder") return soul.warm() && worn;
    if (job === "assassin") { void assassin.ready(); return assassin.loaded() && worn; }
    if (job === "cleric") { void cleric.ready().catch(() => undefined); return cleric.loaded() && worn; }
    if (job === "archer") { this.archer.preload(); return this.archer.ready() && worn; }
    if (job === "mage") { this.mage.preload(); return this.mage.ready() && worn; }
    return worn;
  }

  /** (G5.91) ภาพของทุกชิ้นที่สวมมาแล้ว · เรียกแล้วเริ่มโหลดชิ้นที่ยังขาด (ถามครบทุกอย่างก่อนสรุป) */
  private gearReady(gear: WornGear | undefined): boolean {
    const bits = lookBits(gear);
    const parts = outfitReady(bits), novice = noviceReady(bits);
    const hat = !trainingCapOn(bits) || this.hatSheet([bits], (b) => b).done > 0;
    return parts && novice && hat;
  }
  private readonly burst = new BurstArt();
  private readonly ember = new EmberArt();
  private readonly pulse = new HunterPulseArt();
  private readonly dew = new DewArt();
  private readonly mark = new MarkArt();
  private readonly roots = new RootArt();
  private isRanged(id: string) { return this.mage.has(id) || this.archer.has(id); }
  private readonly moonRipples = new MoonRipples();
  private readonly players = new Map<string, WarriorView>();
  /** (G9.100) แผ่นหมวกที่มีคนในแมพสวม (logic/hat-sheet-need.ts) · headwear.ts โหลดแบบแยกไฟล์เหมือนตอนอบหัว */
  private readonly hatSheet = hatSheetWatch(() => import("./headwear.ts").then((m) => m.needSheet()));
  private readonly mage541Fx = new Map<string,{
    action:import("@upclass/shared").ActionEvent;start:number;impact:number;
    spell:NonNullable<ReturnType<typeof trialMageAttack>>;
    beats:number[];
    center?:{x:number;y:number};
    burstAt?:number;
    aimOrigin?:{x:number;y:number};
    releaseTip?:{x:number;y:number};
    lastContact?:{index:number;point:{x:number;y:number}};
  }>();
  private readonly mageContacts: {id:string;target:string;point?:{x:number;y:number};from:{x:number;y:number};at:number;radius:number}[]=[];
  private readonly nightCues=new WeakMap<object,number>();
  private readonly shatters:{x:number;y:number;at:number}[]=[];
  private readonly flights=new KnifeFlights();
  private readonly knifeMarks=new Map<string,{poison?:number;mark?:number}>();
  private knifeMp?:{at:number;mp:number};
  knifeContact(id:string,fx:NonNullable<import("@upclass/shared").HitEvent["knife"]>){
    const state=this.knifeMarks.get(id)??{};
    const at=nowS();
    if(fx.poison)state.poison=at;
    if(fx.mark)state.mark=at;
    if(fx.consume){
      delete state.mark;
      if(fx.breakAt)this.shatters.push({x:toDemo(fx.breakAt.x),y:toDemo(fx.breakAt.y),at});
    }
    if(fx.mp)this.knifeMp={at,mp:fx.mp};
    this.knifeMarks.set(id,state);
  }

  private readonly mageStatuses=new Map<string,Map<string,{at:number;duration:number}>>();
  /** ภาพท่าพุ่ง V82 ต่อผู้เล่น (ฉากส่งทุกเฟรมผ่าน PlayerSprite.setDash) · ชั้นท่าพุ่งของลูกทีม ง รอบ 11 */
  private readonly dashFx = new Map<string, DashFx>();
  private readonly dashLog = new DashLayerLog();
  /** แสงจุดคลิกเดิน V96.4 ของตัวเรา (ฉากส่งทุกเฟรมผ่าน setWalkMarkers) · ลูกทีม ง 14 ธ.ค. */
  private walkMarkers: readonly WalkMarkerView[] = [];
  private readonly walkLog = new WalkLayerLog();
  private readonly monsters = new Map<string, SlimeView>();
  /** (G9.77) กล้องของเฟรมที่วาดล่าสุด (พิกเซลโลก) */
  private lastView: { x: number; y: number; width: number; height: number } | undefined;
  private readonly drops = new Map<string, DropView>();
  private readonly warnings = new Set<WarningView>();
  private effects: DemoEffect[] = [];
  private pickups: PickupFx[] = [];
  private dodges: DodgeFx[] = [];
  /** (G6.10) เลขส่วนที่โล่ดูด (สีเทา) และป้ายโบนัสระหว่างสตัน ลอยข้างเลข HP */
  private shieldNumbers: Array<{ time: number; x: number; y: number; amount: number; roots?:boolean }> = [];
  private bonusTags: Array<{ time: number; x: number; y: number; pct: number }> = [];
  /** ซูมกล้องของเฟรมนี้ (V80 ของทีม ก: 0.805–1.5) ป้ายบนโลกใช้คงขนาดบนจอ */
  private labelZoom = 1;
  /** (G2.28) ซูมที่ใช้คิดขนาดป้ายชื่อคน: มือถือที่ซูมออกได้ป้ายเล็กลงเล็กน้อย */
  private get plateZoom(): number {
    return this.labelZoom > 0 ? this.labelZoom / plateShrink(this.labelZoom) : 1;
  }
  /** (G15.40) ป้ายมอนในฝูง: เลือกป้ายเต็มหรือ "Lv. N" ต่อตัว (logic/monster-labels.ts) · labelPlaces อ่านได้จากเทสต์ในเบราว์เซอร์ */
  private readonly labelLayout = new MonsterLabelLayout();
  /** (G18.92) ความกว้างข้อความของป้ายมอนและป้ายชื่อผู้เล่น · ล้างเมื่อฟอนต์เว็บโหลดเสร็จ */
  private readonly labelWidths = new TextWidths();
  private offFonts: () => void = () => {};
  /** (G15.43) โหมดและตำแหน่งป้ายมอนของเฟรมล่าสุด (hidden = ย้ายลงแล้วไม่มีที่ ไม่วาด) */
  labelPlaces = new Map<string, LabelPlace>();
  /** (G15.42) ตัวที่ลดป้ายและหลอดลงเท้าในเฟรมล่าสุด (ใช้หาที่เลขดาเมจหลบ) */
  private loweredNow: ReadonlySet<SlimeView> = new Set();
  /** (แชมป์ G10.19) เครื่องหมายเควสปัจจุบัน และกรอบคลิกของมันในพิกัดโลก (วัดตอนวาด) */
  private questMarkSpecs: readonly {npcId:string;kind:QuestMarkKind}[]=[];
  private readonly townTagBounds: PlateBounds[] = [];
  /** (G11.41) ข้อความแชตบนหัว · speechBoxes = กรอบที่วาดล่าสุด (ไว้ตรวจ) */
  private readonly speech = new SpeechBoard();
  private speechAt = 0;
  private speechBoxes: SpeechBox[] = [];
  private questMarkHits: {npcId:string;x:number;y:number;hw:number;hh:number}[]=[];
  /** (แชมป์ G10.60) ขอบบนของป้ายชื่อ NPC รวม ! / ? (พิกัดโลก) จากการวาดครั้งล่าสุด */
  private readonly plateTops = new Map<string, number>();
  /** (G9.91) ป้ายประตูที่วาดในเฟรมล่าสุด (กล่อง CSS px และความทึบ) ให้ e2e ตรวจ */
  private gateSigns: { id: string; box: ScreenRect; alpha: number }[] = [];
  readonly gateSignLog = () => this.gateSigns;
  /** (G10.50) กรอบธงบนจอระหว่างแสดง · ป้ายเมืองที่หลบในเฟรมล่าสุด (ให้ e2e อ่าน) */
  private bannerBox: () => ScreenRect | undefined = () => undefined;
  private numberKeepOut: () => readonly ScreenRect[] = () => [];
  private labelKeepOut: () => readonly ScreenRect[] = () => [];
  /** (G15.66) ป้ายชื่อคนอื่นที่หลบ HUD อยู่ (ต้องพ้นเผื่อช่องว่างก่อนกลับมา ไม่กระพริบที่ขอบ) */
  private platesUnderHud = new Set<string>();
  private bannerHidden: string[] = [];
  readonly bannerHiddenLog = () => this.bannerHidden;
  private shakeAt = -20;
  private shakeStrength = 0;
  private audio: AudioContext | undefined;
  /** (G15.5) ทางเสียงแยกกลุ่ม: เสียงแต่ละกลุ่ม → ระดับกลุ่ม → ลำโพง (ระดับรวมคูณไว้ในระดับกลุ่มแล้ว) */
  private mixer: Record<SoundGroup, { gain: GainNode; audio: AudioContext }> | undefined;
  private readonly offSound: Array<() => void> = [];
  private lastImpactSound = -20;
  /** (G5.87) เสียงโดนของฟันฉับครั้งล่าสุดของตัวเรา (ไม่เกิน 3 เสียงต่อการฟัน) */
  private noviceSlash: { id: string | number; spread: NoviceHitSpread } = { id: -1, spread: new NoviceHitSpread("slash") };
  /** (G5.87) เสียงชนของโล่ผลักแต่ละครั้ง (ทุกคนที่ได้ยิน) · ตั้งตอนเสียงชนหรือไม่โดนเล่นแล้ว */
  private readonly novicePush = new WeakMap<StrikeRun, NoviceHitSpread>();
  /** (G5.19) มอนที่ถูกคำรามเรียก → เวลาวาดที่เห็นครั้งแรก (เครื่องหมายเหนือหัวค่อย ๆ ขึ้น) */
  private readonly taunts = new Map<string, number>();
  private readonly loot: ReturnType<typeof makeLootPainters>;
  /** (G7.74) แสงของตกตามเกรด · ภาพแสงวาดไว้ครั้งเดียว */
  private readonly dropGlow = new DropGlowPainter();
  private readonly onRender = (): void => {
    try {
      this.render();
    } catch (err) {
      // (G9.123) วาดพังกลางทาง: คืนผืนผ้าใบเป็นค่าเริ่มต้น (save/clip/alpha ที่ค้าง) เฟรมหน้าวาดใหม่ได้ · ตัวกันของลูปลงคอนโซลและนับ
      if (this.ctx.reset) this.ctx.reset();
      else this.canvas.width = this.canvas.width;
      throw err;
    }
  };
  private readonly onKey = (e: KeyboardEvent): void => {
    // ปุ่มลัดสวิตช์เสียงเกม (สวิตช์เดียวกับหน้าตั้งค่า บันทึกในเครื่อง ระดับเดิมยังอยู่) · ?mute=1 ยังเงียบเสมอ
    if (e.code === "F7" && !e.repeat) soundSettings.set({ on: !soundSettings.get().on });
  };

  constructor(private readonly scene: Phaser.Scene) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "art-world";
    Object.assign(this.canvas.style, { position: "absolute", left: "0", top: "0", pointerEvents: "none" });
    // ชั้นโลกอยู่ใต้ผืนผ้าใบ Phaser (ตั้งโปร่งใสใน main.ts) ของที่ Phaser วาดและ HUD จึงอยู่บนโลกเสมอ
    const game = scene.game.canvas;
    const parent = game.parentElement ?? document.body;
    if (getComputedStyle(parent).position === "static") parent.style.position = "relative";
    if (getComputedStyle(game).position === "static") game.style.position = "relative";
    game.insertAdjacentElement("beforebegin", this.canvas);
    this.ctx = this.canvas.getContext("2d", ON_GPU)!;
    this.loot = makeLootPainters(this.ctx, { checked: CALM });
    dodgeArt();
    scene.game.events.on(Phaser.Core.Events.POST_RENDER, this.onRender);
    window.addEventListener("keydown", this.onKey);
    this.offFonts = this.labelWidths.watch(document.fonts);
    this.offSound.push(
      PAGE_AUDIO.subscribe((a) => this.useAudio(a)),
      soundSettings.subscribe((v) => this.applyVolumes(v)),
      soundSettings.setPlayer((g) => this.previewSound(g)),
    );
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
    // อ่านอย่างเดียว: ให้ e2e และ ?fps=1 ดูการโหลดพื้นระหว่างเดิน
    (globalThis as { __upclassMapArt?: () => MapArtStats | undefined }).__upclassMapArt = () => this.mapArtStats();
    // ลำดับภาพที่โหลดเสร็จของแมพปัจจุบัน (ไว้ตรวจว่าพื้นในจอมาก่อนภาพอาคาร) · 13 ธ.ค.
    (globalThis as { __upclassMapArtOrder?: () => unknown }).__upclassMapArtOrder = () => this.props?.art?.loadOrder();
    // (G9.88 ต่อ 3) อ่านอย่างเดียว: การโหลดแมพข้างเคียงล่วงหน้า (วัดแบบเปิด-ปิดด้วย ?preload=0)
    (globalThis as { __upclassPreload?: () => unknown }).__upclassPreload = () => (NEIGHBOURS_OFF ? { off: true } : this.neighbours.stats());
    // (G9.92) ภาพอบท่ามอนทุ่ง: สร้าง ใช้ซ้ำ ทิ้ง (tools/e2e/warp-attack-measure.mjs)
    (globalThis as { __upclassBakes?: () => unknown }).__upclassBakes = bakeStats;
    (globalThis as { __upclassPlates?: () => unknown }).__upclassPlates = () => this.plateLifts;
    (globalThis as { __upclassSpeech?: () => unknown }).__upclassSpeech = () => this.speechBoxes;
    // (G15.5) อ่านอย่างเดียว: ระดับจริงของแต่ละกลุ่มเสียง ให้ทดสอบแบบ ?mute=1 ตรวจว่าค่าที่ตั้งถึงทางเสียงโดยไม่ต้องได้ยิน
    (globalThis as { __upclassSound?: () => unknown }).__upclassSound = () => ({
      state: this.audio?.state ?? "none",
      audible: soundSettings.audible,
      gains: this.mixer ? Object.fromEntries(SOUND_GROUPS.map((g) => [g, Math.round(this.mixer![g].gain.gain.value * 1000) / 1000])) : null,
    });
  }

  destroy(): void {
    this.neighbours.stop();
    this.setAdventurers(undefined);
    this.scene.game.events.off(Phaser.Core.Events.POST_RENDER, this.onRender);
    window.removeEventListener("keydown", this.onKey);
    this.offFonts();
    for (const off of this.offSound.splice(0)) off();
    this.canvas.remove();
    this.props?.art?.dispose();
    // (G16.51) ระบบเสียงเป็นของหน้า ไม่ปิดตามโลกตัวนี้ (เดิมปิด แล้วโลกตัวถัดไปได้ตัวที่ปิดแล้ว = เงียบจนรีเฟรช)
    if (this.mixer) for (const g of SOUND_GROUPS) this.mixer[g].gain.disconnect();
    this.mixer = undefined;
    this.audio = undefined;
  }

  // ---------- WorldRenderer ----------

  setBannerBox(read: () => ScreenRect | undefined): void {
    this.bannerBox = read;
  }

  /** (G15.44) กรอบ HUD บนจอ (CSS px จากมุมซ้ายบนของแคนวาส) ที่เลขดาเมจห้ามเริ่มหรือลอยเข้าไป · ฉากส่งมา ตัววาดโลกไม่รู้จัก HUD */
  setNumberKeepOut(read: () => readonly ScreenRect[]): void {
    this.numberKeepOut = read;
  }

  /** (G15.66) กรอบ HUD ที่ป้ายชื่อมอนและคนอื่นห้ามทับ */
  setLabelKeepOut(read: () => readonly ScreenRect[]): void {
    this.labelKeepOut = read;
  }

  /** (แชมป์ G10.50) กล่อง LEVEL UP เหนือหัวเรา (CSS px จากมุมซ้ายบนของแคนวาส) จากเท้าบนจอและซูมกล้อง */
  levelUpSlot(): ScreenRect | undefined {
    const p = this.selfView();
    if (!p) return undefined;
    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    return levelUpLabelBox({ x: (p.wx - view.x) * cam.zoom, y: (p.wy - view.y) * cam.zoom }, cam.zoom * UNIT);
  }

  createGround(width: number, height: number): void {
    // เปลี่ยนแมพแล้วขนาดโลกเปลี่ยน: พื้นสำรองต้องสร้างใหม่ตามขนาดใหม่
    if (width !== this.worldW || height !== this.worldH) this.ground = undefined;
    this.worldW = width;
    this.worldH = height;
    // ฟังก์ชันวาดของ Codex ใช้ MAP เป็นขอบฉาก และ depth บีบแกนตั้งของวง
    // เกมจริงตัดสินระยะเป็นวงกลมในพิกัดโลก จึงตั้ง depth = 1 ให้วงที่เห็นตรงกับที่เซิร์ฟเวอร์ตัดสิน
    MAP.width = toDemo(width);
    MAP.height = toDemo(height);
    MAP.depth = 1;
  }

  /** ภาพผู้พูดจากคนในฉากที่ยืนตรงจุด NPC (เมือง v69 + ท่าพัก v71) */
  speakerArt(at: Vec2): SpeakerArt | "loading" | undefined {
    return this.props?.art?.speakerArt(at);
  }

  setMapLayout(layout: MapLayout, opts: { collision: CollisionWorld; showColliders: boolean }): void {
    const old = this.props?.art;
    // แมพเดิมที่มีภาพแยกชิ้นอยู่แล้วใช้ต่อ ไม่โหลดใหม่
    const art =
      old && old.layout.id === layout.id
        ? old
        : hasMapArt(layout.id)
          ? new MapArt(layout, () => renderScale() * this.decodeScale())
          : undefined;
    if (old && old !== art) old.dispose();
    art?.setFocus(this.arrivalFocus, this.arrivalEntry);
    this.props = new PropLayer(layout, opts.collision, opts.showColliders, art);
    // ย้ายแมพ: เอฟเฟกต์ เลขดาเมจ ของที่กำลังเก็บ และวงเตือนของแมพเก่าไม่ตามมา (พิกัดคนละแมพ) · 13 ธ.ค.
    if (this.layout && this.layout.id !== layout.id) {
      this.flights.clear();this.knifeMarks.clear();
      this.moonRipples.clear();
      this.effects = [];
      this.pickups = [];
      this.warnings.clear();
      this.shakeStrength = 0;
    }
    this.layout = layout;
  }

  createNpc(init: NpcInit): NpcSprite {
    const view: NpcArtView = new NpcArtView(init, () => this.npcs.delete(view));
    this.npcs.add(view);
    return view;
  }

  /** (G15.88) NPC นักผจญภัยในเมือง แยกจาก players: ไม่มีป้ายผู้เล่น หลอดเลือด เมนู หรือการเลือก */
  adventurers: TownAdventurers | undefined;
  setAdventurers(view: { serverNow: number; count: number; touch: boolean } | undefined): void {
    if (!view) {
      this.adventurers?.destroy();
      this.adventurers = undefined;
      return;
    }
    this.adventurers ??= new TownAdventurers({
      setMage: (id, on) => this.mage.set(id, on),
      ready: (v, mage) => {
        const parts = lookItems(v.look, trainingCapOn(v.rigBits), outfitReady(v.rigBits), noviceReady(v.rigBits));
        return parts.done === parts.total && (!mage || this.mage.ready());
      },
      say: (id, text) => this.showSpeech(id, text),
    }, view.touch, view.count);
    this.adventurers.update(view.serverNow, nowS());
  }

  /** สเกลกล้องที่ใช้ถอดรหัสภาพแมพ (scenes/camera-zoom.ts ตั้งใน registry) ไม่มี = ซูมกล้องตอนนี้ */
  private decodeScale(): number {
    const v = this.scene.registry.get(DECODE_SCALE_KEY) as number | undefined;
    return typeof v === "number" && v > 0 ? v : this.scene.cameras.main.zoom;
  }

  /**
   * (G9.78) จอโหลด (เข้าเกม/เปลี่ยนแมพ) ขึ้นอยู่ไหม · ขึ้น = ภาพแมพเริ่มโหลดเฉพาะของในจอ
   * ของรอบจอและภาพพื้นรวมรอจนจอเปิด (เน็ตช้าทั้งเส้นไปที่ของที่จอรอ)
   */
  setArrivalFocus(on: boolean, entry = false): void {
    this.arrivalFocus = on;
    this.arrivalEntry = on && entry;
    this.props?.art?.setFocus(on, this.arrivalEntry);
  }

  /** (G9.95) เกมต้องใช้เน็ตตอนนี้ไหม (ฉากตั้งทุกเฟรม) */
  setLineHeld(on: boolean, cut = false): void {
    this.lineHeld = on;
    this.lineCut = cut;
  }

  /** (G9.80 ต่อ 4) ได้ตั๋วย้ายแมพแล้ว ห้องใหม่ยังไม่มา: ภาพของแมพนี้ไม่เริ่มไฟล์ใหม่และยกเลิกไฟล์ที่ค้าง (FieldScene ตั้งทุกเฟรม · แมพใหม่สร้างภาพชุดใหม่) */
  setArtLeaving(on: boolean): void {
    this.props?.art?.setLeaving(on);
  }

  /** (G9.80 ต่อ) เวลาที่ไบต์ของไฟล์ภาพ (แผ่นภาพมอน ภาพแมพในเธรดถอดรหัส) มาถึงล่าสุด (performance.now) · จอแรกนับเป็นความคืบหน้าของปุ่มลองใหม่ */
  artBytesAt(): number {
    return Math.max(lastSheetBytesAt(), lastDecodeBytesAt());
  }

  /** (G9.80 ต่อ) ภาพแผนที่ทั้งแมพของ HUD เริ่มโหลดได้แล้ว (เหมือนภาพรองของพื้น ดู MapArt.picturesFree) · แมพไม่มีภาพแยกชิ้น = ได้เลย */
  /** (G9.80 ต่อ 5) ไฟล์ในจอของแมพยังไม่มา: ภาพที่ปล่อยแล้วรอช่อง */
  mapViewLoading(): boolean {
    return this.props?.art?.viewLoading ?? false;
  }

  mapPicturesFree(): boolean {
    return this.props?.art?.picturesFree ?? true;
  }

  /**
   * (G9.88 · เจ้าของสั่ง 24 ธ.ค. 2026) ไฟล์ที่เหลือของแมพนี้นอกจอและแถบรอบจอ ที่จอโหลดรอหลังของในจอครบ (FieldScene.coverRest)
   * เรียกครั้งแรก = เริ่มดาวน์โหลด (ไบต์เข้าแคช ไม่ถอดรหัส) · ดู MapArt.restItems · แมพไม่มีภาพแยกชิ้น = ไม่มีอะไรเหลือ
   */
  mapRestItems(): { done: number; total: number } {
    return this.props?.art?.restItems() ?? { done: 0, total: 0 };
  }

  /**
   * (G9.88 ต่อ 3) มีของที่ผู้เล่นต้องใช้กำลังโหลด: จอโหลด ภาพของแมพนี้ (ในจอ ทางที่เดินไป ไฟล์ที่เหลือของแมพ) งานถอดรหัส
   * ภาพของหน้าต่าง/HUD ที่รอคิว และแผ่นภาพมอน (ไบต์มาภายใน 1 วินาที) · ประหยัดเน็ต = ถือว่าไม่ว่างตลอด
   */
  private neighbourBusy(): boolean {
    if (this.arrivalFocus || saveData()) return true;
    if (this.props?.art?.lineWanted) return true;
    if (sharedBitmapDecoder().inFlight > 0) return true;
    if (!windowPicturesFree() || linePictures() > 0 || windowPicturesLoading()) return true;
    return performance.now() - lastSheetBytesAt() < 1000;
  }

  /**
   * (G9.88 ต่อ 3) แมพข้างเคียงหลังประตูที่เปิดอยู่ของแมพนี้ ประตูใกล้กลางกล้อง (ตัวเรา) ก่อน · หลายประตูไปแมพเดียวกัน = ประตูที่ใกล้สุด
   * จุดมาถึงเหมือนเซิร์ฟเวอร์ (server/src/world/links.ts arrivalPoint): ประตูของแมพปลายทางที่ชี้กลับมา ไม่มี = จุดเกิด
   */
  private neighbourGates(): NeighbourGate[] {
    const here = this.layout;
    const v = this.lastView;
    if (!here || !v) return [];
    const cx = v.x + v.width / 2;
    const cy = v.y + v.height / 2;
    const best = new Map<string, { gate: NeighbourGate; d: number }>();
    for (const l of here.links ?? []) {
      if (!l.to || l.to === here.id || !hasMapArt(l.to)) continue;
      const dest = layoutFor(l.to);
      if (!dest) continue;
      const back = dest.links?.find((b) => b.to === here.id);
      const at = back ? back.arrive : dest.spawn;
      const d = Math.hypot(l.x - cx, l.y - cy);
      const had = best.get(l.to);
      if (!had || d < had.d) best.set(l.to, { gate: { to: l.to, at: { x: at.x, y: at.y } }, d });
    }
    return [...best.values()].sort((a, b) => a.d - b.d).map((b) => b.gate);
  }

  /**
   * ตัวเลขการโหลดพื้นแบบเป็นชิ้น (ไว้ตรวจ FPS และหน่วยความจำ)
   * (G9.80 ต่อ 2 · หัวหน้าสั่ง) จอแรกนับตัวเราเป็นของในจอด้วย: ผู้เล่นไม่โผล่มาแบบไม่ครบ (selfLookItems)
   */
  arrivalCoverage(): number {
    return arrivalShare(this.props?.art?.arrivalItems(), this.selfLookItems());
  }

  /**
   * (G9.80 ต่อ 2) ตัวเราครบหรือยัง เป็นชิ้น: หัว (หน้า + ผมทรงของเรา) · แผ่นหมวกเมื่อสวมหมวกฝึก (หมวกฝึก/พ่อมด/ฮู้ดมาจากแผ่นเดียวกัน)
   * · ชุด Novice ตั้งต้น · ชิ้นที่สวม · เรียกแล้วเริ่มโหลดส่วนที่ยังไม่เริ่ม (ส่วนที่ไม่ใช้ เช่น ผมทรงอื่น หมวกอื่น รอหลังจอแรก)
   */
  selfLookItems(): { done: number; total: number } {
    const p = this.selfView();
    if (!p) return { done: 0, total: 0 };
    const parts=lookItems(p.look, trainingCapOn(p.rigBits), outfitReady(p.rigBits), noviceReady(p.rigBits));
    return this.mage.isCleric(p.id) ? {done:parts.done+Number(cleric.loaded()),total:parts.total+1} : parts;
  }

  /**
   * (G9.100 แชมป์ ทีม E · หัวหน้าสั่ง 25 ธ.ค. 2026) แผ่นหมวก 1.5 MB (หมวกฝึกของทุกอาชีพ) ในจอโหลด เป็นชิ้น
   * มีคนในแมพสวมหมวกฝึก (บิตชุดที่ห้องส่ง ไม่รอหัวของเขาอบเสร็จ) = เริ่มแผ่นทันทีและจอโหลดรอจนมา: คนที่เดินเข้าจอหลังจอปิดสวมหมวกครบ
   * ไม่มีใครสวม = ไม่มีชิ้น (แผ่นโหลดหลังจอปิด · headwear.ts afterCover) · ทุกเฟรมเรียกด้วย: คนสวมที่เข้าแมพทีหลังเริ่มแผ่นตั้งแต่ข้อมูลมา
   */
  hatSheetItems(): { done: number; total: number } {
    return this.hatSheet(this.players.values(), (p) => p.rigBits);
  }

  /**
   * (G9.77) ของที่จอโหลดเปลี่ยนแมพรอ: ชิ้นพื้นและไฟล์ของประกอบ/ประตู/คนในกล้อง (MapArt) + มอนในกล้องที่ภาพยังไม่มา
   * กล้อง = เฟรมที่วาดล่าสุด (ภาพที่เห็นจริง) · แมพไม่มีภาพแยกชิ้น = พื้นวาดเองทันที
   */
  mapChangeItems(): { done: number; total: number; failures: number; bytesAt: number } {
    const map = this.props?.art?.arrivalItems() ?? { done: 0, total: 0, failures: 0 };
    let { done, total, failures } = map;
    // (G9.77) ไบต์ของแผ่นภาพมอนที่ยังไหลเข้า = ยังคืบหน้า (จอโหลดไม่ขึ้นลองใหม่ระหว่างนั้น)
    // (G9.77) ไบต์ของแผ่นภาพมอน (หน้าเกม) หรือภาพแมพ (เธรดถอดรหัส) มาถึงล่าสุด = เน็ตยังมา
    const bytesAt = Math.max(lastSheetBytesAt(), lastDecodeBytesAt());
    const v = this.lastView;
    if (!v) return { done: 0, total: Math.max(1, total), failures, bytesAt };
    // (G9.78) รายการของแมพในจอยังไม่ครบ (manifest ยังไม่มา/ยังไม่วาดเฟรมแรกที่จุดมาถึง) = 0
    // เดิมนับมอนอย่างเดียวไปก่อน สไลม์ใบไม้ (ภาพโหลดก่อนเข้าฉาก) พร้อมทันที จอขึ้น 62% แล้วค้างที่เดิม 21 วินาที
    // (จอไม่ลดตัวเลข: ของแมพเข้ามาทีหลัง ค่าจริงตกลงไปราว 30% แล้วค่อย ๆ ไต่กลับ)
    if (this.props?.art && !this.props.art.arrivalKnown) return { done: 0, total: 1, failures, bytesAt };
    for (const m of this.monsters.values()) {
      if (m.hidden || !m.alive) continue;
      if (m.wx < v.x - MONSTER_VIEW_PAD || m.wx > v.x + v.width + MONSTER_VIEW_PAD || m.wy < v.y - MONSTER_VIEW_PAD || m.wy > v.y + v.height + MONSTER_VIEW_PAD) continue;
      total++;
      if (m.artReady()) done++;
      else if (m.artFailed()) failures++;
      else done += m.artProgress(); // (G9.77) แผ่นที่ดาวน์โหลดมาแล้วบางส่วน นับเป็นเศษ
    }
    return { done, total, failures, bytesAt };
  }

  /**
   * (G9.80) เริ่มโหลดเสียงจริง (ก่อนหน้านั้นใช้เสียงสังเคราะห์) · (G9.80 ต่อ) FieldScene เรียกเมื่อภาพแผนที่ทั้งแมพเริ่มได้หลังจอแรกเปิด
   * (ไฟล์รอบจอมาครบหรือ 10 วินาทีหลังจอเปิด) · ต้องใช้เสียงจริงก่อนนั้น (ตี ลองฟัง) cue() เปิดเองทันที
   */
  arrived(): void {
    // (G9.80 ต่อ 5 แก้ · แชมป์ ทีม G) วัดที่ 1.6 Mbps (HTTP/2): ปล่อยครบ 10 วินาทีระหว่างเดินในเมือง เสียง 43 ไฟล์ (429 kB) ขอพร้อมกันนอกคิว
    // แบ่งเน็ตกับชิ้นพื้นในจอที่ยังขาด · ตอนนี้เข้าคิวเดียวกับภาพที่ปล่อยแล้ว (ไฟล์ในจอของแมพมาก่อน ถือ 1 ช่องจนครบ)
    // ต้องใช้เสียงจริงก่อนนั้น (ตี โดนตี) = playSound เริ่มเองทันทีเหมือนเดิม
    whenPicturesFree(() => SFX_GATE.allow());
  }

  /** (G9.77) ขอไฟล์ภาพที่โหลดพลาดใหม่ (ภาพแมพ แผ่นมอน) · คืนจำนวนที่ขอใหม่ */
  retryArt(): number {
    return (this.props?.art?.retryFailed() ?? 0) + retryForestSheets() + retryYoungleafAtlas();
  }

  mapArtStats(): MapArtStats | undefined {
    return this.props?.art?.stats();
  }

  // Keep the status badge and character sheet on the same pose and gear.
  private dressed?: { key: string; url: string; canvas: HTMLCanvasElement };
  outfitPortrait() {
    const p = this.selfView();
    if (!p) return;
    const archer = this.archer.has(p.id);
    const mage = this.mage.has(p.id);
    // (G7.59) Layers load on first use: keep the cache key apart until they are ready, or the badge keeps the base look.
    // (G9.80 ต่อ 2) หมวกฝึกมาจากแผ่นหมวกที่โหลดทีหลังหัว: แผ่นมาแล้ววาดใหม่ (ไม่สวมหมวกฝึก = ไม่แตะแผ่น)
    const hat = trainingCapOn(p.rigBits) && !!p.look.head?.hatSheet?.();
    const key = [p.soulBinder,p.soulKey,this.mage.isCleric(p.id),assassin.has(p),p.look.head?.key, p.rigBits, archer, mage, p.starterOutfit, p.novice, outfitReady(p.rigBits),noviceReady(p.rigBits,!!p.starterOutfit), hat].join(":");

    if (this.dressed?.key === key) return this.dressed;
    const img = this.ensureArt();
    if (!img) return;
    const canvas = document.createElement("canvas");
    canvas.width = 388;
    canvas.height = 524;
    const c = canvas.getContext("2d")!;
    roomForAntlers(c, p.rigBits);
    if(p.soulBinder){if(!soul.portrait(c,p.soulGear,p.look.head))return;}else if (this.mage.isCleric(p.id)) {
      if (!cleric.drawPortrait(c,p.rigBits,p.look.head)) return;
    } else if (assassin.has(p)) {
      if (!assassin.portrait(c,p.rigBits,p.starterOutfit,p.look.head)) return;
    } else if (archer) {
      if (!this.archer.drawPortrait(c, img, p.rigBits, p.look.head,p.starterOutfit)) return;
    } else if (!this.mage.drawPortrait(c, img, p.rigBits, mage, p.look.head,p.starterOutfit,p.novice)) return;

    return this.dressed = { key, canvas, url: canvas.toDataURL() };
  }

  rangedPortrait(archer: boolean) {
    const self=this.selfView();
    if(self && this.mage.isCleric(self.id)){
      const face=this.outfitPortrait();
      return face ? {...face, job:"Cleric" as const} : undefined;
    }
    const face = archer ? this.archer.portrait() : this.mage.portrait();
    return face ? { ...face, job: archer ? "Archer" as const : "Mage" as const } : undefined;
  }
  trackMark(id:string|undefined,count:number) { this.mark.track(id,count); }
  confirmMark(id:string,event:NonNullable<import("@upclass/shared").HitEvent["huntMark"]>) {
    this.mark.confirm(id,event,this.monsters.get(id),nowS());
  }
  hunterPulse(event:PulseStep) { this.pulse.confirm(event,nowS()); }
  dewRestore(event:DewGain) { this.dew.restore(event,nowS()); }

  rangedCast(e: import("@upclass/shared").ActionEvent, elapsed: number): void {
    const start=nowS()-elapsed/1000;
    const spell=trialMageAttack(e.moveId,e.mageRank);
    if(spell) {
      const visibleStart=nowS()-Math.min(Math.max(elapsed,0),100)/1000;
      // (G4.28) เวท 541 เร็วขึ้นตามตัวเร่งที่เซิร์ฟเวอร์ใช้จริง (บัฟเร่ง × ร่ายเวทไว) = จังหวะแรกที่ประกาศ ÷ จังหวะแรกในตาราง
      const time=spellTimeOf(e,spell.move);
      this.mage541Fx.set(e.actionId,{action:e,start:visibleStart,impact:Math.max(100,e.resolvesAt-e.startedAt),spell,beats:spell.move.beats.map(beat=>beat.atMs*time)});
      this.mage.cast(e,visibleStart,1/time);
      return;
    }
    (this.archer.has(e.actorId) ? this.archer : this.mage).cast(e,start);
  }
  rangedBolt(e: import("@upclass/shared").MageBoltEvent, elapsed: number): void {
    if(e.knifeFlight)return this.flights.launch(e,nowS()-elapsed/1000);
    if (e.projectile === "arrow") {
      this.archer.launch(e, nowS()-elapsed/1000, this.monsters);
      if (this.players.get(e.actorId)?.isSelf && (e.arrowIndex ?? 0) < 3) this.cue("bow", e.arrowIndex ?? 0);
    }
    else this.mage.launch(e, nowS()-elapsed/1000);
  }
  fireBurst(origin:{x:number;y:number}) {
    this.burst.ignite(toDemo(origin.x),toDemo(origin.y),nowS());
    if (this.nearSelf(origin.x,origin.y)) this.cue("sweep",0,false,"",{wx:origin.x,wy:origin.y});
  }
  rangedImpact(actionId: string, hitIndex = 0, targetId?: string,status?:HitEvent["mageStatus"], brand?:import("./archer-fire.ts").FireContact, seed?:import("./archer-seed.ts").SeedContact, thorns?:HitEvent["thorns"], pillarCenter?:{x:number;y:number}, magePath?:HitEvent["magePath"]): void {
    const fx=this.mage541Fx.get(actionId);
    const target=targetId ? this.monsters.get(targetId) : undefined;
    if (fx && magePath && targetId) {
      const id=fx.action.moveId;
      const tip=this.mage.spellTip(fx.action.actorId,actionId);
      if (id!==CHAIN_LIGHTNING) {
        fx.aimOrigin=magePath.from;
        fx.center=magePath.to;
      }
      const from=id===CHAIN_LIGHTNING && hitIndex===0 && tip ? tip :
        {x:magePath.from.x,y:magePath.from.y-22};
      const point=id===CHAIN_LIGHTNING ? magePath.to : undefined;
      // One ground break per cast, even if several monsters share the area.
      if (!isEarthCast(id)) this.mageContacts.push({id,target:targetId,point,from,at:nowS(),radius:fx.spell.size});
    } else if (fx && (fx.action.moveId===FLAME_PILLAR || fx.action.moveId.endsWith(".advanced"))) {
      if (pillarCenter) fx.center = pillarCenter;
    } else if (fx && fx.action.moveId===FIRE_BALL && hitIndex<100) {
      // The room sends one hit per victim. Anchor just one blast on the locked monster.
      const focus=(fx.action.targetId && this.monsters.get(fx.action.targetId)) || target;
      if(focus && fx.burstAt===undefined) {
        fx.burstAt=nowS();
        fx.center={x:focus.wx,y:focus.wy-19};
      }
    } else if (fx && target && targetId && hitIndex<100) {
      const actor=this.players.get(fx.action.actorId);
      const point={x:target.wx,y:target.wy-19};
      const id=fx.action.moveId;
      const from=id.includes(".lightning.") && fx.lastContact?.index===hitIndex ? fx.lastContact.point :
        actor ? {x:actor.wx,y:actor.wy-56} : point;
      fx.lastContact={index:hitIndex,point};
      this.mageContacts.push({id,target:targetId,from,at:nowS(),radius:fx.spell.size});
    }
    if(status && targetId) {
      const live=this.mageStatuses.get(targetId) ?? new Map();
      live.set(status.kind,{at:nowS(),duration:status.durationMs});
      this.mageStatuses.set(targetId,live);
    }
    this.mage.contact(actionId, nowS(), this.monsters, targetId);
    this.archer.contact(actionId, nowS(), this.monsters, hitIndex, targetId, brand, seed, thorns,
      !!thorns && !!this.players.get(thorns.casterId)?.isSelf);
    if (thorns?.combo && hitIndex===0 && this.nearSelf(thorns.x,thorns.y)) {
      this.cue("sweep",0,false,"",{wx:thorns.x,wy:thorns.y});
    }
  }
  cancelRanged(id: string): void {
    this.mage.cancel(id);
    this.archer.cancel(id);
    for (const [key,fx] of this.mage541Fx) if (fx.action.actorId===id && (nowS()-fx.start)*1000<fx.impact) this.mage541Fx.delete(key);
  }

  createPlayer(init: { id: string; isSelf: boolean }): PlayerSprite {
    const view = new WarriorView(init.id, init.isSelf);
    this.players.set(init.id, view);
    const world = this;
    let appearance: string | undefined;
    // (G7.224 แชมป์ 3 ม.ค. 2027) ไม่มีทรงในเซฟ (ห้องส่ง "") = ทรงเดียวกับทุกหน้าต่าง (lookFor) ไม่ขึ้นกับหมวกที่สวม
    // เดิมใช้หัวประจำอาชีพ แล้วเปลี่ยนเป็นอีกทรงเมื่อสวมหมวกฝึก · ไม่แก้เซฟ
    const jobOf = (): AvatarJob => view.novice ? "novice" : view.soulBinder ? "soul-binder" : this.mage.isCleric(init.id) ? "cleric"
      : assassin.has(view) ? "assassin" : this.archer.has(init.id) ? "archer" : this.mage.has(init.id) ? "mage" : "warrior";
    let lookQueued = false;
    const syncLook = () => {
      // ยังไม่รู้ทรงจากห้อง = ไม่เดา (เดาแล้วจะโหลดและโชว์ผมผิดทรงแวบหนึ่ง)
      if (appearance === undefined || isAppearance(appearance)) { view.look.set(appearance); return; }
      // อาชีพมาจากคำสั่งถัดไปในรอบเดียวกัน: รอจนครบก่อนเลือกทรงตามอาชีพ
      if (lookQueued) return;
      lookQueued = true;
      queueMicrotask(() => { lookQueued = false; if (appearance !== undefined) view.look.set(lookFor(jobOf(), appearance)); });
    };
    // Keep the previous complete look during a swap. A newer selection
    // supersedes in-flight images, including when returning to empty slots.
    // (G7.146 แชมป์ ทีม G 30 ธ.ค. 2026) ครบ 12 วินาทีแล้วภาพยังไม่มา = เปลี่ยนชุดเลย ภาพขึ้นเองเมื่อโหลดเสร็จ
    // เดิมทิ้งคำขอ: ตัวเราไม่ถูกเรียกซ้ำทุกเฟรมเหมือนคนอื่น จึงค้างชุดเดิมจนกว่ากระเป๋าจะเปลี่ยนอีกครั้ง
    let pending: ReturnType<typeof setTimeout> | undefined;
    let requested: number | undefined;
    // Self gear arrives via inventory snapshots, sometimes before the class switch.
    // Soul Binder item IDs are not encoded in the shared numeric look bits.
    let visibleGear: WornGear | undefined;
    const syncSoulGear = () => {
      const key = JSON.stringify(visibleGear ?? {});
      if (key === view.soulKey) return;
      view.soulKey = key;
      view.soulGear = { ...visibleGear };
      soul.warm();
    };
    const setGear = (gear: WornGear | undefined) => {
      visibleGear = gear;
      if (view.soulBinder) syncSoulGear();
      const bits=lookBits(gear);
      if (requested===bits && (pending || bits===view.rigBits)) return;
      clearTimeout(pending);
      pending=undefined;
      const initial=requested===undefined;
      const deadline=performance.now()+12000;
      requested=bits;
      const apply=()=>{
        if (world.players.get(init.id)!==view || requested!==bits) return;
        if (!initial && bits!==view.rigBits && world.mage.isCleric(init.id) && !world.gearReady(gear) && performance.now()<deadline) {
          pending=setTimeout(apply,80);
          return;
        }
        pending=undefined;
        view.setGear(bits);
        syncLook();
      };
      apply();
    };
    return {
      setSoulBinder: enabled => {
        if (enabled === view.soulBinder) return;
        view.soulBinder = enabled;
        if (enabled) syncSoulGear();
        syncLook();
      },
      setAssassinTrial: (enabled,step) => assassin.set(view,enabled,step),
      setArcherTrial: (enabled,wingMs,burstMs,rank) => { this.archer.set(init.id,enabled,wingMs,burstMs,rank); syncLook(); },
      setStarterOutfit: (enabled) => { view.starterOutfit=enabled; },
      setNovice: (novice) => { view.novice=novice; },
      setAppearance: (value) => { appearance = value; syncLook(); },
      setMageTrial: (enabled, isCleric = false) => { this.mage.set(init.id, enabled, isCleric); syncLook(); },
      setRootShield: (ms,amount) => this.roots.setShield(view,ms,amount,nowS()),
      setPosition: (x, y) => view.moveTo(x, y, nowS()),
      setFacing: (angle) => view.setFacingAngle(angle),
      setHp: (hp, maxHp) => {
        view.health.set(hp, maxHp, performance.now());
        view.hp = hp;
        view.maxHp = maxHp;
      },
      setLabel: (name, level) => {
        view.name = name;
        view.level = level;
      },
      setGuild: (guild) => {
        view.guild = guild;
      },
      setDuel: (watching) => {
        view.duel = watching;
      },
      setDisconnected: (d) => {
        view.disconnected = d;
      },
      setLifePose: (pose: LifePose) => {
        view.life = pose;
      },
      setDash: (fx) => {
        if (world.players.get(init.id) !== view) return;
        view.dash = fx ?? undefined;
        if (fx) world.cancelRanged(init.id);
        if (fx) world.dashFx.set(init.id, fx);
        else world.dashFx.delete(init.id);
      },
      // (G16.8) ตัวเรา: มีคำสั่งเดินในเฟรมนี้ไหม · ไม่มี = ท่ายืนในเฟรมนี้เลย
      setWalking: (on: boolean) => {
        view.walkIntent = on;
      },
      // (G16.8) ของที่สวม → ชุดบนโครง V99g
      setForgeGlow: (level: number) => { view.forgeLevel = level; },
      setGear,
      // (G5.19) ตั้งโล่ตามเซิร์ฟเวอร์
      setWard: (leftMs: number, rank: number) => view.rig.setWard(leftMs / 1000, rank, nowS()),
      // (G5.91) แสงเปลี่ยนอาชีพ · undefined = ไม่มี
      setClassFx: (fx: ClassFxView | undefined) => {
        if (world.players.get(init.id) !== view) return;
        if (fx) world.classFx.set(init.id, fx);
        else world.classFx.delete(init.id);
      },
      destroy: () => {
        clearTimeout(pending);
        if (world.players.get(init.id) === view) {
          world.classFx.delete(init.id);
          world.mage.set(init.id, false);
          world.archer.set(init.id, false);
          world.players.delete(init.id);
          world.dashFx.delete(init.id);
        }
      },
    };
  }

  createMonster(init: { id: string; typeId: string }): MonsterSprite {
    // (G6.23) มอนทุ่งใบอ่อน 5 ชนิด = rig ของ Codex · สไลม์ (และชนิดที่ไม่รู้จัก) = ภาพสไลม์เดิมที่อนุมัติแล้ว
    const key = youngleafKey(init.typeId);
    const view = BOSS_VIEWS[init.typeId] ? new BOSS_VIEWS[init.typeId]!(init.id,init.typeId) : init.typeId === TOWN_DUMMY.typeId ? new TownDummyView(init.id, init.typeId) : init.typeId.startsWith("hollow.") ? new ForestView(init.id,init.typeId) : key && key !== "leaf-slime" ? new YoungleafView(init.id, init.typeId, YOUNGLEAF_LOOKS[key]) : new SlimeView(init.id, init.typeId);
    this.monsters.set(init.id, view);
    return {
      setPosition: (x, y) => view.moveTo(x, y, nowS()),
      setFacing: (angle) => {
        const c = Math.cos(angle);
        if (Math.abs(c) > 0.15) view.faceRight = c > 0;
        if (Number.isFinite(angle)) view.facingAngle = angle;
      },
      // (G6.10) โล่และสตันจากสถานะห้อง
      setShield: (shield, shieldMax) => view.setShield(shield, shieldMax),
      setRoot: ms => this.roots.setRoot(view,ms,nowS()),
      setStun: (leftMs) => view.setStun(leftMs, nowS()),
      setLevel: (level) => { view.level = level; },
      setHp: (hp, maxHp) => view.setHp(hp, maxHp),
      setMode: (mode: MonsterMode) => {
        const was = view.mode;
        view.setMode(mode, nowS());
        // (G16.33) มอนที่มีเสียงร้องเริ่มไล่: คำรามครั้งเดียว
        if (mode === "chase" && (was === "idle" || was === "wander")) this.monsterNotice(view);
      },
      flashHit: () => {
        // การวาดตอนโดนทำใน showDamage ซึ่งรู้ชนิดท่าและผู้ตี
      },
      setTargeted: (t) => {
        view.targeted = t;
      },
      setTaunted: (on: boolean) => {
        if (!on) this.taunts.delete(init.id);
        else if (!this.taunts.has(init.id)) this.taunts.set(init.id, nowS());
      },
      destroy: () => {
        this.taunts.delete(init.id);
        // ตายแล้วยังไม่ทันแตกตัว: ให้ภาพแตกตัวเกิดทันที ไม่หายเฉย ๆ
        if (view.deadAt !== null && !view.burst) this.burstSlime(view, nowS());
        if (this.monsters.get(init.id) === view) this.monsters.delete(init.id);
      },
    };
  }

  createDrop(init: { grade?: string; id: string; itemTypeId: string; qty: number }): DropSprite {
    const d: DropView = { ...init, wx: 0, wy: 0, claim: "free", inRange: false, bornAt: nowS(), tier: dropGlowTier(init.itemTypeId, init.grade) };
    this.drops.set(init.id, d);
    let placed = false;
    return {
      setPosition: (x, y) => {
        d.wx = x;
        d.wy = y;
        if (!placed) {
          placed = true;
          if (this.nearSelf(x, y)) this.cue("softDrop");
        }
      },
      setClaim: (c) => {
        d.claim = c;
      },
      setInRange: (r) => {
        d.inRange = r;
      },
      setLeft: (ms) => {
        d.left = ms;
      },
      destroy: () => {
        this.drops.delete(init.id);
      },
    };
  }

  createTelegraph(area: AreaShape, opts: { hostile: boolean; actorId?: string; moveId?: string; actionId?: string }): TelegraphHandle {
    const move = opts.moveId ? getMove(opts.moveId) : undefined;
    const warnS = (move?.beats[0]?.atMs ?? 800) / 1000;
    const w: WarningView = { area, actorId: opts.actorId, hostile: opts.hostile, progress: 0, landedAt: null, warnS, alive: true };
    this.warnings.add(w);
    const slime = opts.actorId ? this.monsters.get(opts.actorId) : undefined;
    let started = false;
    return {
      setProgress: (p) => {
        const now = nowS();
        if (!started) {
          started = true;
          if (slime instanceof GeodeView || slime instanceof CobraView || slime instanceof MarshalView || slime instanceof BellView || slime instanceof BastionView || slime instanceof TwinpineView || slime instanceof GlasswingView || slime instanceof DewView || slime instanceof BoarView || slime instanceof QueenView || slime instanceof GuardianView || slime instanceof OakView) slime.windup(now - p * warnS, opts.moveId, area);
          else if (slime instanceof YoungleafView || slime instanceof ForestView) slime.startStrike(now, p * warnS, warnS, opts.actionId ?? "");
          else if (slime && area.shape === "circle") slime.startSlam(now, p * warnS, warnS, toDemo(area.radius));
          if (opts.hostile && this.nearSelf(area.x, area.y)) this.cue("slamWind", 0, false, slime ? monsterTag(slime.typeId) : "", { wx: area.x, wy: area.y });
        }
        w.progress = p;
        if (p >= 1 && w.landedAt === null) {
          w.landedAt = now;
          const actor = opts.actorId ? this.monsters.get(opts.actorId) : undefined;
          if ((actor instanceof MarshalView || actor instanceof CobraView || actor instanceof GeodeView) && actor.alive && actor.mode!=="stunned" && opts.moveId!=="marshal.jab" && opts.moveId!=="geode.pinch" && opts.moveId!=="cobra.bite" &&
              this.nearSelf(area.x,area.y) && this.audio?.state==="running" && this.mixer && soundSettings.audible) {
            millGust(this.audio,this.mixer.combat.gain,this.placeOf(area.x,area.y).gain,opts.moveId==="marshal.mill" || opts.moveId==="geode.ridges" || opts.moveId==="cobra.roots");
          }
          if (actor instanceof BellView && actor.alive && actor.mode!=="stunned" && opts.moveId==="bell.rift" &&
              this.nearSelf(area.x,area.y) && this.audio?.state==="running" && this.mixer && soundSettings.audible) {
            ringBell(this.audio,this.mixer.combat.gain,this.placeOf(area.x,area.y).gain);
          }
          if (opts.hostile && (!actor || actor.alive) && this.nearSelf(area.x, area.y)) this.cue("slamLand", 0, false, actor ? monsterTag(actor.typeId) : "", { wx: area.x, wy: area.y });
        }
      },
      destroy: () => {
        w.alive = false;
        this.warnings.delete(w);
      },
    };
  }

  /** ท่าของผู้เล่น: เล่นท่าทางของ Warrior ตามเวลาท่าจากตารางกลาง และเอฟเฟกต์ของท่า */
  playSwing(spec: SwingSpec): void {
    const view = spec.actorId ? this.players.get(spec.actorId) : undefined;
    if (!view) return;
    const a = makeAction({
      moveId: spec.moveId,
      ...(spec.comboIndex !== undefined ? { comboIndex: spec.comboIndex } : {}),
      kind: spec.kind,
      angle: spec.angle,
      startAt: nowS() - (spec.elapsedMs ?? 0) / 1000,
      own: spec.own,
      ...(spec.rate !== undefined ? { rate: spec.rate } : {}),
      novice: view.novice,
    });
    if (!a) return;
    view.startAction(a);
    // สกิล R T G B Y เล่นเสียงของท่าเอง (stepStrike)
    // (G5.87) ฟันฉับของมือใหม่: เสียงเงื้อของชุดมือใหม่แทนไฟก่อตัวของ Warrior (sweepCue)
    if (a.kind === "skill" && !strikeOf(a.move.moveId) && this.hears(view)) this.sweepCue(view, "charge");
  }

  /** (G5.19) แทงเปิดทาง: ทางพุ่งจริงจากเซิร์ฟเวอร์ */
  setStrikePath(actorId: string, moveId: string, path: { x: number; y: number; toX: number; toY: number }): void {
    if(moveId===DAGGERS.lunge.id){
      const p=this.players.get(actorId);
      if(p)assassin.blink(p,path,nowS());
      return;
    }
    this.players.get(actorId)?.rig.setStrikePath(moveId, path, nowS());
  }

  /**
   * (G16.8) มุมของท่าที่เซิร์ฟเวอร์ใช้ตรวจโดน (ActionEvent.angle) มาหลังเริ่มภาพ: พัดคลื่นดาบกวาดใช้มุมนี้
   * เปลี่ยนเฉพาะภาพที่ยังไม่ถึงจังหวะโดน ทิศที่ตัวละครหันไม่เปลี่ยน
   */
  setSwingAngle(actorId: string, moveId: string, angle: number): void {
    const p = this.players.get(actorId);
    const a = p?.action;
    if (a && a.move.moveId === moveId && !a.contacted && Number.isFinite(angle)) {
      a.angle = angle;
      if (KNIFE_MOVES.has(moveId)) a.facing = Math.cos(angle) < 0 ? -1 : 1;
    }
    // (G5.19) สกิลที่หันหาตัวใกล้สุด: ภาพหันตามมุมที่เซิร์ฟเวอร์ใช้จริง
    const run = p?.rig.run;
    if (run && run.def.moveId === moveId) run.setAngle(angle);
  }

  /** (ไว้ตรวจ G16.8) ผู้เล่นแต่ละคนวาดด้วยโครง V99g ไหม ท่า ชุด และทิศที่วาดล่าสุด */
  rigDebug(): Array<{ id: string; isSelf: boolean; rig: boolean; mode: string; bits: number; face: number; drawnAgoMs: number; cast: boolean; fan: boolean }> {
    const now = nowS();
    return [...this.players.values()].map((p) => ({
      id: p.id,
      isSelf: p.isSelf,
      rig: RIG_ON,
      mode: p.rig.mode,
      bits: p.rigBits,
      face: p.rig.drawnFace,
      drawnAgoMs: Math.round((now - p.rig.drawnAt) * 1000),
      cast: !!p.rig.cast,
      fan: !!p.rig.fan,
    }));
  }

  /** ท่าของมอนที่ไม่มีวงเตือน (เช่น สไลม์เบียด) */
  playMonsterMove(spec: { actorId: string; moveId: string; elapsedMs: number; targetId?: string }): void {
    const slime = this.monsters.get(spec.actorId);
    const move = getMove(spec.moveId);
    if (!slime || !move || move.telegraphed) return;
    const target = spec.targetId ? this.players.get(spec.targetId) : undefined;
    const at = (move.beats[0]?.atMs ?? move.durationMs / 2) / 1000;
    slime.startBump(nowS(), spec.elapsedMs / 1000, at, move.durationMs / 1000, target ? { x: target.x, y: target.y } : undefined);
  }

  showDamage(spec: DamageSpec): void {
    const now = nowS();
    if (spec.dodged) {
      // หลบด้วย Dash: damage 0 ไม่มีภาพเจ็บ ไม่มีเลข มีแค่คำว่าหลบลอยขึ้น
      const target = spec.targetId ? (this.players.get(spec.targetId) ?? this.monsters.get(spec.targetId)) : undefined;
      this.dodges.push({ time: now, x: target ? target.x : toDemo(spec.at.x), y: target ? target.y : toDemo(spec.at.y), actorId: spec.targetId ?? "" });
      if (this.dodges.length > 16) this.dodges.shift();
      return;
    }
    const attacker = spec.attackerId ? this.players.get(spec.attackerId) : undefined;
    // (G5.89) ผลโดนเป็นของท่าที่ทำให้โดนจริง (spec.moveId จาก HitEvent.actionId) ไม่ใช่ท่าที่ผู้โจมตีทำอยู่ตอนนี้ (hit-cast.ts)
    // ประกาย แบบเลข แรงสะดุ้ง จอสั่น เสียงโดน และจุดโดนของสกิล ตามท่านั้น · ภาพค้างตอนโดนเฉพาะท่าที่เล่นอยู่
    const cast = attacker ? hitCast(attacker, spec.moveId, now) : undefined;
    const look = cast ? hitLook(cast, attacker!.novice, spec.critical) : undefined;
    // (G5.19) สกิล R T G B Y: จุดแสงตอนโดนของท่า ใช้ประกายตีปกติ (ไม่ใช้คลื่นดาบกวาด)
    const run = cast?.run;
    if (run && spec.targetId) this.strikeHit(attacker!, run, spec, now);
    // (V108) โดนตีระหว่างบัฟตั้งโล่: วงเวทสว่างชั่วครู่ (ไม่มีบัฟ = ไม่มีภาพ)
    if (spec.targetKind === "player" && spec.targetId) this.players.get(spec.targetId)?.rig.struck(now);
    const kind = cast?.kind ?? "basic";
    // (G5.85) สกิลของมือใหม่: ดาวครีมกับใบไม้ (drawNoviceHits) แทนประกายไฟของดาบกวาด · เสียงและแรงสั่นคงเดิม
    const leaf = look?.effect === "leaf";
    if (spec.targetKind === "monster") {
      const m = spec.targetId ? this.monsters.get(spec.targetId) : undefined;
      const x = m ? m.x : toDemo(spec.at.x);
      const y = m ? m.y : toDemo(spec.at.y);
      if (spec.burstHit) this.burst.contact(x,y,now);
      if (spec.ember) this.ember.ignite(spec.ember.actionId, spec.ember.percent, !!attacker?.isSelf, x, y, now);
      const angle = attacker ? Math.atan2(y - attacker.y, x - attacker.x) : 0;
      m?.hit(now, look?.reaction ?? (spec.critical ? 0.75 : 0.53), angle, spec.killed === true);
      // (G6.10) โล่แตก/สตันจาก HitEvent: ภาพแตกเล่นครั้งเดียวตอนนี้ · กลับเข้าฉากกลางสตันอ่านจากสถานะห้อง ไม่เล่นซ้ำ
      m?.serverHit(now, {
        ...(spec.killed ? { killed: true } : {}),
        ...(spec.broke ? { broke: true } : {}),
        ...(spec.stunLeftMs !== undefined ? { stunLeftMs: spec.stunLeftMs } : {}),
      });
      // (G6.10) เลขแยก: ส่วน HP ใช้ตัววาดเลขของ Codex · ส่วนโล่เป็นเลขเทา · โบนัสเป็นป้าย +N%
      // คำว่า BREAK วาดโดย break-fx.mjs ของ Codex ที่ตัวมอนแล้ว จึงไม่ส่ง broke ให้ตัววาดเลข (ไม่ซ้ำสองคำ)
      const part = splitDamage({ damage: spec.amount, ...(spec.absorbed !== undefined ? { absorbed: spec.absorbed } : {}), ...(spec.bonusPct !== undefined ? { bonusPct: spec.bonusPct } : {}) });
      const showMain = part.hp > 0 || part.shield === 0;
      // G5-c19. Separate the two damage readouts when a mob catches the Mage.
      // Only the text moves. Leave the spark and hit coordinates on the mob.
      const hero = this.selfView();
      const close = hero && this.isRanged(hero.id) && Math.abs(x-hero.x) < 86 && Math.abs(y-hero.y) < 115;
      const lane = hero && this.mark.numberLane(spec.targetId,x,y,hero,this.labelZoom);
      const readout = lane ?? (close ? hero.x + (x < hero.x ? -82 : 82) : undefined);
      // (G15.42) เลขเริ่มเหนือป้ายชื่อ หลอดเลือด คำ BREAK ของตัวนี้และตัวข้าง ๆ (ฝูงที่โดนพร้อมกัน) · ไม่แก้ตัววาดของ Codex:
      // ตัววาดตั้งเลขที่ x + 18, y − 96 (คริ: กว้าง 96 สูง 51 · ปกติ 48 × 31) จึงส่ง numberY ที่ยกแล้วแทน
      const boxes = this.numberObstacles(now, x, 220);
      const painterX = (hero && this.isRanged(hero.id) && readout !== undefined ? readout - 18 : x) + 18;
      const hpW = spec.critical ? 96 : 48, hpH = spec.critical ? 51 : 31;
      // (G15.44) ยกไม่เกิน NUMBER_MAX_LIFT · ไม่พอก็เลื่อนข้างหรือยอมทับป้ายมอน · ไม่ซ้อนเลขที่ยังลอยอยู่ (เลขแต่ละตัวในฝูงอยู่ใกล้ตัวมันเอง)
      // · ไม่เริ่มใต้กรอบ HUD หรือเหนือขอบจอ
      const hud = this.numberHud();
      const live = this.liveNumbers(now);
      const hp = placeNumber(painterX, y - 96, hpW, hpH, boxes, { maxLift: NUMBER_MAX_LIFT, side: numberSides(hpW), hud, others: live, rise: NUMBER_RISE });
      const hpBox = { x: hp.x - hpW / 2, y: hp.y - hpH, w: hpW, h: hpH };
      if (showMain) {
        this.effects.push({
          type: "hit",
          kind: leaf ? "leaf" : kind,
          index: attacker?.action?.combo ?? 0,
          critical: spec.critical,
          broke: false,
          exposed: false,
          time: now,
          damage: part.hp,
          ...(readout !== undefined ? { numberX: readout - 18 } : {}),
          ...(hp.y !== y - 96 ? { numberY: hp.y + 96 } : {}),
          ...(hp.x !== painterX ? { numberShift: hp.x - painterX } : {}),
          x,
          y,
          id: spec.targetId ?? "",
          angle,
        });
      }
      // (G15.42) เลขโล่สีเทาวาดที่ x − 26, y − 86 (24 px) · ป้ายโบนัสที่ x + 58, y − 112 (18 px) ซึ่งซ้อนแนวนอนกับเลข HP จึงหลบเลข HP ด้วย
      if (part.shield > 0) {
        const sx = readout === undefined ? x : readout + 26;
        const sh = placeNumber(sx - 26, y - 86, 40, 20, boxes, { maxLift: NUMBER_MAX_LIFT, side: numberSides(40), hud, others: showMain ? [...live, hpBox] : live, rise: NUMBER_RISE });
        this.shieldNumbers.push({ time: now, x: sh.x + 26, y: sh.y + 86, amount: part.shield });
      }
      if (part.bonusPct > 0 && part.hp > 0) {
        const bx = lane === undefined ? x : lane - 58;
        const by = lane === undefined ? y : y - 38;
        const mine = showMain ? [...live, hpBox] : live;
        const tag = placeNumber(bx + 58, by - 112, 56, 16, boxes, { maxLift: NUMBER_MAX_LIFT, side: numberSides(56), hud, others: mine, rise: NUMBER_RISE });
        this.bonusTags.push({ time: now, x: tag.x - 58, y: tag.y + 112, pct: part.bonusPct });
      }
      if (this.shieldNumbers.length > 24) this.shieldNumbers.shift();
      if (this.bonusTags.length > 24) this.bonusTags.shift();
      // ภาพค้างชั่วครู่ตอนท่าโดนครั้งแรก ใช้เวลา hitStopMs จากตารางท่า (ภาพเท่านั้น)
      const a = attacker?.action;
      if (a && !a.hitStopped && cast?.current) {
        a.hitStopped = true;
        a.holdAt = poseTime(a, now);
        a.holdUntil = now + (a.move.beats[0]?.hitStopMs ?? 30) / 1000;
      }
      if (attacker?.isSelf) {
        // (G5.87) สกิลมือใหม่ชุดใหม่: เสียงโดนของมือใหม่เอง · อาชีพอื่นและชุด "now" = กฎ 47ms เดิม
        if (this.noviceHitSound(attacker, cast!, spec.actionId, now, m)) this.lastImpactSound = now;
        else if (now - this.lastImpactSound > (this.archer.has(attacker.id) ? .14 : .047)) {
          this.cue(look!.sound, attacker.action?.combo ?? 0, spec.critical, m ? monsterTag(m.typeId) : "", m);
          this.lastImpactSound = now;
        }
        // (G16.33) โล่มอนแตก: เสียงของแข็งแตกซ้อนบนเสียงโดน
        if (spec.broke) this.cue("guardBreak", 0, false, m ? monsterTag(m.typeId) : "", m);
        this.shakeAt = now;
        this.shakeStrength = look!.shake;
      }
    } else {
      const p = spec.targetId ? this.players.get(spec.targetId) : undefined;
      if (!p) return;
      const from = spec.attackerId ? (this.monsters.get(spec.attackerId) ?? this.players.get(spec.attackerId)) : undefined;
      const angle = from ? Math.atan2(p.y - from.y, p.x - from.x) : p.facing > 0 ? Math.PI : 0;
      const readout = p.isSelf && this.isRanged(p.id) ? p.x + (from && from.x < p.x ? 69 : -69) : p.x;
      if (spec.absorbed && this.archer.has(p.id)) {
        this.shieldNumbers.push({time:now, x:readout, y:p.y+19, amount:spec.absorbed, roots:true});
        if (this.shieldNumbers.length > 24) this.shieldNumbers.shift();
        if (!spec.amount) return;
      }
      // (G11.49) ประลองคิดเพดานดาเมจรวมทั้งท่า จังหวะหลังจึงมาเป็น 0 (หรือโล่รับไว้หมด): ไม่ขึ้นเลข 0 และไม่ลบเลขของจังหวะก่อนที่ยังลอยอยู่
      if (spec.amount <= 0) return;
      // (G15.42) เลข "−N" ของ Codex (paintWarriorHurt) วาดที่ y − 93 ขนาด 42 px ทับป้ายชื่อตัวเอง: ส่ง y ที่ยกพ้นป้ายชื่อและป้ายมอนข้าง ๆ
      // (G15.44) ยกไม่เกินเพดานและไม่เริ่มใต้ HUD เหมือนเลขของมอน
      const hurt = placeNumber(readout, p.y - 93, 80, 32, this.numberObstacles(now, readout, 200), { maxLift: NUMBER_MAX_LIFT, side: numberSides(80), hud: this.numberHud(), rise: 37 });
      p.hurt = {
        time: now,
        angle,
        amount: spec.amount,
        x: hurt.x,
        y: hurt.y + 93,
        contactX: from ? (from.x + p.x) / 2 - 3 : p.x,
        contactY: p.y - 37,
      };
      if (p.isSelf) this.cue("warriorHurt");
    }
  }

  playBreath(actorId: string, elapsedMs = 0): void {
    this.players.get(actorId)?.rig.breathe(nowS() - Math.max(0, elapsedMs) / 1000);
  }

  /** (G5.85) ตัวที่โดนสกิลของมือใหม่: ดาวครีมกับใบไม้ (หน่วยเดโม) */
  private drawNoviceHits(ctx: CanvasRenderingContext2D, img: WorldImages, now: number, calm: boolean): void {
    for (const e of this.effects) {
      if (e.kind !== "leaf" || now - e.time >= NOVICE_HIT_S) continue;
      ctx.save();
      ctx.scale(1 / UNIT, 1 / UNIT);
      paintNoviceHit(ctx, img, now - e.time, toWorld(e.x as number), toWorld(e.y as number), e.critical === true, calm);
      ctx.restore();
    }
  }

  playLevelUp(actorId: string): void {
    const p = this.players.get(actorId);
    if (!p) return;
    p.levelUpAt = nowS();
    if (p.isSelf) this.cue("levelUp");
  }

  showSpeech(actorId: string, text: string | undefined): void {
    this.speech.say(actorId, text, performance.now());
  }

  playPickup(spec: { at: Vec2; itemTypeId: string; actorId: string }): void {
    this.pickups.push({ time: nowS(), x: toDemo(spec.at.x), y: toDemo(spec.at.y), itemTypeId: spec.itemTypeId, actorId: spec.actorId });
    if (this.players.get(spec.actorId)?.isSelf) this.cue("collect", 0, false, spec.itemTypeId === ITEM.coin ? "coin" : "");
  }

  /** (G16.40) เสียงของตัวเรา (Dash ร้านค้า ยา ภารกิจ ทำไม่ได้ วาร์ป) ตรงกลาง */
  playSound(kind: string): void {
    this.cue(kind);
  }

  // ---------- เสียง (Web Audio สังเคราะห์ของ Codex จาก audio.mjs) กด M เปิดปิด ----------

  /** (G16.51) ได้ระบบเสียงของหน้า: ตอนสร้างโลก (เดินอยู่แล้ว = มีเสียงทันที ไม่ต้องกดอีก) และทุกครั้งที่หน้าเปลี่ยนตัวใหม่ */
  private useAudio(audio: AudioContext): void {
    this.audio = audio;
    // (G16.33) เสียงจริง · (G9.80) โหลดหลังจอแรกเปิด (SFX_GATE.allow ใน arrived) ไม่ใช่ระหว่างโหลดเกม
    SFX_GATE.want(audio);
    this.mixer = makeMixer(audio);
    this.applyVolumes(soundSettings.get());
  }

  /** ระดับกลุ่ม = เสียงรวม × กลุ่ม (ปิดสวิตช์ = 0 ค่าที่ตั้งยังอยู่ในที่เก็บ) */
  private applyVolumes(v: SoundSettings): void {
    if (!this.mixer) return;
    for (const g of SOUND_GROUPS) this.mixer[g].gain.gain.value = groupVolume(v, g);
  }

  /** tag = รหัสเสียงมอน (monsterTag) หรือ "coin" ตอนเก็บเงิน ใช้เลือกเสียงจริง (G16.33) */
  /** at = ที่เกิดเสียงในโลก: ซ้ายขวาและเบาลงตามระยะจากตัวเรา · ไม่ส่ง = เสียงของตัวเราเอง ตรงกลาง */
  private cue(kind: string, index = 0, critical = false, tag = "", at?: { wx: number; wy: number }): void {
    const a = this.audio;
    if (!a || !soundSettings.audible || a.state !== "running") {
      PAGE_AUDIO.nudge();
      return;
    }
    const group = soundGroup(kind);
    const out = this.mixer?.[group];
    // ระดับ 0 ไม่ต้องสร้างเสียงเลย (ประหยัดงานตอนปิดฝีเท้า)
    if (!out || groupVolume(soundSettings.get(), group) <= 0) return;
    try {
      // (G16.33) เสียงจริงที่ผสมแล้วก่อน · ยังไม่มีไฟล์/ยังโหลดไม่เสร็จ = เสียงสังเคราะห์ของ Codex
      if (kind === "bow") {
        // A short string pluck per release. No extra layers for the secondary hits.
        const t = a.currentTime, voice = a.createOscillator(), level = a.createGain();
        voice.type = "triangle";
        voice.frequency.setValueAtTime(810 + 95*index, t);
        voice.frequency.exponentialRampToValueAtTime(155 + 18*index, t + .084);
        level.gain.setValueAtTime(0, t);
        level.gain.linearRampToValueAtTime(index ? .045 : .075, t + .003);
        level.gain.exponentialRampToValueAtTime(.0001, t + .106);
        voice.connect(level).connect(out.gain);
        voice.start(t);
        voice.stop(t + .11);
        return;
      }
      const real = sfxFor(kind, index, critical, tag);
      if (real && SFX.play(a, out.gain, real, Math.random, at ? this.placeOf(at.wx, at.wy) : CENTER)) return;
      // (G9.80 ต่อ) ต้องใช้เสียงจริงแล้วแต่ยังไม่ได้เริ่มโหลด: เริ่มเดี๋ยวนี้ ครั้งนี้ใช้เสียงสังเคราะห์ไปก่อน
      if (real && !SFX_GATE.allowed) SFX_GATE.allow();
      playWarriorSound(out.audio, kind, index, critical);
    } catch {
      // เสียงเล่นไม่ได้ไม่ควรทำให้เกมหยุด
    }
  }

  /** ปุ่มลองฟังของหน้าตั้งค่า: เสียงสั้นของกลุ่มที่ปรับล่าสุด ไม่ส่งคำสั่งเกม */
  private previewSound(group: SoundGroup | "master"): void {
    PAGE_AUDIO.wake();
    const c = PREVIEW_CUE[group];
    this.cue(c.kind, c.index);
  }

  /** (U8 ข้อเสนอ) มานาตัวเรา ใช้วาดหลอด MP เหนือหัวเฉพาะตัวเรา */
  private ownMp?: OwnMp;
  setOwnMp(mp: number, maxMp: number): void {
    this.ownMp = { mp, maxMp };
  }

  private selfView(): WarriorView | undefined {
    for (const p of this.players.values()) if (p.isSelf) return p;
    return undefined;
  }

  /** (G16.35) ตำแหน่งเสียงเทียบตัวเรา */
  private placeOf(wx: number, wy: number): SfxPlace {
    const me = this.selfView();
    return me ? placeFor(wx - me.wx, wy - me.wy, HEAR_RANGE) : CENTER;
  }

  private nearSelf(wx: number, wy: number): boolean {
    const me = this.selfView();
    return !!me && Math.hypot(me.wx - wx, me.wy - wy) < HEAR_RANGE;
  }

  private hears(p: WarriorView): boolean {
    return p.isSelf || this.nearSelf(p.wx, p.wy);
  }

  // ---------- (G5.19) สกิล R T G B Y ----------

  /** HitEvent ของสกิล: จุดแสงที่ตัวที่โดน · แทงเปิดทางมีเสียงโดนต่อตัว */
  private strikeHit(p: WarriorView, run: StrikeRun, spec: DamageSpec, now: number): void {
    const target = spec.targetId ? (this.monsters.get(spec.targetId) ?? this.players.get(spec.targetId)) : undefined;
    const x = target ? target.wx : spec.at.x;
    const y = target ? target.wy : spec.at.y;
    const index = run.addHit(spec.targetId ?? "", x, y, now, UNIT);
    if (index >= 0 && run.def.hitCue && this.hears(p)) this.strikeCue(p, run, run.def.hitCue, Math.min(index, 4) * 0.024, index);
    // (G5.87) โล่ผลักชุดใหม่: ตัวที่ HitEvent มาหลังเสียงชน (หรือไม่โดน) เล่นไปแล้ว · รวมไม่เกิน 3 เสียง ลงจังหวะ 24ms เดิม
    // (G5.89) run = การร่ายของผลโดนนี้เอง (hitCast) แม้ท่าใหม่เริ่มแล้ว
    const spread = index >= 0 ? this.novicePush.get(run) : undefined;
    if (spread?.opened && this.hears(p)) {
      const s = spread.next(now);
      if (s) this.playNovice(s.beat, p, s.delayS, s.gain, run);
    }
  }

  /**
   * (G5.87) เสียงจังหวะของสกิลมือใหม่ในชุดที่ใช้ (NOVICE_SFX) เข้ากลุ่มต่อสู้ · ตามแถบเสียงและ ?mute=1 เหมือน cue()
   * false = ชุด "now" หรือไฟล์ยังไม่มา (ผู้เรียกเล่นเสียงเดิม) · true = เล่นแล้ว หรือเสียงปิดอยู่
   */
  private playNovice(beat: NoviceBeat, at?: { wx: number; wy: number }, delayS = 0, gain = 1, run?: StrikeRun): boolean {
    const choice = noviceSfx(beat);
    if (!choice) return false;
    const a = this.audio;
    if (!a || !soundSettings.audible || a.state !== "running") {
      PAGE_AUDIO.nudge();
      return true;
    }
    const out = this.mixer?.combat;
    if (!out || groupVolume(soundSettings.get(), "combat") <= 0) return true;
    try {
      const place = at ? this.placeOf(at.wx, at.wy) : CENTER;
      const voice = SFX.playVoice(a, out.gain, choice, Math.random, { pan: place.pan, gain: place.gain * gain }, delayS);
      // โล่ผลัก: ม้วน ล้ม หรือปิดเสียงกลางท่า = ตัดเหมือนเสียงสังเคราะห์เดิม (run.mute)
      if (voice && run) {
        run.sinks.push(voice);
        if (run.sinks.length > 12) run.sinks.shift();
      }
      if (voice) return true;
    } catch {
      return true;
    }
    // ต้องใช้เสียงจริงก่อนคิวภาพปล่อย: เริ่มโหลดเดี๋ยวนี้ ครั้งนี้ใช้เสียงเดิม
    if (!SFX_GATE.allowed) SFX_GATE.allow();
    return false;
  }

  /** (G5.87) ดาบกวาด/ฟันฉับ: เริ่มท่า (charge) และดาบถึง (sweep) · มือใหม่ชุดใหม่ = เงื้อ ฟัน ของมือใหม่ · อื่น ๆ = เสียงเดิม */
  private sweepCue(p: WarriorView, kind: "charge" | "sweep"): void {
    if (p.novice && this.playNovice(kind === "charge" ? "wind" : "cut", p)) return;
    this.cue(kind, 0, false, "", p);
  }

  /**
   * (G5.87) เสียงโดนของสกิลมือใหม่ชุดใหม่ (ตัวเราเท่านั้น เหมือนเสียงโดนอื่น) · true = จัดการแล้ว ไม่เล่นเสียงดาบโดนของ Warrior
   * ฟันฉับ: ไม่เกิน 3 เสียงต่อการฟัน ห่าง 24ms เบาลงทีละขั้น (แทนกฎ 47ms) · โล่ผลัก: เสียงชนอยู่ใน strikeCue ที่นี่แค่ไม่ซ้อนเสียงดาบโดน
   */
  private noviceHitSound(attacker: WarriorView, cast: HitCast, actionId: string | undefined, now: number, at: { wx: number; wy: number } | undefined): boolean {
    if (!attacker.novice || !cast.skill || !noviceSfx("hit")) return false;
    // (G5.89) ท่าของผลโดนนี้ (cast) ไม่ใช่ท่าที่ทำอยู่ · โล่ผลัก: ไม่ซ้อนเสียงดาบโดน
    if (cast.kind !== "sweep") {
      const def = cast.moveId ? strikeOf(cast.moveId, true) : undefined;
      return !!def && isNoviceStrike(def);
    }
    // ฟันฉับ: นับต่อการฟันหนึ่งครั้ง (รหัสท่าจากเซิร์ฟเวอร์ · ไม่มี = ท่าที่ทำอยู่)
    const id = actionId ?? attacker.action?.id ?? -1;
    if (this.noviceSlash.id !== id) this.noviceSlash = { id, spread: new NoviceHitSpread("slash") };
    const step = this.noviceSlash.spread.next(now);
    // ไฟล์ยังไม่มา: ตัวแรกใช้เสียงโดนของดาบกวาดเดิม ตัวถัดไปไม่มีเสียงเพิ่ม (เหมือนเดิม)
    if (step && !this.playNovice(step.beat, at, step.delayS, step.gain) && this.noviceSlash.spread.count === 1) this.cue("sweepHit", 0, false, "", at);
    return true;
  }

  /** (G5.87) โล่ผลักชุดใหม่: ตั้งโล่ ดัน ชน (ตัวที่ 2–3 ห่าง 24ms เบาลง) หรือไม่โดน · false = ไฟล์ยังไม่มา ใช้เสียงสังเคราะห์เดิม */
  private novicePushCue(p: WarriorView, run: StrikeRun, part: string): boolean {
    if (part === "brace" || part === "drive") return this.playNovice(part, p, 0, 1, run);
    if (part !== "impact" && part !== "step") return false;
    const now = nowS();
    const spread = new NoviceHitSpread("push");
    this.novicePush.set(run, spread);
    if (part === "step") {
      spread.open(now);
      return this.playNovice("miss", p, 0, 1, run);
    }
    const first = spread.next(now)!;
    if (!this.playNovice(first.beat, p, first.delayS, first.gain, run)) return false;
    for (let i = 1; i < Math.min(run.hits.length, NOVICE_HIT_MAX); i++) {
      const s = spread.next(now);
      if (s) this.playNovice(s.beat, p, s.delayS, s.gain, run);
    }
    return true;
  }

  /** เวลาในท่า → เสียงตามลำดับ จังหวะโดน และจอสั่น (V101 controller step/resolve) */
  private stepStrike(p: WarriorView, a: { contacted: boolean }, run: StrikeRun, now: number): void {
    const def = run.def;
    const t = now - run.cast.start;
    if (!soundSettings.audible) run.mute();
    if (t >= def.impact) {
      run.touch();
      a.contacted = true;
    }
    while (run.nextCue < def.cues.length) {
      const [at, part] = def.cues[run.nextCue]!;
      if (t < at) break;
      if (part === "impact") {
        // เสียงโดน/ไม่โดนรอผลจากเซิร์ฟเวอร์ได้ไม่เกิน IMPACT_GRACE_S
        const hit = run.hits.length > 0;
        if (!hit && !def.harmless && t < at + IMPACT_GRACE_S) break;
        if (this.hears(p)) this.strikeCue(p, run, hit ? "impact" : "step");
        if (p.isSelf && (hit || def.groundStrike) && def.shake > 0) {
          this.shakeAt = now;
          this.shakeStrength = def.shake * (hit ? 1 : 0.55);
        }
      } else if (this.hears(p)) this.strikeCue(p, run, part);
      run.nextCue++;
    }
  }

  private strikeCue(p: WarriorView, run: StrikeRun, part: string, delay = 0, index = 0): void {
    // (G5.87) โล่ผลักของมือใหม่ชุดใหม่: ไฟล์ของมือใหม่ · ชุด "now" หรือไฟล์ยังไม่มา = เสียงสังเคราะห์เดิมด้านล่าง
    if (isNoviceStrike(run.def) && noviceSfx("impact") && this.novicePushCue(p, run, part)) return;
    const a = this.audio;
    if (!a || !soundSettings.audible || a.state !== "running") {
      PAGE_AUDIO.nudge();
      return;
    }
    // (G15.5) เสียงสกิลอยู่กลุ่มต่อสู้ · ระดับ 0 ไม่สร้างเสียง
    const out = this.mixer?.combat;
    if (!out || groupVolume(soundSettings.get(), "combat") <= 0) return;
    try {
      const pan = p.isSelf ? run.cast.dx : Math.max(-1, Math.min(1, (p.wx - (this.selfView()?.wx ?? p.wx)) / HEAR_RANGE));
      run.sinks.push(run.def.audio(out.audio, part, a.currentTime + delay, pan, index));
      if (run.sinks.length > 12) run.sinks.shift();
    } catch {
      // เสียงเล่นไม่ได้ไม่ควรทำให้เกมหยุด
    }
  }

  /**
   * ชั้นหน้าตัวละคร (พิกเซลโลก): แสงตอนโดนของสกิล กำแพงโล่ และเครื่องหมายเหนือมอนที่ถูกคำรามเรียก
   * คนที่อยู่ไกลกล้องข้าม
   */
  private drawRigFront(ctx: CanvasRenderingContext2D, view: Phaser.Geom.Rectangle, now: number, calm: boolean, art: RigArt): void {
    ctx.save();
    ctx.scale(1 / UNIT, 1 / UNIT);
    for (const p of this.players.values()) {
      if (!p.rig.busyFront) continue;
      const pad = 420;
      if (p.wx < view.x - pad || p.wx > view.right + pad || p.wy < view.y - pad || p.wy > view.bottom + pad) continue;
      p.rig.paintFront(ctx, p, now, calm, art);
    }
    if (this.taunts.size > 0) {
      const mobs = new Map<{ x: number; y: number; hp: number }, { called: number; mark: number; cracked: number }>();
      for (const [id, mark] of this.taunts) {
        const m = this.monsters.get(id);
        if (!m || m.hidden || !m.alive) continue;
        mobs.set({ x: m.wx, y: m.wy, hp: 1 }, { called: now + 1, mark, cracked: 0 });
      }
      rallyMarkers(ctx, { mobs, time: now, seconds: () => now }, calm);
    }
    ctx.restore();
  }

  private burstSlime(m: SlimeView, now: number): void {
    m.burst = true;
    m.hidden = true;
    const me = this.selfView();
    this.effects.push({
      type: "death",
      kind: "basic",
      time: now,
      x: m.x,
      y: m.y,
      id: m.id,
      angle: m.knockAngle,
      facing: me && m.x < me.x ? -1 : 1,
    });
    if (this.nearSelf(m.wx, m.wy)) this.cue("death", 0, false, monsterTag(m.typeId), m);
  }

  /** (G16.33) คำรามล่าสุด: ต่อมอนห่าง 8 วินาที รวมทั้งเกมห่าง 1.5 วินาที */
  private readonly roarAt = new Map<string, number>();
  private lastRoar = -20;

  private monsterNotice(m: SlimeView): void {
    const now = nowS();
    if (!this.nearSelf(m.wx, m.wy) || now - this.lastRoar < 1.5 || now - (this.roarAt.get(m.id) ?? -20) < 8) return;
    const tag = monsterTag(m.typeId);
    if (!sfxFor("roar", 0, false, tag)) return;
    if (this.roarAt.size > 64) this.roarAt.clear();
    this.roarAt.set(m.id, now);
    this.lastRoar = now;
    this.cue("roar", 0, false, tag, m);
  }

  // ---------- วาดทุกเฟรม ----------

  private syncCanvas(): number {
    const game = this.scene.game.canvas;
    const dpr = renderScale();
    const w = game.clientWidth;
    const h = game.clientHeight;
    const style = this.canvas.style;
    const left = `${game.offsetLeft}px`;
    const top = `${game.offsetTop}px`;
    if (style.left !== left) style.left = left;
    if (style.top !== top) style.top = top;
    if (style.width !== `${w}px`) style.width = `${w}px`;
    if (style.height !== `${h}px`) style.height = `${h}px`;
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (this.canvas.width !== bw) this.canvas.width = bw;
    if (this.canvas.height !== bh) this.canvas.height = bh;
    return dpr;
  }

  private ensureArt(): WorldImages | undefined {
    if (this.img) return this.img;
    try {
      this.img = worldImages(this.scene);
    } catch {
      return undefined;
    }
    return this.img;
  }

  /** พื้นชั่วคราว: ภาพทุ่งจากต้นแบบ HUD V34 ขยายเต็มแผนที่ ปรับสีแบบ screen.mjs (รอชิ้นพื้นจริงจาก Codex) */
  private buildGround(src: HTMLImageElement): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = Math.max(1, this.worldW);
    c.height = Math.max(1, this.worldH);
    const g = c.getContext("2d")!;
    const s = Math.max(c.width / src.width, c.height / src.height);
    const dw = src.width * s;
    const dh = src.height * s;
    g.filter = "saturate(65%) brightness(95%)";
    g.drawImage(src, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    g.filter = "none";
    return c;
  }

  private render(): void {
    const img = this.ensureArt();
    if (!img || this.worldW === 0) return;
    const art = this.props?.art;
    // แมพที่มีภาพแยกชิ้นไม่ต้องสร้างพื้นผืนใหญ่ (แมพ 7680×4320 จะกินหน่วยความจำหลายร้อย MB)
    // (G9.80) พื้นสำรอง (ทุ่ง V34) ไม่โหลดตอนเปิดเกม: แมพไม่มีภาพแยกชิ้นใช้ครั้งแรกจึงโหลด ระหว่างรอไม่วาดพื้น แล้วสร้างเมื่อภาพมา
    if (!art && !this.ground) {
      const meadow = worldPicture(this.scene, "meadow");
      if (meadow) this.ground = this.buildGround(meadow);
    }
    const dpr = this.syncCanvas();
    const ctx = this.ctx;
    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    const zoom = cam.zoom;
    this.labelZoom = zoom;
    this.lastView = { x: view.x, y: view.y, width: view.width, height: view.height };
    const now = nowS();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    // ฉากสั่นเบา ๆ ตอนเราตีโดน (เฉพาะเครื่องเรา) จากเดโม
    let shakeX = 0;
    let shakeY = 0;
    if (!CALM) {
      const force = this.shakeStrength * Math.max(0, 1 - (now - this.shakeAt) / 0.16) ** 2;
      shakeX = Math.sin(now * 96) * force;
      shakeY = Math.cos(now * 106) * force * 0.48;
    }
    const k = dpr * zoom;
    // (ลูกทีม ก รอบ 20 · T12) วาดครั้งแรก: เตรียมการ์ดจอให้ภาพสกิล Q บนแคนวาสที่ไม่แสดง ทีละชิ้นต่อเฟรม (ครั้งเดียวต่อหน้า)
    warmSkillFx(img, k * UNIT, CALM);
    ctx.setTransform(k, 0, 0, k, (-view.x + shakeX) * k, (-view.y + shakeY) * k);

    // พื้น: วาดเฉพาะส่วนที่อยู่ในกล้อง (ภาพแยกชิ้น: พื้น → น้ำ → เงาของประกอบ → สะพาน)
    if (art) {
      // (G9.78) จอโหลดขึ้นแล้วตัวเรายังไม่มาในแมพนี้: กล้องยังไม่อยู่ที่จุดมาถึง ยังไม่ขอไฟล์ (ไม่เปลืองเน็ตกับที่ที่จะไม่เห็น)
      if (!this.arrivalFocus || this.selfView()) art.update(view);
      // (G9.88 ต่อ 3) หลังแมพนี้: แมพข้างเคียงล่วงหน้า (เริ่มเองเมื่อว่าง)
      if (!NEIGHBOURS_OFF) this.neighbours.tick(this.layout?.id);
      art.drawGround(ctx, view);
      art.drawFlat(ctx, view);
      if (this.layout?.id === "moon-mirror-01") this.moonRipples.paint(ctx, view, now, this.players.values(), REDUCED_MOTION?.matches ?? CALM);
      if (this.layout?.id === "wind-rise-01" && !(REDUCED_MOTION?.matches ?? CALM)) paintWind(ctx,view,now);
      if (this.layout?.id === "pollen-bells-01") paintPollenFast(ctx,view,(REDUCED_MOTION?.matches ?? CALM) ? 0 : now);
    } else if (this.ground) {
      const gx = Math.max(0, Math.floor(view.x));
      const gy = Math.max(0, Math.floor(view.y));
      const gw = Math.min(this.ground.width - gx, Math.ceil(view.width) + 2);
      const gh = Math.min(this.ground.height - gy, Math.ceil(view.height) + 2);
      if (gw > 0 && gh > 0) ctx.drawImage(this.ground, gx, gy, gw, gh, gx, gy, gw, gh);
    }
    // ท่าพุ่ง V82: หลังพื้น ก่อนตัวละคร วาดเป็นพิกเซลโลก (ซูมตามกล้องเหมือนพื้น)
    this.drawDashes(ctx, view, now);
    // แสงจุดคลิกเดิน V96.4: หลังพื้น สะพาน และท่าพุ่ง ใต้ตัวละครและวงเตือน พิกเซลโลก (กล้องแปลงพิกัดและซูมครั้งเดียว)
    this.drawWalkMarkers(ctx, view, now);
    // (G12.21) วงระยะล่าของ AUTO: บนพื้น ใต้ตัวละคร พิกัดเดียวกับพื้น
    if (this.huntRing) paintHuntRing(ctx, this.huntRing, view, zoom);
    // (G10.87) แสงใต้ของที่จุดสำรวจ เฉพาะคนที่เควสชี้มา
    const spot = this.surveySpot();
    if (spot && spot.x > view.x - 120 && spot.x < view.right + 120 && spot.y > view.y - 60 && spot.y < view.bottom + 60) paintSurveyGlow(ctx, spot.x, spot.y, now, REDUCED_MOTION?.matches ?? CALM);
    for(const npc of this.npcs){
      const sign=this.questMarkSpecs.find(mark=>mark.npcId===npc.init.id);
      if(sign&&npc.x>view.x-100&&npc.x<view.right+100&&npc.y>view.y-60&&npc.y<view.bottom+60)paintQuestGroundGlow(ctx,sign.kind,npc.x,npc.y,now,REDUCED_MOTION?.matches??CALM);
    }
    const village = this.layout?.id === "town-01" ? this.layout : undefined;
    const meadow = this.layout && [
      "meadow-01", "hollowwood-01", "forest-stairs-01", "watchtower-01",
      "caravan-camp-01", "windmill-bluff-01", "amber-root-01", "crystal-cavern-01", "bell-pines-01", "plum-ridge-01", "sun-ruins-01", "wildwood-01", "pollen-bells-01", "wind-rise-01", "moon-mirror-01", "thunder-plateau-01", "ironwhorl-quarry-01", "spirit-wreck-01", "frostglass-basin-01", "embercliff-flats-01", "shadowveil-pavilion-01", "winterstorm-pass-01", "whitecrown-glacier-01", "jadecrag-valley-01", "cloudwing-ridge-01", "dawnsteam-gorge-01",
    ].includes(this.layout.id) ? this.layout : undefined;
    const gateTime = (REDUCED_MOTION?.matches ?? CALM) ? 0 : now;
    let gatePlayer: {x:number;y:number;level:number} | undefined;
    if (village || meadow) {
      for (const p of this.players.values()) {
        if (p.isSelf) { gatePlayer = { x:p.wx, y:p.wy, level:p.level }; break; }
      }
      if (gatePlayer && village) paintVillage(ctx, "floor", village.links ?? [], view, gatePlayer, zoom, gateTime, VILLAGE_RANGES);
      if (gatePlayer && meadow) paintMeadow(ctx, "floor", meadow.links ?? [], view, gatePlayer, zoom, gateTime);
    }

    // จากนี้วาดในหน่วยเดโม
    ctx.scale(UNIT, UNIT);
    for (const p of this.players.values()) p.tick(now);
    this.hatSheetItems();
    for (const m of this.monsters.values()) if (m.tick(now).burstNow) this.burstSlime(m, now);
    this.emitActionEffects(now);
    this.effects = this.effects.filter((e) => now - e.time < (e.broke ? 0.92 : 0.76));

    // ชั้นพื้น: รอยแตกและตราดาบกวาด วงเตือน วงใต้เท้า เงา ของบนพื้น
    const rigCalm = REDUCED_MOTION ? REDUCED_MOTION.matches : CALM;
    const soulMaster=this.selfView(); soulPlayer.ground(ctx,UNIT,rigCalm,this.monsters,soulMaster,this.players); this.flights.paint(ctx,now,true,rigCalm,this.monsters);
    this.scene.events.emit("cleric:paint",ctx,false,rigCalm,this.players,this.monsters);
    this.archer.stormGround(ctx,now,rigCalm);
    this.burst.ground(ctx,now,rigCalm);
    this.dew.draw(ctx,now,rigCalm,this.players,true);
    for (const p of this.players.values()) {
      if (assassin.has(p)) assassin.ground(ctx,p,now,rigCalm);
      if (this.archer.has(p.id) && p.wx>=view.x-150 && p.wx<=view.right+150 && p.wy>=view.y-85 && p.wy<=view.bottom+85)
        this.archer.ground(ctx,p,now,rigCalm);
    }
    if (RIG_ON) this.drawRigGround(ctx, view, now, rigCalm, img as unknown as RigArt);
    else {
      const charging = [...this.players.values()].filter((p) => !assassin.has(p) && p.action?.kind === "skill" && !p.action.contacted && now >= p.action.startAt);
      paintWarriorGround(ctx, this.effects, this.groundAction(charging[0], now), charging[0] ?? { x: 0, y: 0 }, now, CALM);
      for (const p of charging.slice(1)) paintWarriorGround(ctx, [], this.groundAction(p, now), p, now, CALM);
    }
    ctx.save();
    ctx.scale(1/UNIT,1/UNIT);
    for(const fx of this.mage541Fx.values()) {
      const p=this.players.get(fx.action.actorId);
      if(!p)continue;
      const t=fx.action.targetId ? this.monsters.get(fx.action.targetId) : undefined;
      const origin={x:p.wx,y:p.wy};
      const target=fx.center ?? (t ? {x:t.wx,y:t.wy} : origin);
      const elapsed=(now-fx.start)*1000;
      paintMageGround(ctx,fx.action.moveId,origin,target,elapsed,fx.impact,
        fx.spell.size,fx.beats,rigCalm);
    }
    ctx.restore();
    this.drawWarnings(ctx);
    for (const m of this.monsters.values()) {
      if (m.hidden) continue;
      if (m.alive) {
        ellipse(ctx, m.x, m.y, 24, 24 * 0.47, "#d78f7a28");
        ellipse(ctx, m.x, m.y, 24, 24 * 0.47, "#d78f7a98", 1.4);
        // (G15.16) สวิตช์ "วงแหวนใต้เป้าหมาย" ในหน้าตั้งค่า หมวดการเล่น
        if (m.targeted && displaySettings.on("targetRing")) {
          ellipse(ctx, m.x, m.y, 34, 13, "#352c25", 4);
          ellipse(ctx, m.x, m.y, 34, 13, "#fff0ae", 2);
        }
      }
      const z = m.lift(now);
      const k = m.shadowScale();
      this.shadow(ctx, img, m.x, m.y, (61 - z * 0.24) * k, (14 - z * 0.05) * k, 1 - z * 0.004);
    }
    // (G18.86) ผู้เล่นที่ภาพไม่แตะกล้อง: ไม่วาด (เงา รอยดาบ ตัว) แต่สถานะท่ายังเดินทุกเฟรมเหมือนเดิม (ดู actors ข้างล่าง)
    const hidden = this.playersOutside(view, now);
    for (const p of this.players.values()) {
      if (hidden.has(p)) continue;
      if (p.isSelf) {
        ellipse(ctx, p.x, p.y, 21, 21 * 0.47, "#a4e1ad28");
        ellipse(ctx, p.x, p.y, 21, 21 * 0.47, "#a4e1ad98", 1.4);
      }
      this.shadow(ctx, img, p.x, p.y, 56, 14, p.disconnected ? 0.4 : 1);
    }
    const strollers = this.adventurers?.visible(view, now) ?? [];
    this.adventurers?.repaint(strollers, now, k * UNIT, (c, v) => this.drawWarrior(c, img, v, now, rigCalm));
    for (const { f, alpha } of strollers) this.shadow(ctx, img, f.view.x, f.view.y, 56, 14, alpha);
    this.drawDropsGround(ctx, now);

    // รอยดาบก่อนตัวละคร (เดโม: paintBlade อยู่หลังตัว)
    for (const p of this.players.values()) {
      if (p.samples.length && !hidden.has(p)) paintBlade(ctx, p.samples, now, p.action?.kind === "skill", CALM, p.action?.combo ?? 0);
    }

    // ตัวละครและมอนเรียงตามแนวลึก ตัวที่อยู่ล่างจอบังตัวที่อยู่บน
    const actors: Array<{ y: number; draw: () => void }> = [];
    // (G6.23) มอนนอกจอไม่วาด (เผื่อขอบ 160 หน่วยเดโมให้ตัวสูง/เอฟเฟกต์แตก)
    const left = toDemo(view.x) - 160;
    const right = toDemo(view.x + view.width) + 160;
    const top = toDemo(view.y) - 60;
    const bottom = toDemo(view.y + view.height) + 220;
    for (const m of this.monsters.values()) {
      if (m.hidden || m.x < left || m.x > right || m.y < top || m.y > bottom) continue;
      actors.push({ y: m.y, draw: () => {
        this.roots.monster(ctx,m,now,rigCalm,false);
        m.draw(ctx, img, now);
        this.roots.monster(ctx,m,now,rigCalm,true);
      }});
    }
    for (const p of this.players.values()) if (hidden.has(p)) this.drawWarrior(NULL_CTX, img, p, now, rigCalm); else actors.push({ y: p.y, draw: () => {
      this.roots.player(ctx,p,now,rigCalm,false);
      this.drawWarrior(ctx, img, p, now, rigCalm);
      this.roots.player(ctx,p,now,rigCalm,true);
    }});
    for (const { f, alpha } of strollers) actors.push({ y: f.view.y, draw: () => this.adventurers?.paint(ctx, f, alpha) });
    // ของประกอบและคนประกอบฉาก (เมือง v69) ที่มีภาพแยกชิ้น เรียงตามจุดยึดที่โคน วาดในพิกเซลโลก ของที่บังตัวเราโปร่งลง
    let focus: { x: number; y: number } | undefined;
    for (const p of this.players.values()) if (p.isSelf) focus = { x: p.wx, y: p.wy };
    for (const o of this.props?.sortables(view, focus, now * 1000) ?? []) {
      actors.push({
        y: toDemo(o.y),
        draw: () => {
          ctx.save();
          ctx.scale(1 / UNIT, 1 / UNIT);
          o.draw(ctx);
          ctx.restore();
        },
      });
    }
    soulPlayer.actors(ctx,UNIT,actors,rigCalm);actors.sort((a, b) => a.y - b.y);
    for (const a of actors) a.draw();
    soulPlayer.foreground(ctx,UNIT,rigCalm,soulMaster,this.monsters,this.players); this.flights.paint(ctx,now,false,rigCalm,this.monsters);
    this.scene.events.emit("cleric:paint",ctx,true,rigCalm,this.players,this.monsters);
    for(let i=this.shatters.length-1;i>=0;i--){
      const fx=this.shatters[i]!,age=now-fx.at;
      if(age>=.56)this.shatters.splice(i,1);
      else breakShadow(ctx,fx.x,fx.y,age/.56,rigCalm);
    }
    if(this.knifeMp){
      const p=this.selfView(), age=now-this.knifeMp.at;
      if(age>1||!p)this.knifeMp=undefined;
      else{
        ctx.save();ctx.globalAlpha*=Math.min(1,3*(1-age));
        ctx.font="bold 16px sans-serif";ctx.textAlign="center";
        const msg="+"+this.knifeMp.mp+" MP";
        ctx.strokeStyle="#082046";ctx.lineWidth=3;ctx.strokeText(msg,p.x,p.y-85-age*39);
        ctx.fillStyle="#8cfff4";ctx.fillText(msg,p.x,p.y-85-age*39);
        ctx.restore();
      }
    }
    this.mage.front(ctx, now, CALM, this.monsters);
    ctx.save();
    ctx.scale(1/UNIT,1/UNIT);
    for (const [id,fx] of this.mage541Fx) {
      const elapsed=(now-fx.start)*1000;
      const lifetime=Math.max(fx.beats.at(-1) ?? fx.impact,fx.impact)+1650;
      if(elapsed>=lifetime) {this.mage541Fx.delete(id);continue;}
      const actor=this.players.get(fx.action.actorId);
      if(actor && actor.hp>0 && fx.action.mageAffinity)
        affinity(ctx,fx.action.moveId,fx.action.mageAffinity,{x:actor.wx,y:actor.wy},elapsed,fx.impact,rigCalm);
      if(fx.action.moveId===FIRE_BALL) {
        if(fx.center && fx.burstAt!==undefined) fireBlast(ctx,fx.center,(now-fx.burstAt)*1000,fx.spell.size,rigCalm,true);
        continue;
      }
      const p=actor;
      if(!p) continue;
      const target=fx.action.targetId ? this.monsters.get(fx.action.targetId) : undefined;
      const origin={x:p.wx,y:p.wy};
      const targetPoint=target ? {x:target.wx,y:target.wy} : origin;
      if(elapsed>=fx.impact) fx.center ??= targetPoint;
      const side=target && target.wx<p.wx ? -1 : 1;
      const tip=this.mage.spellTip(fx.action.actorId,fx.action.actionId) ?? {x:p.wx+side*52,y:p.wy-65};
      if (elementSpell(fx.action.moveId) && elapsed>=fx.impact) {
        fx.releaseTip ??= tip;
        fx.aimOrigin ??= origin;
      }
      paintMageCast(ctx,fx.action.moveId,fx.releaseTip ?? tip,fx.aimOrigin ?? origin,fx.center ?? targetPoint,elapsed,fx.impact,
        fx.spell.size,fx.beats,fx.spell.rank,REDUCED_MOTION?.matches ?? CALM);
    }
    for(let i=this.mageContacts.length-1;i>=0;i--) {
      const hit=this.mageContacts[i]!;
      const age=(now-hit.at)*1000;
      const target=this.monsters.get(hit.target);
      if((!target && !hit.point) || age>=580) {this.mageContacts.splice(i,1);continue;}
      const reduced=REDUCED_MOTION?.matches ?? CALM;
      paintMageImpact(ctx,hit.id,hit.point ?? {x:target!.wx,y:target!.wy},hit.from,reduced?180:age,hit.radius);
    }
    for(const [id,states] of this.mageStatuses) {
      const target=this.monsters.get(id);
      if(!target || target.hp<=0){this.mageStatuses.delete(id);continue;}
      for(const [kind,state] of states) {
        const age=(now-state.at)*1000;
        const left=state.duration-age;
        if(left<=0) states.delete(kind);
        else if(kind!=="chill" || !states.has("freeze")) paintMageStatus(ctx,kind,{x:target.wx,y:target.wy},age,left);
      }
      if(!states.size) this.mageStatuses.delete(id);
    }
    ctx.restore();
    this.archer.front(ctx, now, rigCalm, this.monsters);
    ctx.save();ctx.scale(1/UNIT,1/UNIT);PathFX.drawFX(ctx,this.monsters,this.players,rigCalm);ctx.restore();
    this.ember.draw(ctx, now, rigCalm);
    this.mark.impact(ctx,this.monsters,now,rigCalm);
    this.burst.draw(ctx,now,rigCalm);
    this.dew.draw(ctx,now,rigCalm,this.players,false);
    // ?debug=collide: เส้นขอบชนทับภาพทุกอย่าง จะได้เทียบกับภาพได้ชัด
    if (this.props) {
      ctx.save();
      ctx.scale(1 / UNIT, 1 / UNIT);
      this.props.drawColliders(ctx, view);
      ctx.restore();
    }

    // หน้าตัวละคร: คมดาบ ประกาย เอฟเฟกต์โดน ตาย กระแทก
    // (G16.8) โครง V99g วาดรอยดาบและคมดาบติดตัวเอง (warrior-rig.ts)
    if (!RIG_ON) for (const p of this.players.values()) this.drawBladeFront(ctx, p, now);
    const sparkArt = { slime: img.slime, thrustFx: img.hitFx, hitFx: img.hitFx };
    // (G6.10) ภาพโล่แตกใช้ break-fx ของ Codex ที่ตัวมอน (slime.ts/youngleaf-view.ts) · ไม่เล่นภาพ guard break เดิมของ paintSparks ซ้ำ
    paintSparks(ctx, this.effects.filter((e) => e.type !== "death" && e.kind !== "leaf").map((e) => (e.broke ? { ...e, broke: false } : e)), now, CALM, sparkArt);
    for (const e of this.effects) {
      if (e.type !== "death") continue;
      // ชิ้นที่แตกเป็นภาพสไลม์: ย่อ 0.8 รอบโคนเท่าตัวสไลม์ (SLIME_ART_SCALE) ไม่ให้ตัวโตขึ้นตอนตาย · ลูกทีม ก รอบ 9
      const ex = e.x as number;
      const ey = e.y as number;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(SLIME_ART_SCALE, SLIME_ART_SCALE);
      ctx.translate(-ex, -ey);
      paintSparks(ctx, [e], now, CALM, sparkArt);
      ctx.restore();
    }
    for (const w of this.warnings) this.drawImpact(ctx, w, now);
    if (RIG_ON) this.drawRigFront(ctx, view, now, rigCalm, img as unknown as RigArt);
    this.drawNoviceHits(ctx, img, now, rigCalm);
    for (const p of this.players.values()) this.drawLevelUp(ctx, p, now, true);
    for (const [id, fx] of this.classFx) { const p = this.players.get(id); if (p) paintClassChange(ctx, p.x, p.y, fx, true, CALM); }

    // ป้ายบนหัว: แถบ HP มอน ไอคอนของตก (ลำดับเดียวกับเดโม: ของอยู่บนตัวละคร) ชื่อผู้เล่น ชื่อของ เลขดาเมจ
    // A monster running from below can put its caption and bars over
    // the caster's face. Keep both together at its feet while they overlap.
    const local = this.selfView();
    const mage = local && this.isRanged(local.id) ? local : undefined;
    const caster = local && assassin.has(local) ? local : mage;
    const lowered = new Set<SlimeView>();
    this.loweredNow = lowered;
    for (const m of this.monsters.values()) {
      if (caster && !m.hidden && m.hp > 0 && !m.stunLook(now) &&
          Math.abs(m.x - caster.x) < 79 && m.y >= caster.y - 8 && m.y < caster.y + 116) {
        lowered.add(m);
        ctx.save();
        ctx.translate(0, m.barOffset() + 34);
        m.drawBar(ctx, now);
        ctx.restore();
      } else m.drawBar(ctx, now);
    }
    this.drawDropForeground(ctx, now);
    if (displaySettings.on("targetName")) {
      const shown: Array<[string, SlimeView]> = [];
      for (const [id, m] of this.monsters) {
        if (m.hidden || m.hp <= 0 || m.wx < view.x - 170 || m.wx > view.right + 170 ||
            m.wy < view.y - 130 || m.wy > view.bottom + 200) continue;
        shown.push([id, m]);
      }
      this.labelPlaces = this.layoutMonsterLabels(ctx, shown, now, lowered, local);
      ctx.save();
      // (G15.43) ตำแหน่งจากการจัดป้าย (ป้ายที่ย้ายลงอยู่บรรทัดใต้เท้า) · ป้ายที่ซ่อนไม่วาด หลอดเลือดยังวาดตามเดิม
      for (const [id, m] of shown) {
        const place = this.labelPlaces.get(id);
        if (place?.mode !== "hidden") this.drawMonsterLabel(ctx, m, now, lowered.has(m), place?.mode ?? "full", place?.y);
      }
      ctx.restore();
    } else this.labelPlaces = new Map();
    for(const [id,fx] of this.knifeMarks){
      const target=this.monsters.get(id);
      if(!target||target.hp<=0){this.knifeMarks.delete(id);continue;}
      if(fx.poison!==undefined&&now-fx.poison>=3)delete fx.poison;
      if(fx.mark!==undefined&&now-fx.mark>=4)delete fx.mark;
      if(target.hidden)continue;
      const y=target.y+(target.stunLook(now)?52:lowered.has(target)?34:-target.barOffset())+8;
      if(fx.poison!==undefined)statusGlyph(ctx,target.x-53,y,false,now-fx.poison,3+fx.poison-now);
      if(fx.mark!==undefined)statusGlyph(ctx,target.x,target.y-56,true,now-fx.mark,4+fx.mark-now);
      if(!fx.mark&&!fx.poison)this.knifeMarks.delete(id);
    }
    PathFX.labels(ctx,this.monsters,now,rigCalm,lowered);
    this.drawTownTags(ctx, view, now);
    if (this.adventurers) {
      const banner = this.bannerBox();
      this.adventurers.paintTags(ctx, view, now, this.plateZoom, this.townTagBounds, (x, y) =>
        !!banner && underFlag(townTagBox({ x: (x - view.x) * this.labelZoom, y: (y - view.y) * this.labelZoom }, 200, false, false), banner));
    }
    this.drawSurveyMark(ctx, view, now);
    this.gateSigns = [];
    if ((village || meadow) && gatePlayer) {
      ctx.save();
      ctx.scale(1 / UNIT, 1 / UNIT);
      // (G9.91) ป้ายปักอยู่กับที่ในโลก · อยู่ใต้ธงจบบทสอน = ไม่วาดจนธงหาย
      const banner = this.bannerBox();
      const hooks = { hide: (box: ScreenRect) => !!banner && underFlag(box, banner), onPlaced: (id: string, box: ScreenRect, alpha: number) => this.gateSigns.push({ id, box, alpha }) };
      if (meadow) paintMeadow(ctx, "sign", meadow.links ?? [], view, gatePlayer, zoom, 0, hooks);
      // (G9.50) ป้าย "เลเวลทดลอง" ของ Codex เฉพาะประตูที่เปิดด้วยสวิตช์แล้ว · ปิดสวิตช์ = ป้ายเหมือนเดิม
      const trial = ["steps-gate", "camp-gate", "amber-gate"].filter((id) => village?.links?.some((l) => l.id === id && l.to));
      if (village) paintVillage(ctx, "sign", village.links ?? [], view, gatePlayer, zoom, 0, VILLAGE_RANGES, trial, hooks);
      ctx.restore();
    }
    this.drawNameplates(ctx, view);
    this.drawSpeech(ctx, view);
    for (const p of this.players.values()) if (p.hurt) paintWarriorHurt(ctx, p.hurt, now, img.hurtFx, CALM);
    // (G15.16) สวิตช์ "แสดงตัวเลขความเสียหาย" ในหน้าตั้งค่า หมวดหน้าจอ: ปิด = ไม่วาดเลขดาเมจ เลขโล่ และป้ายโบนัส
    if (displaySettings.on("damageNumbers")) {
      // (G15.42) numberY = จุดโดนที่ยกให้เลขพ้นป้ายชื่อ (เฉพาะตำแหน่งเลข ประกายยังอยู่ที่ตัวมอน)
      // (G15.44) numberShift = เลื่อนข้างเมื่อยกในเพดานไม่พอ
      const numbers = this.effects.map(e => {
        const nx = mage && typeof e.numberX === "number" ? e.numberX : undefined;
        const ny = typeof e.numberY === "number" ? e.numberY : undefined;
        const dx = typeof e.numberShift === "number" ? e.numberShift : 0;
        return nx === undefined && ny === undefined && !dx ? e : { ...e, x: (nx ?? (e.x as number)) + dx, ...(ny !== undefined ? { y: ny } : {}) };
      });
      // (G15.44) ไม่ส่งกรอบมอนให้ตัววาด: world.ts วางเลขพ้นป้าย หลอด และเลขอื่นแล้ว · กรอบหยาบของตัววาด (y−91…−64) ดันเลขขึ้นซ้ำจนเกินเพดาน
      paintNumbers(ctx, numbers, now, CALM, NO_MOBS);
      this.drawShieldNumbers(ctx, now);
    }
    if (local && this.archer.has(local.id) && local.life.kind === "alive") {
      PathFX.echoCaption(ctx,local,rigCalm);
      this.mark.label(ctx,this.monsters,now,rigCalm,this.labelZoom,NAME_FONT,local,displaySettings.on("damageNumbers"));
      const numbers = displaySettings.on("damageNumbers");
      const fire = this.ember.caption(ctx, now, rigCalm, local, NAME_FONT, numbers);
      const dew = this.dew.caption(ctx, now, rigCalm, local, NAME_FONT, numbers, lowered.size>0);
      this.pulse.draw(ctx,now,rigCalm,local,NAME_FONT,numbers,Math.max(lowered.size ? 84 : 24,fire ?? 0,dew ?? 0));
    }
    this.drawDodges(ctx, now);
    this.drawPickups(ctx, now);
  }

  // ---------- ชั้นท่าพุ่ง V82 (ลูกทีม ง รอบ 11) ----------

  /**
   * เส้นลมและฝุ่นออกตัวของ Codex (codex/dash-v82/paint-dash.mjs คัดไบต์ตรง) ของทุกคนที่กำลังพุ่ง
   * เวลา t นับจาก fx.startAt (ฉากคิดจาก dashUntil − DASH.durationMs) · ภาพเกินเวลาหรือทางสั้นกว่า 2 จุดไม่วาด (ตัววาดเช็กเอง)
   * ลดเอฟเฟกต์อ่านจากเครื่องทุกเฟรม (prefers-reduced-motion) เปลี่ยนได้ทันทีไม่ต้องโหลดหน้าใหม่
   */
  private drawDashes(ctx: CanvasRenderingContext2D, view: Phaser.Geom.Rectangle, now: number): void {
    if (this.dashFx.size === 0) return;
    const calm = REDUCED_MOTION ? REDUCED_MOTION.matches : CALM;
    const t0 = performance.now();
    let drawn = 0;
    for (const [id, fx] of this.dashFx) {
      const t = now - fx.startAt / 1000;
      if (!(t > 0 && t < DASH_FX_S) || fx.path.length < 2) continue;
      // นอกกล้อง (เผื่อฝุ่นและริบบิ้นราว 120 px) ไม่ต้องวาด
      const end = fx.path[fx.path.length - 1]!;
      const start = fx.path[0]!;
      const pad = 120;
      const left = Math.min(start.x, end.x) - pad;
      const right = Math.max(start.x, end.x) + pad;
      const top = Math.min(start.y, end.y) - pad;
      const bottom = Math.max(start.y, end.y) + pad;
      if (right < view.x || left > view.right || bottom < view.y || top > view.bottom) continue;
      paintDash(ctx, t, { path: fx.path, moveS: fx.moveS, town: fx.town }, calm);
      drawn++;
      this.dashLog.painted(id, now, t, fx, calm);
    }
    if (drawn > 0) this.dashLog.cost(drawn, performance.now() - t0);
  }

  private survey: SurveyMark | undefined;
  setSurvey(mark: SurveyMark | undefined): void {
    this.survey = mark;
  }

  /** โคนและความสูงของที่จุดสำรวจ · ภาพแมพยังไม่มา = ที่จุดยืน */
  private surveySpot(): { x: number; y: number; height: number } | undefined {
    const p = this.survey?.point;
    return p && (this.props?.art?.surveySpot(p.id) ?? { x: p.x, y: p.y, height: 0 });
  }

  /** (G10.87) ไอคอนหรือแถบเวลาเหนือของ ขนาดคงที่บนจอ · ป้ายชื่อและข้อความเหนือหัวหลบให้ */
  private drawSurveyMark(ctx: CanvasRenderingContext2D, view: Phaser.Geom.Rectangle, now: number): void {
    const mark = this.survey;
    const at = this.surveySpot();
    if (!mark || !at || at.x < view.x - 40 || at.x > view.right + 40 || at.y < view.y - 40 || at.y - at.height > view.bottom + 40) return;
    const z = this.plateZoom;
    const b = surveyMarkBox(mark);
    const box = (x: number, y: number) => ({ left: toDemo(x + b.left / z), right: toDemo(x + b.right / z), top: toDemo(y + b.top / z), bottom: toDemo(y + b.bottom / z) });
    const off = clearOf(box(at.x, at.y - at.height), this.numberHud());
    const x = at.x + off.dx * UNIT;
    const top = at.y - at.height + off.dy * UNIT;
    ctx.save();
    ctx.scale(1 / UNIT, 1 / UNIT);
    atScreenSize(ctx, x, top, z, () => {
      ctx.translate(x, top);
      paintSurveyMark(ctx, mark, now, REDUCED_MOTION?.matches ?? CALM);
    });
    ctx.restore();
    this.townTagBounds.push(box(x, top));
  }

  private huntRing: HuntRing | undefined;
  setHuntRing(ring: HuntRing | undefined): void {
    this.huntRing = ring;
  }

  setWalkMarkers(list: readonly WalkMarkerView[]): void {
    this.walkMarkers = list;
  }

  /**
   * แสงจุดคลิกเดินของ Codex (codex/walk-marker-v96/paint-walk-marker.mjs คัดไบต์ตรง) · t นับจาก startAt ของแต่ละจุด
   * นอกกล้อง (ขอบวาด manifest [−74, −74, 74, 60]) ไม่วาด · ลดเอฟเฟกต์อ่านจากเครื่องทุกเฟรมเหมือนท่าพุ่ง
   */
  private drawWalkMarkers(ctx: CanvasRenderingContext2D, view: Phaser.Geom.Rectangle, now: number): void {
    const list = this.walkMarkers;
    if (list.length === 0) return;
    const calm = REDUCED_MOTION ? REDUCED_MOTION.matches : CALM;
    const [left, top, right, bottom] = WALK_MARKER.bounds;
    for (const m of list) {
      const t = now - m.startAt / 1000;
      if (!(t >= 0 && t < WALK_FX_S)) continue;
      if (m.x + right < view.x || m.x + left > view.right || m.y + bottom < view.y || m.y + top > view.bottom) continue;
      paintWalkMarker(ctx, t, m, calm);
      this.walkLog.painted(m, t, calm);
    }
  }

  /** (ไว้ตรวจ) แสงจุดคลิกเดินที่วาดไป · reset = เริ่มนับใหม่ */
  walkLayerDebug(reset = false): WalkLayerReport {
    const report = this.walkLog.report(REDUCED_MOTION ? REDUCED_MOTION.matches : CALM);
    if (reset) this.walkLog.reset();
    return report;
  }

  /** (ไว้ตรวจ) ภาพท่าพุ่งที่วาดไป และเวลาที่ชั้นนี้ใช้ต่อเฟรม · reset = เริ่มนับใหม่ */
  dashLayerDebug(reset = false): DashLayerReport {
    const report = this.dashLog.report(REDUCED_MOTION ? REDUCED_MOTION.matches : CALM);
    if (reset) this.dashLog.reset();
    return report;
  }

  /** (ไว้วัดเวลาเท่านั้น ใช้จาก __upclass ตอนพัฒนา) ใส่ภาพท่าพุ่งปลอมที่ไม่ใช่ผู้เล่นจริง · [] = ล้าง */
  debugDashes(list: ReadonlyArray<{ id: string; fx: DashFx }>): void {
    for (const id of [...this.dashFx.keys()]) if (id.startsWith("debug-dash-")) this.dashFx.delete(id);
    for (const { id, fx } of list) this.dashFx.set(`debug-dash-${id}`, fx);
  }

  /**
   * ป้ายลอยในเมือง (13 ธ.ค.): เฉพาะ NPC ของเซิร์ฟเวอร์ที่คุย/เปิดได้ และทางออกที่เปิดแล้ว (logic/town-markers.ts)
   * ตำแหน่งป้ายจาก manifest ของ Codex · ตัวที่อยู่ในระยะกดแสดงปุ่ม E
   */
  private drawTownTags(ctx: CanvasRenderingContext2D, view: Phaser.Geom.Rectangle, now: number): void {
    this.townTagBounds.length = 0;
    this.questMarkHits=[];
    this.plateTops.clear();
    this.bannerHidden = [];
    const banner = this.bannerBox();
    const markers = this.props?.art?.markers ?? [];
    if (!this.layout) return;
    const npcs = [...this.npcs];
    const tags = shownMarkers(
      markers,
      npcs.map((n) => n.init),
      this.layout.links ?? [],
    );
    if (tags.length === 0) return;
    ctx.save();
    ctx.scale(1 / UNIT, 1 / UNIT);
    for (const t of tags) {
      if (this.layout.id === "town-01" && t.linkId === "meadow-gate") continue;
      if (t.npcId) {
        // (แชมป์ G10.60) เก็บก่อนตัดตามขอบจอ: ป้ายชื่อมีอยู่แม้ตอนนี้อยู่นอกจอหรือหลบธงจบบทสอน
        const z = this.plateZoom;
        const marked = this.questMarkSpecs.some(mark=>mark.npcId===t.npcId);
        this.plateTops.set(t.npcId, t.y + (marked ? questMarkCenter(0) - QUEST_MARK_HIT.h / 2 : -21) / z);
      }
      if (t.x < view.x - 240 || t.x > view.right + 240 || t.y < view.y - 40 || t.y > view.bottom + 40) continue;
      const npc = t.npcId ? npcs.find((n) => n.init.id === t.npcId) : undefined;
      const mark = this.questMarkSpecs.find(mark=>mark.npcId===t.npcId)?.kind;
      const tag = t.npcId ? { ...t, label: townTagText(plateLabel(t.npcId, t.label), this.labelZoom, !!npc?.inRange) } : t;
      const z = this.plateZoom; // ขนาดป้าย · ตำแหน่งบนจอใช้ labelZoom
      if (banner) {
        // (G10.50) ธงจบบทสอนอยู่บนสุด: ป้าย เครื่องหมายเควส และปุ่ม E ที่แตะกรอบธงหลบไปจนธงหาย
        const box = townTagBox({ x: (t.x - view.x) * this.labelZoom, y: (t.y - view.y) * this.labelZoom }, townTagWidth(ctx, tag.label), !!npc?.inRange, !!mark);
        if (underFlag(box, banner)) {
          this.bannerHidden.push(t.npcId ?? t.linkId ?? tag.label);
          continue;
        }
      }
      atScreenSize(ctx, t.x, t.y, z, () => {
        const width = drawTownTag(ctx, tag, !!npc?.inRange, now, touchMode() ? "" : "E", mark, REDUCED_MOTION?.matches ?? CALM);
        if (!npc) return;
        // Keep the clickable NPC tag and quest marker anchored. Lift overlapping player bars.
        const reserve = (left: number, top: number, right: number, bottom: number) => {
          this.townTagBounds.push({
            left: toDemo(t.x + left / z), right: toDemo(t.x + right / z),
            top: toDemo(t.y + top / z), bottom: toDemo(t.y + bottom / z),
          });
        };
        reserve(-width / 2, -21, width / 2 + (npc.inRange ? 40 : 0), 21);
        if (mark) reserve(-QUEST_MARK_HIT.w/2, questMarkCenter(0) - QUEST_MARK_HIT.h/2, QUEST_MARK_HIT.w/2, questMarkCenter(0) + QUEST_MARK_HIT.h/2);
      });
      if (mark && t.npcId) {
        const c = questMarkCenter(t.y);
        this.questMarkHits.push({npcId:t.npcId,x:t.x,y:t.y+(c-t.y)/z,hw:QUEST_MARK_HIT.w/2/z,hh:QUEST_MARK_HIT.h/2/z});
      }
    }
    ctx.restore();
  }

  /** (แชมป์ G10.19) เครื่องหมายเควสเหนือป้าย NPC */
  setQuestMark(mark: { npcId: string; kind: QuestMarkKind } | undefined): void {
    this.setQuestMarks(mark?[mark]:[]);
  }

  setQuestMarks(marks:readonly {npcId:string;kind:QuestMarkKind}[]):void {
    this.questMarkSpecs=marks;
    if(!marks.length)this.questMarkHits=[];
  }

  /** (แชมป์ G10.60) ขอบบนของป้ายชื่อ NPC รวม ! / ? ในพิกัดโลก · undefined = NPC นี้ไม่มีป้ายในฉากนี้ */
  npcPlateTop(npcId: string): number | undefined {
    return this.plateTops.get(npcId);
  }

  questMarkAt(p: { x: number; y: number }): string | undefined {
    return this.questMarkHits.find(h=>this.questMarkSpecs.some(m=>m.npcId===h.npcId)&&Math.abs(p.x-h.x)<=h.hw&&Math.abs(p.y-h.y)<=h.hh)?.npcId;
  }

  surveyMarkAt(p:{x:number;y:number}):boolean {
    const at=this.surveySpot();
    return !!at&&Math.abs(p.x-at.x)<=65&&p.y>=at.y-at.height-65&&p.y<=at.y+20;
  }

  /**
   * (G16.8) ชั้นพื้นของโครง V99g (พิกเซลโลก หลังพื้นและท่าพุ่ง ก่อนตัวละคร · review.mjs drawArea)
   * คลื่นดาบกวาดกับรอยร้าวตรึงที่จุดโดน · วงเวทหมุนที่เท้าคนร่ายตั้งแต่เริ่มท่า · คนที่อยู่ไกลกล้องข้าม
   */
  private drawRigGround(ctx: CanvasRenderingContext2D, view: Phaser.Geom.Rectangle, now: number, calm: boolean, art: RigArt): void {
    let saved = false;
    for (const p of this.players.values()) {
      if (!p.rig.busyGround) continue;
      const pad = 420;
      if (p.wx < view.x - pad || p.wx > view.right + pad || p.wy < view.y - pad || p.wy > view.bottom + pad) continue;
      if (!saved) {
        ctx.save();
        ctx.scale(1 / UNIT, 1 / UNIT);
        saved = true;
      }
      p.rig.paintGround(ctx, p, now, calm, art);
    }
    if (saved) ctx.restore();
  }

  private groundAction(p: WarriorView | undefined, now: number): unknown {
    const a = p?.action;
    if (!p || !a) return null;
    return { kind: "sweep", contacted: a.contacted, t: poseTime(a, now), spec: a.timeline, angle: a.angle };
  }

  /** เหตุการณ์ตามเวลาท่า: เสียงเหวี่ยง และคลื่นดาบกวาดตอนถึงจังหวะโดน */
  private emitActionEffects(now: number): void {
    for (const p of this.players.values()) {
      const a = p.action;
      if (!a || now < a.startAt) continue;
      // (G5.19) สกิล R T G B Y: เสียงและจังหวะโดนตามเวลาท่าของ Codex (ไม่มีคลื่นดาบกวาด)
      if (KNIFE_MOVES.has(a.move.moveId)) {
        const ms = (now-a.startAt)*1000;
        if(a.move.moveId===DAGGERS.night.id || a.move.moveId===DAGGERS.maze.id){
          let count=this.nightCues.get(a)??0;
          const previous=count;
          while(count<a.move.beats.length && ms>=a.move.beats[count]!.atMs-38)count++;
          if(count>previous){
            this.nightCues.set(a,count);
            a.swung=true;
            a.contacted=true;
            if(this.hears(p)){
              if(count===a.move.beats.length)this.sweepCue(p,"sweep");
              else this.cue("basic",(count-1)%2,false,"",p);
            }
          }
          continue;
        }
        if (!a.swung && ms >= a.move.beats[0]!.atMs - 38) {
          a.swung = true;
          if (this.hears(p)) this.cue("basic", 0, false, "", p);
        }
        if (!a.contacted && a.move.beats[1] && ms >= a.move.beats[1].atMs - 38) {
          a.contacted = true;
          if (this.hears(p)) this.sweepCue(p,"sweep");
        }
        continue;
      }
      const run = p.rig.run;
      if (RIG_ON && run && run.def.moveId === a.move.moveId && Math.abs(run.cast.start - a.startAt) < 1e-6) {
        this.stepStrike(p, a, run, now);
        continue;
      }
      const t = poseTime(a, now);
      if (!a.swung && t >= a.timeline.activeFrom) {
        a.swung = true;
        if (a.kind === "basic" && this.hears(p)) this.cue("basic", a.combo, false, "", p);
      }
      if (!a.contacted && t >= a.timeline.contact) {
        a.contacted = true;
        if (a.kind !== "skill") continue;
        if (RIG_ON) {
          // (G16.8) คลื่นและรอยร้าว V99g ในพัดเดียวกับที่เซิร์ฟเวอร์ตรวจโดน: ที่ตัวคนร่าย ณ จังหวะโดน มุมของท่า ระยะ reach กว้าง spread
          const reach = a.move.beats[0]?.reach ?? 150;
          p.rig.release(a, { x: p.wx, y: p.wy, angle: a.angle, radius: reach, spread: a.move.spread ?? Math.PI / 2 }, p.rigBits, now);
          if (this.hears(p)) this.sweepCue(p, "sweep");
          continue;
        }
        const f = p.frame(now);
        const tip = f.type === "attack" ? p.blade(f.index).tip : [p.x, p.y - 40];
        const beat = a.move.beats[0];
        this.effects.push({
          type: "slash",
          kind: "sweep",
          index: 0,
          actionId: a.id,
          time: now,
          x: p.x,
          y: p.y,
          angle: a.angle,
          radius: toDemo(beat?.reach ?? 150),
          degrees: ((a.move.spread ?? Math.PI / 2) * 180) / Math.PI,
          bladeTip: tip,
          facing: a.facing,
        });
        if (this.hears(p)) this.sweepCue(p, "sweep");
      }
    }
  }

  private shadow(ctx: CanvasRenderingContext2D, img: WorldImages, x: number, y: number, w: number, h: number, alpha = 1): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img.shadow, x - w / 2, y - h / 2, w, h);
    ctx.restore();
  }

  private readonly rangedWalk = { x: Number.NaN, y: Number.NaN, walked: 0 };

  /** (G16.49) เสียงเท้าของเราเองตอนเป็นนักธนูหรือนักเวท (เดิมมีแค่นักรบ): นับระยะเดินจริง ก้าวละครึ่งรอบ */
  private rangedSteps(p: WarriorView): void {
    const w = this.rangedWalk;
    const d = Math.hypot(p.wx - w.x, p.wy - w.y);
    w.x = p.wx;
    w.y = p.wy;
    if (!(d < RANGED_JUMP_PX) || p.life.kind !== "alive" || !p.walkIntent || !p.moving) {
      p.lastFoot = -1;
      return;
    }
    w.walked += d;
    const foot = Math.floor(w.walked / RANGED_HALF_STRIDE) % 2;
    if (foot !== p.lastFoot) this.cue("step", foot);
    p.lastFoot = foot;
  }

  /** (G18.86) นับต่อเฟรม: ตัวที่วาด ตัวที่ข้ามการวาด (สถานะยังเดิน) ป้ายที่ข้าม · ให้เทสต์และหน้าตรวจอ่าน */
  readonly playerPaint = { frame: 0, painted: 0, skipped: 0, platesSkipped: 0 };
  /** (G18.86) ข้ามการวาดผู้เล่นและป้ายนอกกล้องไหม · ?cull=0 ปิด (ไว้วัดเวลาก่อน/หลังในหน้าเดียวกัน) */
  cullPlayers = typeof location === "undefined" || new URLSearchParams(location.search).get("cull") !== "0";

  /**
   * (G18.86) ผู้เล่นที่กรอบภาพทั้งหมดไม่แตะกล้อง (ตัวเราวาดเสมอ · ช่วงแสงเลเวลอัปและสกิลที่วาดกับตัวยังเล่นอยู่วาดเสมอ)
   * ตัวที่ข้ามยังเรียก drawWarrior กับ canvas เปล่า: รอบเดิน ท่า เวลาโดนตี ท่าธนู/เวทเดินเหมือนวาดจริง
   */
  private playersOutside(view: ViewRect, now: number): Set<WarriorView> {
    const out = new Set<WarriorView>();
    if (this.cullPlayers) for (const p of this.players.values()) {
      const reach = reachOf({ self: p.isSelf, levelUpAge: now - p.levelUpAt + SKY_START, strike: p.rig.strikeLive(now) });
      if (outsideView(p.x, p.y, reach, view)) out.add(p);
    }
    const stats = this.playerPaint;
    stats.frame++;
    stats.skipped = out.size;
    stats.painted = this.players.size - out.size;
    stats.platesSkipped = 0;
    return out;
  }

  private drawWarrior(ctx: CanvasRenderingContext2D, img: WorldImages, p: WarriorView, now: number, calm: boolean): void {
    this.drawLevelUp(ctx, p, now, false);
    const classFx = this.classFx.get(p.id);
    if (classFx && !isNullCanvas(ctx)) paintClassChange(ctx, p.x, p.y, classFx, false, CALM);
    if (assassin.has(p)) {
      assassin.paint(ctx,p,now,calm);
      if (p.isSelf) this.rangedSteps(p);
      return;
    }
    if (this.isRanged(p.id)) {
      ctx.save();
      if (p.disconnected) ctx.globalAlpha *= .4;
      (this.archer.has(p.id) ? this.archer : this.mage).draw(ctx, img, p, now, calm, this.monsters);
      ctx.restore();
      if (p.isSelf) this.rangedSteps(p);
      return;
    }
    const frame = p.frame(now);
    ctx.save();
    if (p.disconnected) ctx.globalAlpha = 0.4;
    // (G18.93) filter สีของตัว (ล้ม เลือดหมด สะดุ้ง) ผ่านแผ่นรองแผ่นเดียว (filter-plate.ts): ไม่ตั้ง ctx.filter ครอบชิ้นหลายร้อยชิ้น
    //   กรอบแผ่น = ระยะเอื้อมของตัว (player-reach BODY_REACH รอบเท้า) · สกิลที่วาดกับตัวยังเล่น = ทั้งแคนวาส (ไม่ตัดแสงที่เอื้อมไกล)
    const reach = reachOf({ self: false, levelUpAge: now - p.levelUpAt + SKY_START, strike: p.rig.strikeLive(now) });
    const box = (x: number, y: number): LocalBox | undefined =>
      reach && { left: x - reach.side, right: x + reach.side, top: y - reach.up, bottom: y + reach.down };
    const tilt = lifeTilt(p.life);
    if (tilt !== null) {
      // ท่าล้ม-ลุกชั่วคราว: เอียงภาพยืนที่อนุมัติแล้วรอบเท้า (ยังไม่มีภาพล้ม/ลุกของ Warrior · ขอ Codex แล้วใน v63 ข้อ P1)
      let filter: string | undefined;
      if (p.life.kind === "down") {
        ctx.globalAlpha *= 1 - 0.35 * tilt;
        filter = `grayscale(${0.8 * tilt})`;
      }
      ctx.translate(p.x, p.y);
      ctx.rotate(-p.facing * tilt * LIE_ANGLE);
      drawFiltered(ctx, filter, box(0, 0), (c) => p.draw(c, img, { type: "idle" }, now, 0, 0, calm));
      ctx.restore();
      return;
    }
    let filter: string | undefined;
    if (p.hp <= 0) {
      // ฉากยังไม่ส่งท่าล้ม (setLifePose): จางและเป็นสีเทาไว้ก่อน
      ctx.globalAlpha *= 0.45;
      filter = "grayscale(1)";
    }
    const hurt = p.hurt;
    const hurtAge = hurt ? now - hurt.time : Number.POSITIVE_INFINITY;
    if (hurt && hurtAge < 0.205 && p.hp > 0) {
      // สะดุ้งตอนโดน (เดโม renderSlimeScene)
      const bend = Math.sin(Math.PI * Math.min(1, hurtAge / 0.205));
      const nudge = bend * (CALM ? 2 : p.moving ? 5 : 10);
      const dx = Math.cos(hurt.angle);
      const dy = Math.sin(hurt.angle);
      ctx.translate(p.x + dx * nudge, p.y + dy * nudge);
      ctx.rotate(dx * bend * (CALM ? 0.045 : 0.145));
      if (!CALM) filter = hurtAge < 0.038 ? "brightness(1.56)" : `sepia(${0.48 * bend}) saturate(1.6) hue-rotate(329deg)`;
      drawFiltered(ctx, filter, box(0, 0), (c) => p.draw(c, img, frame, now, 0, 0, calm));
    } else {
      drawFiltered(ctx, filter, box(p.x, p.y), (c) => p.draw(c, img, frame, now, p.x, p.y, calm));
    }
    ctx.restore();
    if (hurt && hurtAge > 1) p.hurt = undefined;
    // เสียงเท้าของเราเอง ตอนวิ่ง
    if (p.isSelf) {
      const foot = RIG_ON ? p.rig.foot : frame.type === "run" ? Math.floor((frame.index / 8) * 2) : -1;
      if (foot !== -1 && foot !== p.lastFoot) this.cue("step", foot);
      p.lastFoot = foot;
    }
  }

  private drawBladeFront(ctx: CanvasRenderingContext2D, p: WarriorView, now: number): void {
    const a = p.action;
    if (!a || now < a.startAt) return;
    const wide = a.kind === "skill";
    const last = p.samples.at(-1);
    if (last) paintBladeEdge(ctx, last, wide, CALM);
    if (a.kind === "basic") paintBasicGlint(ctx, p.samples, now, a.combo === 2, CALM);
    const t = poseTime(a, now);
    const f = p.frame(now);
    if (wide && t < a.timeline.activeFrom && f.type === "attack") paintCharge(ctx, p.blade(f.index), t / a.timeline.activeFrom, now, CALM);
  }

  private drawLevelUp(ctx: CanvasRenderingContext2D, p: WarriorView, now: number, front: boolean): void {
    // เดโมนับเวลาจากมอนตาย ฟ้าเริ่มที่ SKY_START เราเริ่มนับเมื่อเซิร์ฟเวอร์ยืนยันเลเวลอัป
    const t = now - p.levelUpAt + SKY_START;
    if (t > 1.5) return;
    // (G18.92) ผู้เล่นนอกจอ (canvas เปล่า): ตัววาดชุด loot ผูกกับ canvas ของโลก จะวาดลงจอจริงผิดที่ · แสงนี้ไม่มีสถานะ ข้ามได้ทั้งหมด
    if (isNullCanvas(ctx)) return;
    const { glow, star, poly, label } = this.loot;
    paintAscension(ctx, { x: p.x, y: p.y }, t, front, CALM, { glow, star, poly, label });
  }

  private drawWarnings(ctx: CanvasRenderingContext2D): void {
    for (const w of this.warnings) {
      if (w.landedAt !== null) continue;
      const actor = w.actorId ? this.monsters.get(w.actorId) : undefined;
      if (actor && !actor.alive) continue; // มอนตายระหว่างเตือน ท่าถูกยกเลิก
      const area = w.area;
      if(actor instanceof GeodeView || actor instanceof CobraView || actor instanceof MarshalView || actor instanceof BellView || actor instanceof BastionView || actor instanceof TwinpineView || actor instanceof GlasswingView || actor instanceof DewView || actor instanceof BoarView || actor instanceof OakView || actor instanceof QueenView || (area.shape==="circle"&&area.queen))continue;
      if(actor instanceof GuardianView)continue;
      if (area.shape === "circle" && w.hostile) {
        const scene = { start: 0, land: 1, landing: { x: toDemo(area.x), y: toDemo(area.y) }, radius: toDemo(area.radius) };
        paintSlamWarning(ctx, Math.min(0.999, w.progress), scene, CALM);
      } else {
        // วงชนิดอื่นยังไม่มีแบบของ Codex: เส้นประบาง ๆ (บอสมีพื้นแดง)
        paintAreaWarning(ctx, area, { hostile: w.hostile, progress: w.progress });
      }
    }
  }

  private drawImpact(ctx: CanvasRenderingContext2D, w: WarningView, now: number): void {
    if (w.landedAt === null || w.area.shape !== "circle" || !w.hostile) return;
    const actor = w.actorId ? this.monsters.get(w.actorId) : undefined;
    if (actor instanceof GeodeView || actor instanceof CobraView || actor instanceof MarshalView || actor instanceof BellView || actor instanceof BastionView || actor instanceof TwinpineView || actor instanceof GlasswingView || actor instanceof DewView || actor instanceof BoarView || actor instanceof OakView || actor instanceof QueenView || w.area.queen || actor instanceof GuardianView || (actor && actor.deadAt !== null && actor.deadAt < w.landedAt)) return;
    const scene = { land: w.landedAt, landing: { x: toDemo(w.area.x), y: toDemo(w.area.y) }, radius: toDemo(w.area.radius) };
    paintSlamImpact(ctx, now, scene, CALM);
  }

  /**
   * ของบนพื้น: เงาและวงแสงบนพื้น (ของทั่วไปตามเอกสาร 36)
   * (G7.74) แสงตามเกรด: ธรรมดาเท่าเดิม เขียวสว่างขึ้น ฟ้า/ม่วงมีลำแสงพุ่งตอนแตะพื้น (drop-glow.ts) · ลดเอฟเฟกต์อ่านทุกเฟรม
   */
  private drawDropsGround(ctx: CanvasRenderingContext2D, now: number): void {
    const glow = this.dropGlow;
    const calm = REDUCED_MOTION ? REDUCED_MOTION.matches : CALM;
    for (const d of this.drops.values()) {
      const x = toDemo(d.wx);
      const y = toDemo(d.wy);
      const age = now - d.bornAt;
      const u = Math.min(1, age / 0.58);
      ctx.save();
      ctx.globalAlpha = d.claim === "other" ? 0.5 : 1;
      const k = DROP_ART_SCALE;
      glow.spot(ctx, "#213331", x, y, 30 * k, 9 * k, 0.81);
      glow.ground(ctx, d.tier, x, y, k, u, age, now, calm);
      ellipse(ctx, x, y, 18 * k, 8 * k, d.inRange ? "#ebfeff" : "#90edfbbb", 1.2);
      ctx.restore();
    }
  }

  // Draw two complete passes: a later drop's caption must never cover an earlier icon.
  private drawDropForeground(ctx: CanvasRenderingContext2D, now: number): void {
    this.drawDropsLabels(ctx);
    this.drawDropIcons(ctx, now);
  }

  /** ไอคอนของตก ลอยเด้งเบา ๆ วาดทับตัวละครแบบเดโม จะได้ไม่ถูกตัวละครบัง */
  private drawDropIcons(ctx: CanvasRenderingContext2D, now: number): void {
    const calm = REDUCED_MOTION ? REDUCED_MOTION.matches : CALM;
    for (const d of this.drops.values()) {
      const age = now - d.bornAt;
      const u = Math.min(1, age / 0.58);
      const settle = Math.max(0, age - 0.58);
      const bounce = 4 * u * (1 - u) * 60 + Math.abs(Math.sin(settle * 15)) * 11 * Math.exp(-settle * 7);
      ctx.save();
      ctx.globalAlpha = (d.claim === "other" ? 0.5 : 1) * dropFade(d.left, calm);
      const k = DROP_ART_SCALE;
      const ix = toDemo(d.wx);
      const iy = toDemo(d.wy) - (20 + bounce) * k;
      // (G7.74) แสงรอบไอคอนตามเกรด ตามไอคอนทั้งตอนลอยตกและตอนวาง (ธรรมดาไม่มี เหมือนเดิม)
      this.dropGlow.halo(ctx, d.tier, ix, iy, k, now, calm);
      this.drawItemIcon(ctx, d.itemTypeId, ix, iy, (0.8 + 0.2 * u) * k);
      ctx.restore();
    }
  }

  private drawDropsLabels(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const d of this.drops.values()) {
      if (!d.inRange && d.claim === "other") continue;
      const x = toDemo(d.wx);
      const y = toDemo(d.wy);
      const text = itemLabel(d.itemTypeId, d.qty);
      const ly = y + DROP_LABEL.below;
      atScreenSize(ctx, x, ly, this.labelZoom, () => {
        const { size, height, pad } = DROP_LABEL;
        ctx.font = `600 ${size}px ${NAME_FONT}`;
        const width = ctx.measureText(text).width + pad * 2;
        ctx.beginPath();
        ctx.roundRect(x - width / 2, ly - height / 2, width, height, height / 2);
        ctx.fillStyle = "rgba(0,0,0,0.48)";
        ctx.fill();
        ctx.strokeStyle = d.inRange ? "#aff7ff80" : "#fff2ce44";
        ctx.lineWidth = 1 / UNIT;
        ctx.stroke();
        v34Text(ctx, text, x, ly, size, 1.6 / UNIT, d.inRange ? "#d1fbff" : "#fffaf0");
      });
    }
    ctx.restore();
  }

  private drawItemIcon(ctx: CanvasRenderingContext2D, itemTypeId: string, x: number, y: number, s: number): void {
    if (itemTypeId === ITEM.coin) {
      // เหรียญใช้ไอคอนเงินของ HUD (icons.png ช่อง 9) ยังไม่มีภาพเหรียญตกพื้นโดยเฉพาะ
      const img = this.img;
      if (!img) return;
      const [sx, sy, w, h] = iconRect(ICON_COIN);
      const size = 30 * s;
      ctx.drawImage(img.icons, sx, sy, w, h, x - size / 2, y - size / 2, size, size);
      return;
    }
    if (this.drawDropArt(ctx, itemTypeId, x, y, s)) return;
    // ภาพยังโหลดไม่เสร็จ (หรือไม่มีภาพ): ไอคอนวุ้นจาก loot.mjs (ไอคอน 0)
    this.loot.icon(0, x, y, s);
  }

  /**
   * (ลูกทีม ค รอบ 12) ของตกที่มีภาพ V93 (ตอนนี้เยลลี่ png/jelly.png): ตัวภาพสูงเท่าวุ้นที่วาดเดิม (DROP_ICON_HEIGHT × s ≈ 27 หน่วยเดโม ที่กล้องเริ่มต้น)
   * เงาและจังหวะเด้งยังมาจาก drawDrops เหมือนเดิม · คืน false ระหว่างที่ภาพยังโหลดไม่เสร็จ ให้ใช้ตัววาดเดิมไปก่อน
   */
  private drawDropArt(ctx: CanvasRenderingContext2D, itemTypeId: string, x: number, y: number, s: number): boolean {
    const art = itemWorldArt(itemTypeId);
    if (!art) return false;
    let im = DROP_ART.get(itemTypeId);
    if (!im) {
      im = new Image();
      im.decoding = "async";
      im.src = art.url;
      DROP_ART.set(itemTypeId, im);
    }
    if (!im.complete || im.naturalWidth === 0) return false;
    const box = (DROP_ICON_HEIGHT * s) / art.content;
    ctx.drawImage(im, x - box / 2, y - box / 2, box, box);
    return true;
  }

  /**
   * (G6.10) เลขโล่ (เทา ซ้ายของเลข HP) และป้ายโบนัส +N% (ทอง ขวาบน) · ข้อความล้วน ลอยขึ้นแล้วจางใน 0.75 วินาทีเท่าเลขของ Codex
   * ค่าทั้งหมดมาจาก HitEvent (absorbed bonusPct) ไม่คำนวณเอง
   */
  private drawShieldNumbers(ctx: CanvasRenderingContext2D, now: number): void {
    const life = 0.75;
    this.shieldNumbers = this.shieldNumbers.filter((n) => now - n.time < life);
    this.bonusTags = this.bonusTags.filter((n) => now - n.time < life);
    if (this.shieldNumbers.length === 0 && this.bonusTags.length === 0) return;
    const rise = (t: number) => {
      const u = Math.min(1, Math.max(0, t / life));
      return { u, dy: 39 * (u * u * (3 - 2 * u)), alpha: 1 - Math.min(1, Math.max(0, (u - 0.42) / 0.58)) };
    };
    ctx.save();
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#302438";
    for (const n of this.shieldNumbers) {
      const { dy, alpha } = rise(now - n.time);
      ctx.globalAlpha = alpha;
      if (n.roots) {
        const text = "โล่ −"+n.amount;
        ctx.font = "700 17px "+NAME_FONT;
        ctx.fillStyle="#c0ff86"; ctx.lineWidth=4.5;
        ctx.strokeText(text,n.x,n.y-86-dy);
        ctx.fillText(text,n.x,n.y-86-dy);
        continue;
      }
      ctx.font = '700 24px "Warrior Combat", sans-serif';
      ctx.lineWidth = 4.2;
      ctx.fillStyle = "#d4d6da";
      const x = n.x - 26;
      const y = n.y - 86 - dy;
      ctx.strokeText(String(n.amount), x, y);
      ctx.fillText(String(n.amount), x, y);
    }
    for (const n of this.bonusTags) {
      const { dy, alpha } = rise(now - n.time);
      ctx.globalAlpha = alpha;
      ctx.font = '700 18px "Warrior Combat", sans-serif';
      ctx.lineWidth = 4;
      ctx.fillStyle = "#ffe293";
      const x = n.x + 58;
      const y = n.y - 112 - dy;
      ctx.strokeText(`+${n.pct}%`, x, y);
      ctx.fillText(`+${n.pct}%`, x, y);
    }
    ctx.restore();
  }

  /**
   * คำว่าหลบ (G15.16 แบบ A): ภาพ dodge-th 96 × 40 พิกเซลจอ กึ่งกลางเหนือขอบบนป้ายชื่อที่ยกหนีกันแล้ว 28 พิกเซล
   * ลอยขึ้นแล้วจางใน 0.75 วินาทีเหมือนเดิม · คงขนาดบนจอด้วย atScreenSize ไม่ขึ้นกับขนาด HUD
   * สวิตช์ "แจ้งเตือนเมื่อหลบสำเร็จ" ปิด = ไม่วาด (ผลหลบจากเซิร์ฟเวอร์เหมือนเดิม) · ภาพยังโหลดไม่เสร็จใช้ตัวอักษรเดิม
   */
  private drawDodges(ctx: CanvasRenderingContext2D, now: number): void {
    if (this.dodges.length === 0) return;
    this.dodges = this.dodges.filter((f) => now - f.time < 0.75);
    if (!displaySettings.on("dodgeText")) return;
    const { label } = this.loot;
    const art = dodgeArt();
    const k = 1 / UNIT;
    for (const f of this.dodges) {
      const u = (now - f.time) / 0.75;
      const p = this.players.get(f.actorId);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (1 - u) / 0.45));
      // ยึดที่ขอบล่างป้ายชื่อ (-132 หน่วยป้าย ยกตามป้ายที่หนีกัน) ป้ายสูง 38 → กึ่งกลางคำอยู่เหนือขอบบน 28
      const x = p ? p.x : f.x;
      const base = p ? p.y - 132 * k - (this.plateLiftOf.get(p) ?? 0) : f.y - 96;
      const cy = (p ? base - plateHeight(p.guild) * k - DODGE_ART.gap * k : base) - 26 * u;
      atScreenSize(ctx, x, base, this.labelZoom, () => {
        if (art) ctx.drawImage(art, x - (DODGE_ART.w * k) / 2, cy - (DODGE_ART.h * k) / 2, DODGE_ART.w * k, DODGE_ART.h * k);
        else label(TH.r8.dodged, x, cy, "#caf9ff", 18);
      });
      ctx.restore();
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D, now: number): void {
    const { glow, star } = this.loot;
    this.pickups = this.pickups.filter((f) => now - f.time < 0.8);
    for (const f of this.pickups) {
      const p = this.players.get(f.actorId);
      const tx = p ? p.x : f.x;
      const ty = (p ? p.y : f.y) - 46;
      const v = Math.min(1, (now - f.time) / 0.32);
      const k = DROP_ART_SCALE;
      const fly = (q: number): [number, number] => [f.x + (tx - f.x) * q, f.y - 20 * k + (ty - f.y + 20 * k) * q - 44 * k * Math.sin(Math.PI * q)];
      const coin = f.itemTypeId === ITEM.coin;
      if (v < 1) {
        for (let j = 0; j < 12; j++) {
          const q = Math.max(0, v - j * 0.024);
          glow(...fly(q), 12 - j * 0.7, 9 - j * 0.6, coin ? "#ffdd67" : "#b3ffef", 0.75 - j * 0.06);
        }
        const [cx, cy] = fly(v);
        glow(cx, cy, 25 * k, 25 * k, coin ? "#ffdc61" : "#efffff", 0.61);
        this.drawItemIcon(ctx, f.itemTypeId, cx, cy, (1 - 0.72 * v) * k);
      } else {
        const g = Math.min(1, (now - f.time - 0.32) / 0.42);
        for (let j = 0; j < 10; j++) {
          const r = 12 + 40 * g;
          const angle = j * 2.4;
          star(tx + r * Math.cos(angle), ty + r * Math.sin(angle), 5 * (1 - g), coin ? "#ffeb91" : "#befff3");
        }
      }
    }
  }

  /**
   * ป้ายชื่อและหลอด HP เหนือหัวผู้เล่น ตามแบบ HUD V34 ของ Codex (previews/field-hud/screen.mjs ที่ 233379a):
   * "Lv. N  ชื่อ" ฟอนต์ Prompt 18 ขอบเข้ม 5 หลอด HP 103 × 9 ไล่สี #acff8b → #35b35f
   * หลอด MP 103 × 7 ไล่สี #85dfff → #388ee8 ใต้หลอด HP 2 พิกเซล (screen.mjs บรรทัด 73) · **ข้อเสนอ U8 รอเจ้าของยืนยัน**
   * วาดเฉพาะตัวเรา หลัง S2C.growth มาแล้ว (คนอื่นไม่ได้มานา) · ซ่อนป้าย AUTO ไว้ก่อน เพราะยังไม่มีระบบนั้น · ขนาดใน V34 เป็นพิกเซลจอ 1920 ใช้เป็นพิกเซลโลกตรง ๆ
   */
  private drawNameplate(ctx: CanvasRenderingContext2D, p: WarriorView, lift = 0, alpha = 1): void {
    const k = 1 / UNIT;
    const x = p.x;
    const y = p.y - lift;
    ctx.save();
    ctx.globalAlpha = (p.disconnected ? 0.5 : 1) * alpha;
    v34Text(ctx, nameplateText(p), x, y - 160 * k, 18 * k, 5 * k, PLATE_TEXT_COLOUR);
    if (p.guild) v34Text(ctx, guildTagText(p.guild), x, y - (160 + GUILD_TAG.rise) * k, GUILD_TAG.size * k, GUILD_TAG.stroke * k, GUILD_TAG.colour, GUILD_TAG.weight);
    ctx.translate(x, y);
    ctx.scale(k, k);
    if (p.maxHp > 0) {
      const hp = p.health.sample(performance.now());
      if (p.duel) {
        // (G11.128) คนดูประลอง: หลอดใหญ่และเลขเลือดที่เหลือ
        vitalMeter(ctx, -DUEL_BAR.w / 2, DUEL_BAR.y, DUEL_BAR.w, DUEL_BAR.h, hp.fill, "life", false, hp.trail, hp.flash);
        v34Text(ctx, duelHpText(p.hp, p.maxHp), 0, DUEL_BAR.y + DUEL_BAR.h / 2, DUEL_BAR.text, 4, "#ffffff");
      } else vitalMeter(ctx, -52, -145, 104, 11, hp.fill, "life", false, hp.trail, hp.flash);
    }
    const mpFrac = p.isSelf ? overheadMpFraction(this.ownMp) : undefined;
    if (mpFrac !== undefined) vitalMeter(ctx, -50, -132, 100, 7, mpFrac, "mana");
    ctx.restore();
  }

  /**
   * ป้ายชื่อทุกคน (13 ธ.ค. v71): ยืนใกล้กันแล้วป้ายไม่ทับ ตัวเราอยู่ที่เดิม คนหน้ากว่าได้ที่ก่อน คนหลังยกขึ้น (logic/nameplates.ts)
   * กรอบป้าย = ข้อความ (กว้างตามจริง) + หลอด HP 103 · บนสุดที่ -170 ล่างสุดที่ -132 (หน่วยเดโม) · มีกิลด์สูงขึ้นอีก 22 (G11.85)
   */
  private drawNameplates(ctx: CanvasRenderingContext2D, view: ViewRect): void {
    const k = 1 / UNIT;
    const list = [...this.players.values()];
    if (list.length === 0) return;
    // (G5.19) ยกป้ายหนีตัวที่กระโดดหรือชูดาบตอนร่ายสกิล (พิกเซลโลก → หน่วยเดโม)
    const now = nowS();
    const calm = REDUCED_MOTION ? REDUCED_MOTION.matches : CALM;
    const rigLift = (p: WarriorView): number => this.isRanged(p.id) ? toDemo(18) : (RIG_ON ? toDemo(p.rig.labelLift(now, calm)) : 0);
    // V80: ป้ายคงขนาดบนจอ (s = 1/ซูม) ยึดที่ขอบล่างป้าย (-132) กรอบที่ใช้หลบกันจึงสูง 38·s
    const s = 1 / this.plateZoom;
    let lifts: Map<string, number> | undefined;
    let plates: Plate[] = [];
    if (list.length > 1 || this.townTagBounds.length) {
      ctx.font = `600 ${18 * k}px ${NAME_FONT}`;
      plates = list.map((p, i) => ({
        id: String(i),
        x: p.x,
        top: p.y - 132 * k - plateHeight(p.guild) * k * s - rigLift(p),
        // (G18.92) ความกว้างข้อความเก็บไว้ต่อฟอนต์ สี ข้อความ (เหมือนป้ายมอน) · ctx.font ด้านบนคงไว้ให้สถานะ canvas หลังป้ายเหมือนเดิม
        width: this.plateWidth(ctx, p) * s,
        height: (plateHeight(p.guild) + (p.isSelf && overheadMpFraction(this.ownMp) !== undefined ? 8 : 0)) * k * s,
        depth: p.y,
        self: p.isSelf,
      }));
      lifts = stackPlates(plates, 2 * k * s, this.townTagBounds);
    }
    // (G15.16) สวิตช์ "แสดงชื่อผู้เล่น": ปิด = ไม่วาดป้าย แต่ยังคิดตำแหน่งไว้ให้คำว่าหลบลอยที่เดิม
    const show = displaySettings.on("playerNames");
    this.plateLiftOf = new Map();
    const hud = list.length > 1 ? this.labelHud() : [];
    const covered = this.platesUnderHud;
    this.platesUnderHud = new Set();
    list.forEach((p, i) => {
      // ป้ายที่ยกหนีกัน + ยกหนีท่าสกิล (G5.19) ทั้งจุดยึดและตัวป้าย
      const lift = (lifts?.get(String(i)) ?? 0) + rigLift(p);
      this.plateLiftOf.set(p, lift);
      // (G16.50) ช่วง "LEVEL UP!" ของ Codex (~1.2 วิ) ป้ายและหลอดของคนนั้นจางหลบ แล้วกลับตามที่ตัวอักษรจาง · ตำแหน่งยังคิดเหมือนเดิม
      const alpha = levelUpPlateAlpha(now - p.levelUpAt);
      // (G18.86) ป้ายที่ทั้งกรอบอยู่นอกกล้อง: ไม่วาด (ตำแหน่งและการหลบกันคิดครบเหมือนเดิม)
      const box = plates[i];
      if (box && !p.isSelf && this.cullPlayers && boxOutside({ ...box, top: box.top - lift }, PLATE_PAD * k * s, view)) {
        this.playerPaint.platesSkipped++;
        return;
      }
      // (G15.66) ป้ายคนอื่นที่ทับแถบสกิล ปุ่ม แชต แผนที่ย่อ หรือกรอบมอน: ไม่วาด
      if (box && !p.isSelf) {
        const at = { x: box.x - box.width / 2, y: box.top - lift, w: box.width, h: box.height };
        const pad = covered.has(p.id) ? LABEL_LAYOUT.gapPx * k * s : 0;
        if (hud.some((r) => boxesHit(at, r, pad))) {
          this.platesUnderHud.add(p.id);
          return;
        }
      }
      // (G11.128) ปิดป้ายชื่อไว้ก็ยังเห็นเลือดของคนที่กำลังประลอง
      if ((show || p.duel) && alpha > 0) atScreenSize(ctx, p.x, p.y - 132 * k - lift, this.plateZoom, () => this.drawNameplate(ctx, p, lift, alpha));
    });
    const r1 = (v: number): number => Math.round(v * 10) / 10;
    this.plateLifts = list.map((p, i) => {
      const lift = lifts?.get(String(i)) ?? 0;
      const b = plates[i];
      return { name: p.name, self: p.isSelf, lift: Math.round(lift), ...(b ? { box: { x: r1(b.x), top: r1(b.top - lift), width: r1(b.width), height: r1(b.height) } } : {}) };
    });
  }

  /** (G11.41) ข้อความแชตเหนือป้ายชื่อ (ป้ายชื่อปิดอยู่ก็อยู่ที่เดิม) · ไม่มีใครพูด = ไม่ทำอะไร */
  private drawSpeech(ctx: CanvasRenderingContext2D, view: ViewRect): void {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.speechAt) / 1000);
    this.speechAt = now;
    if (this.speech.size > 0) this.speech.prune(now, (id) => this.players.has(id) || !!this.adventurers?.has(id));
    if (this.speech.size === 0) {
      if (this.speechBoxes.length) this.speechBoxes = [];
      return;
    }
    const k = 1 / UNIT;
    const s = 1 / this.plateZoom;
    const fixed: PlateBounds[] = [...this.townTagBounds];
    const anchors: SpeechAnchor[] = [];
    ctx.font = `600 ${18 * k}px ${NAME_FONT}`;
    for (const [id, p] of this.players) {
      const foot = p.y - 132 * k - (this.plateLiftOf.get(p) ?? 0);
      const half = Math.max(104 * k, this.plateWidth(ctx, p)) * s / 2;
      const plate = { left: p.x - half, right: p.x + half, top: foot - plateHeight(p.guild) * k * s, bottom: foot + (p.isSelf ? 8 * k * s : 0) };
      fixed.push(plate);
      if (this.speech.get(id)) anchors.push({ id, plate, depth: p.y, self: p.isSelf });
    }
    // (G15.88) คำแนะนำของ NPC นักผจญภัย: อยู่หลังข้อความของผู้เล่นเสมอ (ผู้เล่นได้ที่ก่อน)
    for (const { f } of this.adventurers?.visible(view, nowS()) ?? []) if (this.speech.get(f.id)) anchors.push({ id: f.id, plate: this.adventurers!.plateOf(ctx, f, this.plateZoom), depth: f.view.y - 1e6, self: false });
    this.speechBoxes = paintSpeech(ctx, this.speech, anchors, {
      fixed, avoid: this.numberHud().map((r) => ({ left: r.x, right: r.x + r.w, top: r.y, bottom: r.y + r.h })), unit: k * s,
      outside: (b) => boxOutside({ x: (b.left + b.right) / 2, top: b.top, width: b.right - b.left, height: b.bottom - b.top }, 0, view),
    }, now, dt);
  }

  /** ขนาดและตำแหน่งป้ายมอน (หน่วยเดโม ก่อนย่อตามซูม) · ใช้ทั้งตอนจัดป้ายและตอนวาด */
  private monsterLabelSpec(m: SlimeView, now: number, below: boolean): { caption: string; at: number; size: number; icon: number; selected: boolean } | undefined {
    const stunned = !!m.stunLook(now);
    const selected = m.targeted && !stunned;
    const caption = monsterCaption(m.typeId, m.level);
    if (!caption) return undefined;
    // Keep BREAK, stars and bonus timer readable. A lowered bar already has a gap for its caption.
    const at = stunned ? m.y + 83 : below ? m.y + 16 : m.y - m.barOffset() - 15;
    return { caption, at, size: (selected ? 15 : 13) / UNIT, icon: (selected ? 20 : 17) / UNIT, selected };
  }

  /** ความกว้างข้อความ (หน่วยเดโม) วัดครั้งเดียวต่อฟอนต์ (น้ำหนัก ขนาด ตระกูล) สี และข้อความ · วัดใหม่หลังฟอนต์เว็บโหลดเสร็จ */
  private labelWidth(ctx: CanvasRenderingContext2D, text: string, size: number, colour = ""): number {
    return this.labelWidths.width(ctx, plateFont(size), text, colour);
  }

  /** (G11.85) ความกว้างป้ายผู้เล่น (หน่วยเดโม ก่อนย่อตามซูม): บรรทัดที่กว้างกว่าระหว่างชื่อกับกิลด์ อย่างน้อยเท่าหลอด HP */
  private plateWidth(ctx: CanvasRenderingContext2D, p: WarriorView): number {
    const k = 1 / UNIT;
    const guild = p.guild ? this.labelWidths.width(ctx, plateFont(GUILD_TAG.size * k, GUILD_TAG.weight), guildTagText(p.guild), GUILD_TAG.colour) : 0;
    return Math.max((p.duel ? DUEL_BAR.w : 103) * k, Math.max(guild, this.labelWidth(ctx, nameplateText(p), 18 * k, PLATE_TEXT_COLOUR)) + 10 * k);
  }

  /**
   * (G15.40 แชมป์ 25 ธ.ค. 2026) มอนในฝูงยืนห่างกัน ~100 px แต่ป้ายเต็มกว้างกว่า ป้ายจึงซ้อนเป็นก้อน:
   * ตัวที่เล็ง ตัวที่เมาส์ชี้ ตัวที่ใกล้เราและไม่ทับใครได้ป้ายเต็ม ที่เหลือเหลือ "Lv. N" สีตามระดับอันตราย ·
   * ป้ายชื่อผู้เล่นนับเป็นที่ที่มีของแล้ว · แถบเลือดแสดงทุกตัวเหมือนเดิม
   */
  private layoutMonsterLabels(ctx: CanvasRenderingContext2D, shown: ReadonlyArray<[string, SlimeView]>, now: number, lowered: ReadonlySet<SlimeView>, local: WarriorView | undefined): Map<string, LabelPlace> {
    if (shown.length === 0) return new Map();
    const s = this.labelZoom > 0 ? 1 / this.labelZoom : 1;
    const px = s / UNIT;
    // ตัวที่เมาส์ชี้: เมาส์อยู่บนตัวมอนหรือบนป้ายเต็มของมัน · ใกล้สุดชนะ
    const cam = this.scene.cameras.main;
    const pointer = this.scene.input?.activePointer;
    const mouse = pointer ? pointer.positionToCamera(cam) as Phaser.Math.Vector2 : undefined;
    const mx = mouse ? toDemo(mouse.x) : NaN;
    const my = mouse ? toDemo(mouse.y) : NaN;
    let hover: string | undefined;
    let hoverD = Infinity;
    const cands: LabelCandidate[] = [];
    // (G15.43) ที่ใต้เท้าของตัวที่ย้ายป้ายลงได้: อยู่รอบตัวผู้เล่น (PLAYER_ZONE) ไม่สตัน (ป้ายอยู่ใต้หลอดที่เท้าแล้ว)
    // และหลอดไม่ได้ลงเท้าอยู่แล้ว (ตัวที่วิ่งมาบังหน้าเมจ) · ฝูงที่ไกลผู้เล่นใช้กติกาเดิม (G15.40: ป้ายไม่ซ่อน)
    const feet = new Map<string, number>();
    // (G15.45 แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) ตัวที่สตัน: ป้ายอยู่ใต้เท้าอยู่แล้ว (monsterLabelSpec: m.y + 83) · ฝูงที่สตันพร้อมกัน
    // ยืนชิดกันป้ายเคยซ้อนกัน ("Lv. 4" "Lv. 2" ทับ "Lv. 3 สไลม์ใบไม้") เพราะไม่มีบรรทัดให้ย้าย · ตอนนี้หาบรรทัดว่างถัดลงไป
    // แบบเดียวกับป้ายที่ย้ายลง ทุกระยะจากผู้เล่น
    const stunned = new Set<string>();
    const players = [...this.players.values()];
    const nearPlayer = (m: SlimeView): boolean => players.some((p) => Math.abs(m.x - p.x) <= PLAYER_ZONE.x && m.y - p.y >= -PLAYER_ZONE.above && m.y - p.y <= PLAYER_ZONE.below);
    for (const [id, m] of shown) {
      const spec = this.monsterLabelSpec(m, now, lowered.has(m));
      if (!spec) continue;
      const full = (this.labelWidth(ctx, spec.caption, spec.size) + spec.icon + 3 / UNIT) * s;
      const short = this.labelWidth(ctx, monsterLevelCaption(m.typeId, m.level) || spec.caption, spec.size) * s;
      const h = spec.icon * s;
      const low = !lowered.has(m) && !m.stunLook(now) && nearPlayer(m) ? this.monsterLabelSpec(m, now, true)?.at : undefined;
      if (low !== undefined) feet.set(id, low);
      else if (m.stunLook(now)) stunned.add(id);
      const body = Math.hypot(mx - m.x, my - (m.y - toDemo(28)));
      // ป้ายที่ย้ายลงแล้ว: เมาส์บนป้ายที่วาดอยู่หรือที่เดิมบนหัวก็นับ (เมาส์ค้างที่เดิมไม่ทำให้ป้ายเด้งขึ้นลง)
      const on = (at: number): boolean => Math.abs(mx - m.x) <= full / 2 && Math.abs(my - at) <= h / 2;
      const drawn = this.labelPlaces.get(id);
      const onLabel = on(spec.at) || (drawn !== undefined && drawn.mode !== "hidden" && on(drawn.y));
      if ((onLabel || body < toDemo(44)) && body < hoverD) { hover = id; hoverD = body; }
      cands.push({ id, x: m.x, y: spec.at, full, short, h, rank: m.targeted ? AIM_RANK : local ? Math.hypot(m.x - local.x, m.y - local.y) : 0, pinned: m.targeted });
    }
    if (hover) for (const c of cands) if (c.id === hover) c.pinned = true;
    // ป้ายชื่อผู้เล่น (สูตรเดียวกับ drawNameplates: ขอบล่างที่ -132 สูง 38 กว้างอย่างน้อย 103 · ใช้ระยะยกของเฟรมก่อน)
    const reserved: LabelBox[] = [];
    if (displaySettings.on("playerNames")) {
      const k = 1 / UNIT;
      for (const p of this.players.values()) {
        const w = this.plateWidth(ctx, p) * s;
        // (G15.40 รอบ 2) รวมหลอดมานาใต้ชื่อตัวเรา (+8) เหมือน drawNameplates
        const h = (plateHeight(p.guild) + (p.isSelf && overheadMpFraction(this.ownMp) !== undefined ? 8 : 0)) * k * s;
        reserved.push({ x: p.x - w / 2, y: p.y - 132 * k - (this.plateLiftOf.get(p) ?? 0) - plateHeight(p.guild) * k * s, w, h });
      }
    }
    // (G15.43) ตัวผู้เล่นทุกคนก็ห้ามทับ (ป้ายชื่อปิดได้ ตัวไม่หาย)
    const bodies: LabelBox[] = players.map((p) => ({ x: p.x - PLAYER_BODY.halfW, y: p.y - PLAYER_BODY.top, w: 2 * PLAYER_BODY.halfW, h: PLAYER_BODY.top + PLAYER_BODY.bottom }));
    const gap = LABEL_LAYOUT.gapPx * px;
    // (G15.43) ป้ายรอบตัวผู้เล่นที่ทับป้ายชื่อ ตัวผู้เล่น หรือป้ายอื่นแม้เหลือ "Lv. N" ย้ายลง (ตัดสินใน monster-labels.ts)
    // บรรทัด: ใต้เท้ามอน หรือใต้เท้าผู้เล่นถ้าทับตัว · ห่างบรรทัดละป้ายใหญ่สุด (ตัวที่เล็ง) + gap
    const step = (20 / UNIT) * s + gap;
    for (const c of cands) {
      const low = feet.get(c.id) ?? (stunned.has(c.id) ? c.y + step : undefined);
      // (G15.46) ตัวที่เล็ง/ชี้ลงใต้เท้าผู้เล่นได้ · ตัวอื่นอยู่ใต้เท้าตัวเองเท่านั้น (ไม่งั้นยืนใต้เท้าผู้เล่นแบบไม่มีเจ้าของ)
      if (low !== undefined) c.lines = labelLines(c, low, bodies, gap, step, FEET_LINES);
    }
    return this.labelLayout.place(cands, reserved.concat(bodies, this.labelHud()), now, {
      gap: LABEL_LAYOUT.gapPx * px,
      keep: LABEL_LAYOUT.keepPx * px,
      keepBonus: toDemo(LABEL_LAYOUT.keepBonusPx),
      shrinkS: LABEL_LAYOUT.shrinkS,
      growS: LABEL_LAYOUT.growS,
      raiseS: LABEL_LAYOUT.raiseS,
    });
  }

  /** (G15.66) กรอบ HUD ที่ป้ายห้ามทับ เป็นหน่วยเดโมตามกล้องตอนนี้ (ไม่นับขอบจอ 4 กรอบแรก: ป้ายของตัวที่เดินเข้าจอไม่หาย) */
  private labelHud(): LabelBox[] {
    const cam = this.scene.cameras.main;
    return numberKeepOutBoxes(cam.worldView, cam.zoom, UNIT, this.labelKeepOut()).slice(4);
  }

  /** (G15.44) นอกจอ + กรอบ HUD จากฉาก เป็นหน่วยเดโมตามกล้องตอนนี้ */
  private numberHud(): NumberBox[] {
    const cam = this.scene.cameras.main;
    return numberKeepOutBoxes(cam.worldView, cam.zoom, UNIT, this.numberKeepOut());
  }

  /**
   * (G15.44) เลข HP (สูตรตัววาด: x + 18, y − 96, กว้าง 48/96 สูง 31/51) และเลขโล่ (x − 26, y − 86, 40 × 20) ที่ยังลอยอยู่
   * เลขใหม่ห้ามซ้อน ไม่งั้นตัววาดของ Codex ดันเลขใหม่ขึ้นต่อ (เกินเพดาน)
   */
  private liveNumbers(now: number): NumberBox[] {
    const hero = this.selfView();
    const mage = !!hero && this.isRanged(hero.id);
    const out: NumberBox[] = [];
    for (const e of this.effects) {
      if (e.type !== "hit") continue;
      const u = (now - e.time) / 0.75;
      if (u < 0 || u >= 1) continue;
      const x = (mage && typeof e.numberX === "number" ? e.numberX : (e.x as number)) + (typeof e.numberShift === "number" ? e.numberShift : 0) + 18;
      const base = (typeof e.numberY === "number" ? e.numberY : (e.y as number)) - 96;
      out.push(liveNumberBox(x, base, e.critical ? 96 : 48, e.critical ? 51 : 31, u, NUMBER_RISE));
    }
    for (const n of this.shieldNumbers) {
      const u = (now - n.time) / 0.75;
      if (n.roots || u < 0 || u >= 1) continue;
      out.push(liveNumberBox(n.x - 26, n.y - 86, 40, 20, u, NUMBER_RISE));
    }
    return out;
  }

  /**
   * (G15.42 แชมป์ 25 ธ.ค. 2026) กรอบที่เลขดาเมจหลบ (หน่วยเดโม) ในระยะแนวนอน reach จาก x:
   * ป้ายชื่อมอนตามที่วาดเฟรมล่าสุด (เต็มหรือ "Lv. N") หลอดเลือด คำ BREAK ตอนสตัน และป้ายชื่อผู้เล่น
   */
  private numberObstacles(now: number, x: number, reach: number): NumberBox[] {
    const out: NumberBox[] = [];
    const s = this.labelZoom > 0 ? 1 / this.labelZoom : 1;
    const names = displaySettings.on("targetName");
    for (const [id, m] of this.monsters) {
      if (m.hidden || m.hp <= 0 || Math.abs(m.x - x) > reach) continue;
      const below = this.loweredNow.has(m);
      const stun = m.stunLook(now);
      // หลอด (slime.ts drawBar: กว้าง 70 กรอบ ±3 สูง 16 + 6 เมื่อมีโล่) · สตัน = ใต้เท้า · ตัวที่ลดป้ายลงเท้า = เลื่อนลง barOffset + 34
      const barY = stun ? m.y + 52 : below ? m.y + 34 : m.y - m.barOffset();
      out.push({ x: m.x - 38, y: barY - 3, w: 76, h: 16 + (m.shieldMax > 0 ? 6 : 0) });
      if(this.knifeMarks.get(id)?.poison!==undefined)out.push({x:m.x-67,y:barY-6,w:28,h:28});
      const place = this.labelPlaces.get(id);
      if (names && place?.mode !== "hidden") {
        const spec = this.monsterLabelSpec(m, now, below);
        if (spec) {
          const short = place?.mode === "short" ? monsterLevelCaption(m.typeId, m.level) : "";
          const w = (short ? this.labelWidth(this.ctx, short, spec.size) : this.labelWidth(this.ctx, spec.caption, spec.size) + spec.icon + 3 / UNIT) * s;
          const h = spec.icon * s;
          out.push({ x: m.x - w / 2, y: (place?.y ?? spec.at) - h / 2, w, h });
        }
      }
      // คำ BREAK (break-fx.mjs ของ Codex): กลางตัว − 107 หน่วยภาพ กว้าง 132 สูง 30 ย่อขยาย max(0.75, สูง/95) · เผื่อจังหวะเด้ง
      if (stun) {
        const bh = m.bodyHeight();
        const z = Math.max(0.75, bh / 95);
        const cy = m.y - bh * 0.52 - 107 * z;
        out.push({ x: m.x - 75 * z, y: cy - 18 * z, w: 150 * z, h: 36 * z });
      }
    }
    if (displaySettings.on("playerNames")) {
      // สูตรเดียวกับ drawNameplates: ขอบล่าง −132 สูง 38 (+8 หลอดมานาตัวเรา) กว้างอย่างน้อย 103 · ระยะยกของเฟรมก่อน
      const k = 1 / UNIT;
      for (const p of this.players.values()) {
        if (Math.abs(p.x - x) > reach) continue;
        const w = this.plateWidth(this.ctx, p) * s;
        const h = (plateHeight(p.guild) + (p.isSelf && overheadMpFraction(this.ownMp) !== undefined ? 8 : 0)) * k * s;
        out.push({ x: p.x - w / 2, y: p.y - 132 * k - (this.plateLiftOf.get(p) ?? 0) - plateHeight(p.guild) * k * s, w, h });
      }
    }
    return out;
  }

  /** ป้ายเต็ม = ไอคอนธาตุ + เลเวล + ชื่อ · ป้ายสั้น (G15.40) = "Lv. N" สีตามระดับอันตรายเหมือนป้ายเต็ม */
  private drawMonsterLabel(ctx: CanvasRenderingContext2D, m: SlimeView, now: number, below: boolean, mode: LabelMode, y?: number): void {
    const spec = this.monsterLabelSpec(m, now, below);
    if (!spec) return;
    const { size, icon, selected } = spec;
    const at = y ?? spec.at;
    const short = mode === "short" ? monsterLevelCaption(m.typeId, m.level) : "";
    const caption = short || spec.caption;
    const color = monsterNameColor(m.typeId, m.level);
    atScreenSize(ctx, m.x, at, this.labelZoom, () => {
      if (short) {
        v34Text(ctx, caption, m.x, at, size, (selected ? 4 : 3) / UNIT, color);
        return;
      }
      const width = this.labelWidth(ctx, caption, size);
      const offset = (icon + 3 / UNIT) / 2;
      drawElement(ctx, m.typeId, m.x - (width + 3 / UNIT) / 2, at, icon);
      v34Text(ctx, caption, m.x + offset, at, size, (selected ? 4 : 3) / UNIT, color);
    });
  }
}

const V34_INK = "#36251e";
/** (G15.44) ตัววาดเลขของ Codex ไม่ต้องหลบกรอบมอนเอง (world.ts วางให้แล้ว) */
const NO_MOBS: never[] = [];
/**
 * (G15.43 แชมป์ 25 ธ.ค. 2026) ตัวผู้เล่นที่ป้ายมอนห้ามทับ (หน่วยเดโมจากเท้า): วัดจากภาพจอ 1366×768 ซูม 0.805
 * หัวอยู่ใต้ป้ายชื่อ (ขอบล่าง −107) · กว้าง ~54 px จอรวมดาบ · เงาใต้เท้า ~6
 */
const PLAYER_BODY = { halfW: 30, top: 102, bottom: 6 } as const;
/** (G15.66) ตัวที่เล็งได้ที่ก่อนตัวที่เมาส์ชี้เสมอ */
const AIM_RANK = -1e6;
/** ป้ายที่ย้ายลงของตัวที่เล็ง/เมาส์ชี้หาบรรทัดว่างได้กี่บรรทัด (ตัวอื่นใช้ MOVED_LINES ใน monster-labels.ts) */
const FEET_LINES = 8;
/**
 * มอนรอบตัวผู้เล่นที่ป้ายย้ายลงหรือซ่อนได้ (หน่วยเดโมจากเท้าผู้เล่น): ป้ายบนหัวของตัวที่หลังเรา 80 ถึงหน้าเรา 130 อาจทับป้ายชื่อหรือตัวเรา
 * กว้าง 150 ≈ 150 px จอที่ 1366×768 · นอกเขตนี้ป้ายอยู่บนหัวและไม่ซ่อน (G15.40)
 */
const PLAYER_ZONE = { x: 150, above: 80, below: 130 } as const;

/**
 * (V80 กล้องของทีม ก) ป้ายที่ผูกกับโลกแต่คงขนาดบนจอ: ย่อ/ขยายรอบจุดยึด (ax, ay) ด้วย 1/ซูม
 * จุดยึดตามกล้อง ตัวอักษรไม่เล็กลงตอนกล้องถอย · ซูม 1 = วาดเหมือนเดิมทุกอย่าง
 */
function atScreenSize(ctx: CanvasRenderingContext2D, ax: number, ay: number, zoom: number, draw: () => void): void {
  if (zoom === 1 || !(zoom > 0)) {
    draw();
    return;
  }
  const s = 1 / zoom;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.scale(s, s);
  ctx.translate(-ax, -ay);
  draw();
  ctx.restore();
}

/** (G18.92) สีตัวอักษรป้ายชื่อผู้เล่น (สีเดิมของ v34Text) · ส่งให้ทั้งตอนวาดและกุญแจความกว้าง */
const PLATE_TEXT_COLOUR = "#fffaf0";

/** ข้อความบนป้ายชื่อผู้เล่นที่วาดจริง: ข้อความใหม่บนป้าย (ปาร์ตี้ กิลด์) ต้องผ่านที่นี่ ความกว้างที่เก็บไว้จึงเปลี่ยนตาม */
/** (G11.128) หลอดเลือดเหนือหัวของคู่ประลองที่คนรอบนอกเห็น (หน่วยเดียวกับหลอดปกติ 104 × 11 ที่ -145) */
const DUEL_BAR = { w: 156, h: 20, y: -147, text: 15 } as const;
const duelHpText = (hp: number, max: number): string => Math.max(0, Math.ceil(hp)).toLocaleString("en-US") + " / " + Math.round(max).toLocaleString("en-US");

function nameplateText(p: WarriorView): string {
  return `Lv. ${p.level}  ${p.name}`;
}

/** ฟอนต์บนป้าย: ใช้ตัวเดียวกันทั้งตอนวาดและตอนวัดความกว้าง */
function plateFont(size: number, weight: number = 600): string {
  return `${weight} ${size}px ${NAME_FONT}`;
}

/** ตัวอักษรขาวขอบเข้มแบบ txt() ใน V34 */
function v34Text(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, stroke: number, color = "#fffaf0", weight?: number): void {
  ctx.font = plateFont(size, weight);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = stroke;
  ctx.strokeStyle = "#302128";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** หลอดแบบ bar() ใน V34: กรอบเข้ม พื้นน้ำตาลเข้ม เนื้อไล่สี แถบเงาขาวบาง */
function itemLabel(itemTypeId: string, qty: number): string {
  const name = ITEM_TYPES[itemTypeId]?.name ?? itemTypeId;
  return qty > 1 ? `${name} ×${qty}` : name;
}

/** รายงานชั้นแสงจุดคลิกเดิน (ไว้ตรวจใน e2e) · ต่อแสงหนึ่งจุด: ผล พิกัด เฟรมที่วาด t แรก/สุดท้าย (วินาที) เฟรมที่วาดแบบลดเอฟเฟกต์ */
export interface WalkLayerReport {
  calm: boolean;
  markers: Array<{ id: number; result: WalkMarkerResult; x: number; y: number; startAt: number; frames: number; firstT: number; lastT: number; calmFrames: number }>;
}

/** บันทึกของชั้นแสงจุดคลิกเดิน: 40 จุดล่าสุด ไม่มีผลกับภาพ */
class WalkLayerLog {
  private markers = new Map<number, WalkLayerReport["markers"][number]>();

  painted(m: WalkMarkerView, t: number, calm: boolean): void {
    let e = this.markers.get(m.id);
    if (!e) {
      e = { id: m.id, result: m.result, x: m.x, y: m.y, startAt: m.startAt, frames: 0, firstT: t, lastT: t, calmFrames: 0 };
      this.markers.set(m.id, e);
      if (this.markers.size > 40) this.markers.delete(this.markers.keys().next().value!);
    }
    e.frames++;
    e.lastT = t;
    if (calm) e.calmFrames++;
  }

  report(calm: boolean): WalkLayerReport {
    return { calm, markers: [...this.markers.values()].map((e) => ({ ...e })) };
  }

  reset(): void {
    this.markers.clear();
  }
}

/** รายงานชั้นท่าพุ่ง (ไว้ตรวจใน e2e) */
export interface DashLayerReport {
  calm: boolean;
  /** ต่อผู้เล่น: เฟรมที่วาด t แรก/สุดท้าย ทางล่าสุด (พิกัดโลก) ในเมืองไหม ลดเอฟเฟกต์ไหม */
  players: Record<string, { frames: number; firstT: number; lastT: number; calmFrames: number; town: boolean; startAt: number; path: Array<{ x: number; y: number }> }>;
  /** เวลาที่ชั้นนี้ใช้ต่อเฟรม แยกตามจำนวนภาพที่วาดในเฟรมนั้น */
  cost: Record<string, { frames: number; meanMs: number; p95Ms: number; maxMs: number }>;
}

/** บันทึกของชั้นท่าพุ่ง: เก็บเฉพาะตัวเลขเล็ก ๆ ไม่มีผลกับภาพ */
class DashLayerLog {
  private players = new Map<string, { frames: number; firstT: number; lastT: number; calmFrames: number; town: boolean; startAt: number; path: Array<{ x: number; y: number }> }>();
  private costs = new Map<number, number[]>();

  painted(id: string, _now: number, t: number, fx: DashFx, calm: boolean): void {
    let e = this.players.get(id);
    // ภาพครั้งใหม่ของคนเดิม (startAt เปลี่ยน) เริ่มบันทึกใหม่
    if (!e || e.startAt !== fx.startAt) {
      e = { frames: 0, firstT: t, lastT: t, calmFrames: 0, town: fx.town, startAt: fx.startAt, path: [] };
      this.players.set(id, e);
    }
    e.frames++;
    e.lastT = t;
    if (calm) e.calmFrames++;
    // ทางของคนอื่นสร้างใหม่ทุกเฟรม (จำนวนจุดเท่าเดิมได้แต่ปลายทางเลื่อน) จึงเทียบทั้งจำนวนและจุดสุดท้าย
    const last = fx.path[fx.path.length - 1];
    const seen = e.path[e.path.length - 1];
    if (fx.path.length !== e.path.length || !last || !seen || last.x !== seen.x || last.y !== seen.y) e.path = fx.path.map((p) => ({ x: p.x, y: p.y }));
  }

  cost(drawn: number, ms: number): void {
    const list = this.costs.get(drawn) ?? [];
    if (list.length < 4000) list.push(ms);
    this.costs.set(drawn, list);
  }

  report(calm: boolean): DashLayerReport {
    const cost: DashLayerReport["cost"] = {};
    for (const [n, list] of this.costs) {
      const sorted = [...list].sort((a, b) => a - b);
      cost[String(n)] = {
        frames: list.length,
        meanMs: list.reduce((a, b) => a + b, 0) / list.length,
        p95Ms: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]!,
        maxMs: sorted[sorted.length - 1]!,
      };
    }
    return { calm, players: Object.fromEntries(this.players), cost };
  }

  reset(): void {
    this.players.clear();
    this.costs.clear();
  }
}

// Meadow uses live monster data. The three other gate signs mark their ranges as provisional.
const VILLAGE_RANGES = { "amber-gate": mapLevels("amber-root-01"), "camp-gate": mapLevels("caravan-camp-01"), "steps-gate": mapLevels("forest-stairs-01"), "meadow-gate": mapLevels("meadow-01") };
