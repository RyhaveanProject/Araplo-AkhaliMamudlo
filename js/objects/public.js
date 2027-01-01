// Məktəb, polis, tibb məntəqəsi, stansiya, abidə, meydança, bulaq, bayraq
// Bina obyekti: {t,x,z,p:[x,z,...] real kontur (çöl normalı (dz,-dx)),h,n,wc,w,r,rc,fe giriş kənarı,ft 0..1 yeri,sg yazı,conf}
import * as THREE from 'three';
import {terrainH} from '../map.js';
import {L,lin,tint} from '../geo.js';
import {signMesh} from './sign.js';
const CON=()=>tint('#a5a199',L.concrete),PLIN=()=>tint('#8b867c',L.concrete),GREY=[.66,.64,.6],LIGHT=[.86,.85,.81],IRON=[.3,.31,.32];   // tint LM-dən asılıdır, ona görə funksiya
// kənar: d istiqamət, n çöl normalı, l uzunluq
const edge=(P,i)=>{const n=P.length/2,j=(i+1)%n,ax=P[i*2],az=P[i*2+1],l=Math.hypot(P[j*2]-ax,P[j*2+1]-az)||1,dx=(P[j*2]-ax)/l,dz=(P[j*2+1]-az)/l;return{ax,az,dx,dz,nx:dz,nz:-dx,l}};
const lev=P=>{let a=1e9,b=-1e9;for(let i=0;i<P.length;i+=2){const h=terrainH(P[i],P[i+1]);a=Math.min(a,h);b=Math.max(b,h)}return[a-.4,b+.3]};
// divar üstündə düzbucaqlı: s0..s1 kənar boyu, y0..y1, o çölə çıxıntı
const face=(G,e,cx,cz,s0,s1,y0,y1,o,lay,col,u0,v0,u1,v1)=>{const p=(s,y)=>[e.ax+e.dx*s+e.nx*o-cx,y,e.az+e.dz*s+e.nz*o-cz];G.quad(p(s1,y0),p(s0,y0),p(s0,y1),p(s1,y1),lay,col,u0,v0,u1,v1)};
const boxAt=(G,e,cx,cz,s,o,y,hl,h,hw,lay,col)=>G.box(e.ax+e.dx*s+e.nx*o-cx,y,e.az+e.dz*s+e.nz*o-cz,e.dx,e.dz,hl,h,hw,lay,col,.33);
// çoxyamaclı dam: kontur içəri sürüşür, yox olan kənarlar atılır, qanad ortasında dayanır
export function hipRoof(G,P,cx,cz,y,ov,sl,lay,col){let R=[];const n=P.length/2;for(let i=0;i<n;i++)if(edge(P,i).l>.05)R.push([P[i*2],P[i*2+1]]);
 const E=(R,i)=>{const a=R[i],b=R[(i+1)%R.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-9;return[(b[0]-a[0])/l,(b[1]-a[1])/l,l]};
 const vel=R=>R.map((_,i)=>{const a=E(R,(i+R.length-1)%R.length),b=E(R,i),k=1+a[0]*b[0]+a[1]*b[1];return k<.12?null:[-(a[1]+b[1])/k,(a[0]+b[0])/k]});
 const mv=(R,V,t)=>R.map((p,i)=>[p[0]+V[i][0]*t,p[1]+V[i][1]*t]),near=R=>{let m=99;for(let i=0;i<R.length;i++){const[dx,dz,l]=E(R,i),a=R[i];for(let k=0;k<R.length;k++){if(k===i||k===(i+1)%R.length)continue;const u=(R[k][0]-a[0])*dx+(R[k][1]-a[1])*dz,v=-(R[k][0]-a[0])*dz+(R[k][1]-a[1])*dx;if(u>.2&&u<l-.2&&v>-.6)m=Math.min(m,v)}}return m};   // qarşı tərəfə qalan məsafə
 let V=vel(R);if(V.some(v=>!v))return y;R=mv(R,V,-ov);let d=-ov,S=R,d0=d;const pt=(p,d)=>[p[0]-cx,y+d*sl,p[1]-cz];
 const flush=()=>{if(d-d0<.01)return;for(let i=0;i<R.length;i++){const j=(i+1)%R.length,[dx,dz]=E(S,i),u=q=>(q[0]*dx+q[1]*dz)/3,k=Math.hypot(1,sl)/3,o=G.p.length/3,a=S[j],b=S[i],c=R[i],e=R[j];G.quad(pt(a,d0),pt(b,d0),pt(c,d),pt(e,d),lay,col,0,0,1,1);[a,b,c,e].forEach((q,m)=>{G.u[(o+m)*2]=-u(q);G.u[(o+m)*2+1]=(m<2?d0:d)*k});
   // quad normalı a-b-e-dən hesablanır; kənar bitəndə (c≈e) problem yoxdur
  }};
 for(let it=0;it<400&&R.length>2;it++){V=vel(R);if(V.some(v=>!v))break;let st=.2;for(let i=0;i<R.length;i++){const[dx,dz,l]=E(R,i),w=V[(i+1)%R.length],r=(w[0]-V[i][0])*dx+(w[1]-V[i][1])*dz;if(r<-1e-6)st=Math.min(st,-l/r)}
  const Q=mv(R,V,st);if(near(Q)<.12){break}R=Q;d+=st;
  if(R.some((_,i)=>E(R,i)[2]<.02)){flush();const K=R.filter((_,i)=>E(R,i)[2]>=.02);R=S=K;d0=d}}
 flush();if(R.length>2){const s=R.map(p=>new THREE.Vector2(p[0]-cx,p[1]-cz));let T=[];try{T=THREE.ShapeUtils.triangulateShape(s,[])}catch{}for(const t of T){const v=t.map(k=>pt(R[k],d)),c=(v[1][0]-v[0][0])*(v[2][2]-v[0][2])-(v[1][2]-v[0][2])*(v[2][0]-v[0][0]);if(c>0)v.reverse();G.tri(v[0],v[1],v[2],lay,col,...v.map(q=>[q[0]/3,q[2]/3]))}}
 return y+d*sl}
// pəncərə ölçüləri növə görə: [addım,en,hündürlük,altlıq]
const WIN={school:[3,1.95,1.75,.95],police:[2.9,1.35,1.45,1],clinic:[3,1.5,1.5,1],station:[3.1,1.3,1.9,.8],civic:[3,1.7,1.6,.95]};
const geom=o=>{const[by,fl]=lev(o.p),n=o.n||1;return{by,fl,top:fl+o.h,n,fh:o.h/n,e:edge(o.p,o.fe||0),s:(o.ft??.5)*edge(o.p,o.fe||0).l}};
const wins=(o,g,cb)=>{const W=WIN[o.t]||WIN.civic,N=o.p.length/2,dw=o.t==='police'||o.t==='clinic'?1.35:1.75;for(let i=0;i<N;i++){const e=edge(o.p,i),k=Math.floor((e.l-.7)/W[0]);if(k<1){if(e.l>2.4)for(let f=0;f<g.n;f++)cb(e,i,f,e.l/2,Math.min(W[1],e.l-1.2),W);continue}
 for(let f=0;f<g.n;f++)for(let q=0;q<k;q++){const s=e.l/2+(q-(k-1)/2)*(e.l-.7)/k;if(f===0&&i===(o.fe||0)&&!o.ab&&Math.abs(s-g.s)<dw/2+W[1]/2+.15)continue;cb(e,i,f,s,W[1],W)}}};
const bld={far(G,o,cx,cz,segs){const g=geom(o),N=o.p.length/2,wl=o.w||0,lay=[L.plaster,L.plaster,L.brick,L.concrete,L.metal,L.concrete,L.stone][wl],col=wl===3||wl===5?tint(o.wc,L.concrete):wl===2?[.8,.78,.74]:lin(o.wc);
 for(let i=0;i<N;i++){const e=edge(o.p,i);if(e.l<.1)continue;face(G,e,cx,cz,-.04,e.l+.04,g.by,g.fl,.05,L.concrete,PLIN(),0,0,e.l/3,(g.fl-g.by)/3);
  for(let f=0;f<g.n;f++)face(G,e,cx,cz,0,e.l,g.fl+f*g.fh,g.fl+(f+1)*g.fh,0,lay,col,0,f?.24:0,e.l/3,1)
  if(g.n>1)face(G,e,cx,cz,-.05,e.l+.05,g.fl+g.fh-.12,g.fl+g.fh+.08,.05,L.plaster,o.ab?GREY:LIGHT,0,.5,e.l/3,.56);face(G,e,cx,cz,-.1,e.l+.1,g.top-.34,g.top-.07,.1,L.plaster,o.ab?GREY:LIGHT,0,.5,e.l/3,.6)}
 wins(o,g,(e,i,f,s,w,W)=>{const y=g.fl+f*g.fh+W[3],h=Math.min(W[2],g.fh-W[3]-.45),k=Math.floor(s/W[0])+i*7;if(o.ab)face(G,e,cx,cz,s-w/2,s+w/2,y,y+h,.02,L.concrete,[.05,.05,.05],0,0,.5,.5);else face(G,e,cx,cz,s-w/2,s+w/2,y,y+h,.03,L.gallery,LIGHT,k,f+.367,k+.5,f+.89)});
 const rl=o.r===1?L.tile:o.r===2?L.slate:L.rmetal;hipRoof(G,o.p,cx,cz,g.top,.45,o.sl||.34,rl,tint(o.rc,rl).map((v,c)=>v*[.7,.67,.61][c]));
 if(o.ab)return;
 // giriş: qapı, pilləkən, örtük
 const e=g.e,s=g.s,wd=o.t==='school'?.95:.7,cl=o.t==='school'?2.2:1.5,ye=terrainH(e.ax+e.dx*s+e.nx*2,e.az+e.dz*s+e.nz*2);face(G,e,cx,cz,s-wd-.1,s+wd+.1,g.fl,g.fl+2.5,.04,L.plaster,LIGHT,0,.5,.6,.9);face(G,e,cx,cz,s-wd,s+wd,g.fl,g.fl+2.35,.07,L.gate,lin('#6b4a34'),0,0,1,1);
 const st=Math.max(1,Math.min(6,Math.ceil((g.fl-ye)/.16)));for(let k=0;k<st;k++){const y=g.fl-.03-k*(g.fl-ye)/st,o1=1.3+k*.3;boxAt(G,e,cx,cz,s,o1/2,Math.min(ye,g.by)-.1,cl-.3+k*.15,y-Math.min(ye,g.by)+.1,o1/2,L.concrete,CON())}
 if(o.cn!==0){boxAt(G,e,cx,cz,s,.85,g.fl+2.75,cl,.16,.85,L.concrete,LIGHT);for(const q of[-1,1]){const u=s+q*(cl-.2),X=e.ax+e.dx*u+e.nx*1.5,Z=e.az+e.dz*u+e.nz*1.5,y=terrainH(X,Z)-.2;G.post(X-cx,y,Z-cz,g.fl+2.75-y,.09,L.plaster,LIGHT);segs.push({t:1,x:X,z:Z,r:.1,y:1e9})}}},
near(G,o,cx,cz,segs,extra){const g=geom(o),e=g.e;wins(o,g,(e,i,f,s,w,W)=>{if(!o.ab)boxAt(G,e,cx,cz,s,.07,g.fl+f*g.fh+W[3]-.08,w/2+.1,.07,.09,L.concrete,GREY)});
 // su boruları künclərdə
 if(!o.ab)for(let i=0;i<o.p.length/2;i++){const q=edge(o.p,i);if(q.l>6){const s=.35;G.post(q.ax+q.dx*s+q.nx*.12-cx,g.by,q.az+q.dz*s+q.nz*.12-cz,g.top-g.by-.05,.05,L.metal,[.6,.6,.58])}}
 if(o.sg){const W=o.sw||3.2,H=o.sh||.6,y=g.fl+(o.cn===0?2.95:3.32),p=o.cn===0?.12:1.74;extra.push(signMesh(e.ax+e.dx*g.s+e.nx*p-cx,y,e.az+e.dz*g.s+e.nz*p-cz,Math.atan2(e.nx,e.nz),W,H,o.sg,{bg:o.sb||'#f4f4f0',fg:o.sf||'#1d2f55'}));if(o.cn!==0)boxAt(G,e,cx,cz,g.s,1.69,y-H/2,W/2,H,.03,L.metal,IRON)}
 // girişə beton səki
 if(o.ap){const n=Math.ceil(o.ap/2),w=1.5,P=(s,v)=>{const x=e.ax+e.dx*s+e.nx*v,z=e.az+e.dz*s+e.nz*v;return[x-cx,terrainH(x,z)+.07,z-cz]};for(let k=0;k<n;k++){const a=1.2+k*2,b=a+2;G.quad(P(g.s+w,a),P(g.s-w,a),P(g.s-w,b),P(g.s+w,b),L.concrete,CON(),0,a/3,1,b/3)}}}};
// ---- perron: 20 m-lik hissə, a = xətt istiqaməti
const platform={far(G,o,cx,cz){const c=Math.cos(o.a),s=Math.sin(o.a),n=Math.ceil(o.l/10);for(let k=0;k<n;k++){const l=o.l/n,u=-o.l/2+(k+.5)*l,x=o.x+c*u,z=o.z+s*u;const q=v=>[x+c*v-cx,0,z+s*v-cz],y=v=>terrainH(x+c*v,z+s*v)+o.h,w=o.w/2,A=(v,t,dy=0)=>[q(v)[0]-s*t,y(v)+dy,q(v)[2]+c*t],h=l/2;
  G.quad(A(-h,w),A(h,w),A(h,-w),A(-h,-w),L.concrete,tint('#b0aca3',L.concrete),0,0,l/3,o.w/3);for(const t of[-1,1]){const a=A(-h*t,w*t,-.9),b=A(h*t,w*t,-.9),d=A(h*t,w*t),e=A(-h*t,w*t);G.quad(a,b,d,e,L.concrete,PLIN(),0,0,l/3,.3)}
  for(const t of[-1,1]){const i=w-.06,j=w-.2;G.quad(...(t>0?[A(-h,i,.012),A(h,i,.012),A(h,j,.012),A(-h,j,.012)]:[A(-h,-j,.012),A(h,-j,.012),A(h,-i,.012),A(-h,-i,.012)]),L.plaster,[.95,.94,.9],0,.5,l/3,.55)}}
 if(o.end)for(const t of o.end){const u=t*o.l/2,x=o.x+c*u-cx,z=o.z+s*u-cz,y=terrainH(o.x+c*u,o.z+s*u),w=o.w/2;const p=(v,Y)=>[x-s*v,y+Y,z+c*v];t>0?G.quad(p(w,-.5),p(-w,-.5),p(-w,o.h),p(w,o.h),L.concrete,PLIN(),0,0,1,.3):G.quad(p(-w,-.5),p(w,-.5),p(w,o.h),p(-w,o.h),L.concrete,PLIN(),0,0,1,.3)}},
near(G,o,cx,cz,segs,extra){if(!o.sg)return;const y=terrainH(o.x,o.z)+o.h,c=Math.cos(o.a),s=Math.sin(o.a);for(const u of[-.9,.9])G.post(o.x+c*u-cx,y-.1,o.z+s*u-cz,2.5,.04,L.metal,IRON);G.box(o.x-cx,y+1.75,o.z-cz,c,s,1.15,.55,.02,L.metal,IRON);for(const t of[-1,1])extra.push(signMesh(o.x-s*.04*t-cx,y+2.02,o.z+c*.04*t-cz,Math.atan2(-s*t,c*t),2.2,.5,o.sg,{bg:'#f4f4f0',fg:'#1d2f55'}))}};
// ---- abidə: pillə, obelisk, arxada alçaq divar. a = üz tərəfin istiqaməti
const memorial={far(G,o,cx,cz,segs){const X=o.x-cx,Z=o.z-cz,y=terrainH(o.x,o.z),f=[Math.cos(o.a),Math.sin(o.a)],r=[-f[1],f[0]],B=(u,v,y0,hl,h,hw,l,c)=>G.box(X+r[0]*u+f[0]*v,y+y0,Z+r[1]*u+f[1]*v,r[0],r[1],hl,h,hw,l,c,.33);
  B(0,0,-.5,3,.72,2.2,L.concrete,CON());B(0,-.2,.2,2.3,.2,1.6,L.concrete,CON());B(0,-1.3,.4,2.1,1.35,.17,L.stone,[.75,.7,.64]);B(0,-.45,.4,.62,.7,.62,L.stone,[.62,.58,.54]);
  const q=(t,Y,k)=>{const[u,v]=[[-1,1],[1,1],[1,-1],[-1,-1]][t%4];return[X+r[0]*u*k+f[0]*(v*k-.45),y+Y,Z+r[1]*u*k+f[1]*(v*k-.45)]};for(let t=0;t<4;t++){G.quad(q(t+1,1.1,.42),q(t,1.1,.42),q(t,5,.24),q(t+1,5,.24),L.plaster,[.5,.49,.47],0,.35,.3,1);G.tri(q(t+1,5,.24),q(t,5,.24),[X-f[0]*.45,y+5.45,Z-f[1]*.45],L.plaster,[.5,.49,.47],[0,.5],[.2,.5],[.1,.7])}
  const p=(u,v)=>[o.x+r[0]*u+f[0]*v,o.z+r[1]*u+f[1]*v],C=[p(-3,2.2),p(3,2.2),p(3,-2.2),p(-3,-2.2)];C.forEach((a,i)=>{const b=C[(i+1)%4];segs.push({t:0,ax:a[0],az:a[1],bx:b[0],bz:b[1],y:y+1.5})})},
 near(G,o,cx,cz,segs,extra){const f=[Math.cos(o.a),Math.sin(o.a)],y=terrainH(o.x,o.z);extra.push(signMesh(o.x+f[0]*.19-cx,y+.76,o.z+f[1]*.19-cz,Math.atan2(f[0],f[1]),.95,.36,o.sg,{bg:'#3b3a38',fg:'#d9c48a'}))}};
// ---- idman meydançası: p = real dördbucaq; sp: soccer|basketball|''
const pitch={at(o){const P=o.p,a=Math.hypot(P[2]-P[0],P[3]-P[1]),b=Math.hypot(P[4]-P[2],P[5]-P[3]),k=a>=b?0:1,c=i=>{const j=((i+k)%4)*2;return[P[j],P[j+1]]};const[A,B,C,D]=[0,1,2,3].map(c);return{l:Math.max(a,b),w:Math.min(a,b),p:(u,v)=>[(A[0]*(1-u)+B[0]*u)*(1-v)+(D[0]*(1-u)+C[0]*u)*v,(A[1]*(1-u)+B[1]*u)*(1-v)+(D[1]*(1-u)+C[1]*u)*v]}},
 far(G,o,cx,cz){const q=pitch.at(o),n=Math.ceil(q.l/2.5),m=Math.ceil(q.w/2.5),col=tint(o.c,L.plaster),h=(u,v)=>{const[x,z]=q.p(u,v);return[x-cx,terrainH(x,z)+.08,z-cz]};for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=h(i/n,j/m),b=h((i+1)/n,j/m),c=h((i+1)/n,(j+1)/m),d=h(i/n,(j+1)/m),U=[i*.8,.4,i*.8+.8,.95];(b[0]-a[0])*(d[2]-a[2])-(b[2]-a[2])*(d[0]-a[0])<0?G.quad(a,b,c,d,L.plaster,col,...U):G.quad(b,a,d,c,L.plaster,col,...U)}
  const post=(u,v,H,r=.05)=>{const[x,z]=q.p(u,v);G.post(x-cx,terrainH(x,z)-.1,z-cz,H+.1,r,L.metal,[.85,.85,.83]);return[x-cx,terrainH(x,z)+H,z-cz]},bar=(a,b,w=.05)=>{G.quad([a[0],a[1]-w,a[2]],[b[0],b[1]-w,b[2]],[b[0],b[1]+w,b[2]],[a[0],a[1]+w,a[2]],L.metal,[.85,.85,.83],0,0,1,.05);G.quad([a[0]-w,a[1],a[2]-w],[b[0]-w,b[1],b[2]-w],[b[0]+w,b[1],b[2]+w],[a[0]+w,a[1],a[2]+w],L.metal,[.85,.85,.83],0,0,1,.05)};
  const e=.7/q.l;for(const s of[0,1]){const u=s?1-e:e,d=s?-1:1;if(o.sp!=='basketball'){const g=1.5/q.w,a=post(u,.5-g,2),b=post(u,.5+g,2);bar(a,b)}else{const t=post(u,.5,3,.08),f=(du,dv,dy)=>{const[x,z]=q.p(u+d*du/q.l,.5+dv/q.w);return[x-cx,t[1]+dy,z-cz]};bar(t,f(1.1,0,.3),.05);const a=f(1.15,-.9,-.1),b=f(1.15,.9,-.1);G.quad(a,b,[b[0],b[1]+1.05,b[2]],[a[0],a[1]+1.05,a[2]],L.plaster,[.95,.95,.95],0,.4,.5,.7);for(let k=0;k<6;k++){const r=i=>f(1.45+Math.cos(i*Math.PI/3)*.23,Math.sin(i*Math.PI/3)*.23,.05);bar(r(k),r(k+1),.015)}}}},
 near(G,o,cx,cz,segs){const q=pitch.at(o),W=o.sp==='basketball'?[.93,.93,.9]:[.88,.88,.84],ln=(u0,v0,u1,v1)=>{const A=q.p(u0,v0),B=q.p(u1,v1),l=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.ceil(l/1.25),nx=-(B[1]-A[1])/l*.05,nz=(B[0]-A[0])/l*.05,p=(t,s)=>{const x=A[0]+(B[0]-A[0])*t+nx*s,z=A[1]+(B[1]-A[1])*t+nz*s;return[x-cx,terrainH(x,z)+.1,z-cz]};for(let i=0;i<n;i++)G.quad(p(i/n,1),p((i+1)/n,1),p((i+1)/n,-1),p(i/n,-1),L.plaster,W,0,.5,.3,.55)},a=.7/q.l,b=.7/q.w,arc=(u,v,r,t0,t1,n)=>{for(let i=0;i<n;i++){const k=j=>t0+(t1-t0)*j/n;ln(u+Math.cos(k(i))*r/q.l,v+Math.sin(k(i))*r/q.w,u+Math.cos(k(i+1))*r/q.l,v+Math.sin(k(i+1))*r/q.w)}};
  ln(a,b,1-a,b);ln(a,1-b,1-a,1-b);ln(a,b,a,1-b);ln(1-a,b,1-a,1-b);ln(.5,b,.5,1-b);arc(.5,.5,1.8,0,Math.PI*2,16);
  for(const s of[0,1]){const u=s?1-a:a,d=s?-1:1;if(o.sp==='basketball'){const x=u+d*5.8/q.l,k=2.45/q.w;ln(u,.5-k,x,.5-k);ln(x,.5-k,x,.5+k);ln(x,.5+k,u,.5+k);arc(u+d*1.5/q.l,.5,Math.min(6.25,q.w/2-1),s?Math.PI/2:-Math.PI/2,s?Math.PI*1.5:Math.PI/2,14)}else arc(u,.5,Math.min(5,q.w*.3),s?Math.PI/2:-Math.PI/2,s?Math.PI*1.5:Math.PI/2,12)}
  const e=.7/q.l;for(const s of[0,1])for(const k of o.sp==='basketball'?[0]:[-1.5,1.5]){const[x,z]=q.p(s?1-e:e,.5+k/q.w);segs.push({t:1,x,z,r:.09,y:1e9})}}};
// ---- su bulağı
const fountain={near(G,o,cx,cz,segs){const X=o.x-cx,Z=o.z-cz,y=terrainH(o.x,o.z),c=Math.cos(o.a),s=Math.sin(o.a);G.box(X,y-.3,Z,-s,c,.28,1.45,.2,L.stone,[.78,.74,.68],.4);G.box(X,y+1.15,Z,-s,c,.34,.08,.26,L.concrete,LIGHT,.4);G.box(X+c*.5,y-.2,Z+s*.5,-s,c,.38,.5,.3,L.concrete,CON(),.4);G.box(X+c*.5,y+.301,Z+s*.5,-s,c,.3,.005,.22,L.concrete,[.12,.15,.17],.4);G.box(X+c*.3,y+.75,Z+s*.3,c,s,.12,.045,.025,L.metal,[.7,.66,.5],.4);segs.push({t:1,x:o.x+c*.25,z:o.z+s*.25,r:.5,y:y+1.2})}};
// ---- bayraq dirəyi: milli bayraq (ağ, qırmızı xaç, dörd kiçik xaç)
const flagpole={far(G,o,cx,cz,segs){const X=o.x-cx,Z=o.z-cz,y=terrainH(o.x,o.z),c=Math.cos(o.a),s=Math.sin(o.a),H=o.h,w=o.h*.25,h=w*2/3;G.box(X,y-.4,Z,1,0,.8,.7,.8,L.concrete,GREY);for(let k=0;k<3;k++)G.post(X,y+H*k/3,Z,H/3+.02,.13-.03*k,L.metal,[.86,.86,.86]);
  const N=6,wv=u=>Math.sin(u*7)*.05*w*u,p=(u,v,o)=>[X+c*(u*w+.12)-s*(wv(u)+o),y+H-.15-v*h-u*u*.08*w,Z+s*(u*w+.12)+c*(wv(u)+o)],R=(u0,v0,u1,v1,d,col)=>{const n=Math.max(1,Math.ceil((u1-u0)*N));for(let i=0;i<n;i++){const a=u0+(u1-u0)*i/n,b=u0+(u1-u0)*(i+1)/n;G.quad(p(a,v1,d),p(b,v1,d),p(b,v0,d),p(a,v0,d),L.plaster,col,0,.5,.1,.6)}},red=[.72,.02,.03];R(0,0,1,1,0,[.95,.95,.95]);
  for(const d of[-.03,.03]){R(0,.4,1,.6,d,red);R(.4333,0,.5667,1,d*1.3,red);for(const u of[.2167,.7833])for(const v of[.2,.8]){R(u-.065,v-.03,u+.065,v+.03,d,red);R(u-.02,v-.0975,u+.02,v+.0975,d*1.3,red)}}segs.push({t:1,x:o.x,z:o.z,r:.9,y:y+1.5})}};
// ---- məktəb həyətinin hasarı: s=[ax,az,bx,bz,...]
const pubfence={near(G,o,cx,cz,segs){const S=o.s;for(let i=0;i<S.length;i+=4){const[ax,az,bx,bz]=S.slice(i,i+4),l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/2.5)),p=(t,Y)=>{const x=ax+(bx-ax)*t,z=az+(bz-az)*t;return[x-cx,terrainH(x,z)+Y,z-cz]},H=1.5;for(let k=0;k<=n;k++){const a=p(k/n,-.2);G.post(a[0],a[1],a[2],H+.25,.035,L.metal,[.36,.42,.38]);if(k<n)for(const y of[.25,.65,1.05,1.45]){const q=p(k/n,y),r=p((k+1)/n,y);G.quad(q,r,[r[0],r[1]+.035,r[2]],[q[0],q[1]+.035,q[2]],L.metal,[.36,.42,.38],0,0,1,.02)}}segs.push({t:0,ax,az,bx,bz,y:Math.max(terrainH(ax,az),terrainH(bx,bz))+H})}}};
export const kinds={school:bld,police:bld,clinic:bld,station:bld,civic:bld,platform,memorial,pitch,fountain,flagpole,pubfence};
