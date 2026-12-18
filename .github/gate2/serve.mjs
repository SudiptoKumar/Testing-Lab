// Static server mimicking Cloudflare Pages _headers for Gate2 CI proof.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2];
const types={".html":"text/html",".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",".wasm":"application/wasm",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml",".ico":"image/x-icon",".txt":"text/plain",".md":"text/markdown",".gz":"application/gzip",".bin":"application/octet-stream"};
const srv=http.createServer((req,res)=>{
  const u=new URL(req.url,"http://x"); let p=decodeURIComponent(u.pathname);
  console.log(req.method,p,req.headers.range||"");
  let f=path.join(root,p);
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,"index.html");
  const headers={"Cross-Origin-Opener-Policy":"same-origin","Cross-Origin-Embedder-Policy":"require-corp","Cross-Origin-Resource-Policy":"cross-origin","Access-Control-Allow-Origin":"*","Access-Control-Expose-Headers":"Content-Range, Content-Length, X-Wasmdroid"};
  if(!fs.existsSync(f)||!fs.statSync(f).isFile()){
    const nf=path.join(root,"404.html");
    res.writeHead(404,{...headers,"Content-Type":"text/html"});
    return res.end(fs.existsSync(nf)?fs.readFileSync(nf):"not found");
  }
  const size=fs.statSync(f).size;
  headers["Content-Type"]=types[path.extname(f)]||"application/octet-stream";
  headers["Accept-Ranges"]="bytes";
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.range||"");
  if(m&&(m[1]||m[2])){
    let s=m[1]?+m[1]:0, e=m[2]?+m[2]:size-1;
    if(s>e||s>=size){res.writeHead(416,{...headers,"Content-Range":`bytes */${size}`});return res.end();}
    e=Math.min(e,size-1);
    res.writeHead(206,{...headers,"Content-Range":`bytes ${s}-${e}/${size}`,"Content-Length":e-s+1});
    return fs.createReadStream(f,{start:s,end:e}).pipe(res);
  }
  res.writeHead(200,{...headers,"Content-Length":size});
  if(req.method==="HEAD")return res.end();
  fs.createReadStream(f).pipe(res);
});
srv.listen(8498,"127.0.0.1",()=>console.log("serving",root,"8498"));
