// Hava: canlı məlumat → E, yağış/qar, sıçrantı, təkər suyu və toz, ön şüşədə damcı, şüşəsilən, qar örtüyü
import * as THREE from 'three';
import {E} from './envstate.js';
import {S} from './settings.js';
import {ground} from './map.js';
import {Feed,Road,Wiper,MODES,CREDIT,NEUTRAL,sample,manual,snowAllowed,sinAlt,label} from './weather-core.js';
export {MODES,CREDIT};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=Math.random;
const Q={low:{drops:450,spl:36,fx:90,lay:1},medium:{drops:900,spl:70,fx:160,lay:2},high:{drops:1600,spl:120,fx:260,lay:2},ultra:{drops:2400,spl:180,fx:400,lay:2}};
const tier=()=>{const g=S.gfx||{},d=g.draw||750;return d<=500?'low':d<=800?'medium':d<=1200?'high':'ultra'};
const OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// Ortaq uniformlar (yol, torpaq, dam şeyderləri oxuya bilər)
export const weatherU={uWet:{value:0},uPuddle:{value:0},uSnow:{value:0},uRain:{value:0},uWTime:{value:0}};
// Yuxarı baxan səthləri qarla ağardır. MeshStandard/Lambert/Phong üçün; mövcud onBeforeCompile saxlanır
export function snowPatch(m,k=1){if(m.userData.snow)return m;m.userData.snow=true;const old=m.onBeforeCompile,key=old.toString()+'|snow'+k;m.onBeforeCompile=function(s,r){old.call(this,s,r);s.uniforms.uSnow=weatherU.uSnow;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSnow;').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nif(uSnow>.001){float sU=dot(normalize(normal),normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.93),smoothstep(.45,.8,sU)*uSnow*${k.toFixed(2)});}`)};m.customProgramCacheKey=()=>key;m.needsUpdate=true;return m}

// ---- təkərdən qalxan su və toz: bir Points, bir çəkiliş
export class WheelFx{
 constructor(scene){const n=this.n=Q[tier()].fx;this.i=0;this.p=Array.from({length:n},()=>({t:0,l:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:1,g:1,a:0}));const g=this.g=new THREE.BufferGeometry();this.pos=new Float32Array(n*3);this.dat=new Float32Array(n*3);g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('dat',new THREE.BufferAttribute(this.dat,3).setUsage(THREE.DynamicDrawUsage));
  this.u={uH:{value:700},uL:{value:1}};this.m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.u,vertexShader:'attribute vec3 dat;varying vec2 d;uniform float uH;void main(){d=dat.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(dat.x*uH*projectionMatrix[1][1]*.5/max(.5,-p.z),uH*.4);}',fragmentShader:'varying vec2 d;uniform float uL;void main(){float a=smoothstep(.5,.05,length(gl_PointCoord-.5))*d.x;if(a<.004)discard;gl_FragColor=vec4(mix(vec3(.66,.70,.74),vec3(.50,.41,.29),d.y)*uL,a);'+OUT+'}'}));this.m.frustumCulled=false;this.m.renderOrder=14;this.m.visible=false;scene.add(this.m);this.acc=0;this.live=0}
 put(x,y,z,vx,vy,vz,s,grow,life,a,dust){const p=this.p[this.i=(this.i+1)%this.n];p.x=x+(rnd()-.5)*.2;p.y=y;p.z=z+(rnd()-.5)*.2;p.vx=vx;p.vy=vy;p.vz=vz;p.s=s;p.g=grow;p.t=p.l=life;p.a=a;p.c=dust}
 // bir təkər: surf 0 asfalt,1 çınqıl,2 torpaq,3 ot
 wheel(x,y,z,vx,vz,surf,rear,dt,k=1){const sp=Math.hypot(vx,vz),snow=E.snowCover;if(sp<4)return;const wet=Math.max(E.wet*(surf?.35:1),E.puddle*.8);
  if(wet>.15&&sp>6){if(rnd()<dt*k*clamp((sp-4)*wet*(rear?4:1.8),0,60)){const q=rnd();this.put(x,y+.12,z,vx*.45+E.wind.x*.3+(rnd()-.5),.5+q*sp*.05,vz*.45+E.wind.z*.3+(rnd()-.5),.22,1.3+sp*.05,.45+q*.45,clamp(.12+wet*sp*.013,0,.42),0)}}
  else if(snow>.25){if(rnd()<dt*k*sp*.6*snow)this.put(x,y+.1,z,vx*.3+E.wind.x*.3,.5+rnd()*.5,vz*.3+E.wind.z*.3,.25,1.4,.9,.3,0)}
  else if((surf===1||surf===2)&&wet<.15&&rnd()<dt*k*sp*(surf===2?1.8:1.2)*(1-wet/.15)){const l=1.2+rnd()*1.3;this.put(x,y+.1,z,vx*.15+E.wind.x*.5+(rnd()-.5)*.6,.35+rnd()*.5,vz*.15+E.wind.z*.5+(rnd()-.5)*.6,.35,1.5,l,clamp(.12+sp*.016,0,.42),1)}}
 update(veh,En=E,dt=1/60){if(veh?.W&&dt>0){const f=veh.fwd(),y=veh.p[1]-veh.C.cgh;for(const w of veh.W)if(w.on)this.wheel(veh.p[0]-f[2]*w.x-f[0]*w.z,y,veh.p[2]+f[0]*w.x-f[2]*w.z,veh.v[0],veh.v[2],w.surf,!w.f,dt)}this.step(dt)}
 // başqa maşınlar (traffic.cars); addım əsas update-dədir
 traffic(cars,fx,fz,dt){for(const o of cars){const d=(o.x-fx)**2+(o.z-fz)**2;if(d>3600||Math.hypot(o.vx,o.vz)<5)continue;const s=ground(o.x,o.z,(o.y||0)+1).s;for(const q of[-1,1])this.wheel(o.x-o.dx*o.hl*.65-o.dz*o.hw*.8*q,o.y||0,o.z-o.dz*o.hl*.65+o.dx*o.hw*.8*q,o.vx,o.vz,s,true,dt,.7)}}
 step(dt){let live=0;const P=this.pos,D=this.dat;this.p.forEach((p,i)=>{if(p.t>0){p.t-=dt;live++;const dr=Math.exp(-dt*1.6);p.vx=E.wind.x*.5+(p.vx-E.wind.x*.5)*dr;p.vz=E.wind.z*.5+(p.vz-E.wind.z*.5)*dr;p.vy-=dt*(p.c?.35:1.8);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s+=p.g*dt}const k=Math.max(0,p.t/p.l);P[i*3]=p.x;P[i*3+1]=p.y;P[i*3+2]=p.z;D[i*3]=p.s;D[i*3+1]=p.a*k*Math.min(1,(1-k)*8);D[i*3+2]=p.c||0});this.live=live;this.m.visible=live>0;if(live)this.g.attributes.position.needsUpdate=this.g.attributes.dat.needsUpdate=true}
 dispose(){this.m.removeFromParent();this.g.dispose();this.m.material.dispose()}}

// ---- ön şüşə: damcılar + silinmə. Şüşə modelin öz üçbucaqlarından götürülür; tapılmasa sürücünün qarşısında müstəvi
const GV='varying vec2 g;void main(){g=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const GF=`varying vec2 g;uniform float uAcc,uRate,uPh,uSince,uGap,uT,uN,uL,uLay,uBlade,uUp;uniform vec4 uP[2];uniform vec2 uSw;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
// x: silinmədən keçən saniyə, y: neçənci gediş
vec2 wiped(vec2 c){vec2 r=vec2(1e4,0.);for(int i=0;i<2;i++){vec4 w=uP[i];vec2 d=c-w.xy;float l=length(d);if(w.z<=0.||l>w.z||l<w.z*.22)continue;float s=i==0?uSw.x:uSw.y;float a=atan(d.y,d.x)-w.w;a=mod(a*sign(s)+3.14159,6.28318)-3.14159;a/=abs(s);if(a<0.||a>1.)continue;
 float q=acos(1.-2.*a)/6.28318,t,n;if(uPh>=1.){t=q*uT+uSince;n=0.;}else if(uPh>=1.-q){t=(uPh-1.+q)*uT;n=2.;}else if(uPh>=q){t=(uPh-q)*uT;n=1.;}else{t=(uPh+q)*uT+uGap;n=0.;}
 if(t<r.x)r=vec2(t,n+uN*2.);}return r;}
vec4 lay(vec2 p,float cs,float id){p.y-=uUp*cs*.0;vec2 k=floor(p/cs);vec2 f=p/cs-k;float h1=h(vec3(k,id));vec2 w=wiped((k+.5)*cs);float sd=mod(w.y,97.);float a=h(vec3(k,id+sd+3.)),ex=min(uAcc,w.x*uRate);if(a>ex)return vec4(0.);
 float rr=(.13+.3*h1*h1)*min(1.,.5+(ex-a)*3.);vec2 c=.5+(vec2(h(vec3(k,id+sd+7.)),h(vec3(k,id+sd+11.)))-.5)*(1.-2.*rr);vec2 d=(f-c)/rr;d.y*=mix(1.,.72,uUp);float l=length(d),e=fwidth(l)+.12;return vec4(d,1.-smoothstep(1.-e,1.,l),1.);}
void main(){vec4 a=lay(g,.013,1.);vec4 b=uLay>1.5?lay(g+.0057,.0065,5.):vec4(0.);if(b.z>a.z)a=b;
 // damcı görüntünü tərs çevirir: aşağısı açıq, yuxarısı tünd
 float y=a.y*.5+.5;vec3 c=mix(vec3(.80,.86,.92),vec3(.16,.19,.21),smoothstep(.1,.95,y))+.5*smoothstep(.35,0.,length(a.xy-vec2(-.3,.45)));float al=a.z*mix(.30,.62,abs(a.y))*.9;c*=uL;
 if(uBlade>.5&&uPh<1.)for(int i=0;i<2;i++){vec4 w=uP[i];float s=i==0?uSw.x:uSw.y,an=w.w+s*(.5-.5*cos(6.28318*uPh));vec2 d=g-w.xy,x=vec2(cos(an),sin(an));float u=dot(d,x),v=abs(d.x*x.y-d.y*x.x),k=step(0.,u)*step(u,w.z)*(1.-smoothstep(.006,.009,v));c=mix(c,vec3(.015),k);al=max(al,k*.95);}
 if(al<.01)discard;gl_FragColor=vec4(c,al);${OUT}}`;
class Glass{
 constructor(){this.u={uAcc:{value:0},uRate:{value:0},uPh:{value:1},uSince:{value:99},uGap:{value:99},uT:{value:1.25},uN:{value:0},uL:{value:1},uLay:{value:1},uBlade:{value:1},uUp:{value:0},uP:{value:[new THREE.Vector4,new THREE.Vector4]},uSw:{value:new THREE.Vector2(1.6,1.6)}};
  this.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:this.u,vertexShader:GV,fragmentShader:GF,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});this.mesh=null;this.nodes=[];this.acc=0;this.model=null;this.source=''}
 clear(){for(const n of this.nodes)n.o.quaternion.copy(n.q);this.nodes=[];if(this.mesh){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh=null}}
 build(model){this.clear();this.model=model;this.ext=model?.ext||null;this.kids=model?.body?.children.length;if(!model?.body)return;const B=model.body,eye=model.g?.eye||model.eye||[-.37,1.15,0],C=model.C;B.updateWorldMatrix(true,true);const inv=new THREE.Matrix4().copy(B.matrixWorld).invert(),M=new THREE.Matrix4(),v=[0,1,2].map(()=>new THREE.Vector3()),n=new THREE.Vector3(),c=new THREE.Vector3(),T=[];
  B.traverse(o=>{if(!o.isMesh||o===this.mesh)return;for(let q=o;q&&q!==B;q=q.parent)if(!q.visible)return;const mt=[].concat(o.material);if(o!==model.glass&&!/glass|windscreen|windshield|vehglass/i.test([o.name,...mt.map(m=>m?.name)].join(' ')))return;const g=o.geometry,p=g.attributes.position,ix=g.index,N=ix?ix.count:p.count;M.multiplyMatrices(inv,o.matrixWorld);
   for(let i=0;i<N;i+=3){for(let k=0;k<3;k++)v[k].fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(M);c.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3);if(c.z>eye[2]-.12||c.z<eye[2]-1.9||c.y<eye[1]-.65||c.y>eye[1]+.5)continue;n.subVectors(v[1],v[0]).cross(M2.subVectors(v[2],v[0]));const A=n.length()/2;if(A<1e-7)continue;n.normalize();if(n.z>0)n.negate();if(-n.z<Math.abs(n.x)*1.15||n.y<.12||n.y>.97)continue;T.push({p:v.map(q=>q.clone()),A,n:n.clone(),c:c.clone()})}});
  const area=T.reduce((s,t)=>s+t.A,0),O=new THREE.Vector3(),nn=new THREE.Vector3();let P=[];
  if(area>.25&&area<4){for(const t of T){nn.addScaledVector(t.n,t.A);O.addScaledVector(t.c,t.A/area);P.push(...t.p)}nn.normalize();this.source='model'}
  else{nn.set(0,.5,-.866);O.set(0,eye[1]-.02,eye[2]-.72);this.source='plane'}
  nn.x=0;nn.normalize();const Y=new THREE.Vector3(0,-nn.z,nn.y);O.x=0;this.N=nn;this.O=O;this.Y=Y;
  if(!P.length){const w=(C?.W||1.8)*.38,a=.3,q=(x,y)=>new THREE.Vector3(x,0,0).add(O).addScaledVector(Y,y);P=[q(-w,-a),q(w,-a),q(w*.85,a),q(-w,-a),q(w*.85,a),q(-w*.85,a)]}
  const uv=[],ps=[],b=[9,9,-9,-9];for(const q of P){const d=q.clone().sub(O),x=d.x,y=d.dot(Y);uv.push(x,y);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);q.addScaledVector(nn,.003);ps.push(q.x,q.y,q.z)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));this.mesh=new THREE.Mesh(g,this.mat);this.mesh.name='hava_suse';this.mesh.renderOrder=13;this.mesh.visible=false;B.add(this.mesh);this.box=b;
  // standart sol-sükan cütü: uclar sağa yatır, yuxarı sola açılır (qabarit təxminidir)
  const hw=Math.max(-b[0],b[2]),hh=b[3]-b[1],P2=this.u.uP.value;P2[0].set(-hw*.72,b[1]-.02,Math.min(hh*1.0,hw*.95),.05);P2[1].set(hw*.02,b[1]-.02,Math.min(hh*.92,hw*.85),.05);this.u.uSw.value.set(1.62,1.62);this.u.uBlade.value=1;
  // modelin öz fırçaları: wiper_l / wiper_r, dönmə nöqtəsi node-un başlanğıcıdır. userData: {axis:[x,y,z] (valideyn oxları), sweep: rad}
  const bx=new THREE.Box3(),ctr=new THREE.Vector3(),pv=new THREE.Vector3(),pq=new THREE.Quaternion(),bq=B.getWorldQuaternion(new THREE.Quaternion());['wiper_l','wiper_r'].forEach((nm,i)=>{const o=B.getObjectByName(nm);if(!o)return;const ax=new THREE.Vector3();if(o.userData.axis)ax.set(...o.userData.axis).normalize();else ax.copy(nn).negate().applyQuaternion(bq).applyQuaternion(o.parent.getWorldQuaternion(pq).invert()).normalize();const sw=o.userData.sweep??1.6;this.nodes.push({o,q:o.quaternion.clone(),ax,sw});
   o.getWorldPosition(pv).applyMatrix4(inv);let R=0,best=null;const w=new THREE.Vector3();o.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;M.multiplyMatrices(inv,m.matrixWorld);for(let k=0;k<p.count;k+=Math.max(1,p.count>>9)){w.fromBufferAttribute(p,k).applyMatrix4(M).sub(pv);const X=w.x,Z=w.dot(Y),r=Math.hypot(X,Z);if(r>R){R=r;best=[X,Z]}}});if(best&&R>.15&&R<1.2){pv.sub(O);P2[i].set(pv.x,pv.dot(Y),R,Math.atan2(best[1],best[0]));this.u.uSw.value.setComponent(i,sw)}});
  if(this.nodes.length)this.u.uBlade.value=0;if(this.nodes.length===1)P2[this.nodes[0].o.name==='wiper_l'?1:0].z=0}
 update(dt,w,inside,rain,sp,L,lay){const m=this.model;if(m&&(m.ext!==this.ext&&m.ext||m.body.children.length!==this.kids+(this.mesh?1:0)))this.build(m);
  const r=rain+E.snow*.5;this.rate=r>.03?.1+.09*Math.min(r,14):0;this.acc=clamp(this.acc+dt*(this.rate*.35-(r>.03?0:(.006+sp*.0012)*(1+Math.max(0,E.temp)*.03))),0,1);
  for(const n of this.nodes)n.o.quaternion.setFromAxisAngle(n.ax,w.angle*n.sw).multiply(n.q);
  if(!this.mesh)return;const u=this.u;this.mesh.visible=inside&&(this.acc>.004||w.on);if(!this.mesh.visible)return;u.uAcc.value=this.acc;u.uRate.value=Math.max(this.rate,.02);u.uPh.value=w.ph;u.uSince.value=w.since;u.uGap.value=w.gap;u.uT.value=w.T;u.uN.value=w.n%48;u.uL.value=L;u.uLay.value=lay;u.uUp.value=clamp(sp/25,0,1)}}
const M2=new THREE.Vector3();

export class Weather{
 constructor(scene,renderer,o={}){this.scene=scene;this.r=renderer;this.feed=o.feed||new Feed(o);this.mode=o.mode||'live';this.road=new Road();this.wiper=new Wiper();this.glass=new Glass();this.fx=new WheelFx(scene);this.head=0;this.w={...NEUTRAL};this.lastT=null;this.first=true;this.time=0;this.cp=new THREE.Vector3(NaN);this.cv=new THREE.Vector3();this.off=new THREE.Vector3();this.pollT=0;this.kind='';this.build()}
 init(){globalThis.addEventListener?.('online',()=>{if(!/429/.test(this.feed.err)){this.feed.next=0;this.pollT=0}});const p=this.feed.poll();this.apply(0);return p||Promise.resolve(true)} // gözləmək vacib deyil
 // düşən damcı/qar: kameranın ətrafındakı qutuda dövr edən instansiyalar
 build(){this.q=Q[this.tier=tier()];this.rain?.removeFromParent();this.rain?.geometry.dispose();this.spl?.removeFromParent();this.spl?.geometry.dispose();const N=this.q.drops,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('sd',new THREE.InstancedBufferAttribute(Float32Array.from({length:N*4},rnd),4));g.instanceCount=0;
  const u=this.ru||={B:{value:new THREE.Vector3(18,11,18)},o:{value:new THREE.Vector3()},vr:{value:new THREE.Vector3(0,-7,0)},sn:{value:0},col:{value:new THREE.Vector4(1,1,1,.3)},cR:{value:new THREE.Matrix3()},cP:{value:new THREE.Vector3(0,-999,0)},cH:{value:new THREE.Vector3(.9,.7,2.3)},beam:{value:new THREE.Vector4(0,0,-1,0)},px:{value:.002},tm:{value:0}};
  this.rm||=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:u,vertexShader:`attribute vec4 sd;uniform vec3 B,o,vr,cP,cH;uniform mat3 cR;uniform float sn,px,tm;uniform vec4 beam;varying vec3 f;
   void main(){vec3 q=mod(sd.xyz*B+o,B)-B*.5;if(sn>.5){q.x+=sin(tm*1.3+sd.w*40.)*.25;q.z+=cos(tm*1.1+sd.w*31.)*.25;}vec3 dr=normalize(vr);float ln=sn>.5?0.:clamp(length(vr)*.022,.10,.75)*(.6+.8*sd.w);
   vec3 c=cR*(q-cP);bool inC=all(lessThan(abs(c),cH));float z=length(q);
   vec3 p;float w=max(sn>.5?.015+.017*sd.w:.0022+.0022*sd.w,z*px*(sn>.5?1.6:.9));
   if(sn>.5){vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);p=q+R*position.x*w+U*(position.y*2.-1.)*w;}
   else{vec3 s=normalize(cross(dr,q)+1e-5);p=q-dr*ln*position.y+s*position.x*w;}
   float a=smoothstep(.45,1.3,z)*(1.-smoothstep(B.x*.36,B.x*.5,length(q.xz)));float bm=beam.w*smoothstep(.90,.985,dot(normalize(q-cP),beam.xyz))*(1.-z/B.x);f=vec3(position.x,position.y*2.-1.,a*(1.+bm*4.));
   gl_Position=inC||a<.01?vec4(2.,2.,2.,1.):projectionMatrix*vec4(mat3(viewMatrix)*p,1.);}`,fragmentShader:`varying vec3 f;uniform vec4 col;uniform float sn;void main(){float a=sn>.5?smoothstep(1.,.35,length(f.xy)):(1.-f.x*f.x)*(1.-f.y*f.y);a*=col.a*f.z;if(a<.006)discard;gl_FragColor=vec4(col.rgb*max(1.,f.z),min(a,.9));${OUT}}`});
  this.rain=new THREE.Mesh(g,this.rm);this.rain.frustumCulled=false;this.rain.renderOrder=11;this.rain.visible=false;this.scene.add(this.rain);
  const n=this.q.spl,sg=new THREE.BufferGeometry();this.sp=new Float32Array(n*4).fill(-99);sg.setAttribute('position',new THREE.BufferAttribute(this.spP=new Float32Array(n*3),3));sg.setAttribute('b',new THREE.BufferAttribute(this.spB=new Float32Array(n).fill(-9),1));this.si=0;this.sa=0;
  this.sm||=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},uH:{value:700},col:{value:new THREE.Vector3(1,1,1)}},vertexShader:'attribute float b;uniform float t,uH;varying float k;void main(){k=(t-b)/.22;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=k<0.||k>1.?vec4(2.,2.,2.,1.):projectionMatrix*p;gl_PointSize=clamp(.13*uH*projectionMatrix[1][1]*.5/max(.5,-p.z),2.,60.);}',fragmentShader:`varying float k;uniform vec3 col;void main(){vec2 q=(gl_PointCoord-.5)*2.;float y=q.y-.15;float r=length(vec2(q.x,y*2.6)),R=.2+.75*k;float a=smoothstep(.16,0.,abs(r-R))*.7;float j=smoothstep(.14,.02,abs(abs(q.x)-R*.55))*step(q.y,.15)*smoothstep(-.9*sin(k*3.14),.1,q.y);a=max(a,j*.55)*(1.-k);if(a<.02)discard;gl_FragColor=vec4(col,a*.55);${OUT}}`});
  this.spl=new THREE.Points(sg,this.sm);this.spl.frustumCulled=false;this.spl.renderOrder=10;this.spl.visible=false;this.scene.add(this.spl);const f=this.fx;if(f.n!==this.q.fx){f.dispose();this.fx=new WheelFx(this.scene)}}
 setGfx(){if(tier()!==this.tier)this.build()}
 setCar(model){this.glass.build(model);this.glass.acc=E.rain>.05?.6:0}
 get wipers(){const w=this.wiper;return{on:w.on,angle:w.angle,phase:w.ph,mode:w.mode,speed:w.speed}} // angle 0..1; speed 0 sönük,1 fasiləli,2 yavaş,3 sürətli
 setWiper(m){this.wiper.mode=['auto','off','slow','fast'].includes(m)?m:'auto'}
 base(){return sample(this.feed.d,E.t)}
 canSnow(){return snowAllowed((this.base()||NEUTRAL).temp,E.t)}
 modes(){return MODES.filter(m=>m[0]!=='snow'||this.canSnow())}
 // false: bu rejim indi mümkün deyil (qar yalnız noyabr–mart və ≤2°C)
 setMode(m){if(!MODES.some(q=>q[0]===m)||m==='snow'&&!this.canSnow())return false;this.mode=m;this.lastT=null;return true}
 apply(dt){const t=E.t,b=this.base();if(this.mode==='snow'&&!snowAllowed((b||NEUTRAL).temp,t)){this.mode='live';this.lastT=null}
  const live=this.mode==='live',w=live?b||NEUTRAL:manual(this.mode,b||NEUTRAL),src=live?b?this.feed.src:'default':'manual',R=this.road,hop=this.lastT===null||Math.abs(t-this.lastT)>10*60e3;
  if(live){if(b){if(hop||this.data!==this.feed.d)this.road=Road.from(this.feed.d,t);else if(t>this.lastT)R.step((t-this.lastT)/1000,w,sinAlt(t))}else if(hop||src!==E.src)this.road=new Road()}
  else{if(hop&&this.mode!=='snow')R.pack=0;R.step(dt*(w.rain||w.snow?60:40),w,Math.max(.15,sinAlt(t)))} // əl rejimində yol tez islanır/quruyur
  this.data=this.feed.d;this.lastT=t;this.w=w;const now=this.feed.now();this.kind=live&&b?Math.abs(t-now)<H1?'indi':t<now?'keçmiş saat':'proqnoz':'';
  const k=this.first||live&&hop?1:1-Math.exp(-dt/2.5);this.first=false;for(const q of['temp','hum','cloud','rain','snow'])E[q]=Math.abs(w[q]-E[q])<1e-3?w[q]:lerp(E[q],w[q],k);E.vis=Math.exp(lerp(Math.log(E.vis),Math.log(w.vis),k));for(const q of['x','z','speed','gust'])E.wind[q]=lerp(E.wind[q],w.wind[q],k);
  const kr=this.road;E.wet=lerp(E.wet,kr.wet,k);E.puddle=lerp(E.puddle,kr.puddle,k);E.snowCover=lerp(E.snowCover,kr.snowCover,k);E.src=src;weatherU.uWet.value=E.wet;weatherU.uPuddle.value=E.puddle;weatherU.uSnow.value=E.snowCover;weatherU.uRain.value=E.rain}
 // HUD/ayarlar üçün mətn; mənbə həmişə açıq yazılır
 info(){const s=E.src,f=this.feed,hm=t=>new Date(t+4*36e5).toISOString().slice(11,16),age=f.d?hm(f.at):'';return{src:s,mode:this.mode,label:label(this.w),temp:Math.round(this.w.temp),wind:Math.round(this.w.wind.speed*3.6),kind:this.kind,source:s==='live'?`Canlı məlumat, ${age}`+(this.kind!=='indi'?` (${this.kind})`:''):s==='cache'?`Saxlanmış məlumat, ${age}`:s==='manual'?'Əl ilə seçilib':'Hava məlumatı yoxdur, neytral hava',err:f.err,credit:CREDIT}}
 update(dt,cam,focus,veh){this.pollT-=dt;if(this.pollT<=0){this.pollT=20;if(this.mode==='live'||!this.feed.d)this.feed.poll()}this.apply(dt);this.time=(this.time+dt)%600;weatherU.uWTime.value=this.time;
  const c=cam.position;if(!(this.cp.distanceToSquared(c)<400))this.cv.set(0,0,0);else if(dt>0){tv.subVectors(c,this.cp).divideScalar(dt);if(tv.lengthSq()<1e4)this.cv.lerp(tv,Math.min(1,dt*10))}this.cp.copy(c);
  const hpx=this.r.getDrawingBufferSize(s2).y,nt=E.night,L=lerp(1,.09,nt)*lerp(1,.8,E.cloud),sp=veh?Math.hypot(veh.v[0],veh.v[2]):0,u=this.ru,snow=E.snow>E.rain,amt=snow?E.snow/1.5:E.rain/8,on=amt>.006;
  let inside=false;if(veh){const C=veh.C;tq.set(...veh.q);tm4.makeRotationFromQuaternion(tq);u.cR.value.setFromMatrix4(tm4).transpose();tv.set(0,C.H*.5-C.cgh+.02,veh.zoff||0).applyQuaternion(tq);u.cP.value.set(veh.p[0]+tv.x-c.x,veh.p[1]+tv.y-c.y,veh.p[2]+tv.z-c.z);u.cH.value.set(C.W*.5,C.H*.5,C.L*.5);tv.copy(u.cP.value).negate().applyMatrix3(u.cR.value);inside=Math.abs(tv.x)<C.W*.5&&Math.abs(tv.y)<C.H*.5&&Math.abs(tv.z)<C.L*.3;tv.set(0,-.03,-1).applyQuaternion(tq);u.beam.value.set(tv.x,tv.y,tv.z,this.head?nt*(this.head===2?1:.7):0)}else u.cP.value.y=-999;this.inside=inside;
  this.rain.visible=on;if(on){const vy=snow?-1.1:-6.2-Math.min(2.5,E.rain*.15),k=snow?.9:.75,gu=1+.25*Math.sin(this.time*.7)*Math.min(1,(E.wind.gust-E.wind.speed)/6),vx=E.wind.x*k*gu,vz=E.wind.z*k*gu,B=u.B.value;tv.set(vx,vy,vz);this.off.addScaledVector(tv,dt);for(const a of['x','y','z']){this.off[a]=((this.off[a]%B[a])+B[a])%B[a];u.o.value[a]=(((this.off[a]-c[a])%B[a])+B[a])%B[a]}u.vr.value.copy(tv).sub(this.cv);u.sn.value=snow?1:0;u.tm.value=this.time;u.px.value=1.6/hpx;const l=snow?L*1.05:L*.85;u.col.value.set(l*.9,l*.95,l,snow?.95:.62);this.rain.geometry.instanceCount=Math.round(this.q.drops*clamp(Math.sqrt(amt),.12,1))}
  // sıçrantılar: kameranın qabağında 2–14 m
  const wetFall=!snow&&E.rain>.1;if(wetFall&&dt>0){this.spl.visible=true;this.sm.uniforms.t.value=this.time;this.sm.uniforms.uH.value=hpx;this.sm.uniforms.col.value.setScalar(L);this.sa+=dt*this.q.spl*4*clamp(E.rain/6,.1,1);cam.getWorldDirection(tv);const ya=Math.atan2(tv.z,tv.x);let m=Math.min(14,this.sa|0);this.sa=Math.min(1,this.sa-m);for(;m>0;m--){if(veh&&sp<9&&rnd()<.14){const C=veh.C,f=veh.fwd(),a=(rnd()-.5)*C.W*.62,b=(rnd()-.35)*C.L*.34,i=this.si=(this.si+1)%this.q.spl;this.spP.set([veh.p[0]-f[2]*a-f[0]*b,veh.p[1]-C.cgh+C.H+.01,veh.p[2]+f[0]*a-f[2]*b],i*3);this.spB[i]=this.time;continue}const a=ya+(rnd()-.5)*1.9,d=2+12*Math.sqrt(rnd()),x=c.x+Math.cos(a)*d+this.cv.x*.1,z=c.z+Math.sin(a)*d+this.cv.z*.1,g=ground(x,z,c.y);if(g.s===3&&rnd()<.75)continue;if(veh&&(x-veh.p[0])**2+(z-veh.p[2])**2<2.2)continue;const i=this.si=(this.si+1)%this.q.spl;this.spP.set([x,g.h+.03,z],i*3);this.spB[i]=this.time}const A=this.spl.geometry.attributes;A.position.needsUpdate=A.b.needsUpdate=true}else if(!wetFall)this.spl.visible=false;
  const w=this.wiper;w.update(dt,E.rain+E.snow*.5,this.glass.acc,veh?veh.engineOn!==false:false);this.glass.update(dt,w,inside,E.rain,sp,lerp(1,.12,nt)*lerp(1,.75,E.cloud),this.q.lay);
  this.fx.u.uH.value=hpx;this.fx.u.uL.value=lerp(1,.08,nt)*lerp(1,.75,E.cloud);this.fx.update(veh,E,dt)}
}
const H1=36e5,tv=new THREE.Vector3(),tq=new THREE.Quaternion(),tm4=new THREE.Matrix4(),s2=new THREE.Vector2();
