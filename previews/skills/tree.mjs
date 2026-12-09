import {kindLabel} from './progression.mjs';
// Positions are local to each discipline. Edges and their labels use the same rules as learning.
const lanes=[
 ['คมดาบ','โจมตีหมู่',[['thrust',50,0],['sweep',50,1],['cleave',26,2],['edge',74,2],['storm',26,3]]],
 ['โล่พิทักษ์','ควบคุมและป้องกัน',[['bash',50,0],['guard',30,1],['riposte',77,1],['rally',20,2],['pace',60,2],['quake',20,3]]],
 ['ใจนักรบ','ฟื้นฟูและยืนระยะ',[['steadfast',50,0],['breather',26,1],['heart',74,1],['hunt',26,2],['valor',26,3]]]
];
const lock='<svg class="padlock" viewBox="0 0 16 18" aria-hidden="true"><path d="M4 8V6a4 4 0 1 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2" y="8" width="12" height="9" rx="2" fill="currentColor"/><circle cx="8" cy="12" r="1.5" fill="#152123"/></svg>';
export function tree(skills,state,pick,required,usable,icon){
 const trail=new Set();
 for(let id=pick;id;id=skills[id].need?.[0])trail.add(id);
 return lanes.map(([name,role,nodes],lane)=>{
   let edges='',labels='',buttons='';
   for(const [id,x,row] of nodes){
     const s=skills[id],n=state.ranks[id],blocked=required(state,id),y=9+row*137;
     const status=n?'learned':blocked?'sealed':'available';
     if(s.need){
       const [parent,level]=s.need,px=nodes.find(v=>v[0]===parent)[1],lit=trail.has(id)||parent===pick;
       const cls=(blocked?'waiting':'met')+(lit?' path':'');
       const d='M'+px+' '+(y-38)+' V'+(y-36)+' L'+x+' '+(y-29)+' V'+(y-1);
       edges+='<path class="'+cls+'" d="'+d+'"/>';
       labels+='<span class="gate '+cls+'" style="left:'+x+'%;top:'+(y-19)+'px">'+(blocked?'':'✓ ')+'Lv. '+level+'</span>';
     }
     buttons+='<button style="left:'+x+'%;top:'+y+'px" class="tile '+status+(trail.has(id)?' trail':'')+'" data-id="'+id+'" aria-pressed="'+(id===pick)+'" draggable="'+usable(state,id)+'" title="'+s.name+' · '+kindLabel(s)+' · '+(blocked||s.effect)+'">'+icon(id)+'<b>'+s.name+'</b><span class="tag '+s.kind+'">'+kindLabel(s)+'</span><small>'+(n?'Lv. '+n+' / '+s.max:blocked?lock+'ยังล็อก':'เรียนได้')+'</small></button>';
   }
   return '<div class="lane l'+lane+'"><h3>'+name+'<small>'+role+'</small></h3><div class="nodes"><svg class="edges" viewBox="0 0 100 548" preserveAspectRatio="none" aria-hidden="true">'+edges+'</svg>'+labels+buttons+'</div></div>';
 }).join('');
}
export function links(skills,state,id){
 const s=skills[id],out=[];
 if(s.need){
   const [parent,n]=s.need,have=state.ranks[parent];
   out.push('<button data-id="'+parent+'">'+(have>=n?'✓ ผ่านแล้ว':'ต้องเรียน')+' · '+skills[parent].name+' <b>'+have+' / '+n+'</b> ระดับ ‹</button>');
 }
 for(const child of Object.values(skills).filter(c=>c.need?.[0]===id)){
   const n=child.need[1],left=n-state.ranks[id];
   out.push('<button data-id="'+child.id+'">'+s.name+' Lv. '+n+' → <b>'+child.name+'</b> '+(left>0?'(ขาด '+left+')':'✓')+' ›</button>');
 }
 return '<nav aria-label="เงื่อนไขและสกิลที่เกี่ยวข้อง">'+out.join('')+'</nav>';
}
