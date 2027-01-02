import {track,sweep,swinging,catchPose,edge} from '../necromancer-rig/sweep.mjs'
import {combo} from './combo.mjs'

// Body weight, global arm angles, planted feet, and the scythe's 3D orientation.
// The free hand trails each reversal with the weight of the soul lantern.
function key(ms,x,y,lean,gaze,a,b,u,v,near,far,pitch,yaw,roll,cape,sway,bell){
 return [ms,{x,y,lean,nod:gaze,off:[a,b,0],arm:[u,v,0],near,far},
  {arm:[pitch,yaw,roll],off:[cape,sway,bell]}]
}
const low=[0,...catchPose()]
const high=key(415,-13,-150,-9,-5,16,-60,95,85,[-57,-22,0],[75,-28,-5],-21,-17,34,12,12,20)
const rest=ms=>key(ms,0,-151,0,0,53,-17,116,108,[-57,-22,0],[51,-24,0],1,0,0,0,0,0)
function clip(keys,behind){
 const body=keys.map(([t,p])=>[t,p]),blade=keys.map(([t,,a])=>[t,a])
 return ms=>swinging(track(body,ms),track(blade,ms),behind(ms))
}
// Uncoil through the hips and lift the hook from below the monster.
const lift=clip([
 low,
 key(56,29,-111,18,7,45,-33,145,122,[-51,-34,18],[118,-24,0],88,46,122,-9,29,-28),
 key(105,34,-115,21,8,41,-21,149,145,[-50,-37,23],[118,-24,0],84,28,121,-15,19,-34),
 key(156,44,-126,18,4,22,-7,143,155,[-50,-35,20],[118,-24,0],74,2,124,-27,-12,-21),
 key(201,35,-147,8,0,5,-24,128,151,[-55,-26,4],[118,-24,0],53,-23,126,-38,-29,4),
 key(264,9,-165,-6,-6,-19,-53,99,120,[-57,-22,0],[111,-39,-11],14,-32,100,-20,-21,26),
 key(340,-16,-158,-13,-7,-8,-74,83,69,[-57,-22,0],[87,-44,-14],-17,-25,63,7,-4,38),
 high
],t=>t>290)
// Inherit the raised weapon, pause, then step through a steep execution cut.
const chop=clip([
 [0,high[1],high[2]],
 key(113,-27,-130,-15,-3,23,-81,70,43,[-57,-22,0],[67,-56,-16],-38,-13,14,18,25,4),
 key(180,-16,-139,-9,-2,0,-76,87,60,[-57,-22,0],[99,-58,-15],-26,-14,32,9,7,14),
 key(232,15,-149,6,3,-7,-49,122,126,[-56,-22,0],[130,-39,-9],28,-39,78,-14,-23,39),
 key(280,49,-133,22,9,9,-5,153,171,[-49,-38,25],[139,-24,0],65,-12,116,-42,-41,52),
 key(323,67,-103,33,14,27,9,170,171,[-42,-52,42],[139,-24,0],86,25,126,-54,-18,23),
 key(369,69,-98,34,14,41,-19,169,160,[-41,-55,44],[139,-24,0],91,48,122,-49,8,-14),
 key(425,62,-103,29,10,40,-30,150,135,[-43,-49,37],[139,-24,0],83,57,114,-21,27,-36),
 key(518,39,-117,18,7,44,-33,122,101,[-50,-35,19],[127,-24,0],74,19,79,-5,19,-15),
 key(620,2,-143,1,0,27,-43,99,86,[-57,-22,0],[79,-39,-10],19,-3,12,6,-13,19),
 rest(700)
],t=>t<226||t>660)
const lower=clip([[0,high[1],high[2]],key(120,-4,-149,-2,-2,42,-35,108,102,[-57,-22,0],[62,-27,-4],-5,-5,9,3,3,9),rest(240)],t=>t<150)
export function attack(kit,index,ms){
 return index===0?sweep(kit,ms):index===1?lift(ms):chop(ms)
}
export function recover(kit,index,ms){
 return index===0?sweep(kit,combo[0].durationMs+ms*375/240):lower(ms)
}
export function cuttingEdge(kit,index,ms){
 const r=attack(kit,index,ms)
 return r.swing?edge.map(v=>r.swing.point(...v)):[]
}
