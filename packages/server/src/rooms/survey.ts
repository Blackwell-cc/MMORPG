// (G10.87 แชมป์ 1 ม.ค. 2027) สำรวจจุดของเควส 4 วินาที · แบบเดียวกับดึงเพื่อนที่ล้ม (rescue-pull.ts)
// เริ่ม: บริการเควสตรวจแล้วว่าอยู่ขั้นนี้และอยู่ในระยะ · ครบเวลา = บันทึกขั้นครั้งเดียว (main-quest-service.ts)
// เดิน พุ่ง ตี ใช้สกิล ล้ม ย้ายแมพ ออกหรือหลุด = หยุด เริ่มใหม่ได้ทันที · โดนมอนตีไม่หยุด (จุดอยู่กลางฝูง)
import { MAIN_QUEST_REACH, type MainQuestAction } from "@upclass/shared/data/main-quests.ts";
import { SURVEY_MS, surveyPoint, type SurveyStarted, type SurveyStop } from "@upclass/shared/data/survey.ts";

export interface SurveySeat {
  sessionId: string;
  playerId: string;
  state: { x: number; y: number; hp: number; disconnected: boolean; dashUntil: number };
  move: { x: number; y: number };
  buffered: unknown;
}

export interface SurveyHost<P extends SurveySeat> {
  now(): number;
  seatOf(playerId: string): P | undefined;
  /** ได้ตั๋วย้ายแมพแล้ว */
  leaving(p: P): boolean;
  started(p: P, msg: SurveyStarted): void;
  stopped(playerId: string, requestId: string, reason: SurveyStop): void;
  /** ครบเวลา: บันทึกขั้น แล้วตอบผล */
  done(p: P, msg: MainQuestAction): void;
}

interface Run {
  msg: MainQuestAction;
  sessionId: string;
  until: number;
}

export class Surveys<P extends SurveySeat> {
  private readonly runs = new Map<string, Run>();
  private readonly host: SurveyHost<P>;

  constructor(host: SurveyHost<P>) {
    this.host = host;
  }

  start(p: P, msg: MainQuestAction): void {
    const running = this.runs.get(p.playerId);
    if (running?.sessionId === p.sessionId && running.msg.questId === msg.questId && running.msg.objectiveKey === msg.objectiveKey) {
      // กดซ้ำหรือส่งซ้ำ: เวลาเดิมเดินต่อ ตอบคำขอล่าสุดครั้งเดียว
      running.msg = msg;
      return this.tellStart(p, running);
    }
    const run: Run = { msg, sessionId: p.sessionId, until: this.host.now() + SURVEY_MS };
    const why = this.broken(run, p);
    if (why) return this.host.stopped(p.playerId, msg.requestId, why);
    this.runs.set(p.playerId, run);
    p.buffered = null; // ท่าที่รอคิวจากก่อนกด ไม่ออกมาระหว่างสำรวจ
    this.tellStart(p, run);
  }

  stop(playerId: string, reason: SurveyStop): void {
    const run = this.runs.get(playerId);
    if (!run) return;
    this.runs.delete(playerId);
    this.host.stopped(playerId, run.msg.requestId, reason);
  }

  /** เรียกทุกรอบก่อนคำนวณผู้เล่น */
  tick(): void {
    for (const [playerId, run] of [...this.runs]) {
      const p = this.host.seatOf(playerId);
      const why = this.broken(run, p);
      if (why) this.stop(playerId, why);
      else if (this.host.now() >= run.until) {
        this.runs.delete(playerId);
        this.host.done(p!, run.msg);
      }
    }
  }

  private broken(run: Run, p: P | undefined): SurveyStop | undefined {
    if (!p || p.sessionId !== run.sessionId || p.state.disconnected || this.host.leaving(p)) return "survey-left";
    if (p.state.hp <= 0) return "survey-down";
    if (p.move.x !== 0 || p.move.y !== 0 || p.state.dashUntil > this.host.now()) return "survey-moved";
    const at = surveyPoint(run.msg.questId, run.msg.objectiveKey);
    return !at || Math.hypot(at.x - p.state.x, at.y - p.state.y) > MAIN_QUEST_REACH ? "survey-far" : undefined;
  }

  private tellStart(p: P, run: Run): void {
    this.host.started(p, { requestId: run.msg.requestId, questId: run.msg.questId, objectiveKey: run.msg.objectiveKey ?? "", until: run.until });
  }
}
