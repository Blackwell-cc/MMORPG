import { ITEM } from "@upclass/shared/data/items.ts";
import { jobAndLevel } from "@upclass/shared/avatar.ts";
import {
  TRADE_LINES,
  TRADE_QTY,
  type Line,
  type InteractionRequest,
  type InteractionView,
} from "@upclass/shared/player-interaction.ts";
import { HUD_ASSETS, iconBackground } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { itemName } from "../logic/text-th.ts";
import { handWords, touchMode } from "../logic/touch-mode.ts";
import { categoryOf, type CategoryFilter } from "../logic/shop-cart.ts";
import { moveModeOf, moveQty, type MoveMode } from "../logic/storage.ts";
import { hoverItem, itemTip } from "./item-hover.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";
import { MoveBox } from "./move-box.ts";
import { portraitInto } from "./class-portrait.ts";
import { el } from "./town-panels.ts";
import "./trade-window.css";

type Trade = Extract<InteractionView, { phase: "trade" }>;
const number = (n: number) => n.toLocaleString("en-US");
const same = (a: Line, b: Line) => a.itemTypeId === b.itemTypeId && a.stackId === b.stackId;
const nameOf = (l: Line) => itemName(l.itemTypeId) + (l.forgeLevel ? " +" + l.forgeLevel : "");
function text(parent: HTMLElement, cls: string, value: string) {
  const n = el("span", cls, parent);
  n.textContent = value;
  return n;
}
function btn(parent: HTMLElement, action: string, value: string, run: (e: MouseEvent) => void) {
  const n = el("button", "", parent);
  n.type = "button";
  n.dataset.action = action;
  n.textContent = value;
  n.onclick = run;
  return n;
}
function icon(parent: HTMLElement, index: number) {
  const n = el("i", "tr-icon", parent);
  n.style.backgroundImage = "url(" + HUD_ASSETS.icons.url + ")";
  n.style.backgroundPosition = iconBackground(index);
}
function slot(parent: HTMLElement, line: Line, action: string, run: (e: MouseEvent) => void) {
  const n = btn(parent, action, "", run);
  n.className = "tr-slot";
  n.dataset.item = line.itemTypeId;
  const name = nameOf(line);
  n.ariaLabel = name + " ×" + line.qty;
  paintQuality(n, line);
  n.removeAttribute("title");
  itemIcon(line.itemTypeId, n, 64);
  if (line.forgeLevel) text(n, "tr-badge", "+" + line.forgeLevel);
  if (!line.stackId && !n.dataset.grade) text(n, "tr-count", number(line.qty));
  const details = () => ({ ...line, name });
  hoverItem(n, details);
  n.onfocus = () => {
    if (n.matches(":focus-visible")) itemTip().show(n, details());
  };
  n.onblur = () => itemTip().hide(n);
  return n;
}
const tabs: [CategoryFilter, string, string][] = [
  ["all", "ทั้งหมด", ""],
  ["weapon", "อาวุธ", ITEM.travelerSword],
  ["gear", "อุปกรณ์", "pb-meadow-coat"],
  ["use", "ยา/ของใช้", ITEM.hpPotionM],
  ["material", "วัตถุดิบ", ITEM.hibiscus],
];

export class TradeWindow {
  private filter: CategoryFilter = "all";
  private query = "";
  private sort = "original";
  private scroll = 0;
  /** (G7.162) กล่องใส่จำนวนอยู่นอกการ์ด: อีกฝ่ายแก้รายการแล้วการ์ดวาดใหม่ เลขที่พิมพ์ค้างไม่หาย · set = ตัวส่งของรอบวาดล่าสุด */
  private box: MoveBox | undefined;
  private set: ((l: Line, qty: number) => void) | undefined;
  reset() {
    this.box?.remove();
    this.box = undefined;
    this.query = "";
    this.filter = "all";
    this.sort = "original";
    this.scroll = 0;
    itemTip().hide();
  }
  beforeRender(root: HTMLElement) {
    this.scroll = root.querySelector(".peer-bag")?.scrollTop ?? 0;
    itemTip().hide();
  }
  draw(root: HTMLElement, v: Trade, send: (msg: InteractionRequest) => void, cancel: () => void, changed: boolean) {
    const { id, revision, me, wallet } = v;
    const other = me === 0 ? 1 : 0;
    const mine = v.offers[me],
      amount = v.coins[me];
    const offered = (i: 0 | 1) => !!(v.coins[i] || v.offers[i].length);
    const gift = offered(me) && !offered(other);
    const left = el("div", "tr-window tr-left", root);
    const heading = el("div", "tr-heading", left);
    icon(heading, ICON.bag);
    text(heading, "", "กระเป๋าของฉัน");
    const purse = el("div", "tr-purse", heading);
    itemIcon(ITEM.coin, purse, 21);
    text(purse, "", number(wallet));
    const pane = el("div", "tr-paper", left);
    const search = el("input", "tr-search", pane);
    search.type = "search";
    search.placeholder = "ค้นหาไอเทม";
    search.ariaLabel = search.placeholder;
    search.value = this.query;
    const tools = el("div", "tr-tools", pane);
    const sort = el("select", "", tools);
    sort.ariaLabel = "เรียงไอเทม";
    for (const [k, s] of [
      ["original", "ลำดับเดิม"],
      ["name", "ชื่อไอเทม"],
      ["forge", "ตีบวกสูงสุด"],
      ["qty", "จำนวนมากสุด"],
    ] as const)
      sort.add(new Option(s, k));
    btn(tools, "group", "จัดกลุ่ม", () => {
      this.sort = this.sort === "group" ? "original" : "group";
      sort.value = this.sort;
      fill();
    });
    sort.add(new Option("ตามประเภท", "group"));
    sort.value = this.sort;
    text(tools, "", "เฉพาะของที่แลกได้");
    const categories = el("div", "tr-tabs", pane);
    const bag = el("div", "peer-bag", pane);
    const right = el("div", "tr-window tr-right", root);
    const header = root.querySelector("header")!;
    right.append(header);
    icon(header, ICON.party);
    header.prepend(header.lastElementChild!);
    btn(header, "close", "", cancel).ariaLabel = "ปิดและยกเลิกการแลก";
    const board = el("div", "tr-paper tr-board", right);
    const footer = el("footer", "", right);
    const note = text(
      footer,
      "tr-note",
      changed
        ? "รายการเปลี่ยนแล้ว กรุณาตรวจอีกครั้ง"
        : gift
          ? "คุณจะให้ของหรือเงินโดยไม่ได้รับสิ่งใดกลับ"
          : handWords("คลิก = ทั้งกอง · Shift+คลิก = ครึ่ง · คลิกขวา = ใส่จำนวน", "แตะของ = ทั้งกอง · แตะของที่ให้ = แก้จำนวน"),
    );
    note.setAttribute("aria-live", "polite");
    btn(footer, "cancel", "ยกเลิก", cancel);
    let giftChecked = false;
    const ready = v.confirmed[me];
    const confirm = btn(footer, "confirm", ready ? "ถอนยืนยัน" : gift ? "ให้ฟรี" : "ยืนยันการแลก", () => {
      if (ready) {
        confirm.disabled = true;
        offer(mine);
        return;
      }
      if (gift && !giftChecked) {
        giftChecked = true;
        confirm.textContent = "ยืนยันให้ฟรี";
        return;
      }
      confirm.disabled = true;
      send({ action: "confirm", id, revision, tradeVersion: 2 });
    });
    confirm.className = "primary";
    let waiting = true,
      editing = false;
    const gate = () => {
      confirm.disabled = waiting || editing || (!offered(0) && !offered(1));
    };
    gate();
    window.setTimeout(() => {
      waiting = false;
      gate();
    }, 800);
    const offer = (lines: Line[], coins = amount) => {
      if (editing) {
        note.textContent = "กรุณาบันทึกจำนวนเงินก่อน";
        return;
      }
      send({
        action: "offer",
        lines: lines.map(({ itemTypeId, qty, stackId }) => (stackId ? { itemTypeId, qty, stackId } : { itemTypeId, qty })),
        coins,
        id,
        revision,
      });
    };
    const set = (l: Line, qty: number) => {
      if (ready) {
        note.textContent = "ถอนยืนยันก่อนแก้รายการ";
        return;
      }
      const lines = mine.slice(),
        at = lines.findIndex((x) => same(x, l));
      if (at < 0 && lines.length >= TRADE_LINES) {
        note.textContent = "เต็ม " + TRADE_LINES + " ช่องแล้ว";
        return;
      }
      if (qty > Math.min(l.qty, TRADE_QTY)) {
        note.textContent = "ถึงจำนวนสูงสุดแล้ว";
        return;
      }
      if (at < 0) lines.push({ ...l, qty });
      else if (qty === 0) lines.splice(at, 1);
      else lines[at] = { ...l, qty };
      offer(lines);
    };
    let drag: Line | undefined;
    this.set = set;
    // (G7.162) กติกาเดียวกับคลัง: ทั้งกอง ครึ่งของที่ยังไม่ได้เสนอ หรือใส่จำนวน
    const add = (l: Line, how: MoveMode = "all") => {
      const used = mine.find((x) => same(x, l))?.qty ?? 0;
      const max = Math.min(l.qty, TRADE_QTY);
      if (how === "ask" && max > 1 && !ready) {
        itemTip().hide();
        this.box ??= new MoveBox(root.parentElement!);
        const limit = { max, why: max < l.qty ? "trade" : "have" } as const;
        this.box.open({ kind: "trade", line: { ...l, name: nameOf(l) }, limit, start: used || max, go: (qty) => this.set?.(l, qty) });
      } else set(l, used + moveQty(max - used, how === "half" ? "half" : "all"));
    };
    const fill = () => {
      itemTip().hide();
      bag.replaceChildren();
      for (const b of categories.querySelectorAll("button"))
        b.setAttribute("aria-pressed", String(b.dataset.action === this.filter));
      const list = v.bag.filter(
        (l) =>
          (this.filter === "all" || categoryOf(l.itemTypeId) === this.filter) &&
          nameOf(l).toLowerCase().includes(this.query.trim().toLowerCase()),
      );
      if (this.sort === "name") list.sort((a, b) => nameOf(a).localeCompare(nameOf(b), "th"));
      if (this.sort === "forge") list.sort((a, b) => (b.forgeLevel ?? 0) - (a.forgeLevel ?? 0));
      if (this.sort === "qty") list.sort((a, b) => b.qty - a.qty);
      if (this.sort === "group")
        list.sort(
          (a, b) => categoryOf(a.itemTypeId).localeCompare(categoryOf(b.itemTypeId)) || nameOf(a).localeCompare(nameOf(b), "th"),
        );
      if (!list.length) text(bag, "tr-empty", v.bag.length ? "ไม่พบไอเทม" : "ไม่มีของที่แลกได้");
      for (const l of list) {
        const n = slot(bag, l, "more", (e) => add(l, moveModeOf(e)));
        n.oncontextmenu = () => {
          if (!touchMode()) add(l, "ask");
        };
        const used = mine.find((x) => same(x, l))?.qty ?? 0;
        if (used) text(n, "tr-mark", "✓");
        n.draggable = !ready && used < Math.min(l.qty, TRADE_QTY);
        n.ondragstart = (e) => {
          drag = l;
          itemTip().hide();
          e.dataTransfer?.setData("text/plain", nameOf(l));
          board.classList.add("tr-drag");
        };
        n.ondragend = () => {
          drag = undefined;
          board.classList.remove("tr-drag");
        };
      }
      if (list.length) for (let i = list.length; i < 36; i++) el("div", "tr-slot", bag);
    };
    for (const [k, title, pic] of tabs) {
      const tab = btn(categories, k, "", () => {
        this.filter = k;
        fill();
        bag.scrollTop = 0;
      });
      if (pic) itemIcon(pic, tab, 28);
      else icon(tab, ICON.bag);
      text(tab, "", title);
    }
    search.oninput = () => {
      this.query = search.value;
      fill();
      bag.scrollTop = 0;
    };
    sort.onchange = () => {
      this.sort = sort.value;
      fill();
    };
    fill();
    bag.scrollTop = this.scroll;
    const editQty = (l: Line) => {
      if (ready || editing) {
        note.textContent = ready ? "ถอนยืนยันก่อนแก้รายการ" : "กรุณาบันทึกจำนวนเงินก่อน";
        return;
      }
      const source = v.bag.find((x) => same(x, l))!;
      if (l.stackId) {
        set(source, 0);
        return;
      }
      itemTip().hide();
      const pop = el("div", "tr-mask", right);
      footer.inert = board.inert = left.inert = true;
      const close = () => {
        footer.inert = board.inert = left.inert = false;
        pop.remove();
      };
      const box = el("div", "tr-qty", pop);
      text(box, "", nameOf(l));
      const choices = el("div", "", box);
      const n = el("input", "", choices);
      n.type = "number";
      n.ariaLabel = "จำนวน";
      n.min = "1";
      n.max = String(Math.min(TRADE_QTY, source.qty));
      n.value = String(l.qty);
      btn(choices, "max", "สูงสุด", () => {
        n.value = n.max;
      });
      const actions = el("div", "", box);
      btn(actions, "remove", "นำออก", () => {
        close();
        set(source, 0);
      });
      btn(actions, "back", "กลับ", close);
      btn(actions, "save", "ตกลง", () => {
        if (n.value && n.reportValidity()) {
          close();
          set(source, Number(n.value));
        }
      }).className = "primary";
      n.select();
    };
    for (const side of [me, other] as const) {
      const own = side === me;
      const panel = el("div", "peer-offer " + (own ? "tr-mine" : "tr-other"), board);
      if (own) {
        panel.ondragover = (e) => {
          if (drag) e.preventDefault();
        };
        panel.ondrop = (e) => {
          e.preventDefault();
          if (drag) add(drag);
          drag = undefined;
          board.classList.remove("tr-drag");
        };
      }
      const row = el("div", "tr-person", panel);
      portraitInto(el("div", "tr-face", row), v.avatars?.[side]);
      text(row, "tr-name", v.names[side]);
      text(row, "tr-lv", jobAndLevel(v.avatars?.[side], v.levels[side]));
      text(row, v.confirmed[side] ? "peer-ready" : "peer-wait", v.confirmed[side] ? "✓ ยืนยันแล้ว" : "รอยืนยัน");
      const cells = el("div", "tr-cells", panel);
      text(cells, "tr-tag", own ? "คุณให้ →" : "← คุณได้รับ");
      for (const l of v.offers[side]) {
        const n = slot(cells, l, own ? "edit" : "inspect", () => {
          if (own) editQty(l);
          else itemTip().show(n, { ...l, name: nameOf(l) });
        });
        n.classList.add("peer-row");
        if (!own) n.onpointerleave = () => itemTip().hide(n);
      }
      for (let i = v.offers[side].length; i < TRADE_LINES; i++) el("div", "tr-slot", cells);
      const cash = el("div", "tr-cash", panel);
      text(cash, "", own ? "เงินที่ให้" : "เงินที่ได้รับ");
      const field = el("div", "tr-field", cash);
      itemIcon(ITEM.coin, field, 19);
      if (own) {
        const money = el("input", "", field);
        money.ariaLabel = "เงินที่ให้";
        money.inputMode = "numeric";
        money.value = number(amount);
        money.readOnly = ready;
        const apply = btn(cash, "money", "แก้ไข", () => {
          if (!editing) {
            money.focus();
            money.select();
            return;
          }
          const raw = money.value.trim();
          if (!/^\d+$/.test(raw) || Number(raw) > wallet) {
            note.textContent = "ใส่เงินได้ตั้งแต่ 0 ถึง " + number(wallet) + " เหรียญ";
            money.focus();
            return;
          }
          editing = false;
          offer(mine, Number(raw));
        });
        apply.disabled = ready;
        money.onfocus = () => {
          if (!ready && !editing) {
            money.value = String(amount);
            money.select();
          }
        };
        money.onblur = () => {
          if (!editing) money.value = number(amount);
        };
        money.oninput = () => {
          editing = true;
          gate();
          apply.textContent = "บันทึก";
          const value = Number(money.value);
          note.textContent =
            /^\d+$/.test(money.value) && value <= wallet
              ? "หลังให้เหลือ " + number(wallet - value) + " เหรียญ · กดบันทึกเพื่อเสนอ"
              : "กรุณาตรวจจำนวนเงิน";
        };
        money.onkeydown = (e) => {
          if (e.key === "Enter") apply.click();
        };
        el("div", "tr-switch", board).textContent = "⇄";
      } else text(field, "", number(v.coins[side]));
    }
  }
}
