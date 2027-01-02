// Tufan: ildırım (şaxəli kanal + səmanın işıqlanması), göy gurultusunun gecikməsi, uzaq yağış pərdəsi.
import * as THREE from 'three';
import {E} from './envstate.js';
import {S} from './settings.js';
const rnd=Math.random,OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n',cl=(v,a,b)=>v<a?a:v>b?b:v;
E.flash=0;E.flashDir={x:0,y:.4,z:-1};
export class Storm{
 constructor(scene){this.scene=scene;this.next=4;this.s=null;this.q=[];this.onThunder=null;
  const N=this.N=260,g=this.g=new THREE.BufferGeometry();this.P=new Float32Array(N*12);this.A=new Float32Array(N*8);g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('a',new THREE.BufferAttribute(this.A,2));const ix=[];for(let i=0;i<N;i++)ix.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);g.setIndex(ix);
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:0}},vertexShader:'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float k;void main(){float x=abs(v.x);float c=smoothstep(.16,.05,x)*3.+pow(max(0.,1.-x),3.)*.5;gl_FragColor=vec4(mix(vec3(.55,.62,1.),vec3(1.),smoothstep(.2,0.,x))*c*k*v.y,1.);'+OUT+'}'}));this.m.frustumCulled=false;this.m.visible=false;this.m.renderOrder=3;scene.add(this.m);
  // uzaq yağış: kameranın ətrafında iki silindr, hər birində müstəqil sütunlarda axan zolaqlar
  const a=new THREE.CylinderGeometry(1,1,1,40,1,true);this.cu={t:{value:0},k:{value:0},col:{value:new THREE.Vector3(1,1,1)},sl:{value:new THREE.Vector2()}};
  this.c=[[13,20,150,1],[30,44,230,.8]].map(([r,h,n,o],i)=>{const u={...this.cu,n:{value:n},o:{value:o},hh:{value:h},r:{value:r},sd:{value:i*17.3}};const m=new THREE.Mesh(a,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms:u,
   vertexShader:'uniform float r,hh;uniform vec2 sl;varying vec2 q;varying float y;void main(){q=uv;y=position.y;vec3 p=vec3(position.x*r,position.y*hh,position.z*r);p.xz-=sl*p.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:`uniform float t,k,n,o,hh,sd;uniform vec3 col;varying vec2 q;varying float y;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   float L(float n,float sp,float len,float s){float x=q.x*n,c=floor(x),f=fract(x)-.5,a=h(vec2(c,s)),v=(q.y*hh+t*sp*(.85+.3*a))/len+a*31.,r=floor(v),g=fract(v),b=h(vec2(c,r+s));float w=max(fwidth(x)*.8,.055);return step(b,k)*smoothstep(w,0.,abs(f-(h(vec2(r,c))-.5)*.6))*smoothstep(0.,.12,g)*smoothstep(.62,.2,g)*(.45+.55*h(vec2(b,c)))*min(1.,.11/w);}
   void main(){float a=(L(n,10.5,1.7,sd)+.7*L(n*1.7,9.,1.3,sd+5.))*o*.34;a*=smoothstep(.5,.28,abs(y));if(a<.004)discard;gl_FragColor=vec4(col,a);${OUT}}`}));m.frustumCulled=false;m.renderOrder=9;m.visible=false;scene.add(m);return m})}
 // ildırım yalnız tufanda: əl rejimi 'storm' və ya canlı məlumatda WMO 95–99
 static active(w){return !!w&&(w.storm||w.code>=95&&w.code<=99)}
 seg(i,a,b,w,cam,br){const d=T1.subVectors(b,a),s=T2.subVectors(a,cam).cross(d).normalize().multiplyScalar(w),P=this.P,A=this.A;[[a,-1],[a,1],[b,-1],[b,1]].forEach(([p,q],k)=>{const o=i*12+k*3;P[o]=p.x+s.x*q;P[o+1]=p.y+s.y*q;P[o+2]=p.z+s.z*q;A[i*8+k*2]=q;A[i*8+k*2+1]=br})}
 // orta nöqtə yerdəyişməsi ilə kanal + şaxələr
 bolt(cam,az,R,H0){let n=0;const line=(a,b,w,br,lv,jit)=>{let P=[a,b];for(let k=0;k<lv;k++){const Q=[P[0]];for(let i=1;i<P.length;i++){const m=P[i-1].clone().add(P[i]).multiplyScalar(.5),l=P[i-1].distanceTo(P[i])*jit;m.x+=(rnd()-.5)*l;m.y+=(rnd()-.5)*l*.4;m.z+=(rnd()-.5)*l;Q.push(m,P[i])}P=Q}for(let i=1;i<P.length&&n<this.N;i++)this.seg(n++,P[i-1],P[i],w,cam,br);return P};
  const x=cam.x+Math.cos(az)*R,z=cam.z+Math.sin(az)*R,top=new THREE.Vector3(x+(rnd()-.5)*R*.3,cam.y+H0,z+(rnd()-.5)*R*.3),bot=new THREE.Vector3(x,cam.y-25,z),w=R*.006,M=line(top,bot,w,1,6,.42);
  for(let b=0;b<5+rnd()*4;b++){const i=4+(rnd()*(M.length-14)|0),p=M[i],l=H0*(.12+rnd()*.28),q=p.clone();q.x+=(rnd()-.5)*l*1.7;q.z+=(rnd()-.5)*l*1.7;q.y-=l*(.5+rnd()*.5);line(p,q,w*.5,.45,4,.45)}
  this.g.setDrawRange(0,n*6);this.g.attributes.position.needsUpdate=this.g.attributes.a.needsUpdate=true}
 strike(cam,dir){const d=350*Math.pow(18,rnd()),vis=rnd()<.68,az=Math.atan2(dir.z,dir.x)+(rnd()<.7?(rnd()-.5)*1.5:(rnd()-.5)*6.28),n=1+(rnd()*3|0);this.s={t:0,n,p:Array.from({length:n},(_,i)=>i*(.11+rnd()*.12)),k:cl(1.25-d/8000,.3,1.15)*(vis?1:.7),vis};
  if(vis)this.bolt(cam,az,Math.min(900,350+d*.12),cl(520-d*.03,240,520));E.flashDir={x:Math.cos(az),y:.35,z:Math.sin(az)};this.q.push({t:d/343,d});this.last={d,vis}}
 update(dt,cam,w,speed,L,tier){const on=Storm.active(w),pos=cam.position;
  if(on&&dt>0){this.next-=dt;if(this.next<=0){this.next=5+rnd()*13;cam.getWorldDirection(T3);this.strike(pos,T3)}}else if(!on)this.next=2.5;
  let f=0;const s=this.s;if(s){s.t+=dt;for(const p of s.p){const a=s.t-p;if(a>=0)f=Math.max(f,Math.exp(-a*11))}f*=s.k;if(s.t>.9){this.s=null;f=0}}
  this.m.visible=!!(s&&s.vis&&f>.04);this.m.material.uniforms.k.value=Math.min(1,f*1.3)*1.6;E.flash=S.flash===false?Math.min(.12,f*.15):f;   // ayarlarda söndürülsə ekran parlamır, kanal görünür
  for(let i=this.q.length;i--;){const q=this.q[i];if((q.t-=dt)<=0){this.q.splice(i,1);this.onThunder?.(q.d)}}
  const r=E.rain,show=r>.25&&tier!=='low';this.cu.t.value=(this.cu.t.value+dt)%500;this.cu.k.value=cl(.1+r*.045,0,.85);this.cu.col.value.setScalar(L);
  this.c.forEach((m,i)=>{m.visible=show&&(i===0||r>1);if(m.visible)m.position.copy(pos)});
  if(show){const v=this.v||(this.v={x:0,z:0,p:pos.clone()});if(dt>0){const k=1-Math.exp(-dt*5);v.x+=(cl((pos.x-v.p.x)/dt,-45,45)-v.x)*k;v.z+=(cl((pos.z-v.p.z)/dt,-45,45)-v.z)*k}v.p.copy(pos);this.cu.sl.value.set(cl((v.x-E.wind.x)/-9.5,-1.6,1.6),cl((v.z-E.wind.z)/-9.5,-1.6,1.6))}}
}
const T1=new THREE.Vector3(),T2=new THREE.Vector3(),T3=new THREE.Vector3();
