if(process.env.UPCLASS_ENV==='production')throw Error('Local test only')
// Install the local movement hook before loading FieldRoom.
await import('../gale-dancer-field-06/pace.mjs')
await import('./serve.mts')
