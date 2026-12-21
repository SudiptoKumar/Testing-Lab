import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { readFileSync, mkdtempSync, writeFileSync, rmSync, statSync, existsSync, symlinkSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { tick } from "../../deploy/cloudflare-cron/worker.js";

const read = path => readFileSync(path, "utf8");
const yaml = read("scripts/own-pc/compose.yaml");
const get = name => read("public/own-pc/1.0.0/" + name);
const cmds = JSON.parse(read("app/(marketing)/own-pc/commands.json"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const env = {APP_ORIGIN:"https://apptestlab.vercel.app",CRON_SECRET:"fake-worker-secret"};

test("cron accepts only the configured origin and credential and rejects disabled, failure and redirects", async () => {
  let sent = 0;
  const ok = async (url, init) => {
    sent++;
    assert.equal(url,env.APP_ORIGIN+"/api/cron");
    assert.equal(init.redirect,"error");
    assert(init.signal);
    assert.equal(init.headers.authorization,"Bearer "+env.CRON_SECRET);
    return Response.json({ok:true});
  };
  assert.equal(await tick(env,ok),"completed");
  await assert.rejects(tick({...env,CRON_SECRET:""}, ok));
  await assert.rejects(tick({...env,APP_ORIGIN:"https://example.org"},ok));
  assert.equal(sent,1);
  assert.equal(await tick(env,async()=>new Response(null,{status:409})),"busy");
  await assert.rejects(tick(env,async()=>Response.json({ok:true,off:true})));
  for (const status of [302,401,503]) await assert.rejects(tick(env,async()=>new Response(null,{status})));
});

test("registry bytes match every unique Compose image reference on both native architectures", () => {
  const refs = new Set(yaml.match(/ghcr\.io\/holtdroid\/[^\s]+/g));
  assert.equal(refs.size,3);
  for (const ref of refs) {
    const [,name,digest]=ref.match(/^ghcr\.io\/holtdroid\/([\w-]+)@sha256:([a-f0-9]{64})$/);
    const bytes=readFileSync("scripts/own-pc/registry/"+name+".manifest");
    assert.equal(sha(bytes),digest);
    const p=JSON.parse(bytes).manifests.map(m=>m.platform.os+"/"+m.platform.architecture);
    assert(p.includes("linux/amd64")&&p.includes("linux/arm64"));
  }
  assert.deepEqual(yaml.match(/ports: .*/g),['ports: ["127.0.0.1:18808:8080"]']);
  assert.doesNotMatch(yaml,/mode: none|:main|:latest|5555|network_mode|holtdroid-sync/);
  for (const token of ["mode: password","password: env:HOLTDROID_PASSWORD","sessionKey: env:SESSION_KEY","imagePullPolicy: Never"]) assert(yaml.includes(token));
});

test("12 one-line commands use verified entry points and carry the identical Linux installer",()=>{
  execFileSync(process.execPath,["scripts/own-pc/release.mjs","--check"]);
  const linux=get("linux.sh");
  assert(linux.includes(yaml.trim()));
  for (const [os,entry] of Object.entries(cmds)) {
    const file=read("public"+entry.path);
    assert(file.includes(linux.trim()));
    assert.equal(sha(file),entry.sha);
    if(os==="windows") {
      assert(file.includes(sha(linux)));
      assert(file.includes("127.0.0.1,$port,,22"));
      assert(file.includes("127.0.0.1:18808:127.0.0.1:18808"));
      assert(file.includes("StrictHostKeyChecking=yes"));
      assert(file.includes("OracleSigned $installer"));
    } else {
      execFileSync("bash",["-n","public"+entry.path]);
      if (os==="macos") assert(file.includes('hostIP: "127.0.0.1"')&&file.includes("ignore: true")&&file.includes("mounts: []"));
    }
    assert.deepEqual(Object.keys(entry.commands),["start","status","stop","uninstall"]);
    for (const line of Object.values(entry.commands)) {
      assert(!/[\n\r]|\biex\b|ExecutionPolicy|curl[^|]*\|\s*(bash|sh)\b/i.test(line));
      assert(line.includes(entry.sha)&&line.includes("https://apptestlab.vercel.app"+entry.path));
      if(os!=="windows") execFileSync("bash",["-n","-c",line]);
    }
  }
});

// Only the OS boundary is substituted in a temporary copy. No host Docker, kernel or browser access.
function simulate(t) {
  const home = mkdtempSync(join(tmpdir(),"atl-linux-"));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  const base=join(home,".android-testing-lab-own-pc");
  const executable=(name,body)=>writeFileSync(join(home,name),"#!/bin/bash\n"+body+"\n",{mode:0o700});
  executable("docker", `echo "$*" >>"$HOME/calls"
case "$*" in
  *'compose version'*) echo 2.32.4;;
  *'version --format'*) echo 28.1.0;;
  *'image inspect --format'*) echo "\${!#}";;
  *' port api '*) echo "\${BIND:-127.0.0.1:18808}";;
  *'label=holtdroid.managed-by='*) echo "$SESSIONS";;
esac`);
  executable("curl",`case "\${!#}" in
  */healthz) echo 200;;
  */sessions) echo "\${STATUS:-401}";;
  */login) grep -qE '"password":"[a-f0-9]{32}"' && echo "\${LOGIN:-200}";;
esac`);
  executable("xdg-open",'echo "open $*" >>"$HOME/calls"');
  executable("modprobe","exit 1");
  executable("sudo",'echo "no elevation in tests" >&2; exit 9');
  executable("df",'echo "filesystem 1 2 90000000 3 /"');
  writeFileSync(join(home,"sock"),"");
  const script=get("linux.sh")
    .replace("export PATH=/usr/sbin","export PATH=$HOME:/usr/sbin")
    .replaceAll("/var/run/docker.sock","$HOME/sock")
    .replaceAll("-S $HOME/sock","-f $HOME/sock")
    .replace("binder_ready() {","binder_ready() { [[ ${BINDER:-yes} == yes ]]; return $?;")
    .replace(/awk '\/\^MemTotal:.*?\/proc\/meminfo/,"echo 16000000")
    .replace("</dev/tty","<<<REMOVE");
  executable("simulate",script);
  const run=(mode,opts={})=>spawnSync(join(home,"simulate"),[mode],{cwd:home,encoding:"utf8",env:{HOME:home,PATH:home+":/usr/bin:/bin",...opts}});
  return {run,base,home,calls:()=>read(join(home,"calls"))};
}

test("mock Linux install, resume, status, stop and uninstall preserve credentials and never log the secret",t=>{
  const {run,base,calls}=simulate(t);
  const first=run("start");
  assert.equal(first.status,0,first.stderr);
  const key=read(join(base,"credentials"));
  assert.equal(statSync(join(base,"credentials")).mode & 0o777,0o600);
  const password=key.split("HOLTDROID_PASSWORD=")[1].trim();
  assert(first.stdout.includes(password));
  assert(!read(join(base,"progress.log")).includes(password));
  assert(!calls().includes(password));
  assert.equal(run("start").status,0);
  assert.equal(read(join(base,"credentials")),key);
  assert.equal(run("status").status,0);
  assert.equal(run("stop").status,0);
  assert.notEqual(run("uninstall",{SESSIONS:"active"}).status,0);
  assert(existsSync(base));
  assert.equal(run("uninstall").status,0);
  assert(!existsSync(base));
  assert.equal(run("uninstall").status,0);
});
for (const [label,opts] of [["anonymous access",{STATUS:"200"}],["invalid password",{LOGIN:"403"}],["external binding",{BIND:"0.0.0.0:18808"}]]) {
  test("mock Linux refuses "+label+" and stops before opening",t=>{
    const {run,calls}=simulate(t);
    const result=run("start",opts);
    assert.notEqual(result.status,0);
    assert.match(calls(),/compose.yaml stop/);
    assert.doesNotMatch(calls(),/^open /m);
    assert.doesNotMatch(result.stdout,/local password \(keep private\)/);
  });
}
test("mock Linux refuses missing binder and an unowned directory",t=>{
  const {run,home,base}=simulate(t);
  assert.match(run("start",{BINDER:"no"}).stderr,/binder/);
  assert(!existsSync(join(home,"calls")));
  rmSync(base,{recursive:true});
  symlinkSync(home,base);
  assert.notEqual(run("uninstall").status,0);
  assert(existsSync(home));
});
