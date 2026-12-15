import amber from '../../art/final/items-v93/png/amber.png?url';
import violet from '../../art/final/items-v93/png/violet.png?url';
import leaf from '../../art/final/items-v93/png/leaf.png?url';
import {ITEM_TYPES} from '@upclass/shared/data/items.ts';

import approved from '../../art/final/youngleaf-icons-v1/manifest.json';
const png=import.meta.glob('../../art/final/youngleaf-icons-v1/png/*.png',{eager:true,query:'?url',import:'default'});
const chosen=Object.fromEntries(approved.items.map(({label,file})=>{
  const url=png['../../art/final/youngleaf-icons-v1/'+file];
  if(!url)throw Error('Missing approved icon: '+file);
  return [label,url];
}));

// Only the three original materials below still use preview art.
function badge(paths){
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="#392738" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'+paths+'</g></svg>');
}
export const fieldIcons={
  ...chosen,
  'แหวนอำพัน':amber,'เห็ดม่วง':violet,'ใบอ่อน':leaf,
  'เศษกระดองหิน':badge('<path fill="#74738c" d="M6 41L17 20 35 9 52 18 59 40 43 55 20 53Z"/><path fill="#bbbcca" d="M6 41L17 20 35 9 52 18 40 38 26 44Z"/><path fill="#92cae2" d="M40 38L52 18 59 40Z"/><path d="M17 20L31 25 26 44 20 53M31 25L35 9M26 44L43 55" fill="none"/><path d="M20 17L33 10" stroke="#ffefbb"/>'),
  'เปลือกลูกโอ๊ก':badge('<path fill="#a2572d" d="M7 25Q29 40 54 13L57 24Q56 46 34 54L28 59 25 52Q10 49 7 25Z"/><path fill="#ffbc59" d="M7 25L15 18 22 20 25 12 39 17 46 10 54 13Q39 38 7 25Z"/><path fill="none" stroke="#e99641" d="M14 32Q18 42 27 46M48 28Q45 41 37 45"/>'),
  'เศษผ้าเก่า':badge('<path fill="#b85846" d="M8 18L44 7 57 36 52 50 44 44 34 56 28 49 17 54Z"/><path fill="#e68960" d="M8 18L44 7 30 27 17 54Z"/><path d="M21 37L38 24 51 27M35 34L39 39M38 31L43 35" stroke="#ffe3ac" fill="none"/>')
};
for(const name of Object.keys(fieldIcons)){
  if(!ITEM_TYPES[name])ITEM_TYPES[name]={itemTypeId:name,name,maxStack:name==='แหวนอำพัน'?1:99};
}
