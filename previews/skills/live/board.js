const svg=(d,w=22)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+d+'</svg>';
const symbols={
 check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 plus:'<path d="M5 12h14M12 5v14" stroke-width="3"/>',arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',up:'<path d="m4 13 8-8 8 8m-16 6 8-8 8 8" stroke-width="2.8"/>',
 bolt:'<path fill="currentColor" d="m14 2-11 12h8l-1 8 11-13h-8Z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',drop:'<path fill="currentColor" d="M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Z"/><path stroke="white" d="M8 15q0 2 2 3"/>',
 star:'<path fill="currentColor" d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>',
 sword:'<path d="M3 21 9 15M5 11l8 8M8 12 17 3l4-1-1 5-9 9Z"/><path d="m3 19 2 2"/>',
 shield:'<path d="M12 2 3 6v6q1 6 9 10 8-4 9-10V6Z"/><path d="M12 6v12m-5-8h10"/>',
 leaf:'<path d="M4 18Q1 5 21 3q0 20-15 16M3 22l12-12"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 crest:'<path fill="#c09242" stroke="#ffe6a6" d="m12 1 9 4v8l-9 9-9-9V5Z"/><path fill="#19493f" stroke="#614627" stroke-width=".5" d="m12 3 7 3v6l-7 7-7-7V6Z"/><path fill="#ffe7a1" stroke="none" d="M12 4l1.6 5L18 11l-4.4 1.4L12 18l-1.6-5.6L6 11l4.4-2Z"/>'
};
const g=(s,w)=>svg(symbols[s],w);
const icon=(id,w)=>{let i=atlasOrder.indexOf(id);return '<i class="icon" style="width:'+w+'px;height:'+w+'px;background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i>'};
const group=[['คมดาบ','โจมตีและกวาดฝูงมอน','sword'],['โล่พิทักษ์','ป้องกันและควบคุม','shield'],['ใจนักรบ','ฟื้นฟูและเสริมพลัง','leaf']];
const status=id=>state.ranks[id]?'known':required(state,id)?'locked':'ready';
const category=id=>skills[id].kind==='passive'?'ติดตัว':skills[id].kind==='buff'?'บัฟ':'กดใช้';

const legend='<div class="legend"><span><i class="shine"></i>เรียนแล้ว</span><span class="can"><i class="readyKey"></i>เรียนได้</span><span class="wait">'+g('lock',15)+'ยังไม่ครบเงื่อนไข</span><small>Lv. บนเส้นคือระดับที่ต้องมีของท่าก่อนหน้า</small></div>';
const across=[
 [['thrust',111,101],['sweep',351,101],['cleave',591,43],['edge',591,158],['storm',831,43]],
 [['bash',111,333],['guard',351,275],['riposte',351,390],['rally',591,275],['pace',591,390],['quake',831,275]],
 [['steadfast',111,565],['breather',351,507],['heart',351,622],['hunt',591,507],['valor',831,622]]
];
function board(){
let lines='',labels='',tiles='';
for(const [i,branch] of across.entries()){
 const color=['#a85415','#236594','#207455'][i],[,rx,ry]=branch[0],count=branch.filter(([id])=>state.ranks[id]).length;
 labels+='<div class="discipline" style="color:'+color+';left:'+rx+'px;top:'+(ry-61)+'px">'+g(group[i][2],21)+group[i][0]+'<small>'+count+'/'+branch.length+'</small></div>';
 for(const [id,x,y] of branch){
   const s=skills[id],st=status(id),n=state.ranks[id],r=29;
   if(s.need){
     const [parent,level]=s.need,[,px,py]=branch.find(([k])=>k===parent),lit=st!=='locked';
     const bend=px+106,end=x-r-5;
     const line='M'+(px+r)+' '+py+' H'+bend+' V'+y+' H'+end;
     lines+='<path class="'+(lit?'live':'sleep')+'" style="stroke:'+color+'" d="'+line+'"/><path style="stroke:none;fill:'+color+'" d="M'+(end-5)+' '+(y-5)+' l9 5 -9 5Z"/>';
     labels+='<span class="gate '+(lit?'openGate':'')+'" style="left:'+(x-79)+'px;top:'+y+'px;--tone:'+color+'">Lv. '+level+'</span>';
   }
   const badge=st!=='locked'?'':'<i class="badge">'+g('lock',15)+'</i>';
   tiles+='<div role="button" tabindex="0" data-id="'+id+'" draggable="'+usable(saved,id)+'" class="node '+st+(id===pick?' selected':'')+'" style="left:'+x+'px;top:'+(y-r)+'px;--tone:'+color+'"><div class="medal">'+icon(id,2*r)+badge+'</div><b>'+s.name+'</b><small><span class="pill '+s.kind+'">'+category(id)+'</span>'+(n?'Lv. '+n:st==='ready'?'เรียนได้':'')+'</small></div>';
 }
}
const left='<div class="board"><svg class="lines" width="930" height="704">'+lines+'</svg>'+labels+tiles+'</div>';
return left+legend}
const pill=(sym,k,v)=>'<div>'+g(sym,20)+'<span>'+k+'</span><b>'+v+'</b></div>';
const extra={dash:17,basic:1,hp:15,mp:16};
function slot(id,i){let j=extra[id];return '<div class="slot">'+(j!==undefined?'<i class="item" style="background-position:'+j%5*25+'% '+Math.floor(j/5)*25+'%"></i>':id?icon(id,55):'+')+'<kbd>'+'Q1234567'[i]+'</kbd></div>'}
