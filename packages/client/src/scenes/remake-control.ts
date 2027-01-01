// (G1.41) การ์ดเปลี่ยนชื่อและสีผม: ต่อหน้าจอ (ui/remake-screen.ts) กับห้อง · เซิร์ฟเวอร์ตัดสินทุกอย่าง
// ส่งเฉพาะเมื่อมีการ์ดในกระเป๋า: ห้องรุ่นเก่าที่ไม่มีตัวรับข้อความนี้ไม่มีการ์ดให้กด
import type { AvatarJob } from "@upclass/shared/avatar.ts";
import type { RejectedEvent, RemakeResult } from "@upclass/shared";
import { accountPost, accountStatus, playingSlot } from "../logic/account.ts";
import { RemakeFlow } from "../logic/remake.ts";
import type { WornGear } from "../logic/warrior-look.ts";
import type { GameLink } from "../net/link.ts";
import { RemakeScreen } from "../ui/remake-screen.ts";

export interface RemakeHost {
  readonly link: GameLink;
  newRequestId(): string;
  /** ตัวเราตอนนี้ · ยังไม่อยู่ในห้อง = undefined */
  self(): { name: string; look: string | undefined; job: AvatarJob; gear: WornGear } | undefined;
  done(text: string): void;
}

export class RemakeControl {
  readonly flow: RemakeFlow;
  private screen: RemakeScreen | undefined;

  constructor(
    private readonly hostEl: HTMLElement,
    private readonly host: RemakeHost,
    hairstyle?: boolean,
  ) {
    this.flow = new RemakeFlow(hairstyle);
  }

  get open(): boolean {
    return this.flow.open;
  }

  start(): boolean {
    const me = this.host.self();
    if (!me || this.open || !this.host.link.sendRemake) return false;
    this.flow.start(me);
    this.screen = new RemakeScreen(this.hostEl, this.flow, me, {
      close: () => { if (this.flow.close()) this.finish(); },
      confirm: () => this.send(),
    });
    if (!this.host.link.isFake) void this.offerCheck(this.screen);
    return true;
  }

  /** (G1.47) ปุ่มตรวจสอบชื่อใช้ระบบบัญชี: เซิร์ฟเวอร์ที่ไม่มีบัญชีหรือถามไม่ได้ = ไม่มีปุ่ม ใช้การ์ดได้ตามเดิม */
  private async offerCheck(screen: RemakeScreen): Promise<void> {
    const status = await accountStatus().catch(() => undefined);
    if (!status?.authenticated || !status.characterEntry || this.screen !== screen) return;
    const slot = playingSlot(location.search);
    screen.allowCheck((name) => accountPost("check-name", { name, slot }));
  }

  private send(): void {
    const msg = this.flow.confirm(() => this.host.newRequestId());
    if (!msg) return;
    if (!this.host.link.sendRemake?.(msg)) this.flow.sendFailed();
    this.screen?.render();
  }

  onReconnected(): void {
    const again = this.flow.pending();
    if (again) this.host.link.sendRemake?.(again);
  }

  onResult(r: RemakeResult): void {
    const { nameChanged, styleChanged } = this.flow;
    if (!this.flow.result(r)) return;
    if (!r.ok) return this.screen?.render();
    this.finish();
    this.host.done(nameChanged ? `เปลี่ยนชื่อเป็น ${r.name} แล้ว` : styleChanged ? "เปลี่ยนทรงผมแล้ว" : "เปลี่ยนสีผมแล้ว");
  }

  onRejected(e: RejectedEvent): boolean {
    if (!this.flow.rejected(e.requestId, e.reason)) return false;
    this.screen?.render();
    return true;
  }

  private finish(): void {
    this.screen?.destroy();
    this.screen = undefined;
  }

  destroy(): void {
    this.finish();
  }
}
