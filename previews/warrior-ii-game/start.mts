// From repo root: node --import tsx previews/warrior-ii-game/start.mts berserker|lionKnight
const choice=process.argv[2]
if(process.env.UPCLASS_ENV==='production'||!['berserker','lionKnight'].includes(choice??''))throw Error("Choose a local Warrior II playtest path")
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_WARRIOR_II:choice,UPCLASS_PLAYTEST_PORT:choice==='berserker'?'2776':'2777'})
await import('./realm.mts')
