import type { MapLayout } from './maps.ts';

// The already-authored north path becomes reciprocal only when Whitecrown is enabled.
export function whitecrownRoad(base:MapLayout):MapLayout {
  const gate=base.links!.find(g=>g.id==='north-trail')!;
  const markers=[-315,315].map(dx=>({id:'whitecrown-waystone',x:gate.x+dx,y:gate.y+104,...(dx>0?{flip:true}:{})}));
  const props=base.props.filter(p=>!markers.some(m=>Math.hypot(p.x-m.x,p.y-m.y)<150));
  return {...base,props:[...props,...markers],defs:{...base.defs,'whitecrown-waystone':{id:'whitecrown-waystone',label:'เสาผลึกทางธารน้ำแข็งมงกุฎขาว',height:300,colliders:[{shape:'circle',dx:0,dy:-20,r:45}]}},links:base.links!.map(g=>g.id==='north-trail'?{...g,label:'ธารน้ำแข็งมงกุฎขาว',to:'whitecrown-glacier-01'}:g)};
}
