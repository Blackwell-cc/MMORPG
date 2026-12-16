import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import { installed } from "./layout.mjs";
const here=dirname(fileURLToPath(import.meta.url));
const repo=resolve(here,"../..");
const deps=resolve(process.env.UPCLASS_DEPS??repo);
const root=fs.mkdtempSync(join(here,".verify-"));
const links=[];
function link(target,to){
  const dest=join(root,to);
  fs.mkdirSync(dirname(dest),{recursive:true});
  fs.symlinkSync(target,dest,"junction");links.push(dest);
}
const run=(...args)=>{
  const result=spawnSync(process.execPath,args,{cwd:root,encoding:"utf8",timeout:140000,maxBuffer:6e6});
  const lines=((result.stdout??"")+"\n"+(result.stderr??"")).split(/\r?\n/);
  console.log(args.at(-1),"exit",result.status);
  if(result.error)console.error(result.error.message);
  if(result.status!==0) {
    process.exitCode=1;
    console.log(lines.filter(s=>s && !s.startsWith('ok ')&&!s.includes('duration_ms:')).slice(0,18).join('\n'));
    fs.writeFileSync(join(here,".verify-"+args.at(-1).split("/").at(-1)+".log"),lines.join('\n'));
  } else console.log(lines.filter(s=>/^# (pass|fail|tests) /.test(s)).join(' '));
};
try{
  for(const name of ["tsconfig.base.json","package.json","packages/shared","packages/client/src","packages/client/test","packages/client/package.json","packages/client/tsconfig.json","packages/client/vite.config.ts","packages/server/src","packages/server/test/world/links.test.ts","packages/server/test/world/cross-room.test.ts","packages/server/test/rooms/boot-free-port.ts","packages/server/package.json"]){
    const dest=join(root,name);
    fs.mkdirSync(dirname(dest),{recursive:true});
    fs.cpSync(join(repo,name),dest,{recursive:true});
  }
  if (!installed) fs.cpSync(join(here,"handoff"),root,{recursive:true});
  link(join(root,"packages/shared"),"node_modules/@upclass/shared");
  for(const pkg of ["@types","@colyseus","colyseus","vite","ws","tsx"]){
    link(join(deps,"node_modules",pkg),"node_modules/"+pkg);
  }
  const phaser="packages/client/node_modules/phaser";
  link(fs.existsSync(join(deps,phaser))?join(deps,phaser):join(deps,"node_modules/phaser"),phaser);
  for(const project of ["shared","client"])run(join(deps,"node_modules/typescript/bin/tsc"),"--pretty","false","-p","packages/"+project+"/tsconfig.json");
  run("--import","tsx","--test","--test-reporter=tap","packages/shared/test/rules/town-01.test.ts","packages/client/test/world-map.test.ts","packages/client/test/town-markers.test.ts","packages/server/test/world/links.test.ts");
  run("--import","tsx","--test","--test-reporter=tap","packages/server/test/world/cross-room.test.ts");
}finally{
  for(const p of links.reverse())if(fs.lstatSync(p).isSymbolicLink())fs.unlinkSync(p);
  if(dirname(root)===here && root.startsWith(join(here,'.verify-')) && fs.realpathSync(root)===root) fs.rmSync(root,{recursive:true});
}
