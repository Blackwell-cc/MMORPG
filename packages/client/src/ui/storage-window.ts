import { ACCOUNT_STORAGE_FEE, ACCOUNT_STORAGE_LEVEL, type AccountStorageAction, type StorageScope } from "@upclass/shared/data/storage.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { paintQuality } from "./gear-quality.ts";
// หน้าต่างคลังแบบ A "คลังคู่กระเป๋า" (G8.19 · แชมป์ 16 ธันวาคม 2026) · ต่อจากหน้าต่างชั่วคราวของ will (N10 N19 14 ธ.ค.)
// ภาพที่เจ้าของเลือก 16 ธ.ค.: previews/storage-ui/A.jpg · สเปก coord/visual-handoff-storage.md · ขนาดและสีคัดจาก previews/storage-ui/style.css
// ไม่มีภาพใหม่: กรอบกระดาน quest-board.png (V71) ไอคอน HUD (icons.png ช่อง 14 คลัง 0 กระเป๋า) ไอเทม V93 ป้ายล็อก V86 ปุ่มปิด V71
// ซ้าย = คลัง (จำนวนช่องจากเซิร์ฟเวอร์ G8.15) ขวา = กระเป๋า · แต่ละฝั่งค้นหาและเลือกหมวดของตัวเอง
// (G7.162 เจ้าของสั่ง 31 ธ.ค. 2026) คลิก = ตามปุ่มที่เลือก (ทั้งกอง ครึ่งกอง ใส่จำนวน) · Shift+คลิก = ครึ่งกอง · คลิกขวาหรือ Ctrl+คลิก = ใส่จำนวน
// "ทั้งหมด" ย้ายเฉพาะของที่แสดงอยู่ ถามยืนยันก่อนและบอกจำนวนที่ข้าม (G8.13 เดิม ส่งทีละกอง)
// ผลจริงมาจากเซิร์ฟเวอร์เท่านั้น (StorageControl) หน้าต่างนี้แค่วาดและส่งคำขอ · ทุกช่องอ้างเลขช่องคลังหรือรหัสกองจริง
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import { ICON } from "../art/hud/paint.ts";
import { d2Art } from "../art/ui/v86-art.ts";
import { QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { boardPaperBacking } from "../art/ui/board-picture.ts";
import { V88_CATEGORIES, type V88Category } from "../logic/bag-v88.ts";
import { bagLimit, bagLoad, loadText } from "../logic/bag-room.ts";
import { accountItemReason, accountStorageGate, depositCheck, depositLimit, moveModeOf, moveQty, MOVE_MODES, usedStorageSlots, withdrawLimit, type MoveLimit, type MoveMode } from "../logic/storage.ts";
import type { BulkKeep, BulkKind } from "../logic/storage-bulk.ts";
import { bagGridLines, bulkKeep, bulkPreview, gridCellCount, isFiltering, NO_FILTER, storageGridCells, type BulkPreview, type StorageFilter } from "../logic/storage-view.ts";
import { itemName, TH } from "../logic/text-th.ts";
import type { StorageView } from "../scenes/storage-control.ts";
import type { BagLine } from "../view/renderer.ts";
import type { ItemCardLine } from "../logic/item-card.ts";
import { itemIcon } from "./item-icon.ts";
import { hoverItem, isUpgrade, itemTip } from "./item-hover.ts";
import { MoveBox } from "./move-box.ts";
import { upgradeMark } from "./upgrade-mark.ts";
import { keepInside } from "./shop-d2.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-storage-a-style";
/** ผังของภาพ A (1600×900) · ย่อ/ขยายทั้งผังให้พอดีจอ */
const CANVAS = { width: 1600, height: 900 } as const;

export interface StorageWindowDeps {
  /** ฝากกองนี้จำนวนนี้ (ส่งต่อไป StorageControl) */
  onDeposit(stackId: string, qty: number): void;
  onWithdraw(slot: number, qty: number): void;
  /** ผู้เล่นปิดเอง (Esc ปุ่มปิด) */
  onClose(): void;
  /** ฝากทั้งหมด / ถอนทั้งหมด หลังผู้เล่นยืนยัน · keep = เฉพาะชนิดที่ตรงคำค้น/หมวดที่แสดงอยู่ (ไม่ส่ง = ทุกชนิด) */
  onDepositAll(keep?: BulkKeep): void;
  onWithdrawAll(keep?: BulkKeep): void;
  /** หน้าต่างปิดไม่ว่าด้วยเหตุใด (ผู้เล่น เดินห่าง ย้ายห้อง): หยุดคิวที่ค้าง */
  onClosed?(): void;
  onScope?(scope:StorageScope):void;
  onAccess?(action:AccountStorageAction):void;
}

type Side = "storage" | "bag";

interface SideParts {
  panel: HTMLElement;
  bar: HTMLElement;
  used: HTMLElement;
  max: HTMLElement;
  search: HTMLInputElement;
  category: HTMLSelectElement;
  grid: HTMLDivElement;
  empty: HTMLElement;
  label: HTMLElement;
  labelText: HTMLElement;
  all: HTMLButtonElement;
  filter: StorageFilter;
  tools:HTMLElement;
  wrap:HTMLElement;
  actions:HTMLElement;
}

export class StorageWindow {
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly sides: Record<Side, SideParts>;
  private readonly confirmBox: HTMLElement;
  private readonly confirmTitle: HTMLElement;
  private readonly confirmBody: HTMLElement;
  private readonly confirmYes: HTMLButtonElement;
  private confirmKind: BulkKind | undefined;
  /** (G7.162) กล่องใส่จำนวน และช่องที่กล่องเปิดให้ */
  private readonly box: MoveBox;
  private boxOf: { side: Side; id: string } | undefined;
  /** คลิกเปล่าแล้วย้ายเท่าไร (ปุ่มใต้หน้าต่างคลัง) */
  private picked: MoveMode = "all";
  private opened = false;
  private busy = false;
  private view: StorageView | undefined;
  private bag: BagLine[] = [];
  private scopeTabs!:HTMLElement;
  private accountGate!:HTMLElement;
  private accountStatus!:HTMLElement;
  private mobileNav!:HTMLElement;

  constructor(
    host: HTMLElement,
    private readonly deps: StorageWindowDeps,
  ) {
    ensureStyle();
    this.root = el("div", "sta-win", host);
    this.root.hidden = true;
    this.stage = el("div", "sta-stage", this.root);
    this.mobileNav=el("div","sta-mobile-nav",this.stage);
    for(const [side,label] of [["storage","คลัง"],["bag","กระเป๋า"]] as const){const b=el("button","sta-pale",this.mobileNav);b.type="button";b.textContent=label;b.onclick=()=>this.stage.dataset.side=side;}
    const close=el("button","sta-pale",this.mobileNav);close.type="button";close.textContent="ปิด";close.onclick=()=>this.deps.onClose();
    this.stage.dataset.side="storage";
    this.sides = { storage: this.buildSide("storage"), bag: this.buildSide("bag") };
    // ยืนยันฝาก/ถอนทั้งหมด (กล่องกลางจอ ใช้กรอบและปุ่มชุดเดียวกับภาพ A)
    this.confirmBox = el("div", "sta-confirm", this.stage);
    this.confirmBox.hidden = true;
    keepInside(this.confirmBox);
    this.confirmBox.addEventListener("click", (e) => {
      // (G8.13 แชมป์ 23 ธ.ค.) คลิกที่สองของการดับเบิลคลิกปุ่มทั้งหมดตกบนพื้นหลัง: ไม่ปิดกล่องที่เพิ่งเปิด
      if (e.target === this.confirmBox && performance.now() - this.confirmAt > CONFIRM_GRACE_MS) this.hideConfirm();
    });
    const card = el("section", "sta-panel sta-confirm-card", this.confirmBox);
    card.setAttribute("role", "alertdialog");
    keepInside(card);
    this.confirmTitle = el("header", "", card);
    const body = el("section", "", card);
    this.confirmBody = el("div", "sta-confirm-body", body);
    const row = el("div", "sta-confirm-row", body);
    const no = el("button", "sta-pale", row);
    no.type = "button";
    no.textContent = TH.storage.confirm.no;
    no.addEventListener("click", () => this.hideConfirm());
    this.confirmYes = el("button", "sta-gold", row);
    this.confirmYes.type = "button";
    this.confirmYes.textContent = TH.storage.confirm.yes;
    this.confirmYes.addEventListener("click", () => this.acceptConfirm());
    // คลิกที่สองของดับเบิลคลิกปุ่มในกล่องตกบนช่องของใต้กล่อง: ไม่ย้ายของ
    this.box = new MoveBox(this.root, () => {
      this.boxOf = undefined;
      this.slotGuardUntil = performance.now() + CONFIRM_GRACE_MS;
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }

  open(view: StorageView): void {
    this.view = view;
    if (!this.opened) {
      // ข้อความที่แจ้งก่อนเปิดหน้าต่างไม่ต้องแสดงซ้ำ
      this.msgId = view.message?.id ?? 0;
      this.opened = true;
      this.stage.dataset.side="storage";
      this.root.hidden = false;
      document.addEventListener("keydown", this.onKey, true);
      window.addEventListener("resize", this.onResize);
      this.layout();
    }
    this.busy = view.busy;
    this.render();
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.root.hidden = true;
    this.view = undefined;
    itemTip().hide();
    clearTimeout(this.msgTimer);
    this.hideConfirm();
    this.box.close();
    document.removeEventListener("keydown", this.onKey, true);
    window.removeEventListener("resize", this.onResize);
    this.deps.onClosed?.();
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  /** คลังหรือสถานะรอเปลี่ยน (ถ้ายังเปิดอยู่) · (G8.37) คืน true = ข้อความล่าสุดของ view แสดงอยู่ที่แถวปุ่มของหน้าต่าง */
  update(view: StorageView): boolean {
    if (!this.opened) return false;
    this.view = view;
    this.busy = view.busy;
    this.render();
    return view.message !== undefined && this.saidId === view.message.id;
  }

  setBag(lines: readonly BagLine[]): void {
    this.bag = lines.filter((l) => depositCheck({ stackId: l.stackId, itemTypeId: l.itemTypeId ?? "", locked: l.locked }) !== "wallet");
    if (this.opened) this.render();
  }

  // ---------- สร้าง ----------

  private buildSide(side: Side): SideParts {
    const isBag = side === "bag";
    const title = isBag ? "กระเป๋าของฉัน" : TH.storage.title;
    const panel = el("section", `sta-panel sta-${side}`, this.stage);
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", title);
    keepInside(panel);
    panel.addEventListener("dragover",e=>{if(!this.busy && e.dataTransfer?.types.includes("application/x-upclass-storage"))e.preventDefault();});
    panel.addEventListener("drop",e=>{
      if(this.busy||!e.dataTransfer||this.view?.scope==="account"&&accountStorageGate(this.view.storage.account))return;
      try{
        const raw=JSON.parse(e.dataTransfer.getData("application/x-upclass-storage")) as {side:Side;id:string;itemTypeId:string;scope:StorageScope};
        if(raw.side===side || raw.scope!==(this.view?.scope??"character"))return;
        const item=this.held(raw.side,raw.id);
        if(!item||item.line.itemTypeId!==raw.itemTypeId)return;
        e.preventDefault();this.slotGuardUntil=performance.now()+300;
        item.send(item.line.qty);
      }catch{}
    });

    const head = el("header", "", panel);
    const ico = el("i", "sta-hud", head);
    ico.style.backgroundPosition = `${((isBag ? ICON.bag : ICON.chest) % 5) * 25}% ${Math.floor((isBag ? ICON.bag : ICON.chest) / 5) * 25}%`;
    ico.setAttribute("aria-hidden", "true");
    el("span", "sta-title", head).textContent = title;
    const cap = el("div", "sta-capacity", head);
    const track = el("div", "", cap);
    const bar = el("i", "", track);
    const used = el("b", "", cap);
    const max = el("span", "sta-max", cap);
    if (isBag) {
      const close = el("button", "sta-close", head);
      close.type = "button";
      close.setAttribute("aria-label", TH.storage.close);
      img(questArt(QUEST_UI.close), "", close);
      close.addEventListener("click", () => this.deps.onClose());
    }

    const body = el("section", "", panel);
    if(!isBag){
      this.scopeTabs=el("div","sta-scope-tabs",body);
      for(const [scope,label] of [["character","คลังตัวละคร"],["account","คลังรวมบัญชี"]] as const){
        const button=el("button","sta-pale",this.scopeTabs);button.type="button";button.textContent=label;button.dataset.scope=scope;
        button.onclick=()=>{if(this.busy)return;this.hideConfirm();this.box.close();this.deps.onScope?.(scope);};
      }
      this.accountStatus=el("div","sta-account-status",body);this.accountStatus.hidden=true;
      this.accountGate=el("div","sta-account-gate",body);this.accountGate.hidden=true;
    }
    const tools = el("div", "sta-tools", body);
    const searchBox = el("label", "sta-search", tools);
    el("i", "", searchBox);
    const search = el("input", "", searchBox);
    search.type = "search";
    search.placeholder = isBag ? TH.storage.bagSearch : TH.storage.storageSearch;
    search.setAttribute("aria-label", search.placeholder);
    search.autocomplete = "off";
    search.spellcheck = false;
    const menu = el("label", "sta-menu", tools);
    const category = el("select", "", menu);
    category.setAttribute("aria-label", TH.storage.categoryLabel(side));
    for (const c of V88_CATEGORIES) {
      const o = el("option", "", category);
      o.value = c;
      o.textContent = c === "all" ? TH.storage.allCategories : (TH.v88.categories[c] ?? c);
    }
    el("em", "", menu);

    const wrap = el("div", "sta-grid-wrap", body);
    const grid = el("div", "sta-grid", wrap);
    grid.setAttribute("role", "grid");
    grid.setAttribute("aria-label", title);
    const empty = el("p", "sta-empty", wrap);
    empty.textContent = TH.storage.noMatch;
    empty.hidden = true;

    const actions = el("div", "sta-actions", body);
    const label = el("div", "sta-label", actions);
    if (isBag) label.appendChild(arrow(true));
    const labelText = el("span", "", label);
    labelText.textContent = isBag ? TH.storage.toStorage : TH.storage.toBag;
    if (!isBag) label.appendChild(arrow(false));
    const all = el("button", "sta-gold", actions);
    all.type = "button";
    all.textContent = isBag ? TH.storage.bulk.depositAll : TH.storage.bulk.withdrawAll;
    all.addEventListener("click", () => this.askConfirm(isBag ? "deposit" : "withdraw"));

    const foot = el("footer", "", panel);
    if (isBag) {
      img(d2Art("badge-locked"), "sta-badge", foot);
      el("span", "", foot).textContent = TH.storage.lockedHint;
    } else {
      this.amountPicker(foot);
    }

    const parts: SideParts = { panel, bar, used, max, search, category, grid, empty, label, labelText, all, filter: { ...NO_FILTER },tools,wrap,actions };
    search.addEventListener("input", () => {
      parts.filter = { ...parts.filter, query: search.value };
      this.render();
    });
    category.addEventListener("change", () => {
      parts.filter = { ...parts.filter, category: category.value as V88Category };
      this.render();
    });
    return parts;
  }

  // ---------- ยืนยันทั้งหมด ----------

  private preview(kind: BulkKind): BulkPreview | undefined {
    const view = this.view;
    if (!view) return undefined;
    if(view.scope==="account" && accountStorageGate(view.storage.account))return undefined;
    const allowed=(id:string)=>view.scope!=="account"||!accountItemReason(view.storage.account,id,kind);
    return bulkPreview(kind,this.bag.filter(l=>allowed(l.itemTypeId??"")),{...view.storage,stacks:view.storage.stacks.filter(l=>allowed(l.itemTypeId))},this.sides[kind==="deposit"?"bag":"storage"].filter,itemName);
  }

  private askConfirm(kind: BulkKind): void {
    if (this.busy) return;
    const p = this.preview(kind);
    if (!p || p.move === 0) return;
    const filtered = isFiltering(this.sides[kind === "deposit" ? "bag" : "storage"].filter);
    this.confirmKind = kind;
    this.confirmTitle.textContent = TH.storage.confirm.title(kind);
    this.confirmBody.replaceChildren();
    el("p", "sta-confirm-main", this.confirmBody).textContent = TH.storage.confirm.body(kind, p.move, filtered);
    if (p.locked > 0) el("p", "", this.confirmBody).textContent = TH.storage.confirm.locked(p.locked);
    if (filtered && p.hidden > 0) el("p", "", this.confirmBody).textContent = TH.storage.confirm.hidden(p.hidden);
    this.confirmBox.hidden = false;
    this.confirmAt = performance.now();
    this.confirmYes.focus();
  }

  private acceptConfirm(): void {
    const kind = this.confirmKind;
    this.hideConfirm();
    if (!kind || this.busy) return;
    const keep = bulkKeep(this.sides[kind === "deposit" ? "bag" : "storage"].filter, itemName);
    if (kind === "deposit") this.deps.onDepositAll(keep);
    else this.deps.onWithdrawAll(keep);
  }

  /** เวลาที่เปิดกล่องยืนยันล่าสุด (กันคลิกที่สองของดับเบิลคลิกปิดกล่อง) */
  private confirmAt = 0;

  /** (G8.13) ข้อความล่าสุดของคลังที่ยังไม่หมดเวลาแสดง (นับจากที่หน้าต่างเห็นครั้งแรก) */
  private msgId = 0;
  /** (G8.37) ข้อความที่แถวปุ่มแสดงอยู่ตอนนี้ (0 = ไม่มี) */
  private saidId = 0;
  private msgUntil = 0;
  private msgTimer: ReturnType<typeof setTimeout> | undefined;

  private freshMessage(view: StorageView): StorageView["message"] {
    const m = view.message;
    if (!m) return undefined;
    const now = performance.now();
    if (m.id !== this.msgId) {
      this.msgId = m.id;
      this.msgUntil = now + MESSAGE_MS;
      clearTimeout(this.msgTimer);
      this.msgTimer = setTimeout(() => this.render(), MESSAGE_MS + 30);
    }
    return now < this.msgUntil ? m : undefined;
  }

  /** (G8.13 แชมป์ 23 ธ.ค.) คลิกที่สองของการดับเบิลคลิกปุ่มใช่/ไม่ ตกลงบนช่องของใต้กล่องหลังกล่องปิด: ไม่นับเป็นการย้ายของ */
  private slotGuardUntil = 0;

  private slotGuarded(): boolean {
    return performance.now() < this.slotGuardUntil;
  }

  /** (G7.131) ของออกแล้วชิ้นถัดไปเลื่อนมาอยู่ช่องเดิม: คลิกที่สองของดับเบิลคลิกไม่ย้ายชิ้นนั้น (กองเดิมหรือช่องอื่นคลิกต่อได้ทันที) */
  private lastMove: { cell: HTMLElement; id: string; at: number } | undefined;

  /** (G7.162) ครึ่งกอง: ดับเบิลคลิกต้องไม่ย้ายครึ่งของครึ่งต่อ */
  private moveOnce(cell: HTMLElement, id: string, how: MoveMode): boolean {
    const now = performance.now();
    const last = this.lastMove;
    if (last && last.cell === cell && (last.id !== id || how === "half") && now - last.at < DOUBLE_CLICK_MS) return false;
    this.lastMove = { cell, id, at: now };
    return true;
  }

  private hideConfirm(): void {
    if (!this.confirmBox.hidden) this.slotGuardUntil = performance.now() + CONFIRM_GRACE_MS;
    this.confirmKind = undefined;
    this.confirmBox.hidden = true;
  }

  // ---------- วาด ----------

  private render(): void {
    const view = this.view;
    if (!this.opened || !view) return;
    this.root.classList.toggle("busy", this.busy);
    const s = this.sides.storage;
    const b = this.sides.bag;
    const shared=view.scope==="account";
    const personalLocked=!shared&&view.storage.personalUnlocked===false;
    const gate=shared?accountStorageGate(view.storage.account):personalLocked&&view.storage.stacks.length===0?"personal-locked":undefined;
    this.root.classList.toggle("sta-shared",shared);
    this.root.classList.toggle("sta-locked-account",!!gate);
    for(const button of this.scopeTabs.querySelectorAll<HTMLButtonElement>("button")){button.classList.toggle("selected",button.dataset.scope===(shared?"account":"character"));button.disabled=this.busy;}
    this.accountStatus.hidden=(!shared&&!personalLocked)||!!gate;this.accountStatus.textContent=personalLocked?"ยังไม่ปลดล็อก · ถอนได้เฉพาะของเดิม": "ปลดล็อกแล้ว · Base Lv.30 · เฉพาะไอเทมที่โอนได้";
    this.accountGate.hidden=!gate;
    s.tools.hidden=s.wrap.hidden=s.actions.hidden=!!gate;
    if(gate) {
      if(personalLocked){
        const box=this.accountGate, account=view.storage.account;box.replaceChildren();
        const icon=el("i","sta-hud sta-vault-lock",box);icon.style.backgroundPosition=`${(ICON.chest%5)*25}% ${Math.floor(ICON.chest/5)*25}%`;
        el("h2","",box).textContent="คลังตัวละคร";
        el("strong","sta-vault-status",box).textContent="ยังไม่ปลดล็อก";
        const rows=el("div","sta-gate-rows",box);
        const row=(title:string,value:string,done:boolean)=>{const r=el("div",done?"complete":"",rows);el("span","",r).textContent=title;el("b","",r).textContent=value;};
        row("Base Lv.10",`${account?.level??0} / 10`,(account?.level??0)>=10);
        const changed=!!account&&account.role!=="novice"&&account.role!=="hunter-trainee";
        row("เปลี่ยนอาชีพ",changed?"สำเร็จแล้ว":"ยังไม่เปลี่ยนอาชีพ",changed);
        row("คุยกับเรน","รอทำภารกิจ",false);
        el("p","",box).textContent="ทำภารกิจสำเร็จ รับใบขยายคลัง +5 ช่อง 1 ใบทางจดหมาย";
      }
      else this.renderGate(view);
    }
    const usedStore = usedStorageSlots(view.storage);
    this.capacity(s, usedStore, view.storage.maxSlots);
    this.capacity(b, bagLoad(this.bag), bagLimit(), "WT");

    const run = view.bulk;
    const msg = this.freshMessage(view);
    this.saidId = 0;
    for (const [side, parts, idle] of [["storage", s, TH.storage.toBag], ["bag", b, TH.storage.toStorage]] as const) {
      const running = run && (run.kind === "deposit") === (side === "bag");
      const say = !running && msg?.side === side ? msg : undefined;
      if (say) this.saidId = say.id;
      parts.labelText.textContent = running ? TH.storage.bulk.running(run.kind, run.done, run.total) : say ? say.text : idle;
      parts.label.classList.toggle("msg", !!say);
      parts.label.classList.toggle("warn", !!say?.warn);
    }
    s.all.disabled = this.busy || (this.preview("withdraw")?.move ?? 0) === 0;
    b.all.disabled = this.busy || personalLocked || !!gate || (this.preview("deposit")?.move ?? 0) === 0;
    if (this.busy) this.hideConfirm();

    const oldCells = storageGridCells(view.storage, s.filter, itemName);
    const cells=oldCells.slice(0,view.storage.maxSlots);
    const shownStore = cells.filter((c) => c.stack).length;
    s.empty.hidden = !(isFiltering(s.filter) && shownStore === 0 && view.storage.stacks.length > 0);
    this.fill(s.grid, cells.length, (slot, i) => {
      const st = cells[i]?.stack;
      this.paint(slot, st ? { ...st, key: `s${st.slot}`, itemTypeId: st.itemTypeId, qty: st.qty, name: itemName(st.itemTypeId), level: st.forgeLevel } : undefined);
      const reason=shared&&st?accountItemReason(view.storage.account,st.itemTypeId,"withdraw"):undefined;
      this.markRestricted(slot,reason);
      if (st) slot.dataset.slot = String(st.slot);
      else delete slot.dataset.slot;
    }, "storage");

    const lines = bagGridLines(this.bag, b.filter);
    b.empty.hidden = !(isFiltering(b.filter) && lines.length === 0 && this.bag.length > 0);
    this.fill(b.grid, gridCellCount(lines.length), (slot, i) => {
      const l = lines[i];
      this.paint(slot, l ? { ...l, key: l.stackId, itemTypeId: l.itemTypeId ?? "", qty: l.qty, name: l.name, level: l.forgeLevel, locked: l.locked === true } : undefined);
      const reason=personalLocked&&l?"personal-locked":shared&&!gate&&l?accountItemReason(view.storage.account,l.itemTypeId??"","deposit"):undefined;
      this.markRestricted(slot,reason);
      if (l) slot.dataset.stack = l.stackId;
      else delete slot.dataset.stack;
    }, "bag");
    if (this.boxOf) {
      const now = this.held(this.boxOf.side, this.boxOf.id);
      this.box.refresh(now?.line, now?.limit);
    }
  }

  private markRestricted(slot:HTMLElement,reason?:string):void{
    slot.classList.toggle("sta-restricted",!!reason);
    if(reason){slot.title=TH.storage.reasons[reason]??reason;if(!slot.querySelector(".sta-blocked"))el("span","sta-blocked",slot).textContent="🔒";}
    else{slot.removeAttribute("title");slot.querySelector(".sta-blocked")?.remove();}
    slot.draggable=!reason&&!!slot.dataset.key&&!slot.classList.contains("locked")&&!(this.view?.scope==="account"&&accountStorageGate(this.view.storage.account));
  }

  private renderGate(view:StorageView):void{
    const account=view.storage.account;
    const gate=this.accountGate;gate.replaceChildren();
    const icon=el("i","sta-hud sta-vault-lock",gate);icon.style.backgroundPosition=`${(ICON.chest%5)*25}% ${Math.floor(ICON.chest/5)*25}%`;
    el("h2","",gate).textContent="คลังรวมบัญชี";
    el("strong","sta-vault-status",gate).textContent=account?.unlocked?"บัญชีปลดล็อกแล้ว · ตัวละครยังไม่ถึงเงื่อนไข":"🔒 ยังไม่ปลดล็อก";
    const rows=el("div","sta-gate-rows",gate);
    const row=(label:string,value:string,done:boolean)=>{const r=el("div",done?"complete":"",rows);el("span","",r).textContent=label;el("b","",r).textContent=value;};
    row("Base Lv.30",`${account?.level??0} / ${ACCOUNT_STORAGE_LEVEL}`,!!account&&account.level>=ACCOUNT_STORAGE_LEVEL);
    const quest=account?.quest??0;
    row("ภารกิจเจ้าหน้าที่คลัง",quest===3?"สำเร็จแล้ว":quest===1?"ฝากไอเทมในคลังตัวละคร":quest===2?"ถอนไอเทมจากคลังตัวละคร":"ยังไม่สำเร็จ",quest===3);
    row("ค่าปลดล็อกครั้งเดียว",account?.unlocked?"ชำระแล้ว":`🪙 ${formatCount(ACCOUNT_STORAGE_FEE)} (มี ${formatCount(account?.coins??0)})`,!!account&&(account.unlocked||account.coins>=ACCOUNT_STORAGE_FEE));
    el("p","",gate).textContent="ตัวละครทุกตัวต้องมี Base Lv.30 จึงจะฝาก–ถอนได้";
    const buttons=el("div","sta-gate-buttons",gate);
    const start=el("button","sta-pale",buttons);start.type="button";start.textContent=quest===0?"เริ่มภารกิจกับเรน":"ไปคลังตัวละคร";
    start.disabled=this.busy||!account||account.level<ACCOUNT_STORAGE_LEVEL||quest===3||account.unlocked;
    start.onclick=()=>quest===0?this.deps.onAccess?.("start"):this.deps.onScope?.("character");
    const unlock=el("button","sta-gold",buttons);unlock.type="button";unlock.textContent="ปลดล็อกคลังรวม";unlock.disabled=this.busy||!account||account.unlocked||account.level<ACCOUNT_STORAGE_LEVEL||quest!==3||account.coins<ACCOUNT_STORAGE_FEE;unlock.onclick=()=>this.deps.onAccess?.("unlock");
  }

  /** ของในช่องนี้ตอนนี้ (ตัวจัดการของช่องสร้างครั้งเดียว จึงอ่านคลังและกระเป๋าตอนคลิกเสมอ) */
  private held(side: Side, id: string | undefined): { id: string; line: ItemCardLine & { qty: number }; limit: MoveLimit; send(qty: number): void } | undefined {
    const store = this.view?.storage;
    if (id === undefined || !store) return undefined;
    if (side === "bag") {
      const l = this.bag.find((x) => x.stackId === id);
      const open = l && depositCheck({ stackId: l.stackId, itemTypeId: l.itemTypeId ?? "", locked: l.locked }) === "ok";
      return l && { id, line: l, limit: open ? depositLimit(store, { itemTypeId: l.itemTypeId ?? "", qty: l.qty }) : { max: 0, why: "have" }, send: (qty) => this.deps.onDeposit(id, qty) };
    }
    const st = store.stacks.find((x) => x.slot === Number(id));
    return st && { id, line: { ...st, name: itemName(st.itemTypeId) }, limit: withdrawLimit(this.bag.map((l) => ({ ...l, itemTypeId: l.itemTypeId ?? "" })), bagLimit(), st), send: (qty) => this.deps.onWithdraw(st.slot, qty) };
  }

  /** (G7.162) ฝากหรือถอนของในช่อง · ของชิ้นเดียวย้ายทันทีทุกแบบ · ไม่มีที่หรือล็อกอยู่: ส่งต่อให้ StorageControl บอกเหตุ */
  private move(side: Side, cell: HTMLElement, how: MoveMode): void {
    const it = this.held(side, idOf(side, cell));
    if (!it || this.busy || this.view?.scope==="account"&&accountStorageGate(this.view.storage.account) || this.slotGuarded() || !this.moveOnce(cell, it.id, how)) return;
    if (how === "ask" && it.line.qty > 1 && it.limit.max > 0) {
      this.boxOf = { side, id: it.id };
      this.box.open({ kind: side === "bag" ? "deposit" : "withdraw", line: it.line, limit: it.limit, go: it.send });
    } else it.send(moveQty(it.line.qty, how === "half" ? "half" : "all"));
  }

  /** (G7.162) ปุ่มเลือกว่าคลิก (แตะ) แล้วย้ายเท่าไร ใช้ทั้งฝากและถอน · คีย์ลัดเขียนไว้ในปุ่ม */
  private amountPicker(foot: HTMLElement): void {
    const W = TH.storage.amount, keys: Partial<Record<MoveMode, string>> = { half: W.halfKey, ask: W.askKey };
    el("span", "", foot).textContent = W.click;
    const buttons = MOVE_MODES.map((mode) => {
      const b = el("button", "sta-amount", foot);
      b.type = "button";
      b.append(W[mode]);
      if (keys[mode]) el("kbd", "", b).textContent = keys[mode];
      b.addEventListener("click", () => pick(mode));
      return b;
    });
    const pick = (mode: MoveMode) => {
      this.picked = mode;
      buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(MOVE_MODES[i] === mode)));
    };
    pick(this.picked);
  }

  private capacity(p: SideParts, used: number, max: number, unit?: string): void {
    p.bar.style.width = `${max > 0 ? Math.min(100, (used * 100) / max) : 0}%`;
    p.used.textContent = formatCount(used);
    p.max.textContent = unit ? `/ ${formatCount(max)} ${unit}` : TH.storage.slotsOf(max);
    p.panel.setAttribute("aria-description", unit ? loadText(used, max) : TH.storage.slots(used, max));
  }

  private fill(grid: HTMLElement, count: number, paint: (slot: HTMLElement, i: number) => void, side: Side): void {
    const line = (cell: HTMLElement) => this.held(side, idOf(side, cell))?.line;
    while (grid.childElementCount < count) {
      const slot = el("div", "sta-slot", grid);
      slot.setAttribute("role", "gridcell");
      slot.addEventListener("dragstart",e=>{
        const item=this.held(side,idOf(side,slot));
        if(this.busy||!item||!e.dataTransfer||!slot.draggable||slot.classList.contains("sta-restricted")||slot.classList.contains("locked")){e.preventDefault();return;}
        itemTip().hide(slot);e.dataTransfer.setData("application/x-upclass-storage",JSON.stringify({side,id:item.id,itemTypeId:item.line.itemTypeId,scope:this.view?.scope??"character"}));e.dataTransfer.effectAllowed="move";
      });
      slot.addEventListener("dragend",()=>{this.slotGuardUntil=performance.now()+300;});
      // (G7.113) คลิกย้ายของ: ปิดกล่องของชิ้นเดิมก่อน (ของออกจากช่องแล้ว)
      slot.addEventListener("click", (e) => {
        itemTip().hide(slot);
        this.move(side, slot, moveModeOf(e, this.picked));
      });
      // (G7.162) คลิกขวา = ใส่จำนวน · จอสัมผัสกดค้างเป็นกล่องรายละเอียดอยู่แล้ว
      slot.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (touchMode()) return;
        itemTip().hide(slot);
        this.move(side, slot, "ask");
      });
      // (G7.113) ชี้ค้าง ~100 ms = กล่องรายละเอียดชุดเดียวกับกระเป๋า (ทั้งฝั่งคลังและฝั่งกระเป๋า)
      hoverItem(slot, () => (this.opened && !this.busy ? line(slot) : undefined));
    }
    while (grid.childElementCount > count) grid.lastElementChild?.remove();
    [...grid.children].forEach((node, i) => paint(node as HTMLElement, i));
  }

  private paint(slot: HTMLElement, item: { quality?: BagLine["quality"]; key: string; itemTypeId: string; qty: number; name: string; level?: number; locked?: boolean } | undefined): void {
    const better = isUpgrade(item && { itemTypeId: item.itemTypeId, name: item.name, quality: item.quality, forgeLevel: item.level }); // (G7.129) ▲ มุมช่อง
    const key = item ? `${item.key}|${item.quality?.instanceId}|${item.level ?? 0}|${item.itemTypeId}|${item.qty}|${item.locked ? 1 : 0}|${better ? 1 : 0}` : "";
    if (slot.dataset.key === key) return;
    slot.dataset.key = key;
    slot.replaceChildren();
    paintQuality(slot, item);
    if (!item) {
      slot.className = "sta-slot empty";
      slot.removeAttribute("aria-label");
      slot.removeAttribute("title");
      return;
    }
    slot.className = `sta-slot${item.locked ? " locked" : ""}`;
    const icon = itemIcon(item.itemTypeId, slot, 56, "sta-ico", 64);
    icon.style.width = icon.style.height = "87%";
    if (item.level) el("strong", "", slot).textContent = "+" + item.level;
    else if (item.qty > 1) el("strong", "", slot).textContent = formatCount(item.qty);
    if (item.locked) img(d2Art("badge-locked"), "sta-badge", slot);
    if (better) upgradeMark(slot);
    const label = `${item.name} ${formatCount(item.qty)}${better ? ` ${TH.compare.mark}` : ""}`;
    slot.setAttribute("aria-label", label);
    // (G7.113) ชื่อ ระดับ ออปชัน อยู่ในกล่องที่ขึ้นตอนชี้แล้ว ไม่ให้ป้ายของเบราว์เซอร์ขึ้นซ้อน
    slot.removeAttribute("title");
  }

  // ---------- จัดวาง ----------

  private layout(): void {
    const mobile=touchMode()&&window.innerWidth<700;
    this.root.classList.toggle("sta-mobile",mobile);
    if(mobile){this.stage.style.transform="none";return;}
    const host = this.root.parentElement;
    const r = host?.getBoundingClientRect();
    const w = r?.width || window.innerWidth;
    const h = r?.height || window.innerHeight;
    const scale = Math.max(0.1, Math.min(w / CANVAS.width, h / CANVAS.height));
    const x = Math.round((w - CANVAS.width * scale) / 2);
    const y = Math.round((h - CANVAS.height * scale) / 2);
    this.stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }

  /** Esc: ปิดกล่องยืนยันก่อน แล้วค่อยปิดหน้าต่าง (จับก่อนเกม จะได้ไม่ปิดสองชั้นพร้อมกัน) */
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !this.opened || this.box.isOpen) return; // กล่องใส่จำนวนปิดตัวเอง
    e.stopPropagation();
    if (!this.confirmBox.hidden) this.hideConfirm();
    else this.deps.onClose();
  };

  private readonly onResize = () => this.layout();

  // ---------- สำหรับสคริปต์ทดสอบ ----------

  read() {
    const filled = (g: HTMLElement, attr: string) => g.querySelectorAll(`[data-${attr}]`).length;
    const s = this.sides.storage;
    const b = this.sides.bag;
    return {
      open: this.opened,
      busy: this.busy,
      depositAllDisabled: b.all.disabled,
      withdrawAllDisabled: s.all.disabled,
      progress: this.view?.bulk ? (this.view.bulk.kind === "deposit" ? b.labelText : s.labelText).textContent ?? "" : "",
      slotsText: `${s.used.textContent} ${s.max.textContent}`,
      storageCells: s.grid.childElementCount,
      storageFilled: filled(s.grid, "slot"),
      bagFilled: filled(b.grid, "stack"),
      bag: [...b.grid.children].map((n) => (n as HTMLElement).dataset).filter((d) => d.stack).map((d) => d.key ?? ""),
      confirmOpen: !this.confirmBox.hidden,
      status: [s.label, b.label].filter((l) => l.classList.contains("msg")).map((l) => l.textContent ?? "").join(" | "),
      confirmText: this.confirmBody.textContent ?? "",
      picked: this.picked,
      box: this.box.read(),
    };
  }
}

/** (G8.13) เวลาที่ข้อความแจ้งค้างบนแถวปุ่มของหน้าต่าง (นานกว่าข้อความกลางจอเล็กน้อย) */
const MESSAGE_MS = 4000;

/** (G8.13) ช่วงหลังเปิดกล่องยืนยันที่คลิกพื้นหลังไม่ปิดกล่อง · ยาวกว่าระยะดับเบิลคลิกของ Windows (500 ms) เล็กน้อย */
const CONFIRM_GRACE_MS = 600;

/** (G7.131) ระยะดับเบิลคลิกของ Windows และการแตะสองครั้ง */
const DOUBLE_CLICK_MS = 500;

/** รหัสกองหรือเลขช่องคลังที่ช่องนี้แสดงอยู่ */
const idOf = (side: Side, cell: HTMLElement): string | undefined => cell.dataset[side === "bag" ? "stack" : "slot"];

function arrow(left: boolean): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "24");
  svg.setAttribute("height", "18");
  svg.setAttribute("viewBox", "0 0 24 18");
  svg.setAttribute("aria-hidden", "true");
  if (left) svg.classList.add("left");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M2 9h19m-7-7 7 7-7 7");
  for (const [k, v] of [["stroke", "currentColor"], ["fill", "none"], ["stroke-width", "3"], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]]) path.setAttribute(k!, v!);
  svg.appendChild(path);
  return svg;
}

/** สไตล์คัดจาก previews/storage-ui/style.css (แบบ A) · ชื่อคลาสขึ้นต้น sta- ไม่ชนหน้าต่างอื่น */
function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const board = questArt(QUEST_UI.board);
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.sta-win{position:absolute;inset:0;z-index:6;pointer-events:none;overflow:hidden;user-select:none;-webkit-user-select:none}
.sta-win[hidden],.sta-win [hidden]{display:none!important}
.sta-win *{box-sizing:border-box}
.sta-stage{position:absolute;left:0;top:0;width:${CANVAS.width}px;height:${CANVAS.height}px;transform-origin:0 0;display:flex;align-items:center;justify-content:center;gap:18px;font:500 18px/1.4 Prompt,"Noto Sans Thai",system-ui,sans-serif;color:#382b23;white-space:nowrap}
.sta-panel{pointer-events:auto;position:relative;isolation:isolate;width:653px;border:solid transparent;border-width:74px 59px 72px}
.sta-panel::before{content:"";position:absolute;inset:-74px -59px -72px;z-index:-1;pointer-events:none;border:solid transparent;border-width:74px 59px 72px;border-image:url("${board}") 120 96 116 fill;background:${boardPaperBacking({ top: 74, side: 59, bottom: 72 })};filter:drop-shadow(0 6px 0 #20120ba6) drop-shadow(0 9px 18px #10080580)}
.sta-panel>header,.sta-panel>footer{position:absolute;left:-15px;right:-15px;display:flex;align-items:center;gap:12px;color:#fff3d5}
.sta-panel>header{top:-66px;height:60px;font-size:26px;font-weight:600;text-shadow:0 2px #0a241f}
.sta-bag>header{padding-right:62px}
.sta-panel>footer{bottom:-63px;height:49px;font-size:16px;justify-content:center}
.sta-hud{width:44px;height:44px;flex:none;background:url("${HUD_ASSETS.icons.url}") no-repeat;background-size:500% 500%}
.sta-close{position:absolute;right:0;width:37px;height:37px;padding:0;border:0;background:none;cursor:pointer}
.sta-close img{width:100%;height:100%;display:block}
.sta-capacity{display:flex;align-items:center;gap:6px;margin-left:auto;font-size:16px;font-weight:500;color:#ffedb4;text-shadow:none}
.sta-capacity>div{width:98px;height:12px;border-radius:14px;background:#102923;border:2px solid #091e18;box-shadow:0 0 0 1px #e9be7877;margin-right:5px;overflow:hidden}
.sta-capacity i{display:block;height:100%;background:linear-gradient(#a1ecad,#45b686);border-radius:14px}
.sta-capacity b{font-size:19px}
.sta-panel>section{margin:0 -20px;padding:22px 0 31px}.sta-stage>.sta-panel>section{height:620px;box-sizing:border-box}.touch-ui .sta-stage>.sta-panel>section{height:auto;min-height:0}
.sta-tools{display:flex;align-items:center;gap:12px;margin:1px 0 22px}
.sta-search,.sta-menu{position:relative;display:flex;align-items:center;height:46px;background:#fffaf0;border:1.5px solid #ab7947;border-radius:8px;padding:0 17px;font-size:17px;box-shadow:inset 0 1px 3px #81461117}
.sta-search{flex:1;color:#8b6441;gap:16px;cursor:text}
.sta-search>i{display:block;flex:none;width:16px;height:16px;border:2px solid;border-radius:50%;position:relative}
.sta-search>i:after{content:"";position:absolute;width:8px;height:2px;transform:rotate(45deg);background:currentColor;left:10px;top:13px}
.sta-search input{flex:1;min-width:0;height:100%;border:0;background:none;outline:none;font:inherit;color:#4c3727;padding:0}
.sta-search input::placeholder{color:#8b6441;opacity:1}
.sta-search input::-webkit-search-cancel-button{cursor:pointer}
.sta-menu{width:170px;padding:0;color:#4c3727}
.sta-menu select{appearance:none;-webkit-appearance:none;width:100%;height:100%;border:0;background:none;font:inherit;color:inherit;padding:0 40px 0 17px;cursor:pointer;outline:none}
.sta-menu em{position:absolute;right:18px;top:15px;width:11px;height:11px;border-right:3px solid;border-bottom:3px solid;transform:rotate(45deg);pointer-events:none}
.sta-search:focus-within,.sta-menu:focus-within{outline:3px solid #ffda80;outline-offset:2px}
.sta-grid-wrap{position:relative}
.sta-grid{display:grid;grid-template-columns:repeat(8,1fr);grid-auto-rows:min-content;gap:8px;height:${5 * 64.875 + 4 * 8 + 8 + 4}px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#b98750 transparent;padding:8px 6px 4px;margin:-8px -6px -4px}
.sta-slot{position:relative;aspect-ratio:1;background:#fffae8 linear-gradient(#fffdf0,#f8e6bb);border:2px solid #b98750;border-radius:9px;box-shadow:inset 0 0 0 3px #fffbee,0 2px #87592840;display:grid;place-items:center;cursor:pointer}
.sta-slot:hover{border-color:#145746;box-shadow:inset 0 0 0 3px #fff2a4,0 0 0 2px #dfa442}
.sta-slot.empty{background:#eddbb6a1;border-color:#cdb58c;box-shadow:inset 0 0 0 2px #fff4db83;cursor:default}
.sta-slot .sta-ico{position:absolute;object-fit:contain;pointer-events:none}
.sta-slot[data-grade]>strong{z-index:3;right:auto;bottom:auto;left:3px;top:0}
.sta-slot strong{position:absolute;right:3px;bottom:0;color:#fffdf2;font-size:16px;line-height:1.22;-webkit-text-stroke:4px #452818;paint-order:stroke fill;text-shadow:0 2px #371f15;pointer-events:none}
.sta-slot .sta-badge{position:absolute;left:-6px;top:-6px;width:26px;pointer-events:none}
.sta-win.busy .sta-slot[data-slot],.sta-win.busy .sta-slot[data-stack]{opacity:.6;cursor:progress}
.sta-empty{position:absolute;left:0;right:0;top:120px;margin:0;text-align:center;font-size:18px;color:#805839;pointer-events:none}
.sta-actions{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:24px;padding-top:18px;border-top:1px solid #c49d66}
.sta-label{display:flex;align-items:center;gap:12px;color:#15584b;font-weight:600;font-size:20px}
.sta-label svg.left{transform:rotate(180deg)}
.sta-label.msg{font-size:17px;line-height:1.3}
.sta-label.msg.warn{color:#b24a1c}
.sta-gold,.sta-pale{display:flex;align-items:center;justify-content:center;font:600 21px/1 Prompt,"Noto Sans Thai",system-ui,sans-serif;border-radius:8px;cursor:pointer;color:#472d1d}
.sta-gold{min-width:174px;height:48px;padding:0 25px;background:linear-gradient(#ffe79c,#eab251);border:2px solid #945725;box-shadow:inset 0 0 0 2px #fff1bc,0 3px 0 #84451d}
.sta-gold:hover:not(:disabled){filter:brightness(1.05)}
.sta-gold:active:not(:disabled){transform:translateY(2px);box-shadow:inset 0 0 0 2px #fff1bc,0 1px 0 #84451d}
.sta-gold:disabled{filter:grayscale(.75) opacity(.6);cursor:default}
.sta-pale{min-width:140px;height:48px;padding:0 21px;font-size:19px;background:linear-gradient(#fff9e4,#f2d79f);border:2px solid #865a31;box-shadow:inset 0 2px 1px #fff8df,0 3px 0 #654628}
.sta-panel>footer kbd{font:600 15px Prompt,"Noto Sans Thai",system-ui,sans-serif;padding:0 9px;color:#422e17;background:#ffedc4;box-shadow:0 2px 0 #bf944d;border-radius:5px}
.sta-panel>footer .sta-badge{width:26px}
.sta-amount{display:flex;align-items:center;justify-content:center;gap:8px;height:38px;padding:0 13px;border:2px solid #865a31;border-radius:8px;background:linear-gradient(#fff9e4,#f2d79f);color:#472d1d;font:600 17px/1 Prompt,"Noto Sans Thai",system-ui,sans-serif;cursor:pointer}
.sta-amount[aria-pressed=true]{background:linear-gradient(#ffe79c,#eab251);border-color:#fff1bc;box-shadow:0 0 0 2px #945725}
.sta-amount:focus-visible{outline:3px solid #ffda80;outline-offset:2px}
.sta-gold:focus-visible,.sta-pale:focus-visible,.sta-close:focus-visible{outline:3px solid #ffda80;outline-offset:2px}
.sta-mobile-nav{display:none}
.sta-scope-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:-10px 0 12px}.sta-scope-tabs button{min-width:0;height:42px;font-size:18px}.sta-scope-tabs .selected{background:linear-gradient(#ffe79c,#eab251);border-color:#945725;color:#472d1d}
.sta-storage .sta-grid{height:310px}.sta-shared .sta-storage .sta-grid{grid-template-columns:repeat(5,80px);justify-content:center;gap:8px;height:350px}.sta-shared .sta-storage .sta-grid .sta-slot{width:80px}
.sta-account-status{margin:-5px 0 8px;padding:4px 8px;background:#dce7c7;border:1px solid #a7b282;border-radius:6px;color:#27563c;font-size:14px;text-align:center}.sta-shared .sta-storage .sta-tools{margin-bottom:12px}
.sta-account-gate{height:440px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border:1px solid #c5a26c;border-radius:13px;background:linear-gradient(#fff7e4,#f5e4bc);color:#594321;padding:18px;white-space:normal;text-align:center}
.sta-vault-lock{width:70px!important;height:70px!important;display:block;position:relative}.sta-account-gate h2{font-size:25px;margin:0}.sta-vault-status{padding:4px 12px;background:#b4792a;border-radius:15px;color:#fff2cd;font-size:16px}
.sta-gate-rows{width:100%;display:grid;gap:5px;margin-top:8px}.sta-gate-rows>div{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;padding:8px 12px;border:1px solid #c4a36d;border-radius:7px;background:#fff3da;font-size:16px}.sta-gate-rows .complete{color:#275f43;background:#e5ebcf}.sta-gate-rows b{text-align:right;font-size:15px}.sta-account-gate p{font-size:14px;margin:6px 0}.sta-gate-buttons{display:flex;gap:9px;justify-content:center}.sta-gate-buttons button{font-size:16px;min-width:0;padding:0 12px}.sta-gate-buttons button:disabled{filter:grayscale(.8);opacity:.55;cursor:default}
.sta-restricted{opacity:.68;cursor:not-allowed!important}.sta-blocked{position:absolute;left:1px;top:1px;font-size:13px;background:#685b3d;color:#fff;border-radius:6px;padding:1px 3px;pointer-events:none}
.sta-mobile .sta-stage{width:100%;height:100%;transform:none!important;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:0;overflow:auto;pointer-events:auto;padding:6px;box-sizing:border-box}.sta-mobile .sta-mobile-nav{display:flex;justify-content:center;gap:7px;padding:4px;order:-2;flex:none}.sta-mobile .sta-mobile-nav button{height:36px;flex:1;min-width:0;font-size:14px;padding:0 8px}.sta-mobile .sta-panel{width:auto;border-width:62px 35px 56px;margin:0;flex:none}.sta-mobile .sta-stage[data-side="storage"] .sta-bag,.sta-mobile .sta-stage[data-side="bag"] .sta-storage{display:none}.touch-ui .sta-mobile .sta-panel>header,.touch-ui .sta-mobile .sta-panel>footer{position:relative;inset:auto;font-size:12px;gap:5px}.touch-ui .sta-mobile .sta-panel>header{height:44px;top:auto}.sta-mobile .sta-title{font-size:17px}.sta-mobile .sta-capacity>div{display:none}.sta-mobile .sta-capacity b{font-size:14px}.touch-ui .sta-mobile .sta-panel>section{margin:0;padding:6px 8px 10px;min-height:0;height:auto}.touch-ui .sta-mobile .sta-panel>footer{bottom:auto;height:40px}.sta-mobile .sta-tools{margin:4px 0 8px;gap:5px}.sta-mobile .sta-search,.sta-mobile .sta-menu{font-size:13px;height:38px;padding:0 8px}.sta-mobile .sta-menu{width:110px}.sta-mobile .sta-menu select{padding:0 23px 0 8px}.sta-mobile .sta-menu em{right:8px;width:8px;height:8px}.sta-mobile .sta-grid,.sta-mobile .sta-shared .sta-storage .sta-grid,.sta-mobile.sta-shared .sta-storage .sta-grid{grid-template-columns:repeat(5,minmax(0,1fr));height:300px;gap:5px}.sta-mobile.sta-shared .sta-storage .sta-grid .sta-slot{width:auto}.sta-mobile .sta-slot .sta-ico{max-width:90%;max-height:90%}.sta-mobile .sta-slot strong{font-size:12px}.sta-mobile .sta-actions{margin-top:8px;padding-top:8px;gap:4px}.sta-mobile .sta-label{font-size:14px;gap:3px}.sta-mobile .sta-gold,.sta-mobile .sta-pale{height:38px;min-width:0;font-size:14px;padding:0 8px}.sta-mobile .sta-scope-tabs{margin:0 0 7px;gap:5px}.sta-mobile .sta-account-gate{height:auto;min-height:350px;padding:8px}.sta-mobile .sta-gate-rows>div{font-size:12px;padding:6px}.sta-mobile .sta-gate-rows b{font-size:12px}.sta-mobile .sta-gate-buttons button{font-size:12px}.sta-mobile .sta-amount{height:32px;font-size:12px;gap:2px;padding:0 5px}.sta-mobile .sta-confirm-card{width:calc(100vw - 12px);box-sizing:border-box}.sta-mobile .sta-confirm-body{font-size:14px}.sta-mobile .sta-confirm-body .sta-confirm-main{font-size:16px}
.sta-confirm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#0719114d;pointer-events:auto}
.sta-confirm-card{width:560px}
.sta-confirm-card>header{justify-content:center}
.sta-confirm-card>section{padding:26px 0 24px;white-space:normal;text-align:center}
.sta-confirm-body{display:grid;gap:6px;font-size:18px;color:#805839}
.sta-confirm-body p{margin:0}
.sta-confirm-body .sta-confirm-main{font-size:21px;font-weight:600;color:#163f35}
.sta-confirm-row{display:flex;justify-content:center;gap:18px;margin-top:26px}
`;
  document.head.appendChild(style);
}
