if(process.env.UPCLASS_ENV==='production')throw Error('Local test only')
// Install the local movement hook before loading FieldRoom.
await import('./pace.mjs')
await import('./serve.mts')
