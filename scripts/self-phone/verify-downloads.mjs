// Optional independent proof. Point this at a local archive cache or a clean folder.
// Downloads are opt-in. Never launches a downloaded binary.
import { assets, hashFile, hashTree } from "../../public/self-phone/1.0.0/setup.mjs";
import { mkdtempSync, existsSync, rmSync, statSync, readFileSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const work=mkdtempSync(join(tmpdir(),"atl-verify-"));
const cache=process.env.ARCHIVES || work;
const commands=JSON.stringify(JSON.parse(readFileSync("app/(marketing)/real-phone/commands.json","utf8")));
function get(url,prefix=""){
  const file=join(cache,basename(url));
  if(existsSync(file)) return file;
  const alternate=join(cache,prefix+basename(url));
  if(existsSync(alternate)) return alternate;
  if(!process.argv.includes("--fetch")) throw new Error("Missing "+file+". Supply ARCHIVES or opt in to --fetch.");
  execFileSync("curl",["-q","--proto","=https","--proto-redir","=https","-fLsS","--max-time","400",url,"-o",file]);
  return file;
}
try {
  for(const [target,pin] of Object.entries(assets)){
    const archive=get(pin.url,target.startsWith("darwin")?"v5.1-":"v1.0.0-beta.10-");
    assert.equal(statSync(archive).size,pin.bytes);
    assert.equal(await hashFile(archive),pin.sha256);
    const dir=join(work,target);
    mkdirSync(dir);
    if(archive.endsWith("zip")) execFileSync("unzip",["-q",archive,"-d",dir]);
    else execFileSync("tar",["-xf",archive,"-C",dir]);
    assert.equal(await hashTree(dir),pin.tree);
    console.log("PASS release size, SHA-256, extracted files",target,pin.sha256);
    const type=target.replace("win32","win"),win=type==="win-x64";
    const name="node-v24.24.0-"+type;
    const dist=get("https://nodejs.org/dist/v24.24.0/"+name+(win?".zip":".tar.gz"));
    const sum=await hashFile(dist);
    assert(commands.includes(sum));
    const bin=execFileSync(win?"unzip":"tar",win?["-p",dist,name+"/node.exe"]:["-xOf",dist,name+"/bin/node"],{maxBuffer:200*1024*1024});
    const binHash=createHash("sha256").update(bin).digest("hex");
    assert(commands.includes(binHash));
    console.log("PASS Node package and executable SHA-256",target,sum,binHash);
  }
} finally {rmSync(work,{recursive:true,force:true});}
