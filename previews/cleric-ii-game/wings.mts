// Local only. Use the same room, inventory, combat and growth services as step 7.
if(process.env.UPCLASS_ENV==='production')throw Error('Local playtest only')
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_CLERIC_II:'dawn',UPCLASS_CLERIC_LIGHT:'1',
 UPCLASS_CLERIC_FULL:'1',UPCLASS_DAWN_WINGS:'1',VITE_UPCLASS_CLERIC:'1'})
process.argv[2]='dawn'
await import('./realm.mts')
