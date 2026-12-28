const ROOT=require('path').join(__dirname,'../../');require('fs').mkdirSync(ROOT+'shots',{recursive:true});
// node rv.js car|bike "x,y,z,tx,ty,tz,fov[,door]" ... : studio pictures of the vehicles, joined into /tmp/r.jpg
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const[,,K,...J]=process.argv,D=ROOT.slice(0,-1),MT={'.html':'text/html','.js':'text/javascript','.json':'application/json','.jpg':'image/jpeg'};
const s=http.createServer((q,r)=>{const f=D+q.url.split('?')[0];if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:960,height:620}});p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|ERR_|GL Driver|404/.test(m.text()))console.log(m.text().slice(0,1500))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
 await p.goto('http://localhost:'+s.address().port+'/tools/tests/rv.html?k='+K);await p.waitForFunction('window.ok',null,{timeout:30000}).catch(()=>console.log('no start'));let i=0;for(const j of J){const v=j.split(',').map(Number);const u=await p.evaluate(v=>{if(window.door)door(v[7]||0);const t=cam(v.slice(0,3),v.slice(3,6),v[6]);return[r.domElement.toDataURL('image/jpeg',.93),t]},v);if(!i)console.log('tris',u[1]);fs.writeFileSync(`${D}/shots/rv-${i++}.jpg`,Buffer.from(u[0].split(',')[1],'base64'))}await b.close();s.close();
 require('child_process').execSync(`python3 -c "
from PIL import Image
n=${J.length};c=2 if n>1 else 1;W=Image.new('RGB',(960*c,620*((n+c-1)//c)))
for i in range(n):W.paste(Image.open('${D}/shots/rv-%d.jpg'%i),(i%c*960,i//c*620))
W.save(ROOT+'shots/r.jpg',quality=92)"`);process.exit()});
