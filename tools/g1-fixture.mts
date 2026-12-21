import {mkdtempSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createDurableServices} from "../packages/server/src/persistence/index.ts";
import {createServer} from "../packages/server/src/app.ts";
import {Accounts} from "../packages/server/src/auth/accounts.ts";
import {accountSetup} from "../packages/server/src/auth/setup.ts";
import {CharacterEntry} from "../packages/server/src/auth/character-entry.ts";
import {setNoviceMode} from "../packages/server/src/growth/novice-mode.ts";
import {setTrialClasses} from "../packages/server/src/trial-classes.ts";
import {tutorialServices} from "../packages/server/src/tutorial/tutorial-switch.ts";
import {configureEntry,GAME_NEW_CHARACTER_MAP} from "../packages/server/src/world/entry.ts";
const file=process.env.G1_QA_SAVE??join(mkdtempSync(join(tmpdir(),"g1-qa-")),"game.sqlite");
const port=Number(process.env.G1_QA_PORT??2821);
setTrialClasses(false);setNoviceMode(true);configureEntry({newCharacterMap:GAME_NEW_CHARACTER_MAP});
// (G7.104) noviceStarterKit removed: Codex G7.98 dropped the option from the server.
const services=createDurableServices(file);
const accounts=new Accounts(file);
const options=accountSetup({server:{greet:false,express:app=>{
 app.use((req,res,next)=>{if(req.url==="/beta"){res.setHeader("Content-Type","application/json");res.end(JSON.stringify({beta:false,inviteRequired:false,version:"g1-qa",trialClasses:true}))}else next()});
}}},accounts,"http://127.0.0.1:5221",false,new CharacterEntry(accounts,services.save));
const server=createServer(tutorialServices(services,true),options);
server.onShutdown(async()=>{accounts.close();await services.save.close()});
await server.listen(port,"127.0.0.1");
console.log("G1 fixture ready on "+port);
