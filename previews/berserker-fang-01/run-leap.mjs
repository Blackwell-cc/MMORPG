// Separate room, database, Vite cache and trial slot. Preserve the Fang-only launcher.
process.env.UPCLASS_WOLF_LEAP='1'
await import('./run.mjs')
