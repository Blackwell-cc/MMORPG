import { MARKET_ART, marketBlock, type MarketAccess } from "../logic/market-access.ts";
import { TRADE_MIN_LEVEL } from "@upclass/shared/player-interaction.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { EQUIPMENT } from "@upclass/shared/data/equipment.ts";
import { MARKET_CATEGORIES, MARKET_DEFAULT_FILTER, MARKET_LIMIT, MARKET_MAX_PRICE, MARKET_TAX, MARKET_TIERS, marketCategory, marketLevel, marketTier, type MarketAction, type MarketCategory, type MarketFilter, type MarketItem, type MarketListing, type MarketResult, type MarketState } from "@upclass/shared/market.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { itemName } from "../logic/text-th.ts";
import { affordable, saleSum, typedNumber } from "../logic/market-amount.ts";
import { hoverItem, itemTip } from "./item-hover.ts";
import { gearMark, paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";
import { portraitInto } from "./class-portrait.ts";
import { el } from "./town-panels.ts";
import "./market-window.css";

type Tab = "buy" | "sell" | "own" | "history";
type Mutation = Exclude<MarketAction, { action: "list" }>;
const tabs: [Tab, string][] = [["buy", "ซื้อไอเทม"], ["sell", "ลงขาย"], ["own", "รายการของฉัน"], ["history", "ประวัติ"]];
const categories: Record<MarketCategory, [string, string]> = { all: ["ทั้งหมด", ""], weapon: ["อาวุธ", ITEM.travelerSword], gear: ["อุปกรณ์", "pb-meadow-coat"], use: ["ยา/ของใช้", ITEM.hpPotionM], material: ["วัตถุดิบ", ITEM.hibiscus], special: ["ไอเทมพิเศษ", ITEM.statResetCard] };
const tiers = { all: "ทุก Tier", common: "ธรรมดา", uncommon: "ดี", rare: "หายาก", epic: "มหากาพย์", legendary: "ตำนาน" };
const equipmentLevels = Object.values(EQUIPMENT).map(item => item.minLevel);
const lastLevel = Math.ceil(Math.max(50, ...equipmentLevels) / 5) * 5;
const levelChoices: [string, string][] = [...new Set([1, ...equipmentLevels, ...Array.from({length: lastLevel / 5}, (_, i) => (i + 1) * 5)])]
  .filter(level => level > 0)
  .sort((a, b) => a - b)
  .map(level => [String(level), `Lv. ${level}`]);
const results: Record<MarketResult,string> = { listed: "ลงขายสำเร็จ", bought: "ซื้อไอเทมสำเร็จ", cancelled: "ยกเลิกและรับของคืนแล้ว", limit: "ครบ 5 รายการในบัญชีแล้ว", unavailable: "ยังทำรายการไม่ได้ในตอนนี้", "invalid-item": "ไอเทมนี้ลงขายไม่ได้หรือจำนวนของเปลี่ยนแล้ว", "invalid-price": "กรุณาตรวจสอบจำนวนและราคา", "not-found": "รายการนี้ไม่พร้อมขายแล้ว", "insufficient-coins": "เงินไม่พอ", "bag-full": "พื้นที่หรือน้ำหนักกระเป๋าไม่พอ", "own-listing": "ซื้อของจากบัญชีตัวเองไม่ได้", stale: "รายการเปลี่ยนแล้ว กรุณาตรวจสอบอีกครั้ง" };
const fmt = (n: number) => n.toLocaleString("en-US");
const name = (i: MarketItem) => itemName(i.itemTypeId) + (i.forgeLevel ? ` +${i.forgeLevel}` : "");
function text(parent: HTMLElement, cls: string, value: string) { const n = el("span", cls, parent); n.textContent = value; return n; }
function button(parent: HTMLElement, cls: string, label: string, run: () => void) { const b = el("button", cls, parent); b.type = "button"; b.textContent = label; b.onclick = run; return b; }
function icon(parent: HTMLElement, index: number) { const n = el("i", "wm-icon", parent); n.style.backgroundImage = `url(${HUD_ASSETS.icons.url})`; n.style.backgroundPosition = iconBackground(index); }
function money(parent: HTMLElement, n: number, cls = "wm-money") { const row = el("span", cls, parent); itemIcon(ITEM.coin,row,20); text(row,"",fmt(n)); return row; }
function input(parent: HTMLElement, label: string, value: string, type = "text") { const n = el("input", "wm-input", parent); n.type = type; n.value = value; n.ariaLabel = label; n.placeholder = label; n.onfocus = () => itemTip().hide(); return n; }
/** (G14.17) ช่องตัวเลขที่ลบแล้วพิมพ์ใหม่ได้ · แตะแล้วเลือกเลขเดิมทั้งหมดให้พิมพ์ทับ */
function numberInput(parent: HTMLElement, label: string, value: number, max: number, change: (n: number) => void) {
  const n = input(parent,label,value ? String(value) : ""); n.inputMode = "numeric"; n.autocomplete = "off"; n.placeholder = "0";
  n.onfocus = () => { itemTip().hide(); n.select(); };
  n.oninput = () => { const v = typedNumber(n.value,max), shown = v ? String(v) : ""; if (n.value !== shown) n.value = shown; change(v); };
  return n;
}
/** (G14.17) − จำนวน + และปุ่มลัด · max = มากสุดที่เลือกได้ · all = ปุ่ม "ทั้งหมด" (ซื้อ: เท่าที่เหรียญพอ) */
function amountInput(parent: HTMLElement, label: string, value: number, max: number, all: number, change: (n: number) => void) {
  const box = el("div","wm-amount",parent), main = el("span","wm-stepper",box); // จอแคบตัดบรรทัดทั้งกลุ่ม ไม่ตัดกลางปุ่ม
  const set = (n: number) => { const v = Math.max(1,Math.min(max,n)); field.value = String(v); change(v); };
  const step = (sign: string, name: string, by: number) => { const b = button(main,"wm-step",sign,()=>set((typedNumber(field.value,max) || (by > 0 ? 0 : 1)) + by)); b.ariaLabel = name; b.disabled = max <= 1; return b; };
  step("−","ลดจำนวน",-1);
  const field = numberInput(main,label,value,max,change);
  field.onblur = () => { if (!typedNumber(field.value,max)) set(1); };
  step("+","เพิ่มจำนวน",1);
  const quick = max > 1 ? el("span","wm-quicks",box) : box;
  if (max > 1) for (const [name,n] of [["ครึ่ง",Math.floor(all / 2)],["ทั้งหมด",all]] as const) button(quick,"wm-quick",name,()=>set(n));
  return field;
}
function select(parent: HTMLElement,label: string,choices: [string,string][],value: string,change:(value:string)=>void) {
  const n = el("select", "wm-input", parent); n.ariaLabel = label;
  for (const [key,label] of choices) { const opt = el("option", "", n); opt.value = key; opt.textContent = label; }
  n.value = value; n.onchange = () => change(n.value); return n;
}
/** (G14.14) กรอบ ขีดระดับ และเลเวลเดียวกับช่องกระเป๋า · รายละเอียดอยู่ในกล่องที่ขึ้นตอนชี้ ไม่ใช้ป้ายของเบราว์เซอร์ */
function frame(slot: HTMLElement, item: MarketItem) { paintQuality(slot,item); slot.removeAttribute("title"); }
function details(parent: HTMLElement, item: MarketItem, size = 48) {
  const row = el("div", "wm-item", parent), slot = el("span", "wm-slot", row);
  slot.dataset.tier = marketTier(item); frame(slot,item); itemIcon(item.itemTypeId,slot,size);
  if (item.forgeLevel) text(slot,"wm-plus",`+${item.forgeLevel}`);
  const labels = el("div","wm-item-text",row); text(labels,"wm-name",name(item));
  const mark = gearMark(item), level = mark?.level ?? marketLevel(item.itemTypeId); text(labels,"wm-meta",`${level ? `Lv. ${level} · ` : ""}${tiers[mark?.grade ?? marketTier(item)]}`);
  hoverItem(row,()=>({...item,name:name(item)})); return row;
}

export class MarketWindow {
  private dialog?: HTMLDialogElement;
  private state?: MarketState;
  private filter: MarketFilter = { ...MARKET_DEFAULT_FILTER };
  private tab: Tab = "buy";
  private bagCategory: MarketCategory = "all";
  private bagQuery = "";
  private selected?: string;
  private qty = 1;
  private price = 0;
  private buying?: MarketListing;
  private buyQty = 1;
  private pending?: Mutation;
  private timer?: ReturnType<typeof setTimeout>;
  private retry = false;
  private notice = "";
  private bagScroll = 0;
  private buyScroll = 0;
  private mailPending = 0;
  private access?: MarketAccess;
  private blocked?: string;
  constructor(private readonly host: HTMLElement, private readonly send: (msg: MarketAction) => boolean, private readonly mail: () => void, private readonly notify: (text: string,good: boolean) => void) {}
  get isOpen() { return this.dialog?.open ?? false; }
  setMailPending(n: number) { this.mailPending = n; const badge = this.dialog?.querySelector(".wm-mail-count"); if (badge) badge.textContent = n ? String(n) : ""; }
  update(state: MarketState) {
    this.state = state; this.filter = state.filter;
    if (state.result && this.pending?.requestId === state.result.requestId) {
      const good = ["listed","bought","cancelled"].includes(state.result.status);
      this.notice = results[state.result.status]; this.notify(this.notice,good);
      this.pending = undefined; this.retry = false; clearTimeout(this.timer);
      if (good) { this.buying = undefined; this.selected = undefined; this.qty = 1; this.price = 0; }
    }
    if (this.isOpen) this.render();
  }
  open(access?: MarketAccess) {
    this.access = access; this.blocked = undefined;
    if (this.isOpen) { this.render(); this.refresh(); return; }
    const d = this.dialog = el("dialog","world-market",this.host); d.ariaLabel = "ตลาดโลก";
    d.addEventListener("close",()=>{ itemTip().hide(); d.remove(); if (this.dialog === d) this.dialog = undefined; },{once:true});
    this.render(); d.showModal(); this.refresh();
  }
  destroy() { clearTimeout(this.timer); this.dialog?.close(); this.dialog?.remove(); this.dialog = undefined; }
  private refresh() { if (!this.send({action:"list",filter:this.filter})) this.notice = "ยังไม่ได้เชื่อมต่อเซิร์ฟเวอร์"; }
  private changeFilter(part: Partial<MarketFilter>) {
    this.filter = {...this.filter,page:1,...part};
    this.buying = undefined;
    this.buyScroll = 0;
    const list = this.dialog?.querySelector(".wm-list");
    if (list) list.scrollTop = 0;
    this.refresh();
  }
  private changeLevel(key: "minLevel" | "maxLevel", value: string) {
    const level = Number(value);
    const range = { minLevel: this.filter.minLevel, maxLevel: this.filter.maxLevel, [key]: level };
    if (range.maxLevel && range.minLevel > range.maxLevel) {
      if (key === "minLevel") range.maxLevel = level;
      else range.minLevel = level;
    }
    this.changeFilter(range);
  }
  private allowed(action: Mutation["action"]): boolean {
    const reason = this.access && marketBlock(this.access, action);
    if (!reason) return true;
    this.blocked = reason;
    this.render();
    return false;
  }
  private marketAccessPanel(paper: HTMLElement) {
    if (!this.access) return;
    const a = this.access, bar = el("div", "wm-access", paper);
    const img = el("img", "wm-access-art", bar); img.src = MARKET_ART; img.alt = "";
    const info = el("div", "wm-access-copy", bar);
    text(info, "wm-access-title", a.near ? "เจ้าหน้าที่ตลาดโลก · ยินดีต้อนรับ" : "เปิดดูตลาดโลกได้ทุกที่");
    text(info, "", a.near ? `ซื้อและยกเลิกได้ทุกเลเวล · ลงขาย Lv. ${TRADE_MIN_LEVEL} ขึ้นไป` : "ซื้อ ลงขาย และยกเลิกที่ศาลากลางลานหมู่บ้านนักผจญภัย");
    if (!a.near && a.inTown && a.navigate) button(bar,"wm-gold","เดินไปที่ร้าน",()=>{this.dialog?.close();a.navigate?.();});
    if (a.near && a.level < TRADE_MIN_LEVEL) text(bar,"wm-access-lock",`ลงขาย Lv. ${TRADE_MIN_LEVEL}`);
  }
  private blockPanel(d: HTMLDialogElement) {
    if (!this.blocked || !this.access) return;
    const a = this.access, overlay = el("div", "wm-access-overlay", d), box = el("section", "wm-access-box", overlay);
    box.setAttribute("role","alertdialog"); box.setAttribute("aria-label","เงื่อนไขตลาดโลก");
    const face = el("img","wm-access-portrait",box); face.src = MARKET_ART; face.alt = "ศาลาตลาดโลก";
    text(box,"wm-access-heading","เงื่อนไขตลาดโลก"); text(box,"",this.blocked);
    text(box,"wm-access-location","กลางวงลานหมู่บ้านนักผจญภัย ใกล้น้ำพุ");
    const buttons = el("div","wm-access-actions",box);
    if (!a.near && a.inTown && a.navigate) button(buttons,"wm-gold","เดินไปที่ร้าน",()=>{this.blocked=undefined;d.close();a.navigate?.();});
    button(buttons,"","รับทราบ",()=>{this.blocked=undefined;this.render();}).focus();
  }
  private transact(action: Mutation) {
    if (this.pending || !this.allowed(action.action)) return;
    this.pending = action; this.retry = false; this.notice = "กำลังดำเนินการ…"; this.sendPending(); this.render();
  }
  private sendPending() {
    if (!this.pending) return;
    this.retry = false; clearTimeout(this.timer);
    if (!this.send(this.pending)) { this.notice = "เชื่อมต่อไม่ได้ · ลองส่งรายการเดิมอีกครั้ง"; this.retry = true; return; }
    this.timer = setTimeout(()=>{this.retry = true; this.notice = "รอผลจากเซิร์ฟเวอร์ · ส่งรายการเดิมซ้ำได้"; if (this.isOpen) this.render();},8000);
  }
  private request() { return {requestId:crypto.randomUUID(),filter:this.filter}; }
  private render() {
    const d = this.dialog; if (!d) return;
    this.bagScroll = d.querySelector(".wm-bag-grid")?.scrollTop ?? this.bagScroll;
    this.buyScroll = d.querySelector(".wm-list")?.scrollTop ?? this.buyScroll;
    // (G14.17) ข้อมูลใหม่จากเซิร์ฟเวอร์วาดหน้าใหม่ทั้งหน้า: คนที่กำลังพิมพ์ต้องได้พิมพ์ต่อที่เดิม
    const typing = document.activeElement;
    const keep = typing instanceof HTMLInputElement && d.contains(typing) ? { label: typing.ariaLabel, value: typing.value, from: typing.selectionStart, to: typing.selectionEnd } : undefined;
    d.dataset.tab = this.tab;
    itemTip().hide(); d.replaceChildren();
    const head = el("header","wm-head",d); icon(head,ICON.market); text(head,"wm-title","ตลาดโลก");
    const wallet = el("div","wm-wallet",head); money(wallet,this.state?.wallet ?? 0);
    button(head,"wm-close","×",()=>d.close()).ariaLabel = "ปิดตลาดโลก";
    const paper = el("section","wm-paper",d), nav = el("nav","wm-tabs",paper);
    for (const [tab,label] of tabs) { const b = button(nav,tab === this.tab ? "active" : "",label,()=>{this.tab=tab;this.buying=undefined;this.render();this.refresh();}); b.setAttribute("aria-pressed",String(tab === this.tab)); }
    this.marketAccessPanel(paper);
    const main = el("main","wm-main",paper);
    if (!this.state) text(main,"wm-empty","กำลังโหลดตลาดโลก…");
    else if (this.tab === "buy") this.drawBuy(main,this.state);
    else if (this.tab === "sell") this.drawSell(main,this.state);
    else if (this.tab === "own") this.drawOwn(main,this.state);
    else this.drawHistory(main,this.state);
    const footer = el("footer","wm-footer",paper), mail = el("div","wm-mail",footer); icon(mail,ICON.mail);
    text(mail,"wm-mail-count",this.mailPending ? String(this.mailPending) : ""); text(mail,"","รับเงินจากการขายผ่านจดหมาย");
    button(mail,"wm-gold","เปิดจดหมาย",()=>{d.close();this.mail();});
    const status = text(footer,"wm-status",this.notice); status.setAttribute("role","status");
    if (this.pending && this.retry) button(footer,"wm-gold","ลองอีกครั้ง",()=>{this.sendPending();this.render();});
    const purchaseList = d.querySelector(".wm-list");
    if (purchaseList) purchaseList.scrollTop = this.buyScroll;
    this.blockPanel(d);
    const again = keep && !this.blocked && [...d.querySelectorAll("input")].find((n) => n.ariaLabel === keep.label);
    if (again) {
      again.focus({ preventScroll: true });
      if (again.type === "search" && again.value !== keep.value) again.value = keep.value;
      again.setSelectionRange(keep.from,keep.to);
    }
  }
  private categoryButtons(parent: HTMLElement, active: MarketCategory, change:(cat:MarketCategory)=>void) {
    for (const category of MARKET_CATEGORIES) {
      const [label,id] = categories[category], b = button(parent,category === active ? "active" : "","",()=>change(category));
      if (id) itemIcon(id,b,30); else icon(b,ICON.bag);
      text(b,"",label); b.setAttribute("aria-pressed",String(category === active));
    }
  }
  private drawBuy(main: HTMLElement,state: MarketState) {
    const filters = el("div","wm-filters",main), search = el("form","wm-search",filters);
    const q = input(search,"ค้นหาไอเทม",this.filter.query,"search");
    const find = button(search,"wm-gold","ค้นหา",()=>this.changeFilter({query:q.value})); find.type = "submit";
    search.onsubmit = e=>{e.preventDefault();this.changeFilter({query:q.value});}; find.onclick = null;
    select(filters,"เรียงราคา",[["price","ราคาต่ำสุด"],["price-desc","ราคาสูงสุด"],["new","ล่าสุด"]],this.filter.sort,v=>this.changeFilter({sort:v as MarketFilter["sort"]}));
    select(filters,"Tier",[["all","ทุก Tier"],...MARKET_TIERS.map(t=>[t,tiers[t]] as [string,string])],this.filter.tier,v=>this.changeFilter({tier:v as MarketFilter["tier"]}));
    const levels = el("div","wm-levels",filters); text(levels,"wm-level-title","Lv.");
    for (const [key,label] of [["minLevel","เลเวลต่ำสุด"],["maxLevel","เลเวลสูงสุด"]] as const) {
      if (key === "maxLevel") text(levels,"wm-level-separator","–");
      const options: [string, string][] = [["0", key === "minLevel" ? "ต่ำสุด" : "สูงสุด"], ...levelChoices];
      const field = select(levels,label,options,String(this.filter[key]),value => this.changeLevel(key,value));
      field.classList.add("wm-level-select");
      field.title = label;
    }
    const body = el("div","wm-buy",main), cats = el("aside","wm-categories",body); this.categoryButtons(cats,this.filter.category,category=>this.changeFilter({category}));
    const panel = el("div","wm-results",body), header = el("div","wm-list-head wm-list-row",panel);
    for(const label of ["ไอเทม","ผู้ขาย","จำนวน","ราคาต่อชิ้น",""]) text(header,"",label);
    const list = el("div","wm-list",panel);
    if (!state.listings.length) text(list,"wm-empty","ไม่พบไอเทมที่ตรงกับการค้นหา");
    for(const item of state.listings) {
      const row = el("article","wm-list-row",list);
      details(row,item);
      const seller = el("div", "wm-seller", row);
      portraitInto(el("span", "wm-face", seller), item.sellerAvatar);
      text(seller,"",item.sellerName);
      text(row,"wm-qty",fmt(item.qty)); money(row,item.unitPrice);
      const b = button(row,"wm-gold",item.own?"ของคุณ":"ซื้อ",()=>{if(!this.allowed("buy"))return;this.buying=item;this.buyQty=1;this.render();}); b.disabled=item.own||!!this.pending;
    }
    const page = el("div","wm-pages",panel); text(page,"",`${fmt(state.total)} รายการ`);
    const prev = button(page,"","‹",()=>this.changeFilter({page:state.filter.page-1})); prev.disabled=state.filter.page<=1;
    text(page,"wm-page-number",`${state.filter.page} / ${state.pages}`);
    const next = button(page,"","›",()=>this.changeFilter({page:state.filter.page+1})); next.disabled=state.filter.page>=state.pages;
    button(page,"","รีเฟรช",()=>this.refresh());
    if(this.buying) this.drawPurchase(main,this.buying,state);
  }
  private drawPurchase(main:HTMLElement,item:MarketListing,state:MarketState) {
    const box=el("section","wm-purchase",main); text(box,"wm-section-title","ยืนยันการซื้อ"); details(box,item);
    this.buyQty=Math.min(this.buyQty,item.qty);
    amountInput(box,"จำนวนซื้อ",this.buyQty,item.qty,Math.max(1,affordable(item.qty,item.unitPrice,state.wallet)),n=>{this.buyQty=n;update();});
    const sum=el("span","wm-buy-sum",box);text(sum,"","รวม");const total=money(sum,0);
    const confirm=button(box,"wm-gold","ยืนยันซื้อ",()=>this.transact({...this.request(),action:"buy",id:item.id,qty:this.buyQty,unitPrice:item.unitPrice}));
    const update=()=>{const cost=this.buyQty*item.unitPrice,short=cost>state.wallet;total.lastElementChild!.textContent=fmt(cost);sum.classList.toggle("short",short);sum.title=short?"เหรียญไม่พอ":"";confirm.textContent=short?"เหรียญไม่พอ":"ยืนยันซื้อ";confirm.disabled=!!this.pending||short||!this.buyQty;};
    update();button(box,"","ยกเลิก",()=>{this.buying=undefined;this.render();});
  }
  private drawSell(main:HTMLElement,state:MarketState) {
    const area=el("div","wm-sell",main), bag=el("section","wm-bag",area), title=el("header","wm-section-head",bag);icon(title,ICON.bag);text(title,"","กระเป๋าของฉัน");
    const tools=el("div","wm-bag-tools",bag), search=input(tools,"ค้นหาในกระเป๋า",this.bagQuery,"search");
    const cats=el("div","wm-bag-cats",bag);this.categoryButtons(cats,this.bagCategory,category=>{this.bagCategory=category;this.bagScroll=0;this.render();});
    const grid=el("div","wm-bag-grid",bag);
    const fill=()=>{grid.replaceChildren();const items=state.bag.filter(i=>(this.bagCategory==="all"||marketCategory(i.itemTypeId)===this.bagCategory)&&name(i).toLocaleLowerCase().includes(this.bagQuery.toLocaleLowerCase()));
      for(const i of items) {const b=button(grid,`wm-bag-slot${i.stackId===this.selected?" selected":""}${i.sellable?"":" locked"}`,"",()=>{if(!i.sellable)return;if(this.selected!==i.stackId){this.selected=i.stackId;this.price=0;this.qty=1;}this.render();});b.dataset.stackId=i.stackId;b.dataset.itemId=i.itemTypeId;b.dataset.tier=marketTier(i);b.ariaLabel=name(i)+(i.sellable?"":" · ลงขายไม่ได้");frame(b,i);itemIcon(i.itemTypeId,b,54);if(i.forgeLevel)text(b,"wm-plus",`+${i.forgeLevel}`);if(i.qty>1)text(b,"wm-stack-count",fmt(i.qty));if(!i.sellable)text(b,"wm-lock","🔒");hoverItem(b,()=>({...i,name:name(i)}));}
      if(!items.length)text(grid,"wm-empty","ไม่พบไอเทม");
      if(this.bagCategory==="all"&&!this.bagQuery) for(let i=items.length;i<24;i++){const empty=el("span","wm-bag-slot wm-empty-slot",grid);empty.setAttribute("aria-hidden","true");}
    };
    search.oninput=()=>{this.bagQuery=search.value;fill();};fill();grid.scrollTop=this.bagScroll;
    const form=el("section","wm-sell-form",area);text(form,"wm-section-title","ตั้งราคาขาย");text(form,"wm-capacity",`รายการขายในบัญชี ${state.activeCount} / ${MARKET_LIMIT}`);
    const item=state.bag.find(i=>i.stackId===this.selected&&i.sellable);
    if(!item)text(form,"wm-empty","เลือกไอเทมจากกระเป๋าเพื่อลงขาย");
    else {
      details(form,item,62);const count=el("div","wm-field wm-count",form);text(count,"","จำนวน");
      this.qty=Math.min(this.qty,item.qty);
      amountInput(count,"จำนวนขาย",this.qty,item.qty,item.qty,n=>{this.qty=n;update();});text(count,"wm-meta",`มี ${fmt(item.qty)} ชิ้น`);
      const p=el("label","wm-field",form);text(p,"","ราคาต่อชิ้น");numberInput(p,"ราคาต่อชิ้น",this.price,MARKET_MAX_PRICE,n=>{this.price=n;update();});
      const summary=el("div","wm-summary",form);
      const row=(label:string)=>{const r=el("div","",summary);text(r,"",label);return money(r,0);};const gross=row("ยอดขาย"), tax=row(`ภาษี ${MARKET_TAX}%`), net=row("เงินสุทธิทางจดหมาย");
      const submit=button(form,"wm-gold wm-submit","ยืนยันลงขาย",()=>this.transact({...this.request(),action:"sell",stackId:item.stackId,qty:this.qty,unitPrice:this.price}));
      const why=text(form,"wm-why","");
      const update=()=>{const s=saleSum(this.qty,this.price,MARKET_LIMIT-state.activeCount);gross.lastElementChild!.textContent=fmt(s.gross);tax.lastElementChild!.textContent=fmt(s.tax);net.lastElementChild!.textContent=fmt(s.net);why.textContent=s.why??"";submit.disabled=!!s.why||!!this.pending;};
      update();
    }
    const own=el("section","wm-own-mini",main);text(own,"wm-section-title","รายการของฉัน");this.ownRows(own,state);
  }
  private ownRows(parent:HTMLElement,state:MarketState) {
    if(!state.own.length)text(parent,"wm-empty","คุณยังไม่มีรายการลงขาย");
    for(const item of state.own){const row=el("article","wm-own-row",parent);details(row,item);text(row,"",`×${fmt(item.qty)}`);const worth=el("span","wm-worth",row);money(worth,item.unitPrice);if(item.qty>1)text(worth,"wm-meta",`ต่อชิ้น · รวม ${fmt(item.qty*item.unitPrice)}`);text(row,"wm-tag","กำลังขาย");const b=button(row,"","ยกเลิกและรับคืน",()=>this.transact({...this.request(),action:"cancel",id:item.id}));b.disabled=!!this.pending;}
  }
  private drawOwn(main:HTMLElement,state:MarketState){text(main,"wm-section-title",`รายการของฉัน · ${state.activeCount}/${MARKET_LIMIT} รายการในบัญชี`);this.ownRows(main,state);}
  private drawHistory(main:HTMLElement,state:MarketState){text(main,"wm-section-title","ประวัติซื้อขายล่าสุด");if(!state.history.length)text(main,"wm-empty","ยังไม่มีประวัติซื้อขาย");for(const item of state.history){const row=el("article","wm-history-row",main);details(row,item);text(row,"wm-tag",item.side==="sell"?"ขายสำเร็จ":"ซื้อสำเร็จ");text(row,"",item.otherName);text(row,"",`×${item.qty}`);money(row,item.side==="sell"?item.total-item.tax:item.total);text(row,"wm-meta",new Date(item.at).toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"}));}}
}
