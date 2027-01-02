// Küçə və elektrik: 110 kV dayaqlar, yarımstansiya, rabitə dirəkləri, keçid nişanları, zebra, evlərə gedən xətlər
// Yer OSM-dəndir; hündürlük, dayaq forması, avadanlıq conf:'approx'. Məlumat: tools/gen/12-street.mjs
import * as THREE from 'three';
import {bumpH,terrainH,outerH,M} from '../map.js';
import {L,lin,wireMat} from '../geo.js';
const wireLV=wireMat(.02),wireHV=wireMat(.09),paintM=new THREE.MeshStandardMaterial({color:0xe9e7df,roughness:.7,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-24});
const ZN=[.52,.53,.52],CON=[.72,.71,.68],RED=lin('#c0201c'),WH=[1.15,1.15,1.12],BRN=[.19,.1,.07];
// xəritə şəbəkəsindən kənarda uzaq relyef görünür
const gy=(x,z)=>{const H=M.map.height,C=M.CH,x0=Math.ceil(H.ox/C)*C,z0=Math.ceil(H.oz/C)*C,x1=Math.floor((H.ox+(H.nx-1)*H.res)/C)*C,z1=Math.floor((H.oz+(H.nz-1)*H.res)/C)*C;return x<x0||x>x1||z<z0||z>z1?outerH(x,z):terrainH(x,z)};
// W: [x,y,z,...] cüt nöqtələr, chunk-a nisbi
const lines=(W,extra,m=wireHV)=>{if(!W.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(W,3));extra.push(new THREE.LineSegments(g,m))};
const sagL=(W,a,b,sag,n)=>{let p=a;for(let i=1;i<=n;i++){const t=i/n,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t),a[2]+(b[2]-a[2])*t];W.push(...p,...q);p=q}};
// iki nöqtə arasında nazik tir (iki çarpaz lent)
const bar=(G,a,b,r,c=ZN,l=L.metal)=>{const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=d.length()||1;d.divideScalar(n);const u=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s=u.cross(d).normalize(),t=s.clone().cross(d);for(const v of[s,t]){const o=[v.x*r,v.y*r,v.z*r],P=(q,k)=>[q[0]+o[0]*k,q[1]+o[1]*k,q[2]+o[2]*k];G.quad(P(a,-1),P(b,-1),P(b,1),P(a,1),l,c,0,0,n/3,.1)}};
// dördayaqlı qəfəs: prof=[[h,yarımen],...]
const lattice=(G,x,y,z,dx,dz,prof,r,step)=>{const P=(s,t,w,h)=>[x+dx*s*w-dz*t*w,y+h,z+dz*s*w+dx*t*w],C=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let k=0;k+1<prof.length;k++){const[h0,w0]=prof[k],[h1,w1]=prof[k+1],n=Math.max(1,Math.round((h1-h0)/step(w0)));for(let i=0;i<4;i++){const c=C[i],e=C[(i+1)%4];bar(G,P(...c,w0,h0),P(...c,w1,h1),r);for(let j=0;j<n;j++){const a=j/n,b=(j+1)/n,wa=w0+(w1-w0)*a,wb=w0+(w1-w0)*b,ha=h0+(h1-h0)*a,hb=h0+(h1-h0)*b,f=(i+j)%2;bar(G,P(...(f?c:e),wa,ha),P(...(f?e:c),wb,hb),r*.6)}}}};
// 110 kV ikidövrəli dayaq (П110-6 tipi, ölçülər təxmini): [travers hündürlüyü, qolu]
const ARMS=[[18.5,3.6],[22.5,4.9],[26.5,3.2]],TOP=31,INS=1.5;
const tip=(t,l,s)=>{const[h,w]=ARMS[l],dx=Math.cos(t[2]),dz=Math.sin(t[2]);return[t[0]-dz*w*s,gy(t[0],t[1])+h-(t[3]?0:INS),t[1]+dx*w*s]};   // t=[x,z,a,anker]
const portalPt=(p,k)=>{const dx=Math.cos(p[2]),dz=Math.sin(p[2]),u=k*p[3]*.32;return[p[0]+dx*u,gy(p[0],p[1])+p[4]-.9,p[1]+dz*u]};              // p=[x,z,a,en,h]
const rel=(p,cx,cz)=>[p[0]-cx,p[1],p[2]-cz];
const cross=(G,X,y,Z,f,dbl)=>{ // Müqəddəs Andrey xaçı; f: üzün baxdığı istiqamət
 const fx=Math.cos(f),fz=Math.sin(f),rx=-fz,rz=fx;G.post(X,y-.3,Z,dbl?3.35:3.05,.04,L.metal,ZN);const arm=(Y,s,o,l,w,c)=>{const ca=Math.cos(.5)*s,sa=Math.sin(.5),p=(u,v)=>{const a=ca*u-sa*s*v,b=sa*u+Math.cos(.5)*v;return[X+rx*a+fx*o,Y+b,Z+rz*a+fz*o]};s>0?G.quad(p(-l,-w),p(l,-w),p(l,w),p(-l,w),L.plaster,c,.1,.5,.4,.55):G.quad(p(l,-w),p(-l,-w),p(-l,w),p(l,w),L.plaster,c,.1,.5,.4,.55)};
 const full=Y=>{for(const s of[1,-1]){const o=.05+(s>0?0:.012);arm(Y,s,o,.6,.085,RED);arm(Y,s,o+.005,.5,.05,WH);arm(Y,s,-o,.6,.085,ZN)}};full(y+2.55);if(dbl)for(const s of[1,-1]){arm(y+2.2,s,.05,.6,.085,RED);arm(y+2.2,s,.055,.5,.05,WH)}};
const ring=(o,segs,r)=>segs.push({t:1,x:o.x,z:o.z,r,y:1e9});
export const kinds={
 // {a: xəttin istiqaməti, k:1 anker/künc, w:[[x,z,a,k]] növbəti dayaqlar, pw:[[x,z,a,en,h,tərəf]] portala enən naqillər}
 hvtower:{far(G,o,cx,cz,segs,extra){const X=o.x-cx,Z=o.z-cz,y=gy(o.x,o.z)-.3,dx=Math.cos(o.a),dz=Math.sin(o.a),b=o.k?2.6:2,W=[];lattice(G,X,y,Z,dx,dz,[[0,b],[17,.85],[27,.5],[TOP+.3,.06]],.07,w=>w*1.9+.3);
  for(const[h,w]of ARMS)for(const s of[-1,1]){const t=[X-dz*w*s,y+.3+h,Z+dx*w*s];for(const e of[-.6,.6]){bar(G,[X+dx*e-dz*.4*s,y+.3+h,Z+dz*e+dx*.4*s],t,.06);bar(G,[X+dx*e*.8-dz*.4*s,y+1.7+h,Z+dz*e*.8+dx*.4*s],t,.045)}if(!o.k)bar(G,t,[t[0],t[1]-INS,t[2]],.07,BRN,L.plaster)}
  for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]])G.box(X+dx*u*b-dz*v*b,y-.2,Z+dz*u*b+dx*v*b,dx,dz,.35,.7,.35,L.concrete,CON);
  const me=[o.x,o.z,o.a,o.k];for(const n of o.w||[]){const d=Math.hypot(n[0]-o.x,n[1]-o.z),sg=Math.min(10,d*d*8e-5),f=Math.cos(n[2]-o.a)<0?-1:1;for(let l=0;l<3;l++)for(const s of[-1,1])sagL(W,rel(tip(me,l,s),cx,cz),rel(tip(n,l,s*f),cx,cz),sg,12);sagL(W,[X,y+TOP+.3,Z],[n[0]-cx,gy(n[0],n[1])+TOP,n[1]-cz],sg*.75,10)}
  for(const p of o.pw||[])for(let l=0;l<3;l++)sagL(W,rel(tip(me,l,p[5]),cx,cz),rel(portalPt(p,(l-1)*(p[6]||1)),cx,cz),.5,6);
  lines(W,extra);for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]])segs.push({t:1,x:o.x+dx*u*b-dz*v*b,z:o.z+dz*u*b+dx*v*b,r:.35,y:1e9})}},
 // {a: tir boyunca, l: en, h, w:[[x,z,a,l,h]], tr:[[x,z]] transformatora enən naqil}
 portal:{far(G,o,cx,cz,segs,extra){const X=o.x-cx,Z=o.z-cz,y=gy(o.x,o.z),dx=Math.cos(o.a),dz=Math.sin(o.a),hl=o.l/2,W=[];for(const s of[-1,1]){G.post(X+dx*hl*s,y-.3,Z+dz*hl*s,o.h+.3,.2,L.concrete,CON);segs.push({t:1,x:o.x+dx*hl*s,z:o.z+dz*hl*s,r:.25,y:1e9})}
  for(const[e,h]of[[-.25,0],[.25,0],[0,.45]])bar(G,[X-dx*hl-dz*e,y+o.h+h-.1,Z-dz*hl+dx*e],[X+dx*hl-dz*e,y+o.h+h-.1,Z+dz*hl+dx*e],.05);const n=Math.round(o.l/1.1);for(let i=0;i<n;i++){const u=k=>-hl+o.l*k/n,e=i%2?.25:-.25;bar(G,[X+dx*u(i)-dz*e,y+o.h-.1,Z+dz*u(i)+dx*e],[X+dx*u(i+1),y+o.h+.35,Z+dz*u(i+1)],.03)}
  const me=[o.x,o.z,o.a,o.l,o.h];for(const k of[-1,0,1]){const p=rel(portalPt(me,k),cx,cz);bar(G,[p[0],p[1]+.85,p[2]],p,.07,BRN,L.plaster);for(const q of o.w||[])sagL(W,p,rel(portalPt(q,Math.cos(q[2]-o.a)<0?-k:k),cx,cz),.35,5);for(const t of o.tr||[])W.push(...p,t[0]+dx*k*.9-cx,gy(t[0],t[1])+4.9,t[1]+dz*k*.9-cz)}lines(W,extra)}},
 transformer:{far(G,o,cx,cz,segs){const X=o.x-cx,Z=o.z-cz,y=terrainH(o.x,o.z),dx=Math.cos(o.a),dz=Math.sin(o.a),at=(u,v)=>[X+dx*u-dz*v,Z+dz*u+dx*v],B=(u,h,v,a,b,c,l=L.metal,k=[.62,.66,.66])=>{const p=at(u,v);G.box(p[0],y+h,p[1],dx,dz,a,b,c,l,k,.4)};B(0,-.3,0,3.1,.75,2,L.concrete,CON);B(0,.45,0,2.1,2.5,.95);for(const s of[-1,1])for(let i=0;i<6;i++)B(-1.6+i*.64,.8,s*1.35,.07,1.9,.36);B(-1.1,3.5,0,1,.55,.3);B(-1.6,2.95,0,.06,.6,.06);B(-.6,2.95,0,.06,.6,.06);
   for(const k of[-.9,0,.9]){const p=at(k,.35),q=at(k,-.45);G.post(p[0],y+2.95,p[1],1.95,.1,L.plaster,BRN);G.post(q[0],y+2.95,q[1],.7,.07,L.plaster,BRN)}
   const c=[[-3.1,-2],[3.1,-2],[3.1,2],[-3.1,2]].map(q=>{const p=at(...q);return[p[0]+cx,p[1]+cz]});for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4];segs.push({t:0,ax:a[0],az:a[1],bx:b[0],bz:b[1],y:1e9})}}},
 // {p:[ax,az,bx,bz,darvaza,...]} yarımstansiya hasarı: beton dirək + tor
 meshfence:{near(G,o,cx,cz,segs){const P=o.p;for(let i=0;i<P.length;i+=5){const[ax,az,bx,bz,g]=P.slice(i,i+5),ya=terrainH(ax,az),yb=terrainH(bx,bz),l=Math.hypot(bx-ax,bz-az)||1,q=(t,h)=>[ax+(bx-ax)*t-cx,ya+(yb-ya)*t+h,az+(bz-az)*t-cz];segs.push({t:0,ax,az,bx,bz,y:Math.max(ya,yb)+2.2});for(const t of[0,1]){const p=q(t,-.3);G.post(p[0],p[1],p[2],2.6,.08,L.concrete,CON)}
   if(g){G.quad(q(0,.1),q(1,.1),q(1,2.15),q(0,2.15),L.gate,[.42,.46,.48],0,0,1,1);continue}for(const h of[.12,.6,1.1,1.6,2.1])G.quad(q(0,h-.014),q(1,h-.014),q(1,h+.014),q(0,h+.014),L.metal,ZN,0,0,1,.02);const n=Math.round(l/.5);for(let k=1;k<n;k++){const a=q(k/n,.12),d=(bx-ax)/l*.01,e=(bz-az)/l*.01;G.quad([a[0]-d,a[1],a[2]-e],[a[0]+d,a[1],a[2]+e],[a[0]+d,a[1]+1.98,a[2]+e],[a[0]-d,a[1]+1.98,a[2]-e],L.metal,ZN,0,0,.02,.6)}}}},
 // rabitə dirəyi: h təxmini; lat:1 qəfəs (OSM), 0 konstruksiya göstərilməyib -> boru
 mast:{far(G,o,cx,cz,segs){const X=o.x-cx,Z=o.z-cz,y=terrainH(o.x,o.z)-.2,w=o.lat?1.2:.3;if(o.lat)lattice(G,X,y,Z,1,0,[[0,w],[o.h*.75,.45],[o.h,.35]],.06,q=>q*1.6+.5);else{G.post(X,y,Z,o.h*.5,.3,L.metal,ZN);G.post(X,y+o.h*.5,Z,o.h*.5,.18,L.metal,ZN)}G.post(X,y+o.h,Z,3,.03,L.metal,ZN);for(let i=0;i<3;i++){const a=i*2.094+.4,c=Math.cos(a),s=Math.sin(a);G.box(X+c*.75,y+o.h-2.6,Z+s*.75,-s,c,.16,2.1,.08,L.plaster,[.95,.95,.93]);bar(G,[X,y+o.h-1.5,Z],[X+c*.75,y+o.h-1.5,Z+s*.75],.04)}ring(o,segs,w+.1)}},
 // {a: üzün baxdığı istiqamət (gələn sürücüyə), n: yol sayı}
 rxing:{near(G,o,cx,cz,segs){cross(G,o.x-cx,terrainH(o.x,o.z),o.z-cz,o.a,o.n>1);ring(o,segs,.08)}},
 // {a: yol istiqaməti, w: yol eni}
 zebra:{near(G,o,cx,cz,segs,extra){const p=[],ix=[],dx=Math.cos(o.a),dz=Math.sin(o.a),n=Math.floor((o.w-.3)/1),v0=-(n-1)/2;for(let i=0;i<n;i++)for(let k=0;k<4;k++){const b=p.length/3;for(const[u,v]of[[-2+k,-.25],[-1+k,-.25],[-1+k,.25],[-2+k,.25]]){const x=o.x+dx*u-dz*(v0+i+v),z=o.z+dz*u+dx*(v0+i+v);p.push(x-cx,terrainH(x,z)+.045+bumpH(x,z),z-cz)}ix.push(b,b+2,b+1,b,b+3,b+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);const m=new THREE.Mesh(g,paintM);m.receiveShadow=true;m.renderOrder=6;extra.push(m)}},
 // dirəkdən evə: p:[dirək x,z, divar x,z, h,...]  h divar bağlama nöqtəsi yerdən
 drops:{near(G,o,cx,cz,segs,extra){const W=[];for(let i=0;i<o.p.length;i+=5){const[a,b,c,d,h]=o.p.slice(i,i+5),A=[a-cx,terrainH(a,b)+7.1,b-cz],B=[c-cx,terrainH(c,d)+h,d-cz];sagL(W,A,B,Math.hypot(a-c,b-d)*.02,3)}lines(W,extra,wireLV)}}
};
