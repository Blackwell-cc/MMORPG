import {
  TRADE_LINES,
  TRADE_QTY,
  type InteractionEvent,
  type InteractionKind,
  type InteractionRequest,
  type InteractionView,
  type Line,
} from "@upclass/shared/player-interaction.ts";
import type { GameLink } from "../net/link.ts";
import { itemName } from "../logic/text-th.ts";
import { itemIcon } from "./item-icon.ts";
import { keepInside } from "./shop-d2.ts";
import { Sparring } from "./sparring.ts";
import { el } from "./town-panels.ts";
import "./player-interaction.css";

type Trade = Extract<InteractionView, { phase: "trade" }>;
function label(host: HTMLElement, text: string, cls = "") {
  const n = el("span", cls, host);
  n.textContent = text;
  return n;
}
function button(host: HTMLElement, text: string, action: string, run: () => void, cls = "") {
  const b = el("button", cls, host);
  b.type = "button";
  b.textContent = text;
  b.dataset.action = action;
  b.addEventListener("click", run);
  return b;
}

export class InteractionPanel {
  private root: HTMLElement;
  private current?: InteractionView;
  private spar?: Sparring;
  private timer?: number;
  private off: Array<() => void>;
  constructor(
    private host: HTMLElement,
    private link: GameLink,
    private notice: (t: string) => void,
    private onDuel: () => void,
  ) {
    this.root = el("section", "peer-card", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    keepInside(this.root);
    this.off = [
      link.on("playerInteraction", (e) => this.render(e)),
      link.on("status", (status) => {
        if (status !== "connected") this.clear();
      }),
    ];
  }
  get duel(){return this.current?.phase==="duel" ? this.current : undefined}
  get active() {
    return !!this.current;
  }
  private send(msg: InteractionRequest) {
    if (!this.link.sendInteraction?.(msg)) {
      this.clear();
      this.notice("ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์");
    }
  }
  invite(kind: InteractionKind, targetId: string) {
    if (!this.active) this.send({ action: "invite", targetId, kind });
    else this.notice("มีคำเชิญหรือรายการที่ยังไม่จบ");
  }
  cancel() {
    if (this.current) this.send({ action: "cancel", id: this.current.id });
  }
  private clear() {
    window.clearInterval(this.timer);
    this.spar?.destroy();
    this.spar = undefined;
    this.current = undefined;
    this.root.hidden = true;
    this.root.replaceChildren();
  }
  destroy() {
    this.off.forEach((fn) => fn());
    this.clear();
    this.root.remove();
  }
  private render(v: InteractionEvent) {
    if ("text" in v) {
      if (v.phase === "end" && v.id === this.current?.id) this.clear();
      this.notice(v.text);
      return;
    }
    const { id, me, names } = v;
    const other = names[me === 0 ? 1 : 0];
    const previous = this.current;
    this.current = v;
    if (v.phase === "duel") {
      if (!this.spar) {
        this.onDuel();
        window.clearInterval(this.timer);
        this.root.hidden = true;
        this.spar = new Sparring(this.host, () => this.cancel());
      }
      this.spar.update(v.spar, me, names, v.now);
      return;
    }
    const root = this.root;
    const scroll = root.querySelector(".peer-bag")?.scrollTop ?? 0;
    root.hidden = false;
    root.dataset.phase = v.phase;
    root.replaceChildren();
    const title = v.kind === "trade" ? "แลกเปลี่ยนไอเทม" : "ประลองฝึกฝน";
    root.setAttribute("aria-label", title);
    const header = el("header", "", root);
    label(header, title);
    const timer = label(header, "", "peer-clock");
    const end = performance.now() + v.end - v.now;
    const tick = () => {
      timer.textContent = Math.max(0, Math.ceil((end - performance.now()) / 1000)) + " วิ";
    };
    window.clearInterval(this.timer);
    tick();
    this.timer = window.setInterval(tick, 300);
    const body = el("div", "peer-body", root);
    const foot = el("footer", "", root);
    if (v.phase === "invite") {
      label(
        body,
        me === 0 ? "รอ " + other + " ตอบรับ" : other + (v.kind === "trade" ? " ขอแลกไอเทมกับคุณ" : " ท้าคุณประลอง 1 ต่อ 1"),
        "peer-title",
      );
      label(body, v.kind === "trade" ? "ตรวจของทั้งสองฝ่ายก่อนยืนยัน • ไม่มีค่าใช้จ่าย" : "เตรียม 5 วิ • รัศมี 15 ม. • ดวล 60 วิด้วยสกิลและชุดที่สวม ไม่เสียเงินหรือ EXP");
      button(foot, me === 0 ? "ถอนคำเชิญ" : "ปฏิเสธ", "cancel", () => this.cancel());
      if (me === 1) button(foot, "ตอบรับ", "accept", () => this.send({ action: "accept", id }), "primary");
    } else if (v.phase === "trade") {
      this.trade(
        v,
        body,
        foot,
        other,
        previous?.phase === "trade" && previous.revision !== v.revision && !!previous.confirmed[me],
      );
      const bag = root.querySelector(".peer-bag");
      if (bag) bag.scrollTop = scroll;
    }
  }
  private trade(v: Trade, body: HTMLElement, foot: HTMLElement, other: string, changed: boolean) {
    const { revision, id, me } = v;
    const mine = v.offers[me],
      theirs = v.offers[me === 0 ? 1 : 0];
    const update = (itemTypeId: string, qty: number) => {
      const lines = mine.filter((l) => l.itemTypeId !== itemTypeId);
      if (qty > 0) lines.push({ itemTypeId, qty });
      this.send({ action: "offer", lines, revision, id });
    };
    const columns = el("div", "peer-columns", body);
    const column = (title: string, lines: Line[], ready: boolean, own: boolean) => {
      const panel = el("div", "peer-offer", columns);
      label(panel, title, "peer-name");
      label(panel, ready ? "✓ ยืนยันแล้ว" : "รอยืนยัน", ready ? "peer-ready" : "peer-wait");
      if (!lines.length) label(panel, "ไม่มีไอเทม", "peer-empty");
      for (const l of lines) {
        const row = el("div", "peer-row", panel);
        itemIcon(l.itemTypeId, row, 26);
        label(row, itemName(l.itemTypeId));
        label(row, "×" + l.qty, "peer-qty");
        if (own)
          button(row, "×", "remove", () => update(l.itemTypeId, 0)).ariaLabel = "นำ " + itemName(l.itemTypeId) + " ออก";
      }
    };
    column("คุณส่ง", mine, v.confirmed[me], true);
    column("รับจาก " + other, theirs, v.confirmed[me === 0 ? 1 : 0], false);
    label(body, "กระเป๋าของคุณ  ·  " + mine.length + " / " + TRADE_LINES + " ชนิด", "peer-caption");
    const bag = el("div", "peer-bag", body);
    if (!v.bag.length) label(bag, "ไม่มีของที่แลกได้ • ใช้วัตถุดิบหรือยากลางและใหญ่", "peer-empty");
    for (const l of v.bag) {
      const row = el("div", "peer-row", bag);
      const qty = mine.find((x) => x.itemTypeId === l.itemTypeId)?.qty ?? 0;
      const cap = Math.min(TRADE_QTY, l.qty);
      itemIcon(l.itemTypeId, row, 27);
      label(row, itemName(l.itemTypeId) + "  ×" + l.qty);
      const minus = button(row, "−", "less", () => update(l.itemTypeId, qty - 1));
      minus.disabled = !qty;
      minus.ariaLabel = "ลด " + itemName(l.itemTypeId);
      label(row, String(qty), "peer-qty");
      const plus = button(row, "+", "more", () => update(l.itemTypeId, qty + 1));
      plus.ariaLabel = "เพิ่ม " + itemName(l.itemTypeId);
      plus.disabled = qty >= cap || (!qty && mine.length >= TRADE_LINES);
      button(row, "สูงสุด", "max", () => update(l.itemTypeId, cap)).disabled = plus.disabled;
    }
    const gift = mine.length > 0 && !theirs.length;
    const hint = label(
      body,
      changed
        ? "รายการเปลี่ยนแล้ว โปรดตรวจอีกครั้ง"
        : gift
          ? "คุณจะส่งของโดยไม่ได้รับไอเทมกลับ"
          : "เมื่อรายการเปลี่ยน ทั้งสองฝ่ายต้องยืนยันใหม่",
      "peer-note",
    );
    hint.setAttribute("aria-live", "polite");
    button(foot, "ยกเลิก", "cancel", () => this.cancel());
    let checked = false;
    const ok = button(
      foot,
      v.confirmed[me] ? "รออีกฝ่าย" : gift ? "ให้ไอเทม" : "ยืนยันแลก",
      "confirm",
      () => {
        if (gift && !checked) {
          checked = true;
          ok.textContent = "ยืนยันให้ฟรี";
          return;
        }
        ok.disabled = true;
        this.send({ action: "confirm", revision, id });
      },
      "primary",
    );
    ok.disabled = v.confirmed[me] || (!mine.length && !theirs.length);
    // Prevent a click intended for the old proposal from landing on its replacement.
    if (!ok.disabled) {
      ok.disabled = true;
      window.setTimeout(() => {
        if (ok.isConnected) ok.disabled = false;
      }, 800);
    }
  }
}
