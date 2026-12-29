// Shared studio lighting: large graded softboxes so the lacquer shows long, clean highlights.
import * as THREE from 'three';
export function studioEnv(ren){const st=new THREE.Scene();
 const gm=(a,b)=>new THREE.ShaderMaterial({side:2,uniforms:{a:{value:a},b:{value:b}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float a,b;void main(){float e=smoothstep(0.,.18,u.x)*smoothstep(0.,.18,1.-u.x)*smoothstep(0.,.12,u.y)*smoothstep(0.,.12,1.-u.y);gl_FragColor=vec4(vec3(mix(a,b,u.y)*e+.02),1.);}',blending:THREE.AdditiveBlending,depthWrite:false});
 const room=new THREE.Mesh(new THREE.SphereGeometry(30,32,24),new THREE.ShaderMaterial({side:1,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;gl_FragColor=vec4(mix(vec3(.10,.115,.12),vec3(.52,.56,.58),smoothstep(.1,.95,h)),1.);}'}));st.add(room);
 const box=(x,y,z,w,h,a,b)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),gm(a,b));m.position.set(x,y,z);m.lookAt(0,0,0);st.add(m)};
 box(-7,8,7,9,6,4,11);box(10,3,5,2.6,14,7,5);box(-11,0,1,2.2,14,5,7);box(3,-9,5,10,2,1.2,1.2);box(0,2,12,3,16,.7,1.6);box(5,9,-7,12,3,5,5);
 const p=new THREE.PMREMGenerator(ren);return p.fromScene(st,.012).texture}
