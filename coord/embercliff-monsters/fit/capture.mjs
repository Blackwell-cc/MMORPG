import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawn} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
const dir=fileURLToPath(new URL('.',import.meta.url)),profile=fs.mkdtempSync(path.join(os.tmpdir(),'upclass-ember-cdp-'));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
 let debugFile=path.join(profile,'DevToolsActivePort');for(let i=0;i<100&&!fs.existsSync(debugFile);i++)await sleep(100);
 const port=fs.readFileSync(debugFile,'utf8').split(/\r?\n/)[0];const target=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');
 socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
 let id=0;const waiting=new Map(),logs=[];socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const w=waiting.get(m.id);if(w){waiting.delete(m.id);m.error?w.reject(Error(m.error.message)):w.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')logs.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description??''));});
 const call=(method,params={})=>new Promise((resolve,reject)=>{waiting.set(++id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 await call('Runtime.enable');await call('Page.enable');
 const evaluate=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value;
 for(const view of ['party','slots','hands','mix','detail']){
  await call('Emulation.setDeviceMetricsOverride',{width:1600,height:view==='party'?850:1000,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:pathToFileURL(path.join(dir,'review.html')).href+'?view='+view});
  let ready;for(let i=0;i<160;i++){await sleep(150);try{ready=await evaluate('document.documentElement.dataset.ready');}catch{}if(ready)break;}
  if(ready!=='true')throw Error(`Render ${view}: ${ready}; ${logs.join(' / ')}; ${await evaluate('document.getElementById("note")?.textContent')}`);
  const checks=JSON.parse(await evaluate('document.getElementById("checks").textContent'));
  if(view==='party'){fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(checks,null,2)+'\n');console.log(JSON.stringify({tested:checks.tested,errors:checks.errors,face:checks.facePixels,gripError:checks.gripError,pose:checks.poseUnchanged}));}
  const image=await call('Page.captureScreenshot',{format:'png',fromSurface:true});fs.writeFileSync(path.join(dir,view+'.png'),Buffer.from(image.data,'base64'));console.log('Rendered',view,Buffer.from(image.data,'base64').length);
 }
 await call('Browser.close').catch(()=>{});
}finally{socket?.close();if(!chrome.killed)chrome.kill();}
