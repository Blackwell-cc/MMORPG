// Small mock illustrations for layout review, alongside the existing HUD atlas.
export function inventoryArt(atlas){
 const paths={
 magic:'<path fill="#7443bf" d="M8 51 34 22 43 31 15 59Z"/><path fill="#ffd164" d="m28 26 8-7 12 12-8 7Z"/><path fill="#bc88ff" d="M37 6 55 8 58 24 46 30 32 18Z"/><path fill="#fff5cb" stroke="none" d="m45 9 2 7 7 2-7 2-2 6-2-6-7-2 7-2Z"/>',
 aim:'<circle cx="30" cy="34" r="24" fill="#f37052"/><circle cx="30" cy="34" r="16" fill="#fff0cf"/><circle cx="30" cy="34" r="7" fill="#e74b34"/><path fill="#6acedc" d="M29 35 44 16 44 7 53 3 53 10 61 10 55 20 49 20Z"/>',
 crit:'<path fill="#ffac34" d="M31 2 38 21 58 10 48 28 63 37 43 41 47 60 30 47 15 61 18 42 2 37 17 28 7 11 25 20Z"/><path fill="#fff899" stroke="none" d="m32 14 5 14 12 5-12 4-5 14-5-14-13-4 13-5Z"/>',
 speed:'<path fill="#ffd349" d="M33 4H55L39 26H54L14 61 24 37H9Z"/><path stroke="#fff7c2" d="M36 10 22 29"/>',
 junk:'<path fill="#949d9b" d="M14 19H50L46 57H18Z"/><path fill="#b9c5c4" d="M9 13H24V7H40V13H55V21H9Z"/><path d="M25 28 26 49M39 28 38 49"/>',
 sword:'<path fill="A" d="M17 42 42 9 56 6 53 20 22 47Z"/><path fill="B" stroke="none" d="M22 42 53 10 48 20 24 45Z"/><path fill="#81432c" d="m19 39 6 6-14 14-6-6Z"/><path fill="#ffbf49" d="m8 29 5-3 25 25-4 5-10-8-5 1-3-5 1-5Z"/><circle cx="22" cy="42" r="4" fill="A"/>',
 shirt:'<path fill="B" d="M22 8 8 13 3 27 13 31 17 26 14 54 49 54 47 26 52 31 61 27 56 13 42 8Z"/><path fill="A" d="M16 16 23 8 Q32 23 41 8 L49 16 45 36 32 42 18 36Z"/><path fill="#64402e" d="M16 38 47 38 48 45 15 45Z"/><rect x="27" y="37" width="10" height="10" rx="2" fill="#ffd265"/><path fill="A" d="M4 24 Q4 9 19 11 L17 21Z M60 24 Q60 9 45 11 L47 21Z"/><path stroke="#fff9e5" d="m20 22 3 9 6 2" fill="none"/>',
 pants:'<path fill="A" d="M15 10 49 10 54 51 37 54 32 29 27 54 10 51Z"/><path fill="B" d="M14 10H50V19H14Z M10 45 27 48 27 56 9 54Z M37 48 54 45 55 54 37 56Z"/><rect x="26" y="10" width="11" height="9" fill="#ffc94d"/>',
 hat:'<path fill="#397f62" d="M6 43 Q11 13 36 12 L57 21 45 24 53 42Z"/><path fill="#79b16b" d="M4 44 Q24 29 53 35 L60 43 18 53Z"/><path fill="#ffb34b" d="M41 36 Q39 13 54 4 L54 18 51 17 53 22Z"/>',
 shield:'<circle cx="32" cy="32" r="25" fill="#c7904b"/><circle cx="32" cy="32" r="20" fill="#88542d"/><path d="M24 14V50M40 14V50"/><circle cx="32" cy="32" r="9" fill="#efae52"/><path stroke="#ffe29b" d="M13 24Q16 13 28 12"/>',
 ring:'<circle cx="31" cy="37" r="18" fill="none" stroke-width="11"/><circle cx="31" cy="37" r="18" fill="none" stroke="#f7b43f" stroke-width="6"/><path fill="A" d="M17 16 24 7 40 7 47 16 32 29Z"/><path fill="B" stroke="none" d="M21 16 28 10 34 10 30 21Z"/>',
 gem:'<path fill="A" d="M10 26 31 5 48 10 55 39 35 58 13 49Z"/><path fill="B" d="M10 26 25 29 31 5 M25 29 35 58 45 35 48 10Z"/><path fill="#fff" stroke="none" d="M18 23 28 12 23 25Z"/>',
 ore:'<path fill="B" d="M3 43 10 29 21 26 27 10 43 9 53 22 52 32 61 44 49 54 17 55Z"/><path fill="A" d="M22 26 29 12 41 12 45 20 33 32Z M8 42 14 31 25 35 17 46Z M35 46 48 32 56 43 44 51Z"/>',
 jelly:'<path fill="A" d="M35 6 C37 18 58 23 54 43 Q53 57 32 56 Q5 55 10 36 Q13 25 35 6Z"/><path fill="B" stroke="none" d="M15 43Q43 55 49 30Q60 58 25 52Z"/><ellipse cx="25" cy="27" rx="4" ry="8" fill="#fff" stroke="none" transform="rotate(35 25 27)"/>',
 leaf:'<path fill="A" d="M12 48Q3 14 54 7Q54 57 12 48Z"/><path d="M7 58 42 19 M22 42 20 28 M28 35 42 34" fill="none"/><path stroke="#effca6" d="M16 29Q19 20 30 17" fill="none"/>',
 fang:'<path fill="#fff4cd" d="M9 12Q26 8 43 15Q55 42 17 57Q27 38 20 27Z"/><path fill="#ccb494" stroke="none" d="M37 18Q47 37 23 50Q35 33 29 20Z"/><path fill="#b88650" d="m10 12 32 2 1 9-26 3Z"/>',
 wood:'<path fill="#986237" d="M6 40 39 9Q52 7 58 25L24 55Z"/><ellipse cx="16" cy="47" rx="13" ry="9" fill="#ecc17d" transform="rotate(42 16 47)"/><path d="m19 34 18-16m-9 22 20-20M14 46l4 3" stroke="#5a3828"/>',
 feather:'<path fill="A" d="M11 49Q11 13 52 5L50 24 39 30 48 30Q40 50 11 49Z"/><path d="M6 58 40 19" stroke="#5b4239"/>',
 cloth:'<path fill="A" d="M6 22 41 9 58 23 49 34 57 42 21 56 7 42 13 33Z"/><path fill="B" d="M7 23 21 36 57 23 51 33 20 45 11 35Z"/><path stroke="#fff2cf" d="m20 31 26-10"/>',
 key:'<path fill="#f3b746" d="M6 51 33 24Q26 7 45 5Q62 6 57 23Q53 33 40 31L25 46 29 51 24 56 19 51 13 58Z"/><circle cx="45" cy="18" r="5" fill="#fff2c6"/>',
 mushroom:'<path fill="#fff0c1" d="M24 27H40L44 54Q31 61 19 54Z"/><path fill="A" d="M4 34Q5 8 31 7Q55 8 60 33Q56 44 34 38Q10 43 4 34Z"/><g fill="#fff7d5" stroke="none"><circle cx="19" cy="24" r="5"/><circle cx="34" cy="15" r="4"/><circle cx="46" cy="28" r="6"/></g>',
 bone:'<path fill="#f1ddac" d="M9 39Q1 27 15 26L22 32 36 18Q27 4 41 4L46 10Q61 7 58 21L51 25 46 23 28 43Q34 57 21 58L16 52Q1 55 4 42Z"/>'
 };
 const cache=new Map();
 return (key,a='#7fbbe2',b='#386698')=>{
   const id=key+a+b;if(cache.has(id))return cache.get(id);
   let src;
   if(typeof key==='number'){
     const xs=[3,252,503,746,986,1253],ys=[4,259,515,756,1006,1253],x=key%5,y=Math.floor(key/5);
     const canvas=document.createElement('canvas');canvas.width=canvas.height=112;
     canvas.getContext('2d').drawImage(atlas,xs[x],ys[y],xs[x+1]-xs[x],ys[y+1]-ys[y],0,0,112,112);src=canvas.toDataURL();
   }else{
     const defs=[];
     const shapes=paths[key].replaceAll('"A"','"'+a+'"').replaceAll('"B"','"'+b+'"').replace(/fill="(#[0-9a-f]{6})"/gi,(_,color)=>{
       const id='g'+defs.length;
       const tint=k=>'#'+color.slice(1).match(/../g).map(v=>{
         const n=parseInt(v,16);return Math.round(k>0?n+(255-n)*k:n*(1+k)).toString(16).padStart(2,'0');
       }).join('');
       defs.push('<linearGradient id="'+id+'" x2="36%" y2="96%"><stop stop-color="'+tint(.36)+'"/><stop offset=".48" stop-color="'+color+'"/><stop offset=".51" stop-color="'+tint(-.07)+'"/><stop offset="1" stop-color="'+tint(-.26)+'"/></linearGradient>');
       return 'fill="url(#'+id+')"';
     });
     src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke="#3e2924" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs.join('')+'</defs>'+shapes+'</svg>');
   }
   const html='<img class="art" alt="" src="'+src+'">';cache.set(id,html);return html;
 };
}
