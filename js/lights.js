// Avtomobil işıqları: yaxın/uzaq fara (bir real SpotLight + işıq naxışı teksturası), stop, əyləc, arxa, dönmə, gündüz işıqları.
// model.lamps = {head,drl,fog,tail,brake,rev,indL,indR: [material...]}; model.lampPos = {head,tail,rev: [[x,y,z],...]} (maşın fəzası, irəli -z)
import * as THREE from 'three';
import {E} from './envstate.js';
const HZ=1.5,ANG=42*Math.PI/180,HEAD=0,TAIL=1,BRAKE=2,REV=3,IL=4,IR=5,BEAM=6,NAMES=['head','tail','brake','rev','indL','indR'],clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},gs=(x,s)=>Math.exp(-x*x/(2*s*s));
// --- fara naxışı: 512² tekstura, mərkəz = optik ox. Yaxın işıq: kəsmə xətti ufuqdan 0.6° aşağı, sağa 15° qalxır (sağ hərəkət, ECE)
let CK=null;
function cookies(){if(CK)return CK;const N=512,T=Math.tan(ANG),mk=f=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const h=Math.atan((i+.5-N/2)/(N/2)*T)/Math.PI*180,v=Math.atan(-(j+.5-N/2)/(N/2)*T)/Math.PI*180,edge=1-ss(.82,.99,Math.hypot(i-N/2,j-N/2)/(N/2)),q=f(h,v)*edge,k=(j*N+i)*4,e=x=>{x=clamp(x,0,1);return 255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055)};d[k]=e(q);d[k+1]=e(q*.99);d[k+2]=e(q*(.96+.04*ss(0,-3,v)));d[k+3]=255}g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t};
 const low=(h,v)=>{const cut=-.6+(h>0?Math.min(h*.268,1.3):0),b=ss(cut+.22,cut-.3,v),z=Math.max(0,cut-v);return .006+b*(.55*gs(h-1.2,10)*Math.exp(-z/1.8)+.26*gs(h,20)*Math.exp(-z/5)+1.05*gs(h,21)*ss(1.2,5,z)*Math.exp(-z/15))};
 return CK=[mk(low),mk((h,v)=>.62*gs(h,8)*gs(v-.1,2.4)+.2*gs(h,17)*gs(v,4.5)+.75*low(h,v))]}
// --- halo və yerdəki əks-işıq: bütün lampalar bir mesh (1 draw call), kanalların gücü uniformda
const COL=[[1,.93,.80],[1,.05,.025],[1,.06,.03],[.95,.97,1],[1,.42,.04],[1,.42,.04],[1,.93,.80]],uFog={value:new THREE.Vector2(400,3000)};
// C: maşın, pos: lampPos (trafik üçün), cen: modelin öz lampa səthlərinin mərkəzləri {kanal:[[x,y,z,ölçü,istiqamət]]}.
// Oyunçunun maşınında lampanın özü yanır; halo yalnız onun üstündə yumşaq parıltıdır, ayrıca "dairə" çəkilmir
function glowMesh(C,pos,npc,cen){const P=[],Q=[],A=[],ix=[],quad=(c,ch,sz,dir,flat)=>{const o=P.length/3;for(const[a,b]of[[-1,1],[1,1],[-1,-1],[1,-1]]){flat?P.push(c[0]+a*sz[0]/2,c[1],c[2]-b*sz[1]/2):P.push(...c);Q.push(a,b);A.push(ch,flat?0:sz,dir,flat||0)}ix.push(o,o+2,o+1,o+2,o+3,o+1)},L=C.L/2;
 if(cen){for(const k in cen)for(const[x,y,z,w,d]of cen[k])quad([x+(+k===HEAD&&C.id==='prius'?Math.sign(x)*.09:0),y,z+d*.03],+k,Math.min(+k===HEAD?.36:.46,w*1.05+.1),d)}
 else{for(const p of pos.head){const s=Math.sign(p[0])||1;quad([p[0],p[1],p[2]-.1],HEAD,.5,-1);quad([p[0],p[1],p[2]-.1],s<0?IL:IR,.34,-1)}
 for(const p of pos.tail){const s=Math.sign(p[0])||1;quad([p[0],p[1],p[2]+.08],TAIL,.26,1);quad([p[0],p[1],p[2]+.1],BRAKE,.5,1);quad([p[0],p[1],p[2]+.1],s<0?IL:IR,.34,1)}
 for(const p of pos.rev||pos.tail)quad([p[0],p[1],p[2]+.09],REV,.3,1)}
 quad([0,.05,L+.7],TAIL,[C.W*2,3.4],0,1);quad([0,.055,L+.8],BRAKE,[C.W*2.2,3.8],0,1);quad([0,.06,L+1.2],REV,[C.W*2.3,5],0,1);for(const s of[-1,1])for(const z of[-L,L])quad([s*C.W*.62,.05,z],s<0?IL:IR,[2.2,2.2],0,1);
 if(npc)quad([0,.06,-L-8.5],BEAM,[7,16],0,2);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('q',new THREE.Float32BufferAttribute(Q,2));g.setAttribute('inf',new THREE.Float32BufferAttribute(A,4));g.setIndex(ix);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.5,npc?-6:0),npc?14:7);
 const I=new Array(7).fill(0),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30,uniforms:{core:{value:cen?0:1},I:{value:I},K:{value:COL.map(c=>new THREE.Vector3(...c))},uFog},
  vertexShader:`attribute vec2 q;attribute vec4 inf;uniform float I[7];uniform vec3 K[7];uniform vec2 uFog;uniform float core;varying vec2 vq;varying vec3 vc;varying float vf;
  void main(){int c=int(inf.x+.5);vec4 p=modelViewMatrix*vec4(position,1.);vq=q;vf=inf.w;float k=I[c];if(inf.w<.5){vec3 n=normalize((modelViewMatrix*vec4(0.,0.,inf.z,0.)).xyz);k*=smoothstep(.02,.75,dot(n,normalize(-p.xyz)));float sz=inf.y*(1.+min(-p.z*.006,1.2));if(core>.5)p.z+=.06;else{float s=1.-min(.5,.3/length(p.xyz));p.xyz*=s;sz*=s;}p.xy+=q*sz;}
  vc=K[c]*k*(1.-smoothstep(uFog.x*.6,uFog.y*.6,-p.z));gl_Position=k<.004?vec4(2.,2.,2.,1.):projectionMatrix*p;}`,
  fragmentShader:`varying vec2 vq;varying vec3 vc;varying float vf;uniform float core;void main(){float r=length(vq),a;if(vf>1.5){float y=vq.y*.5+.5;a=(1.-smoothstep(.15+.55*y,.45+.55*y,abs(vq.x)))*smoothstep(0.,.14,y)*pow(1.-y,1.6)*.11;}else{if(r>1.)discard;float k=1.-r;a=vf>.5?k*k*.055:(core>.5?k*k*k*.42+smoothstep(.2,0.,r)*.8:k*k*k*.3);}gl_FragColor=vec4(vc*a,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});const o=new THREE.Mesh(g,m);o.renderOrder=15;o.userData.I=I;return o}
// lampa materiallarının üçbucaqlarından mərkəz və en: sol/sağ, qabaq/arxa ayrıca
const CHN={head:HEAD,tail:TAIL,brake:BRAKE,rev:REV,indL:IL,indR:IR};
function centers(model){if(!model.lamps||!model.body)return null;const own=new Map();for(const k in CHN)for(const m of model.lamps[k]||[])if(m)(own.get(m)||own.set(m,new Set()).get(m)).add(CHN[k]);if(!own.size)return null;const R=model.group,inv=new THREE.Matrix4(),M=new THREE.Matrix4(),p=[0,1,2].map(()=>new THREE.Vector3()),e=new THREE.Vector3(),f=new THREE.Vector3(),B={};R.updateMatrixWorld(true);inv.copy(R.matrixWorld).invert();
 model.body.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,ms=[].concat(o.material),gr=ms.length>1?g.groups:[{start:0,count:1e9,materialIndex:0}];M.multiplyMatrices(inv,o.matrixWorld);const a=g.attributes.position,ix=g.index,N=ix?ix.count:a.count;for(const q of gr){const ch=own.get(ms[q.materialIndex]);if(!ch)continue;for(let i=q.start;i<Math.min(N,q.start+q.count);i+=3){for(let k=0;k<3;k++)p[k].fromBufferAttribute(a,ix?ix.getX(i+k):i+k).applyMatrix4(M);const A=e.subVectors(p[1],p[0]).cross(f.subVectors(p[2],p[0])).length();if(!(A>0))continue;const x=(p[0].x+p[1].x+p[2].x)/3,y=(p[0].y+p[1].y+p[2].y)/3,z=(p[0].z+p[1].z+p[2].z)/3;
   for(const c of ch){const key=c+'_'+Math.round(x/.3)+'_'+Math.round(y/.16)+(z<0?'f':'b'),b=B[key]||=[0,0,0,0,9,-9,9,-9,c,z<0?-1:1,z];b[0]+=x*A;b[1]+=y*A;b[2]+=z*A;b[3]+=A;b[4]=Math.min(b[4],x);b[5]=Math.max(b[5],x);b[6]=Math.min(b[6],y);b[7]=Math.max(b[7],y);b[10]=z<0?Math.min(b[10],z):Math.max(b[10],z)}}}});
 const out={},tot={};for(const k in B)tot[B[k][8]]=(tot[B[k][8]]||0)+B[k][3];for(const k in B){const b=B[k],c=b[8],d=b[9];if(b[3]<tot[c]*.1)continue;if(d>0&&c<IL&&b[1]/b[3]<model.g.tailY-.22)continue;/*bamperdəki əksetdirici*/if((c===HEAD)!==(d<0)&&c<IL)continue;/*fara arxada, stop qabaqda ola bilməz*/if(Math.abs(b[2]/b[3])<model.C.L*.3)continue;/*güzgü və qanaddakı təkrarlayıcı: halosuz*/(out[c]||=[]).push([b[0]/b[3],b[1]/b[3],b[2]/b[3],Math.max(b[5]-b[4],b[7]-b[6]),d])}return out}
const posOf=(m,C)=>m.lampPos||(b=>{const x=b.lampX,y=b.lampY,l=C.L/2,t=b.tailY;return{head:[[-x,y,-l],[x,y,-l]],tail:[[-x,t,l],[x,t,l]],rev:[[-x*.8,t,l],[x*.8,t,l]]}})(m.g);
const lampsOf=m=>m.lamps||(l=>({head:[l.head],drl:[l.drl],tail:[l.tail,l.tailHi],brake:[l.tail,l.tailHi],rev:[l.revl],indL:[l.indL],indR:[l.indFR]}))(m.lm);
const old=C=>C.bulb??/vaz|lada|2101|2107|21011/i.test(C.id);      // közərmə lampası: yavaş yanıb-sönür, gündüz işığı yoxdur
// --- səhnədə bir fara işığı: maşın dəyişəndə də qalır, işıqların sayı sabitdir (şeyder yenidən yığılmır)
function rig(scene){return scene.userData.carRig||=(()=>{const s=new THREE.SpotLight(0xfff1dc,0,110,ANG,.05,.55);s.map=cookies()[0];s.castShadow=false;s.shadow.camera.near=.05;s.userData.low=1;scene.add(s,s.target);return s})()}
// Dünya qurulan kimi çağır: ilk kompilyasiya düzgün işıq sayı ilə getsin
export const initCarLights=scene=>rig(scene);
const v=new THREE.Vector3();
// decay .55: 2–5 m-dəki divar gözqamaşdırıcı ağ olmur, 25 m-dən uzaq yol əvvəlki kimi işıqlıdır
export const LV={lo:150,hi:130};
export class CarLights{
 constructor(model,C,scene){this.m=model;this.C=C;this.scene=scene;this.spot=rig(scene);this.pos=posOf(model,C);this.glow=glowMesh(C,this.pos,false,centers(model)||undefined);model.group.add(this.glow);this.ch=new Float32Array(8);this.bt=0;this.blink=false;this.tick=0;this.old=old(C);this.drl=C.drl??!this.old;
  const h=this.pos.head;this.hp=[0,h.reduce((a,p)=>a+p[1],0)/h.length,Math.min(...h.map(p=>p[2]))]}
 // tick: 1 yandı, -1 söndü (rele səsi üçün), blink: dönmə lampası indi yanır
 update(dt,{mode=0,brake=0,reverse=0,left=0,right=0,hazard=0,night=E.night,fog=E.vis<1000}={}){
  const c=this.ch,l=left||hazard,r=right||hazard,was=this.blink;if(l||r){const k=(l?1:0)|(r?2:0);if(k!==this.lr){this.lr=k;this.bt=0}this.blink=this.bt*HZ%1<.5;this.bt+=dt}else{this.blink=false;this.lr=0}this.tick=this.blink===was?0:this.blink?1:-1;if(!l&&!r)this.tick=0;
  const want=[mode?1:0,mode?1:0,brake?1:0,reverse?1:0,l&&this.blink?1:0,r&&this.blink?1:0,mode===2?1:0,this.drl?(mode?.35:1):0];for(let i=0;i<8;i++){const t=this.old?(want[i]>c[i]?.05:.09):.012;c[i]+=(want[i]-c[i])*(1-Math.exp(-dt/t))}
  // lampa materialları: eyni material bir neçə rolda ola bilər, ən güclüsü qalır
  const M=this.mi||=new Map(),L=lampsOf(this.m);M.clear();const put=(a,x)=>{if(a)for(const m of a)if(m)M.set(m,Math.max(M.get(m)||0,x))};
  put(L.head,(c[0]*4.5+c[6]*4)*(this.C.id==='prius'?5:1)/*prius fənərinin teksturası tünddür*/);put(L.drl,c[7]*2);put(L.fog,fog&&mode?3*c[0]:0);put(L.tail,c[1]*1);put(L.brake,c[2]*4.2);put(L.rev,c[3]*3);put(L.indL,c[4]*5);put(L.indR,c[5]*5);for(const[m,x]of M)m.emissiveIntensity=x;
  if(this.m.pm)this.m.pm.emissiveIntensity=c[1]*.16*night;
  const g=this.glow.userData.I,n=.08+.92*night;g[0]=(c[0]*.45+c[6]*.4)*(.15+.85*night);g[1]=c[1]*.34*n;g[2]=c[2]*(.25+.55*night);g[3]=c[3]*.6*n;g[4]=c[4]*(.25+.4*night);g[5]=c[5]*(.25+.4*night);const F=this.scene.fog;if(F)uFog.value.set(F.near,F.far);
  // yolu işıqlandıran fara. Gündüz gözə demək olar dəymir
  const s=this.spot,o=this.m.group,hi=mode===2,ck=cookies()[hi?1:0];if(s.map!==ck)s.map=ck;s.distance=hi?190:110;s.color.setHex(this.old?0xffe2b8:0xfff5e8);s.intensity=c[0]*(hi?LV.hi:LV.lo)*(.04+.96*night);s.position.copy(v.set(0,this.hp[1]+.3,this.hp[2]-.06)).applyQuaternion(o.quaternion).add(o.position);s.target.position.copy(v.set(0,this.hp[1]+.3,this.hp[2]-20)).applyQuaternion(o.quaternion).add(o.position)}
 dispose(){this.m.group.remove(this.glow);this.glow.geometry.dispose();this.glow.material.dispose();this.spot.intensity=0}}
// --- trafik maşını: real işıq yoxdur; halo + yerdə saxta şüa (1 draw call)
export class NpcLights{
 constructor(C,lampPos){this.mesh=glowMesh(C,lampPos,true);this.old=old(C);this.hz=this.old?1.35+Math.random()*.25:1.5;this.t=Math.random()}
 blinkOn(dt){this.t+=dt;return this.t*this.hz%1<.5}
 update(night,brake,l,r,rev=0){const g=this.mesh.userData.I,h=night>.3?1:0;g[0]=h*(.25+.55*night);g[1]=h*.34*night;g[2]=brake?.25+.5*night:0;g[3]=rev?.5*night:0;g[4]=l?.25+.35*night:0;g[5]=r?.25+.35*night:0;g[6]=h*ss(.3,.95,night);this.mesh.visible=!!(h||brake||l||r||rev)}
 dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose()}}
