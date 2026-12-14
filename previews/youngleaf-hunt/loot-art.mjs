import amber from '../../art/final/items-v93/png/amber.png?url';
import violet from '../../art/final/items-v93/png/violet.png?url';
import leaf from '../../art/final/items-v93/png/leaf.png?url';
import {ITEM_TYPES} from '@upclass/shared/data/items.ts';

// Preview artwork only. Names stay local until the item registry is approved.
function badge(paths){
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="#392738" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'+paths+'</g></svg>');
}
const shape=(fill,d)=>'<path fill="'+fill+'" d="'+d+'"/>';
const line=(stroke,d)=>'<path fill="none" stroke="'+stroke+'" d="'+d+'"/>';
const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const gleam=shape('#fff7ae','M48 3L51 12 60 15 51 18 48 27 45 18 36 15 45 12Z');
const sprig=shape('#79ac51','M29 55Q12 59 7 36Q23 34 29 48Q34 30 55 37Q52 56 29 55Z');
const radial=(count,petal)=>Array.from({length:count},(_,n)=>'<g transform="rotate('+n*360/count+' 32 32)">'+petal+'</g>').join('');
const pearl=(outer,inner)=>circle(30,35,22,outer)+circle(28,31,16,inner)+line('white','M17 31Q18 23 26 21')+gleam;
const droplet=(c,d)=>shape(c,'M34 5Q29 19 16 29C-6 54 39 72 51 46Q58 32 34 5Z')+
  shape(d,'M33 23Q43 29 44 39Q42 51 29 50Q14 44 33 23Z')+line('white','M23 32L29 25');
const cap=(c,d)=>shape(d,'M27 27L41 28 45 51Q37 62 21 54Z')+shape(c,'M6 31Q14 4 35 9Q56 12 58 34Q31 45 6 31Z')+circle(26,21,5,'#fff6cc')+circle(44,27,3,'#fff6cc');
const jewel=(c,d)=>shape(c,'M9 42L16 18 39 7 56 24 50 47 28 56Z')+shape(d,'M16 18L37 22 45 40 27 46 9 42Z')+line('#ffffdb','M18 26L25 24 30 25');
const brooch=(c,d)=>shape(c,'M8 15L31 6 56 16 52 40 32 58 14 44Z')+shape(d,'M16 21L33 14 48 21 43 38 31 48 21 37Z')+line('#fff9ba','M24 26L32 21 39 25');
export const fieldIcons={
  'กลีบชบาแดง':badge(sprig+shape('#e94855','M31 48C23 30 3 33 8 12Q19 2 31 15Q44 1 55 12Q62 27 31 48Z')+line('#ffbd88','M16 15L28 26M39 25L47 15')),
  'ดอกระฆังฟ้า':badge(sprig+circle(32,40,7,'#ffcb72')+shape('#589de8','M10 38Q18 30 18 20C18 1 46 1 46 20Q46 32 55 38Q42 44 30 36Q19 44 10 38Z')+line('#c5fbff','M26 27L28 15')),
  'เมล็ดใส':badge(sprig+shape('#79d59c','M16 30Q16 13 43 5Q56 31 35 42Q21 46 16 30Z')+line('#ebffce','M24 30L34 19')),
  'หยดน้ำค้าง':badge(droplet('#56abde','#b0f5ed')),
  'ไข่มุกวุ้น':badge(pearl('#47bdac','#a8f6c2')),
  'สะเก็ดหมวกเห็ด':badge(cap('#a569ae','#efd3a9')),
  'สปอร์เรืองแสง':badge(circle(19,39,12,'#d0a1ec')+circle(37,21,13,'#bf7de5')+circle(44,44,10,'#fff18a')+line('white','M30 18L35 14M14 37L18 34')),
  'เห็ดแก้วจิ๋ว':badge(cap('#87d5ea','#d7fcff')+gleam),
  'ปุยขนนุ่ม':badge(shape('#ffedcb','M14 29Q7 8 28 14Q43 2 50 22Q67 33 51 44Q45 60 28 51Q10 59 12 42Q1 38 14 29Z')+line('#d89b82','M21 41Q33 33 36 25M31 43L41 35')),
  'ดอกหญ้าถัก':badge(radial(7,shape('#f9d578','M26 22Q15 7 31 6Q42 6 39 22Z'))+circle(32,32,12,'#b06745')),
  'โคลเวอร์สี่แฉก':badge(radial(4,shape('#73cf57','M32 32Q8 11 22 6L32 11 40 6Q57 11 32 32Z'))+circle(32,32,5,'#fae47e')),
  'กรวดลายคลื่น':badge(jewel('#6587a9','#b0b9c3')+line('#4b758c','M20 35Q26 29 32 35T46 33')),
  'เปลือกหอยลายรุ้ง':badge(shape('#ffb59c','M27 53Q1 31 10 19Q15 10 22 15Q36 2 43 14Q60 10 57 32L39 54Z')+line('#fff5b2','M22 20L30 47M35 15L34 47')+line('#79e9e3','M49 22L38 47')),
  'มุกลำธาร':badge(pearl('#7491df','#e3efff')),
  'เศษยางไม้':badge(droplet('#b66c35','#f9bc4d')),
  'ปีกเหลือบเขียว':badge(shape('#2aae91','M10 52Q15 11 50 7Q67 45 10 52Z')+line('#a9eb89','M18 46L46 15M31 31L44 31M25 37L27 22')),
  'ลูกโอ๊กทอง':badge(shape('#ffc437','M13 23L50 20Q55 44 31 58Q13 48 13 23Z')+shape('#bb723b','M9 25Q9 6 31 9Q53 6 54 23Q34 32 9 25Z')+gleam),
  'กระดุมทองแดง':badge(circle(32,32,24,'#bf663d')+circle(32,32,18,'#efac69')+circle(25,32,3,'#75433c')+circle(39,32,3,'#75433c')),
  'เข็มกลัดค่ายเก่า':badge(brooch('#b6754a','#c34845')),
  'ตรายามเงิน':badge(brooch('#91a3bb','#c7edff')+gleam),
  'แหวนอำพัน':amber,'เห็ดม่วง':violet,'ใบอ่อน':leaf,
  'เศษกระดองหิน':badge('<path fill="#74738c" d="M6 41L17 20 35 9 52 18 59 40 43 55 20 53Z"/><path fill="#bbbcca" d="M6 41L17 20 35 9 52 18 40 38 26 44Z"/><path fill="#92cae2" d="M40 38L52 18 59 40Z"/><path d="M17 20L31 25 26 44 20 53M31 25L35 9M26 44L43 55" fill="none"/><path d="M20 17L33 10" stroke="#ffefbb"/>'),
  'เปลือกลูกโอ๊ก':badge('<path fill="#a2572d" d="M7 25Q29 40 54 13L57 24Q56 46 34 54L28 59 25 52Q10 49 7 25Z"/><path fill="#ffbc59" d="M7 25L15 18 22 20 25 12 39 17 46 10 54 13Q39 38 7 25Z"/><path fill="none" stroke="#e99641" d="M14 32Q18 42 27 46M48 28Q45 41 37 45"/>'),
  'เศษผ้าเก่า':badge('<path fill="#b85846" d="M8 18L44 7 57 36 52 50 44 44 34 56 28 49 17 54Z"/><path fill="#e68960" d="M8 18L44 7 30 27 17 54Z"/><path d="M21 37L38 24 51 27M35 34L39 39M38 31L43 35" stroke="#ffe3ac" fill="none"/>')
};
for(const name of Object.keys(fieldIcons)){
  if(!ITEM_TYPES[name])ITEM_TYPES[name]={itemTypeId:name,name,maxStack:name==='แหวนอำพัน'?1:99};
}
