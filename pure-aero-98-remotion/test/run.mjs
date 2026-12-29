import {buildSync} from 'esbuild';import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire('/')('playwright');
const js=buildSync({entryPoints:['test/t.js'],bundle:true,write:false,format:'iife',define:{FONT:JSON.stringify('data:font/woff2;base64,'+fs.readFileSync('test/a.woff2','base64'))}}).outputFiles[0].text;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1000,height:1000}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,400)));
await p.setContent('<body style="margin:0"></body>');await p.addScriptTag({content:js});await p.evaluate(()=>window.go);
const V={a:[27,34,0,10,0],b:[34,60,-62,0,0],c:[27,30,0,62,0],d:[48,75,0,-55,0],e:[34.25,150,0,-35,0],f:[2,30,-75,12,0]};
for(const[k,v]of Object.entries(V)){if(process.argv[3]&&!process.argv[3].includes(k))continue;await p.evaluate(v=>view(...v),v);await p.screenshot({path:process.argv[2]+'/'+k+'.png'})}await b.close();
