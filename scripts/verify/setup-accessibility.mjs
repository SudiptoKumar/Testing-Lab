// Optional audit. Set AXE_JS to an independently reviewed axe-core/axe.min.js.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { startWorld } from "./world.ts";
import { mkdirSync } from "node:fs";

assert(process.env.AXE_JS,"Set AXE_JS to an axe-core script.");
mkdirSync(".verify",{recursive:true});
delete process.env.LAB_OWN_PC_CACHYOS_PROOF_SHA256;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
let count=0;
try {
  for(const preview of ["0","1"]){
    process.env.LAB_OWN_PC_PREVIEW=preview;
    const env=await startWorld({name:"setup-gate-"+preview,skipBuild:true,fileOnly:true,log:()=>{}});
    try{
      const page=await browser.newPage({colorScheme:"light",reducedMotion:"reduce"});
      await page.route("**/*",r=>new URL(r.request().url()).origin===env.base?r.continue():r.abort());
      await page.goto(env.base+"/");
      assert.equal(await page.locator('a[href="/own-pc"]').count(),0);
      assert.equal(await page.locator("#ways-to-test h3").count(),3);
      if(preview==="0"){
        const res=await page.goto(env.base+"/own-pc");
        assert.equal(await page.getByRole("heading",{name:"Own PC",exact:true}).count(),0);
        assert.equal(await page.locator('[role="tab"]').count(),0);
        console.log("PASS default visibility, three home options, Own PC guide absent. HTTP",res.status());
      }else{
        await page.addInitScript({path:process.env.AXE_JS});
        for(const path of ["/own-pc","/real-phone"]){
          await page.goto(env.base+path);
          await page.getByRole("tab",{name:"Linux"}).waitFor();
          for (const width of [393,1440]) {
            await page.setViewportSize({width,height:width===393?852:960});
            for(const tab of ["Linux","macOS","Windows"]){
              await page.getByRole("tab",{name:tab}).click();
              await page.evaluate(()=>document.fonts.ready);
              const results=await page.evaluate(async()=>{
                const r=await window.axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});
                return {version:window.axe.version,violations:r.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])};
              });
              console.log("axe-core",results.version,path,width,tab,JSON.stringify(results.violations));
              count+=results.violations.length;
            }
          }
        }
      }
      await page.close();
    }finally{env.database.close();env.close();}
  }
}finally{await browser.close();}
assert.equal(count,0);
console.log("PASS no automated WCAG violations detected in these 12 states. Manual audit outstanding.");
