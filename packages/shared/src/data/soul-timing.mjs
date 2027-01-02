// Same ranges and recovery locks for server casts and AUTO target selection.
export const ranges={grasp:520,crescent:270,hook:510,seeker:560,rend:450,recall:515,break:270}
export const castMs={ward:1200,edge:1200}
// (G5.249) The speeds written in soul-plan.mjs: Dark Edge "เร็ว +8–16%" for normal attacks, Cycle "เดิน +2–10%".
export const edgeRate=rank=>1+(6+2*rank)/100
export const cycleWalk=rank=>1+2*rank/100
export const recoveryMs=id=>castMs[id]??({crescent:670,rend:1195,hook:550,recall:530}[id]??370)
