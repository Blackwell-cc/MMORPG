// Isolated playtest. The approved baseline stays in boss.json.
import baseline from "../../data/Monster/bosses/forest-stairs-01/boss.json" with {type:"json"};
export const kit=structuredClone(baseline);
const adjustments={
 hook:{damage:152,reach:224,angleDeg:114,windupMs:1150,recoveryMs:730,cooldownMs:2050},
 cross:{damage:280,centerDistance:250,length:610,width:116,windupMs:1450,recoveryMs:1080,cooldownMs:6900},
 glide:{damage:224,reach:600,width:152,dashMs:520,windupMs:1300,recoveryMs:1200,cooldownMs:8200},
 leaves:{damage:262,radius:138,minSpacing:314,windupMs:1550,recoveryMs:1050,cooldownMs:9800},
 noon:{damage:350,innerRadius:112,outerRadius:365,sectorDeg:118,windupMs:2250,recoveryMs:1800,cooldownMs:15500}
};
for(const move of kit.moves)Object.assign(move,adjustments[move.id]);
kit.combat.moveSpeed=132;
export function budget(size){
 const factor=1+.15*(size-1);
 return {maxHp:Math.round(kit.combat.maxHp*factor),maxShield:Math.round(kit.combat.shield.max*factor)};
}
