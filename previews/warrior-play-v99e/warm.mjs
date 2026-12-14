import {paintBlade,paintBladeEdge,paintBasicGlint,paintCharge,paintSparks,paintNumbers} from '../../packages/client/src/art/world/codex/painters.js';
import {paintSweep} from './sweep.mjs';

// Prime the same Canvas operations as the first contact on a detached canvas.
// This must never play audio, send attacks or alter a game entity.
export async function prepareEffects(texture){
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=512;
  const c=canvas.getContext('2d');
  if(!c)return;
  const edge={root:[218,282],tip:[317,267],time:.02};
  const samples=[{root:[215,282],tip:[272,325],time:0},edge];
  const hit={type:'hit',kind:'basic',time:0,x:296,y:300,index:0,angle:.3,damage:1,critical:false,broke:false};
  c.scale(.92,.92);
  paintBlade(c,samples,.028,false,false,0);
  paintBladeEdge(c,edge,false,false);
  paintBasicGlint(c,samples,.028,false,false);
  paintCharge(c,edge,.52,.12,false);
  const area={x:294,y:300,radius:209,angle:-.15,spread:2.8};
  paintSweep(c,-1,area,false);
  paintSweep(c,.073,area,false);
  c.save();c.filter='brightness(0) invert(1)';c.drawImage(texture,245,208,80,80);c.restore();
  for(const t of [.024,.146]){
    paintSparks(c,[hit],t,false,{});
    paintNumbers(c,[hit],t,false,[]);
  }
  if(typeof createImageBitmap==='function')(await createImageBitmap(canvas)).close();
}
