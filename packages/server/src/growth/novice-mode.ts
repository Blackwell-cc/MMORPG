// Opt-in for the isolated owner playtest. No production entry point enables this mode.
let enabled = false;
export function noviceModeOn(): boolean { return enabled; }
export function setNoviceMode(value: boolean): void {
  if (value && process.env.UPCLASS_ENV === "production") throw new Error("Novice playtest requires a separate non-production server");
  enabled = value;
}

/** Saved job identifies the opt-in profile; legacy hunter-trainee remains unchanged. */
export const isNoviceProfileJob = (job: string) => ["novice","warrior","mage","archer"].includes(job);
