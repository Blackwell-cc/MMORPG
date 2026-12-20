import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {Accounts} from "../packages/server/src/auth/accounts.ts";
import {playtestIdentity} from "../packages/server/src/rooms/mage.ts";
import {setTrialClasses} from "../packages/server/src/trial-classes.ts";
const file=process.env.G1_QA_SAVE;if(!file||!file.includes("g1-account-qa.sqlite"))throw new Error("Test save only");
const report=JSON.parse(readFileSync("C:/upclass-review/g1-browser-result.json","utf8"));
setTrialClasses(true);const accounts=new Accounts(file),db=new DatabaseSync(file);
const session=await accounts.login(report.user,"My long beta passphrase"),ticket=accounts.ticket(session.token);
for(const job of ["warrior","mage","archer"]){
 const raw=accounts.player(ticket,"main",job);
 const key=playtestIdentity(raw,{mageTrial:job==="mage",archerTrial:job==="archer"}).playerKey;
 const p=db.prepare("SELECT player_id FROM players WHERE player_key=?").get(key) as {player_id:string};
 db.prepare("UPDATE players SET level=5 WHERE player_id=?").run(p.player_id);
 db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,1,?)").run(randomUUID(),p.player_id,"hat.training-cap",Date.now());
}
db.close();accounts.close();
