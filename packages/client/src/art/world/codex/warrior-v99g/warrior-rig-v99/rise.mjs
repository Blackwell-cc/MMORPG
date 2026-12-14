// คัดจาก previews/warrior-rig-v99/rise.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
// A new motion for any compatible outfit. Joint channels only, in ms.
// Start, swing, visual contact, end. These are review timings, never combat rules.
import { track } from './skeleton.mjs';
export const keys=[
  [0,{}],
  [220,{x:-4,y:-147,lean:1,nod:-2,arm:[117,-8,31],off:[85,-42,-5]}],
  [440,{x:-13,y:-129,lean:8,nod:-6,arm:[139,-20,39],off:[68,-51,-8],far:[69,-49,-10]}],
  [645,{x:-17,y:-118,lean:15,nod:-9,arm:[153,-21,24],off:[57,-57,-4],far:[94,-24,0]}],
  [760,{x:-2,y:-118,lean:18,nod:-11,arm:[124,-29,30],off:[68,-48,-7],far:[94,-24,0]}],
  [845,{x:15,y:-119,lean:14,nod:-10,arm:[76,-37,23],off:[87,-35,-13],far:[94,-24,0]}],
  [935,{x:32,y:-124,lean:8,nod:-8,arm:[26,-25,-18],off:[99,-36,-13],far:[94,-24,0]}],
  [980,{x:32,y:-124,lean:8,nod:-8,arm:[26,-25,-18],off:[99,-36,-13],far:[94,-24,0]}],
  [1120,{x:21,y:-138,lean:-9,nod:1,arm:[13,-13,-46],off:[88,-41,-8],far:[94,-24,0]}],
  [1260,{x:15,y:-138,lean:-8,nod:4,arm:[14,-14,-44],off:[79,-38,-8],far:[94,-24,0]}],
  [1500,{x:8,y:-128,lean:1,nod:0,arm:[42,-28,-19],off:[87,-36,-2],far:[94,-24,0]}],
  [1790,{x:-6,y:-137,lean:4,nod:-2,arm:[94,-21,22],off:[86,-38,-3],far:[73,-43,-8]}],
  [2050,{x:0,y:-149,lean:0,nod:0,arm:[115,-10,36],off:[86,-42,-5]}],
  [2240,{}]
];
export const rise={label:'ตวัดจันทร์',duration:2240,timesMs:[0,645,935,2240],pose:ms=>track(keys,ms)};
