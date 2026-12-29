// Racket modelled in centimetres. Butt at y=0, tip at y=68.5, hitting face = +z.
import * as THREE from 'three';
export const CY=51.4, IA=12.6, IB=15.9;            // hoop centre, inner half-axes (pi*a*b = 630 cm2)
const A=IA+.6,B=IB+.6,C={frame:'#59645f',fluo:'#dcf21c',ink:'#141817'};
const D=Math.PI/180;
function resample(p,n){const c=new THREE.CurvePath();let L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+p[i].distanceTo(p[i-1]));
 const o=[];let j=0;for(let k=0;k<=n;k++){const s=L.at(-1)*k/n;while(j<L.length-2&&L[j+1]<s)j++;o.push(p[j].clone().lerp(p[j+1],(s-L[j])/(L[j+1]-L[j]||1)))}return o}
const el=(t,a=A,b=B)=>new THREE.Vector2(a*Math.cos(t*D),CY+b*Math.sin(t*D));
function sweep(pts,wf,df,rad=56,ex=2.25){const n=pts.length,pos=[],uv=[],idx=[];
 for(let i=0;i<n;i++){const T=pts[Math.min(i+1,n-1)].clone().sub(pts[Math.max(i-1,0)]).normalize(),N=new THREE.Vector2(-T.y,T.x),u=i/(n-1),w=wf(u,pts[i])/2,d=df(u,pts[i])/2;
  for(let k=0;k<=rad;k++){const th=Math.PI+k/rad*2*Math.PI,c=Math.cos(th),s=Math.sin(th),e=2/ex,X=w*Math.sign(c)*Math.abs(c)**e,Z=d*Math.sign(s)*Math.abs(s)**e;
   pos.push(pts[i].x+N.x*X,pts[i].y+N.y*X,Z);uv.push(u,k/rad)}}
 const R=rad+1;for(let i=0;i<n-1;i++)for(let k=0;k<rad;k++){const a=i*R+k,b=a+R;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const q=g.attributes.normal;for(let i=0;i<n;i++){const a=i*R,b=a+rad,v=new THREE.Vector3(q.getX(a)+q.getX(b),q.getY(a)+q.getY(b),q.getZ(a)+q.getZ(b)).normalize();q.setXYZ(a,v.x,v.y,v.z);q.setXYZ(b,v.x,v.y,v.z)}
 return g}
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]}
function tex(c,srgb){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t}
function frameMaps(){const W=8192,H=512,[c,x]=cv(W,H),[m,y]=cv(W,H),[e,z]=cv(W,H);
 x.fillStyle=C.frame;x.fillRect(0,0,W,H);y.fillStyle='rgb(0,95,190)';y.fillRect(0,0,W,H);z.fillStyle='#000';z.fillRect(0,0,W,H);
 const poly=(u0,u1,v0,v1,col,sk=90)=>{for(const f of[v=>v,v=>1-v])for(const [ctx,k] of[[x,col],[y,'rgb(0,90,10)'],[z,col===C.fluo?'#dcf21c':'#000']]){ctx.fillStyle=k;ctx.beginPath();const a=f(v0)*H,b=f(v1)*H;ctx.moveTo(u0*W,a);ctx.lineTo(u1*W,a);ctx.lineTo(u1*W-sk,b);ctx.lineTo(u0*W-sk,b);ctx.fill()}};
 for(const g of[u=>u,u=>1-u]){const p=(a,b,v0,v1,k,s)=>{const q=[g(a),g(b)].sort((a,b)=>a-b);poly(q[0],q[1],v0,v1,k,g(0)?-s:s)};
  p(.03,.34,.19,.245,C.fluo,70);p(.06,.31,.275,.32,C.fluo,50);p(.40,.455,.2,.32,C.fluo,120)}
 // lettering sits on the wide outer wall of each shaft (canvas y is flipped against v)
 for(const s of[0,1]){for(const [ctx,k] of[[x,'#eef2ee'],[y,'rgb(0,90,10)']]){ctx.save();ctx.translate(s?W*(1-.155):W*.155,H*.5);ctx.rotate(s?0:Math.PI);ctx.fillStyle=k;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 84px Archivo';ctx.fontStretch='expanded';ctx.scale(-1.25,1);ctx.fillText('PURE AERO 98',0,4);ctx.restore()}}
 return{map:tex(c,1),mr:tex(m),em:tex(e,1)}}
export function buildRacket(){
 const g=new THREE.Group(),S=(m)=>{m.castShadow=true;g.add(m);return m};
 // one continuous tube: left shaft, round the hoop, right shaft
 const E=el(-38),bz=new THREE.CubicBezierCurve(E,new THREE.Vector2(E.x-4.9,E.y-7.8),new THREE.Vector2(.8,28.5),new THREE.Vector2(.8,18.5)).getPoints(120);
 const right=bz.slice(1),left=bz.slice(1).reverse().map(p=>new THREE.Vector2(-p.x,p.y)),hoop=[];for(let t=218;t>=-38;t-=1)hoop.push(el(t));
 const path=resample([...left,...hoop,...right],620);
 const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 const depth=(u,p)=>{const y=p.y;return y<40?2.2+.1*sm(26,40,y):2.3-.2*sm(46,66,y)};
 const M=frameMaps(),fm=new THREE.MeshPhysicalMaterial({map:M.map,metalnessMap:M.mr,roughnessMap:M.mr,metalness:1,roughness:1,emissive:'#ffffff',emissiveMap:M.em,emissiveIntensity:.22,clearcoat:.7,clearcoatRoughness:.18});
 S(new THREE.Mesh(sweep(path,(u,p)=>p.y<34?1.45:1.45-.2*sm(34,44,p.y),depth),fm));
 const plain=new THREE.MeshPhysicalMaterial({color:C.frame,metalness:.75,roughness:.37,clearcoat:.7,clearcoatRoughness:.18});
 const br=[];for(let t=215;t<=325;t++)br.push(el(t));S(new THREE.Mesh(sweep(resample(br.reverse(),140),()=>1.15,()=>1.85),plain));
 // bumper guard
 const rub=new THREE.MeshStandardMaterial({color:C.ink,roughness:.62}),bp=[];for(let t=158;t>=22;t--)bp.push(el(t,A+.42,B+.42));
 S(new THREE.Mesh(sweep(resample(bp,200),u=>.62*Math.min(1,8*Math.min(u,1-u)+.25),()=>1.25),rub));
 // flax inserts at 3 and 9 o'clock (only shown in the NF2 beat)
 const fl=new THREE.MeshStandardMaterial({color:C.fluo,emissive:C.fluo,emissiveIntensity:.45,roughness:.5}),flax=[];
 for(const c of[0,180]){const a=[];for(let t=c+17;t>=c-17;t-=.5)a.push(el(t));const f=S(new THREE.Mesh(sweep(resample(a,90),()=>1.42,()=>2.5),fl));flax.push(f)}
 // octagonal handle with an overlapped wrap
 {const rings=260,k0=72,pos=[],idx=[];for(let i=0;i<=rings;i++){const y=.05+i/rings*19.6,flare=1+.2*Math.exp(-Math.max(0,y-.5)/.8);
   for(let k=0;k<=k0;k++){const th=k/k0*2*Math.PI,o=((th+Math.PI/8)%(Math.PI/4))-Math.PI/8,r=1.5*Math.min(1,.985/Math.cos(o)*1.0)*flare;let w=(y/2.5-k/k0)%1;if(w<0)w++;
    const q=r+(y>1.7?.05*w-.07*Math.exp(-Math.pow((w>.5?1-w:w)/.035,2)):.05);pos.push(q*1.07*Math.cos(th),y,q*.95*Math.sin(th))}}
  for(let i=0;i<rings;i++)for(let k=0;k<k0;k++){const a=i*(k0+1)+k,b=a+k0+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));h.setIndex(idx);h.computeVertexNormals();S(new THREE.Mesh(h,new THREE.MeshStandardMaterial({color:'#1b201e',roughness:.8})));
  const cap=S(new THREE.Mesh(new THREE.CylinderGeometry(1.72,1.55,.35,48),new THREE.MeshStandardMaterial({color:C.fluo,roughness:.5})));cap.position.y=.02;cap.scale.set(1.07,1,.95);
  const col=S(new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.68,1.5,48),rub));col.position.y=20;col.scale.set(1.05,1,.93)}
 // strings: 16 mains x 20 crosses, woven
 const U={dent:{value:new THREE.Vector4(0,CY,0,4.2)}},sm2=new THREE.MeshStandardMaterial({color:'#1a1f1d',roughness:.42,metalness:.1});
 const patch=s=>{Object.assign(s.uniforms,{uDent:U.dent});s.vertexShader='uniform vec4 uDent;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {vec2 q=position.xy-uDent.xy;float r=length(q);float e=clamp(1.-pow(position.x/${IA.toFixed(2)},2.)-pow((position.y-${CY.toFixed(2)})/${IB.toFixed(2)},2.),0.,1.);
 transformed.z-=uDent.z*sqrt(e)*(.35*exp(-r*r/90.)+.65*exp(-pow(r/uDent.w,2.)));}`)};
 sm2.onBeforeCompile=patch;const dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});dm.onBeforeCompile=patch;
 const mx=[.5,1.55,2.65,3.8,5.05,6.45,8.1,10.1],my=[.62,1.9,3.2,4.55,5.95,7.4,8.9,10.5,12.2,14];
 const X=[...mx.map(v=>-v).reverse(),...mx],Y=[...my.map(v=>-v).reverse(),...my].map(v=>v+CY).reverse(),mains=[],cross=[];
 const weave=(list,p,f)=>{let i=0;while(i<list.length-1&&list[i+1]<p)i++;if(p<list[0])return f*Math.cos(Math.PI*(p-list[0])/1.8)*(p<list[0]-1.8?0:1);if(p>=list.at(-1))return f*(list.length%2?1:-1)*Math.cos(Math.PI*(p-list.at(-1))/1.8);return f*(i%2?-1:1)*Math.cos(Math.PI*(p-list[i])/(list[i+1]-list[i]))};
 const Ya=[...Y].reverse();
 const tube=pts=>{const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length,.068,7),sm2);m.customDepthMaterial=dm;m.frustumCulled=false;m.userData.n=m.geometry.index.count;return S(m)};
 X.forEach((x,i)=>{const h=(IB+.35)*Math.sqrt(1-(x/(IA+.35))**2),p=[];for(let k=0;k<=130;k++){const y=CY+h-2*h*k/130;p.push(new THREE.Vector3(x,y,weave(Ya,y,i%2?.075:-.075)))}mains.push(tube(p))});
 Y.forEach((y,j)=>{const h=(IA+.35)*Math.sqrt(1-((y-CY)/(IB+.35))**2),p=[],jj=19-j;for(let k=0;k<=110;k++){const x=-h+2*h*k/110;p.push(new THREE.Vector3(x,y,weave(X,x,jj%2?-.075:.075)*-1*-1))}cross.push(tube(p))});
 const draw=(m,f)=>{m.visible=f>.002;m.geometry.setDrawRange(0,Math.floor(m.userData.n*Math.min(1,f)/42)*42)};
 return{group:g,U,flax,flaxMat:fl,setMain:(i,f)=>draw(mains[i],f),setCross:(i,f)=>draw(cross[i],f)}}
export function buildBall(){
 const W=1536,H=768,[c,x]=cv(W,H),[b,y]=cv(W,H),I=x.createImageData(W,H),J=y.createImageData(W,H),P=[];
 for(let i=0;i<260;i++){const t=i/260*2*Math.PI;P.push([.72*Math.cos(t)+.28*Math.cos(3*t),.72*Math.sin(t)-.28*Math.sin(3*t),2*Math.sqrt(.72*.28)*Math.sin(2*t)])}
 let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const G=Array.from({length:3},()=>Float32Array.from({length:W*H/4},rnd)),w2=W/2,g2=(g,i,j)=>g[(((j|0)%(H/2))*w2+((i|0)%w2))|0],N=(i,j)=>{const a=g2(G[0],i/5+j/9,j/3),b=g2(G[1],i/3,j/6+i/11),c=g2(G[2],i/2,j/2);return .4*a+.35*b+.25*c};
 for(let j=0;j<H;j++){const ph=j/H*Math.PI,sp=Math.sin(ph),cp=Math.cos(ph);for(let i=0;i<W;i++){const th=i/W*2*Math.PI,a=-Math.cos(th)*sp,q=Math.sin(th)*sp;let m=-1;for(const p of P){const d=a*p[0]+cp*p[1]+q*p[2];if(d>m)m=d}
  const d=Math.acos(Math.min(1,m)),k=Math.max(0,Math.min(1,(.062-d)/.012)),n=N(i,j),o=(j*W+i)*4,f=.74+.42*n;
  I.data[o]=(208*f)*(1-k)+238*k;I.data[o+1]=(232*f)*(1-k)+240*k;I.data[o+2]=(40*f)*(1-k)+228*k;I.data[o+3]=255;
  const h=(150+100*n)*(1-k)+60*k;J.data[o]=J.data[o+1]=J.data[o+2]=h;J.data[o+3]=255}}
 x.putImageData(I,0,0);y.putImageData(J,0,0);
 const m=new THREE.Mesh(new THREE.SphereGeometry(3.3,96,64),new THREE.MeshStandardMaterial({map:tex(c,1),bumpMap:tex(b),bumpScale:9,roughness:.95}));m.castShadow=true;m.receiveShadow=true;
 const h=new THREE.Group();h.add(m);return{holder:h,mesh:m}}
