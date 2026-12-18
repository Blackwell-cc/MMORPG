import {sets} from './rig.mjs'
export * from './rig.mjs'
export const initial=()=>({kits:sets(),side:1})
export function letter(c,t,x,y,size,fill='#123d35',family='Prompt',align='center'){
 c.save();c.fillStyle=fill;c.font='600 '+size+'px "'+family+'"';c.textAlign=align;c.fillText(t,x,y);c.restore()
}
