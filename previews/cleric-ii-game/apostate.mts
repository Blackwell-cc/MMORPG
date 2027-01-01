// Local only. Use the same room, inventory, combat and growth services as step 7.
if(process.env.UPCLASS_ENV==='production')throw Error('Local playtest only')
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_CLERIC_II:'apostate',UPCLASS_CLERIC_LIGHT:'1',
 UPCLASS_CLERIC_FULL:'1',UPCLASS_APOSTATE_PACK:'1',UPCLASS_APOSTATE_FULL:'1',VITE_UPCLASS_CLERIC:'1'})
process.argv[2]='apostate'
await import('./realm.mts')
