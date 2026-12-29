// Pure Aero 98 (Gen9) modelled in centimetres from product photos. Butt y=0, tip y=68.5, front face +z.
import * as THREE from 'three';
export const CY=51.4, IA=12.6, IB=15.9;           // hoop centre and inner half-axes: pi*a*b = 630 cm2
const A=IA+.62,B=IB+.62,D=Math.PI/180;
export const FLUO='#c6f51f',INK='#11171a';
const el=(t,a=A,b=B)=>new THREE.Vector2(a*Math.cos(t*D),CY+b*Math.sin(t*D));
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,f)=>a+(b-a)*f;
function resample(p,n){const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+p[i].distanceTo(p[i-1]));const o=[];let j=0;for(let k=0;k<=n;k++){const s=L.at(-1)*k/n;while(j<L.length-2&&L[j+1]<s)j++;o.push(p[j].clone().lerp(p[j+1],(s-L[j])/(L[j+1]-L[j]||1)))}o.len=L.at(-1);return o}
const sp=(c,e)=>Math.sign(c)*Math.abs(c)**(2/e);
// sweep a cross-section along a planar path. sec(theta,point,u) -> [x outward, z]
function sweep(pts,sec,rad=64,caps){const n=pts.length,R=rad+1,pos=[],uv=[],idx=[];
 for(let i=0;i<n;i++){const T=pts[Math.min(i+1,n-1)].clone().sub(pts[Math.max(i-1,0)]).normalize(),u=i/(n-1);
  for(let k=0;k<=rad;k++){const[X,Z]=sec(Math.PI+k/rad*2*Math.PI,pts[i],u);pos.push(pts[i].x-T.y*X,pts[i].y+T.x*X,Z);uv.push(u,k/rad)}}
 for(let i=0;i<n-1;i++)for(let k=0;k<rad;k++){const a=i*R+k,b=a+R;idx.push(a,a+1,b,b,a+1,b+1)}
 if(caps)for(const i of[0,n-1]){const b=i*R;for(let k=1;k<rad-1;k++)i?idx.push(b,b+k,b+k+1):idx.push(b,b+k+1,b+k)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const q=g.attributes.normal,v=new THREE.Vector3();for(let i=0;i<n;i++){const a=i*R,b=a+rad;v.set(q.getX(a)+q.getX(b),q.getY(a)+q.getY(b),q.getZ(a)+q.getZ(b)).normalize();q.setXYZ(a,v.x,v.y,v.z);q.setXYZ(b,v.x,v.y,v.z)}
 g.userData={R,n};return g}
// cut rows i0..i1 out of a sweep and give them their own 0..1 u range (normals stay continuous at the cut)
function slice(g,i0,i1){const{R}=g.userData,o=new THREE.BufferGeometry();for(const k of['position','normal','uv']){const s=g.attributes[k],z=s.itemSize;o.setAttribute(k,new THREE.BufferAttribute(s.array.slice(i0*R*z,(i1+1)*R*z),z))}
 const u=o.attributes.uv,n=i1-i0;for(let i=0;i<=n;i++)for(let k=0;k<R;k++)u.setX(i*R+k,i/n);const idx=[];for(let i=0;i<n;i++)for(let k=0;k<R-1;k++){const a=i*R+k,b=a+R;idx.push(a,a+1,b,b,a+1,b+1)}o.setIndex(idx);return o}
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:false})]};
const tex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t};
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
// the double-stripe mark, unit box, y down
export function mark(c,x,y,w,col){c.fillStyle=col;const h=w*.62,P=p=>{c.beginPath();p.forEach(([a,b],i)=>i?c.lineTo(x+a*w,y+b*h):c.moveTo(x+a*w,y+b*h));c.fill()};
 P([[.36,.40],[.52,.09],[.60,0],[1,0],[.92,.40]]);P([[0,1],[.18,.66],[.27,.56],[.86,.56],[.78,1]])}
function paint(W,H,draw){const[c,x]=cv(W,H),[m,y]=cv(W,H);
 // steel face, deep navy-green outer wall
 const g=x.createLinearGradient(0,0,0,H);[[0,'#56686f'],[.16,'#697e85'],[.27,'#71878f'],[.36,'#475962'],[.44,'#2b3a43'],[.5,'#25323a'],[.56,'#2b3a43'],[.64,'#475962'],[.73,'#71878f'],[.84,'#697e85'],[1,'#56686f']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,W,H);
 for(let i=0;i<W*H/70;i++){const b=rnd();x.fillStyle=b>.5?`rgba(215,235,240,${.05+.14*rnd()})`:`rgba(10,22,30,${.05+.13*rnd()})`;x.fillRect(rnd()*W,rnd()*H,1.6,1.6)}
 y.fillStyle='rgb(0,92,205)';y.fillRect(0,0,W,H);draw(x,y,W,H);return{map:tex(c,1),mr:tex(m)}}
const Y=(v,H)=>(1-v)*H;                             // v -> canvas y. v .75 front face, .5 outer wall, .25 back face, 0/1 inner wall
const FLAT='rgb(0,88,8)';
function lettering(w,h,draw){const[c,x]=cv(w,h);draw(x);return c}
function shaftPaint(len){const W=4096,H=1536;return paint(W,H,(x,y)=>{const cm=W/len;
 // fine speed lines near the collar
 x.save();x.strokeStyle='rgba(20,34,42,.75)';x.lineWidth=5;for(let i=0;i<64;i++){const a=W-i*13-8,l=230*(1-i/64)+30;x.beginPath();x.moveTo(a,Y(.80,H));x.lineTo(a-l*.35,Y(.80,H)-l);x.stroke();x.beginPath();x.moveTo(a,Y(.33,H));x.lineTo(a-l*.35,Y(.33,H)+l*.8);x.stroke()}x.restore();
 // AERO, reading up the shaft, tops toward the throat opening
 const w=13.4*cm|0,h=.40*H|0,L=lettering(w,h,c=>{c.fillStyle=FLUO;const par=(x0,t,b0=0,b1=h,k=.42)=>{c.beginPath();c.moveTo(x0+(h-b1)*k,b1);c.lineTo(x0+t+(h-b1)*k,b1);c.lineTo(x0+t+(h-b0)*k,b0);c.lineTo(x0+(h-b0)*k,b0);c.fill()};
   // A as two raked blades, then a wide raked E R O
   const T=w*.052;par(-w*.10,T*.8,0,h,1.05);par(-w*.02,T*1.5,0,h,1.05);
   const k=.42,u=w*.185,e0=w*.235;par(e0,T*1.15);for(const f of[0,.39,.78])par(e0,u*(f===.39?.8:1),h*f,h*(f+.22));
   const r0=w*.47;par(r0,T*1.15);par(r0,u*.95,0,h*.21);par(r0+u*.72,T*1.15,0,h*.56);par(r0,u*.95,h*.40,h*.60);c.beginPath();c.moveTo(r0+u*.34+h*.42*k,h*.58);c.lineTo(r0+u*.34+T*1.3+h*.42*k,h*.58);c.lineTo(r0+u*1.02,h);c.lineTo(r0+u*1.02-T*1.35,h);c.fill();
   const o0=w*.70;par(o0,T*1.15);par(o0+u*.83,T*1.15);par(o0,u*1.1,0,h*.21);par(o0,u*1.1,h*.79,h);
   // halftone: navy dots grow across each letter
   c.globalCompositeOperation='source-atop';c.fillStyle='#24343d';const p=15;for(let j=0;j*p<h;j++)for(let i=0;i*p<w;i++){const f=Math.abs(j*p/h-.42)*1.5+.35*Math.sin(i*p/w*9),r=p*(.36-.34*Math.min(1,Math.max(0,f)));if(r>.9){c.beginPath();c.arc(i*p+(j%2)*p/2,j*p,r,0,7);c.fill()}}});
 const put=(cx,x0,v,img,ww,hh)=>{cx.save();cx.translate(x0,Y(v,H));cx.scale(-1,1);cx.drawImage(img,0,-hh,ww,hh);cx.restore()};
 // darker ground behind the word, as on the real frame
 x.save();const gd=x.createLinearGradient(0,Y(.92,H),0,Y(.46,H));gd.addColorStop(0,'rgba(36,52,62,0)');gd.addColorStop(.35,'rgba(36,52,62,.85)');gd.addColorStop(1,'rgba(30,44,53,1)');x.fillStyle=gd;x.fillRect(W-16.5*cm,Y(.92,H),16.5*cm,.46*H);const fd=x.createLinearGradient(W-16.6*cm,0,W-14*cm,0);x.restore();
 put(x,W-2.0*cm,.475,L,w,h);const flat=lettering(w,h,c=>{c.drawImage(L,0,0);c.globalCompositeOperation='source-in';c.fillStyle='rgb(0,88,70)';c.fillRect(0,0,w,h)});put(y,W-2.0*cm,.475,flat,w,h);
 const word=(cx,s,px,x0,v,col,sk=-.2,wt=800)=>{cx.save();cx.translate(x0,Y(v,H));cx.scale(-1,1);cx.transform(1,0,sk,1,0,0);cx.font=`${wt} ${px}px Archivo`;cx.fontStretch='expanded';cx.fillStyle=col;cx.textBaseline='middle';cx.fillText(s,0,0);cx.restore()};
 for(const[c,k]of[[x,FLUO],[y,FLAT]]){word(c,'PURE',88,W-2.5*cm,.93,k)}
 // back of this shaft = front of the other one: small mark and name
 const small=(cx,k)=>{cx.save();cx.translate(W-6.2*cm,Y(.23,H));cx.scale(-1,1);cx.rotate(Math.PI);const P=6.9*cm;cx.translate(-P,0);cx.save();mark(cx,P-1.65*cm+0,-52,1.5*cm,k);cx.restore();cx.restore()};
 const back=(cx,k)=>{cx.save();cx.translate(W-12.6*cm,Y(.235,H));cx.scale(1,1);cx.scale(1,-1);cx.transform(1,0,-.2,1,0,0);mark(cx,0,-62,1.35*cm,k);cx.font='800 118px Archivo';cx.fontStretch='expanded';cx.fillStyle=k;cx.textBaseline='middle';cx.fillText('Babolat',1.62*cm,2);cx.fillRect(5.75*cm,-48,6,96);cx.globalAlpha=.8;for(let i=0;i<4;i++)cx.fillRect(5.95*cm,-40+i*22,(1.5-.2*i)*cm,7);cx.restore()};
 back(x,FLUO);back(y,FLAT);
 })}
function hoopPaint(pts){const W=8192,H=1024,n=pts.length-1;return paint(W,H,(x,y)=>{const cm=W/pts.len,at=(yy,right)=>{for(let i=0;i<=n;i++){const k=right?n-i:i;if(pts[k].y>=yy)return k/n*W}return 0};
 for(const r of[0,1])for(const[a,b]of[[49.9,44.2],[42.4,37.35]]){const p=at(a,r),q=at(b,r),l=Math.min(p,q),w=Math.abs(p-q);x.fillStyle=FLUO;x.fillRect(l,0,w,H);y.fillStyle=FLAT;y.fillRect(l,0,w,H)}
 // pinstripes on the shoulders
 x.fillStyle='rgba(190,212,216,.5)';for(const r of[0,1])for(let i=0;i<26;i++){const p=at(51.4+i*.16,r);x.fillRect(p,Y(.86,H),4,(.86-.66)*H*(1-i/30));x.fillRect(p,Y(.34,H),4,(.34-.14)*H*(1-i/30))}
 // big silver name on the inner wall, front right (inner wall straddles the texture seam)
 const x1=at(50.6,1),x0=at(67.0,1),w=Math.abs(x1-x0)|0,h=H*.285|0,N=lettering(w,h,c=>{c.fillStyle='#e6ecec';c.font=`900 ${h*1.06}px Archivo`;c.fontStretch='expanded';c.textBaseline='alphabetic';const m=c.measureText('Babolat').width;c.scale(w/m*.98,1);c.transform(1,0,-.12,1,h*.09,0);c.fillText('Babolat',0,h*.88)});
 for(const c of[x,y]){const im=c===x?N:lettering(w,h,q=>{q.drawImage(N,0,0);q.globalCompositeOperation='source-in';q.fillStyle='rgb(0,70,120)';q.fillRect(0,0,w,h)});for(const o of[0,-H])
  {c.save();c.translate(Math.max(x0,x1),H*1.0+H*.15+o);c.scale(-1,1);c.drawImage(im,0,-h);c.restore()}}
 // small fluo ticks near the tip
 x.fillStyle=FLUO;for(const s of[-1,1])for(const v of[.62,.38]){x.save();x.translate(W/2+s*7.5*cm,Y(v,H));x.transform(1,0,-.6*s,1,0,0);x.fillRect(-1.9*cm,-26,3.8*cm,52);x.restore()}
 })}
export function buildRacket(){
 const g=new THREE.Group(),S=m=>{m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
 // ---- frame tube: hoop flowing into the two shafts
 const E=el(-42),sh=new THREE.CatmullRomCurve3([el(-38),E,[8.02,37.4],[6.28,34.2],[4.62,31.1],[3.12,28],[1.92,25],[1.08,22.2],[.74,20.2],[.70,19.2]].map(p=>Array.isArray(p)?new THREE.Vector3(...p,0):new THREE.Vector3(p.x,p.y,0)),false,'centripetal').getPoints(400).map(p=>new THREE.Vector2(p.x,p.y));
 let c0=0;while(sh[c0].y>E.y)c0++;const right=sh.slice(c0+1),left=[...right].reverse().map(p=>new THREE.Vector2(-p.x,p.y)),hoop=[];for(let t=222;t>=-42;t-=.75)hoop.push(el(t));
 const N=760,path=resample([...left,...hoop,...right],N);
 const depth=y=>y<40?mix(2.2,2.3,ss(26,40,y)):mix(2.3,2.1,ss(46,66,y)),wid=y=>mix(mix(1.62,2.02,ss(20,28,y)),1.3,ss(31,42,y));
 const sec=(th,p)=>{const c=Math.cos(th),s=Math.sin(th),y=p.y,f=ss(34,42,y),e=mix(3.1,2.45,f),w=wid(y)/2,d=depth(y)/2;let X=w*sp(c,e),Z=d*sp(s,e);
  Z*=1-(c>0?mix(.16,.05,f)*c*c:.0);                                   // outer wall tapers to the airfoil edge
  if(c>0)X-=.17*Math.exp(-((Z/(d*.30))**4))*ss(33,36.5,y);return[X,Z]}; // bumper channel
 const full=sweep(path,sec,96);let i1=N;while(path[i1].y<36.4||path[i1].x<0)i1--;const i0=N-i1;
 const hp=path.slice(i0,i1+1);hp.len=path.len*(i1-i0)/N;const H=hoopPaint(hp),SP=shaftPaint(path.len*(N-i1)/N);
 const lac=(m)=>new THREE.MeshPhysicalMaterial({map:m.map,metalnessMap:m.mr,roughnessMap:m.mr,metalness:.92,roughness:1,clearcoat:1,clearcoatRoughness:.09,envMapIntensity:1.12});
 S(new THREE.Mesh(slice(full,i0,i1),lac(H)));const sg=slice(full,i1,N),sm=lac(SP);S(new THREE.Mesh(sg,sm));const l=S(new THREE.Mesh(sg,sm));l.rotation.y=Math.PI;
 // ---- throat bridge, with the fluo insert on its underside
 const plain=new THREE.MeshPhysicalMaterial({color:'#61757d',metalness:.75,roughness:.34,clearcoat:1,clearcoatRoughness:.09}),fl=new THREE.MeshPhysicalMaterial({color:FLUO,roughness:.42,clearcoat:.4}),rub=new THREE.MeshStandardMaterial({color:'#0f1416',roughness:.55});
 const arc=(a,b,st=1,o=0)=>{const p=[];for(let t=a;t<=b;t+=st)p.push(el(t,A+o,B+o));return p.reverse()};
 const bend=u=>1+.06*(2*u-1)**4;S(new THREE.Mesh(sweep(resample(arc(222,318),160),(th,p,u)=>{const c=Math.cos(th),s=Math.sin(th);return[.60*bend(u)*sp(c,2.6),1.02*bend(u)*sp(s,2.6)*(1-(c>0?.12*c*c:0))]},64),plain));
 S(new THREE.Mesh(sweep(resample(arc(250,290,1,.5),90),(th,p,u)=>{const e=Math.min(1,Math.sqrt(Math.max(.001,1-(2*u-1)**6)));return[.24*sp(Math.cos(th),3)*e,.68*sp(Math.sin(th),4)*e]},40,1),fl));
 for(const t of[260,270,280]){const p=el(t,A+.72,B+.72),m=S(new THREE.Mesh(new THREE.BoxGeometry(1.05,.12,.16),rub));m.position.set(p.x,p.y,0);m.rotation.z=(t-270)*D*.8}
 // solid heel where the shafts merge
 {const p=[];for(let i=0;i<=60;i++)p.push(new THREE.Vector2(0,19.2+i/60*3.6));S(new THREE.Mesh(sweep(p,(th,q)=>{const t=(q.y-19.2)/3.6,e=Math.sqrt(Math.max(0,1-Math.pow(t,3)));return[(.75+.75*t)*sp(Math.cos(th),4),(1.03-.10*t)*sp(Math.sin(th),3.4)*e]},48,1),plain))}
 // ---- bumper guard sitting in the channel
 S(new THREE.Mesh(sweep(resample(arc(-46,226,1,.55),420),(th,p,u)=>{const top=ss(56,63,p.y),e=ss(0,.02,u)*ss(0,.02,1-u);return[(mix(.13,.30,top))*sp(Math.cos(th),3)*e,mix(.33,.70,top)*sp(Math.sin(th),4)*Math.max(.05,e)]},32,1),rub));
 // ---- strings
 const mx=[.5,1.55,2.65,3.8,5.05,6.45,8.1,10.1],my=[.62,1.9,3.2,4.55,5.95,7.4,8.9,10.5,12.2,14],X=[...mx.map(v=>-v).reverse(),...mx],Ya=[...my.map(v=>-v).reverse(),...my].map(v=>v+CY),Yd=[...Ya].reverse();
 const U={dent:{value:new THREE.Vector4(0,CY,0,4.4)},ink:{value:1}};
 const vs=`#include <begin_vertex>
 {vec2 q=position.xy-uDent.xy;float r=length(q);float e=clamp(1.-pow(position.x/${IA.toFixed(2)},2.)-pow((position.y-${CY.toFixed(2)})/${IB.toFixed(2)},2.),0.,1.);transformed.z-=uDent.z*sqrt(e)*(.35*exp(-r*r/90.)+.65*exp(-pow(r/uDent.w,2.)));}`;
 const smt=new THREE.MeshPhysicalMaterial({color:'#ffffff',vertexColors:true,roughness:.36,clearcoat:.6,clearcoatRoughness:.25});
 smt.onBeforeCompile=s=>{s.uniforms.uDent=U.dent;s.vertexShader='uniform vec4 uDent;\n'+s.vertexShader.replace('#include <begin_vertex>',vs)};
 const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=s=>{s.uniforms.uDent=U.dent;s.vertexShader='uniform vec4 uDent;\n'+s.vertexShader.replace('#include <begin_vertex>',vs)};
 // stencilled double stripe on the string bed
 const inQ=(x,y,q)=>{let c=false;for(let i=0,j=3;i<4;j=i++)if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c};
 const st=[[[-1.2,47.9],[2.3,50.6],[9.9,50.6],[8.2,47.9]],[[-6.9,41.4],[-2.3,46.2],[7.9,46.2],[5.6,41.4]]],white=new THREE.Color('#f1f5f2'),dark=new THREE.Color('#1c2224');
 const weave=(L,p,f)=>{let i=0;while(i<L.length-1&&L[i+1]<p)i++;if(p<L[0])return p<L[0]-1.8?0:f*Math.cos(Math.PI*(p-L[0])/1.8);if(p>=L.at(-1))return f*(L.length%2?1:-1)*Math.cos(Math.PI*Math.min(1,(p-L.at(-1))/1.8));return f*(i%2?-1:1)*Math.cos(Math.PI*(p-L[i])/(L[i+1]-L[i]))};
 const tube=p=>{const G=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),p.length,.066,8),a=G.attributes.position,c=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){(st.some(q=>inQ(a.getX(i),a.getY(i),q))?white:dark).toArray(c,i*3)}G.setAttribute('color',new THREE.BufferAttribute(c,3));const m=new THREE.Mesh(G,smt);m.customDepthMaterial=dm;m.frustumCulled=false;m.userData.n=G.index.count;return S(m)};
 const mains=[],cross=[],gr=[];
 const over=.5;X.forEach((x,i)=>{const h=(IB+over)*Math.sqrt(1-(x/(IA+over))**2),p=[];for(let k=0;k<=220;k++){const y=CY+h-2*h*k/220;p.push(new THREE.Vector3(x,y,weave(Ya,y,i%2?.072:-.072)))}mains.push(tube(p));for(const s of[1,-1]){const q=IB*Math.sqrt(1-(x/IA)**2);gr.push([x,CY+s*q,s>0?(Math.abs(x)<6.8):(Math.abs(x)<2.9)])}});
 Yd.forEach((y,j)=>{const h=(IA+over)*Math.sqrt(1-((y-CY)/(IB+over))**2),p=[],jj=19-j;for(let k=0;k<=190;k++){const x=-h+2*h*k/190;p.push(new THREE.Vector3(x,y,weave(X,x,jj%2?-.072:.072)))}cross.push(tube(p));for(const s of[1,-1])gr.push([s*IA*Math.sqrt(1-((y-CY)/IB)**2),y,false])});
 // ---- grommets: little barrels where every string enters the frame
 {const G=new THREE.CylinderGeometry(.13,.19,.42,16);for(const f of[true,false]){const L=gr.filter(q=>q[2]===f),I=new THREE.InstancedMesh(G,f?fl:rub,L.length),o=new THREE.Object3D();L.forEach(([x,y],i)=>{const nx=x/IA/IA,ny=(y-CY)/IB/IB,a=Math.atan2(ny,nx);o.position.set(x-Math.cos(a)*.03,y-Math.sin(a)*.03,0);o.rotation.z=a+Math.PI/2;o.updateMatrix();I.setMatrixAt(i,o.matrix)});I.frustumCulled=false;S(I)}}
 // ---- flax inserts at 3 and 9 o'clock, shown only in the NF2 beat
 const fm=new THREE.MeshStandardMaterial({color:'#f3e7b8',emissive:'#e8d17a',emissiveIntensity:.35,roughness:.7,transparent:true}),flax=[0,180].map(c=>S(new THREE.Mesh(sweep(resample(arc(c-18,c+18,.5),100),th=>[.72*sp(Math.cos(th),2.5),1.2*sp(Math.sin(th),2.5)],48,1),fm)));
 // ---- grip
 {const W=1024,H=2048,[c,x]=cv(W,H),[b,z]=cv(W,H);x.fillStyle='#26221f';x.fillRect(0,0,W,H);z.fillStyle='#8a8a8a';z.fillRect(0,0,W,H);
  for(let i=0;i<60000;i++){const v=rnd();x.fillStyle=`rgba(${v>.5?'110,100,92':'0,0,0'},${.05+.08*rnd()})`;x.fillRect(rnd()*W,rnd()*H,2,3);z.fillStyle=`rgba(${v>.5?'255,255,255':'0,0,0'},.10)`;z.fillRect(rnd()*W,rnd()*H,3,3)}
  const turns=7,pitch=H/turns;for(let i=-1;i<=turns+1;i++){for(const[q,k,w]of[[x,'rgba(0,0,0,.85)',7],[z,'#101010',12]]){q.strokeStyle=k;q.lineWidth=w;q.beginPath();q.moveTo(0,i*pitch);q.lineTo(W,(i+1)*pitch);q.stroke()}
   x.strokeStyle='rgba(150,138,126,.35)';x.lineWidth=4;x.beginPath();x.moveTo(0,i*pitch+9);x.lineTo(W,(i+1)*pitch+9);x.stroke();
   for(let r=1;r<4;r++)for(let j=0;j<64;j++){const X=j/64*W,Yy=(i+j/64+r/4)*pitch;for(const q of[x,z]){q.fillStyle='rgba(0,0,0,.55)';q.beginPath();q.arc(X,Yy,3.2,0,7);q.fill()}}}
  const rings=300,K=128,pos=[],uv=[],idx=[];for(let i=0;i<=rings;i++){const y=.15+i/rings*19.4,fl2=1+.17*Math.exp(-Math.pow(Math.max(0,y-1.0)/.75,1.5));for(let k=0;k<=K;k++){const th=k/K*2*Math.PI,o=((th+Math.PI/8)%(Math.PI/4))-Math.PI/8,r=1.5*Math.min(1.0,.965/Math.cos(o))*fl2;let w=((1-(y-.15)/19.4)*turns-k/K)%1;if(w<0)w++;pos.push((r+.035*w)*1.09*Math.cos(th),y,-(r+.035*w)*.96*Math.sin(th));uv.push(k/K,(y-.15)/19.4)}}
  for(let i=0;i<rings;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,q=a+K+1;idx.push(a,a+1,q,q,a+1,q+1)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(idx);G.computeVertexNormals();
  // fluo name just above the butt, on front and back
  for(const u of[.75,.25]){x.save();x.translate(u*W,H*.945);x.transform(1,0,-.2,1,0,0);x.font='800 82px Archivo';x.fontStretch='expanded';x.textAlign='center';x.fillStyle=FLUO;x.fillText('Babolat',0,0);x.restore()}
  S(new THREE.Mesh(G,new THREE.MeshPhysicalMaterial({map:tex(c,1),bumpMap:tex(b),bumpScale:1.6,roughness:.52,sheen:.4,sheenRoughness:.5})));
  const prof=[[1.44,-1.0],[1.58,-.85],[1.72,-.55],[1.74,.5],[1.66,.9],[1.5,1]].map(p=>new THREE.Vector2(...p)),col=S(new THREE.Mesh(new THREE.LatheGeometry(prof,72),rub));col.position.y=20.2;col.scale.set(1.08,1,.94);
  const ringm=S(new THREE.Mesh(new THREE.TorusGeometry(1.76,.05,10,72),rub));ringm.rotation.x=Math.PI/2;ringm.position.y=20.55;ringm.scale.set(1.08,.94,1);
  // butt cap with the mark
  const[cc,q]=cv(1024,1024);q.fillStyle='#12181b';q.fillRect(0,0,1024,1024);q.strokeStyle='#2a3338';q.lineWidth=10;q.beginPath();for(let i=0;i<=8;i++){const a=(i+.5)*Math.PI/4;q[i?'lineTo':'moveTo'](512+430*Math.cos(a),512+430*Math.sin(a))}q.stroke();q.translate(512,512);q.rotate(-Math.PI/2);mark(q,-290,-180,580,'#dfe6e6');
  const cap=S(new THREE.Mesh(new THREE.CylinderGeometry(1.83,1.68,.36,8,1,false,Math.PI/8),[new THREE.MeshPhysicalMaterial({color:'#12181b',roughness:.4,clearcoat:.5}),rub,new THREE.MeshPhysicalMaterial({map:tex(cc,1),roughness:.4,clearcoat:.5})]));cap.position.y=0.02;cap.scale.set(1.09,1,.96)}
 const draw=(m,f)=>{m.visible=f>.002;m.geometry.setDrawRange(0,Math.floor(m.userData.n*Math.min(1,f)/48)*48)};
 return{group:g,U,flax,flaxMat:fm,setMain:(i,f)=>draw(mains[i],f),setCross:(i,f)=>draw(cross[i],f)}}
