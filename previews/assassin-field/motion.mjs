import {sets,options,screen} from '../assassin-rig/rig.mjs'
import {first,second,third,duration} from '../assassin-rig/attack.mjs'

export {sets as defaults,options as slots,screen as scale,duration as period}
export const beats=[first,second,third]
export const range=66, lockRange=1100
export const ground=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const requirement=k=>k.right!=='dagger'||k.left!=='dagger'?'ใส่มีดให้ครบทั้งสองมือ':''
export const aimY={'leaf-slime':24,puffcap:31,'sprout-bun':32,'pebble-crab':28,'acorn-beetle':31,'rookie-goblin':44}
