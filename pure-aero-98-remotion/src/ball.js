import * as THREE from 'three';
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]},tex=(c,s)=>{const t=new THREE.CanvasTexture(c);if(s)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
export function buildBall(){
 const W=1536,H=768,[c,x]=cv(W,H),[b,y]=cv(W,H),I=x.createImageData(W,H),J=y.createImageData(W,H),P=[];
 for(let i=0;i<260;i++){const t=i/260*2*Math.PI;P.push([.72*Math.cos(t)+.28*Math.cos(3*t),.72*Math.sin(t)-.28*Math.sin(3*t),2*Math.sqrt(.72*.28)*Math.sin(2*t)])}
 let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const G=Array.from({length:3},()=>Float32Array.from({length:W*H/4},rnd)),w2=W/2,g2=(g,i,j)=>g[(((j|0)%(H/2))*w2+((i|0)%w2))|0],N=(i,j)=>{const a=g2(G[0],i/5+j/9,j/3),b=g2(G[1],i/3,j/6+i/11),c=g2(G[2],i/2,j/2);return .4*a+.35*b+.25*c};
 for(let j=0;j<H;j++){const ph=j/H*Math.PI,sp=Math.sin(ph),cp=Math.cos(ph);for(let i=0;i<W;i++){const th=i/W*2*Math.PI,a=-Math.cos(th)*sp,q=Math.sin(th)*sp;let m=-1;for(const p of P){const d=a*p[0]+cp*p[1]+q*p[2];if(d>m)m=d}
  const d=Math.acos(Math.min(1,m)),k=Math.max(0,Math.min(1,(.062-d)/.012)),n=N(i,j),o=(j*W+i)*4,f=.74+.42*n;
  I.data[o]=(196*f)*(1-k)+238*k;I.data[o+1]=(236*f)*(1-k)+240*k;I.data[o+2]=(38*f)*(1-k)+228*k;I.data[o+3]=255;
  const h=(150+100*n)*(1-k)+60*k;J.data[o]=J.data[o+1]=J.data[o+2]=h;J.data[o+3]=255}}
 x.putImageData(I,0,0);y.putImageData(J,0,0);
 const m=new THREE.Mesh(new THREE.SphereGeometry(3.3,96,64),new THREE.MeshStandardMaterial({map:tex(c,1),bumpMap:tex(b),bumpScale:9,roughness:.95}));m.castShadow=true;m.receiveShadow=true;
 const h=new THREE.Group();h.add(m);return{holder:h,mesh:m}}
