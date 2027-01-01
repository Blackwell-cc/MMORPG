// Shared with effect renderers. A missing trial plan means the existing max-rank room.
export const effectAt=(g,i,max,col=0)=>g.stats?(g.stats[i][col]??0):max
