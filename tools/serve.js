// node tools/serve.js [port] : serves the game folder on your own computer
const http=require('http'),fs=require('fs'),path=require('path');
const D=path.join(__dirname,'../game'),port=+process.argv[2]||8000;
const MT={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.txt':'text/plain; charset=utf-8'};
http.createServer((q,r)=>{
  let u;try{u=decodeURIComponent(q.url.split('?')[0])}catch(e){r.writeHead(400);return r.end()}
  const f=path.join(D,u==='/'?'index.html':u);
  if(!f.startsWith(D+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end('Not found')}
  r.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(r);
}).listen(port,'127.0.0.1',()=>console.log('Wadi-e-Soon is running at http://localhost:'+port));
