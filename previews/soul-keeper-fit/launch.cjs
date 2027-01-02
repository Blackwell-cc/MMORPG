const fs=require('node:fs'), path=require('node:path'),{spawn}=require("node:child_process")
process.chdir(__dirname)
if (process.env.UPCLASS_ENV==='production'||process.env.NODE_ENV==='production')throw Error('Isolated playtest only')
for(const k in process.env)if(/^(VITE_)?UPCLASS_|^PORT$|^DATABASE_URL$/.test(k))delete process.env[k]
const base=path.resolve('.local'),srv=path.join(base,'packages/server'),client=path.join(base,'packages/client')
function patch(p,s,t){
 const a=fs.readFileSync(p,'utf8')
 if(a.includes(t))return
 if(!a.includes(s))throw Error('missing anchor '+s)
 fs.writeFileSync(p,a.replace(s,()=>t))
}
patch(path.join(srv,'src/index.ts'),'await server.listen(port, beta.host);',"await server.listen(2963, '127.0.0.1');")
patch(path.join(client,'src/art/world/warrior-rig.ts'),'import { fittedHead }', 'import { keeper } from "./keeper.mjs";\nimport { fittedHead }')
patch(path.join(client,'src/art/world/warrior-rig.ts'),'      drawLayers(ctx, { ...parts, outfit03: layers },','      if(v.isSelf && keeper(ctx,parts,layers,pose,now,moving,face,drawLayers,warriorKit(bits),v,x,y))return;\n      drawLayers(ctx, { ...parts, outfit03: layers },')
patch(path.join(client,'src/art/world/world.ts'),'const lift = (lifts?.get(String(i)) ?? 0) + rigLift(p);','const lift = (lifts?.get(String(i)) ?? 0) + rigLift(p) + (p.isSelf && window.sk?.opt?.head ? 18*k : 0);')
const sync=()=>fs.copyFileSync(path.join(__dirname,'suit.mjs'),path.join(client,'src/art/world/keeper.mjs'))
sync()

for(const n of ['wisp','set','limbs'])fs.copyFileSync(n+'.png',path.join(client,'public','sk-'+n+'.png'))
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_TRIAL_CLASSES:'0',VITE_UPCLASS_CLASSES:'0',NODE_ENV:'development'})
if(!process.env.KEEPER_CLIENT_ONLY){
const child=spawn(process.execPath,['--import','tsx','src/index.ts'],{cwd:srv,stdio:'inherit'})
child.once('exit',c=>process.exit(c??1))
process.once('exit',()=>child.kill())
}
process.chdir(client)
;(async()=>{
const {createServer}=await import(require('url').pathToFileURL(require.resolve('vite',{paths:[base]}).replace(/index\.cjs$/,'dist/node/index.js')).href)
const server=await createServer({root:client,cacheDir:path.join(base,'.vite-soulkeeper'),server:{host:'127.0.0.1',port:5866,strictPort:true,hmr:false,watch:null,fs:{allow:[base,...['art','coord','previews','data'].map(k=>fs.realpathSync(path.join(base,k))),fs.realpathSync(path.join(client,'public/art')),fs.realpathSync(path.join(client,'public/audio')),path.dirname(path.dirname(fs.realpathSync(path.join(base,'node_modules/vite'))))]} }})
await server.listen()
console.log("http://127.0.0.1:5866/?port=2963&slot=keeperdemo&name=SoulKeeper")
})().catch(e=>{console.error(e);process.exit(1)})
