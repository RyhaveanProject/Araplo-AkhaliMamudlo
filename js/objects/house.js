// Evlər, anbarlar, istixanalar. Divarlar həmişə real kontur (b.p) üzərindədir; dam konturun düzbucaqlılarından yığılır
import * as THREE from 'three';
import {terrainH,ground,hash,nearRoad,M} from '../map.js';
import {TAU,V,L,LM,Geo,lin,tint,SHEET,WALLC,YEL,WHITE,GATE,PIPE} from '../geo.js';
// ------- istixana: qövs karkas + plyonka. Enli bloklar yanaşı tağlara bölünür
export const ARC=[[-1,0],[-.97,.40],[-.74,.76],[-.36,.95],[0,1],[.36,.95],[.74,.76],[.97,.40],[1,0]];
export function greenhouse(G,b,cx,cz){const[ox,oz,ol,ow,oa]=b.o,dx=Math.cos(oa),dz=Math.sin(oa),ns=Math.max(1,Math.round(ow/8.5)),w=ow/ns,X=ox-cx,Z=oz-cz,H1=k=>hash(Math.floor(b.c*1e6)+k,7),c0=lin(b.rc||'#b9bfbb'),l=(c0[0]+c0[1]+c0[2])/3,k=.34+Math.min(.46,l*.8),col=[k*(.985+.03*H1(1)),k,k*(.965+.03*H1(2))];
 for(let n=0;n<ns;n++){const v0=(n+.5)*w-ow/2,hw=w/2-.06,y=s=>terrainH(ox+dx*s*ol/2-dz*v0,oz+dz*s*ol/2+dx*v0)-.08,ya=y(-1),yb=y(1),P=(s,i)=>{const v=v0+ARC[i][0]*hw,u=s*ol/2;return[X+dx*u-dz*v,(s<0?ya:yb)+ARC[i][1]*b.h,Z+dz*u+dx*v]},U=ol/3,V=[0,.42,.7,.9,1,.9,.7,.42,0];
  for(let i=0;i<8;i++)G.quad(P(-1,i+1),P(1,i+1),P(1,i),P(-1,i),L.film,col,0,V[i+1],U,V[i]);
  for(const s of[-1,1]){for(let i=1;i<8;i++){const a=P(s,0),p=P(s,i),q=P(s,i+1),t=j=>[ARC[j][0]*w/6,ARC[j][1]];s>0?G.tri(a,q,p,L.film,col,t(0),t(i+1),t(i)):G.tri(a,p,q,L.film,col,t(0),t(i),t(i+1))}
   const yy=s<0?ya:yb,D=(v,h)=>{const u=s*(ol/2+.03);return[X+dx*u-dz*(v0+v),yy+h,Z+dz*u+dx*(v0+v)]};s>0?G.quad(D(.8,0),D(-.8,0),D(-.8,2),D(.8,2),L.film,[.16,.19,.13],0,.5,.3,1):G.quad(D(-.8,0),D(.8,0),D(.8,2),D(-.8,2),L.film,[.16,.19,.13],0,.5,.3,1)}}}
// ------- kontur -> maksimal düzbucaqlılar (L/T/U). poly: [[u,v],..] evin öz oxlarında; M verilsə yalnız ondan kənar hissə
const inP=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const grid=a=>{const o=[];a=[...a].sort((x,y)=>x-y);let g=[a[0]];const f=()=>o.push(g[0]===a[0]?g[0]:g.at(-1)===a.at(-1)?g.at(-1):(g[0]+g.at(-1))/2);for(let i=1;i<a.length;i++)if(a[i]-g[0]<.7)g.push(a[i]);else{f();g=[a[i]]}f();return o};
const parea=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return Math.abs(s/2)};
export function rects(poly,M){const U=poly.map(p=>p[0]),W=poly.map(p=>p[1]);if(M){U.push(M.u0,M.u1);W.push(M.v0,M.v1)}const us=grid(U),vs=grid(W),nu=us.length-1,nv=vs.length-1,C=[],dn=[];
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const u=(us[i]+us[i+1])/2,v=(vs[j]+vs[j+1])/2;C[j*nu+i]=inP(u,v,poly)&&!(M&&u>M.u0&&u<M.u1&&v>M.v0&&v<M.v1)}
 const full=(a,b,c,d)=>{if(a<0||c<0||b>=nu||d>=nv)return false;for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)if(!C[j*nu+i])return false;return true},ca=(i,j)=>(us[i+1]-us[i])*(vs[j+1]-vs[j]),R=[];
 for(let a=0;a<nu;a++)for(let c=0;c<nv;c++)for(let b=a;b<nu;b++)for(let d=c;d<nv;d++){if(!full(a,b,c,d))break;if(!full(a-1,b,c,d)&&!full(a,b+1,c,d)&&!full(a,b,c-1,d)&&!full(a,b,c,d+1))R.push([a,b,c,d])}
 const out=[];let sum=0;for(;;){let best=null,bg=1;for(const r of R){let g=0;for(let j=r[2];j<=r[3];j++)for(let i=r[0];i<=r[1];i++)if(!dn[j*nu+i])g+=ca(i,j);if(g>bg+.01){bg=g;best=r}}if(!best||out.length>7)break;for(let j=best[2];j<=best[3];j++)for(let i=best[0];i<=best[1];i++)dn[j*nu+i]=1;sum+=bg;out.push({u0:us[best[0]],u1:us[best[1]+1],v0:vs[best[2]],v1:vs[best[3]+1]})}
 out.sum=sum;return out}
const ROOFL=b=>{const c=b.urc||b.rc;if(b.r===1)return L.tile;if(b.r===2)return L.aslate??L.slate;if(!b.urc&&c&&L.rust!==undefined){const q=parseInt(c.slice(1),16),r=q>>16,g=q>>8&255,l=q&255;if(r-g>12&&r-g<46&&r<165&&g-l>4)return L.rust}return L.rmetal};
const BIG=new Set([L.aslate,L.rust,L.prof].filter(v=>v!==undefined));   // 3 m-lik dam plitələri
export function house(G,b,cx,cz){if(b.k==='special')return;if(b.k==='gh')return greenhouse(G,b,cx,cz);const P=b.p,n=P.length/2;let y0=1e9,y1=-1e9;for(let i=0;i<n;i++){const h=terrainH(P[i*2],P[i*2+1]);y0=Math.min(y0,h);y1=Math.max(y1,h)}
 const by=y0-.4,fl=y1+.12,top=fl+b.h,sd=Math.floor(b.c*1e6)+Math.round(b.o[0]*2)*31+Math.round(b.o[1]*2)*7,H1=k=>hash(sd+k*101,7),[ox,oz,ol,ow,oa]=b.o,dx=Math.cos(oa),dz=Math.sin(oa),X=ox-cx,Z=oz-cz;
 const hall=b.k==='hall',shed=b.k==='shed',church=b.k==='church',home=!hall&&!shed&&!church,lv=church?1:Math.max(1,b.n||1),fh=b.h/lv,user=b.photo||b.rs||b.fl,shop=b.use==='shop';
 const Q=(u,v,y)=>[X+dx*u-dz*v,y,Z+dz*u+dx*v],poly=[];let S=0;for(let i=0;i<n;i++){const x=P[i*2]-ox,z=P[i*2+1]-oz;poly.push([x*dx+z*dz,z*dx-x*dz]);const j=(i+1)%n;S+=P[i*2]*P[j*2+1]-P[j*2]*P[i*2+1]}
 // divar materialı
 const wl=b.w,cem=H1(1),old=wl<=1&&!b.wc&&home&&L.plasterOld!==undefined&&H1(22)<.2,lay=wl<=1?(old?L.plasterOld:L.plaster):wl===2?L.brick:wl===3?(hall&&L.slab||L.concrete):wl===4?(hall&&L.prof!==undefined&&H1(21)<.6?L.prof:L.metal):wl===5?(L.block??L.concrete):wl===6&&!church?(L.rubble??L.stone):L.stone;
 const tone=.94+.1*H1(24),blk=()=>tint(['#aaa79d','#9d9b94','#b3ada0'][H1(2)*3|0],L.block??L.concrete),col=b.wc?lin(b.wc):(wl===0?WALLC[cem*WALLC.length|0]:wl===1?YEL[cem*3|0]:wl===4?tint(SHEET[H1(2)*5|0],lay):wl===5?blk():wl===3?tint('#a19e96',lay):wl===6?[.95,.9,.78]:[.8,.78,.74]).map(v=>v*tone);
 const winOf=l=>l===L.metal||l===L.prof||l===L.slab?L.plasterW:l+1,stone=[.62,.6,.56];
 // düzbucaqlılar; əsas gövdə M, alçaq əlavə (annex) – hamısı konturun içindədir
 let R=n===4&&parea(poly)/(ol*ow)>.965?[{u0:-ol/2,u1:ol/2,v0:-ow/2,v1:ow/2}]:rects(poly),A=parea(poly);const rectOK=R.length&&(n===4&&R.length===1&&R.sum===undefined||Math.abs(R.sum-A)/A<.07&&(axial(poly)||parea(hull(poly))*.97>A));
 const len=i=>{const j=(i+1)%n;return Math.hypot(P[j*2]-P[i*2],P[j*2+1]-P[i*2+1])};let li=0;for(let i=1;i<n;i++)if(len(i)>len(li))li=i;
 // ön divar: bal (redaktor) -> həmin üz; yoxsa xəritədən d; yoxsa f üzündəki ən uzun divar
 const nv=i=>{const a=poly[i],c=poly[(i+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return[(c[1]-a[1])/l,-(c[0]-a[0])/l]};   // çölə normal (u,v)
 const sgn=S<0?-1:1,sideEdge=s=>{let m=-1,bi=li;for(let i=0;i<n;i++)if(nv(i)[1]*sgn*s>.85&&len(i)>m){m=len(i);bi=i}return bi},front=b.bal?sideEdge(b.bal):b.d!==undefined&&b.d<n?b.d:sideEdge(b.f||1);
 let M=null,an=[],ah=0;if(home&&rectOK&&!user&&!shop&&lv<3){const q=H1(20);
  if(R.length===1&&n===4){if(ol>10.5&&q<(lv>1?.16:.24)){const k=ol*(.24+.12*H1(25)),e=H1(26)<.5;M={u0:-ol/2+(e?k:0),u1:ol/2-(e?0:k),v0:-ow/2,v1:ow/2}}}
  else if(R.length>1&&q<(lv>1?.6:.34)){const r=R[0],a=(r.u1-r.u0)*(r.v1-r.v0);if(Math.min(r.u1-r.u0,r.v1-r.v0)>4.5&&A-a>6&&A-a<A*.45)M=r}
  if(M){const a=poly[front],c=poly[(front+1)%n],s=split(a,c,M);if(!s.some(t=>t[2]===0&&(t[1]-t[0])*len(front)>4))M=null}
  if(M){an=rects(poly,M);const m=Math.min(M.u1-M.u0,M.v1-M.v0);if(!an.length||an.some(r=>Math.min(r.u1-r.u0,r.v1-r.v0)>m+.5)){M=null;an=[]}else ah=lv>1?Math.max(2.4,fh-.12):Math.max(2.25,b.h-.75)}}
 const atop=fl+ah,am=H1(27),alay=am<.58?(L.block??L.concrete):am<.74?(L.rubble??L.stone):lay,acol=am<.58?blk():am<.74?[.9,.86,.78]:col;
 const gl=home&&lv===2&&!b.wc&&!b.photo&&H1(23)<.3?(H1(28)<.5?L.block??L.concrete:L.rubble??L.stone):-1,gcol=H1(28)<.5?blk():[.9,.86,.78];   // 1-ci mərtəbə başqa materialdan
 // divar kənarı: B→A ardıcıllığı, normal çölə baxır; t (0..1), y, o (divardan çölə, m)
 const edge=i=>{const j=(i+1)%n;let ax=P[i*2]-cx,az=P[i*2+1]-cz,bx=P[j*2]-cx,bz=P[j*2+1]-cz;if(S<0)[ax,az,bx,bz]=[bx,bz,ax,az];const l=Math.hypot(ax-bx,az-bz)||1,ex=(ax-bx)/l,ez=(az-bz)/l;return{l,ex,ez,bx,bz,p:(s,y,o=0)=>[bx+ex*s-ez*o,y,bz+ez*s+ex*o]}};
 const over=(E,s,w,y,h,l,c,u0,v0,u1,v1,o=.03)=>G.quad(E.p(s-w/2,y,o),E.p(s+w/2,y,o),E.p(s+w/2,y+h,o),E.p(s-w/2,y+h,o),l,c,u0,v0,u1,v1);
 const gate=GATE[H1(11)*GATE.length|0],door=(E,s,y,w=1.15,h=2.2)=>H1(14)<.55?over(E,s,w,y,h,L.door,WHITE,.3,0,.7,.815):over(E,s,w,y,h,L.gate,gate,0,0,.5,1),ww=2.75+H1(15)*.9;
 const wall=(E,a,c,Lr,cl,yb,yt,f0,nf,role)=>{const l=c-a;if(l<.15)return;const f=(yt-yb)/nf,m=Math.max(1,Math.round(l/ww)),w=l/m,i=role.i;
  for(let q=0;q<nf;q++){const ya=yb+q*f,ye=ya+f,la=f0+q===0&&gl>=0&&!role.an?gl:Lr,cc=la===gl&&la!==Lr?gcol:cl,W=[];for(let k=0;k<m;k++){const ok=w>2&&f>1.9;let v=b.win===undefined?H1(i*31+k*7)<(role.front?.95:role.an?.45:l>ol*.7?.62:.5):!!b.win;if(role.front&&(f0+q===0?shop||k===role.door||k===role.gar:k===role.door&&role.up))v=false;W.push(ok&&v)}
   for(let k=0;k<m;){let e=k+1;if(W[k])G.quad(E.p(a+k*w,ya),E.p(a+e*w,ya),E.p(a+e*w,ye),E.p(a+k*w,ye),winOf(la),la===L.metal||la===L.prof||la===L.slab?col:cc,k,q,k+1,q+1);else{while(e<m&&!W[e])e++;G.quad(E.p(a+k*w,ya),E.p(a+e*w,ya),E.p(a+e*w,ye),E.p(a+k*w,ye),la,cc,a/3+k*w/3,.24,a/3+e*w/3,1)}k=e}}};
 const flat=b.r===3,rl=flat?L.concrete:ROOFL(b),k3=BIG.has(rl)?1/3:2/3,rc=flat?(b.urc?lin(b.urc):b.rc?tint(b.rc,L.concrete):[.55,.54,.52]):b.urc?lin(b.urc).map(v=>v*(b.r===1?1.6:1)):b.rc?tint(b.rc,rl).map((v,c)=>v*[.7,.67,.61][c]):b.r===1?[.95,.9,.85]:[.72,.72,.7];
 const trim=home&&!b.urc&&H1(31)<.45?[.62,.6,.56]:rc.map(v=>v*.8),belt=home&&lv===2&&(wl<=1||gl>=0)&&!b.photo&&H1(44)<.55;
 let FE=null,F0=0,F1=0,DS=0,GS=-1,GX=0;const garage=lv===2&&!shop&&H1(38)<.28,pt=b.bal!==undefined?(b.bal?2|(lv>1?4:0):0):lv>2?0:b.t||0;
 for(let i=0;i<n;i++){const E=edge(i),l=E.l;if(l<.15)continue;
  G.quad(E.p(0,by),E.p(l,by),E.p(l,fl),E.p(0,fl),home?L.stone:L.concrete,stone,0,0,l/3,(fl-by)/3);
  if(hall||shed){G.quad(E.p(0,fl),E.p(l,fl),E.p(l,top),E.p(0,top),lay,col,0,0,l/3,b.h/3);
   if(hall){const gi=b.d!==undefined&&b.d<n&&len(b.d)>7?b.d:li,g=i===gi,gw=Math.min(4,l*.5),gh=Math.min(3.6,b.h-.45),ng=g?(l>34?2:1):0;for(let k=0;k<ng;k++)over(E,l*(k+.5)/ng,gw,by+.3,fl-by-.3+gh,L.gate,GATE[H1(3)*6|0],0,0,1,1);
    // sənaye pəncərələri: divarın yuxarısında qısa lent
    if(wl!==4&&b.win!==0&&l>9&&b.h>2.8){const m=Math.min(10,Math.floor(l/4.6)),h=Math.min(1.25,b.h*.28);for(let k=0;k<m;k++){const s=l*(k+.5)/m;if(ng&&Math.abs(s-l*(Math.floor((k+.5)/m*ng)+.5)/ng)<gw/2+1)continue;over(E,s,1.9,top-h-.45,h,L.concreteW,WHITE,.28,.3,.72,.77)}}}
   else if(i===front&&!b.photo){const g=l>5&&H1(16)<.3;if(!shop)over(E,l*(.3+.4*H1(17)),g?2.3:.95,by+.35,fl-by-.35+Math.min(2,b.h-.2),g?L.gate:L.wood,g?gate:[.8,.74,.66],0,0,g?1:.5,1);if(l>6&&b.h>2.2&&H1(18)<.5&&b.win!==0)over(E,l*.86,.8,fl+1.05,.7,L.plasterW,WHITE,.28,.3,.72,.77)}
   continue}
  const sg=M?split(poly[S<0?i:(i+1)%n],poly[S<0?(i+1)%n:i],M):[[0,1,0]];let big=null;for(const s of sg)if(s[2]===0&&(!big||s[1]-s[0]>big[1]-big[0]))big=s;
  for(const s of sg){const a=s[0]*l,c=s[1]*l,fr=i===front&&s===big,m=Math.max(1,Math.round((c-a)/ww)),dk=Math.min(m-1,m<3?0:(m>>1)-(H1(19)<.4?1:0));if(fr){FE=E;F0=a;F1=c;DS=a+(c-a)*(dk+.5)/m;GS=garage&&m>3?(dk>=m/2?0:m-1):-1;GX=a+(c-a)*(GS+.5)/m}
   if(belt&&s[2]===0&&c-a>1){const y=fl+fh-.08;G.quad(E.p(a,y,.04),E.p(c,y,.04),E.p(c,y+.16,.04),E.p(a,y+.16,.04),L.plaster,trim,0,.4,(c-a)/3,.45)}
   s[2]===0?wall(E,a,c,lay,col,fl,top,0,lv,{i,front:fr,door:dk,gar:GS,up:pt&2}):wall(E,a,c,alay,acol,fl,atop,0,1,{i:i+40,an:1})}}
 // əsas gövdənin əlavədən yuxarıda açıq qalan divarı
 if(M)for(const[k,a0,a1,pt]of[['v0',M.u0,M.u1,u=>[u,M.v0]],['v1',M.u0,M.u1,u=>[u,M.v1]],['u0',M.v0,M.v1,v=>[M.u0,v]],['u1',M.v0,M.v1,v=>[M.u1,v]]]){const c=k[0]==='u'?0:1,iv=[];for(let i=0;i<n;i++){const p=poly[i],q=poly[(i+1)%n];if(Math.abs(p[c]-M[k])<.75&&Math.abs(q[c]-M[k])<.75){const s=[p[1-c],q[1-c]].sort((x,y)=>x-y);iv.push(s)}}iv.sort((x,y)=>x[0]-y[0]);let t=a0;iv.push([a1,a1]);for(const s of iv){const e=Math.min(a1,s[0]);if(e-t>.3){let A0=pt(t),A1=pt(e);if(k==='v0'||k==='u1')[A0,A1]=[A1,A0];G.quad(Q(...A1,atop-.1),Q(...A0,atop-.1),Q(...A0,top),Q(...A1,top),lay,col,0,.3,(e-t)/3,.3+(top-atop)/3)}t=Math.max(t,s[1])}}
 // ------- dam
 const cap=(y,l,c)=>{const sh=poly.map(p=>new THREE.Vector2(p[0],p[1]));let T=[];try{T=THREE.ShapeUtils.triangulateShape(sh,[])}catch{}for(const t of T){let v=t.map(k=>Q(sh[k].x,sh[k].y,y));if((v[1][0]-v[0][0])*(v[2][2]-v[0][2])-(v[1][2]-v[0][2])*(v[2][0]-v[0][0])>0)v=[v[0],v[2],v[1]];G.tri(...v,l,c,...v.map(p=>[p[0]/3,p[2]/3]))}};
 // dördbucaq, hər küncün öz uv-si ilə
 const F4=(p,l,c,uv)=>{const o=G.u.length;G.quad(...p,l,c,0,0,1,1);for(let i=0;i<4;i++){G.u[o+i*2]=uv[i][0];G.u[o+i*2+1]=uv[i][1]}};
 const ov=Math.min(b.e??9,shed?.2:hall?.35:.38+.2*H1(29)),main=M||R[0]||{u0:-ol/2,u1:ol/2,v0:-ow/2,v1:ow/2},mw=Math.min(main.u1-main.u0,main.v1-main.v0),rh=b.rh||Math.min(hall?3.4:3.2,mw*(hall?.15:shed?.2:.23+.08*H1(30))),K=rh/(mw/2),hip=b.rs?b.rs==='hip':home&&H1(6)<.66&&(R.length>1||ol>ow*1.06);
 const gm=H1(32),glay=gm<.6||hall||b.photo?lay:gm<.8?L.wood:(L.prof??L.metal),gc2=glay===lay?col:glay===L.wood?[.95,.88,.78]:tint(SHEET[H1(33)*5|0],glay);
 // bir düzbucağın damı: e[0],e[1] uclar – 'g' ikiyamac, 'h' dördyamac, ədəd = başqa damın içinə girən uc
 const roof=(r,e,ty,ov,fas)=>{const al=r.u1-r.u0>=r.v1-r.v0,a=al?[r.u0,r.u1]:[r.v0,r.v1],c=al?[r.v0,r.v1]:[r.u0,r.u1],hw=(c[1]-c[0])/2,m=(c[0]+c[1])/2,T=(s,t,y)=>al?Q(s,t,y):Q(t,s,y),y0=ty+.02,ye=y0-ov*K,yr=y0+hw*K,sl=Math.hypot(1,K),W=hw+ov;
  const s=[0,1].map(i=>{const d=i?1:-1;return typeof e[i]==='number'?[e[i],e[i]]:e[i]==='h'?[a[i]+d*ov,Math.abs(a[1]-a[0])>2*hw+.1?a[i]-d*hw:(a[0]+a[1])/2]:[a[i]+d*ov,a[i]+d*ov]});
  const ccw=(p,uv)=>{const[A,B,C]=p;const ny=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);if(ny<0){p.reverse();uv.reverse()}p.length===4?F4(p,rl,rc,uv):G.tri(...p,rl,rc,...uv)},vs=W*sl/3*(k3<.5?1:1);
  for(const d of[-1,1]){const E=m+d*W,p=[T(s[0][0],E,ye),T(s[1][0],E,ye),T(s[1][1],m,yr),T(s[0][1],m,yr)];ccw(p,[[s[0][0]*k3,0],[s[1][0]*k3,0],[s[1][1]*k3,vs],[s[0][1]*k3,vs]]);if(fas)G.quad(T(s[0][0],E,ye-.13),T(s[1][0],E,ye-.13),T(s[1][0],E,ye+.01),T(s[0][0],E,ye+.01),L.plaster,trim,0,.4,1,.45)}
  for(const i of[0,1]){const d=i?1:-1;if(e[i]==='h'){ccw([T(s[i][0],m-W,ye),T(s[i][0],m+W,ye),T(s[i][1],m,yr)],[[(m-W)*k3,0],[(m+W)*k3,0],[m*k3,vs]]);if(fas)G.quad(T(s[i][0],m-W,ye-.13),T(s[i][0],m+W,ye-.13),T(s[i][0],m+W,ye+.01),T(s[i][0],m-W,ye+.01),L.plaster,trim,0,.4,1,.45)}
   else if(e[i]==='g'){const A=T(a[i],m-hw,ty-.05),B=T(a[i],m+hw,ty-.05),C=T(a[i],m,yr-.02);(d>0)===al?G.tri(B,A,C,glay,gc2,[0,0],[hw*2/3,0],[hw/3,hw*K/3]):G.tri(A,B,C,glay,gc2,[0,0],[hw*2/3,0],[hw/3,hw*K/3]);
    if(fas)for(const q of[-1,1])G.quad(T(s[i][0],m+q*W,ye-.14),T(s[i][0],m,yr-.14),T(s[i][0],m,yr+.01),T(s[i][0],m+q*W,ye+.01),L.plaster,trim,0,.4,1,.45)}}
  return{al,m,yr}};
 const roofs=(R,y,ov,end,fas)=>{const I=R.map(r=>({r,w:Math.min(r.u1-r.u0,r.v1-r.v0),al:r.u1-r.u0>=r.v1-r.v0})).sort((a,b)=>b.w-a.w||(b.r.u1-b.r.u0)*(b.r.v1-b.r.v0)-(a.r.u1-a.r.u0)*(a.r.v1-a.r.v0));
  I.forEach((q,i)=>{const r=q.r,ax=q.al?['u0','u1','v0','v1']:['v0','v1','u0','u1'],e=[end,end];for(let k=0;k<i;k++){const t=I[k].r,hw=I[k].w/2;if(r[ax[2]]<t[ax[2]]-.1||r[ax[3]]>t[ax[3]]+.1)continue;   // t eninə r-i tam örtür
     for(const s of[0,1]){if(typeof e[s]==='number')continue;const x=r[ax[s]];if(x<t[ax[0]]-.1||x>t[ax[1]]+.1)continue;const c=I[k].al!==q.al?(t[ax[0]]+t[ax[1]])/2:s?Math.min(x,t[ax[0]]+hw+ov):Math.max(x,t[ax[1]]-hw-ov);e[s]=c}}
   if(typeof e[0]==='number'&&typeof e[1]==='number'&&e[1]-e[0]<.2)return;const q2=roof(r,e,y,ov,fas);if(!i)RI=q2})};let RI=null;
 if(flat){cap(top+.02,L.concrete,rc);for(let i=0;i<n;i++){const E=edge(i);G.quad(E.p(0,top),E.p(E.l,top),E.p(E.l,top+.35),E.p(0,top+.35),lay,col,0,0,E.l/3,.12)}}
 else if(!rectOK){ // əyri kontur: qabarıqdırsa hər kənardan bir yamac (kəsişən müstəvilər), deyilsə örtük lövhə
  const hu=hull(poly),ca=parea(hu);if(ca*.9<A){const w=2*A/ol,k=Math.min(K,rh/(w/2)),m=hu.length,Ln=hu.map((p,i)=>{const q=hu[(i+1)%m],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return{nx:-(q[1]-p[1])/l,ny:(q[0]-p[0])/l,x:p[0],y:p[1],l}}).filter(q=>q.l>.3),D=(q,p)=>(p[0]-q.x)*q.nx+(p[1]-q.y)*q.ny+ov;const g=99;
   for(const q of Ln){let f=[[-g,-g],[g,-g],[g,g],[-g,g]];const cut=h=>{const o=[];for(let i=0,j=f.length-1;i<f.length;j=i++){const a=f[j],c=f[i],da=h(a),dc=h(c);if(da*dc<0){const t=da/(da-dc);o.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t])}if(dc>=0)o.push(c)}f=o};cut(p=>D(q,p));for(const t of Ln)if(t!==q&&f.length)cut(p=>D(t,p)-D(q,p));
    for(let i=1;i+1<f.length;i++){const t=[f[0],f[i+1],f[i]];G.tri(...t.map(p=>Q(p[0],p[1],top+.02+(D(q,p)-ov)*k)),rl,rc,...t.map(p=>[(-p[0]*q.ny+p[1]*q.nx)*k3,D(q,p)/3]))}}}
  else cap(top+.03,rl,rc);}
 else if(shed&&R.length===1&&!b.rs&&H1(34)<.78){ // birtərəfli dam, hündür tərəf qapı üzündə
  const a=ol/2+ov,w=ow/2+ov,r1=b.rh||Math.min(1,ow*.17),d=nv(front)[1]*sgn,s=Math.abs(d)>.5?-Math.sign(d):H1(6)<.5?1:-1,A=Q(-a,w*s,top),B=Q(a,w*s,top),C=Q(a,-w*s,top+r1),D=Q(-a,-w*s,top+r1);s>0?G.quad(A,B,C,D,rl,rc,0,0,a*2*k3,w*2*k3):G.quad(B,A,D,C,rl,rc,0,0,a*2*k3,w*2*k3);
  const g=ol/2,q=ow/2*s,h=r1*(ow/2+w)/(2*w)-.02;s>0?G.quad(Q(g,-q,top),Q(-g,-q,top),Q(-g,-q,top+h),Q(g,-q,top+h),lay,col,0,0,ol/3,h/3):G.quad(Q(-g,-q,top),Q(g,-q,top),Q(g,-q,top+h),Q(-g,-q,top+h),lay,col,0,0,ol/3,h/3);for(const u of[-g,g])G.tri(Q(u,q,top),Q(u,-q,top),Q(u,-q,top+h),lay,col,[0,0],[ow/3,0],[ow/3,h/3])
 }else{roofs(M?[M]:R,top,ov,hip?'h':'g',home);if(n>4&&!M&&Math.abs(A-R.sum)>.4)cap(top-.09,rl,rc);
  for(const r of an){ // əlavənin damı: gövdəyə söykənən birtərəfli yamac
   const sd=[['u0',r.u1,-1],['u1',r.u0,1],['v0',r.v1,-1],['v1',r.v0,1]].find(([k,x])=>{const c=k[0]==='u'?['v0','v1']:['u0','u1'];return Math.abs(M[k]-x)<.1&&Math.min(r[c[1]],M[c[1]])-Math.max(r[c[0]],M[c[0]])>(r[c[1]]-r[c[0]])*.9});if(!sd){roofs([r],atop,.15,'g');continue}
   const u=sd[0][0]==='u',d=sd[2],x0=M[sd[0]],x1=u?(d>0?r.u1:r.u0):(d>0?r.v1:r.v0),c0=u?r.v0:r.u0,c1=u?r.v1:r.u1,D=Math.abs(x1-x0),eave=lv===1&&(hip||u!==RI.al),rr=lv>1?Math.min(1.35,D*.22):eave?.38:Math.min(1,D*.2),T=(x,c,y)=>u?Q(x,c,y):Q(c,x,y),k=rr/D,o=Math.min(ov,.3),p=[T(x1+d*o,c0-o,atop-o*k),T(x1+d*o,c1+o,atop-o*k),T(x0,c1+o,atop+rr),T(x0,c0-o,atop+rr)],uv=[[c0*k3,0],[c1*k3,0],[c1*k3,D/3],[c0*k3,D/3]];
   const ny=(p[1][2]-p[0][2])*(p[2][0]-p[0][0])-(p[1][0]-p[0][0])*(p[2][2]-p[0][2]);if(ny<0){p.reverse();uv.reverse()}F4(p,rl,rc,uv);for(const c of[c0,c1])G.tri(T(x1,c,atop-.02),T(x0,c,atop-.02),T(x0,c,atop+rr-.02),alay,acol,[0,0],[D/3,0],[D/3,rr/3])}
  if(b.ch??(home&&lv<3&&H1(8)<.55)){const r=main,al=RI.al,t=(H1(35)-.5)*.5,L0=al?r.u1-r.u0:r.v1-r.v0,c=al?Q((r.u0+r.u1)/2+t*L0,RI.m+.35,0):Q(RI.m+.35,(r.v0+r.v1)/2+t*L0,0),h=RI.yr+.55+.3*H1(36)-top;G.box(c[0],top,c[2],dx,dz,.24,h,.24,H1(37)<.6?L.brick:L.plaster,[.75,.7,.65],.4)}
  if(church){const c=Q(0,0,0),r2=rh;for(let i=0;i<8;i++){const a0=i/8*TAU,a1=(i+1)/8*TAU,R=ow*.28,p=(t,y,q=R)=>[c[0]+Math.cos(t)*q,y,c[2]+Math.sin(t)*q];G.quad(p(a1,top),p(a0,top),p(a0,top+r2+5),p(a1,top+r2+5),L.stone,[.85,.8,.72],0,0,.6,2);G.tri(p(a1,top+r2+5,R*1.15),p(a0,top+r2+5,R*1.15),[c[0],top+r2+10,c[2]],L.rmetal,tint('#5d6b62',L.rmetal),[0,0],[1,0],[.5,2])}}}
 if(!home||!FE||shop)return;
 // ------- ön üz: qapı, pillə, şüşəbənd (1) / açıq eyvan (2), bayır pilləkəni (4)
 const E=FE,fw=F1-F0,ph=b.photo&&b.photo[front],t=pt,porch=t&&fw>4.6;
 if(!ph){door(E,DS,fl);if(GS>=0)over(E,GX,2.5,by+.3,fl-by+2,L.gate,gate,0,0,1,1,.035)}
 if(!porch||lv>1){const g=terrainH(...(q=>[q[0]+cx,q[2]+cz])(E.p(DS,0,.6)))-.1;if(fl-g>.24){const c=E.p(DS,0,.45);G.box(c[0],g,c[2],E.ex,E.ez,.8,(fl-g)*.9,.45,L.concrete,[.7,.68,.64],.33)}}
 if(!porch)return;
 const d=1.2+.4*H1(39),hl=Math.min(6.2,fw*(.34+.13*H1(40))),sc=(F0+F1)/2,yF=lv>1?fl+(lv-1)*fh:fl,q=(u,v,y)=>E.p(sc+u,y,v),q4=(...a)=>G.quad(...a);
 const c=q(0,d/2,0);G.box(c[0],yF-.18,c[2],E.ex,E.ez,hl,.18,d/2,L.concrete,[.7,.68,.64],.33);if(lv===1)q4(q(-hl,d,by),q(hl,d,by),q(hl,d,fl-.1),q(-hl,d,fl-.1),L.stone,stone,0,0,hl*2/3,(fl-by)/3),[-1,1].forEach(s=>q4(q(s*hl,s>0?d:0,by),q(s*hl,s>0?0:d,by),q(s*hl,s>0?0:d,fl-.1),q(s*hl,s>0?d:0,fl-.1),L.stone,stone,0,0,.5,.3));
 // kiçik dam əsas damın ətəyindən davam edir (ikiyamacın alnında divara söykənir)
 const e=.25,ev=hip||Math.abs(E.ex*dx+E.ez*dz)>.7===RI?.al,rb=top-.3,vi=ev&&RI?-.35:0,rt=ev&&RI?top+.03+.35*K:top+.2;q4(q(-hl-e,d+e,rb),q(hl+e,d+e,rb),q(hl+e,vi,rt),q(-hl-e,vi,rt),rl,rc,0,0,hl*2*k3,.6);
 const np=lv>1||t&2?Math.max(2,Math.round(hl*2/3)+1):0,round=H1(41)<.5;for(let k=0;k<np;k++){const p=q(-hl+.12+(hl*2-.24)*k/(np-1),d-.12,0);G.post(p[0],by,p[2],(t&1?yF-.1:rb+(rt-rb)*(e+.12)/(d+e-vi)-.03)-by,round?.1:.06,round?L.plaster:L.metal,round?[.72,.71,.68]:[.5,.5,.48])}
 if(t&1){const un=Math.max(2,Math.round(hl*2/2.6)),g=H1(42)<.7?[.86,.86,.84]:[.5,.62,.68];q4(q(-hl,d,yF),q(hl,d,yF),q(hl,d,rb+.04),q(-hl,d,rb+.04),L.gallery,g,0,0,un,1);for(const s of[-1,1])q4(q(s*hl,s>0?d:0,yF),q(s*hl,s>0?0:d,yF),q(s*hl,s>0?0:d,s>0?rt-.05:rb+.04),q(s*hl,s>0?d:0,s>0?rb+.04:rt-.05),L.gallery,g,0,0,.5,1)}
 else{if(lv>1&&!ph)door(E,DS,yF);if(lv>1||fl-by>.7){const v=d-.04,sol=H1(43);if(sol<.45){const sl=sol<.25?(L.prof??L.metal):L.wood,sc2=sol<.25?gate:[.85,.78,.68];q4(q(-hl,v,yF),q(hl,v,yF),q(hl,v,yF+.95),q(-hl,v,yF+.95),sl,sc2,0,0,hl*2/3,.32);if(lv>1)for(const s of[-1,1])q4(q(s*hl,0,yF),q(s*hl,v,yF),q(s*hl,v,yF+.95),q(s*hl,0,yF+.95),sl,sc2,0,0,.5,.32)}
  else{for(const h of[.12,.92])q4(q(-hl,v,yF+h),q(hl,v,yF+h),q(hl,v,yF+h+.06),q(-hl,v,yF+h+.06),L.metal,gate,0,0,1,.05);const m=Math.round(hl*2/.62);for(let k=0;k<=m;k++){const u=-hl+hl*2*k/m;q4(q(u-.02,v,yF),q(u+.02,v,yF),q(u+.02,v,yF+.95),q(u-.02,v,yF+.95),L.metal,gate,0,0,.05,.3)}}}}
 if(t&4){const u1=H1(12)<.5?1:-1,ln=Math.min((yF-by-.4)*1.15,hl*2+1.5),ua=u1*hl,ub=u1*(hl-ln),v0=d,v1=v0+1,lo=by+.4,S1=(v,f)=>{const a=q(ub,v,lo-.3),b=q(ua,v,yF-.3),c=q(ua,v,yF),e=q(ub,v,lo);f?q4(a,b,c,e,L.concrete,[.66,.64,.6],0,0,ln/3,.1):q4(b,a,e,c,L.concrete,[.66,.64,.6],0,0,ln/3,.1)};const A=q(ub,v1,lo),B=q(ub,v0,lo),C=q(ua,v0,yF),D=q(ua,v1,yF);
  u1>0?q4(B,A,D,C,L.stairs,[.8,.78,.74],0,0,.33,2):q4(A,B,C,D,L.stairs,[.8,.78,.74],0,0,.33,2);S1(v1,u1>0);S1(v0,u1<0);const p=q(ua,v1-.1,0);G.post(p[0],by,p[2],yF-by,.09,L.concrete,[.7,.68,.64])}
}
// kənarı M-ə görə böl: [[t0,t1,0 gövdə|1 əlavə]]
function split(a,c,M){const du=c[0]-a[0],dv=c[1]-a[1],k=Math.abs(du)>=Math.abs(dv)?0:1,l=k?dv:du,lo=k?M.v0:M.u0,hi=k?M.v1:M.u1,x=k?a[0]:a[1],p=k?M.u0:M.v0,q=k?M.u1:M.v1;if(Math.abs(x-p)>.75&&Math.abs(x-q)>.75)return[[0,1,1]];let t0=(lo-a[k])/l,t1=(hi-a[k])/l;if(t0>t1)[t0,t1]=[t1,t0];const e=.75/Math.abs(l);t0=t0<e?0:t0;t1=t1>1-e?1:t1;if(t1-t0<e)return[[0,1,1]];const o=[];if(t0>0)o.push([0,t0,1]);o.push([t0,t1,0]);if(t1<1)o.push([t1,1,1]);return o}
// bütün kənarlar evin oxlarına paraleldirmi (≤.6 m kənaraçıxma)
function axial(p){for(let i=0,j=p.length-1;i<p.length;j=i++)if(Math.min(Math.abs(p[i][0]-p[j][0]),Math.abs(p[i][1]-p[j][1]))>.6)return false;return true}
function hull(p){const s=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),h=q=>{const o=[];for(const p of q){while(o.length>1&&(o.at(-1)[0]-o.at(-2)[0])*(p[1]-o.at(-2)[1])-(o.at(-1)[1]-o.at(-2)[1])*(p[0]-o.at(-2)[0])<=0)o.pop();o.push(p)}o.pop();return o};return[...h(s),...h(s.reverse())]}
