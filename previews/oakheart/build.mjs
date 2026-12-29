import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(here,'../..'), d='data/Monster/bosses/meadow-01/', dest=resolve(here,'../../'+d,'items');
const shared=`
<defs>
<linearGradient id="metal" x2=".35" y2="1"><stop stop-color="#fffee1"/><stop offset=".26" stop-color="#ffcb57"/><stop offset=".56" stop-color="#b85816"/><stop offset=".8" stop-color="#ffb330"/><stop offset="1" stop-color="#fff5a5"/></linearGradient>
<linearGradient id="wood" x2=".8" y2=".5"><stop stop-color="#ffdc95"/><stop offset=".33" stop-color="#c67c3b"/><stop offset=".7" stop-color="#8c472a"/><stop offset="1" stop-color="#4f241c"/></linearGradient>
<linearGradient id="leaf" x2=".5" y2="1"><stop stop-color="#fff990"/><stop offset=".39" stop-color="#c8cf36"/><stop offset="1" stop-color="#527520"/></linearGradient>
<radialGradient id="aqua" cx=".33" cy=".25" r=".83"><stop stop-color="#e3ffff"/><stop offset=".26" stop-color="#56f5e4"/><stop offset=".64" stop-color="#09a8be"/><stop offset=".9" stop-color="#074683"/><stop offset="1" stop-color="#3edce6"/></radialGradient>
<g id="sprout"><path d="M1 0Q-1-46 52-46Q66-5 1 0Z" fill="url(#leaf)" stroke="#422619" stroke-width="6"/><path d="M2 2Q12-25 43-36Q16-18 2 2" fill="#46651b"/><path d="M9-19Q20-41 43-41Q23-35 9-19" fill="#fffab6"/></g>
<path id="spark" d="M0-14 Q1-2 11 0 Q1 1 0 14 Q-1 1-11 0 Q-1-2 0-14" fill="#fffce1"/>
</defs>`;
const icons={
 fragment:`<g transform="rotate(22 128 128)">
 <path fill="url(#wood)" d="M59 197L60 87L83 110L98 30L135 62L155 26Q199 78 183 146L211 119Q210 199 144 232L78 220Z"/>
 <path fill="#66331e" stroke-width="4" d="M82 207L94 149L96 187L129 68L136 135L170 87L144 216Z"/>
 <path fill="none" stroke="#ffe1a2" stroke-width="5" d="M67 108L70 159M106 44L101 102M158 38L169 64M201 146L186 174"/>
 <path fill="url(#aqua)" d="M76 162L132 86L166 130L152 188L102 208Z"/>
 <path stroke="none" fill="#b8fff1" d="M82 162L130 95L115 148L147 180L109 160L104 201Z"/>
 <path fill="url(#wood)" d="M48 153Q97 173 100 209L127 215L110 188Q166 187 185 150Q176 210 135 228L91 226L65 211Z"/>
 <path stroke-width="4" stroke="#ffbf66" fill="none" d="M58 164L79 195M125 195Q153 195 171 177"/>
 <use href="#sprout" transform="translate(89 106) rotate(-80) scale(.97)"/>
 <use href="#sprout" transform="translate(91 105) rotate(-125) scale(.68)"/>
 <use href="#spark" stroke="none" transform="translate(146 141) scale(1.4)"/>
 </g>`,
 pendant:`<path d="M41 48C-19 105 103 112 128 121C157 113 279 103 215 48Q133-1 41 48Z" fill="none" stroke-width="22"/>
 <path d="M41 48C-19 105 103 112 128 121C157 113 279 103 215 48Q133-1 41 48Z" fill="none" stroke="url(#wood)" stroke-width="12"/>
 <path d="M37 64Q48 34 115 30M193 42Q232 54 224 74" fill="none" stroke="#ffce86" stroke-width="4"/>
 <path d="M98 107L110 80Q128 73 146 80L158 107L128 127Z" fill="url(#metal)"/>
 <use href="#sprout" transform="translate(124 132) rotate(-88) scale(1.16)"/>
 <use href="#sprout" transform="translate(134 130) rotate(5) scale(1.09)"/>
 <path fill="url(#wood)" d="M119 117Q80 127 54 99Q34 151 72 189L61 188Q85 223 128 239Q168 225 195 179L183 183Q214 147 201 103Q165 132 137 117Z"/>
 <path fill="none" stroke="#f8ac51" stroke-width="5" d="M58 118Q56 150 74 162M196 122Q191 153 177 166M84 201L114 223"/>
 <path fill="url(#metal)" d="M128 99Q172 130 174 158Q177 199 128 226Q79 199 82 158Q84 130 128 99Z"/>
 <path fill="url(#aqua)" stroke-width="5" d="M128 119Q202 179 128 209Q55 176 128 119Z"/>
 <path fill="#88fff5" stroke="none" d="M103 169Q122 196 154 169Q148 188 128 200Q106 188 103 169"/>
 <ellipse cx="119" cy="151" rx="13" ry="7" transform="rotate(-48 119 151)" fill="white" stroke="none"/>
 <use href="#spark" stroke="none" transform="translate(146 164)"/>
 <use href="#spark" stroke="none" transform="translate(168 193) scale(1.3)"/>
 <path fill="url(#metal)" stroke-width="4" d="M117 107L128 89L140 107L128 122Z"/>`
};
for(const [name,draw] of Object.entries(icons)){
  writeFileSync(resolve(dest,name+'.svg'),`<svg width="256" height="256" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${shared}<g stroke="#3a2015" stroke-linecap="round" stroke-linejoin="round" stroke-width="7">${draw}</g></svg>\n`);
}
const art='packages/client/public/art/', field='art/final/meadow-v64/';
const assets={concept:d+'concept.png', jelly:art+'v93/items/png/jelly.png', fragment:d+'items/fragment.svg', pendant:d+'items/pendant.svg',floor:field+'floor.webp'};
for(const k of ['amber','resin','jelly-pearl'])assets[k]=art+'youngleaf/icons/'+k+'.png';
for(const k of ['oak','bush','rock','fern','daisy','stump','iris'])assets[k]=field+k+'.png';
const raw=p=>readFileSync(resolve(root,p));
const boss=JSON.parse(raw(d+'boss.json'));
const files={};
for(const [key,path] of Object.entries(assets)){
  const mime=path.endsWith('.svg')?'svg+xml':path.split('.').pop();
  files[key]='data:image/'+mime+';base64,'+raw(path).toString('base64');
}
const template=readFileSync(resolve(here,'page.html'),'utf8');
writeFileSync(process.argv[2]||resolve(here,'board.html'),template.replace('/*PAYLOAD*/',()=> 'const boss='+JSON.stringify(boss)+',files='+JSON.stringify(files)+';').replace('/*ANIMATION*/',()=>readFileSync(resolve(here,'motion.js'),'utf8')));
