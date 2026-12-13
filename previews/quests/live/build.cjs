const fs=require('fs'),path=require('path')
const get=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const data=f=>'data:'+(f.endsWith('.ttf')?'font/ttf':f.endsWith('.svg')?'image/svg+xml':'image/png')+';base64,'+fs.readFileSync(path.join(__dirname,f),'base64')
const art=Object.fromEntries(['idle','run','shadow','combo','slime'].map(k=>[k,data('../../../art/'+(k==='combo'?'raw/warrior-v2':k==='slime'?'final/warrior-preview':'final/warrior-v8')+'/'+k+'.png')]))
const css=(get('style.css')+get('journal.css')+get('../../maps/minimap/classic.css')).replace(/url\(([^)]+)\)/g,(_,p)=>'url('+data(p==='mina.png'?'../concepts/mina.png':p)+')')
fs.writeFileSync(process.argv[2]||'quest.html',`<!DOCTYPE html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ทุ่งใบอ่อน · เปิดทางให้รถส่งยา</title><style>@font-face{font-family:P;src:url(${data("../../field-hud/prompt/Prompt-Medium.ttf")})}@font-face{font-family:P;font-weight:bold;src:url(${data("../../field-hud/prompt/Prompt-SemiBold.ttf")})}${css}</style><body class="A"><div id="scene"><canvas width="1680" height="945"></canvas><div id="targets"></div><button id="mina" aria-label="คุยกับมีนา"><span id="mark">!</span><b>มีนา</b></button><div id="stats"></div><button id="book">สมุดภารกิจ　J</button><div id="extra"></div><div id="beacon" hidden></div><button id="track"></button><div id="tools"><button id="sound">เสียงเปิด</button><button id="restart">เริ่มใหม่</button></div><div id="bar"><span id="hint"></span><button id="auto">ล่าอัตโนมัติ</button></div><output role="status"></output></div><dialog aria-label="สนทนากับมีนา"></dialog><dialog id="journal" aria-label="สมุดภารกิจ"></dialog><script>const art=${JSON.stringify(art)};\n${get('app.js')}
${get('journal.js')}
const mapTerrain=${JSON.stringify(data('../../maps/area/terrain.png'))}
function projectField(p){return [55+(p.x-666)*.032,52+(p.y-478)*.028]}
${require('../../maps/area/bundle.cjs')(get,data)}
${get('../../maps/minimap/classic.js')}</script></body></html><!-- ${get('../../field-hud/prompt/OFL.txt')} -->`)
