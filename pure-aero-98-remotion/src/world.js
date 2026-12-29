// A small rigid-body world for tennis balls and one racket. 480 Hz, seeded, precomputed once, so every frame is repeatable.
// Real proportions: ball radius 3.3 cm against the racket's own centimetres, everything times the racket's scale on screen.
import * as THREE from 'three';
import {CY,IA,IB} from './racket.js';
export function RNG(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const HZ=480,dt=1/HZ,OUT=60;            // stored at 60*2 Hz and interpolated
// solid parts of the racket as spheres in its own space: hoop, throat, handle
const SOLID=[];for(let i=0;i<44;i++){const a=i/44*2*Math.PI;SOLID.push([(IA+.6)*Math.cos(a),CY+(IB+.6)*Math.sin(a),1.05])}
for(let y=0;y<=22;y+=2)SOLID.push([0,y,1.7]);for(let i=0;i<=8;i++)for(const s of[-1,1])SOLID.push([s*(1.6+i*.85),23.5+i*1.75,1.05]);
/** o: {t0,t1,scale,g,box:{x,y,z0,z1}|null, balls:[{t,p,v,w}], bed:t=>Matrix4} -> {n,at(t),dent(t),events,fast(t)} */
export function simulate(o){
 const r=3.3*o.scale,n=o.balls.length,steps=Math.ceil((o.t1-o.t0)*HZ),S=4,F=Math.floor(steps/S)+1,buf=new Float32Array(F*n*8),den=new Float32Array(F*3),events=[];
 const B=o.balls.map(b=>({...b,p:new THREE.Vector3(...b.p),v:new THREE.Vector3(...b.v),w:new THREE.Vector3(...(b.w??[0,0,0])),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(b.t*7,b.t*13,1)),on:0,side:0,touch:0,sq:0}));
 const m=new THREE.Matrix4(),m1=new THREE.Matrix4(),inv=new THREE.Matrix4(),nr=new THREE.Vector3(),L=new THREE.Vector3(),d=new THREE.Vector3(),rel=new THREE.Vector3(),rc=new THREE.Vector3(),J=new THREE.Vector3(),c=new THREE.Vector3(),c1=new THREE.Vector3(),dq=new THREE.Quaternion(),ax=new THREE.Vector3();
 const T=.1,Wb=Math.PI/T,sg=-Math.log(.8)/T,kb=Wb*Wb+sg*sg,cb=2*sg; // string bed: 0.1 s contact (slowed), gives back 80 % of the speed
 let D={x:0,y:CY,z:0,v:0};
 // impulse contact with grip: tangential slip becomes spin (hollow ball, I = 2/3 m r^2)
 const hit=(b,N,e,mu,vs,share=1)=>{rc.copy(N).multiplyScalar(-r);rel.copy(b.w).cross(rc).add(b.v);if(vs)rel.sub(vs);const vn=rel.dot(N);if(vn>=0)return 0;const jn=-(1+(vn<-9?e:0))*vn*share;rel.addScaledVector(N,-vn);const sl=rel.length();J.copy(N).multiplyScalar(jn);if(sl>1e-6){const jt=Math.min(mu*jn,.4*sl*share);J.addScaledVector(rel,-jt/sl)}b.v.add(J);ax.copy(rc).cross(J).multiplyScalar(1.5/(r*r));b.w.add(ax);return-vn};
 for(let k=0;k<=steps;k++){const t=o.t0+k*dt;
  if(k%S===0){const f=k/S;for(let i=0;i<n;i++){const b=B[i],j=(f*n+i)*8;buf.set([b.p.x,b.p.y,b.p.z,b.q.x,b.q.y,b.q.z,b.q.w,b.on?1+b.sq:0],j)}den.set([D.x,D.y,D.z],f*3)}
  m.copy(o.bed(t));m1.copy(o.bed(t+dt));inv.copy(m).invert();nr.setFromMatrixColumn(m,2).normalize();let deep=0;
  for(const b of B){if(t<b.t)continue;b.on=1;b.v.y-=o.g*dt;b.sq*=.97;L.copy(b.p).applyMatrix4(inv);
   const inside=(L.x/(IA-.6))**2+((L.y-CY)/(IB-.6))**2<1,z=L.z*o.scale;
   if(inside&&Math.abs(z)<r){if(!b.side)b.side=Math.sign(z)||1;const pen=r-b.side*z;
     c.copy(L).applyMatrix4(m);c1.copy(L).applyMatrix4(m1).sub(c).divideScalar(dt);                 // speed of the strings at that point
     d.copy(nr).multiplyScalar(b.side);const vn=rel.copy(b.v).sub(c1).dot(d);if(!b.touch){b.touch=1;if(-vn>12)events.push({t,v:-vn,x:b.p.x,k:'string'})}
     const a=Math.max(0,kb*pen-cb*vn);b.v.addScaledVector(d,a*dt);
     rc.copy(d).multiplyScalar(-r);rel.copy(b.w).cross(rc).add(b.v).sub(c1);rel.addScaledVector(d,-rel.dot(d));const sl=rel.length();if(sl>1e-6){const jt=Math.min(.5*a*dt,.4*sl);J.copy(rel).multiplyScalar(-jt/sl);b.v.add(J);b.w.add(ax.copy(rc).cross(J).multiplyScalar(1.5/(r*r)))}
     b.sq=Math.max(b.sq,Math.min(.16,pen/r*.2));if(pen>deep){deep=pen;D.x=L.x;D.y=L.y;D.z=b.side*pen/o.scale;D.v=-vn*b.side/o.scale}}
   else if(Math.abs(z)>=r){b.side=0;b.touch=0}
   if(Math.abs(z)<r*1.6)for(const s of SOLID){c.set(s[0],s[1],0).applyMatrix4(m);d.copy(b.p).sub(c);const R=r+s[2]*o.scale,l=d.length();if(l<R){d.divideScalar(l);c1.set(s[0],s[1],0).applyMatrix4(m1).sub(c).divideScalar(dt);b.p.addScaledVector(d,(R-l)*.4);const u=hit(b,d,.5,.35,c1);if(u>25)events.push({t,v:u*.7,x:b.p.x,k:'frame'})}}
   if(o.box){const{x,y,z0,z1}=o.box;const wall=(q,N,e)=>{if(q>0){b.p.addScaledVector(N,q);const u=hit(b,N,e,.5);if(u>22&&e>.5)events.push({t,v:u,x:b.p.x,k:'floor'})}};
    wall(y+r-b.p.y,c.set(0,1,0),.62);wall(b.p.x+r-x,c.set(-1,0,0),.5);wall(-x+r-b.p.x,c.set(1,0,0),.5);wall(b.p.z-z1,c.set(0,0,-1),.2);wall(z0-b.p.z,c.set(0,0,1),.2);if(b.p.y<y+r+.1){b.w.multiplyScalar(1-1.1*dt);b.v.x*=1-.9*dt;b.v.z*=1-.9*dt}}}
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=B[i],b=B[j];if(!a.on||!b.on)continue;d.copy(a.p).sub(b.p);const l=d.length();if(l<2*r&&l>1e-6){d.divideScalar(l);const c0=(2*r-l)*.35;a.p.addScaledVector(d,c0);b.p.addScaledVector(d,-c0);const vn=rel.copy(a.v).sub(b.v).dot(d);if(vn<0){const im=-(1+(vn<-9?.65:0))*vn/2;a.v.addScaledVector(d,im);b.v.addScaledVector(d,-im);if(vn<-30)events.push({t,v:-vn*.6,x:a.p.x,k:'ball'})}}}
  for(const b of B)if(b.on){b.p.addScaledVector(b.v,dt);const w=b.w.length();if(w>1e-6){dq.setFromAxisAngle(ax.copy(b.w).divideScalar(w),w*dt);b.q.premultiply(dq).normalize()}}
  if(!deep){D.v+=(-(26*26)*D.z-2*3.4*D.v)*dt;D.z+=D.v*dt}}
 const a=new THREE.Quaternion(),b=new THREE.Quaternion(),fr=t=>{const f=Math.min(F-1.001,Math.max(0,(t-o.t0)*HZ/S));return[f|0,f%1]};
 return{n,r,events,t0:o.t0,t1:o.t1,
  place(t,i,mesh){const[f,u]=fr(t),p=(f*n+i)*8,q=p+n*8;if(!buf[p+7]||t<o.t0||t>o.t1)return mesh.visible=false;mesh.visible=true;const l=(k)=>buf[p+k]*(1-u)+buf[q+k]*u;mesh.position.set(l(0),l(1),l(2));a.fromArray(buf,p+3);b.fromArray(buf,q+3);mesh.quaternion.slerpQuaternions(a,b,u);const s=o.scale*(1-(l(7)-1)*.0);mesh.scale.setScalar(s);return true},
  dent(t){if(t<o.t0||t>o.t1)return null;const[f,u]=fr(t);return[0,1,2].map(k=>den[f*3+k]*(k<2?1:1-u)+(k<2?0:den[f*3+5]*u))}}}
/** where to throw a ball from so that it meets point q at time tc with velocity v */
export const aim=(q,v,tc,lead,r,nrm,g)=>{const T=lead,e=[q[0]+nrm[0]*r,q[1]+nrm[1]*r,q[2]+nrm[2]*r];return{t:tc-T,p:[e[0]-v[0]*T,e[1]-v[1]*T-.5*g*T*T,e[2]-v[2]*T],v:[v[0],v[1]+g*T,v[2]]}};
/** heavy thing dropped from height h, landing at u=0 after fall time T; returns height, bouncing with restitution e */
export const drop=(u,h,T,e)=>{const g=2*h/(T*T);if(u<0)return h-.5*g*(u+T)*(u+T);let v=g*T*e;for(let i=0;i<6;i++){const d=2*v/g;if(u<d)return v*u-.5*g*u*u;u-=d;v*=e}return 0};
