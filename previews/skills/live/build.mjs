import {classes} from '../../warrior-skill-planner/catalog.mjs'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {skills} from '../rules.mjs'
import {atlasOrder,bonuses} from '../progression.mjs'
const get=(p,enc='utf8')=>read(new URL(p,import.meta.url),enc)
const asset=(p,m='image/png')=>'data:'+m+';base64,'+get(p,'base64')
const css=['art45.css','extra46.css','extra47.css'].map(p=>get('../design/work/'+p)).join('\n')+get('live.css')+get('career.css')
const assets={ADVANCED:asset("advanced53.png"),BASEART:asset("../../../art/final/warrior-v8/idle.png"),ATLAS:asset('../design/outputs/warrior-skill-art-v44.png'),DIAL:asset('../astrolabe.svg','image/svg+xml'),HERO:asset('../design/outputs/warrior-class-art-v42.png')}
const style=css.replace(/HUD\/([\w./-]+)|ADVANCED|BASEART|ATLAS|DIAL|HERO/g,(key,p)=>assets[key]||asset('../../field-hud/'+p,p.endsWith('ttf')?'font/ttf':'image/png'))
const rules=get('../rules.mjs').slice(get('../rules.mjs').indexOf('export const fresh')).replace(/^export /gm,'')
write(process.argv[2]||'warrior.html',`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Warrior · ผังสกิล B</title><style>${style}</style><body class="B horizontal"><main></main><button id="open" hidden>เปิดผังสกิล (K)</button><dialog></dialog><output role="status"></output><script type="module">
const {skills,atlasOrder,bonuses}=${JSON.stringify({skills,atlasOrder,bonuses})}
${rules}
${get('board.js')}
${get('live.js')}
const catalog=${JSON.stringify(classes.filter(c=>['warrior','blade','master','paladin','royal'].includes(c.id)).map(({id,name,parent,skills})=>({id,name,parent,skills:skills.map(({id,name,kind,effect})=>({id,name,kind,effect}))})))}
${get('career.js')}
</script></body></html><!-- ${get('../../field-hud/prompt/OFL.txt')} -->`)
