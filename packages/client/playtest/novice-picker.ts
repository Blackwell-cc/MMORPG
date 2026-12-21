// Local progression launcher. A class is chosen in game at Lv10, never by changing URL flags.
const params=new URLSearchParams(location.search);
let fresh=false;
const enter=document.querySelector<HTMLButtonElement>('#enter')!;
const buttons=document.querySelectorAll<HTMLButtonElement>('[data-slot]');
for(const b of buttons)b.onclick=()=>{fresh=b.dataset.slot==='new';buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));enter.querySelector('span')!.textContent=fresh?'สร้าง Novice แล้วเข้าเกม':'เข้าเกมด้วย Novice';};
enter.onclick=()=>{
 const target=new URL('/',location.href);
 target.searchParams.set('port',params.get('port')??'2620');
 if(params.get('noviceLab')==='1')target.searchParams.set('noviceLab','1');
 target.searchParams.set('slot',fresh?'novice-'+crypto.randomUUID():params.get('slot')??'novice-b-owner');
 location.assign(target.href);
};
