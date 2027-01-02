// Yol lentləri: həndəsə, materiallar, yaş/qar/çuxur görünüşü. Ton, aşınma, yamaq və gölməçə yerləri effektdir, mənbədən deyil.
import * as THREE from 'three';
import {M,terrainH,lift} from '../map.js';import {TAU} from '../geo.js';
import {KINDS,NT,OCT,LOW,edgeKind,listPotholes,potholeState} from '../surface.js';
const NP=16,NX=6;
export const roadU={uNs:{value:null},uRd:{value:new THREE.Vector3()},uPn:{value:0},uPh:{value:Array.from({length:NP},()=>new THREE.Vector4())},uXn:{value:0},uXr:{value:Array.from({length:NX},()=>new THREE.Vector4())},uRn:{value:0},uTm:{value:0}};   // uRd: yaş, gölməçə, qar
const f=v=>v.toFixed(5),oct=o=>`ns(vec2(P.x*${f(o[0])}-P.y*${f(o[1])}+${f(o[2])},P.x*${f(o[1])}+P.y*${f(o[0])}+${f(o[3])}))`;
// yağış damcısının su üzərində halqası (gölməçə və su səthi)
export const RIPPLE=`vec2 ripple(vec2 p,float t){vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 c=floor(p),f=fract(p)-.5;vec3 h=fract(sin(vec3(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3)),dot(c,vec2(419.2,371.9))))*43758.5);float T=fract(t*(.9+.5*h.z)+h.x);vec2 d=f-(h.yz-.5)*.5;float r=length(d)+1e-4,a=r-T*.42;s+=d/r*sin(a*58.)*smoothstep(.085,0.,abs(a))*(1.-T)*step(.12,h.x);p=p*1.37+vec2(5.3,2.1);}return s;}`;
// t: asph | grav | dirt | should | mark
export function roadShader(q,t){const as=t==='asph',mk=t==='mark',P={asph:[.56,.36,.9],grav:[.64,.72,1.2],dirt:[.55,.6,1.7],should:[.64,.75,1.2],mark:[.8,.4,.9]}[t];
 q.onBeforeCompile=s=>{Object.assign(s.uniforms,roadU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aR;varying vec4 vR;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vR;varying vec3 vW;uniform sampler2D uNs;uniform vec3 uRd;uniform int uPn;uniform vec4 uPh[${NP}];uniform int uXn;uniform vec4 uXr[${NX}];uniform float uRn,uTm;float gRl,gGv;vec2 gRp;float gPud,gDamp,gSn,gHo;vec3 gHn;
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNs,(i+f+.5)/256.).r*2.-1.;}${RIPPLE}`)
  .replace('#include <map_fragment>',t==='asph'||t==='grav'||t==='dirt'?`{vec2 q=vMapUv;vec4 A=texture2D(map,q),B=texture2D(map,vec2(q.y,-q.x)*.73+vec2(.37,.61));float w=smoothstep(-.35,.35,ns(vW.xz*.21+91.));vec4 c=mix(A,B,w);${t==='asph'?'float nr=1.-smoothstep(5.,26.,length(vW-cameraPosition));if(nr>0.){vec3 g=texture2D(map,q*5.3).rgb;c.rgb*=mix(1.,clamp(dot(g,vec3(.333))/max(.02,dot(textureLod(map,q,7.).rgb,vec3(.333))),.55,1.7),nr*.55);}':''}diffuseColor*=c;}`:'#include <map_fragment>')
  .replace('#include <color_fragment>',`#include <color_fragment>
{vec2 P=vW.xz;float fd=1.-smoothstep(70.,220.,length(vW-cameraPosition)),big=ns(P*.083+3.7),mid=ns(P*.37+19.3);
${as?`float age=vR.x,hw=vR.z<.01?9.:vR.z,ed=hw-abs(vR.y)+(ns(P*1.45)*.13+ns(P*4.1+7.)*.05)*fd;
diffuseColor.rgb*=mix(.9,1.5,age)*(1.+mix(.05,.13,age)*big+.05*mid*fd);
diffuseColor.rgb*=1.-.13*age*smoothstep(.5,.56,ns(P*.29+51.));
float la=hw>2.6?abs(abs(vR.y)-hw*.5):abs(vR.y);diffuseColor.rgb*=1.-.07*(1.-smoothstep(.12,.42,abs(la-.75)));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.333)))*1.9+.05,vR.w*step(.01,vR.z));
diffuseColor.a*=smoothstep(.1*age,.14+.3*age,ed);`:mk?`diffuseColor.a*=mix(.8,smoothstep(-.75,-.1,mid+.5*ns(P*3.1)),.75*fd+.1);`:`diffuseColor.rgb*=1.+.1*big+.07*mid*fd;`}
gPud=0.;if(uRd.y>0.){float lo=${f(LOW[0])}*${oct(OCT[0])}+${f(LOW[1])}*${oct(OCT[1])};gPud=smoothstep(.3,2.2,clamp((uRd.y*1.7-2.2-lo)*6.,0.,12.)*min(1.,uRd.y*4.)*${f(P[2])});}
gHo=0.;gHn=vec3(0.,1.,0.);for(int i=0;i<${NP};i++){if(i>=uPn)break;vec4 h=uPh[i];vec2 d=P-h.xy;float l=length(d)/h.z;if(l>1.3)continue;float u=l+.14*ns(P*5.3);float k=1.-smoothstep(.78,1.,u);if(k>gHo){gHo=k;float g=min(1.6,h.w/h.z*4.*u*max(0.,1.-u*u));gHn=normalize(vec3(-d.x/max(.01,l*h.z)*g,1.,-d.y/max(.01,l*h.z)*g));gPud=max(gPud,smoothstep(.15,.5,uRd.y*(1.3-u))*k);}}
${mk?'diffuseColor.a*=1.-gHo;':'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.46,.4),gHo);'}
gDamp=max(uRd.x,gPud);diffuseColor.rgb*=mix(1.,${f(P[0])},gDamp)*mix(1.,.72,gPud);
gSn=smoothstep(.95-uRd.z*1.25,1.25-uRd.z*1.25,.5+.28*big+.22*mid)*step(.01,uRd.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.77,.81),gSn*.93);gPud*=1.-gSn;
// dəmir yolu keçidi: rels başı və təkər arxı yolun öz səthindədir, ona görə maşının üstündən görünmür
gRl=0.;gGv=0.;for(int i=0;i<${NX};i++){if(i>=uXn)break;vec4 h=uXr[i];vec2 d=P-h.xy;float v=abs(dot(d,h.zw));if(v>30.)continue;float u=abs(d.y*h.z-d.x*h.w),w=max(fwidth(u),.002);gRl=max(gRl,clamp((.036+w*.5-abs(u-.76))/w,0.,1.)*min(1.,.072/w));gGv=max(gGv,clamp((.034+w*.5-abs(u-.69))/w,0.,1.)*min(1.,.068/w));diffuseColor.rgb*=1.-.22*(1.-smoothstep(.02,.16,abs(u-.76)));}
gGv*=1.-gRl;${mk?'diffuseColor.a*=1.-max(gRl,gGv);':'diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.012,.011,.01),gGv),mix(vec3(.30,.27,.24),vec3(.17,.12,.085),smoothstep(-.2,.5,ns(P*3.))*.35),gRl);'}
gRp=vec2(0.);if(uRn>.05&&gPud>.05&&fd>.5)gRp=ripple(P*3.1,uTm)*min(1.,uRn*.3)*gPud;}`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(mix(roughnessFactor,${f(P[1])},gDamp),.06,gPud),.85,gSn);roughnessFactor=mix(roughnessFactor,.27,gRl);`)
  .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.85,gRl);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,max(gPud*.97,max(gSn*.7,gDamp*.6))));if(gHo>0.)normal=normalize(mix(normal,normalize((viewMatrix*vec4(gHn,0.)).xyz+normal*.25),gHo*(1.-gPud)));if(gRl>0.)normal=normalize(mix(normal,nonPerturbedNormal,gRl));if(gRp.x!=0.||gRp.y!=0.)normal=normalize(normal+(viewMatrix*vec4(-gRp.x,0.,-gRp.y,0.)).xyz*.55);`)};
 q.customProgramCacheKey=()=>'road_'+t;return q}
export function roadMaterials(T,m){const x=new THREE.DataTexture(NT,256,256,THREE.RedFormat);x.wrapS=x.wrapT=THREE.RepeatWrapping;x.minFilter=x.magFilter=THREE.LinearFilter;x.unpackAlignment=1;x.needsUpdate=true;roadU.uNs.value=x;
 const road=(map,nm,off,extra={})=>new THREE.MeshStandardMaterial({map,normalMap:nm,roughness:.9,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-off,polygonOffsetUnits:-off*4,vertexColors:true,...extra});
 m.should=road(T.grav,null,1);m.grav=road(T.grav,T.gravN,2);m.dirt=road(T.grav,T.gravN,2);m.asph=road(T.asph,T.asphN,3,{roughness:.88,color:0xfffaf2});
 m.grav.color.setRGB(.92,.79,.6);m.dirt.color.setRGB(.66,.51,.33);m.should.color.setRGB(.66,.56,.42);
 m.mark=new THREE.MeshStandardMaterial({color:0xe9e7df,roughness:.7,transparent:true,opacity:.86,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-20});
 for(const k of['should','grav','dirt','asph','mark']){roadShader(m[k],k);m[k].userData.keep=1}}
let pv=-1,ux=1e9,uz=1e9;
// hər kadr: mühit + kameraya ən yaxın 16 çuxur
export function updateRoads(E,pos){roadU.uRd.value.set(E.wet,E.puddle,E.snowCover);roadU.uRn.value=E.rain;if(!pos||pv===potholeState.v&&Math.hypot(pos.x-ux,pos.z-uz)<4)return;pv=potholeState.v;ux=pos.x;uz=pos.z;
 {const x=M.xs.map(c=>[Math.hypot(c.x-ux,c.z-uz),c]).filter(c=>c[0]<260).sort((a,b)=>a[0]-b[0]).slice(0,NX);roadU.uXn.value=x.length;x.forEach(([,c],i)=>roadU.uXr.value[i].set(c.x,c.z,c.lx,c.lz))}
 const a=listPotholes().map(p=>[Math.hypot(p.x-ux,p.z-uz),p]).filter(p=>p[0]<150).sort((a,b)=>a[0]-b[0]).slice(0,NP);roadU.uPn.value=a.length;a.forEach(([,p],i)=>roadU.uPh.value[i].set(p.x,p.z,p.r,p.depth))}
// keçidə yaxın yerdə lent sıxlaşır ki, yoxuş hamar olsun
function refine(e,P){const X=M.xs.filter(c=>c.e===e||Math.hypot(c.x-P[0][0],c.z-P[0][1])<60);if(!X.length)return P;const o=[P[0]];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],d=Math.min(...X.map(c=>Math.hypot(c.x-(a[0]+b[0])/2,c.z-(a[1]+b[1])/2)));const n=d<18?5:d<26?2:1;for(let k=1;k<=n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}return o}
// --- yol lentləri üçün nöqtələr, chunk-lara bölünür
export function roadSamples(dens){const C=M.CH,B=new Map(),get=(x,z)=>{const k=Math.floor(x/C)+'_'+Math.floor(z/C);let a=B.get(k);if(!a)B.set(k,a={s:[],caps:[]});return a};
 for(const e of M.edges){if(e.br)continue;const P=refine(e,dens(e.p,5)),n=P.length,S=[];let d=0;for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;if(i)d+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);S.push([P[i][0],P[i][1],-(b[1]-a[1])/l,(b[0]-a[0])/l,d])}
  for(let i=1;i<n;i++)get((S[i][0]+S[i-1][0])/2,(S[i][1]+S[i-1][1])/2).s.push([e,S[i-1],S[i]])}
 const best=M.nodes.map(()=>null);for(const e of M.edges)for(const n of[e.a,e.b])if(!best[n]||e.s<best[n].s||e.s===best[n].s&&e.w>best[n].w)best[n]=e;M.nodes.forEach((n,i)=>best[i]&&get(n[0],n[1]).caps.push([n,best[i]]));return B}
export function roadChunk(q,mat,cx,cz){if(!q)return[];let RW=3;const T={should:[],asph:[],grav:[],dirt:[],mark:[]};for(const k in T)T[k]={p:[],u:[],c:[],r:[],i:[]};
 const rib=(t,a,b,prof,uS,al,shade,kd,hw=9)=>{const o=t.p.length/3,m=prof.length,ag=kd?kd.age:0,cn=kd?.id==='concrete'?1:0;for(const s of[a,b])for(let k=0;k<m;k++){const x=s[0]+s[2]*prof[k],z=s[1]+s[3]*prof[k];t.p.push(x-cx,terrainH(x,z)+.03+lift(x,z,Math.abs(prof[k]),RW),z-cz);t.u.push(prof[k]/uS,s[4]/uS);const g=shade?shade[k]:1;t.c.push(g,g,g,al?al[k]:1);t.r.push(ag,prof[k],hw,cn)}for(let k=0;k<m-1;k++)t.i.push(o+k,o+k+1,o+m+k,o+m+k,o+k+1,o+m+k+1)};
 const tp=e=>e.s===0?T.asph:e.s===1?T.grav:T.dirt;
 for(const[e,a,b]of q.s){const h=RW=e.w/2,cl=M.cls[e.c],w=cl==='path'?.5:1.5,kd=KINDS[edgeKind(e)];rib(T.should,a,b,[-h-w,-h+.3,0,h-.3,h+w],3,[0,.95,.95,.95,0]);
  if(e.s===0)rib(T.asph,a,b,[-h-.1,-h+.35,-h*.5,0,h*.5,h-.35,h+.1],4,null,[.78,.86,.96,1,.96,.86,.78],kd,h);else rib(tp(e),a,b,[-h-.2,-h*.62,-h*.34,0,h*.34,h*.62,h+.2],3,[0,1,1,.8,1,1,0],[1,.95,.78,1.1,.78,.95,1]);
  if(e.s===0&&(cl==='trunk'||cl==='primary'||cl==='tertiary')){const tr=9;if(a[4]>tr&&b[4]<e.len-tr){if(Math.floor(a[4]/5)%2===0)rib(T.mark,a,b,[-.06,.06],1);if(cl!=='tertiary'){rib(T.mark,a,b,[-h+.32,-h+.44],1);rib(T.mark,a,b,[h-.44,h-.32],1)}}}}
 for(const[n,e]of q.caps){const t=tp(e),R=e.w/2*1.02,o=t.p.length/3,kd=KINDS[edgeKind(e)],ag=e.s===0?kd.age:0,put=(x,z,g,al)=>{t.p.push(x-cx,terrainH(x,z)+.03+lift(x,z,Math.hypot(x-n[0],z-n[1]),e.w/2),z-cz);t.u.push(x/4,z/4);t.c.push(g,g,g,al);t.r.push(ag,0,9,kd.id==='concrete'?1:0)};put(n[0],n[1],1,1);for(let i=0;i<=14;i++){const a=i/14*TAU,c=Math.cos(a),s=Math.sin(a);put(n[0]+c*R*.86,n[1]+s*R*.86,.96,1);put(n[0]+c*R,n[1]+s*R,.9,0);if(i<14){const k=o+1+i*2;t.i.push(o,k+2,k,k,k+2,k+1,k+1,k+2,k+3)}}}
 const out=[];for(const[k,ro]of[['should',1],['dirt',2],['grav',3],['asph',4],['mark',5]]){const t=T[k];if(!t.i.length)continue;const g=new THREE.BufferGeometry(),A=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));A('position',t.p,3);A('normal',new Float32Array(t.p.length).map((_,i)=>i%3===1?1:0),3);A('uv',t.u,2);if(k!=='mark')A('color',t.c,4);A('aR',t.r,4);g.setIndex(t.i);const m=new THREE.Mesh(g,mat[k]);m.renderOrder=ro;m.receiveShadow=true;out.push(m)}return out}
