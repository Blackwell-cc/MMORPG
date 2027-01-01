// The first-class identifier stays "cleric" for gear, quests and progression.
export type ClericPath = "dawn-bishop" | "apostate";
export const CLERIC_ADVANCE_RESULT = "cleric.advance.result";
export const CLERIC_ADVANCE_LEVEL = 50;
export const isClericPath = (s:unknown):s is ClericPath => s==="dawn-bishop" || s==="apostate";
export const eligibleCleric = (job:unknown,level:number,jobLevel:number) =>
  job==="cleric" && level>=CLERIC_ADVANCE_LEVEL && jobLevel>=CLERIC_ADVANCE_LEVEL;

export type ClericChoice =
  | {ok:true;path:ClericPath;repeated:boolean}
  | {ok:false;reason:"locked"|"invalid-path"|"not-ready"|"already-chosen"|"busy"|"save-error"};
