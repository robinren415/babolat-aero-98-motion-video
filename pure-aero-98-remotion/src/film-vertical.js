// 9:16 cut for Shorts: same timing and physics as film.js, every beat laid out again for a tall frame.
// Type stays inside y 150-1540, and left of x 890 below the middle, clear of the Shorts buttons and caption.
// One unbroken move. The racket, the ball and every word live in the same 3D space;
// draw(t) produces the exact frame for any time t (seconds).
import * as THREE from 'three';
import {buildRacket,CY,IA,IB,FLUO} from './racket.js';import {buildBall} from './ball.js';import {studioEnv} from './studio.js';
import {chase,zeta,impact,rock,monotone} from './physics.js';import {simulate,aim,drop,RNG} from './world.js';import {DUR,REAL,ANCHORS} from './timing.js';export {DUR};
const story=monotone(ANCHORS);
const D=Math.PI/180,CAM=120,W=1080,HT=1920,PX=1080/(2*CAM*Math.tan(15*D)),INK='#11181b';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),pr=(t,a,d)=>cl((t-a)/d),lerp=(a,b,f)=>a+(b-a)*f;
const out=x=>1-(1-x)**4,io=x=>x*x*x*(x*(6*x-15)+10),io3=x=>x<.5?4*x**3:1-(-2*x+2)**3/2;
/* ---- choreography: holds that never stop drifting, joined by quintic curves that match position AND speed */
// px py | x y scale | rx ry rz | spin (racket only, about its long axis) | shadow
const H=[
[0,2.1,   [0,1,5,-27,8.4,-74,-8,-6,0,0], [0,1,4,-29,7.9,-71,-3,-3,0,0]],
[3.35,4.9,[0,28,5,21,3.5,-42,4,46,0,0],     [0,29.5,3,20,3.35,-36,10,42,0,0]],
[6.2,8.3, [0,34.25,0,3,1.22,0,3,-40,26,.2], [0,34.25,0,3,1.27,0,-3,-36,-16,.2]],
[9.5,11.5,[0,CY,1,-19,1.60,0,7,0,0,.2],     [0,CY,1,-19,1.66,0,-6,0,0,.2]],
[12.7,14.3,[0,34.25,13,3,1.24,0,-3,0,-16,.2],[0,34.25,13,3,1.26,0,3,0,12,.2]],
[15.5,18.9,[0,CY,0,-13,1.80,-13,0,0,0,.2],  [0,CY,0,-13,1.88,9,0,0,0,.2]],
[20.1,22, [0,34.25,19,2,1.25,0,2,0,91,.2],  [0,34.25,19,2,1.27,0,-2,0,84,.2]],
[23.3,26, [-13,CY-.35,0,-20,7.4,0,66,-90,0,0],[-13,CY+.35,0,-18,7.8,4,55,-93,0,0]],
[27.3,30.9,[0,CY,3,-20,2.35,14,-50,13,0,.2],[0,CY,2,-20,2.45,9,-40,9,0,.2]],
[32.1,34.6,[0,CY,0,-14,1.34,0,-7,0,0,.2],   [0,CY,0,-14,1.38,0,6,0,0,.2]],
[35.8,39.4,[0,34.25,0,31.5,.86,0,-3,-90,64,.2],[0,34.25,0,31.5,.86,0,3,-90,54,.2]],
[40.7,46.7,[0,34.25,0,32.2,.69,0,3,-90,40,.12],[0,34.25,0,32.2,.69,0,-2,-90,-34,.12]],
[48,52,   [0,37,7,-33,1.32,0,6,-26,-34,.2], [0,37,6,-33,1.38,0,-3,-21,14,.2]]];
// the wished-for path: drifts joined by curves that match position and speed
const HR=H.map((h,i)=>[REAL[i][0],REAL[i][1],h[2],h[3]]);
function path(t){for(let i=0;i<HR.length;i++){const[a,b,p,q]=HR[i];if(t<=b||i===HR.length-1){if(t>=a||i===0)return p.map((v,j)=>lerp(v,q[j],(t-a)/(b-a)));
  const[a0,b0,p0,q0]=HR[i-1],T=a-b0,u=(t-b0)/T,u3=u*u*u,u4=u3*u,u5=u4*u,h0=1-10*u3+15*u4-6*u5,h1=u-6*u3+8*u4-3*u5,g1=-4*u3+7*u4-3*u5;
  return p.map((v,j)=>{const v0=(q0[j]-p0[j])/(b0-a0)*T,v1=(q[j]-p[j])/(b-a)*T;return q0[j]*h0+v0*h1+v*(1-h0)+v1*g1})}}}
// the racket itself has weight: position settles firmly, rotation carries through a little, spin the most
const POS={w:17,z:zeta(.01)},ROT={w:12.5,z:zeta(.05)},SPN={w:9.5,z:zeta(.12)};
export const pose=chase(path,-.5,DUR+.6,[POS,POS,POS,POS,POS,ROT,ROT,ROT,SPN,POS]);
const M=(s,o,spin)=>{const q=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s[5]*D,s[6]*D,s[7]*D,'ZXY'));o.makeTranslation(s[2],s[3],0).multiply(q).multiply(new THREE.Matrix4().makeScale(s[4],s[4],s[4]));if(spin)o.multiply(new THREE.Matrix4().makeRotationY(s[8]*D));return o.multiply(new THREE.Matrix4().makeTranslation(-s[0],-s[1],0))};
/* ---- three ball simulations, run once: a volley at the title, one hard shot at the fresh strings, a tumble at the end */
const bed=t=>M(pose(t),new THREE.Matrix4(),true);
const shot0=(tc,x,y,v,lead,g,scale)=>{const m=bed(tc),q=new THREE.Vector3(x,CY+y,0).applyMatrix4(m),n=new THREE.Vector3().setFromMatrixColumn(m,2).normalize();return aim(q.toArray(),v,tc,lead,3.3*scale,n.toArray(),g)};
export const SIMS=[
 simulate({t0:3,t1:5.6,scale:1.24,g:110,box:null,bed,balls:[shot0(3.75,3,4,[-78,30,-92],.55,110,1.24),shot0(4,-4,-3,[80,34,-88],.55,110,1.24),shot0(4.25,2,-7,[-74,46,-96],.55,110,1.24),shot0(4.5,-2,6,[78,24,-100],.55,110,1.24)]}),
 simulate({t0:9.8,t1:12,scale:1.85,g:110,box:null,bed,balls:[shot0(10.75,.5,1,[-72,40,-120],.5,110,1.85)]}),
 (()=>{const q=RNG(11),balls=[];for(let i=0;i<34;i++)balls.push({t:30.95+i*.042,p:[-25+q()*50,66+q()*6,-11+q()*17],v:[-12+q()*24,-45-q()*30,-4+q()*8],w:[q()*8-4,q()*8-4,q()*8-4]});return simulate({t0:30.9,t1:DUR+.1,scale:1.32,g:290,box:{x:31.5,y:-56.4,z0:-12,z1:9.5},bed,balls})})()];
export const EVENTS=SIMS.flatMap(s=>s.events).sort((a,b)=>a.t-b.t);
// a struck racket recoils: each string hit gives it a push that rings out
const HITS=EVENTS.filter(e=>e.k==='string'&&e.v>30);
const recoil=t=>{let a=0;for(const h of HITS){const u=t-h.t;if(u>0&&u<1.2)a+=-h.v*.022*Math.exp(-5.5*u)*Math.sin(15*u)}return a};
const DROPS=[[6,'22',11.875],[6,'23',12],[6,'21',12.125],[10,'295',23.25],[10,'315',23.375],[10,'305',23.5]];export const LANDS=DROPS.map(d=>d[2]);
/* ---- light changes sweep softly across the backdrop in step with the moves */
const C={steel:['#c3d0d3','#8398a0'],fluo:['#d6ff4a','#b2e010'],mist:['#f3f6f4','#ccd6d5']},BG=[[-9,'steel',0],[2.75,'fluo',90],[8.9,'mist',0],[14.9,'steel',35],[19.5,'mist',180],[22.65,'fluo',0],[26.65,'steel',180],[31.5,'mist',0],[35.2,'fluo',90],[40.05,'mist',180],[47.35,'fluo',0]];
export function createFilm(canvas){
 const ren=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(1.5);ren.setSize(W,HT,false);ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.VSMShadowMap;ren.autoClear=false;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(2*Math.atan(HT/2/PX/CAM)/D,W/HT,2,1400);cam.position.z=CAM;scene.environment=studioEnv(ren);
 const l=new THREE.DirectionalLight('#fff',1.5);l.position.set(-34,52,95);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-52,right:52,top:78,bottom:-78,near:10,far:260});l.shadow.radius=3.5;l.shadow.blurSamples=8;l.shadow.bias=-.0008;l.shadow.normalBias=.06;scene.add(l);
 const shm=new THREE.ShadowMaterial({color:'#101a1e',opacity:.2,depthWrite:false}),pl=new THREE.Mesh(new THREE.PlaneGeometry(400,300),shm);pl.position.z=-27;pl.receiveShadow=true;pl.renderOrder=-5;scene.add(pl);
 const bgs=new THREE.Scene(),bgc=new THREE.Camera(),bu={};for(const k of['a0','a1','b0','b1'])bu[k]={value:new THREE.Color()};bu.p={value:0};bu.d={value:new THREE.Vector2(1,0)};
 bgs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:bu,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform vec3 a0,a1,b0,b1;uniform float p;uniform vec2 d;void main(){float r=smoothstep(.15,1.75,length((u-vec2(-.1,.25))*vec2(1.25,1.)));float s=dot(u,d)/(abs(d.x)+abs(d.y));float m=smoothstep(0.,1.,(p*3.5-1.75-s)/1.5+.5);
  vec3 c=mix(mix(a0,a1,r),mix(b0,b1,r),m);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(c+(n-.5)/200.,1.);}`})));
 const rk=buildRacket();rk.group.matrixAutoUpdate=false;scene.add(rk.group);const ball=buildBall();scene.add(ball.holder);
 const small=new THREE.SphereGeometry(3.3,48,32),pool=Array.from({length:Math.max(...SIMS.map(q=>q.n))},()=>{const m=new THREE.Mesh(small,ball.mesh.material);m.castShadow=m.receiveShadow=true;m.visible=false;scene.add(m);return m});
 // soft contact shadow under each ball near the ground
 const bc=document.createElement('canvas');bc.width=bc.height=128;{const x=bc.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(16,26,30,.62)');g.addColorStop(.45,'rgba(16,26,30,.3)');g.addColorStop(1,'rgba(16,26,30,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}
 const bt=new THREE.CanvasTexture(bc),blob=pool.map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(13,13),new THREE.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false,toneMapped:false}));m.rotation.x=-Math.PI/2;m.renderOrder=-4;m.visible=false;scene.add(m);return m});ball.holder.matrixAutoUpdate=true;
 /* ---- spatial type */
 const groups=H.map((h,i)=>{const g=new THREE.Group();g.matrixAutoUpdate=false;const mid=pose((REAL[i][0]+Math.min(REAL[i][1],DUR))/2);g.userData.inv=M(mid,new THREE.Matrix4()).invert();scene.add(g);return g});
 const items=[],vsh='varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const fsh=`varying vec2 u;uniform sampler2D m;uniform float a,z,w;float e(float x){x=clamp(x,0.,1.);return 1.-exp(-6.2*x)*(cos(5.4*x)+1.148*sin(5.4*x))*(1.-x*x*x*x);}void main(){float i=1.-e(a*(1.+w)-u.x*w),o=clamp(z*(1.+w)-u.x*w,0.,1.);o=o*o*o;vec2 q=vec2(u.x,u.y+i*1.05-o*1.05);if(q.y>1.||q.y<0.)discard;vec4 c=texture2D(m,q);if(c.a<.004)discard;gl_FragColor=vec4(c.rgb/c.a,c.a*(1.-clamp(i,0.,1.)*clamp(i,0.,1.))*(1.-o));}`;
 function type(b,s,o){// x,y = pixels at the hold; z = depth, positive is nearer the lens
  const R=2,z=o.z??0,k=(CAM-z)/CAM,c=document.createElement('canvas'),x=c.getContext('2d'),fs=o.size*R,lines=(o.max??s).split('\n');
  const font=()=>{x.font=`${o.w??500} ${fs}px Archivo`;x.fontStretch=(o.wide||o.semi)?'semi-expanded':'normal';x.letterSpacing=(o.size>90?-.035:-.006)*fs+'px'};font();const Wd=Math.ceil(Math.max(...lines.map(q=>x.measureText(q).width))+fs*.12),L=1.12*fs,Hh=Math.ceil(L*lines.length+fs*.16);c.width=Wd;c.height=Hh;if(!o.r&&o.x+Wd/R>1050||o.r&&o.x-Wd/R<30)console.error('WIDE',s,o.x+Wd/R);
  const tx=new THREE.CanvasTexture(c);tx.anisotropy=16;tx.premultiplyAlpha=true;const paint=q=>{font();x.clearRect(0,0,Wd,Hh);x.fillStyle=o.col??INK;x.textBaseline='alphabetic';x.textAlign=o.r?'right':'left';q.split('\n').forEach((y,i)=>x.fillText(y,o.r?Wd-fs*.06:fs*.03,fs*.94+i*L));tx.needsUpdate=true};paint(s);
  const mt=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,vertexShader:vsh,fragmentShader:fsh,uniforms:{m:{value:tx},a:{value:0},z:{value:0},w:{value:o.wave??.35}}});
  const pw=Wd/R/PX*k,ph=Hh/R/PX*k,m=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),mt),X=(o.x-W/2)/PX*k,Yy=(HT/2-o.y)/PX*k;m.position.set(o.r?X-pw/2:X+pw/2,Yy-ph/2,z);m.renderOrder=o.ord??(z<0?1:5);
  m.userData.y=m.position.y;groups[b].add(m);const dp=DROPS.find(q=>q[0]===b&&q[1]===s),it={m,mt,land:dp?.[2],a:o.a,b:o.b??H[b][1]+.02,d:o.d??.8,cur:s,set(q){if(q!==it.cur){it.cur=q;paint(q)}}};items.push(it);return it}
 const bar=(b,x0,y0,x1,y1,a,o={})=>{const z=o.z??0,k=(CAM-z)/CAM,w=Math.max(Math.abs(x1-x0),.01)/PX*k,h=Math.max(Math.abs(y1-y0),.01)/PX*k,g=new THREE.PlaneGeometry(w,h);o.v?g.translate(0,-h/2,0):g.translate(w/2,0,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:INK,transparent:true,opacity:o.op??1,side:2,depthWrite:false,toneMapped:false}));o.v?m.position.set(((x0+x1)/2-W/2)/PX*k,(HT/2-y0)/PX*k,z):m.position.set((x0-W/2)/PX*k,(HT/2-(y0+y1)/2)/PX*k,z);m.renderOrder=o.ord??2;groups[b].add(m);const it={bar:m,v:o.v,a,b:o.b??H[b][1]+.02,op:o.op??1,d:o.d??.9};items.push(it);return it};
 const REST=(()=>{let a=22,b=26;for(let i=0;i<40;i++){const m=(a+b)/2;story(m)<37.75?a=m:b=m}return a})();
 const X={w:850,wide:1},n={};
 type(0,'Spin,',{x:70,y:130,size:345,...X,a:.05,b:2.25,z:14,d:.9});
 type(1,'under\ncontrol.',{x:70,y:1010,size:205,...X,a:3.0,z:14});
 type(2,'Pure\nAero\n98',{x:60,y:150,size:352,...X,a:5.75,z:-25,d:1});type(2,'Babolat, Gen9 2026',{x:330,y:1380,size:52,w:700,semi:1,a:6.5,z:12});
 n.head=type(3,'0',{max:'98',x:70,y:150,size:440,...X,a:9.05,z:8});type(3,'in²',{x:720,y:190,size:120,w:700,a:9.3,z:8});type(3,'head size, 630 cm²',{x:80,y:612,size:60,a:9.5,z:14});
 type(4,'27 in',{x:130,y:1130,size:180,...X,a:12.3,z:8});type(4,'long, 685 mm',{x:138,y:1330,size:58,a:12.5,z:12});
 n.m=type(5,'1',{max:'16',x:70,y:150,size:230,...X,a:15.15,z:8});type(5,'mains',{x:78,y:398,size:56,a:15.4,z:12});n.c=type(5,'1',{max:'20',x:1010,y:150,size:230,...X,r:1,a:16.3,z:8});type(5,'crosses',{x:1004,y:398,size:56,r:1,a:16.5,z:12});
 type(5,'Tension 46–55 lb, 21–25 kg',{x:78,y:500,size:46,w:700,a:17.4,z:12});
 ['21','23','22'].forEach((s,i)=>type(6,s,{x:70,y:170+i*395,size:380,...X,a:19.65+i*.16,z:8}));type(6,'mm beam width',{x:80,y:1400,size:60,a:20.2,z:12});
 type(7,'Aeromodular 4',{x:64,y:160,size:116,w:800,wide:1,a:22.95,z:14});type(7,'≈6%',{x:64,y:310,size:230,...X,a:23.3,z:14});type(7,'less drag,\nby Babolat’s own figure',{x:72,y:570,size:52,a:23.6,z:14});
 type(8,'FSI Spin',{x:64,y:160,size:176,...X,a:27,b:29.05,z:14});type(8,'Open string pattern,\nbuilt for maximum spin',{x:72,y:362,size:56,a:27.2,b:29.1,z:14});
 type(8,'Woofer',{x:64,y:160,size:176,...X,a:29.2,z:14});type(8,'Keeps the ball on\nthe strings for longer',{x:72,y:362,size:56,a:29.4,z:14});
 type(9,'NF²-Tech 2.0',{x:64,y:170,size:126,w:830,wide:1,a:31.75,z:12});type(9,'Flax fibres at 3 and 9 o’clock\nfilter out vibration',{x:70,y:334,size:56,a:32,z:12});
 n.w=type(10,'305',{x:70,y:675,size:200,...X,a:35.4,z:8});type(10,'g',{x:510,y:767,size:92,w:700,a:36.5,z:8});n.b=type(10,'315',{x:70,y:935,size:200,...X,a:35.55,z:8});type(10,'mm',{x:510,y:1027,size:92,w:700,a:36.3,z:8});n.s=type(10,'295',{x:70,y:1195,size:200,...X,a:35.7,z:8});
 type(10,'weight',{x:78,y:885,size:46,a:35.7,z:10});type(10,'balance from butt',{x:78,y:1145,size:46,a:35.85,z:10});type(10,'swingweight',{x:78,y:1405,size:46,a:36,z:10});type(10,'Unstrung',{x:70,y:130,size:62,w:760,semi:1,a:35.6,b:37.6,z:10});type(10,'Strung, 6 points head light',{x:70,y:130,size:62,w:760,semi:1,a:37.7,z:10});
 type(11,'Babolat Pure Aero 98',{x:64,y:138,size:80,w:830,wide:1,a:40.3,z:6});
 [['Head size','98 in², 630 cm²'],['Length','27 in, 685 mm'],['Weight, unstrung','305 g ±7'],['Weight, strung','323 g, 11.4 oz'],['Balance, unstrung','315 mm ±7'],['Balance, strung','6 pts head light'],['Swingweight, unstrung','295'],['Swingweight, strung','322'],
 ['String pattern','16 × 20'],['Tension','46–55 lb, 21–25 kg'],['Beam','21 / 23 / 22 mm'],['Stiffness','71 RA, 66 RA strung'],['Composition','Graphite'],['Grip','Syntec Pro'],['Power level','Low to medium'],['Colour','Grey / Yellow']].forEach(([p,q],i)=>{const x=70,y=600+i*51,a=40.55+i*.06;type(11,p,{x,y,size:35,a,z:6,wave:.2});type(11,q,{x:884,y,size:35,w:700,r:1,a:a+.08,z:6,wave:.2});bar(11,x,y+46,880,y+48.5,a+.1,{z:6,op:.3})});
 type(11,'Aeromodular 4, FSI Spin,\nWoofer, NF²-Tech 2.0',{x:70,y:1426,size:38,w:760,semi:1,a:41.7,z:6});type(11,'Unstrung figures: Babolat. Strung figures,\ncolour and power level: Tennis Warehouse.',{x:70,y:1520,size:26,a:41.9,z:6,wave:.15});
 type(12,'Babolat',{x:72,y:150,size:62,w:700,semi:1,a:47.6,b:99,z:12});type(12,'Pure\nAero 98',{x:64,y:225,size:222,...X,a:47.75,b:99,z:10,d:1});type(12,'Spin, under control.',{x:72,y:745,size:68,a:48.3,b:99,z:12});
 // length rule, balance rule and fulcrum
 const at=(b,ly)=>{const s=pose((REAL[b][0]+REAL[b][1])/2);return W/2+(ly-s[1])*s[4]*PX+s[2]*PX},atY=(b,ly)=>{const s=pose((REAL[b][0]+REAL[b][1])/2);return HT/2-((ly-s[1])*s[4]+s[3])*PX},L0=atY(4,0),L1=atY(4,68.5);bar(4,68,L1,72,L0,12.35,{z:0,v:1});bar(4,46,L1,94,L1+4,12.3,{d:.3});bar(4,46,L0-4,94,L0,12.95,{d:.2});
 const q0=at(10,0);n.rule=bar(10,q0,590,q0+31.5*.86*PX,594,35.55,{z:0});bar(10,q0,568,q0+4,616,35.5,{d:.3});
 const tri=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0,0],[2.9,-4.9],[-2.9,-4.9]].map(p=>new THREE.Vector2(...p)))),new THREE.MeshBasicMaterial({color:INK,transparent:true,side:2}));groups[10].add(tri);
 // head area, swept in the plane of the strings
 const fill=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:FLUO,transparent:true,opacity:.85,side:2,depthWrite:false}));rk.group.add(fill);fill.position.set(0,CY,-.35);fill.scale.set(IA,IB,1);
 // air: ideal flow past the frame's own section, at eight heights along the hoop
 const airU={t:{value:0},o:{value:0}},airM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:airU,vertexShader:'varying vec2 u;attribute float ph;varying float f;void main(){u=uv;f=ph;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;varying float f;uniform float t,o;void main(){float x=fract(u.x*1.6-t*.9+f);float d=smoothstep(0.,.55,x)*smoothstep(1.,.93,x);gl_FragColor=vec4(.05,.09,.1,d*o*smoothstep(0.,.12,u.x)*smoothstep(1.,.85,u.x));}'}),air=new THREE.Group();rk.group.add(air);
 {const Rr=1,cc=.56,sc=1.32/(Rr+cc*cc);let q=0;for(let j=0;j<5;j++){const y=CY-1.9+j*.95,cx=(IA+.62)*Math.sqrt(1-((y-CY)/(IB+.62))**2);for(const psi of[-.95,-.55,-.22,.22,.55,.95]){const p=[];for(let i=0;i<=90;i++){const Z=-5+10*i/90;let lo=Math.sqrt(Math.max(0,1-Z*Z)),hi=9;for(let k=0;k<30;k++){const m=(lo+hi)/2;m*(1-1/(Z*Z+m*m+1e-9))>Math.abs(psi)?hi=m:lo=m}const h=(lo+hi)/2,r2=Z*Z+h*h;p.push(new THREE.Vector3(-cx-Math.sign(psi)*(h*(1-cc*cc/r2)*sc+.12),y,-Z*(1+cc*cc/r2)*sc))}
  const G=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),120,.022,6);q=(q*.618+.37)%1;G.setAttribute('ph',new THREE.BufferAttribute(new Float32Array(G.attributes.position.count).fill(q),1));const m=new THREE.Mesh(G,airM);m.renderOrder=3;air.add(m)}}}
 // vibration: two ribbons leaving the flax inserts
 const NW=360,rib=[1,-1].map(s=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((NW+1)*6),3));const ix=[];for(let i=0;i<NW;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}g.setIndex(ix);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:INK,side:2,transparent:true,depthWrite:false}));m.frustumCulled=false;rk.group.add(m);return{m,s}});
 function wave(t){const o=pr(t,32.2,.5)*(1-pr(t,34.5,.35)),p=io(pr(t,32.2,1));for(const{m,s}of rib){m.visible=o>0;if(!o)continue;m.material.opacity=o;const len=s>0?11:9,q=m.geometry.attributes.position,f=u=>3.3*Math.exp(-u*(s>0?3.6:.6))*Math.min(1,u*len*.7)*Math.sin(u*len*3.4-t*12);for(let i=0;i<=NW;i++){const u=i/NW*p,x=IA+1.7+u*len,y=f(u),dy=(f(u+.001)-y)/(.001*len),k=.09/Math.hypot(1,dy);q.setXYZ(i*2,s*(x-dy*k),CY+y+k,0);q.setXYZ(i*2+1,s*(x+dy*k),CY+y-k,0)}q.needsUpdate=true}}
 /* ---- ball */
 // one ball, two contacts, slowed ~200x: in, hop off the strings, back down at the speed it left, out. The strings grip
 // the felt on each contact, so topspin only ever changes while ball and strings touch.
 const A0=28,TA=.98,B0=29.5,TB=1.32,VA=8.2,VB=VA*.8,hop=B0-A0-TA,hitA=impact({v0:VA,T:TA,e:.8}),hitB=impact({v0:VB,T:TB,e:.8}),RATE=[[26,1.2],[A0,1.2],[A0+TA,6.5],[B0,6.5],[B0+TB,12],[33,12]];
 const v=new THREE.Vector3(),qa=new THREE.Quaternion(),e0=new THREE.Quaternion().setFromEuler(new THREE.Euler(.5,.4,.9)),t1=new THREE.Vector3(),sv=new THREE.Vector3(),ma=new THREE.Matrix4();
 const turn=t=>{let a=0;for(let i=0;i<RATE.length-1;i++){const[p,x]=RATE[i],[q,y]=RATE[i+1],u=Math.min(t,q)-p;if(u<=0)break;a+=x*u+(y-x)*u*u/(2*(q-p))}return a};
 function doBall(t,s){const h=ball.holder;h.visible=false;let dent=0;if(t>26.3&&t<32.6){const u=t-A0-TA;let gap,air=0;
   if(t<A0){gap=hitA(t-A0).gap;air=A0-t}else if(u<0)gap=0;else if(t<B0)gap=VB*u*(1-u/hop);else{gap=hitB(t-B0).gap;air=Math.max(0,t-B0-TB)}
   dent=(t<A0?0:hitA(t-A0).dent)+(t<B0?0:hitB(t-B0).dent);const push=u<0?Math.max(0,dent):Math.max(0,t<B0?0:hitB(t-B0).dent);
   if(gap<26){h.visible=true;ma.decompose(t1,qa,sv);v.set(0,0,1).applyQuaternion(qa);h.quaternion.copy(qa);const sq=push*.075;
    h.position.copy(t1.set(0,CY,0).applyMatrix4(ma)).addScaledVector(v,(3.3+gap-push*.94)*s[4]);h.position.y-=2.4*air*air*s[4]*.55;h.scale.set(s[4]*(1+sq*.5),s[4]*(1+sq*.5),s[4]*(1-sq));ball.mesh.quaternion.setFromAxisAngle(t1.set(1,0,0),-turn(t)).multiply(e0)}}
  rk.U.dent.value.set(0,CY,dent,4.4)}
 function strings(t){for(let i=0;i<16;i++){let f=1;if(t>14.2&&t<20)f=t<15.1?1-io3(pr(t,14.25+i*.012,.5)):out(pr(t,15.2+i*.075,.6));if(t>34.6&&t<40)f=t<36.4?1-io3(pr(t,34.7+i*.015,.6)):out(pr(t,37.5+i*.03,.6));rk.setMain(i,f)}
  for(let i=0;i<20;i++){let f=1;if(t>14.2&&t<20)f=t<15.1?1-io3(pr(t,14.25+i*.01,.5)):out(pr(t,16.4+i*.06,.6));if(t>34.6&&t<40)f=t<36.4?1-io3(pr(t,34.7+i*.012,.6)):out(pr(t,37.7+i*.025,.6));rk.setCross(i,f)}}
 const Tz=new THREE.Matrix4(),Rz=new THREE.Matrix4();
 function setup(real){const s=pose(real),t=story(real);s[5]+=recoil(real);
  // on the fulcrum the bare frame rocks and settles; stringing adds weight to the head, so it tips and finds a new balance
  const g0=io3(pr(t,37.6,.9)),py=lerp(31.5,32.5,g0),live=io(pr(t,35.3,.5))*(1-io(pr(t,39.2,.6))),phi=live*(rock(real-23.0,5.5*D,0)+rock(real-REST,0,-.42));
  const own=phi?Tz.makeTranslation(0,py,0).multiply(Rz.makeRotationZ(phi)).multiply(new THREE.Matrix4().makeTranslation(0,-py,0)):null;
  if(own){const base0=M(s,new THREE.Matrix4());ma.copy(base0).multiply(own).multiply(new THREE.Matrix4().makeRotationY(s[8]*D))}else M(s,ma,true);rk.group.matrix.copy(ma);const base=M(s,new THREE.Matrix4());groups.forEach((g,i)=>{const on=real>REAL[i][0]-1&&real<REAL[i][1]+.8;g.visible=on;if(on)g.matrix.multiplyMatrices(base,g.userData.inv)});
  for(const q of items){if(q.bar){const p=io(pr(t,q.a,q.d));q.bar.visible=p>0&&t<q.b+.4;q.bar.scale[q.v?'y':'x']=Math.max(.0001,p);q.bar.material.opacity=q.op*(1-pr(t,q.b,.3))}else{q.m.visible=t>q.a&&t<q.b+.6;q.mt.uniforms.a.value=pr(t,q.a,q.d);if(q.land){const u=real-q.land,h=drop(u,96,.42,.3);q.m.visible=u>-.42&&t<q.b+.6;q.mt.uniforms.a.value=1;q.m.position.y=q.m.userData.y+h;q.m.rotation.z=(q.land*8%2<1?1:-1)*.11*Math.min(1,h/7)}q.mt.uniforms.z.value=pr(t,q.b,.55)}}
  n.head.set(String(Math.round(98*out(pr(t,9.1,1.3)))));let m=0,c=0;for(let i=0;i<16;i++)if(t>15.25+i*.075)m++;for(let i=0;i<20;i++)if(t>16.45+i*.06)c++;n.m.set(String(Math.max(1,m)));n.c.set(String(Math.max(1,c)));
  const g=io3(pr(t,37.6,.9));n.w.set(String(Math.round(lerp(305,323,g))));n.b.set(String(Math.round(lerp(315,325,g))));n.s.set(String(Math.round(lerp(295,322,g))));n.rule.bar.scale.x*=lerp(1,32.5/31.5,g);
  const tp=out(pr(t,35.5,.8)),tz=pr(t,39.3,.4)**3;tri.visible=t>35.4&&t<39.8;tri.position.set((at(10,lerp(31.5,32.5,g))-W/2)/PX,(HT/2-542)/PX-(1-tp)*80-tz*90,0);
  const fp=io3(pr(t,9.1,1.25)),fo=1-pr(t,11.35,.45);fill.visible=fp>0&&fo>0;if(fill.visible){fill.geometry.dispose();fill.geometry=new THREE.CircleGeometry(1,Math.max(3,Math.round(140*fp)),Math.PI/2-fp*Math.PI*2,fp*Math.PI*2);fill.material.opacity=.85*fo}
  airU.t.value=t;airU.o.value=io(pr(t,23,.7))*(1-pr(t,25.9,.5));air.visible=airU.o.value>0;wave(t);const fx=io(pr(t,32,.6))*(1-pr(t,34.5,.4));rk.flax.forEach(m=>m.visible=fx>.01);rk.flaxMat.opacity=fx;
  strings(t);doBall(t,s);pool.forEach(m=>m.visible=false);for(const q of SIMS)if(real>=q.t0&&real<=q.t1){for(let i=0;i<q.n;i++)q.place(real,i,pool[i]);const k=q.dent(real);rk.U.dent.value.set(k[0],k[1],k[2],4.4)}blob.forEach((m,i)=>{const b=pool[i],h=b.position.y+56.4-4.36;m.visible=real>30.9&&b.visible&&h<16;if(m.visible){m.position.set(b.position.x,-56.3,b.position.z);m.scale.setScalar(1+Math.max(0,h)*.05);m.material.opacity=(1-cl(h/16))**2}});shm.opacity=cl(s[9]);pl.visible=shm.opacity>.004;
  let i=BG.length-1;while(i>0&&t<BG[i][0]-.6)i--;const A=C[BG[Math.max(0,i-1)][1]],B=C[BG[i][1]];const hx=(u,h)=>u.value.setStyle(h,THREE.LinearSRGBColorSpace);hx(bu.a0,A[0]);hx(bu.a1,A[1]);hx(bu.b0,B[0]);hx(bu.b1,B[1]);bu.p.value=i?io(pr(t,BG[i][0]-.6,1.3)):1;bu.d.value.set(Math.cos(BG[i][2]*D),Math.sin(BG[i][2]*D))}
 const shot=t=>{setup(t);ren.clear();ren.render(bgs,bgc);ren.clearDepth();ren.render(scene,cam)};
 // shutter: more sub-frames the faster things travel across the screen
 const probe=[[0,0],[-12,CY],[12,CY],[0,68.5]],scr=(t)=>{const m=M(pose(t),new THREE.Matrix4(),true);return probe.map(([x,y])=>{v.set(x,y,0).applyMatrix4(m);const k=CAM/Math.max(20,CAM-v.z);return[v.x*k*PX,v.y*k*PX]})};
 const SH=.9/60,pa=new THREE.Object3D();
 return{samples(t){if(t+SH>DUR)return 1;const a=scr(t),b=scr(t+SH);let d=0;a.forEach((p,i)=>{if(Math.abs(p[0])<1100&&Math.abs(p[1])<1500)d=Math.max(d,Math.hypot(p[0]-b[i][0],p[1]-b[i][1]))});const u=story(t);if((u>27.3&&u<28)||(u>28.95&&u<29.5)||(u>30.8&&u<31.6))d=Math.max(d,18);for(const l of LANDS)if(t>l-.42&&t<l+.02)d=Math.max(d,34*pr(t,l-.42,.42));for(const q of SIMS)if(t>=q.t0&&t<q.t1-.02)for(let i=0;i<q.n;i++)if(q.place(t,i,pa)){const k=CAM/Math.max(15,CAM-pa.position.z),x=pa.position.x*k,y=pa.position.y*k;q.place(t+SH,i,pa);const k2=CAM/Math.max(15,CAM-pa.position.z);if(Math.abs(x)<45&&Math.abs(y)<75)d=Math.max(d,Math.hypot(pa.position.x*k2-x,pa.position.y*k2-y)*PX)}return Math.round(cl(d/5,1,9))},
  draw(t){const N=this.samples(t),want=N>3?1:1.5;if(ren.getPixelRatio()!==want){ren.setPixelRatio(want);ren.setSize(W,HT,false)}ren.shadowMap.autoUpdate=false;for(let i=0;i<N;i++){if(N<4||i%2===0)ren.shadowMap.needsUpdate=true;shot(t+(N>1?SH*i/N:0));ctx.globalAlpha=1/(i+1);ctx.drawImage(ren.domElement,0,0,W,HT)}ctx.globalAlpha=1}}}
