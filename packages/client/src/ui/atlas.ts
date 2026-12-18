import { layoutForMap, roomForMap } from "@upclass/shared/data/world.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { YOUNGLEAF_TYPES } from "@upclass/shared/data/youngleaf.ts";
import { TH } from "../logic/text-th.ts";
import { mapPicture, MAP_UI_ART } from "../art/ui/v71-art.ts";
import { suggested } from "../art/world/paint-meadow.ts";
import { gateStatus, type Range } from "../art/world/paint-village.ts";
import { geometry as g } from "./atlas-geometry.ts";
import { personGlyph } from "./player-badge.ts";
import { meadowCard } from "./atlas-field.ts";
import { worldMapMarkers, mapPercent } from "../logic/world-map.ts";
import { css } from "./atlas-style.ts";

const ids = { n:"hollowwood-01", ne:"meadow-01", e:"crystal-cavern-01",
  nw:"forest-stairs-01", c:"town-01", se:"amber-root-01",
  w:"watchtower-01", sw:"caravan-camp-01", s:"windmill-bluff-01" } as const;
type Key = keyof typeof ids;
const core = g.matrix.flat();
const anchors:Record<Key,number[]> = {n:[620,357],ne:[831,347],e:[1042,356],nw:[596,472],c:[819,482],
 se:[1045,479],w:[599,578],sw:[810,610],s:[1033,580]};
const beasts = [SLIME_LEAF,...YOUNGLEAF_TYPES];
const range = (k:Key):Range|undefined => k==="ne" ? [Math.min(...beasts.map(m=>m.level!)),Math.max(...beasts.map(m=>m.level!))] : suggested[ids[k]];
const name = (k:Key)=>TH.mapNames[ids[k]]!;
const live = (k:Key)=>!!roomForMap(ids[k]);
const outer = (key:string)=>g.outer.find(z=>z.id===key);
const inside = (key:string):key is Key=>Object.hasOwn(ids,key);
const title = (key:string)=>inside(key)?name(key):"เขตรอบนอก"+({n:"เหนือ",s:"ใต้",e:"ตะวันออก",w:"ตะวันตก"}[key[0]!]??"");
const caption = (k:Key)=>k==="c"?"เขตปลอดภัย":(k==="ne"?"มอนสเตอร์":"แนะนำ")+" Lv. "+range(k)?.join("–");
const sides = ["เหนือ","ตะวันออก","ใต้","ตะวันตก"];
function exits(k:Key){
  const links=layoutForMap(ids[k])?.links;
  return g.links.flatMap(([a,b,label])=>{
    const next=a===k?b:b===k?a:null;
    if(!next||!live(k)||!live(next)||!links?.some(l=>l.to===ids[next])||
      !layoutForMap(ids[next])?.links?.some(l=>l.to===ids[k])) return [];
    const side=[-3,1,3,-1].indexOf(core.indexOf(next)-core.indexOf(k));
    return [{next,label,side}];
  }).sort((a,b)=>a.side-b.side);
}
export function atlasRoute(from:Key,to:Key):Key[]{
  const queue:Key[][]=[[from]],seen=new Set([from]);
  for(const path of queue){
    const k=path.at(-1)!;
    if(k===to)return path;
    // Prefer the safe village when two routes have equal length.
    for(const {next} of exits(k).sort((a,b)=>Number(b.next==="c")-Number(a.next==="c")))if(!seen.has(next)){
      seen.add(next);queue.push([...path,next]);
    }
  }
  return [];
}
type Point = { x:number; y:number };
const lock='<circle r="13" fill="#292116" stroke="#d7b271" stroke-width="1.6"/><image x="-8" y="-8" width="16" height="16" href="'+MAP_UI_ART+'lock.png"/>';
const terrain=(import.meta.env?.BASE_URL??"/")+"art/atlas/patch1.webp";
const compass=MAP_UI_ART+"compass.png";

export class Atlas {
  private panel=document.createElement("section");
  private current:Key="c";
  private selected="c";
  private area?:Key;
  private self?:Point;
  private others:readonly Point[]=[];
  private level=0;
  private get<T extends Element=HTMLElement>(sel:string){return this.panel.querySelector<T>(sel)!}
  constructor(host:HTMLElement,private back:()=>void,close:()=>void){
    const el=this.panel;
    el.className="u-atlas";el.hidden=true;el.setAttribute("aria-label","แผนที่โลก");
    el.innerHTML=`<style>${css}</style>
      <header><img src="${compass}" alt=""><h2>แผนที่โลก</h2>
        <nav><button class="ua-whole">ทั้งทวีป</button></nav>
        <span class="ua-hero"></span><button class="ua-back">แผนที่ย่อย</button><button class="ua-close" aria-label="ปิดแผนที่">×</button>
      </header>
      <div class="ua-body"><div class="ua-left">
        <div class="ua-window"><svg class="ua-land" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="เลือกเขตบนแผนที่"></svg></div>
        <footer><button class="ua-home">◎ <span></span></button><span class="ua-key">◆ เปิดแล้ว　<img src="${MAP_UI_ART}lock.png" alt=""> ยังไม่เปิด</span></footer>
      </div><aside aria-live="polite"></aside></div><div class="ua-tip" hidden></div>`;
    host.append(el);
    this.get(".ua-back").onclick=()=>this.hide();
    this.get(".ua-close").onclick=close;
    this.get(".ua-home").onclick=()=>this.pick(this.current);
    this.get(".ua-whole").onclick=()=>{this.draw();this.card()};
    el.addEventListener("click",e=>{
      const target=(e.target as Element).closest("[data-key]");
      if(target)this.pick(target.getAttribute("data-key")!);
    });
    const svg=this.get<SVGSVGElement>(".ua-land");
    svg.addEventListener("pointermove",e=>{
      if(e.pointerType==="touch")return;
      const key=(e.target as Element).closest("[data-key]")?.getAttribute("data-key");
      const tip=this.get(".ua-tip");
      tip.hidden=!key;
      if(!key)return;
      const text=title(key)+"  ·  "+(inside(key)&&live(key)?caption(key):"ยังไม่เปิด");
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
  open(mapId:string,level:number){
    const here=core.find(k=>ids[k]===mapId);
    if(!here)throw Error("Unknown atlas location");
    this.current=here;this.selected=here;this.level=level;this.self=undefined;this.others=[];
    this.panel.hidden=false;
    this.get(".ua-home span").textContent="คุณอยู่ที่"+name(here);
    this.draw();this.card();this.get(".ua-back").focus({preventScroll:true});
  }
  hide(){
    if(this.panel.hidden)return;
    this.area=undefined;this.panel.hidden=true;this.get(".ua-tip").hidden=true;this.back();
  }
  setLevel(level:number){this.level=level;if(!this.panel.hidden)this.card()}
  private pick(key:string){
    if(!inside(key)&&!outer(key))return;
    this.selected=key;this.get(".ua-tip").hidden=true;
    if(inside(key)&&live(key)){
      this.drawArea(key);
      this.get(".ua-whole").focus({preventScroll:true});
    }else if(this.area)this.draw();
    for(const zone of this.panel.querySelectorAll<SVGElement>(".ua-zone"))zone.setAttribute("aria-pressed",String(zone.dataset.key===key));
    this.card();
  }
  private draw(){
    this.get(".ua-tip").hidden=true;
    const svg=this.get<SVGSVGElement>(".ua-land");
    this.area=undefined;
    this.get(".ua-whole").setAttribute("aria-pressed","true");
    this.get(".ua-key").innerHTML='◆ เปิดแล้ว　<img src="'+MAP_UI_ART+'lock.png" alt=""> ยังไม่เปิด';
    svg.setAttribute("viewBox","0 0 1672 941");
    svg.setAttribute("aria-label","เลือกเขตบนแผนที่");
    svg.setAttribute("class","ua-land far");
    const zone=(k:string,d:string)=>`<path class="ua-zone" role="button" tabindex="0" aria-label="${title(k)} · ${inside(k)&&live(k)?"เปิดแล้ว":"ยังไม่เปิด"}" aria-pressed="${k===this.selected}" d="${d}" data-key="${k}"/>`;
    const line=(d:string,w:number)=>`<path d="${d}" stroke="#142628" stroke-width="${w+1.5}" opacity=".7"/><path d="${d}" stroke="#fff2c6" stroke-width="${w}"/>`;
    const factor=1.52;
    svg.innerHTML=`<defs><clipPath id="ua-open">${core.filter(live).map(k=>'<path d="'+g.zones[k]+'"/>').join("")}</clipPath>
      <image id="ua-earth" href="${terrain}" width="1672" height="941"/></defs>
      <use href="#ua-earth" style="filter:grayscale(.88) brightness(.71)"/>
      <use href="#ua-earth" clip-path="url(#ua-open)"/>
      <g fill="none" stroke-dasharray="8 8" stroke-linecap="round" pointer-events="none">
        <g opacity=".67">${line(g.rest,1.3*factor)}</g>${line(g.borders,1.65*factor)}
      </g>
      <path d="${g.frame}" fill="none" stroke="#ffe0a0" stroke-width="${2*factor}"/>
      ${g.outer.map(o=>zone(o.id,o.d)).join("")}${core.map(k=>zone(k,g.zones[k])).join("")}
      <g pointer-events="none">
      ${g.outer.map(o=>`<g transform="translate(${o.anchor}) scale(1.32)">${lock}</g>`).join("")}
      ${core.map(k=>{
        const [x,y]=anchors[k] as [number,number];
        const current=this.current===k,opened=live(k);
        const label=k==="c"?"หมู่บ้าน":name(k);
        const w=[...label].filter(c=>!/[ัิ-ฺ็-๎]/.test(c)).length*9.4+26;
        const scale=1.55;
        return `<g transform="translate(${x} ${y}) scale(${scale})">
          ${current?'<g transform="translate(0 -30)">'+personGlyph+'</g>':!opened?'<g transform="translate(0 -30)">'+lock+'</g>':""}
          <rect x="${-w/2}" y="-14" width="${w}" height="27" rx="13" fill="${current?"#005955":"#0a2326ed"}" stroke="${current?"#affff1":"#ecd299"}" stroke-width="1.25"/>
          <text fill="${current?"#c6fff5":"#fff3d5"}" y="5" font-size="15" text-anchor="middle">${label}</text></g>`;
      }).join("")}</g>`;
  }
  position(self:Point|undefined,others:readonly Point[]){
    if(this.panel.hidden)return;
    this.self=self;this.others=others;
    if(this.area!==this.current)return;
    const layout=layoutForMap(ids[this.current])!;
    const place=(marker:SVGElement,point:Point,scale:number)=>{
      const {left,top}=mapPercent(point,layout);
      marker.setAttribute("transform",`translate(${left*12.8} ${top*7.2}) scale(${scale})`);
    };
    const badge=this.get<SVGElement>("#ua-self");
    badge.setAttribute("visibility",self?"visible":"hidden");
    if(self)place(badge,self,1.65);
    const dots=this.get<SVGElement>("#ua-others");
    if(dots.childElementCount!==others.length)
      dots.innerHTML='<circle r="8" fill="#9edaff" stroke="#09212d" stroke-width="3"/>'.repeat(others.length);
    others.forEach((p,i)=>place(dots.children[i] as SVGElement,p,1));
  }
  private drawArea(k:Key){
    const svg=this.get<SVGSVGElement>(".ua-land");
    const layout=layoutForMap(ids[k])!;
    this.area=k;
    this.get(".ua-whole").setAttribute("aria-pressed","false");
    this.get(".ua-key").textContent="◆ ประตู　● จุดสำคัญ";
    svg.setAttribute("viewBox","0 0 1280 720");
    svg.setAttribute("aria-label","แผนที่ย่อย "+name(k));
    svg.setAttribute("class","ua-land area");
    const labels:{x:number;y:number;w:number}[]=[];
    const pins=worldMapMarkers(layout).sort((a,b)=>Number(!!b.exit)-Number(!!a.exit)).map(m=>{
      const {left,top}=mapPercent(m,layout);
      const x=left*12.8,y=top*7.2;
      const to=m.exit&&layout.links?.find(l=>l.id===m.exit?.id)?.to;
      const dest=core.find(t=>ids[t]===to);
      const open=dest&&live(dest);
      const label=dest&&open?"ไป"+name(dest):m.name+(m.exit?" · ล็อก":"");
      const w=32+[...label].filter(c=>!/[ัิ-ฺ็-๎]/.test(c)).length*15;
      const tx=Math.min(1270-w/2,Math.max(w/2+10,x));
      const ty=[-40,40,-84,84,-128,128].map(d=>y+d).find(v=>v>22&&v<698&&
        !labels.some(p=>Math.abs(v-p.y)<42&&Math.abs(tx-p.x)<(w+p.w)/2+6));
      const mark=m.exit?(open?'<path d="M0-13 13 0 0 13-13 0Z" fill="#ffd878" stroke="#3e2411" stroke-width="3"/>':lock):
        '<circle r="8" fill="#fff2c7" stroke="#193233" stroke-width="3"/>';
      if(ty===undefined)return `<g transform="translate(${x} ${y})"><title>${label}</title>${mark}</g>`;
      labels.push({x:tx,y:ty,w});
      return `<g transform="translate(${x} ${y})">${mark}</g>
        <g transform="translate(${tx} ${ty})"><rect x="${-w/2}" y="-19" width="${w}" height="38" rx="13" fill="#081d20e6" stroke="${open?"#ffcf77":"#bcd9c8"}" stroke-width="2"/>
        <text y="8" fill="${open?"#ffdf98":"#fff7df"}" font-size="23" text-anchor="middle">${label}</text></g>`;
    }).join("");
    svg.style.transformOrigin=anchors[k][0]!/16.72+"% "+anchors[k][1]!/9.41+"%";
    svg.innerHTML=`<image href="${mapPicture(ids[k])}" width="1280" height="720" preserveAspectRatio="none"/>${pins}
      ${k===this.current?'<g id="ua-others"></g><g id="ua-self" aria-label="ตำแหน่งของฉัน">'+personGlyph+'</g>':""}`;
    this.position(this.self,this.others);
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
      svg.animate([{transform:"scale(.72)",opacity:.3},{transform:"scale(1)",opacity:1}],{duration:260,easing:"ease-out"});
  }
  private card(){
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
    const layout=layoutForMap(ids[k])!,routes=exits(k),path=atlasRoute(this.current,k);
    const status=gateStatus(this.level,range(k));
    const risk=this.level>0&&k!=="c"?`<span style="color:${status.ink}">${status.key==="danger"?"⚠ ":""}${status.text}</span>`:"";
    const row=routes.map(({next,label,side})=>`<button class="ua-row" data-key="${next}"><i>${["↑","→","↓","←"][side]}</i><span>${name(next)}<small>${sides[side]} · ${label}</small></span><b>›</b></button>`).join("");
    const spots=layout.landmarks?.filter(l=>!layout.links?.some(gate=>!gate.to&&gate.label===l.name)).slice(0,3).map(l=>l.name).join(" · ");
    const route=path.length>1?`<h4>เส้นทางจากจุดที่อยู่ · ${path.length-1} ประตู</h4><p>${path.map(p=>p==="c"?"หมู่บ้าน":name(p)).join("  →  ")}</p>`:"";
    if(k==="ne"){
      meadowCard(box,this.current===k,risk,route,spots??"",row,routes.length);
      return;
    }
    const picture=mapPicture(ids[k]);
    box.innerHTML=`<div class="ua-cover">${picture?'<img src="'+picture+'" alt="ภาพรวม'+name(k)+'">':""}
        <strong class="ua-tag">${this.current===k?"◎ คุณอยู่ที่นี่":"✓ เปิดแล้ว"}</strong></div>
      <div class="ua-info"><h3>${name(k)}</h3><div class="ua-lv"><b>${caption(k)}</b>${risk}</div>
      ${route}<h4>จุดสำคัญ</h4><p>${spots??"กำลังสำรวจ"}</p>
      ${k==="c"?"":"<p class='ua-note'>ยังไม่มีมอนสเตอร์ประจำพื้นที่</p>"}
      <h4>ทางเชื่อม · ${routes.length} ประตู</h4>${row}</div>`;
  }
}
