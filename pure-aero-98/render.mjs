// node render.mjs framesDir fps workers [from to]  -> numbered JPEG frames, resumable
import {createRequire} from 'module';import path from 'path';import fs from 'fs';const {chromium}=createRequire('/')('playwright');
const [dir,fps=60,wk=4,from=0,to=56*fps]=process.argv.slice(2).map((v,i)=>i?+v:v);fs.mkdirSync(dir,{recursive:true});
let next=from;const t0=Date.now();let done=0;
await Promise.all(Array.from({length:wk},async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});await p.goto('file://'+path.resolve('index.html')+'?render');await p.evaluate(()=>window.ready);
 while(next<to){const i=next++,f=`${dir}/${String(i).padStart(5,'0')}.jpg`;if(fs.existsSync(f))continue;await p.evaluate(t=>window.seek(t),i/fps);await p.screenshot({path:f+'.tmp',type:'jpeg',quality:96});fs.renameSync(f+'.tmp',f);if(++done%200==0)console.log(done,((Date.now()-t0)/done).toFixed(0)+'ms/frame')}
 await b.close()}));console.log('done',done,((Date.now()-t0)/done).toFixed(0)+'ms/frame');
