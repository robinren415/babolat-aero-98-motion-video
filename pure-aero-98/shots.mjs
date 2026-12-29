// node shots.mjs outDir t1 t2 ...  -> still frames for checking
import {createRequire} from 'module';import path from 'path';const {chromium}=createRequire('/')('playwright');
const [dir,...ts]=process.argv.slice(2);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text().slice(0,300)));
await p.goto('file://'+path.resolve('index.html')+'?render');await p.evaluate(()=>window.ready);
const t0=Date.now();for(const t of ts){await p.evaluate(t=>window.seek(t),+t);await p.screenshot({path:`${dir}/f${(+t).toFixed(2).padStart(5,'0')}.jpg`,type:'jpeg',quality:88})}
console.log('ms/frame',(Date.now()-t0)/ts.length);await b.close();
