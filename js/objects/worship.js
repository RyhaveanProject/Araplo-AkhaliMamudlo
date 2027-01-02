// Məscid, kilsə, xaç, qəbiristanlıq.  Yerlər və konturlar realdır (features/09-worship.json, tools/09-worship.py);
// görünüş (rəng, günbəz, hündürlük, daşların sırası) təxminidir: conf approx. Yazı, ad, şəkil yoxdur.
import * as THREE from 'three';
import {terrainH,outerH,hash,M} from '../map.js';
import {TAU,L,lin,tint} from '../geo.js';
const drawn=(x,z)=>{const H=M.map.height,C=M.CH;return x>=Math.ceil(H.ox/C)*C&&x<=Math.floor((H.ox+(H.nx-1)*H.res)/C)*C&&z>=Math.ceil(H.oz/C)*C&&z<=Math.floor((H.oz+(H.nz-1)*H.res)/C)*C};
// çəkilən chunk-lardan kənarda uzaq relyefin 300 m-lik üçbucaqları
const far=(x,z)=>{const O=M.map.outer,R=O.res,u=(x-O.o)/R,v=(z-O.o)/R,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h=(p,q)=>outerH(O.o+p*R,O.o+q*R),h1=h(i+1,j),h2=h(i,j+1);if(a+b<1){const h0=h(i,j);return h0+(h1-h0)*a+(h2-h0)*b}const h3=h(i+1,j+1);return h3+(h2-h3)*(1-a)+(h1-h3)*(1-b)};
const gy=(x,z)=>drawn(x,z)?terrainH(x,z):far(x,z);
// üz n istiqamətinə baxsın deyə sıranı özü seçən dördbucaq/üçbucaq
const dot=(a,b,c,n)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];return(u[1]*w[2]-u[2]*w[1])*n[0]+(u[2]*w[0]-u[0]*w[2])*n[1]+(u[0]*w[1]-u[1]*w[0])*n[2]};
const quad=(G,n,a,b,c,d,l,col,u0=0,v0=0,u1=1,v1=1)=>dot(a,b,c,n)>=0?G.quad(a,b,c,d,l,col,u0,v0,u1,v1):G.quad(b,a,d,c,l,col,u1,v0,u0,v1);
const tri=(G,n,a,b,c,l,col,ua,ub,uc)=>dot(a,b,c,n)>=0?G.tri(a,b,c,l,col,ua,ub,uc):G.tri(b,a,c,l,col,ub,ua,uc);
const GLASS=[.415,.37,.465,.6],ASH=()=>tint('#d8bd8a',L.concrete),TRIM=[.93,.9,.83],LEAF=lin('#5a4331');
// çatma tağlı (k>1) və ya yarımdairə pəncərə/qapı: p(u,y,o) divar müstəvisi, o – divardan çıxma
const AR=[[-1,0],[-.92,.42],[-.66,.76],[-.34,.94],[0,1],[.34,.94],[.66,.76],[.92,.42],[1,0]];
function arch(G,n,p,u,y,w,h,k,o,l,col,glass){const r=w/2,rh=r*k,hb=h-rh,[a,b,c,d]=glass?GLASS:[0,0,w/3,h/3],U=(x,Y)=>[a+(c-a)*(x/w+.5),b+(d-b)*(Y/h)];
 quad(G,n,p(u-r,y,o),p(u+r,y,o),p(u+r,y+hb,o),p(u-r,y+hb,o),l,col,a,b,c,b+(d-b)*hb/h);const lq=G.l[G.l.length-1];   // tağ düzbucaqla eyni toxumu alır: gecə pəncərə bütöv yanır
 for(let i=0;i<8;i++){const q=j=>[AR[j][0]*r,hb+AR[j][1]*rh],s=q(i),t=q(i+1);tri(G,n,p(u,y+hb,o),p(u+s[0],y+s[1],o),p(u+t[0],y+t[1],o),lq,col,U(0,hb),U(...s),U(...t))}}
const win=(G,n,p,u,y,w,h,k,trim=TRIM)=>{arch(G,n,p,u,y-.1,w+.28,h+.24,k,.05,L.plaster,trim);arch(G,n,p,u,y,w,h,k,.09,L.plasterW,trim,1)};
const door=(G,n,p,u,y,w,h,k,trim=TRIM)=>{arch(G,n,p,u,y,w+.5,h+.28,k,.05,L.plaster,trim);arch(G,n,p,u,y,w,h,k,.1,L.wood,[.75,.62,.5])};
// fırlanma cismi: profil [[r,y],...]
function lathe(G,x,y,z,pr,n,l,col,ph=0,us=1){for(let i=0;i<n;i++){const a=ph+i/n*TAU,b=ph+(i+1)/n*TAU,m=(a+b)/2;for(let k=0;k+1<pr.length;k++){const[r0,y0]=pr[k],[r1,y1]=pr[k+1],p=(t,r,Y)=>[x+Math.cos(t)*r,y+Y,z+Math.sin(t)*r],N=[Math.cos(m)*(y1-y0),r0-r1,Math.sin(m)*(y1-y0)],s=Math.hypot(r1-r0,y1-y0)/3;
  if(r1<.01)tri(G,N,p(a,r0,y0),p(b,r0,y0),p(m,0,y1),l,col,[0,0],[us,0],[us/2,s]);else quad(G,N,p(a,r0,y0),p(b,r0,y0),p(b,r1,y1),p(a,r1,y1),l,col,0,0,us,s)}}}
const DOME=[[1,0],[1.04,.22],[.98,.5],[.8,.8],[.52,1.05],[.2,1.24],[.05,1.36],[0,1.62]];
// sadə aypara: nazik qövs, iki tərəfi açıq
function crescent(G,x,y,z,dx,dz,r,col){G.post(x,y-.1,z,.35,.03,L.metal,col);const c=y+.25+r,P=(t,q,o)=>[x+dx*Math.cos(t)*q,c+Math.sin(t)*q+o,z+dz*Math.cos(t)*q];for(let i=0;i<8;i++){const a=Math.PI*.5+.55+i/8*(TAU-1.1),b=Math.PI*.5+.55+(i+1)/8*(TAU-1.1),w=t=>r*(1-.34*Math.sin((t-Math.PI*.5-.55)/(TAU-1.1)*Math.PI));quad(G,[-dz,0,dx],P(a,w(a),0),P(a,r,0),P(b,r,0),P(b,w(b),0),L.metal,col,0,0,.05,.05)}}
const edges=p=>{const n=p.length/2,o=[];let A=0;for(let i=0;i<n;i++){const j=(i+1)%n;A+=p[i*2]*p[j*2+1]-p[j*2]*p[i*2+1]}for(let i=0;i<n;i++){const j=(i+1)%n,ax=p[i*2],az=p[i*2+1],bx=p[j*2],bz=p[j*2+1],l=Math.hypot(bx-ax,bz-az);if(l<.1)continue;const dx=(bx-ax)/l,dz=(bz-az)/l,s=A>0?1:-1;o.push({ax,az,bx,bz,l,dx,dz,nx:dz*s,nz:-dx*s})}return o};
const base=p=>{let a=1e9,b=-1e9;for(let i=0;i<p.length;i+=2){const h=gy(p[i],p[i+1]);a=Math.min(a,h);b=Math.max(b,h)}return[a-.4,b+.3]};
const collide=(p,segs)=>{for(const e of edges(p))segs.push({t:0,ax:e.ax,az:e.az,bx:e.bx,bz:e.bz,y:1e9})};
const plane=(e,cx,cz)=>(u,y,o)=>[e.ax-cx+e.dx*u+e.nx*o,y,e.az-cz+e.dz*u+e.nz*o];
// ---------- məscid: real kontur, sadə kənd məscidi. v: 0 alçaq uzunsov, 1 uzunsov daş, 2 iri, qısa minarəli
const MS=[{h:3.5,l:L.plaster,c:[.95,.93,.86],roof:'#8f9694',dome:'#9aa6a4',dr:.95},{h:3.8,l:L.concrete,c:'#c8b48c',roof:'#7d8a80',dome:'#6f8a7c',dr:1.1},{h:4.6,l:L.plaster,c:[.97,.92,.8],roof:'#8a9296',dome:'#7c9488',dr:1.9,min:1}];
function mosque(G,o,cx,cz,segs){const S={...(MS[o.v]||MS[0])};if(typeof S.c==='string')S.c=tint(S.c,S.l);const [by,fl]=base(o.p),top=fl+S.h,E=edges(o.p),c=Math.cos(o.a),s=Math.sin(o.a);collide(o.p,segs);let f=E[0];for(const e of E)if((e.nx*c+e.nz*s)*e.l>(f.nx*c+f.nz*s)*f.l)f=e;
 for(const e of E){const p=plane(e,cx,cz),n=[e.nx,0,e.nz],l=e.l;quad(G,n,p(0,by,.06),p(l,by,.06),p(l,fl,.06),p(0,fl,.06),L.stone,[.62,.6,.56],0,0,l/3,(fl-by)/3);quad(G,[0,1,0],p(0,fl,.06),p(l,fl,.06),p(l,fl,0),p(0,fl,0),L.concrete,[.7,.68,.64],0,0,l/3,.03);
  quad(G,n,p(0,fl,0),p(l,fl,0),p(l,top,0),p(0,top,0),S.l,S.c,0,0,l/3,S.h/3);quad(G,n,p(0,top-.3,.07),p(l,top-.3,.07),p(l,top,.07),p(0,top,.07),L.plaster,TRIM,0,.5,l/3,.6);
  const m=Math.max(1,Math.round(l/2.9)),dk=e===f?m>>1:-1;if(l>2.4)for(let i=0;i<m;i++){const u=(i+.5)*l/m;if(i===dk){door(G,n,p,u,fl,1.5,2.5,1.25);const q=p(u,by,.75);G.box(q[0],by,q[2],e.dx,e.dz,1.3,fl-by-.02,.7,L.concrete,[.72,.7,.66],.33);const t=p(u,by,1.6);G.box(t[0],by,t[2],e.dx,e.dz,1.3,(fl-by)*.5,.2,L.concrete,[.68,.66,.62],.33)}else win(G,n,p,u,fl+.85,.95,S.h>4?2.3:1.75,1.3)}}
 // dördyamaclı sac dam, üstündə kiçik günbəz
 const[ox,oz,ol,ow,oa]=o.o,dx=Math.cos(oa),dz=Math.sin(oa),X=ox-cx,Z=oz-cz,ov=.45,a=ol/2+ov,w=ow/2+ov,rh=Math.min(2,ow*.2),r=Math.max(.02,a-w),Q=(u,v,y)=>[X+dx*u-dz*v,y,Z+dz*u+dx*v],rc=tint(S.roof,L.rmetal),e=top-.05,sl=Math.hypot(w,rh)/3;
 const A=Q(-a,w,e),B=Q(a,w,e),C=Q(a,-w,e),D=Q(-a,-w,e),P=Q(-r,0,e+rh),R=Q(r,0,e+rh),U=[0,1,0],hi=(p,q,t,y)=>{const i=G.p.length/3;quad(G,U,p,q,t,y,L.rmetal,rc,0,0,a*2/3,sl);const k=(a-r)/3,f=G.u[i*2]===0;G.u[i*2+4]+=f?-k:k;G.u[i*2+6]+=f?k:-k};
 hi(A,B,R,P);hi(C,D,P,R);tri(G,U,B,C,R,L.rmetal,rc,[0,0],[w*2/3,0],[w/3,sl]);tri(G,U,D,A,P,L.rmetal,rc,[0,0],[w*2/3,0],[w/3,sl]);
 G.quad(D,C,B,A,L.wood,[.8,.75,.68],0,0,a*2/3,w*2/3);      // karnizin altı
 const dc=tint(S.dome,L.metal),y0=e+rh*.55,dy=rh*.45+.55;lathe(G,X,y0,Z,[[S.dr,0],[S.dr,dy]],8,L.plaster,TRIM,oa+TAU/16,.5);lathe(G,X,y0+dy,Z,[[S.dr*1.12,0],...DOME.map(([p,q])=>[S.dr*p,S.dr*q*.86+.03])],12,L.metal,dc,0,.3);crescent(G,X,y0+dy+S.dr*1.39,Z,c*-1*0+-s,c,.2,dc);
 if(S.min){ // qısa minarə: giriş divarının künclərindən birində, konturun içində
  const k=plane(f,cx,cz)(.95,0,-.95),mx=k[0],mz=k[2];lathe(G,mx,top-.4,mz,[[.8,0],[.8,rh+1]],8,S.l,S.c,oa+TAU/16,.35);const y=top+rh+.6;lathe(G,mx,y,mz,[[.95,0],[.95,.16],[.6,.16]],8,L.plaster,TRIM,oa+TAU/16,.3);for(let i=0;i<8;i++){const t=oa+i/8*TAU;G.post(mx+Math.cos(t)*.62,y+.16,mz+Math.sin(t)*.62,1.5,.06,L.plaster,TRIM)}lathe(G,mx,y+1.62,mz,[[.95,0],[.9,.08],[.45,.9],[0,2]],8,L.metal,dc,oa+TAU/16,.25);crescent(G,mx,y+3.55,mz,-s,c,.16,dc)}}
// ---------- kilsə: rotonda (real dairəvi kontur), ortada konus damlı baraban (OSM building:part roof:shape=cone), qərbdə giriş
function church(G,o,cx,cz,segs){const ST=ASH(),[by,fl]=base(o.p),H=4.9,top=fl+H,[qx,qz,qr]=o.drum,Cx=qx-cx,Cz=qz-cz,rl=L.rmetal,rc=tint('#6a7570',rl),ring=edges(o.ring),pw=o.porch,c=Math.cos(o.a),s=Math.sin(o.a);collide(o.p,segs);
 const dY=top+1.75,dT=dY+4,N=ring.length,up=(x,z,k)=>[x-cx+(x-cx-Cx)/Math.hypot(x-qx,z-qz)*k,z-cz+(z-cz-Cz)/Math.hypot(x-qx,z-qz)*k];
 ring.forEach((e,i)=>{const p=plane(e,cx,cz),n=[e.nx,0,e.nz],l=e.l,inP=e.nx*c+e.nz*s>.9&&l>3;   // girişlə birləşən tərəf
  quad(G,n,p(-.03,by,.1),p(l+.03,by,.1),p(l+.03,fl,.1),p(-.03,fl,.1),L.stone,[.68,.64,.56],0,0,l/3,(fl-by)/3);quad(G,n,p(0,fl,0),p(l,fl,0),p(l,top,0),p(0,top,0),L.concrete,ST,i*.8,0,i*.8+l/3,H/3);
  quad(G,n,p(-.06,top-.32,.16),p(l+.06,top-.32,.16),p(l+.06,top,.16),p(-.06,top,.16),L.plaster,[.9,.84,.7],0,.5,l/3,.6);
  if(!inP&&i%2)win(G,n,p,l/2,fl+1.5,.5,2,1,[.92,.86,.72]);
  // halqanın üstündəki maili dam: kənardan barabana
  const A=up(e.ax,e.az,.4),B=up(e.bx,e.bz,.4),f=(x,z)=>{const d=Math.hypot(x-qx,z-qz);return[Cx+(x-qx)/d*qr*.98,dY,Cz+(z-qz)/d*qr*.98]};quad(G,[0,1,0],[A[0],top-.04,A[1]],[B[0],top-.04,B[1]],f(e.bx,e.bz),f(e.ax,e.az),rl,rc,i*.5,0,i*.5+.6,1.1)});
 const K=12,ph=o.a+TAU/24,pr=qr/Math.cos(Math.PI/K);lathe(G,Cx,dY-.5,Cz,[[pr,0],[pr,dT-dY+.5]],K,L.concrete,ST,ph,.68);lathe(G,Cx,dT-.3,Cz,[[pr+.16,0],[pr+.22,.3]],K,L.plaster,[.9,.84,.7],ph,.7);
 for(let i=0;i<K;i++){const t=ph+(i+.5)/K*TAU,nx=Math.cos(t),nz=Math.sin(t),p=(u,y,q)=>[Cx+nx*(qr+q)-nz*u,y,Cz+nz*(qr+q)+nx*u];i%3===2?win(G,[nx,0,nz],p,0,dY+.95,.42,2.2,1,[.92,.86,.72]):arch(G,[nx,0,nz],p,0,dY+.6,1.25,2.85,1,.05,L.concrete,ST.map(v=>v*.88))}
 const ch=5.2;lathe(G,Cx,dT,Cz,[[pr+.45,-.1],[0,ch]],K,rl,tint('#5f6b66',rl),ph,.8);lathe(G,Cx,dT,Cz,[[pr+.45,-.1],[pr,-.02]],K,L.plaster,TRIM,ph,.5);
 const g=[.95,.8,.42],y=dT+ch-.3,X=Cx-s*0,Z=Cz;G.box(X,y,Z,-s,c,.045,1.45,.045,L.plaster,g,.2);G.box(X,y+.9,Z,-s,c,.38,.09,.045,L.plaster,g,.2);
 // giriş hissəsi: real düzbucaqlı, ikiyamaclı dam
 const V=[pw[0],pw[1]],W=[pw[2],pw[3]],w=Math.hypot(W[0]-V[0],W[1]-V[1]),mx=(V[0]+W[0])/2,mz=(V[1]+W[1])/2,ux=(W[0]-V[0])/w,uz=(W[1]-V[1])/w,len=Math.hypot(mx-qx,mz-qz)-Math.sqrt(Math.max(0,(Math.hypot(o.ring[0]-qx,o.ring[1]-qz))**2-(w/2)**2))+.25,h=3.3,T=fl+h,gr=1.35,F=(u,d,y)=>[mx-cx+ux*u-c*d,y,mz-cz+uz*u-s*d],hw=w/2,n=[c,0,s];
 quad(G,n,F(-hw,0,by),F(hw,0,by),F(hw,0,T),F(-hw,0,T),L.concrete,ST,0,0,w/3,(T-by)/3);tri(G,n,F(-hw,0,T),F(hw,0,T),F(0,0,T+gr),L.concrete,ST,[0,0],[w/3,0],[w/6,gr/3]);
 for(const q of[-1,1]){const m=[ux*q,0,uz*q];quad(G,m,F(hw*q,0,by),F(hw*q,len,by),F(hw*q,len,T),F(hw*q,0,T),L.concrete,ST,0,0,len/3,(T-by)/3);quad(G,[ux*q,1,uz*q],F((hw+.3)*q,-.3,T-.16),F((hw+.3)*q,len+1,T-.16),F(0,len+1,T+gr+.04),F(0,-.3,T+gr+.04),rl,rc,0,0,(len+1.3)/3,1)}
 door(G,n,(u,y,q)=>F(u,-q,y),0,fl,1.5,2.5,1,[.92,.86,.72]);const sp=F(0,-.8,by);G.box(sp[0],by,sp[2],ux,uz,1.5,fl-by-.02,.8,L.stone,[.7,.66,.58],.33)}
// ---------- işıqlı yaşıl xaç (OSM: luminous, light:colour=green). Hündürlük təxminidir
let CM;function cross(G,o,cx,cz,segs,extra){const x=o.X??o.x,z=o.Z??o.z,y=gy(x,z);G.box(x-cx,y-1.5,z-cz,1,0,1.1,2,1.1,L.concrete,[.75,.73,.68],.33);
 if(o.lt===0){const c=tint('#b9b7ae',L.metal);G.box(x-cx,y+.5,z-cz,1,0,.18,7,.18,L.metal,c,.33);G.box(x-cx,y+5.4,z-cz,0,1,1.7,.36,.18,L.metal,c,.33);return}   // işıqlı olması mənbədə yoxdur
 if(!CM){CM=new THREE.MeshStandardMaterial({color:0x9fc4a6,emissive:0x0fc545,emissiveIntensity:.2,roughness:.6});CM.userData.shared=1}
 const b=(w,h,d,Y)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x-cx,Y,z-cz);return g},a=b(.36,7,.36,y+4),c=b(.36,.36,3.4,y+5.6),g=new THREE.BufferGeometry();
 for(const k of['position','normal','uv'])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array([...a.attributes[k].array,...c.attributes[k].array]),a.attributes[k].itemSize));g.setIndex([...a.index.array,...[...c.index.array].map(i=>i+24)]);a.dispose();c.dispose();
 const m=new THREE.Mesh(g,CM);m.castShadow=true;m.onBeforeRender=(r,s)=>{const f=s.fog?.color;if(f)CM.emissiveIntensity=f.r+f.g+f.b<.35?1.15:f.b<.5?.6:.15};extra.push(m);segs.push({t:1,x,z,r:1.2,y:1e9})}
// ---------- qəbiristanlıq: real hüdud boyu alçaq tor hasar, yola baxan darvaza, sadə daşlar
const IRON=[.34,.35,.34],FH=1.35;
function fence(G,o,cx,cz,segs){const f=o.f||[];for(let i=0;i<f.length;i+=4){const[ax,az,bx,bz]=f.slice(i,i+4),ya=gy(ax,az)-.05,yb=gy(bx,bz)-.05,A=(t,h)=>[ax-cx+(bx-ax)*t,ya+(yb-ya)*t+h,az-cz+(bz-az)*t];segs.push({t:0,ax,az,bx,bz,y:Math.max(ya,yb)+FH});
  G.post(ax-cx,ya-.3,az-cz,FH+.4,.045,L.metal,IRON);if(f[i+4]!==bx||f[i+5]!==bz)G.post(bx-cx,yb-.3,bz-cz,FH+.4,.045,L.metal,IRON);for(const h of[.22,.75,1.28])G.quad(A(0,h-.022),A(1,h-.022),A(1,h+.022),A(0,h+.022),L.metal,IRON,0,0,1,.02)}
 if(o.gate){const[x,z,a,w]=o.gate,c=Math.cos(a),s=Math.sin(a),y=gy(x,z);segs.push({t:0,ax:x-c*w,az:z-s*w,bx:x+c*w,bz:z+s*w,y:y+2});for(const k of[-1,1]){const X=x+c*w*k,Z=z+s*w*k;G.box(X-cx,gy(X,Z)-.4,Z-cz,c,s,.22,2.35,.22,L.stone,[.85,.82,.75],.4);G.box(X-cx,gy(X,Z)+1.95,Z-cz,c,s,.28,.1,.28,L.concrete,[.75,.73,.68],.3);
   const q=(u,h)=>[x-cx+c*u*k,y+h,z-cz+s*u*k],u0=.05,u1=w-.26;for(const h of[.2,.95,1.62])G.quad(q(u0,h),q(u1,h),q(u1,h+.06),q(u0,h+.06),L.metal,IRON,0,0,.5,.03);for(let i=0;i<=8;i++){const u=u0+(u1-u0)*i/8,t=i%8?.022:.04;G.quad(q(u-t,.15),q(u+t,.15),q(u+t,1.72),q(u-t,1.72),L.metal,IRON,0,0,.02,.5)}}}}
// daş: kürsü çərçivə + baş daşı (üstü sadə tağ və ya düz). Yerli +x baş tərəfdir
const SG={};function stone(round){if(SG[round])return SG[round];const p=[],n=[],c=[],ix=[],q=(a,b,d,e,N,v)=>{const o=p.length/3;p.push(...a,...b,...d,...e);for(let i=0;i<4;i++){n.push(...N);c.push(v,v,v)}ix.push(o,o+1,o+2,o,o+2,o+3)};
 const bx=(x0,x1,y0,y1,z,v,t=v)=>{q([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,1],v);q([x1,y0,-z],[x0,y0,-z],[x0,y1,-z],[x1,y1,-z],[0,0,-1],v);q([x1,y0,z],[x1,y0,-z],[x1,y1,-z],[x1,y1,z],[1,0,0],v);q([x0,y0,-z],[x0,y0,z],[x0,y1,z],[x0,y1,-z],[-1,0,0],v);q([x0,y1,z],[x1,y1,z],[x1,y1,-z],[x0,y1,-z],[0,1,0],t)};
 bx(-.95,.8,-.3,.2,.42,.8,.62);const O=round?[[-.32,.72],[-.24,.9],[0,1.04],[.24,.9],[.32,.72]]:[[-.36,.96],[.36,.96]],a=.82,b=.94,P=[[-(round?.32:.36),-.3],...O,[round?.32:.36,-.3]];
 for(const[x,s]of[[b,1],[a,-1]]){const o=p.length/3;for(const[z,y]of P){p.push(x,y,z);n.push(s,0,0);c.push(1,1,1)}for(let i=1;i+1<P.length;i++)s<0?ix.push(o,o+i,o+i+1):ix.push(o,o+i+1,o+i)}
 for(let i=0;i+1<P.length;i++){const[z0,y0]=P[i],[z1,y1]=P[i+1],l=Math.hypot(z1-z0,y1-y0);q([a,y0,z0],[b,y0,z0],[b,y1,z1],[a,y1,z1],[0,(z1-z0)/l,-(y1-y0)/l],.9)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return SG[round]=g}
let GM;const TONE=['#85827a','#918d82','#77756e','#6e6e6b','#9c978a','#48494d','#35363a','#82796a'].map(c=>new THREE.Color(c));
function graves(G,o,cx,cz,segs,extra){const g=o.g;if(!g?.length)return;GM||=(()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});m.userData.shared=1;return m})();
 const n=g.length/2,m=new THREE.InstancedMesh(stone(o.rel==='muslim'?1:0),GM,n),mx=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),p=new THREE.Vector3(),s=new THREE.Vector3();
 for(let i=0;i<n;i++){const x=g[i*2],z=g[i*2+1],A=Math.round(x*10),B=Math.round(z*10),h=hash(A,B),h2=hash(B,A);q.setFromAxisAngle(up,-o.a+(h-.5)*.12);m.setMatrixAt(i,mx.compose(p.set(x-cx,gy(x,z),z-cz),q,s.set(.9+h2*.2,.72+h*.5,.9+h2*.25)));m.setColorAt(i,TONE[h2*TONE.length|0])}
 m.castShadow=m.receiveShadow=true;extra.push(m)}
// qəbir üstü talvar: real kiçik kontur, 4–6 dirək, alçaq sac dam
function canopy(G,o,cx,cz,segs){const[ox,oz,l,w,a]=o.o,c=Math.cos(a),s=Math.sin(a),y=gy(ox,oz),H=2.35,X=ox-cx,Z=oz-cz,Q=(u,v,h)=>[X+c*u-s*v,y+h,Z+s*u+c*v],rc=tint(['#8d9693','#7f8a80','#9a8f84'][hash(Math.round(ox*10),Math.round(oz*10))*3|0],L.rmetal),U=l>4.6?[-1,0,1]:[-1,1];
 for(const i of U)for(const j of[-1,1]){const p=Q(i*(l/2-.2),j*(w/2-.2),0),h=gy(p[0]+cx,p[2]+cz);G.post(p[0],h-.3,p[2],y-h+H+.3,.055,L.metal,IRON);segs.push({t:1,x:p[0]+cx,z:p[2]+cz,r:.12,y:y+H})}
 const A=Q(-l/2,w/2,H),B=Q(l/2,w/2,H),C=Q(l/2,-w/2,H),D=Q(-l/2,-w/2,H),r=(l-w)/2+.01,E=Q(-r,0,H+w*.2),F=Q(r,0,H+w*.2),N=[0,1,0];quad(G,N,A,B,F,E,L.rmetal,rc,0,0,l/3,w/6);quad(G,N,C,D,E,F,L.rmetal,rc,0,0,l/3,w/6);tri(G,N,B,C,F,L.rmetal,rc,[0,0],[w/3,0],[w/6,w/6]);tri(G,N,D,A,E,L.rmetal,rc,[0,0],[w/3,0],[w/6,w/6]);G.quad(D,C,B,A,L.rmetal,rc.map(v=>v*.6),0,0,l/3,w/3)}
export const kinds={mosque:{far:mosque},church:{far:church},cross:{far:cross},cemetery:{far:fence,near:graves},gravecanopy:{far:canopy}};
