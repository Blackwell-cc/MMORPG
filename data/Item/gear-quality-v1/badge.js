(function(root){
 const {grades,affixes}=root.GearBook.rules;
 const numerals=['I','II','III','IV','V'];
 function badge(item,key,size){
   const index=grades.findIndex(g=>g.key===key);
   const title=index<0?'ภาพฐาน':grades[index].name;
   const label=item.name+' · '+title+' · Lv.'+item.minLevel;
   return '<span role="img" aria-label="'+label+'" class="q-icon" data-quality="'+key+'" style="--size:'+size+'px;--tint:'+(grades[index]?.color||'#969c9b')+'">'+
    '<img src="'+item.icon+'" alt=""><span class="q-lv">Lv.'+item.minLevel+'</span>'+
    (index<0?'':'<span class="q-rank">'+numerals[index]+'</span>')+'</span>';
 }
 function text(o){
   const def=affixes[o.id];
   return def.name+' +'+(def.unit==='bp'?o.value/100+'%':o.value);
 }
 root.GearUI={badge,text};
})(globalThis);
