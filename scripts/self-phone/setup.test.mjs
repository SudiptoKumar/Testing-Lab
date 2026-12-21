import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, symlinkSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { PassThrough } from "node:stream";
import { createServer } from "node:http";
import { once } from "node:events";
import { assets, install, prepareSettings, openTab, mirrorPage, findPhone, control, address, safeEnvironment, managed, takeLock, removeOwned, serveViewer } from "../../public/self-phone/1.0.0/setup.mjs";

function tmp(t) {
  const home=mkdtempSync(join(tmpdir(),"phone-lab-"));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  return home;
}
const cmd=JSON.parse(readFileSync("app/(marketing)/real-phone/commands.json","utf8"));
test("nine commands and bootstrap scripts match the shipped installer",()=>{
  execFileSync(process.execPath,["scripts/self-phone/release.mjs","--check"]);
  assert.equal(Object.keys(assets).length,4);
  for (const [os,commands] of Object.entries(cmd.commands)) {
    assert.deepEqual(Object.keys(commands),["usb","wifi","uninstall"]);
    for(const line of Object.values(commands)) {
      assert(line.includes(cmd.sum)&&!line.match(/[\r\n]|\biex\b|ExecutionPolicy/));
      if(os!=="windows") execFileSync("bash",["-n","-c",line]);
    }
  }
});
test("only managed, idle, confirmed folders can be removed",t=>{
  const home=tmp(t),root=managed(home),unlock=takeLock(root);
  assert.throws(()=>takeLock(root),/session/);
  unlock();
  assert(!removeOwned(home,false));
  writeFileSync(join(root,"personal"),"test");
  assert.throws(()=>removeOwned(home,true),/Unexpected/);
  rmSync(join(root,"personal"));
  assert(removeOwned(home,true));
  symlinkSync(home,root);
  assert.throws(()=>managed(home),/linked/);
});
test("tampered downloads are rejected before extraction",async t=>{
  const root=managed(tmp(t));
  const pin={...assets["linux-x64"],bytes:4};
  await assert.rejects(install(root,pin,(_,file)=>writeFileSync(file,"evil")),/mismatch/);
  assert(!existsSync(join(root,"bundle-"+pin.sha256)));
});
test("USB authorization, offline and multiple device handling", async()=>{
  let attempt=0;
  const adb=([op])=>({ok:true,text:op==="devices"?"ABC123 "+(++attempt===1?"unauthorized":"device"):op==="-d"?"ABC123":"device"});
  assert.equal(await findPhone(adb,"usb",undefined,async()=>{},2),"ABC123");
  for (const [text,message] of [["ABC offline",/offline/],["ABC no permissions",/denied/],["ABC device\nXYZ device",/More than one/],["emulator-5554 device",/timed out/]]) {
    await assert.rejects(findPhone(()=>({ok:true,text}),"usb",undefined,undefined,1), message);
  }
});
test("wireless debugging limits the destination, separates pairing and never passes a code in arguments",async()=>{
  for(const entry of ["8.8.8.8:4501","127.0.0.1:4200","10.1.1.1:5555","192.168.0.1:42","192.168.0.1:65536","10.0.0.1:4222 ; ls"]) assert.throws(()=>address(entry));
  const target="192.168.1.10:41234";
  const prompts=["192.168.1.10:45211",target];
  let connected=false;
  const adb=(args,interactive)=>{
    if(args[0]==="pair"){assert(interactive);assert.equal(args.length,2);return {ok:true,text:"Successfully paired"};}
    if(args[0]==="connect"){connected=true;return {ok:true,text:"connected to "+target};}
    return {ok:true,text:args[0]==="-s"?"device":connected?target+" device":""};
  };
  assert.equal(await findPhone(adb,"wifi",async()=>prompts.shift(),async()=>{},1),target);
  await assert.rejects(findPhone(adb,"wifi",async()=>"NO"),/Stopped/);
});
test("fresh Paneless settings are private, profile preferences and environment stay isolated",t=>{
  const dir=tmp(t);
  assert.equal(prepareSettings(dir,33001),33001);
  const file=join(dir,"settings.json");
  assert.equal(JSON.parse(readFileSync(file,"utf8")).AutoUpdate,false);
  writeFileSync(file,"{}");
  assert.equal(prepareSettings(dir,33002),null);
  assert.equal(readFileSync(file,"utf8"),"{}");
  assert.deepEqual(safeEnvironment({ADB_SERVER_SOCKET:"remote",NODE_OPTIONS:"bad",SCRCPY_SERVER_PATH:"bad",PATH:"system"}),{PATH:"system"});
  assert.throws(()=>openTab("http://example.org:9011/"),/non-local/);
});
test("browser tab requires a recognizable mirror endpoint on loopback",async t=>{
  let page="other service";
  const server=createServer((_,res)=>{res.setHeader("content-security-policy","frame-ancestors 'none'");res.end(page);});
  server.listen(0,"127.0.0.1"); await once(server,"listening");
  t.after(()=>server.close());
  const port=server.address().port;
  await assert.rejects(mirrorPage(port,"device",()=>true,1),/Unexpected/);
  page="/ws/session?kind= VideoDecoder";
  assert.equal(await mirrorPage(port,"192.168.0.1:4321",()=>true,1),"http://127.0.0.1:"+port+"/mirror/192.168.0.1%3A4321");
});
test("viewer refuses foreign origins, missing capability and invalid motion or key packets",async t=>{
  const api=await serveViewer(new PassThrough(),new PassThrough(),()=>{});
  t.after(()=>api.stop());
  const u=new URL(api.url);
  assert.equal(u.hostname,"127.0.0.1");
  assert.equal((await fetch(u.origin+"/video")).status,403);
  assert.equal((await fetch(u.origin+"/input",{method:"POST",headers:{origin:"https://example.org","x-lab-session":u.hash.slice(1)}})).status,403);
  assert.equal(control({action:0,x:400,y:2,w:30,h:40}),null);
  assert.equal(control({key:99}),null);
  assert.equal(control({key:4}).length,28);
  assert.equal(control({action:1,x:20,y:2,w:30,h:40}).length,32);
});
