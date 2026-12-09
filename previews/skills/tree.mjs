// Temporary etched symbols for reviewing hierarchy at game scale.
const glyphs={
 thrust:'M3 35 42 21 33 12 61 21 41 44 44 32 6 41 33 29Z M7 22 32 21 13 26Z M15 51 37 39 28 48Z',
 sweep:'M4 43Q30 3 59 15Q68 30 17 56Q52 30 46 24Q33 18 4 43Z M6 50Q25 27 39 26Z M14 21 23 8 22 17 32 14Z',
 cleave:'M30 3 40 7 35 39 29 49 25 38Z M5 26 23 43 21 49Z M59 25 39 49 38 42Z M3 53 23 51 31 55 42 50 61 54 32 60Z',
 bash:'M26 6 46 14 42 36 26 56 10 36 6 14Z M26 13 13 19 16 33 26 46Z M47 25 60 13 52 29 63 32 50 35 55 48 44 36Z',
 guard:'M32 5 55 14 51 39 32 60 13 39 9 14Z M32 12 16 18 19 36 32 51 45 36 48 18Z M32 16 36 26 44 28 36 32 32 44 28 32 20 28 28 26Z',
 riposte:'M12 5 48 42 53 37 56 41 50 47 58 55 54 59 46 51 40 57 36 54 41 48 10 16Z M50 5 54 16 36 35 30 29Z M24 36 30 42 23 49 28 54 24 58 18 52 10 60 6 56 14 48 8 42 12 38 17 43Z',
 rally:'M5 40Q26 35 45 10L54 42Q34 32 9 48Z M27 40 36 40 40 55 30 55Z M51 14 56 6 54 17Z M55 23 63 17 58 26Z M57 32 64 34 59 35Z',
 pace:'M5 16 37 18 26 26 41 29 28 36 43 37 57 46 56 52 12 52 13 43 23 40Z M4 29 20 31 18 35Z M1 38 15 39 12 42Z',
 steadfast:'M32 4 46 16 46 27 38 23 38 38 32 44 26 38 26 23 18 27 18 16Z M5 18 21 29 21 41 32 50 43 41 43 29 59 18 51 46 32 60 13 46Z',
 breather:'M29 57Q0 43 12 14Q37 22 29 48L17 28Z M33 42Q20 15 53 5Q62 31 38 44L47 17Z M34 57Q39 38 60 37Q55 57 34 57Z',
 hunt:'M32 5 37 19 32 31 27 19Z M7 5 15 22 24 26 19 9 30 30 32 43 36 30 46 9 41 26 50 22 58 5 55 27 43 36 40 49 32 60 24 49 21 36 9 27Z'
};
export function seal(id){
 return '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+glyphs[id]+'"/></svg>';
}
// Positions are local to each discipline. Edges and their labels use the same rules as learning.
const lanes=[
 ['คมดาบ','โจมตีหมู่',[['thrust',50,0],['sweep',50,1],['cleave',50,2]]],
 ['โล่พิทักษ์','ควบคุมและป้องกัน',[['bash',50,0],['guard',30,1],['riposte',77,1],['rally',20,2],['pace',60,2]]],
 ['ใจนักรบ','ฟื้นฟูและยืนระยะ',[['steadfast',50,0],['breather',50,1],['hunt',50,2]]]
];
const lock='<svg class="padlock" viewBox="0 0 16 18" aria-hidden="true"><path d="M4 8V6a4 4 0 1 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2" y="8" width="12" height="9" rx="2" fill="currentColor"/><circle cx="8" cy="12" r="1.5" fill="#152123"/></svg>';
export function tree(skills,state,pick,required,usable,icon){
 const trail=new Set();
 for(let id=pick;id;id=skills[id].need?.[0])trail.add(id);
 return lanes.map(([name,role,nodes],lane)=>{
   let edges='',labels='',buttons='';
   for(const [id,x,row] of nodes){
     const s=skills[id],n=state.ranks[id],blocked=required(state,id),y=15+row*150;
     const status=n?'learned':blocked?'sealed':'available';
     if(s.need){
       const [parent,level]=s.need,px=nodes.find(v=>v[0]===parent)[1],lit=trail.has(id)||parent===pick;
       const cls=(blocked?'waiting':'met')+(lit?' path':'');
       const d='M'+px+' '+(y-51)+' V'+(y-45)+' L'+x+' '+(y-34)+' V'+(y-1);
       edges+='<path class="'+cls+'" d="'+d+'"/>';
       labels+='<span class="gate '+cls+'" style="left:'+x+'%;top:'+(y-24)+'px">'+(blocked?'':'✓ ')+'Lv. '+level+'</span>';
     }
     buttons+='<button style="left:'+x+'%;top:'+y+'px" class="tile '+status+(trail.has(id)?' trail':'')+'" data-id="'+id+'" aria-pressed="'+(id===pick)+'" draggable="'+usable(state,id)+'" title="'+s.name+' · '+(blocked||s.effect)+'">'+icon(id)+'<b>'+s.name+'</b><small>'+(n?'Lv. '+n+' / '+s.max:blocked?lock+'ยังล็อก':'เรียนได้')+'</small></button>';
   }
   return '<div class="lane l'+lane+'"><h3>'+name+'<small>'+role+'</small></h3><div class="nodes"><svg class="edges" viewBox="0 0 100 430" preserveAspectRatio="none" aria-hidden="true">'+edges+'</svg>'+labels+buttons+'</div></div>';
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
