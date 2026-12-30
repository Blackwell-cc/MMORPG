import { handWords, touchMode } from "../logic/touch-mode.ts";
import { layoutForMap, roomForMap } from "@upclass/shared/data/world.ts";
import { calmRoute } from "../logic/calm-route.ts";
import { TH } from "../logic/text-th.ts";
import { mapPicture, MAP_UI_ART } from "../art/ui/v71-art.ts";
import { mapLevels } from "../logic/map-levels.ts";
import { gateStatus, type Range } from "../art/world/paint-village.ts";
import { geometry as g } from "./atlas-geometry.ts";
import { personGlyph } from "./player-badge.ts";
import { meadowCard } from "./atlas-field.ts";
import { css } from "./atlas-style.ts";
import { WARP_COST } from "@upclass/shared/data/warp.ts";

const pine = "n-05", plum = "n-04", sun = "w-02", wild = "w-01", pollen = "w-05", wind = "w-03", moon = "w-07", thunder = "s-02", iron = "s-03", wreck = "s-04", frost = "e-05", ember = "s-01", shadow = "e-03", winterstorm = "e-01", whitecrown = "n-03", jadecrag = "n-06", cloudwing = "n-02", dawnsteam = "n-01";
const ids = { [dawnsteam]:"dawnsteam-gorge-01", [cloudwing]:"cloudwing-ridge-01", [jadecrag]:"jadecrag-valley-01", [whitecrown]:"whitecrown-glacier-01", [winterstorm]:"winterstorm-pass-01", [shadow]:"shadowveil-pavilion-01", [ember]:"embercliff-flats-01", [frost]:"frostglass-basin-01", [wreck]:"spirit-wreck-01", [iron]:"ironwhorl-quarry-01", [thunder]:"thunder-plateau-01", [moon]:"moon-mirror-01", [wind]:"wind-rise-01", [pollen]:"pollen-bells-01", [wild]:"wildwood-01", [sun]:"sun-ruins-01", [plum]:"plum-ridge-01", [pine]:"bell-pines-01", n:"hollowwood-01", ne:"meadow-01", e:"crystal-cavern-01",
  nw:"forest-stairs-01", c:"town-01", se:"amber-root-01",
  w:"watchtower-01", sw:"caravan-camp-01", s:"windmill-bluff-01" } as const;
export const atlasMapIds = ids;
type Key = keyof typeof ids;
const dawnsteamZone = g.outer.find(o=>o.id===dawnsteam)!;
const cloudwingZone = g.outer.find(o=>o.id===cloudwing)!;
const jadecragZone = g.outer.find(o=>o.id===jadecrag)!;
const whitecrownZone = g.outer.find(o=>o.id===whitecrown)!;
const winterstormZone = g.outer.find(o=>o.id===winterstorm)!;
const shadowZone = g.outer.find(o=>o.id===shadow)!;
const emberZone = g.outer.find(o=>o.id===ember)!;
const frostZone = g.outer.find(o=>o.id===frost)!;
const wreckZone = g.outer.find(o=>o.id===wreck)!;
const ironZone = g.outer.find(o=>o.id===iron)!;
const thunderZone = g.outer.find(o=>o.id===thunder)!;
const moonZone = g.outer.find(o=>o.id===moon)!;
const windZone = g.outer.find(o=>o.id===wind)!;
const pollenZone = g.outer.find(o=>o.id===pollen)!;
const wildZone = g.outer.find(o=>o.id===wild)!;
const sunZone = g.outer.find(o=>o.id===sun)!;
const pineZone = g.outer.find(o=>o.id===pine)!;
const plumZone = g.outer.find(o=>o.id===plum)!;
const core:Key[] = [...g.matrix.flat()];
for(const k of [pine,plum,sun,wild,pollen,wind,moon,thunder,iron,wreck,frost,ember,shadow,winterstorm,whitecrown,jadecrag,cloudwing,dawnsteam] as const)if(roomForMap(ids[k]))core.push(k);
const outside = g.outer.filter(o=>!core.some(k=>k===o.id));
const zonePath = (k:Key)=>k===dawnsteam?dawnsteamZone.d:k===cloudwing?cloudwingZone.d:k===jadecrag?jadecragZone.d:k===whitecrown?whitecrownZone.d:k===winterstorm?winterstormZone.d:k===shadow?shadowZone.d:k===ember?emberZone.d:k===frost?frostZone.d:k===wreck?wreckZone.d:k===iron?ironZone.d:k===thunder?thunderZone.d:k===moon?moonZone.d:k===wind?windZone.d:k===pollen?pollenZone.d:k===wild?wildZone.d:k===sun?sunZone.d:k===pine?pineZone.d:k===plum?plumZone.d:g.zones[k];
const anchors:Record<Key,number[]> = {[dawnsteam]:[...dawnsteamZone.anchor],[cloudwing]:[835,112],[jadecrag]:[1143,197],[whitecrown]:[1373,110],[winterstorm]:[1310,284],[shadow]:[...shadowZone.anchor],[ember]:[...emberZone.anchor],[frost]:[1240,565],[wreck]:[1030,636],[iron]:[...ironZone.anchor],[thunder]:[...thunderZone.anchor],[moon]:[393,594],[wind]:[...windZone.anchor],[pollen]:[402,500],[wild]:[...wildZone.anchor],[sun]:[sunZone.anchor[0]+10,sunZone.anchor[1]+16],[plum]:[...plumZone.anchor],[pine]:[pineZone.anchor[0],pineZone.anchor[1]+12],n:[620,357],ne:[831,347],e:[1042,356],nw:[596,472],c:[819,482],
 se:[1045,479],w:[599,578],sw:[810,610],s:[1033,580]};
const range = (k:Key):Range|undefined => mapLevels(ids[k]);
const name = (k:Key)=>TH.mapNames[ids[k]]!;
const live = (k:Key)=>!!roomForMap(ids[k]);
const outer = (key:string)=>g.outer.find(z=>z.id===key);
// (แชมป์ G9.59 G9.61) ช่องวงนอก (n-05 หุบสน n-04 เนินเหมย และช่องที่จะเพิ่ม) นับเป็นแมพเฉพาะเมื่อห้องเปิด
// สวิตช์ปิด = เขตรอบนอกที่ล็อกเหมือนเดิม ไม่โชว์ชื่อแมพที่ยังไม่เปิด
const inside = (key:string):key is Key=>Object.hasOwn(ids,key)&&(!outer(key)||live(key as Key));
const title = (key:string)=>inside(key)?name(key):"เขตรอบนอก"+({n:"เหนือ",s:"ใต้",e:"ตะวันออก",w:"ตะวันตก"}[key[0]!]??"");
const caption = (k:Key)=>k==="c"?"เขตปลอดภัย":(k===whitecrown||k===jadecrag||k===cloudwing||k===dawnsteam)?"รอกำหนดเลเวลมอนสเตอร์":(k==="ne"?"มอนสเตอร์":"แนะนำ")+" Lv. "+range(k)?.join("–");
const sides = ["เหนือ","ตะวันออก","ใต้","ตะวันตก"];
function exits(k:Key){
  const links=layoutForMap(ids[k])?.links;
  // The atlas grid describes only the original nine zones. For the outer ring,
  // specify the bearing from the first zone, with the inverse for the return.
  const edges:readonly (readonly [Key,Key,string,number?])[]=[
    ...g.links, [cloudwing,dawnsteam,"ช่องเขาตะวันตก",3], [wild,dawnsteam,"ช่องเขาคบไฟคู่",0], [pine,cloudwing,"ช่องเขาเหนือ",0], [whitecrown,cloudwing,"ช่องเขาน้ำแข็ง",3], [pine,jadecrag,"หลักหินชายผา",1], [winterstorm,whitecrown,"ทางภูเขาน้ำแข็ง",0], [shadow,winterstorm,"เสาผลึกเหมันต์",0], [shadow,frost,"โคมชายแอ่งเกลือ",2], [ember,thunder,"ด่านธงอัสนี",1], [frost,wreck,"โคมชายแอ่งเกลือ",3], [wreck,"s","ด่านรวงข้าว",0], [wreck,iron,"โคมคนงาน",3], [iron,"sw","ด่านเกวียน",0], [iron,thunder,"ด่านธงอัสนี",3], [thunder,"w","ด่านเสาคู่",0], [moon,pollen,"โคมคู่",0], [moon,"w","เสาหินหลังคาแดง",1],
    [wind,sun,"ด่านธงสุริยัน",0], [wind,"n","เสาโคมคู่",1], [wind,pollen,"ธงชายทุ่ง",2],
    [pollen,"nw","บันไดหิน",1], ["ne",pine,"ด่านหอคู่",0], ["n",plum,"ซุ้มรากไม้",0], [plum,pine,"ทางเกวียน",1], [sun,plum,"ซุ้มศิลา",1], [wild,sun,"ซุ้มรากไม้",1],
  ];
  return edges.flatMap<{next:Key;label:string;side:number}>(([a,b,label,bearing])=>{
    const next=a===k?b:b===k?a:null;
    if(!next||!live(k)||!live(next)||!links?.some(l=>l.to===ids[next])||
      !layoutForMap(ids[next])?.links?.some(l=>l.to===ids[k])) return [];
    const side=bearing===undefined ? [-3,1,3,-1].indexOf(core.indexOf(next)-core.indexOf(k))
      : k===a ? bearing : (bearing+2)%4;
    return [{next,label,side}];
  }).sort((a,b)=>a.side-b.side);
}
/** ทางสั้นสุดผ่านประตู · pass = ผ่านได้เฉพาะแมพไหน (ปลายทางไม่ต้องผ่านเงื่อนไข) */
export function atlasRoute(from:Key,to:Key,pass:(k:Key)=>boolean=()=>true):Key[]{
  // Prefer the lower monster levels, then the safe village, when two routes have equal length.
  return calmRoute(from,to,k=>exits(k).map(e=>e.next).filter(n=>n===to||pass(n))
    .sort((a,b)=>Number(b==="c")-Number(a==="c")),k=>range(k)?.[1]??0);
}
const lock='<circle r="13" fill="#292116" stroke="#d7b271" stroke-width="1.6"/><image x="-8" y="-8" width="16" height="16" href="'+MAP_UI_ART+'lock.png"/>';
const terrain=(import.meta.env?.BASE_URL??"/")+"art/atlas/world-v11.webp";
const compass=MAP_UI_ART+"compass.png";

export class Atlas {
  private panel=document.createElement("section");
  private current:Key="c";
  private selected="c";
  private level=0;
  private fight:string|undefined;
  /** (G9.107) แมพที่เคยไป · null = เซิร์ฟเวอร์ยังไม่บอก (ถือว่าเคยไปทุกแมพ เซิร์ฟเวอร์ตรวจตอนวาร์ปอยู่แล้ว) */
  private visited:ReadonlySet<string>|null=null;
  private seen=(k:Key)=>!this.visited||k===this.current||this.visited.has(ids[k]);
  private get<T extends Element=HTMLElement>(sel:string){return this.panel.querySelector<T>(sel)!}
  constructor(host:HTMLElement,private back:()=>void,private close:()=>void,private travel:(path:string[])=>boolean,private warp:(mapId:string)=>void){
    const el=this.panel;
    el.className="u-atlas";el.hidden=true;el.setAttribute("aria-label","แผนที่โลก");
    el.innerHTML=`<style>${css}</style>
      <header><img src="${compass}" alt=""><h2>แผนที่โลก</h2>
        <span class="ua-whole">ทั้งทวีป</span>
        <span class="ua-hero"></span><button class="ua-back">แผนที่ย่อย</button><button class="ua-close" aria-label="ปิดแผนที่">×</button>
      </header>
      <div class="ua-body"><div class="ua-left">
        <div class="ua-window"><svg class="ua-land far" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="เลือกเขตบนแผนที่"></svg></div>
        <footer><button class="ua-home">◎ <span></span></button><span class="ua-key">${handWords("เลือกเขตแล้วกด เดินไป หรือคลิกขวาที่เขต","แตะเขต แล้วแตะ เดินไป")}　<i class="ua-grey"></i> ${TH.atlas.unseen}　<img src="${MAP_UI_ART}lock.png" alt=""> ยังไม่เปิด</span></footer>
      </div><aside aria-live="polite"></aside></div><div class="ua-tip" hidden></div>`;
    host.append(el);
    this.get(".ua-back").onclick=()=>this.hide();
    this.get(".ua-close").onclick=close;
    this.get(".ua-home").onclick=()=>this.pick(this.current);
    if(touchMode()){ // (G15.51) จอมือถือ: เริ่มแบบขยายให้อ่านชื่อเขตออก ลากดูได้ แตะ "ทั้งทวีป" สลับ
      const whole=this.get(".ua-whole");
      whole.setAttribute("role","button");
      whole.onclick=()=>{const fit=this.get(".ua-window").classList.toggle("ua-fit");whole.textContent=fit?"ขยาย":"ทั้งทวีป";this.centre();};
    }
    el.addEventListener("click",e=>{
      const target=(e.target as Element).closest("[data-key]");
      if(target)this.pick(target.getAttribute("data-key")!);
    });
    const svg=this.get<SVGSVGElement>(".ua-land");
    svg.addEventListener("contextmenu",e=>{
      if(e.button!==2)return;
      e.preventDefault();
      e.stopPropagation();
      const k=(e.target as Element).closest(".ua-zone")?.getAttribute("data-key");
      if(!k)return;
      this.pick(k);
      if(inside(k))this.walk(k);
    });
    svg.addEventListener("pointermove",e=>{
      if(e.pointerType==="touch")return;
      const key=(e.target as Element).closest("[data-key]")?.getAttribute("data-key");
      const tip=this.get(".ua-tip");
      tip.hidden=!key;
      if(!key)return;
      const text=title(key)+"  ·  "+(inside(key)&&live(key)?caption(key)+(key===this.current?"":this.seen(key)?" · "+handWords("คลิกขวาเพื่อเดินไป","แตะเพื่อเลือก"):" · "+TH.atlas.unseen):"ยังไม่เปิด");
      if(tip.textContent!==text)tip.textContent=text;
      const b=el.getBoundingClientRect();
      tip.style.left=Math.max(4,Math.min(b.width-tip.offsetWidth-6,e.clientX-b.left+12))+"px";
      tip.style.top=Math.max(4,e.clientY-b.top-tip.offsetHeight-14)+"px";
    });
    svg.addEventListener("pointerleave",()=>this.get(".ua-tip").hidden=true);
    el.addEventListener("keydown",e=>{
      const key=(e.target as Element).getAttribute("data-key");
      if(key&&e.target instanceof SVGElement&&(e.key==="Enter"||e.key===" ")){
        e.preventDefault();this.pick(key);
      }
      if(e.key==="Tab"){
        const all=[...el.querySelectorAll<HTMLElement>('button,[tabindex="0"]')].filter(n=>n.getClientRects().length);
        if(document.activeElement===(e.shiftKey?all[0]:all.at(-1))){
          e.preventDefault();(e.shiftKey?all.at(-1):all[0])?.focus();
        }
      }
    });
  }
  /** (G15.51) จอมือถือ: เลื่อนแผนที่ที่ขยายไว้ให้เขตกลางทวีปอยู่กลางช่อง */
  private centre(){
    if(!touchMode())return;
    const w=this.get(".ua-window");
    w.scrollLeft=(w.scrollWidth-w.clientWidth)*.49;
    w.scrollTop=(w.scrollHeight-w.clientHeight)*.52;
  }
  open(mapId:string,level:number){
    const here=core.find(k=>ids[k]===mapId);
    if(!here)throw Error("Unknown atlas location");
    this.current=here;this.selected=here;this.level=level;
    this.panel.hidden=false;
    this.get(".ua-home span").textContent="คุณอยู่ที่"+name(here);
    this.get(".ua-back").title="แผนที่ย่อย · "+name(here);
    this.draw();this.card();this.centre();this.get(".ua-back").focus({preventScroll:true});
  }
  hide(){
    if(this.panel.hidden)return;
    this.panel.hidden=true;this.get(".ua-tip").hidden=true;this.back();
  }
  setVisited(maps:readonly string[]|undefined){
    this.visited=maps?new Set(maps):null;
    if(!this.panel.hidden){this.draw();this.card()}
  }
  /** (G8.42) ระหว่างสู้: ปุ่มวาร์ปกดไม่ได้ บอกเวลาที่เหลือใต้ปุ่ม · undefined = กดได้ */
  setFight(text:string|undefined){
    if(this.fight===text)return;
    this.fight=text;
    this.paintFight();
  }
  private paintFight(){
    const go=this.panel.querySelector<HTMLButtonElement>(".ua-warp-go"),wait=this.panel.querySelector<HTMLElement>(".ua-warp-wait");
    if(!go||!wait)return;
    go.disabled=this.fight!==undefined;
    wait.hidden=!go.disabled;
    wait.textContent=this.fight??"";
  }
  setLevel(level:number){this.level=level;if(!this.panel.hidden)this.card()}
  private pick(key:string){
    if(!inside(key)&&!outer(key))return;
    this.selected=key;this.get(".ua-tip").hidden=true;
    // Selection changes the card only. The parent WorldMap always owns the current room.
    for(const zone of this.panel.querySelectorAll<SVGElement>(".ua-zone"))zone.setAttribute("aria-pressed",String(zone.dataset.key===key));
    this.card();
  }
  private draw(){
    this.get(".ua-tip").hidden=true;
    const svg=this.get<SVGSVGElement>(".ua-land");
    svg.setAttribute("viewBox","0 0 1672 941");
    const zone=(k:string,d:string)=>`<path class="ua-zone" role="button" tabindex="0" aria-label="${title(k)} · ${inside(k)&&live(k)?this.seen(k)?"เปิดแล้ว":TH.atlas.unseen:"ยังไม่เปิด"}" aria-pressed="${k===this.selected}" d="${d}" data-key="${k}"/>`;
    const line=(d:string,w:number)=>`<path d="${d}" stroke="#142628" stroke-width="${w+1.5}" opacity=".7"/><path d="${d}" stroke="#fff2c6" stroke-width="${w}"/>`;
    const factor=1.52;
    const shapes=(list:Key[])=>list.map(k=>'<path d="'+zonePath(k)+'"/>').join("");
    // (G9.107) เคยไปแล้ว = สีเต็ม · เปิดแล้วแต่ยังไม่เคยไป = ขาวดำ · ยังไม่เปิด = มืด มีแม่กุญแจ
    svg.innerHTML=`<defs><clipPath id="ua-open">${shapes(core.filter(k=>live(k)&&this.seen(k)))}</clipPath>
      <clipPath id="ua-unseen">${shapes(core.filter(k=>live(k)&&!this.seen(k)))}</clipPath>
      <image id="ua-earth" href="${terrain}" width="1672" height="941"/></defs>
      <use href="#ua-earth" style="filter:grayscale(.88) brightness(.71)"/>
      <g clip-path="url(#ua-unseen)"><use href="#ua-earth" style="filter:grayscale(1) brightness(.86)"/></g>
      <use href="#ua-earth" clip-path="url(#ua-open)"/>
      <g fill="none" stroke-dasharray="8 8" stroke-linecap="round" pointer-events="none">
        <g opacity=".67">${line(g.rest,1.3*factor)}</g>${line(g.borders,1.65*factor)}
      </g>
      <path d="${g.frame}" fill="none" stroke="#ffe0a0" stroke-width="${2*factor}"/>
      ${outside.map(o=>zone(o.id,o.d)).join("")}${core.map(k=>zone(k,zonePath(k))).join("")}
      <g pointer-events="none">
      ${outside.map(o=>`<g transform="translate(${o.anchor}) scale(1.32)">${lock}</g>`).join("")}
      ${core.map(k=>{
        const [x,y]=anchors[k] as [number,number];
        const current=this.current===k,opened=live(k),grey=opened&&!this.seen(k);
        const label=k==="c"?"หมู่บ้าน":name(k);
        const w=[...label].filter(c=>!/[ัิ-ฺ็-๎]/.test(c)).length*9.4+26;
        const scale=1.55;
        return `<g transform="translate(${x} ${y}) scale(${scale})">
          ${current?'<g transform="translate(0 -30)">'+personGlyph+'</g>':!opened?'<g transform="translate(0 -30)">'+lock+'</g>':""}
          <rect x="${-w/2}" y="-14" width="${w}" height="27" rx="13" fill="${current?"#005955":grey?"#2b2b2bed":"#0a2326ed"}" stroke="${current?"#affff1":grey?"#a9a9a9":"#ecd299"}" stroke-width="1.25"/>
          <text fill="${current?"#c6fff5":grey?"#dcdcdc":"#fff3d5"}" y="5" font-size="15" text-anchor="middle">${label}</text></g>`;
      }).join("")}</g>`;
  }
  /** เดินไปเขตนี้เองผ่านประตูทีละแมพ (ปุ่มเดินไป และคลิกขวาที่เขต) แล้วปิดแผนที่ให้เห็นทาง */
  private walk(k:Key){
    if(!live(k)||k===this.current||!this.seen(k))return;
    const path=this.route(k);
    if(path.length>1&&this.travel(path.map(key=>ids[key])))this.close();
  }
  /** ทางที่ผ่านแต่แมพที่เคยไป · ไม่มีทางแบบนั้น = ทางสั้นสุด (เคยวาร์ปมาก่อนมีกติกานี้) */
  private route(k:Key){
    const known=atlasRoute(this.current,k,this.seen);
    return known.length?known:atlasRoute(this.current,k);
  }
  /** (G8.18 G2.19) ปุ่มเดินไปและวาร์ปใต้การ์ดของเขตที่เลือก: เฉพาะเขตที่เปิดแล้วและไม่ใช่ที่ที่ยืนอยู่ */
  private card(){
    this.paintCard();
    const k=this.selected;
    if(!inside(k)||!live(k)||k===this.current||!this.seen(k))return;
    const box=this.get("aside");
    const row=document.createElement("div");
    row.className="ua-warp";
    // (G2.19) เดินไปเองไม่เสียเหรียญ · ปุ่มอยู่ใต้ชื่อเขต ไม่ต้องเลื่อนการ์ดลงไปหา
    const gates=this.route(k).length-1;
    row.innerHTML=`${gates>0?`<button type="button" class="ua-walk-go" title="เดินไป${name(k)}เอง ผ่าน ${gates} ประตู">เดินไป · ฟรี</button>`:""}<button type="button" class="ua-warp-go" title="วาร์ปไป${name(k)}">✦ วาร์ป · ${WARP_COST} เหรียญ</button><small class="ua-warp-wait" aria-live="off" hidden></small>`;
    row.querySelector(".ua-walk-go")?.addEventListener("click",()=>this.walk(k));
    row.querySelector(".ua-warp-go")!.addEventListener("click",()=>this.warp(ids[k]));
    const under=box.querySelector(".ua-info .ua-lv"),pad=box.querySelector(".ua-field #pad");
    if(under)under.after(row);
    else if(pad)pad.prepend(row);
    else box.append(row);
    this.paintFight();
  }
  private paintCard(){
    this.get(".ua-hero").textContent=this.level>0?"ตัวละคร Lv. "+this.level:"";
    const k=this.selected,box=this.get("aside");
    box.scrollTop=0;
    if(!inside(k)||!live(k)){
      const o=outer(k);
      const [x,y]=o?.anchor??anchors[k as Key];
      box.innerHTML=`<div class="ua-cover ua-locked" style="background-image:url('${terrain}');background-position:${(x??0)/16.72}% ${(y??0)/9.41}%"><img src="${MAP_UI_ART}lock.png" alt=""></div>
        <div class="ua-info"><strong class="ua-tag">ยังไม่เปิด</strong><h3>${title(k)}</h3>
        <p>ยังเดินทางเข้าเขตนี้ไม่ได้ในเบต้ารอบนี้</p><h4>ข้อมูลพื้นที่</h4><p>ยังไม่ประกาศระดับ มอนสเตอร์ และทางเข้า</p>
        <button class="ua-row" data-key="${this.current}">กลับไปดูตำแหน่งของฉัน <b>›</b></button></div>`;
      return;
    }
    const layout=layoutForMap(ids[k])!,routes=exits(k),path=this.seen(k)?this.route(k):atlasRoute(this.current,k);
    const status=gateStatus(this.level,range(k));
    const risk=this.level>0&&k!=="c"?`<span style="color:${status.ink}">${status.key==="danger"?"⚠ ":""}${status.text}</span>`:"";
    const row=routes.map(({next,label,side})=>`<button class="ua-row" data-key="${next}"><i>${["↑","→","↓","←"][side]}</i><span>${name(next)}<small>${sides[side]} · ${label}</small></span><b>›</b></button>`).join("");
    const spots=layout.landmarks?.filter(l=>!layout.links?.some(gate=>!gate.to&&gate.label===l.name)).slice(0,3).map(l=>l.name).join(" · ");
    const route=path.length>1?`<h4>เส้นทางจากจุดที่อยู่ · ${path.length-1} ประตู</h4><p>${path.map(p=>p==="c"?"หมู่บ้าน":name(p)).join("  →  ")}</p>`:"";
    if(!this.seen(k)){
      // (G9.107) ยังไม่เคยไป: ภาพขาวดำ บอกวิธีเปิดและทางเข้า ไม่มีปุ่มวาร์ปหรือเดินไป
      const view=mapPicture(ids[k]);
      box.innerHTML=`<div class="ua-cover ua-unseen">${view?'<img src="'+view+'" alt="">':""}<strong class="ua-tag">${TH.atlas.unseen}</strong></div>
        <div class="ua-info"><h3>${name(k)}</h3><div class="ua-lv"><b>${caption(k)}</b>${risk}</div>
        <p class="ua-how">${TH.atlas.unseenHow}</p>${route}<h4>${TH.atlas.ways} · ${routes.length} ประตู</h4>${row}</div>`;
      return;
    }
    if(k===pollen || k==="e" || k==="ne" || k==="n" || k==="nw" || k==="w" || k==="sw" || k==="s" || k==="se"){
      meadowCard(box,this.current===k,risk,route,spots??"",row,routes.length,k===pollen||k==="e"||k==="n"||k==="nw"||k==="w"||k==="sw"||k==="s"||k==="se",k==="nw",k==="w",k==="sw",k==="s",k==="se",k==="e",k===pollen);
      return;
    }
    const picture=mapPicture(ids[k]);
    box.innerHTML=`<div class="ua-cover">${picture?'<img src="'+picture+'" alt="ภาพรวม'+name(k)+'">':""}
        <strong class="ua-tag">${this.current===k?"◎ คุณอยู่ที่นี่":"✓ เปิดแล้ว"}</strong></div>
      <div class="ua-info"><h3>${name(k)}</h3><div class="ua-lv"><b>${caption(k)}</b>${risk}</div>
      ${route}<h4>จุดสำคัญ</h4><p>${spots??"กำลังสำรวจ"}</p>
      ${k==="c"?"":k===dawnsteam?"<p class='ua-note'>ธาตุเด่น · ไฟและน้ำ</p><p class='ua-note'>ลานบอสเตรียมไว้ · มอนสเตอร์รอออกแบบ</p>":k===cloudwing?"<p class='ua-note'>ธาตุเด่น · ลมและน้ำแข็ง</p><p class='ua-note'>ลานบอสเตรียมไว้ · มอนสเตอร์รอออกแบบ</p>":k===jadecrag?"<p class='ua-note'>ธาตุเด่น · ดินและน้ำแข็ง</p><p class='ua-note'>ลานบอสเตรียมไว้ · มอนสเตอร์รอออกแบบ</p>":k===whitecrown?"<p class='ua-note'>ธาตุเด่น · น้ำแข็ง</p><p class='ua-note'>ลานบอสเตรียมไว้ · มอนสเตอร์รอออกแบบ</p>":k===winterstorm?"<p class='ua-note'>ธาตุเด่น · น้ำแข็งและสายฟ้า</p><p class='ua-note'>ลานบอสเตรียมไว้ · มอนสเตอร์รอออกแบบ</p>":k===shadow?"<p class='ua-note'>ธาตุเด่น · ความมืด</p><p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>":k===ember?"<p class='ua-note'>ธาตุเด่น · ไฟ</p><p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>":k===frost?"<p class='ua-note'>ธาตุเด่น · น้ำแข็ง</p><p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>":k===wreck?"<p class='ua-note'>ธาตุเด่น · โกสต์</p><p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>":k===iron?"<p class='ua-note'>ธาตุเด่น · เหล็กและดิน</p><p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>":k===thunder?"<p class='ua-note'>ธาตุเด่น · สายฟ้า</p><p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>":k===moon?"<p class='ua-note'>ธาตุเด่น · น้ำ</p><p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>":k===wind?"<p class='ua-note'>ธาตุเด่น · ลม</p><p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>":"<p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>"}
      <h4>ทางเชื่อม · ${routes.length} ประตู</h4>${row}</div>`;
  }
}
