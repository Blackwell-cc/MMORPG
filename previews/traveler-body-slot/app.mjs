import '../warrior-base-review/still.mjs'
import {traveler} from './item.mjs'
window.dressWarrior=(face,texture,portrait,scale=1.6)=>{
 const item=traveler(texture)
 return window.renderBase(face,null,scale,item,portrait)
}
