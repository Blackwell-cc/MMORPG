// From repo root: node --import tsx previews/mage-ii-game/start.mts frostfire|thunderstone
const choice=process.argv[2]
if(process.env.UPCLASS_ENV==='production'||!['frostfire','thunderstone'].includes(choice??''))throw Error("Choose a local Mage II playtest path")
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_MAGE_II:choice,UPCLASS_PLAYTEST_PORT:choice==='frostfire'?'2818':'2819'})
await import('./realm.mts')
