// Feed a real encoded frame to the browser, without adb, sockets to a phone or camera input.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { PassThrough } from "node:stream";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { serveViewer } from "../../public/self-phone/1.0.0/setup.mjs";
const dir=process.env.ATL_EVIDENCE || ".verify/screens";
mkdirSync(dir,{recursive:true});
const h264=execFileSync("ffmpeg",["-loglevel","error","-f","lavfi","-i","testsrc2=size=360x720:rate=1",
  "-frames:v","1","-c:v","libx264","-tune","zerolatency","-pix_fmt","yuv420p","-f","h264","-"]);
const offset=h264.indexOf(Buffer.from([0,0,1,0x65]));
assert(offset>0);
function packet(flag,body) {
  const header=Buffer.alloc(12);header[0]=flag;header.writeUInt32BE(body.length,8);
  return Buffer.concat([header,body]);
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
try {
  for(const width of [393,1440]){
    const video=new PassThrough(),input=new PassThrough();
    const sent=[];
    input.on("data",bytes=>sent.push(bytes));
    const state={closed:false};
    const server=await serveViewer(video,input,()=>{state.closed=true;});
    const page=await browser.newPage({viewport:{width,height:width===393?852:960}});
    try{
      const attached=once(video,"resume");
      await page.goto(server.url);
      await attached;
      const data=Buffer.concat([packet(64,h264.subarray(0,offset)),packet(32,h264.subarray(offset))]);
      video.write(data.subarray(0,9)); video.write(data.subarray(9));
      await page.getByText("Live on this computer").waitFor({timeout:7500});
      assert(!page.url().includes("#"));
      await page.screenshot({path:dir+"/real-phone-viewer-test-pattern-"+width+".png"});
      await page.locator("canvas").click();
      await page.locator("#home").click();
      await page.locator("#back").click();
      for(let i=0;i<50&&sent.length<4;i++) await page.waitForTimeout(20);
      assert.deepEqual(sent.map(b=>b.length),[32,32,28,28]);
      await page.locator("#stop").click();
      await page.getByText(/^Stopped\./).waitFor();
      for(let i=0;i<50&&!state.closed;i++) await page.waitForTimeout(20);
      assert(state.closed);
      console.log("PASS",width,"real H.264 synthetic test pattern, fragmented headers, WebCodecs render, touch, Home, Back, stop and stream close");
    } finally {await page.close();server.stop();}
  }
} finally {await browser.close();}
