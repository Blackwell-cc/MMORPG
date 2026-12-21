/**
 * Isolated G7.97 fitting room. Run from a clean built beta release:
 * node --import tsx <path-to-this-file> <read-only-source> <new-private-dir> <port>
 * Only three named fitting characters, fresh IDs and independent inventory.
 * Never put the private dir under the public client, or in Git.
 */
import { DatabaseSync } from "node:sqlite";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join, relative, isAbsolute } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const [input, target, portArg] = process.argv.slice(2);
const base = process.cwd(), root = resolve(target), port = Number(portArg);
const rel=relative(base,root);
assert(isAbsolute(rel)||rel.startsWith(".."),"Use a private directory outside the release");
assert(Number.isInteger(port)&&port>1024&&port<65536);
const dist = join(base,"packages/client/dist");
const info=JSON.parse(readFileSync(join(dist,"build-info.json"),"utf8"));
assert.equal(info.commit,"b7c31031");
const {migrate,SCHEMA_VERSION}=await import(pathToFileURL(join(base,"packages/server/src/persistence/schema.ts")).href);
const src=new DatabaseSync(resolve(input),{readOnly:true});
assert.equal(src.prepare("pragma user_version").get().user_version,SCHEMA_VERSION);
mkdirSync(root,{mode:0o700});
const file=join(root,"trial.sqlite"), web=join(root,"client");
const out=new DatabaseSync(file);
out.exec("PRAGMA foreign_keys=ON");
migrate(out);
const code=randomBytes(12).toString("hex").toUpperCase();
const digest=v=>createHash("sha256").update(v).digest("hex");
const names={warrior:"ลองชุดWarrior",mage:"ลองชุดMage",archer:"ลองชุดArcher"};
function insert(table, data){
  const cols=Object.keys(data);
  out.prepare("INSERT INTO "+table+" ("+cols.join(",")+") VALUES ("+cols.map(()=>"?").join(",")+")").run(...Object.values(data));
}
src.exec("BEGIN");out.exec("BEGIN");
try{
  for(const [role,name] of Object.entries(names)){
    const rows=src.prepare("SELECT player_id,name,level,exp,created_at,updated_at,last_map_id,coins,job_id,job_level,job_exp,str_added,agi_added,vit_added,int_added,dex_added,luk_added,name_chosen,name_key FROM players WHERE name=? AND job_id=?").all(name,role);
    assert.equal(rows.length,1);
    const row=rows[0],id=randomUUID(),key=digest("fitting:"+role+":"+code);
    insert("players",{...row,player_id:id,player_key:role==="warrior"?key:role+":"+digest(key)});
    for(const t of ["item_stacks","equipped_items","player_appearance","quest_progress","skill_ranks"]){
      const entries=src.prepare("SELECT * FROM "+t+" WHERE player_id=?").all(row.player_id);
      for(const data of entries){
        const clone={...data,player_id:id};
        if(data.stack_id)clone.stack_id=randomUUID();
        insert(t,clone);
        if(data.stack_id){
          const forge=src.prepare("SELECT level FROM forge_levels WHERE stack_id=?").get(data.stack_id);
          if(forge)insert("forge_levels",{...forge,stack_id:clone.stack_id});
        }
      }
    }
    console.log(row.name,row.level);
  }
  assert.equal(out.prepare("select count(*) n from players").get().n,3);
  assert.equal(out.prepare("pragma foreign_key_check").all().length,0);
  out.exec("COMMIT");
} finally {src.close();out.close();}
cpSync(dist,web,{recursive:true});
const privateFile=(name,content)=>writeFileSync(join(root,name),content+"\n",{mode:0o600,flag:"wx"});
privateFile("invite.txt",code.match(/.{4}/g).join("-"));
const settings={...info.switches,PORT:port,UPCLASS_HOST:"127.0.0.1",UPCLASS_INVITE_FILE:join(root,"invite.txt"),
  UPCLASS_SAVE_FILE:file,UPCLASS_LOG_DIR:join(root,"logs"),UPCLASS_BACKUP_DIR:join(root,"backups"),
  UPCLASS_CLIENT_DIST:web,UPCLASS_MAX_PLAYERS:3,UPCLASS_TRIAL_CLASSES:1,UPCLASS_TUTORIAL:1,UPCLASS_NOVICE_STARTER_KIT:1,UPCLASS_CLASS_BALANCE:1};
privateFile("trial.env",Object.entries(settings).map(([k,v])=>k+"="+v).join("\n"));
// No invite or player keys are embedded in the public page. The keys have
// meaning only in this throwaway database. The game also checks the invite on join.
function picker(){
  const form=document.querySelector("form"), note=document.querySelector("output");
  form.onsubmit=async e=>{
    e.preventDefault();
    const role=e.submitter.value, code=form.elements.invite.value.toUpperCase().replace(/[\s_-]/g,"");
    note.textContent="กำลังตรวจรหัสเชิญ…";
    try{
      const check=await fetch("/beta/invite",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});
      const auth=await check.json();
      if(!check.ok||!auth.ok){note.textContent=auth.message||"กรุณาตรวจรหัสเชิญ";return;}
      const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("fitting:"+role+":"+code));
      const key=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,"0")).join("");
      localStorage.setItem("upclass.invite",code);
      localStorage.setItem("upclass.playerKey."+(role==="warrior"?"":role+".")+"wardrobe",key);
      location.assign("/?slot=wardrobe&"+({warrior:"play=warrior",mage:"mage=1",archer:"archer=1"})[role]);
    }catch{note.textContent="เชื่อมต่อไม่ได้ กรุณาเปิดลิงก์ HTTPS ของห้องนี้อีกครั้ง";}
  };
}
const html=[
'<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ห้องลองชุด · UPCLASS Online</title>',
'<style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at top,#235e4c,#0a221f 75%);color:#fff3d7;font:17px/1.6 Tahoma,sans-serif;display:grid;min-height:100svh;place-items:center}main{width:min(94vw,670px);padding:clamp(18px,5vw,46px);background:#102e28;border:1px solid #987442;border-radius:20px}small{letter-spacing:2px;color:#ebbd70}h1{margin:.4em 0}p{color:#d1e6d8}input,button{font:inherit;border-radius:9px;border:0;padding:14px 10px}input{width:100%;background:#fff3d7;color:#382314;margin:8px 0 18px;text-align:center}section{display:flex;gap:10px;flex-wrap:wrap}button{flex:1;min-width:110px;background:#f7ce86;color:#391d11;font-weight:bold;cursor:pointer}button:hover{background:#ffebac}output{display:block;color:#ffba9d;margin:12px 0}</style>',
'<main><small>UPCLASS ONLINE　 /　 BETA</small><h1>ห้องลองชุด Lv.40</h1><p>เลือกคนละอาชีพเพื่อเล่นพร้อมกันได้สูงสุด 3 คน ทุกคนในห้องใช้ตัวทดลองร่วมกัน การเปลี่ยนชุดจะบันทึกเฉพาะในห้องนี้</p>',
'<form><label>รหัสเชิญห้องลองชุด<input required type="password" name="invite" maxlength="64" autocomplete="off" placeholder="กรอกรหัสที่ได้รับ"></label><section>',
'<button value="warrior">Warrior</button><button value="mage">Mage</button><button value="archer">Archer</button></section><output aria-live="polite"></output></form>',
'<p>เข้าเมืองแล้วเปิดกระเป๋า เลือกอุปกรณ์แล้วกดสวมใส่ ลองสลับเสื้อกับกางเกงต่างเซ็ตได้เลย</p></main>',
'<script>('+picker.toString()+')()</script></html>'].join("\n");
writeFileSync(join(web,"characters.html"),html);
