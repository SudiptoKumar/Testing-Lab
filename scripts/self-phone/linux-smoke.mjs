// Linux-only dry run with a real, pinned portable bundle. No adb server or GUI is launched.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assets, install, managed, removeOwned } from "../../public/self-phone/1.0.0/setup.mjs";
assert.equal(process.platform,"linux");
assert.equal(process.arch,"x64");
const home=mkdtempSync(join(tmpdir(),"atl-verified-linux-"));
try{
  const root=managed(home);
  const release=assets["linux-x64"];
  const source=process.env.PANELESS_ARCHIVE;
  if(!source&&!process.argv.includes("--fetch")) throw new Error("Use PANELESS_ARCHIVE or explicitly choose --fetch.");
  const target=await install(root,release,source?(_,file)=>copyFileSync(source,file):undefined);
  assert.equal(target,await install(root,release,()=>assert.fail("unexpected second download")));
  for(const [binary,flag] of [["adb","version"],["scrcpy","--version"]]){
    const path=join(target,release.dir,"scrcpy",binary);
    const version=execFileSync(path,[flag],{timeout:15000,encoding:"utf8"});
    console.log(binary,version.split("\n").slice(0,2).join(" "));
  }
  writeFileSync(join(target,"unexpected"),"tamper fixture");
  await assert.rejects(install(root,release),/changed/);
  assert(removeOwned(home,true));
  console.log("PASS Linux bundle extraction, second run without download, two version commands, cached-file tamper refusal and uninstall. No phone or GUI.");
}finally{rmSync(home,{recursive:true,force:true});}
