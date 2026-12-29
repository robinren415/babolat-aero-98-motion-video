import * as THREE from 'three';
import {buildRacket,buildBall,CY,IA,IB} from './racket.js';
const DUR=56,$=i=>document.getElementById(i),D=Math.PI/180;
const K={mist:'#e3e8e3',fluo:'#dcf21c',sage:'#a9b9b0',ink:'#151a18'};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),pr=(t,a,d)=>cl((t-a)/d),lerp=(a,b,f)=>a+(b-a)*f;
const io=x=>x<.5?16*x**5:1-(-2*x+2)**5/2,io3=x=>x<.5?4*x**3:1-(-2*x+2)**3/2,out=x=>1-(1-x)**4,inn=x=>x**3;

/* ---------- racket choreography: [time, state, ease into this key] ---------- */
const k=(px,py,x,y,s,rx,ry,rz)=>[px,py,x,y,s,rx,ry,rz],lin=x=>x;
const KEYS=[
[0,k(0,CY,120,0,4.5,0,-20,24)],[1.35,k(0,CY,120,0,4.5,0,-20,24),lin],[2,k(0,CY,35.5,-6,4.5,4,-62,8),x=>x**1.7],[3.55,k(0,CY,30,-5,4.6,4,-56,6),out],
[4.65,k(0,34.25,0,-1,1.42,0,32,-66),io3],[7.55,k(0,34.25,0,-1,1.47,0,-28,-62),lin],
[8.6,k(0,CY,25,0,1.62,0,0,0),io3],[10.75,k(0,CY,25,0,1.66,0,-7,0),lin],
[11.75,k(0,34.25,0,11,1.42,0,-6,-90),io3],[13.5,k(0,34.25,0,11,1.42,0,8,-90),lin],
[14.5,k(0,CY,0,0,1.98,-14,0,0),io3],[18.6,k(0,CY,0,0,2.06,10,0,0),lin],
[19.6,k(0,34.25,0,11,1.55,0,90,-90),io3],[22.6,k(0,34.25,0,11,1.55,0,85,-90),lin],
[23.3,k(0,34.25,125,11,1.55,0,60,-90),inn],[27.7,k(0,CY,120,4,3.3,14,-20,30),lin],
[28.6,k(0,CY,26,2,3.3,14,-52,14),out],[32.7,k(0,CY,23,2,3.45,10,-40,10),lin],
[33.7,k(0,CY,-27,0,1.62,0,0,0),io3],[36.6,k(0,CY,-27,0,1.67,0,9,0),lin],
[37.6,k(0,34.25,0,12,1.42,0,62,-90),io3],[42.6,k(0,34.25,0,12,1.42,0,56,-90),lin],
[43.7,k(0,34.25,-44.5,0,.84,0,38,0),io3],[50.6,k(0,34.25,-44.5,0,.84,0,-32,0),lin],
[51.8,k(0,38,28,0,1.42,0,-34,-24),io3],[56,k(0,38,28,0,1.47,0,14,-20),x=>1-(1-x)**2]];
function pose(t){let i=0;while(i<KEYS.length-2&&t>=KEYS[i+1][0])i++;const a=KEYS[i],b=KEYS[i+1],f=b[2](pr(t,a[0],b[0]-a[0]));return a[1].map((v,j)=>lerp(v,b[1][j],f))}

/* ---------- 3D ---------- */
let R,ren,scene,cam,rk,pivot,ball,shadowMat;
const VH=2*120*Math.tan(15*D),PX=1080/VH;
function init3d(){
 ren=new THREE.WebGLRenderer({canvas:$('gl'),alpha:true,antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(+(new URLSearchParams(location.search).get('pr')||1.5));ren.setSize(1920,1080,false);
 ren.toneMapping=THREE.NoToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.VSMShadowMap;
 scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(30,16/9,5,600);cam.position.z=120;
 // studio: three long softboxes over a neutral room
 const st=new THREE.Scene();st.background=new THREE.Color(.42,.45,.43);const box=(x,y,z,w,h,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);st.add(m)};
 box(0,9,5,14,3,7);box(-9,1,4,2.2,12,6);box(9,-1,5,1.4,12,4);box(0,-9,2,14,6,.12);box(0,0,-10,16,5,.2);box(3,2,10,1.5,7,2.5);
 scene.environment=new THREE.PMREMGenerator(ren).fromScene(st,.02).texture;scene.environmentIntensity=.85;
 const l=new THREE.DirectionalLight('#fff',1.7);l.position.set(-34,52,95);l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-75,right:75,top:55,bottom:-55,near:10,far:260});l.shadow.radius=3.5;l.shadow.blurSamples=8;l.shadow.bias=-.0006;scene.add(l);
 shadowMat=new THREE.ShadowMaterial({color:'#151a18',opacity:.24});const pl=new THREE.Mesh(new THREE.PlaneGeometry(400,300),shadowMat);pl.position.z=-26;pl.receiveShadow=true;scene.add(pl);
 rk=buildRacket();pivot=new THREE.Group();pivot.rotation.order='ZXY';pivot.add(rk.group);scene.add(pivot);
 ball=buildBall();scene.add(ball.holder);}
const v=new THREE.Vector3();
const proj=(x,y,z=0)=>{v.set(x,y,z);rk.group.localToWorld(v);v.project(cam);return[(v.x+1)*960,(1-v.y)*540]};

/* contact: press depth (cm) after a hit at t0 */
const press=(t,t0,len,dm)=>{const p=pr(t,t0,len);return p<=0||p>=1?0:dm*(p<.22?out(p/.22):p<.7?1-.06*Math.sin((p-.22)*8):io3(1-(p-.7)/.3))};
const ring=(t,t0)=>t<t0?0:.5*Math.exp(-(t-t0)*5)*Math.sin((t-t0)*46);
function placeBall(t){
 const h=ball.holder,m=ball.mesh;h.visible=false;let dent=0;
 const put=(local,sq,spin,axis=[1,0,0])=>{h.visible=true;v.set(0,0,1).applyQuaternion(pivot.quaternion);const s=pivot.scale.x;h.quaternion.copy(pivot.quaternion);
  h.position.copy(pivot.position).addScaledVector(v,local*s);h.scale.set(s*(1+sq*.45),s*(1+sq*.45),s*(1-sq));m.quaternion.setFromAxisAngle(new THREE.Vector3(...axis).normalize(),spin).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5,.4,.9)))};
 if(t<4.4){const spin=-(t<2?t*5:10+(t-2)*(t<3.3?1.6:4));
  if(t<2){const s=4.5,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(4*D,-62*D,8*D,'ZXY'));v.set(0,0,1).applyQuaternion(q);h.visible=true;const e=1-out(pr(t,-.35,1.3));h.position.set(35.5,-6,0).addScaledVector(v,3.3*s);h.position.x-=e*46;h.position.y+=e*16;h.quaternion.copy(q);h.scale.setScalar(s*(1-.25*e));
   m.quaternion.setFromAxisAngle(new THREE.Vector3(1,0,0),spin).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5,.4,.9)))}
  else{dent=press(t,2,1.45,2);const fly=Math.max(0,t-3.38);put(3.3-dent*.94+fly*fly*40+fly*12,dent*.1,spin);if(fly>.85)h.visible=false;dent+=ring(t,3.45)}
 }else if(t>28.2&&t<33){let L=null;const hits=[[29,1.3],[31,1.5]];
  const cyc=(t0,len)=>{const d=press(t,t0,len,2.1),bf=Math.max(0,t0-t),af=Math.max(0,t-t0-len*.93);return{d,l:3.3-d*.94+bf*20+af*20}};
  const a=cyc(...hits[0]),b=cyc(...hits[1]);const c=a.l<b.l?a:b;dent=c.d;if(c.l<42)put(c.l,dent*.1,-(t-28)*(dent>.1?3.4:3.4));dent+=t<31?ring(t,30.3):ring(t,32.5)}
 rk.U.dent.value.set(0,CY,dent,4.4);
}
function strings(t){for(let i=0;i<16;i++){let f=1;if(t>13.45&&t<19)f=t<14.4?1-io3(pr(t,13.45+i*.015,.45)):out(pr(t,14.5+i*.09,.5));if(t>36.4&&t<43)f=t<38?1-io3(pr(t,36.4+i*.015,.4)):out(pr(t,40+i*.03,.45));rk.setMain(i,f)}
 for(let i=0;i<20;i++){let f=1;if(t>13.45&&t<19)f=t<14.4?1-io3(pr(t,13.45+i*.012,.45)):out(pr(t,16+i*.08,.5));if(t>36.4&&t<43)f=t<38?1-io3(pr(t,36.4+i*.012,.4)):out(pr(t,40.3+i*.025,.45));rk.setCross(i,f)}}

/* ---------- backgrounds: slanted wipes, one radial burst ---------- */
const BG=[[2,'fluo','burst'],[8,'mist'],[14,'sage'],[19,'mist'],[23,'fluo'],[28,'sage'],[33,'mist'],[37,'fluo'],[43,'mist'],[51,'fluo']];
function drawBg(t){const c=$('bg').getContext('2d');c.fillStyle=K.mist;c.fillRect(0,0,1920,1080);
 for(const[t0,col,kind]of BG){c.fillStyle=K[col];if(kind){const p=pr(t,t0,.55);if(p>0){c.beginPath();c.arc(1330,560,out(p)*1750,0,7);c.fill()}continue}
  const p=io3(pr(t,t0-.42,.84));if(p<=0)continue;const x=1920+330-p*(1920+660);c.beginPath();c.moveTo(x+330,0);c.lineTo(2600,0);c.lineTo(2600,1080);c.lineTo(x,1080);c.fill()}}

/* ---------- type ---------- */
const T=[];
// opts: x,y,size,w(eight),wd(width),r(ight aligned),c(entred),layer
function txt(s,a,b,o){const e=document.createElement('div');e.className='t';e.innerHTML='<span class="m"><span>'+s+'</span></span>';const w=o.wd??100;
 Object.assign(e.style,{left:o.x+'px',top:o.y+'px',fontSize:o.size+'px',fontWeight:o.w??500,textAlign:o.r?'right':o.c?'center':'left',letterSpacing:(o.ls??(o.size>90?-.035:-.005))+'em',color:o.col||''});
 $(o.back?'back':'front').append(e);T.push({e,i:e.firstChild.firstChild,a,b,w,o});return e.firstChild.firstChild}
function type(t){for(const q of T){const p=pr(t,q.a,q.o.d??.75),z=q.b>=DUR?0:pr(t,q.b-.35,.35),on=t>=q.a&&(t<q.b||q.b>=DUR);q.e.style.display=on?'':'none';if(!on)continue;
 const y=(1-out(p))*118-inn(z)*118;q.i.style.transform=`translateY(${y}%)`;const big=q.o.size>90;q.e.style.fontStretch=(big?lerp(62,q.w,out(pr(t,q.a,1.05))):q.w)+'%';
 q.e.style.transform=q.o.r?'translateX(-100%)':q.o.c?'translateX(-50%)':''}}
let cnt={};const ROWS=[];
function layout(){
 const H={w:850,wd:112},L={w:560,wd:100};
 txt('Spin,',.12,2.02,{x:104,y:330,size:400,...H});
 txt('under',2.12,3.95,{x:104,y:370,size:182,...H});txt('control.',2.3,3.95,{x:104,y:545,size:182,...H});
 txt('Pure',4.25,7.75,{x:84,y:70,size:470,w:850,wd:122,back:1});txt('Aero 98',4.45,7.75,{x:1836,y:590,size:440,w:850,wd:105,r:1,back:1});
 txt('Babolat, Gen9 2026',4.8,7.75,{x:100,y:530,size:52,w:700,wd:106});
 cnt.head=txt('98',8.45,10.95,{x:104,y:250,size:460,...H});txt('in²',8.7,10.95,{x:750,y:285,size:120,w:700});
 txt('head size, 630 cm²',8.9,10.95,{x:112,y:735,size:58,...L});
 txt('27 in',11.7,13.85,{x:104,y:815,size:190,...H});txt('long, 685 mm',11.9,13.85,{x:670,y:925,size:58,...L});
 cnt.m=txt('16',14.45,18.85,{x:92,y:380,size:260,...H});txt('mains',14.7,18.85,{x:100,y:660,size:58,...L});
 cnt.c=txt('20',15.95,18.85,{x:1828,y:380,size:260,...H,r:1});txt('crosses',16.2,18.85,{x:1820,y:660,size:58,...L,r:1});
 txt('Tension',17.5,18.85,{x:100,y:930,size:40,...L});txt('46–55 lb',17.55,18.85,{x:100,y:978,size:50,w:760});txt('21–25 kg',17.65,18.85,{x:1820,y:978,size:50,w:760,r:1});
 [['21',19.5],['23',19.75],['22',20]].forEach(([n,a],i)=>txt(n,a,22.9,{x:104+i*590,y:560,size:360,...H}));
 txt('mm beam width',20.4,22.9,{x:112,y:935,size:58,...L});
 txt('Aeromodular 4',23.4,27.75,{x:104,y:84,size:120,w:800,wd:110});
 txt('≈6%',24.2,27.75,{x:104,y:760,size:250,...H});txt('less drag',24.5,27.75,{x:800,y:836,size:58,w:760});txt('Babolat’s own figure',24.6,27.75,{x:800,y:908,size:44,...L});
 txt('FSI Spin',28.6,30.8,{x:104,y:672,size:156,...H});txt('Open string pattern,<br>built for maximum spin',28.8,30.8,{x:112,y:856,size:54,...L});
 txt('Woofer',30.85,32.8,{x:104,y:672,size:156,...H});txt('Keeps the ball on<br>the strings for longer',31,32.8,{x:112,y:856,size:54,...L});
 txt('NF²-Tech 2.0',33.6,36.75,{x:960,y:150,size:130,w:830,wd:106});
 txt('Flax fibres at 3 and 9 o’clock<br>filter out vibration',33.9,36.75,{x:966,y:322,size:54,...L});
 cnt.wt=txt('305',37.6,42.75,{x:104,y:670,size:200,...H});txt('g',37.7,42.75,{x:530,y:757,size:92,w:700});
 cnt.bl=txt('315',37.8,42.75,{x:700,y:670,size:200,...H});txt('mm',37.9,42.75,{x:1120,y:757,size:92,w:700});
 cnt.sw=txt('295',38,42.75,{x:1420,y:670,size:200,...H});
 txt('weight',37.8,42.75,{x:112,y:900,size:48,...L});txt('balance from butt',38,42.75,{x:708,y:900,size:48,...L});txt('swingweight',38.2,42.75,{x:1428,y:900,size:48,...L});
 txt('Unstrung',37.7,40.1,{x:104,y:70,size:64,w:760});txt('Strung, 6 points head light',40.1,42.75,{x:104,y:70,size:64,w:760});
 txt('Babolat Pure Aero 98',43.6,50.75,{x:470,y:84,size:92,w:830,wd:106});
 const rows=[['Head size','98 in², 630 cm²'],['Length','27 in, 685 mm'],['Weight, unstrung','305 g ±7'],['Weight, strung','323 g, 11.4 oz'],['Balance, unstrung','315 mm ±7'],['Balance, strung','6 pts head light'],['Swingweight, unstrung','295'],['Swingweight, strung','322'],
 ['String pattern','16 × 20'],['Tension','46–55 lb, 21–25 kg'],['Beam','21 / 23 / 22 mm'],['Stiffness','71 RA, 66 RA strung'],['Composition','Graphite'],['Grip','Syntec Pro'],['Power level','Low to medium'],['Colour','Grey / Yellow']];
 rows.forEach(([a,b],i)=>{const e=document.createElement('div');e.className='row';e.innerHTML=`<span>${a}</span><b>${b}</b><i></i>`;e.style.left=(476+(i>7?700:0))+'px';e.style.top=(236+(i%8)*76)+'px';$('front').append(e);ROWS.push([e,43.95+(i%8)*.09+(i>7?.25:0)])});
 txt('Aeromodular 4, FSI Spin, Woofer, NF²-Tech 2.0',45.2,50.75,{x:476,y:868,size:46,w:760});
 txt('Unstrung figures: Babolat. Strung figures, colour and power level: Tennis Warehouse.',45.5,50.75,{x:476,y:950,size:28,...L});
 txt('Pure',51.5,56,{x:104,y:215,size:270,w:850,wd:120});txt('Aero 98',51.65,56,{x:104,y:450,size:270,w:850,wd:105});
 txt('Spin, under control.',52.1,56,{x:112,y:760,size:72,...L});txt('Babolat',51.4,56,{x:112,y:112,size:64,w:700,wd:110});
}
const set=(e,s)=>{if(e.textContent!==s)e.textContent=s};
function dynamic(t){
 set(cnt.head,String(Math.round(98*out(pr(t,8.5,1.3)))));
 let m=0,c=0;for(let i=0;i<16;i++)if(t>14.55+i*.09)m++;for(let i=0;i<20;i++)if(t>16.05+i*.08)c++;set(cnt.m,String(Math.max(1,m)));set(cnt.c,String(Math.max(1,c)));
 const s=io3(pr(t,40,.9));set(cnt.wt,String(Math.round(lerp(305,323,s))));set(cnt.bl,String(Math.round(lerp(315,325,s))));set(cnt.sw,String(Math.round(lerp(295,322,s))));
 for(const[e,a]of ROWS){const on=t>a&&t<50.75;e.style.display=on?'':'none';if(on){const p=out(pr(t,a,.6)),z=inn(pr(t,50.4,.35));e.style.opacity=p*(1-z);e.style.transform=`translateX(${(1-p)*60-z*60}px)`;e.lastChild.style.transform=`scaleX(${out(pr(t,a,.9))})`}}}

/* ---------- line work ---------- */
function streams(){const Rr=1,cc=.55,q=[];// potential flow past an ellipse (Joukowski map)
 for(let n=-11;n<=11;n++){const psi=(n+(n===0?.02:0))*.27,side=psi>=0?1:-1,p=[];for(let X=-7;X<=7;X+=.06){if(n===0&&Math.abs(X)<1.02){if(p.length){q.push(p.splice(0))}continue}let lo=Math.sqrt(Math.max(0,1-X*X)),hi=9;const f=y=>y*(1-1/(X*X+y*y+1e-9))-Math.abs(psi);for(let i=0;i<34;i++){const m=(lo+hi)/2;f(m)>0?hi=m:lo=m}
  const y=(lo+hi)/2,r2=X*X+y*y,k2=cc*cc;p.push([X*(1+k2/r2),side*y*(1-k2/r2)])}q.push(p)}
 return{q,a:Rr+cc*cc,b:Rr-cc*cc}}
let ST;
function overlay(t){const c=$('ov').getContext('2d');c.clearRect(0,0,1920,1080);c.lineCap='butt';c.strokeStyle=c.fillStyle=K.ink;
 const path=(p,close)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));if(close)c.closePath()};
 // head area sweeps full with the counter
 if(t>8.5&&t<11.1){const p=out(pr(t,8.5,1.3)),z=1-pr(t,10.75,.25),pts=[proj(0,CY)];for(let i=0;i<=120;i++){const a=(90-360*p*i/120)*D;pts.push(proj(IA*Math.cos(a),CY+IB*Math.sin(a)))}c.globalAlpha=.6*z;c.fillStyle=K.fluo;path(pts,1);c.fill();c.globalAlpha=z;c.lineWidth=5;path(pts.slice(1));c.stroke();c.globalAlpha=1;c.fillStyle=K.ink}
 // length dimension
 if(t>11.6&&t<13.8){const p=io3(pr(t,11.6,.8)),z=1-pr(t,13.5,.25),a=proj(0,0),b=proj(0,68.5),y=775;c.globalAlpha=z;c.lineWidth=4;path([[a[0],y],[lerp(a[0],b[0],p),y]]);c.stroke();for(const[x,o]of[[a[0],1],[b[0],p>.98]])if(o){path([[x,y-26],[x,y+26]]);c.stroke()}c.globalAlpha=1}
 // air over the frame section
 if(t>23&&t<28.2){ST??=streams();const s=215,x0=1130,y0=520,g=io3(pr(t,23.05,.9)),z=io3(pr(t,27.6,.5));c.save();c.beginPath();const wx=2250-g*2580+0;c.beginPath();c.moveTo(wx+330,0);c.lineTo(2300,0);c.lineTo(2300,1080);c.lineTo(wx,1080);c.clip();
  c.lineWidth=4;c.globalAlpha=1-z;ST.q.forEach((l,i)=>{const pts=l.map(([x,y])=>[x0+x*s,y0+y*s]),y=pts[0][1];if(y<235&&0)return;path(pts);c.setLineDash([150,46]);c.lineDashOffset=-(t*620+i*83)+(-0);c.globalAlpha=(1-z)*(y<240||y>745?.0:.85);c.stroke()});c.setLineDash([]);
  const gs=out(pr(t,23.5,.8))*(1-z);c.globalAlpha=1;if(gs>0){const e=(k)=>{c.beginPath();c.ellipse(x0,y0,ST.a*s*gs*k,(ST.b*s-ST.a*s*(1-k))*gs,0,0,7)};c.beginPath();c.ellipse(x0,y0,ST.a*s*gs,ST.b*s*gs,0,0,7);c.fillStyle='#59645f';c.fill();c.beginPath();c.ellipse(x0,y0,Math.max(0,(ST.a*s-34)*gs),Math.max(0,(ST.b*s-34)*gs),0,0,7);c.fillStyle='#2a312e';c.fill()}
  c.restore()}
 // vibration dying out as it leaves the flax
 if(t>33.7&&t<37){const z=1-pr(t,36.4,.3),p=out(pr(t,33.9,.8));c.lineWidth=5;c.globalAlpha=z;for(const sd of[-1,1]){const o=proj(sd*(IA+1.7),CY),pts=[],len=sd>0?960:215;for(let i=0;i<=400;i++){const u=i/400,w=95*Math.exp(-u*(sd>0?4.6:2))*Math.sin(u*len*.075-t*13)*Math.min(1,u*14);pts.push([o[0]+sd*(14+u*len*p),o[1]+w*p])}path(pts);c.stroke()}c.globalAlpha=1}
 // fulcrum slides from 315 to 325 mm
 if(t>37.4&&t<42.9){const p=out(pr(t,37.5,.6)),z=inn(pr(t,42.4,.35)),s=io3(pr(t,40,.9)),b=proj(0,lerp(31.5,32.5,s)),o=proj(0,0),y=b[1]+64+(1-p+z)*500;c.beginPath();c.moveTo(b[0],y);c.lineTo(b[0]+62,y+104);c.lineTo(b[0]-62,y+104);c.closePath();c.fill();
  c.globalAlpha=p*(1-z);c.lineWidth=4;path([[o[0],y+104],[lerp(o[0],b[0],p),y+104]]);c.stroke();path([[o[0],y+78],[o[0],y+130]]);c.stroke();c.globalAlpha=1}
}
function seek(t){t=cl(t,0,DUR);const[px,py,x,y,s,rx,ry,rz]=pose(t);
 pivot.position.set(x,y,0);pivot.scale.setScalar(s);pivot.rotation.set(rx*D,ry*D,rz*D,'ZXY');rk.group.position.set(-px,-py,0);pivot.visible=x<118;
 strings(t);const f=t>33.3&&t<37?out(pr(t,33.6,.6))*(1-pr(t,36.5,.3)):0;rk.flax.forEach(m=>{m.visible=f>.01;m.scale.z=.6+.4*f});
 shadowMat.opacity=lerp(.24,.09,pr(t,43,.6)*(1-pr(t,50.7,.6)));placeBall(t);scene.updateMatrixWorld(true);ren.render(scene,cam);drawBg(t);type(t);dynamic(t);overlay(t)}
window.DUR=DUR;
window.ready=(async()=>{await Promise.all(['400 40px Archivo','800 84px Archivo'].map(f=>document.fonts.load(f)));init3d();layout();await document.fonts.ready;seek(0);window.seek=seek;
 if(!/[?&]render/.test(location.search)){const fit=()=>{const s=Math.min(innerWidth/1920,innerHeight/1080);$('stage').style.transform=`translate(${(innerWidth-1920*s)/2}px,${(innerHeight-1080*s)/2}px) scale(${s})`};fit();addEventListener('resize',fit);const t0=performance.now();const go=n=>{seek(((n-t0)/1000)%DUR);requestAnimationFrame(go)};requestAnimationFrame(go)}})();
