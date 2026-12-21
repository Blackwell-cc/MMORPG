import {DatabaseSync,backup} from "node:sqlite";
import {mkdtempSync,rmSync} from "node:fs";
import {resolve,join} from "node:path";
import {tmpdir} from "node:os";
import {createDurableServices,SCHEMA_VERSION} from "../packages/server/src/persistence/index.ts";
const path=process.argv[2];if(!path)throw new Error("Supply an existing developer SQLite save. Source is read-only.");
const original=new DatabaseSync(resolve(path),{readOnly:true});
const version=Number(original.prepare("PRAGMA user_version").get()!.user_version);
const count=(db:DatabaseSync,table:string)=>Number(db.prepare("SELECT COUNT(*) AS n FROM "+table).get()!.n);
const before=count(original,"players");
const dir=mkdtempSync(join(tmpdir(),"g1-save-audit-")),copy=join(dir,"copy.sqlite");
try{
 await backup(original,copy);
 const migrated=createDurableServices(copy);await migrated.save.close();
 const checked=new DatabaseSync(copy,{readOnly:true});
 const result={source:resolve(path),sourceVersion:version,copyVersion:checked.prepare("PRAGMA user_version").get()!.user_version,playersBefore:before,playersAfter:count(checked,"players"),integrity:checked.prepare("PRAGMA integrity_check").get()!.integrity_check};
 checked.close();
 if(result.copyVersion!==SCHEMA_VERSION||result.playersBefore!==result.playersAfter||result.integrity!=="ok")throw new Error("Save audit failed");
 console.log(JSON.stringify(result));
}finally{original.close();rmSync(dir,{recursive:true,force:true})}
