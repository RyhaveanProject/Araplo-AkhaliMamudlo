// Trafik AI (yol qrafı üzrə IDM sürücülər) + piyadalar
import * as THREE from 'three';
import {M,terrainH,nearRoad,edgeAt,ground} from './map.js';
import {NpcLights} from './lights.js';
import {byId,npcParts,geoFor,plateTexture,randPlate} from './cars.js';
const R=Math.random,pick=a=>a[R()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
const LIM={trunk:80,primary:70,secondary:60,tertiary:50,unclassified:42,residential:30,living_street:22,service:20,unknown:25,track:18};
const mix=['prius','prius','prius','vaz011','vaz011','vaz011','velar','rrst','tesla'];
export class Traffic{
 constructor(scene,world){this.scene=scene;this.w=world;this.cars=[];this.max=12;this.pmax=12;this.peds=[];this.night=0;this.uL={value:new THREE.Vector2(0,0)};
  // [adi, əyləc]: fənər parıltısı təpədəki lamp işarəsi ilə (1 ön, 2 arxa)
  this.bm=[0,1].map(b=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.28,side:THREE.DoubleSide,envMapIntensity:1.1}),u=b?{value:new THREE.Vector2(0,3.5)}:this.uL;m.onBeforeCompile=q=>{q.uniforms.uL=u;if(b)u.value=this.uB||=new THREE.Vector2(0,3.5);q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float lamp;varying float vLp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLp=lamp;');q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLp;uniform vec2 uL;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vLp>1.5?vec3(1.,.058,.0024)*uL.y:vLp>.5?vec3(1.,.87,.69)*uL.x:vec3(0.);')};m.customProgramCacheKey=()=>'npc';return m});
  this.wi={};this.indM=new THREE.MeshStandardMaterial({color:0xd98a2b,emissive:0xff8a00,emissiveIntensity:5,side:2});
  this.plates=[...Array(8)].map(()=>new THREE.MeshStandardMaterial({map:plateTexture(randPlate(R)),roughness:.5}));this.pg=new THREE.PlaneGeometry(.52,.112);
  this.pc={};this.ig=new THREE.SphereGeometry(.045,8,6);this.pedInit()}
 setNight(n){this.night=n;this.uL.value.set(n>.3?5:0,n>.3?.9:0);(this.uB||=new THREE.Vector2(0,3.5)).x=n>.3?5:0;for(const c of this.cars)this.glow(c)}
 setTail(o,b){if(o.br!==b){o.br=b;o.body.material=this.bm[b]}}
 glow(c){c.li.update(this.night,0,0,0)}
 make(){const C=byId(pick(mix)),col=pick(C.colors),P=npcParts(C),G=geoFor(C),o={C,g:new THREE.Group(),wheels:[]};const gs=P.of(col);o.P=P;o.near=gs[0];o.far=gs[1];o.body=new THREE.Mesh(gs[0],this.bm[0]);o.body.castShadow=true;o.br=0;o.g.add(o.body);
  // dönmə işıqları: fənərin yanında kiçik lampalar
  const ind=s=>{const g=new THREE.Mesh(this.indG(C,G,s),this.indM);g.visible=false;o.g.add(g);return g};o.il=ind(-1);o.ir=ind(1);
  const pm=pick(this.plates);o.pl=new THREE.Mesh(this.plG(C,G),pm);o.g.add(o.pl);
  {const b=G.b;o.li=new NpcLights(C,{head:[[-b.lampX,b.lampY,b.lampZ],[b.lampX,b.lampY,b.lampZ]],tail:[[-b.tailX,b.tailY,b.tailZ],[b.tailX,b.tailY,b.tailZ]]})}o.g.add(o.li.mesh);
  o.hl=C.L/2;o.hw=C.W/2;o.m=C.mass;o.v=0;o.vx=o.vz=0;o.out={};o.hitBy=(jx,jz,bx,bz,nx,nz,pen)=>{o.crash=7;o.cvx=(o.cvx||o.vx)+jx/o.m;o.cvz=(o.cvz||o.vz)+jz/o.m;const rx=bx-o.x,rz=bz-o.z;o.cw=clamp((o.cw||0)+(rz*jx-rx*jz)/(o.m*(C.L*C.L+C.W*C.W)/12),-4,4);o.x-=nx*pen*.5;o.z-=nz*pen*.5};this.scene.add(o.g);this.glow(o);return o}
 // bir neçə kiçik hissə bir həndəsədə, model başına bir dəfə
 join(L){const P=[],N=[],U=[],I=[];for(const g of L){const o=P.length/3,a=g.attributes;P.push(...a.position.array);N.push(...a.normal.array);U.push(...a.uv.array);for(const i of g.index.array)I.push(i+o)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
 indG(C,G,s){return this.pc['i'+s+C.id]||=this.join([[s*(G.b.lampX+.10),G.b.lampY,-C.L/2+.10],[s*(G.b.tailX+.05),G.b.tailY,C.L/2-.05]].map(p=>this.ig.clone().translate(...p)))}
 plG(C,G){return this.pc['p'+C.id]||=this.join([this.pg.clone().rotateY(Math.PI).translate(G.b.plateF[0],G.b.plateF[1],G.b.plateF[2]-.01),this.pg.clone().translate(G.b.plateR[0],G.b.plateR[1],G.b.plateR[2]+.01)])}
 // yaxın maşınların təkərləri: model başına bir instanced mesh; uzaqda təkər kuzanın içindədir
 wheelsUp(px,pz){const n={},[A,B]=this.mm,k=new THREE.Vector3();for(const o of this.cars){if(!o.g.visible)continue;const d=Math.hypot(o.x-px,o.z-pz),near=d<(o.lod?55:62);o.lod=near?0:1;const g=near?o.near:o.far;if(o.body.geometry!==g)o.body.geometry=g;o.pl.visible=d<70;if(!near)continue;const id=o.C.id,P=o.P;let W=this.wi[id];if(!W){W=this.wi[id]=new THREE.InstancedMesh(P.wheel,this.bm[0],160);W.frustumCulled=false;W.count=0;this.scene.add(W)}o.g.updateMatrix();
   for(let i=0;i<4;i++){const r=i%2,j=n[id]||0;if(j>=160)break;n[id]=j+1;A.makeRotationY((i<2?o.st||0:0)+(r?Math.PI:0)).setPosition(...P.pos[i]).premultiply(o.g.matrix);B.makeRotationX(r?o.rot:-o.rot).scale(k.setScalar(P.ks));W.setMatrixAt(j,A.multiply(B))}}
  for(const id in this.wi){const W=this.wi[id];W.count=n[id]||0;W.visible=W.count>0;W.instanceMatrix.needsUpdate=true}}
 spawn(o,px,pz,init){for(let t=0;t<14;t++){const a=R()*6.283,d=init?40+R()*260:170+R()*170,r=nearRoad(px+Math.cos(a)*d,pz+Math.sin(a)*d,60,true);if(!r.e||r.e.w<4.4||r.e.len<12)continue;const e=r.e,rev=e.o?0:R()<.5?1:0,s=R()*e.len;if(this.cars.some(c=>c!==o&&c.e===e&&Math.abs((c.rev?e.len-c.s:c.s)-(rev?e.len-s:s))<18))continue;edgeAt(e,s,rev,o.out);if(Math.hypot(o.out.x-px,o.out.z-pz)<(init?30:120))continue;o.e=e;o.rev=rev;o.s=s;o.v=5+R()*5;o.crash=0;o.cvx=o.cvz=o.cw=0;o.yaw=null;o.off=null;o.next=this.choose(e,rev);o.skill=.8+R()*.35;o.x=o.out.x;o.z=o.out.z;o.h=R();return true}return false}
 choose(e,rev){const n=rev?e.a:e.b,L=M.out[n].filter(([q])=>q!==e&&q.w>=4.2);if(!L.length)return null;let tw=0;for(const[q]of L)tw+=q.w*q.w;let k=R()*tw;for(const l of L){k-=l[0].w*l[0].w;if(k<=0)return l}return L[0]}
 update(dt,pl,on,pedsOn,blink){if(!(dt>0))return;const px=pl.x,pz=pl.z;const max=on?this.max:0;while(this.cars.length>max){const c=this.cars.pop();this.scene.remove(c.g);c.li.dispose()}if(this.cars.length<max){const c=this.make();if(this.spawn(c,px,pz,this.boot))this.cars.push(c);else{this.scene.remove(c.g);c.li.dispose()}}
  for(const o of this.cars){const d=Math.hypot(o.x-px,o.z-pz);blink=o.li.blinkOn(dt);if(d>380){this.spawn(o,px,pz);o.g.visible=false;continue}
   if(o.crash>0){ // vurulub: sürüşüb dayanır, qəza işıqları
    o.crash-=dt;const f=Math.exp(-dt*1.9);o.cvx*=f;o.cvz*=f;o.cw*=Math.exp(-dt*2.4);o.x+=o.cvx*dt;o.z+=o.cvz*dt;o.yaw+=o.cw*dt;o.vx=o.cvx;o.vz=o.cvz;o.v=0;o.il.visible=o.ir.visible=blink;this.setTail(o,1);
    if(o.crash<=0){const r=nearRoad(o.x,o.z,14,true);if(r.e&&d>9){o.e=r.e;const sd=r.e.d[r.i-1]+(r.e.d[r.i]-r.e.d[r.i-1])*r.t;edgeAt(r.e,sd,0,o.out);o.rev=!r.e.o&&(-Math.sin(o.yaw)*o.out.dx-Math.cos(o.yaw)*o.out.dz)<0?1:0;o.s=o.rev?r.e.len-sd:sd;o.next=this.choose(o.e,o.rev);edgeAt(o.e,o.s,o.rev,o.out);o.off=(o.x-o.out.x)*-o.out.dz+(o.z-o.out.z)*o.out.dx;o.cvx=o.cvz=0}else o.crash=d<9?1.5:.5;if(!r.e)this.spawn(o,px,pz)}this.pose(o,dt);continue}
   const e=o.e,lim=(e.ms||LIM[M.cls[e.c]]||25)/3.6*o.skill;let acc=1.7*(1-Math.pow(o.v/lim,4)),left=e.len-o.s;
   // döngə və qovşaq sürəti
   const look=Math.max(6,o.v*1.5);edgeAt(e,o.s,o.rev,o.out);const ox=o.out.dx,oz=o.out.dz;let nd;if(o.s+look<e.len)nd=edgeAt(e,o.s+look,o.rev,this.q||={});else if(o.next)nd=edgeAt(o.next[0],o.s+look-e.len,o.next[1],this.q||={});else nd=null;
   if(nd){const c=clamp(ox*nd.dx+oz*nd.dz,-1,1),ang=Math.acos(c),vt=Math.max(3.2,Math.min(lim,Math.sqrt(2.6*look/Math.max(.05,ang))));if(o.v>vt)acc=Math.min(acc,-(o.v-vt)*1.6)}
   if(!o.next&&left<14)acc=Math.min(acc,-o.v*o.v/(2*Math.max(1,left-3)));
   // öndəki maneə: başqa maşın, oyunçu, piyada
   const fx=ox,fz=oz;const gapTo=(x,z,hl,vx,vz,w)=>{const dx=x-o.x,dz=z-o.z,a=dx*fx+dz*fz,b=Math.abs(-dx*fz+dz*fx);if(a>0&&a<45&&b<w){const gap=Math.max(.3,a-o.hl-hl),vr=o.v-(vx*fx+vz*fz),s=2.6+Math.max(0,o.v*1.25+o.v*vr/5.2);acc=Math.min(acc,1.7*(1-Math.pow(o.v/lim,4)-(s/gap)**2))}};
   for(const c of this.cars)if(c!==o)gapTo(c.x,c.z,c.hl,c.vx,c.vz,1.9);gapTo(px,pz,2.4,pl.vx,pl.vz,2.1);for(const p of this.peds)if(p.on)gapTo(p.x,p.z,.3,0,0,1.5);
   if(o.v<.4&&Math.hypot(px-o.x,pz-o.z)<9&&acc<0)o.wait=(o.wait||0)+dt;else o.wait=0;o.honk=o.wait>2.5&&o.wait<2.5+dt*1.5;
   acc=clamp(acc,-8,1.8);o.v=Math.max(0,o.v+acc*dt);o.s+=o.v*dt;this.setTail(o,acc<-.7||o.v<.1?1:0);
   if(o.s>=e.len){if(o.next){o.s-=e.len;[o.e,o.rev]=o.next;o.next=this.choose(o.e,o.rev)}else if(o.v<1.2||o.s>e.len){if(d>130)this.spawn(o,px,pz);else if(!e.o){o.rev=o.rev?0:1;o.s=.5;o.v=0;o.next=this.choose(e,o.rev);o.off=-(o.off||0)}else o.s=e.len}}
   // dönüş siqnalı
   let tr=0;if(o.next&&left<32){const a=edgeAt(o.next[0],6,o.next[1],this.q2||={});tr=ox*a.dz-oz*a.dx}o.il.visible=blink&&tr<-.45;o.ir.visible=blink&&tr>.45;
   edgeAt(o.e,o.s,o.rev,o.out);const want=o.e.o?0:Math.min(o.e.w*.25,1.9);o.off=o.off===null?want:o.off+clamp(want-o.off,-1.2*dt*Math.max(.3,o.v*.3),1.2*dt*Math.max(.3,o.v*.3));
   const X=o.out.x-o.out.dz*o.off,Z=o.out.z+o.out.dx*o.off;const k=Math.min(1,dt*(3+o.v*.9)),fresh=o.yaw===null;const nx=fresh?X:o.x+(X-o.x)*Math.min(1,k*2.2),nz=fresh?Z:o.z+(Z-o.z)*Math.min(1,k*2.2);const ty=Math.atan2(-o.out.dx,-o.out.dz);if(fresh)o.yaw=ty;let dy=ty-o.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));o.st=clamp(dy*1.4,-.5,.5);o.yaw+=dy*k;o.vx=(nx-o.x)/dt;o.vz=(nz-o.z)/dt;const vm=Math.hypot(o.vx,o.vz);if(vm>40){o.vx=o.vz=0}o.x=nx;o.z=nz;this.pose(o,dt)}
  this.wheelsUp(px,pz);this.pedUpdate(dt,pl,pedsOn)}
 pose(o,dt){o.li.update(this.night,o.br===1,o.il.visible,o.ir.visible);const dx=-Math.sin(o.yaw),dz=-Math.cos(o.yaw),hw=o.C.wb/2,f=ground(o.x+dx*hw,o.z+dz*hw,(o.y??1e9)+1).h,b=ground(o.x-dx*hw,o.z-dz*hw,(o.y??1e9)+1).h,l=ground(o.x+dz*.7,o.z-dx*.7,(o.y??1e9)+1).h,r=ground(o.x-dz*.7,o.z+dx*.7,(o.y??1e9)+1).h;o.y=(f+b)/2;o.dx=dx;o.dz=dz;o.g.visible=true;o.g.position.set(o.x,o.y,o.z);o.g.rotation.set(Math.atan2(f-b,o.C.wb),o.yaw,Math.atan2(r-l,1.4),'YXZ');const sp=Math.hypot(o.vx,o.vz)*dt/o.C.rW;o.rot=(o.rot||0)+sp;}
 // ---------- piyadalar (instanced bədən hissələri)
 pedInit(){const N=this.PN=32,mat=(r=.9)=>new THREE.MeshStandardMaterial({roughness:r}),cap=(r,l,y)=>{const g=new THREE.CapsuleGeometry(r,l,4,8);g.translate(0,y,0);return g};const torso=cap(.17,.34,0);torso.scale(1.08,1,.68);const hd=new THREE.SphereGeometry(.112,14,12);hd.scale(.9,1.16,1);const hair=new THREE.SphereGeometry(.122,14,9,0,6.283,0,1.75);hair.scale(.93,1.12,1.03);hair.rotateX(.28);const foot=new THREE.BoxGeometry(.085,.07,.24);foot.translate(0,-.43,-.05);
  const parts={torso,hips:(()=>{const g=cap(.15,.06,0);g.scale(1.05,1,.72);return g})(),head:hd,hair,neck:cap(.05,.08,0),thigh:cap(.072,.34,-.2),shin:cap(.055,.34,-.2),foot,uarm:cap(.047,.22,-.14),farm:cap(.038,.22,-.13),hand:new THREE.SphereGeometry(.045,8,6).translate(0,-.29,0),skirt:(()=>{const g=new THREE.CylinderGeometry(.15,.27,.62,12,1,true);g.translate(0,-.3,0);return g})()};
  const cnt={torso:1,hips:1,head:1,hair:1,neck:1,thigh:2,shin:2,foot:2,uarm:2,farm:2,hand:2,skirt:1};this.pm={};for(const k in parts){const m=new THREE.InstancedMesh(parts[k],mat(k==='head'||k==='hand'||k==='neck'?.65:.9),N*cnt[k]);if(k==='skirt')m.material.side=2;m.frustumCulled=false;m.castShadow=k!=='hand'&&k!=='neck'&&k!=='foot';m.count=0;this.scene.add(m);this.pm[k]=m}
  const cl=['#31465f','#7a2e2b','#4c5a3f','#c9c2b1','#22252a','#8a6a46','#5d4a6b','#3e6f78','#b08a3c'],pt=['#23262c','#2f3a4d','#4a4238','#5b5b58'],sk=['#c99a78','#b98563','#dab08f','#a87452'],hr=['#1d1613','#2c211a','#4a3a2c','#8c8a86'];for(let i=0;i<N;i++)this.peds.push({on:false,x:0,z:0,ph:R()*6,c:new THREE.Color(pick(cl)),p:new THREE.Color(pick(pt)),sk:new THREE.Color(pick(sk)),h:new THREE.Color(pick(hr)),sc:.92+R()*.14,sp:1+R()*.5,fem:R()<.45,sd:1,yaw:0});
  this.mm=[new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4()]}
 pedSpawn(p,px,pz){for(let t=0;t<6;t++){const a=R()*6.283,d=this.boot?15+R()*110:70+R()*70,r=nearRoad(px+Math.cos(a)*d,pz+Math.sin(a)*d,40,true);if(!r.e||!['residential','living_street','tertiary','unclassified','primary'].includes(M.cls[r.e.c])||r.e.len<20)continue;const e=r.e,s=R()*e.len,o=edgeAt(e,s,0,{});
   if(!this.built(o.x,o.z))continue;p.e=e;p.s=s;p.rev=R()<.5?1:0;p.sd=R()<.5?1:-1;p.on=true;p.dodge=0;p.stand=R()<.18?4+R()*14:0;p.lat=e.w/2+.45;const q=edgeAt(e,p.rev?e.len-s:s,p.rev,{});p.x=q.x-q.dz*p.lat*p.sd;p.z=q.z+q.dx*p.lat*p.sd;p.yaw=Math.atan2(-q.dx,-q.dz);p.s=p.rev?e.len-s:s;return}}
 built(x,z){let n=0;this.w.obst.each(x,z,24,s=>{if(!s.t)n++});return n>6}
 pedUpdate(dt,pl,on){const max=on?Math.min(this.PN,this.pmax):0,T=this.pm,n={};for(const k in T)n[k]=0;const[A,B,C,D]=this.mm,tmp=new THREE.Color();const put=(k,m,c)=>{const i=n[k]++;T[k].setMatrixAt(i,m);T[k].setColorAt(i,c)};
  this.peds.forEach((p,i)=>{if(i>=max){p.on=false;return}if(!p.on){if(R()<.12||this.boot)this.pedSpawn(p,pl.x,pl.z);if(!p.on)return}const dx=p.x-pl.x,dz=p.z-pl.z,d=Math.hypot(dx,dz);if(d>165){p.on=false;return}
   const o=edgeAt(p.e,p.s,p.rev,p.o||={});let sp=p.sp;if(p.stand>0){p.stand-=dt;sp=0}
   // təhlükə: maşın üstünə gəlirsə kənara qaç
   const pv=Math.hypot(pl.vx,pl.vz),ap=pv>2.5?(dx*pl.vx+dz*pl.vz)/pv:0,lt=pv>2.5?Math.abs(dx*pl.vz-dz*pl.vx)/pv:99;if(ap>-1&&ap<pv*1.5+3&&lt<2.3){p.dodge=1.3;p.ds=(dx*-pl.vz+dz*pl.vx)>=0?1:-1;p.ux=-pl.vz/pv*p.ds;p.uz=pl.vx/pv*p.ds}
   let tx,tz,run=0;if(p.dodge>0){p.dodge-=dt;run=1;tx=p.x+p.ux*3;tz=p.z+p.uz*3;sp=4.6;p.stand=0}else{p.s+=sp*dt;if(p.s>p.e.len){const nx=M.out[p.rev?p.e.a:p.e.b].filter(([e])=>e!==p.e&&e.len>12);if(nx.length){const[e,r]=pick(nx);p.e=e;p.rev=r;p.s=0;p.lat=e.w/2+.45}else{p.rev=p.rev?0:1;p.s=0;p.sd=-p.sd}}tx=o.x-o.dz*p.lat*p.sd;tz=o.z+o.dx*p.lat*p.sd}
   let mx=tx-p.x,mz=tz-p.z,ml=Math.hypot(mx,mz);if(ml>.05){const st=Math.min(ml,(run?4.6:Math.max(sp,ml>1?1.6:sp))*dt);p.x+=mx/ml*st;p.z+=mz/ml*st;if(st>0.0005){const ty=Math.atan2(-mx,-mz);let q=ty-p.yaw;q=Math.atan2(Math.sin(q),Math.cos(q));p.yaw+=q*Math.min(1,dt*7)}}
   if(d<1.7&&pv>.3){const k=1.75-d;p.x+=dx/(d||1)*k;p.z+=dz/(d||1)*k}
   const mv=run?2.6:sp>0?1:0;p.ph+=dt*(run?11:sp*4.6);p.am=(p.am||0)+(mv-(p.am||0))*Math.min(1,dt*6);const am=p.am,sw=Math.sin(p.ph)*.52*Math.min(1.5,am),y=terrainH(p.x,p.z)+.03,s=p.sc;
   A.makeRotationY(p.yaw);A.scale(new THREE.Vector3(s,s,s));A.setPosition(p.x,y+(.92+Math.abs(Math.cos(p.ph))*.025*am-.02)*s,p.z);
   const at=(k,x,Y,z,c,rx=0)=>{B.makeRotationX(rx).setPosition(x,Y,z);C.multiplyMatrices(A,B);put(k,C,c)};at('hips',0,.02,0,p.p);at('torso',0,.32,0,p.c,-.04*am);at('neck',0,.60,0,p.sk);at('head',0,.735,-.01,p.sk);at('hair',0,.755,.012,p.h);if(p.fem)at('skirt',0,.05,0,p.p);
   for(const e of[-1,1]){const a=sw*e;B.makeRotationX(a).setPosition(e*.088,-.02,0);C.multiplyMatrices(A,B);put('thigh',C,p.fem?p.sk:p.p);B.makeRotationX(-Math.max(0,-Math.sin(p.ph*1+(e>0?0:Math.PI)+.9))*.75*Math.min(1.4,am)).setPosition(0,-.42,0);D.multiplyMatrices(C,B);put('shin',D,p.fem?p.sk:p.p);put('foot',D,tmp.set(0x1a1614));
    B.makeRotationX(-a*.85).setPosition(e*.225,.50,0);C.multiplyMatrices(A,B);put('uarm',C,p.c);B.makeRotationX(.18+.35*am*(run?2:1)).setPosition(0,-.27,0);D.multiplyMatrices(C,B);put('farm',D,p.fem?p.sk:p.c);put('hand',D,p.sk)}});
  for(const k in T){T[k].count=n[k];T[k].instanceMatrix.needsUpdate=true;if(T[k].instanceColor)T[k].instanceColor.needsUpdate=true}}
}
