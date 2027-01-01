// Node 24. Reuse the live D2 frame, icon rectangles, element paths and connector geometry.
const fs=require('node:fs'),path=require('node:path'),{stripTypeScriptTypes:strip}=require('node:module')
const out=path.resolve(process.argv[2]||path.join(__dirname,'dist'))
const file=f=>fs.readFileSync(path.resolve(__dirname,f)),read=f=>file(f).toString().replaceAll('\r\n','\n')
const src=f=>read('../../packages/client/src/'+f)
const data=(f,mime='image/png')=>'data:'+mime+';base64,'+file(f).toString('base64')
const art=(f,m)=>data('../../packages/client/public/art/'+f,m)
function section(s,a,b){
 const n=s.indexOf(a),end=b?s.indexOf(b,n+1):s.length
 if(n<0||end<0)throw Error('Missing UI fragment '+a)
 return s.slice(n,end)
}
const board=src('ui/assassin-skill-board.ts'),frame=src('ui/skill-frame.ts'),windowSrc=src('ui/skill-window.ts')
const skill=src('logic/skill-tree.ts')
const common=strip([section(skill,'export const SKILL_WINDOW','} as const;')+'} as const;',
 section(board,'const elementNames:', 'function icon('),
 section(frame,'export function createSkillFrame')].join('\n')).replaceAll('export ','')
const book=Object.values(require('../../packages/shared/src/data/assassin.ts').DAGGERS)
const index=id=>{const i=book.findIndex(s=>s.id===id);if(i<0)throw Error(id);return i}
const first=book.map(s=>{
 const deps=[s.needs,s.alsoNeeds,s.needsAny,s.mastery].filter(Boolean).map(req=>{
   if((req.rank??req.paths[0].rank)!==5)throw Error('Review Assassin prerequisites')
   return req.skillIds?req.skillIds.map(index):index(req.skillId)
 })
 return [s.cell,s.name,s.maxRank,...deps]
})
const gfx={hero:art('assassin-career/gale-dancer.webp','image/webp'),crest:art('v71/quest/guild-crest.png'),close:art('v71/quest/close.png'),dial:art('v109-dial.svg','image/svg+xml')}
for(const k of ['icon-skill-point','icon-mp','icon-cooldown','icon-cast'])gfx[k]=art('v109/'+k+'.png')
const vars={font:'Prompt,sans-serif','T.regular':'500','T.emphasis':'600','C.ink':'#47311e','C.sub':'#815e40','C.card':'#fff9e9',skillLock:art('v95/lock.png')}
const css=section(windowSrc,'.skw .skw-frame{','`;' ).replace(/\$\{([^}]+)\}/g,(_,key)=>{
 if(key.startsWith('v109Art'))return art('v109/'+key.split('"')[1]+'.png')
 if(!(key in vars))throw Error(key)
 return vars[key]
})
let styles=css+src('ui/archer-skill-board.css').replace('/art/archer-skills/board.png',data('../assassin-skill-board/icons-v2.png'))+src('ui/assassin-skill-board.css').split('\n').filter(s=>s.includes('.as-element[')).join('\n')+read('board.css').replace('ICONS',data('icons.png'))
for(const [id,w] of [['Medium',500],['SemiBold',600]])styles+='@font-face{font-family:Prompt;font-weight:'+w+';src:url('+art('v62/fonts/Prompt-'+id+'.ttf','font/ttf')+')}'
const script='const first='+JSON.stringify(first)+';const gfx='+JSON.stringify(gfx)+';\n'+common+'\n'+read('skills.js')+'\n'+read('board.js')+'\n'+read('motion.js')
new Function(script)
const html='<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>UPCLASS Online · ผังสกิล Gale Dancer</title><style>'+styles+'</style><body><main class="skw"></main><script>'+script+'</script></body></html>'
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'index.html'),html)
fs.writeFileSync(path.join(out,'Prompt-OFL.txt'),artText())
function artText(){return read('../../packages/client/public/art/v62/fonts/Prompt-OFL.txt')}
