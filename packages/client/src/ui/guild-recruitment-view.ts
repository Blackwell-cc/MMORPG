import { GUILD_TEXT_MAX, type GuildAction, type GuildInvite } from "@upclass/shared/guild.ts";
import type { GuildDirectoryEntry, GuildDirectoryFilter, GuildRecruitmentAction, GuildRecruitmentView } from "@upclass/shared/guild-recruitment.ts";
import "./guild-recruitment.css";

interface Controls {
  badge(host: HTMLElement, emblem: string, color: string, cls?: string): HTMLElement;
  button(host: HTMLElement, label: string, fn: () => void, gold?: boolean): HTMLButtonElement;
  send(action: GuildAction | GuildRecruitmentAction): void;
  pending: boolean;
}
function make<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, host: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  host.append(node);
  return node;
}
function act(controls: Controls, host: HTMLElement, label: string, action: () => void, gold = false): HTMLButtonElement {
  const b = controls.button(host,label,action,gold);
  b.disabled = controls.pending;
  return b;
}

/** (G11.125) What a guild asks of applicants. */
const needLevel = (guild: GuildDirectoryEntry) => `ต้อง Lv. ${guild.minLevel} ขึ้นไป`;
const tooLow = (guild: GuildDirectoryEntry, level: number | undefined) => level !== undefined && level < guild.minLevel;
function drawJoinRule(host: HTMLElement, guild: GuildDirectoryEntry): void {
  const parts = [...(guild.minLevel > 1 ? [`Lv. ${guild.minLevel} ขึ้นไป`] : []), ...(guild.joinNote ? [guild.joinNote] : [])];
  if (parts.length) make("span","gd-recruit-rule",host,`เงื่อนไข: ${parts.join(" · ")}`);
}

interface DirectoryProps extends Controls {
  view?: GuildRecruitmentView;
  invites: GuildInvite[];
  search: string;
  editSearch(value: string): void;
  browse(filter: GuildDirectoryFilter): void;
  apply(guild: GuildDirectoryEntry): void;
  create(): void;
}

export function drawGuildDirectory(host: HTMLElement, props: DirectoryProps): void {
  const toolbar = make("div","gd-recruit-toolbar",host);
  make("h3","gd-recruit-title",toolbar,"กิลด์ที่เปิดรับสมัคร");
  act(props,toolbar,"+ สร้างกิลด์",props.create,true);
  const search = make("form","gd-recruit-search",host);
  const input = make("input","",search);
  input.type = "search";
  input.placeholder = "ค้นหาชื่อกิลด์";
  input.ariaLabel = "ค้นหาชื่อกิลด์";
  input.value = props.search;
  input.maxLength = 80;
  input.dataset.gdField = "guild-search";
  input.oninput = () => props.editSearch(input.value);
  const submit = props.button(search,"ค้นหา",() => {},true);
  submit.type = "submit";
  submit.onclick = null;
  search.onsubmit = event => { event.preventDefault(); props.browse({query:input.value,page:1}); };

  if (props.invites.length) {
    const incoming = make("section","gd-recruit-applications",host);
    make("h3","",incoming,"คำเชิญเข้ากิลด์");
    const list = make("div","gd-recruit-pending-list",incoming);
    for (const invite of props.invites) {
      const row = make("div","gd-recruit-pending",list);
      props.badge(row,invite.emblem,invite.color);
      make("strong","",row,`${invite.name} · ${invite.fromName}`);
      act(props,row,"ปฏิเสธ",()=>props.send({action:"answer",guildId:invite.guildId,accept:false}));
      act(props,row,"เข้าร่วม",()=>props.send({action:"answer",guildId:invite.guildId,accept:true}),true);
    }
  }
  const applications = props.view?.outgoing ?? [];
  if (applications.length) {
    const pending = make("section","gd-recruit-applications",host);
    make("h3","",pending,"ใบสมัครของฉัน");
    const list = make("div","gd-recruit-pending-list",pending);
    for (const application of applications) {
      const row = make("div","gd-recruit-pending",list);
      props.badge(row,application.emblem,application.color);
      make("strong","",row,application.guildName);
      make("span",`gd-recruit-tag${application.status === "declined" ? " declined" : ""}`,row,application.status === "pending" ? "รอพิจารณา" : "ปฏิเสธใบสมัคร");
      act(props,row,application.status === "pending" ? "ถอนใบสมัคร" : "ลบรายการ",()=>props.send({action:"withdrawApplication",guildId:application.guildId}));
    }
  }

  const page = props.view?.directory;
  const list = make("div","gd-recruit-list",host);
  list.dataset.gdScroll = "recruit-directory";
  if (!page || !page.guilds.length) make("p","gd-recruit-empty",list,page ? "ไม่พบกิลด์ที่ตรงกับการค้นหา" : "กำลังโหลดรายชื่อกิลด์…");
  for (const guild of page?.guilds ?? []) {
    const row = make("article","gd-recruit-row",list);
    row.dataset.guildId = guild.id;
    props.badge(row,guild.emblem,guild.color);
    const detail = make("div","gd-recruit-info",row);
    make("strong","gd-recruit-name",detail,guild.name);
    make("span","gd-recruit-level",detail,`กิลด์ Lv. ${guild.level}`);
    const description = make("span","gd-recruit-description",detail,guild.description || "ยังไม่มีคำอธิบายกิลด์");
    description.title = guild.description;
    drawJoinRule(detail,guild);
    const members = make("div","gd-recruit-members",row);
    make("span","",members,"สมาชิก");
    make("strong","",members,`${guild.members} / ${guild.capacity}`);
    const meter = make("div","gd-recruit-meter",members);
    make("i","",meter).style.width = `${Math.min(100,guild.members / guild.capacity * 100)}%`;
    const applied = applications.some(a=>a.guildId===guild.id && a.status==="pending");
    const full = guild.members >= guild.capacity;
    const low = tooLow(guild,props.view?.selfLevel);
    const b = act(props,row,applied ? "รอพิจารณา" : full ? "สมาชิกเต็ม" : low ? needLevel(guild) : "ขอเข้าร่วม",()=>props.apply(guild),!full && !applied && !low);
    b.disabled ||= full || applied || low;
  }
  if (!page) return;
  const paging = make("footer","gd-recruit-pages",host);
  make("span","",paging,`${page.total} กิลด์`);
  const previous = props.button(paging,"‹",()=>props.browse({...page.filter,page:page.filter.page-1}));
  previous.disabled = page.filter.page<=1;
  previous.ariaLabel = "หน้าก่อนหน้า";
  make("span","gd-recruit-page",paging,`${page.filter.page} / ${page.pages}`);
  const next = props.button(paging,"›",()=>props.browse({...page.filter,page:page.filter.page+1}));
  next.disabled = page.filter.page>=page.pages;
  next.ariaLabel = "หน้าถัดไป";
  props.button(paging,"รีเฟรช",()=>props.browse(page.filter));
}

interface ApplicationProps extends Controls {
  guild: GuildDirectoryEntry;
  selfLevel?: number;
  message: string;
  editMessage(value: string): void;
  back(): void;
}
export function drawGuildApplication(host: HTMLElement, props: ApplicationProps): void {
  const {guild} = props;
  const summary = make("section","gd-apply-summary",host);
  props.badge(summary,guild.emblem,guild.color);
  const detail = make("div","",summary);
  make("h3","",detail,guild.name);
  make("strong","gd-recruit-level",detail,`กิลด์ Lv. ${guild.level} · สมาชิก ${guild.members} / ${guild.capacity}`);
  make("p","",detail,guild.description || "ยังไม่มีคำอธิบายกิลด์");
  drawJoinRule(detail,guild);
  const label = make("label","gd-field",host);
  make("span","gd-field-label",label,"ข้อความแนะนำตัว (ไม่บังคับ)");
  const input = make("textarea","",label);
  input.maxLength = GUILD_TEXT_MAX;
  input.placeholder = "แนะนำตัวและเหตุผลที่อยากเข้าร่วมกิลด์";
  input.value = props.message;
  input.dataset.gdField = "application-message";
  const count = make("span","gd-recruit-count",label,`${input.value.length} / ${GUILD_TEXT_MAX}`);
  input.oninput = () => {props.editMessage(input.value);count.textContent=`${input.value.length} / ${GUILD_TEXT_MAX}`;};
  const footer = make("footer","gd-actions",host);
  props.button(footer,"ย้อนกลับ",props.back);
  const low = tooLow(guild,props.selfLevel);
  const submit = act(props,footer,low ? needLevel(guild) : "ส่งใบสมัคร",()=>props.send({action:"apply",guildId:guild.id,message:input.value}),true);
  submit.disabled ||= low;
}

export function drawGuildInbox(host: HTMLElement, view: GuildRecruitmentView | undefined, full: boolean, controls: Controls): void {
  const list = make("section","gd-recruit-inbox gd-recruit-list",host);
  list.dataset.gdScroll = "recruit-inbox";
  const incoming = view?.incoming ?? [];
  if (!incoming.length) make("p","gd-recruit-empty",list,"ยังไม่มีใบสมัครเข้ากิลด์");
  for (const applicant of incoming) {
    const row = make("article","gd-recruit-row",list);
    row.dataset.playerId = applicant.playerId;
    const info = make("div","gd-recruit-info",row);
    make("strong","gd-recruit-name",info,applicant.name);
    make("span","gd-recruit-level",info,`Lv. ${applicant.level}`);
    make("p","gd-recruit-description",info,applicant.message || "ไม่ได้เขียนข้อความแนะนำตัว");
    const actions = make("div","gd-recruit-inbox-actions",row);
    act(controls,actions,"ปฏิเสธ",()=>controls.send({action:"reviewApplication",playerId:applicant.playerId,accept:false}));
    const accept = act(controls,actions,full ? "สมาชิกเต็ม" : "รับเข้ากิลด์",()=>controls.send({action:"reviewApplication",playerId:applicant.playerId,accept:true}),true);
    accept.disabled ||= full;
  }
}

export function drawRecruitingToggle(host: HTMLElement, open: boolean, controls: Controls): void {
  const row = make("section","gd-recruit-toggle",host);
  const state = make("div","",row);
  make("strong","",state,"การรับสมัครสมาชิก");
  make("div","gd-recruit-level",state,open ? "เปิดรับใบสมัคร" : "ปิดรับใบสมัคร");
  act(controls,row,open ? "ปิดรับสมัคร" : "เปิดรับสมัคร",()=>controls.send({action:"recruiting",open:!open}),true);
}
