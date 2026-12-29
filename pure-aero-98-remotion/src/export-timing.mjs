// writes timing.json: the time map plus every collision the simulations produced, so the soundtrack hits exactly when the picture does
import {createRequire} from 'module';import fs from 'fs';import {fileURLToPath} from 'url';import path from 'path';
const V=process.argv[2]==='vertical'?'-vertical':'';const here=path.dirname(fileURLToPath(import.meta.url)),{buildSync}=createRequire(here+'/x.js')('esbuild');
const js=buildSync({stdin:{contents:"export {EVENTS,LANDS} from './film"+V+".js';export {monotone} from './physics.js';export * from './timing.js'",resolveDir:here},bundle:true,write:false,format:'esm',platform:'node'}).outputFiles[0].text;
const {EVENTS,LANDS,monotone,DUR,REAL,ANCHORS}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64')),f=monotone(ANCHORS),real=[],story=[];for(let i=0;i<=DUR*100;i++){real.push(i/100);story.push(f(i/100))}
for(let i=1;i<story.length;i++)if(story[i]<=story[i-1])throw Error('time map not monotone at '+real[i]);
fs.writeFileSync(here+`/timing${V}.json`,JSON.stringify({dur:DUR,moves:REAL.slice(1).map((r,i)=>(r[0]+REAL[i][1])/2),lands:LANDS,events:EVENTS,real,story}));
console.log('timing ok,',EVENTS.length,'collisions;',EVENTS.filter(e=>e.t<13).map(e=>`${e.k}@${e.t.toFixed(2)} v${e.v|0}`).join(' '));
