import {kindLabel} from './progression.mjs';
// Four successive columns per discipline. The last coordinate selects the upper,
// lower or central track. Requirements come from the same rules as the Learn button.
const branches=[
 ['คมดาบ','โจมตีหมู่',[['thrust',0,.5],['sweep',1,.5],['cleave',2,0],['edge',2,1],['storm',3,0]]],
 ['โล่พิทักษ์','ควบคุมและป้องกัน',[['bash',0,.5],['guard',1,0],['riposte',1,1],['rally',2,0],['pace',2,1],['quake',3,0]]],
 ['ใจนักรบ','ฟื้นฟูและยืนระยะ',[['steadfast',0,.5],['breather',1,0],['heart',1,1],['hunt',2,0],['valor',3,0]]]
];
const padlock='<svg class="padlock" viewBox="0 0 16 18" aria-hidden="true"><path d="M4 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2" y="8" width="12" height="9" rx="2" fill="currentColor"/><circle cx="8" cy="12" r="1.5" fill="#eee"/></svg>';
export function tree(skills,state,pick,required,usable,icon){
 const trail=new Set();
 for(let id=pick;id;id=skills[id].need?.[0])trail.add(id);
 return branches.map(([name,role,nodes],lane)=>{
   let lines='',buttons='';
   const learned=nodes.filter(([id])=>state.ranks[id]).length;
   for(const [id,col,row] of nodes){
     const s=skills[id],n=state.ranks[id],blocked=required(state,id);
     const status=n?'learned':blocked?'sealed':'available';
     const need=s.need?skills[s.need[0]].name+' Lv. '+s.need[1]:'';
     if(s.need){
       const [parent]=s.need,prev=nodes.find(v=>v[0]===parent);
       const x=col*215-31,y=36+prev[2]*79,end=36+row*79;
       const cls=(blocked?'waiting':'met')+(trail.has(id)||parent===pick?' path':'');
       lines+='<path class="'+cls+'" d="M'+x+' '+y+' h10 V'+end+' h18"/><path class="'+cls+' arrow" d="M'+(x+22)+' '+(end-4)+' l5 4 -5 4"/>';
     }
     const label=n?'เรียนแล้ว · '+n+'/'+s.max:blocked?need:'เรียนได้';
     buttons+='<button style="--col:'+col+';--row:'+row+'" class="tile '+status+'" data-id="'+id+'" aria-pressed="'+(id===pick)+'" draggable="'+usable(state,id)+'" title="'+s.name+' · '+kindLabel(s)+' · '+(blocked||s.effect)+'">'+
      '<span class="artBox">'+icon(id)+'<i>'+(n?'✓':blocked?padlock:'+')+'</i></span><span class="copy"><b>'+s.name+'</b><span class="tag '+s.kind+'">'+kindLabel(s)+'</span><small>'+(blocked?'<span class="sr">ยังล็อก ต้องเรียน </span>'+padlock:'')+label+'</small></span></button>';
   }
   return '<div class="lane l'+lane+'"><h3>'+name+'<small>'+role+'</small><span>เรียนแล้ว '+learned+' / '+nodes.length+'</span></h3><div class="nodes"><svg class="edges" viewBox="0 0 829 151" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg>'+buttons+'</div></div>';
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
