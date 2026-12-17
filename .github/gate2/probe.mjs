import puppeteer from "puppeteer-core";
import fs from "node:fs";
const apk=process.argv[2]||"", out="gate2-out";
fs.mkdirSync(out,{recursive:true});
const t0=Date.now(), stamp=()=>`${Math.round((Date.now()-t0)/1000)}s`;
const log=(...a)=>console.log(`[${stamp()}]`,...a);
const net=[];
const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||"/usr/bin/google-chrome",headless:"new",args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--enable-features=WebAssemblyJSPromiseIntegration","--window-size=1400,1000","--mute-audio"]});
const page=await browser.newPage();
await page.setViewport({width:1400,height:1000});
page.on("console",m=>log("console",m.type(),m.text().slice(0,300)));
page.on("pageerror",e=>log("pageerror",String(e).slice(0,300)));
page.on("request",r=>{net.push(`${r.method()} ${r.url()}`);});
page.on("requestfailed",r=>log("reqfail",r.url().slice(0,160),r.failure()?.errorText));
page.on("response",r=>{if(r.status()>=400)log("http",r.status(),r.url().slice(0,160));});
async function shot(name){await page.screenshot({path:`${out}/${name}.png`}).catch(e=>log("shot fail",name,e.message));const text=await page.evaluate(()=>document.body?.innerText?.slice(0,1500)||"").catch(()=> "");fs.writeFileSync(`${out}/${name}.txt`,text);log(name,"url",page.url(),"text:",text.replace(/\s+/g," ").slice(0,300));return text;}
await page.goto("http://127.0.0.1:8498/",{waitUntil:"domcontentloaded",timeout:120000});
await new Promise(r=>setTimeout(r,15000));
await shot("00-loaded");
const iso=await page.evaluate(()=>({coi:window.crossOriginIsolated,sab:typeof SharedArrayBuffer,sw:!!navigator.serviceWorker?.controller})).catch(e=>({err:e.message}));
log("isolation",JSON.stringify(iso));
const clicked=await page.evaluate(()=>{const els=[...document.querySelectorAll("button,[role=button],a")];const hit=els.find(e=>/^\s*start\b/i.test(e.innerText||""))||els.find(e=>/start/i.test(e.innerText||""));if(hit){hit.click();return(hit.innerText||"").trim().slice(0,80);}return "";});
log("clicked:",clicked||"(none - start=1 autostart?)");
await shot("01-after-start");
let booted=false;
for(let i=1;i<=40;i++){
  await new Promise(r=>setTimeout(r,60000));
  const text=await shot(`boot-${String(i).padStart(2,"0")}`);
  const canvas=await page.evaluate(()=>[...document.querySelectorAll("canvas")].map(c=>`${c.width}x${c.height}`)).catch(()=>[]);
  log("canvases:",canvas.join(",")||"none");
  if(canvas.some(c=>parseInt(c)>=720)&&i>=3){booted=true;break;}
  if(/could not|not supported|unsupported/i.test(text)&&i>5)break;
}
await shot("02-boot-final");log("booted candidate:",booted);
if(apk&&fs.existsSync(apk)){
  let uploaded=false;
  try{const[chooser]=await Promise.all([page.waitForFileChooser({timeout:30000}),page.evaluate(()=>{const el=[...document.querySelectorAll("button,[role=button]")].find(e=>/install apk/i.test(e.innerText||""));if(!el)throw new Error("Install APK not found");el.click();})]);await chooser.accept([apk]);uploaded=true;log("APK via chooser");}catch(e){log("chooser fail",e.message);}
  if(uploaded)for(let i=1;i<=6;i++){await new Promise(r=>setTimeout(r,60000));await shot(`apk-${String(i).padStart(2,"0")}`);}
}else log("no APK");
await shot("03-final");
fs.writeFileSync(`${out}/network.log`,net.join("\n")+"\n");
log("network total",net.length,"session hits",net.filter(u=>u.includes("/session")).length,"turnstile",net.filter(u=>/turnstile|challenges\.cloudflare/.test(u)).length,"wisp",net.filter(u=>u.includes("/wisp")).length);
await browser.close();log("probe done");
