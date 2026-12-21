// Client-local appearance numbers, never item IDs or saved/network state.
// Low 32 bits belong to legacy flags and the FOREST_GEAR mixed-radix fields.
// Keep Novice above that range; bitwise operators would discard these bits.
export const NOVICE_LOOK={body:2**32,legs:2**33};
export const NOVICE_LOOK_MASK=NOVICE_LOOK.body+NOVICE_LOOK.legs;
export const hasNovicePiece=(bits,part)=>Math.floor(bits/NOVICE_LOOK[part])%2===1;
export const hasNoviceOutfit=bits=>hasNovicePiece(bits,'body')||hasNovicePiece(bits,'legs');
