// Deterministic physics: fixed 480 Hz steps or closed-form solutions, no randomness, no clock.
// Damped spring in terms of overshoot (fraction) -> damping ratio
export const zeta=o=>{const l=Math.log(o);return-l/Math.sqrt(Math.PI**2+l*l)};
// A body hauled along by springs. `target(t)` is the wished-for path; the result has weight: it trails, then follows through.
export function chase(target,t0,t1,params,hz=480){const n=Math.ceil((t1-t0)*hz)+1,dim=params.length,dt=1/hz,out=new Float64Array(n*dim);
 const lead=params.map(p=>2*p.z/p.w);let x=params.map((p,j)=>target(t0)[j]),v=params.map((p,j)=>(target(t0+dt)[j]-target(t0)[j])/dt);
 for(let i=0;i<n;i++){const t=t0+i*dt;for(let j=0;j<dim;j++)out[i*dim+j]=x[j];
  for(let j=0;j<dim;j++){const{w,z}=params[j],a=w*w*(target(t+lead[j])[j]-x[j])-2*z*w*v[j];v[j]+=a*dt;x[j]+=v[j]*dt}} // semi-implicit Euler
 return t=>{const f=Math.min(n-1.001,Math.max(0,(t-t0)*hz)),i=f|0,u=f-i,r=new Array(dim);for(let j=0;j<dim;j++)r[j]=out[i*dim+j]*(1-u)+out[(i+1)*dim+j]*u;return r}}
// Ball against string bed: m x'' = -k x - c x' while touching (half a cycle), then free flight at the rebound speed.
// v0 cm/s in, T contact time, e restitution. Returns gap to the bed, dent, and the strings' own ringing after release.
export function impact({v0,T,e}){const w=Math.PI/T,s=-Math.log(e)/T,vOut=v0*e;
 return t=>{if(t<0)return{gap:-t*v0+7*t*t,dent:0,phase:0};                       // slow motion ramps in near contact
  if(t<=T)return{gap:0,dent:v0/w*Math.exp(-s*t)*Math.sin(w*t),phase:t/T};
  const u=t-T;return{gap:u*vOut+7*u*u,dent:-(vOut*.42)/19*Math.exp(-4.2*u)*Math.sin(19*u),phase:1,free:u}}}
// Rocking on the balance point: a compound pendulum with friction. Rest offset x0, impulse at t=0.
export const rock=(t,x0,v0,w=5.2,z=.2)=>{if(t<0)return x0;const d=w*Math.sqrt(1-z*z),s=z*w;return Math.exp(-s*t)*(x0*Math.cos(d*t)+(v0+s*x0)/d*Math.sin(d*t))};
// smooth monotone interpolation (Fritsch-Carlson) for time maps
export function monotone(P){const n=P.length,h=[],d=[],m=[];for(let i=0;i<n-1;i++){h[i]=P[i+1][0]-P[i][0];d[i]=(P[i+1][1]-P[i][1])/h[i]}m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++){const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i])}
 return x=>{if(x<=P[0][0])return P[0][1]+(x-P[0][0])*m[0];if(x>=P[n-1][0])return P[n-1][1]+(x-P[n-1][0])*m[n-1];let i=0;while(x>P[i+1][0])i++;const u=(x-P[i][0])/h[i],u2=u*u,u3=u2*u;return P[i][1]*(2*u3-3*u2+1)+h[i]*m[i]*(u3-2*u2+u)+P[i+1][1]*(3*u2-2*u3)+h[i]*m[i+1]*(u3-u2)}}
