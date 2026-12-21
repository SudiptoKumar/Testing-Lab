import test from "node:test";
import assert from "node:assert/strict";
import { templateRepository } from "./phone-template.ts";
import { phoneStage } from "./phone-stage.ts";
import { phoneStatus } from "./phone-status.ts";
import { hasActivePhones } from "./reconcile-gate.ts";
import { createClient } from "../data/async-database.ts";
import { needsStartRefresh, PROVIDER_RETRY, TIMEOUT_STOPPED, TIMEOUT_UNCONFIRMED, START_OBSERVED } from "./start-policy.ts";

test("private template defaults retain distinct standard and Play Store prebuild paths and main branch", () => {
  const env = {EMULY_TEMPLATE_REPO:"SudiptoKumar/Testing-Lab", EMULY_TEMPLATE_REPOSITORY_ID:"1500542827"};
  const regular = templateRepository(false,env);
  assert.equal(regular.devcontainerPath,".devcontainer/phone/devcontainer.json");
  assert.equal(regular.ref,"main");
  assert.equal(templateRepository(true,env).devcontainerPath,".devcontainer/phone-playstore/devcontainer.json");
  assert.throws(()=>templateRepository(false,{...env,EMULY_DEVCONTAINER_PATH:"../../wrong.json"}));
  assert.throws(()=>templateRepository(false,{...env,EMULY_TEMPLATE_REF:"../dev"}));
  assert.equal(templateRepository(false,{...env,EMULY_TEMPLATE_REF:"testing/prebuild"}).ref,"testing/prebuild");
});

test("every provider wait maps to the right status and stage, including a stop that needs attention",()=>{
  for(const state_detail of [...Object.values(START_OBSERVED),PROVIDER_RETRY]){
    const row={state:"booting",state_detail};
    assert(needsStartRefresh(row));
    assert.equal(phoneStage(row),"codespace_starting");
    assert.equal(phoneStatus(row).description,state_detail);
  }
  const unconfirmed={state:"booting",state_detail:TIMEOUT_UNCONFIRMED};
  assert.equal(phoneStage(unconfirmed),"stop_failed");
  assert.equal(phoneStatus(unconfirmed).kind,"needsyou");
  assert.equal(phoneStatus({state:"stopped",state_detail:TIMEOUT_STOPPED}).label,"timed out");
  assert(!needsStartRefresh({state:"running",android_state:"ready"}));
  assert(needsStartRefresh({state:"error",state_detail:"Phone creation is unconfirmed. Checking.",codespace_name:"pending:phone-aaaa"}));
});
test("a single unresolved creation keeps the cron pass active after a lost response",async()=>{
  const db=createClient({url:"file::memory:"});
  try{
    await db.executeMultiple("CREATE TABLE phones(id TEXT,state TEXT);CREATE TABLE phone_creations(phone_id TEXT,outcome TEXT);INSERT INTO phones VALUES ('phone-aaaa','error');INSERT INTO phone_creations VALUES('phone-aaaa','unconfirmed');");
    assert(await hasActivePhones(db));
    await db.execute("UPDATE phone_creations SET outcome='failed'");
    assert(!(await hasActivePhones(db)));
    await db.execute("UPDATE phones SET state='pending'");
    assert(await hasActivePhones(db));
  } finally{db.close();}
});
