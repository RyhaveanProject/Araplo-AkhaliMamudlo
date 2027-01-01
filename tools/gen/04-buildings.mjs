// Binalar: 1) features/04-buildings.json > recover (atılmış, peyklə təsdiqlənmiş real izlər) əlavə olunur  2) yola görə sürüşdürülmüş / kəsilmiş binalar mənbədəki yerinə mümkün qədər qaytarılır
// Faylı yenidən qurmaq: python3 tools/gen/04-ghosts.py İŞ_QOVLUĞU g.json && node tools/gen/04-buildings.mjs g.json İŞ_QOVLUĞU/data/osm_all.json
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
export const GAP=.1;          // yolun kənarı ilə divar arasında ən az boşluq (build-chunks: .35)
export const NUDGE=0;         // m. >0 olsa yol oxu bina yanında ən çox bu qədər yana əyilir (yollar 07-nin işidir, ona görə söndürülüb)
const inP=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const sd=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;let t=l?((x-a[0])*dx+(z-a[1])*dz)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
const X=(p,q,u,v)=>{const d=(q[0]-p[0])*(v[1]-u[1])-(q[1]-p[1])*(v[0]-u[0]);if(!d)return false;const t=((u[0]-p[0])*(v[1]-u[1])-(u[1]-p[1])*(v[0]-u[0]))/d,s=((u[0]-p[0])*(q[1]-p[1])-(u[1]-p[1])*(q[0]-p[0]))/d;return t>=0&&t<=1&&s>=0&&s<=1};
export const segPoly=(r,a,b)=>{if(inP(a[0],a[1],r)||inP(b[0],b[1],r))return 0;let m=99;for(let i=0,j=r.length-1;i<r.length;j=i++){if(X(a,b,r[j],r[i]))return 0;m=Math.min(m,sd(r[i][0],r[i][1],a,b),sd(a[0],a[1],r[j],r[i]),sd(b[0],b[1],r[j],r[i]))}return m};
const cross=(p,q)=>{for(const a of p)if(inP(a[0],a[1],q))return true;for(const a of q)if(inP(a[0],a[1],p))return true;for(let i=0,j=p.length-1;i<p.length;j=i++)for(let k=0,l=q.length-1;k<q.length;l=k++)if(X(p[j],p[i],q[l],q[k]))return true;return false};
const bb=r=>{const x=r.map(q=>q[0]),z=r.map(q=>q[1]);return[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};
const cen=r=>{let x=0,z=0;for(const q of r){x+=q[0];z+=q[1]}return[x/r.length,z/r.length]};
const near=(H,r,m)=>{const b=bb(r);return H.near((b[0]+b[2])/2,(b[1]+b[3])/2,Math.hypot(b[2]-b[0],b[3]-b[1])/2+m)};
const mv=(r,x,z)=>r.map(q=>[q[0]+x,q[1]+z]);
function nudge(c,bad,T){const{edges,RH,BH}=c,ST=.1,K=Math.round(T/ST),N=2*K+1,lim=Math.max(1,Math.round(.3/ST)),hit=new Map();let moved=0,mx=0;
 for(const q of bad)for(const s of near(RH,q.b.r,8))if(s.e.h!=='path'&&!s.e.br&&segPoly(q.b.r,s.a,s.b)<s.e.w/2+.35){let a=hit.get(s.e);a||hit.set(s.e,a=new Set());a.add(q)}
 for(const[e,Q]of hit){const S=[];for(let i=0;i<e.p.length;i++){if(i){const a=e.p[i-1],b=e.p[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2);for(let k=1;k<n;k++)S.push({x:a[0]+(b[0]-a[0])*k/n,z:a[1]+(b[1]-a[1])*k/n})}S.push({x:e.p[i][0],z:e.p[i][1],v:1})}
  const n=S.length,w=e.w/2+.38;S.forEach((s,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(n-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;s.nx=-(b.z-a.z)/l;s.nz=(b.x-a.x)/l;const B=[...BH.near(s.x,s.z,w+T+1)];
   s.c=Array.from({length:N},(_,k)=>{const t=(k-K)*ST,x=s.x+s.nx*t,z=s.z+s.nz*t;let p=0;for(const q of B){const r=Q.has(q)?q.b.r:q.r,inn=inP(x,z,r);let d=99;for(let i=0,j=r.length-1;i<r.length;j=i++)d=Math.min(d,sd(x,z,r[j],r[i]));const g=w-(inn?-d:d);if(g>0)p+=g*(Q.has(q)?40:400)}return p+t*t*.15+((i===0||i===n-1)&&k!==K?1e9:0)})});
  let D=S[0].c.slice();const back=[];for(let i=1;i<n;i++){const E=new Float64Array(N),P=new Int16Array(N);for(let k=0;k<N;k++){let m=1e18,mk=k;for(let j=Math.max(0,k-lim);j<=Math.min(N-1,k+lim);j++){const v=D[j]+(k-j)*(k-j)*ST*ST*20;if(v<m){m=v;mk=j}}E[k]=m+S[i].c[k];P[k]=mk}back.push(P);D=E}
  let k=K;const o=new Float64Array(n);for(let i=n-1;i>=0;i--){o[i]=(k-K)*ST;if(i)k=back[i-1][k]}
  if(!o.some(v=>Math.abs(v)>.05))continue;const p=[];for(let i=0;i<n;i++)if(S[i].v||Math.abs(o[i])>.01&&i%2===0)p.push([S[i].x+S[i].nx*o[i],S[i].z+S[i].nz*o[i]]);e.p=p;e.len=0;for(let i=1;i<p.length;i++)e.len+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);moved++;mx=Math.max(mx,...o.map(Math.abs))}
 RH.m.clear();for(const e of edges)for(let i=1;i<e.p.length;i++)RH.add(e.p[i-1][0],e.p[i-1][1],e.p[i][0],e.p[i][1],{a:e.p[i-1],b:e.p[i],e});return{yol:moved,maxM:+mx.toFixed(2)}}
export function mid(c){const{B,BH,RH,obb,area,r1,feats}=c,out={};
 const pen=(r,g=GAP)=>{let w=0,S=null;for(const s of near(RH,r,8)){if(s.e.h==='path')continue;const q=s.e.w/2+g-segPoly(r,s.a,s.b);if(q>w){w=q;S=s}}return[w,S]};
 const unhash=q=>{for(const a of BH.m.values()){const j=a.indexOf(q);if(j>=0)a.splice(j,1)}},set=(q,r)=>{unhash(q);const[x,z]=cen(r);Object.assign(q,{r,A:Math.abs(area(r)),cx:x,cz:z,o:obb(r)});BH.add(...bb(r),q)};
 const kk=o=>Math.round(r1(o.x)*2)/2+'_'+Math.round(r1(o.z)*2)/2;
 // başqa bina ilə toqquşma yalnız mənbədə toxunmayanlar üçün sayılır
 const free=(q,r)=>{for(const u of near(BH,r,1))if(u!==q&&cross(r,u.r)&&!cross(q.b.r,u.b.r))return false;return true};
 // ---- 1) itmiş binalar
 const rec=feats.flatMap(f=>f.recover||[]);let add=0;const gone=new Set();out.itmiş={};
 for(const g of rec){let r=g.r;if(area(r)<0)r=r.slice().reverse();const[w]=pen(r);if(w>0){out.itmiş[g.id]='yolda';continue}let bad=false;const C0=cen(r),rs=r.map(p=>[C0[0]+(p[0]-C0[0])*.96,C0[1]+(p[1]-C0[1])*.96]);   // künc-küncə toxunma sayılmır
  for(const q of near(BH,r,1))if(cross(rs,q.r)){if(q.b.p.source==='sentinel-gh'){gone.add(q.b.p);unhash(q);B.splice(B.indexOf(q),1);out.silinənTəxmini=(out.silinənTəxmini||0)+1}else bad=true}if(bad){out.itmiş[g.id]='başqa bina';continue}
  const A=Math.abs(area(r)),q={r,A,b:{r,A,gh:g.k==='gh',p:{source:'Microsoft ML Buildings',roofrgb:g.rgb,id:g.id,...(g.k==='gh'?{class:'greenhouse'}:{})}},kind:g.k,ov:{conf:'approx',sr:g.src}};[q.cx,q.cz]=cen(r);q.o=obb(r);q.key=kk(q.o);for(const f of feats){const v=f.buildings?.[q.key];if(v){Object.assign(q.ov,v);if(v.k)q.kind=v.k}}B.push(q);BH.add(...bb(r),q);add++}
 out.əlavə=add;
 // yola görə tamam atılanlar: tam iz ən çox 4.5 m sürüşdürülür, alınmasa yol tərəfdən kəsilir
 const have=new Set(B.map(q=>q.b.p)),dk=feats.flatMap(f=>f.drop||[]).map(k=>k.split('_').map(Number));out.yoldan=0;out.qaytarılmadı=0;
 for(const f of c.gj.features){const p=f.properties;if(!p.building||have.has(p)||gone.has(p))continue;for(const g of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates){let r=g[0].map(c.P).slice(0,-1);if(r.length<3||Math.abs(area(r))<4)continue;if(area(r)<0)r.reverse();const A=Math.abs(area(r)),q={b:{r,A,gh:p.class==='greenhouse',p},ov:{conf:'approx'}},o0=obb(r);q.key=kk(o0);if(dk.some(k=>Math.hypot(k[0]-o0.x,k[1]-o0.z)<4.6))continue;   // açar sürüşmüş yerə görədir
  let best=null;for(let d=0;d<=4.5&&!best;d+=.1)for(let k=0;k<(d?32:1);k++){const a=k/32*6.28319,m=mv(r,Math.cos(a)*d,Math.sin(a)*d);if(pen(m)[0]<=0&&free(q,m)){best=m;break}}
  if(!best){let m=r;for(let i=0;i<6&&m;i++){const[w,s]=pen(m);if(!s){best=m;break}const l=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])||1;let nx=-(s.b[1]-s.a[1])/l,nz=(s.b[0]-s.a[0])/l;const C=cen(m);if((C[0]-s.a[0])*nx+(C[1]-s.a[1])*nz<0){nx=-nx;nz=-nz}const h=s.e.w/2+GAP+.03,t=[];for(let a=0,b=m.length-1;a<m.length;b=a++){const u=m[b],v=m[a],du=(u[0]-s.a[0])*nx+(u[1]-s.a[1])*nz-h,dv=(v[0]-s.a[0])*nx+(v[1]-s.a[1])*nz-h;if(du*dv<0){const e=du/(du-dv);t.push([u[0]+(v[0]-u[0])*e,u[1]+(v[1]-u[1])*e])}if(dv>=0)t.push(v)}m=t.length>=3&&Math.abs(area(t))>=Math.max(4,A*.25)?t:null}}
  if(!best){out.qaytarılmadı++;continue}const el=o0.l/o0.w;q.kind=q.b.gh?'gh':A>420||el>3.4&&A>70||A>230&&el>2.4?'hall':A<30?'shed':'house';B.push(q);BH.add(...bb(best),q);set(q,best);out.yoldan++}}
 // ---- 2) yerdəyişmə
 const dis=q=>{const a=cen(q.b.r),b=q.r.length===q.b.r.length?cen(q.r):null;if(b&&Math.abs(q.A-q.b.A)<.5)return Math.hypot(a[0]-b[0],a[1]-b[1]);const u=obb(q.b.r),v=q.o;return Math.hypot(u.x-v.x,u.z-v.z)};
 const bad=B.filter(q=>q.r!==q.b.r),d0=new Map(bad.map(q=>[q,dis(q)])),sum=L=>({say:L.filter(v=>v>.05).length,'>1m':L.filter(v=>v>1).length,'>2m':L.filter(v=>v>2).length,max:+Math.max(0,...L).toFixed(2),cəm:+L.reduce((a,b)=>a+b,0).toFixed(1)});out.əvvəl={...sum([...d0.values()]),kəsilmiş:bad.filter(q=>q.A<q.b.A-.5).length};
 if(NUDGE>0)out.əyilmə=nudge(c,bad,NUDGE);
 bad.sort((a,b)=>d0.get(a)-d0.get(b));let back=0;
 for(let it=0;it<2;it++)for(const q of bad){if(q.r===q.b.r)continue;const full=q.b.r;if(pen(full)[0]<=0&&free(q,full)){set(q,full);back++;continue}
  // tam iz, ən kiçik sürüşmə: yolun kənarına qədər və bir az artıq
  let best=null;const lim=q.A<q.b.A-.5?2.5:dis(q)-.02;for(let d=.05;d<lim&&!best;d+=.05)for(let k=0;k<32;k++){const a=k/32*6.28319,r=mv(full,Math.cos(a)*d,Math.sin(a)*d);if(pen(r)[0]<=0&&free(q,r)){best=r;break}}
  if(best)set(q,best)}
 for(const q of bad){const k=kk(q.o);if(k!==q.key)q.ov={...q.ov,key:q.key}}      // redaktorun açarı köhnə yerdə qalır
 out.sonra={...sum(bad.map(dis)),kəsilmiş:bad.filter(q=>q.A<q.b.A-.5).length,tamYerində:back};out.yolda=B.filter(q=>pen(q.r,0)[0]>0).length;return JSON.stringify(out)}
// ---------- features/04-buildings.json
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const MAP=path.join(path.dirname(fileURLToPath(import.meta.url)),'../../assets/map'),J=f=>JSON.parse(fs.readFileSync(f,'utf8')),m=J(path.join(MAP,'meta.json')),G=J(process.argv[2]),osm=J(process.argv[3]),P=c=>[(c[0]-m.lon0)*m.kx,-(c[1]-m.lat0)*m.ky];
 const ell=r=>{const b=[];let best=[1e9,1];for(let i=0;i<r.length;i++){const q=r[(i+1)%r.length],a=Math.atan2(q[1]-r[i][1],q[0]-r[i][0]),c=Math.cos(a),s=Math.sin(a),u=r.map(p=>p[0]*c+p[1]*s),v=r.map(p=>p[1]*c-p[0]*s),l=Math.max(...u)-Math.min(...u),w=Math.max(...v)-Math.min(...v);if(l*w<best[0])best=[l*w,Math.max(l,w)/Math.min(l,w)]}return best[1]};
 const recover=G.filter(g=>g.ok).map(g=>({id:g.id,src:g.src,k:g.film&&(g.A>=220||ell(g.r)>=2.2)?'gh':'hall',conf:'approx',A:g.A,rgb:g.rgb,ev:g.v,r:g.r})),reject=G.filter(g=>!g.ok).map(g=>({id:g.id,x:g.x,z:g.z,A:g.A,nd:g.v.nd,db:Math.round(g.v.db),why:'bitki'}));
 const poly=osm.filter(e=>e.geometry?.length>3).map(e=>({e,t:e.tags,r:e.geometry.map(P)})),B=[];for(const f of fs.readdirSync(path.join(MAP,'chunks')))for(const b of J(path.join(MAP,'chunks',f)).b)B.push(b);
 const buildings={},cnt={};const put=(b,v)=>{const k=b.key||Math.round(b.o[0]*2)/2+'_'+Math.round(b.o[1]*2)/2;buildings[k]=v;cnt[v.use]=(cnt[v.use]||0)+1};
 for(const b of B){const[x,z]=b.o,A=b.o[2]*b.o[3],In=f=>poly.find(q=>f(q.t)&&inP(x,z,q.r)),own=In(t=>t.building);if(b.k==='gh')continue;
  if(own?.t.building==='train_station')put(b,{use:'station',conf:'real',src:'osm way '+own.e.id});else if(own?.t.building==='retail')put(b,{use:'shop',conf:'real',src:'osm way '+own.e.id});else if(own?.t.abandoned==='yes')put(b,{use:'abandoned',conf:'real',src:'osm way '+own.e.id});
  else{let q;if(q=In(t=>t.amenity==='school'))put(b,{use:'school',conf:'approx',src:'osm way '+q.e.id});
   else if(q=In(t=>t.landuse==='industrial'||t.landuse==='quarry'||t.power==='substation'))put(b,{use:'industrial',...(b.k==='house'?{k:A>=60?'hall':'shed'}:{}),conf:'approx',src:'osm way '+q.e.id});
   else if(!In(t=>t.landuse==='residential')&&(q=In(t=>t.landuse==='farmland')))put(b,{use:'farm',conf:'approx',src:'osm way '+q.e.id})}}
 fs.mkdirSync(path.join(MAP,'features'),{recursive:true});const L=a=>'[\n'+a.map(o=>JSON.stringify(o)).join(',\n')+'\n]';
 fs.writeFileSync(path.join(MAP,'features/04-buildings.json'),`{"about":${JSON.stringify('recover: Microsoft ML izləri, əvvəl NDVI-yə görə atılmışdı, Sentinel-2-nin 33 kadrında ətrafından binaya uyğun seçilir (04-ghosts.py). reject: seçilməyənlər, hazırda yaşıl sahədir, bina qoyulmur. buildings: OSM etiketi / landuse üzrə istifadə növü.')},\n"recover":${L(recover)},\n"reject":${L(reject)},\n"buildings":{\n${Object.entries(buildings).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')}\n}}\n`);console.log({recover:recover.length,reject:reject.length,növ:recover.reduce((a,r)=>(a[r.k]=(a[r.k]||0)+1,a),{}),use:cnt})}
