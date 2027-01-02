import fs from 'node:fs';
import {WHITECROWN_GROUPS} from '../../packages/shared/src/data/whitecrown-groups.generated.ts';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),sharp=require(process.env.UPCLASS_SHARP_MODULE||'sharp');
const dir=new URL('.',import.meta.url);
const W=1600,H=900,sx=W/12352,sy=H/6948;
const colors={'wc-shard':'#f9de74','wc-crescent':'#f3a5eb','wc-cascade':'#4ceaff','wc-bastion':'#fe9772','wc-reaper':'#b0f17e','wc-crown':'#b49cff'};
const names=['Whitefang Shard','Frozen Crescent','Cascade Wraith','Glacier Bastion','Frost Reaper','Crownbreaker'];
const circles=WHITECROWN_GROUPS.map(g=>{
 const color=colors[g.key],x=g.x*sx,y=g.y*sy;
 const group=g.kind==='pack'?'<circle cx="'+x+'" cy="'+y+'" r="22" fill="'+color+'" fill-opacity=".12" stroke="'+color+'" stroke-dasharray="3 3" stroke-width="1.4"/>':g.kind==='pair'?'<circle cx="'+x+'" cy="'+y+'" r="12" fill="none" stroke="'+color+'" stroke-opacity=".65" stroke-width="1"/>':'';
 return group+g.members.map(p=>'<circle cx="'+p.x*sx+'" cy="'+p.y*sy+'" r="5" fill="'+color+'" stroke="#13223e" stroke-width="2"/>').join('');
}).join('');
const legend=Object.entries(colors).map(([key,c],i)=>'<circle cx="'+(20+i*258)+'" cy="966" r="7" fill="'+c+'" stroke="#000" stroke-width="1.5"/><text x="'+(35+i*258)+'" y="971" font-size="16" fill="#e9f4ff">'+names[i]+' · 56</text>').join('');
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1020"><rect x="0" y="900" width="1600" height="120" fill="#111c31"/><rect width="1600" height="900" fill="#0d2036" opacity=".18"/>'+circles+'<ellipse cx="'+9789*sx+'" cy="'+5427*sy+'" rx="'+1367*sx+'" ry="'+790*sy+'" fill="#0e2137" fill-opacity=".35" stroke="#fff" stroke-width="2" stroke-dasharray="8 6"/><text x="'+9789*sx+'" y="'+5427*sy+'" text-anchor="middle" font-size="18" fill="white" stroke="#14223b" stroke-width=".5">Boss reserve</text><text x="20" y="932" font-size="24" font-family="Arial" font-weight="bold" fill="#f5faff">N-03 · Whitecrown Glacier · 336 spawn points</text><text x="895" y="932" font-size="18" fill="#d5e5f0">38 packs (149) · 36 pairs (72) · 115 solos</text>'+legend+'<text x="20" y="1003" font-size="14" fill="#b1c7d7">Dashed ring: pack · small ring: pair · dot: individual monster · open central roads and gate clearance</text></svg>';
await sharp(new URL('../../previews/whitecrown-glacier/overview.jpg',import.meta.url).pathname.replace(/^\/(?:([A-Z]:))/,'$1')).extend({top:0,bottom:120,left:0,right:0,background:'#111c31'}).composite([{input:Buffer.from(svg)}]).png().toFile(new URL('spawn-layout.png',dir).pathname.replace(/^\/(?:([A-Z]:))/,'$1'));
