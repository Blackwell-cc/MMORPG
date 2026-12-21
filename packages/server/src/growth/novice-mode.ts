// The Novice lab and authenticated character entry share the progression rules.
let enabled = false;
export function noviceModeOn(): boolean { return enabled; }
export function setNoviceMode(value: boolean): void {
  if (value && process.env.UPCLASS_ENV === "production") throw new Error("Novice playtest requires a separate non-production server");
  enabled = value;
}

/** The real account entry is explicitly enabled, independent of the lab. */
export function enableAccountNoviceMode(): void {
  if (process.env.UPCLASS_ACCOUNTS !== "1" || process.env.UPCLASS_NOVICE_ENTRY !== "1")
    throw new Error("Novice character entry requires accounts and explicit opt-in");
  const origin = process.env.UPCLASS_ACCOUNT_ORIGIN;
  if (!origin || (process.env.UPCLASS_ENV === "production" && new URL(origin).protocol !== "https:"))
    throw new Error("Novice character entry requires an account origin and HTTPS in production");
  enabled = true;
}
