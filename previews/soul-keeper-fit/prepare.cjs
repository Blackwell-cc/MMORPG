const fs=require('node:fs'),path=require('node:path'),{execFileSync:run}=require("node:child_process")
const root=path.resolve(__dirname,"../.."),dep=process.env.KEEPER_GAME??"D:/upclass-wt/soul-crown-gift"
const lab=path.join(__dirname,'.local')
const git=(...args)=>run('git',args,{cwd:root,encoding:'utf8'})
if(!git('remote','get-url','origin').includes('Blackwell-cc/MMORPG')) throw Error('wrong repo')
if(fs.existsSync(lab)) throw Error("lab already exists")
fs.mkdirSync(lab)
const tar=path.join(lab,'source.tar')
run('git',['archive','--format=tar','--output='+tar,'a66fb1718','package.json','tsconfig.base.json','packages/server/src','packages/server/package.json','packages/shared/src','packages/shared/package.json','packages/client',':!packages/client/public/art',':!packages/client/public/audio',':!packages/client/test'],{cwd:root})
run('tar',['-xf',tar,'-C',lab]); fs.unlinkSync(tar)
function link(src,dest){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.symlinkSync(path.resolve(src),dest,'junction')}
for(const d of ['art','audio'])link(path.join(dep,'packages/client/public',d),path.join(lab,'packages/client/public',d))
for(const d of fs.readdirSync(path.join(dep,'node_modules'),{withFileTypes:true}))if(d.isDirectory()&&!d.name.startsWith('.')&&d.name!=='@upclass')link(path.join(dep,'node_modules',d.name),path.join(lab,'node_modules',d.name))
for(const d of ['server','shared','client'])link(path.join(lab,'packages',d),path.join(lab,'node_modules/@upclass',d))
console.log('Local game files ready',lab)


const phaser=path.join(dep,"packages/client/node_modules/phaser")
const ph=path.join(lab,"node_modules/phaser")
fs.mkdirSync(path.join(ph,"dist"),{recursive:true})
for (const name of ["package.json","dist/phaser.esm.js","dist/phaser.js"])fs.copyFileSync(path.join(phaser,name),path.join(ph,name))

require('./refs.cjs')
