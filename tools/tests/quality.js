const ROOT=require('path').join(__dirname,'../../');require('fs').mkdirSync(ROOT+'shots',{recursive:true});
// node quality.js DIR : the level a player picks must never change by itself, whatever the speed; the hint shows once, and both answers work
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const D=ROOT+(process.argv[2]||'game'),MT={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.json':'application/json'};
const s=http.createServer((q,r)=>{const f=D+(q.url==='/'?'/index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const c=await b.newContext({viewport:{width:480,height:270}}),p=await c.newPage();p.setDefaultTimeout(120000);
 p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,500)));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|fonts/.test(m.text()))console.log(m.text().slice(0,900))});await p.route(/fonts\.g/,r=>r.abort());
 const load=async()=>{await p.goto('http://localhost:'+s.address().port+'/');await p.waitForFunction(()=>!document.querySelector('#acts').hidden||/Could not/.test(document.querySelector('#loadt').textContent));},st=()=>p.evaluate(()=>({q:__g.O.q,sel:document.querySelector('#q').value,saved:JSON.parse(localStorage.getItem('wadi-e-soon-1-opt')||'{}').q,w:document.querySelector('#view').width,hint:!document.querySelector('#hint').hidden,ft:Math.round(__g.ft)}));
 await load();console.log('first visit',await st());await p.click('#how');await p.selectOption('#q','3');console.log('Ultra picked',await st());await p.click('#play');
 await p.waitForFunction(()=>!document.querySelector('#hint').hidden);console.log('hint',await st(),await p.innerText('#hint'));await p.screenshot({path:ROOT+'shots/hint.png'});
 await p.keyboard.press('n');await p.waitForTimeout(25000);console.log('kept, 25 s later',await st());
 await load();console.log('reloaded',await st());await p.click('#how');await p.selectOption('#q','2');await p.click('#play');await p.waitForFunction(()=>!document.querySelector('#hint').hidden);await p.waitForTimeout(24000);console.log('High, hint ignored',await st());
 await p.evaluate(()=>__g.suggest());await p.keyboard.press('y');await p.waitForTimeout(1500);console.log('accepted',await st());await b.close();s.close()});
