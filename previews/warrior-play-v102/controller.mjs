import {rush,registerStrike} from '../warrior-play-v101/controller.mjs';
import {wind,impact,durationS,cleavePose,contactPoint,select,recoil} from './motion.mjs';
import {paintCleave,paintTrail,paintBlade,paintBurst,burstS,durationS as lightS} from './light.mjs';
import {cleaveSound} from './sound.mjs';
import './cleave.css';
registerStrike({
  id:'cleave',key:'G',name:'ผ่าหนัก',prefix:'v102',
  hint:'G ผ่าหนัก  ·  WASD เลือกทิศ  ·  Q ดาบกวาด  ·  F7 เสียง',
  wind,impact,durationS,lightS,burstS,
  pose:cleavePose,point:contactPoint,ground:paintCleave,trail:paintTrail,edge:paintBlade,burst:paintBurst,
  audio:cleaveSound,shake:6.8,lift:40,groundStrike:true,select,recoil
});
export {rush};
