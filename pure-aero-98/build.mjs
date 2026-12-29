import {buildSync} from 'esbuild';import fs from 'fs';
const js=buildSync({entryPoints:['src/film.js'],bundle:true,minify:true,write:false,format:'iife'}).outputFiles[0].text.replace(/<\/script/g,'<\\/script');
const font=fs.readFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2').toString('base64');
let h=fs.readFileSync('src/index.src.html','utf8');
h=h.replace('__FONT__',()=>font).replace('__JS__',()=>js);
fs.writeFileSync('index.html',h);console.log('index.html',(h.length/1e6).toFixed(2)+'MB');
