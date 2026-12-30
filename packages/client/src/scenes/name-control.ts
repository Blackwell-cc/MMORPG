// (แชมป์ G1.2) ตั้งชื่อตัวละครครั้งแรก ฝั่งเครื่องผู้เล่น · สัญญากับทีม ข ใน playtest-contract.md (16 ธ.ค.)
// เปิดหน้าตั้งชื่อเมื่อได้ S2C.nameRequired เท่านั้น (เซิร์ฟเวอร์ตัดสินว่าใครต้องตั้ง) · ส่ง C2S.chooseName ครั้งละคำขอ
// ส่งเฉพาะหลังได้ nameRequired: ห้องที่ไม่มีตัวรับข้อความนี้ตัดการเชื่อมต่อ (Colyseus 0.18)
// ต่อใหม่ระหว่างรอคำตอบ → ได้ nameRequired อีก → ส่ง requestId เดิมซ้ำ เซิร์ฟเวอร์ตอบเดิม ไม่บันทึกซ้ำ
// ป้ายชื่อในเกมเปลี่ยนจากสถานะห้อง (players.name) ที่เซิร์ฟเวอร์อัปเดตเอง ที่นี่ไม่แก้ชื่อเอง
import type { TrialJob } from "../logic/class-pick.ts";
import { encodeAppearance } from "@upclass/shared/rules/appearance.ts";
import type { RejectedEvent } from "@upclass/shared";
import { NameFlow, randomName } from "../logic/player-name.ts";
import type { GameLink } from "../net/link.ts";
import type { NameRequiredEvent, NameResult } from "../net/name-protocol.ts";
import { NameScreen } from "../ui/name-screen.ts";
import { RemakeControl, type RemakeHost } from "./remake-control.ts";

export interface NameHost {
  readonly link: GameLink;
  newRequestId(): string;
  /** ข้อความสั้นตอนบันทึกสำเร็จ */
  notice(text: string): void;
  /** (G1.41) ตัวเราและข้อความสำเร็จของการ์ดเปลี่ยนชื่อ */
  remake: Pick<RemakeHost, "self" | "done">;
}

export interface NameLogEntry {
  at: number;
  kind: "required" | "send" | "resend" | "result" | "rejected" | "blocked";
  requestId?: string;
  name?: string;
  ok?: boolean;
  reason?: string;
}

export class NameControl {
  readonly flow = new NameFlow();
  readonly log: NameLogEntry[] = [];
  private readonly screen: NameScreen;
  /** (G1.41) การ์ดเปลี่ยนชื่อและสีผม · อยู่ที่นี่เพื่อให้ open กันคีย์และคลิกของเกมจุดเดียว */
  readonly remake: RemakeControl;

  setClass(job: TrialJob) {
    const cleric=job==="mage" && import.meta.env?.DEV && import.meta.env.VITE_UPCLASS_CLERIC==="1"
      && new URLSearchParams(location.search).get("cleric")==="1";
    this.screen.creator.setClass(cleric?"cleric":job);
  }
  private submitted?: { requestId: string; appearance: string };
  private current = "";
  /** นับการต่อใหม่/ย้ายห้อง: ส่งซ้ำครั้งเดียวต่อรอบ (nameRequired กับ reconnected มาคู่กันได้) */
  private epoch = 0;
  private resentEpoch = -1;

  constructor(
    hostEl: HTMLElement,
    private readonly host: NameHost,
  ) {
    this.screen = new NameScreen(hostEl, this.flow, { onSubmit: () => this.submit(), onRandom: () => this.random() }, () => this.current);
    this.remake = new RemakeControl(hostEl, { link: host.link, newRequestId: () => host.newRequestId(), ...host.remake });
  }

  /** เปิดอยู่ = ฉากไม่รับคีย์/คลิกของเกม */
  get open(): boolean {
    return this.screen.open || this.remake.open;
  }

  onRequired(e: NameRequiredEvent): void {
    this.log.push({ at: performance.now(), kind: "required", name: e.current });
    this.current = e.current;
    if (this.flow.required(e)) this.resend();
    this.screen.render();
  }

  /** ต่อใหม่สำเร็จหรือย้ายห้องแล้ว: มีคำขอค้าง = ส่ง requestId เดิมซ้ำ (ห้องนี้รองรับเพราะเคยได้ nameRequired) */
  onReconnected(): void {
    this.epoch += 1;
    if (this.flow.pending()) this.resend();
    this.screen.render();
    this.remake.onReconnected();
  }

  private resend(): void {
    const again = this.flow.pending();
    if (!again || this.resentEpoch === this.epoch) return;
    this.resentEpoch = this.epoch;
    const sent = this.host.link.sendChooseName?.({ ...again, appearance: this.submitted?.appearance }) ?? false;
    this.log.push({ at: performance.now(), kind: "resend", requestId: again.requestId, name: again.name, ok: sent });
    if (!sent) this.flow.sendFailed();
  }

  onResult(r: NameResult): void {
    const mine = this.flow.result(r);
    this.log.push({ at: performance.now(), kind: "result", requestId: r.requestId, name: r.name, ok: r.ok, reason: r.reason });
    if (!mine) return;
    this.screen.render();
    if (this.flow.phase === "done") this.host.notice(`ยินดีต้อนรับ ${r.name}`);
  }

  /** true = เป็นคำขอตั้งชื่อของเรา (จัดการแล้ว) */
  onRejected(e: RejectedEvent): boolean {
    if (this.remake.onRejected(e)) return true;
    if (!this.flow.rejected(e.requestId, e.reason)) return false;
    this.log.push({ at: performance.now(), kind: "rejected", requestId: e.requestId, reason: e.reason });
    this.screen.render();
    return true;
  }

  submit(): void {
    const draft = this.flow.submit(() => this.host.newRequestId());
    if (!draft) {
      this.log.push({ at: performance.now(), kind: "blocked", reason: this.flow.error });
      this.screen.render();
      return;
    }
    if (this.submitted?.requestId !== draft.requestId) {
      this.submitted = { requestId: draft.requestId, appearance: encodeAppearance(this.screen.creator.selection) };
    }
    const sent = this.host.link.sendChooseName?.({ ...draft, appearance: this.submitted.appearance }) ?? false;
    this.resentEpoch = this.epoch;
    this.log.push({ at: performance.now(), kind: "send", requestId: draft.requestId, name: draft.name, ok: sent });
    if (!sent) this.flow.sendFailed();
    this.screen.render();
  }

  random(): void {
    if (this.flow.phase !== "editing") return;
    this.flow.setText(randomName(this.flow.text));
    this.screen.render();
  }

  read(): ReturnType<NameScreen["read"]> & { phase: string; flowError?: string; saved?: string; requestId?: string } {
    return { ...this.screen.read(), phase: this.flow.phase, flowError: this.flow.error, saved: this.flow.saved, requestId: this.flow.requestId };
  }

  destroy(): void {
    this.remake.destroy();
    this.screen.destroy();
  }
}
