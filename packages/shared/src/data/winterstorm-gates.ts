import type { MapLayout } from './maps.ts';

// Shadowveil already contains a straight northern trail. Add the reciprocal
// gate and two frost waystones only when the new room is available.
export function winterstormRoad(base: MapLayout): MapLayout {
  const gate=base.links!.find(g=>g.id==='north-trail')!;
  const x=gate.x, y=gate.y+94, offsets=[-315,315];
  const markers=offsets.map(dx=>({id:'winterstorm-waystone',x:x+dx,y, ...(dx>0?{flip:true}:{})}));
  const props=base.props.filter(p=>!markers.some(m=>Math.hypot(p.x-m.x,p.y-m.y)<150));
  return {...base,props:[...props,...markers],defs:{...base.defs,'winterstorm-waystone':{id:'winterstorm-waystone',label:'เสาผลึกทางช่องผาพายุเหมันต์',height:300,colliders:[{shape:'circle',dx:0,dy:-20,r:45}]}}, links:base.links!.map(g=>g.id==='north-trail'?{...g,label:'ช่องผาพายุเหมันต์',to:'winterstorm-pass-01'}:g)};
}
