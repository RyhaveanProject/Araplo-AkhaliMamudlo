// Həyətlər (agent 06): hasar, darvaza, yan/arxa hasar, yol, talvar, bostan, hin.  late() c.f və c.y-i yenidən yazır.
// Mənbə: OSM-də bu ərazidə barrier=* YOXDUR (data/osm_all.json, 2 yanvar 2027-də yoxlanıb), ona görə hamısı real ev + yoldan çıxarılan ehtimaldır, conf:'est'.
// c.f: [{k:bina açarı,s:üslub,c:təsadüf 0..1,h:hündürlük,conf:'est',g?:1 qaz borusu,op?:1 darvaza açıqdır,p:[ax,az,bx,bz,növ,...]}]
//   üslub 0 profil vərəq 1 blok 2 çay daşı 3 kərpic 4 taxta 5 tor 6 suvaq   növ 0 küçə 1 darvaza 2 qonşu sərhədi 3 kiçik qapı 4 arxa sərhəd
// c.y: [növ,x,z,bucaq,uzun,en,c]   0 talvar 1 bostan 2 üzüm cərgəsi (dəyişmir) 3 həyət yolu (c<.55 çınqıl, yoxsa beton) 4 hin
// ctx.out.yard={gates:[{k,x,z,nx,nz,w}],drives:[[ax,az,bx,bz,en]],segs:[[ax,az,bx,bz,növ]]} – sonrakı gen-lər (11, 12) bunlardan qaça bilər
// Darvazasız binalar: OSM-də məktəb, mağaza, polis və s. nöqtəsi düşən və ya 7 m-də olan bina [lon,lat]
const PUBLIC=[[44.850821,41.3469216],[44.8618302,41.3545868],[44.8612834,41.3536639],[44.8515103,41.3460414],[44.8621093,41.3541273],[44.8608989,41.3541374],[44.8606781,41.3542567],[44.8920414,41.341008],[44.888506,41.3570501],[44.8762204,41.3543889],[44.8396545,41.3652309],[44.8420078,41.3671703],[44.8401295,41.3662612],[44.8403231,41.3667453],[44.8400732,41.3671994],[44.83406,41.3767321],[44.8461614,41.3695482],[44.8341872,41.3766122],[44.8407758,41.3742929],[44.8521388,41.3689732],[44.8395944,41.3675536],[44.8463738,41.3690124],[44.8398525,41.3653189],[44.8478029,41.3715618],[44.8403079,41.3657405],[44.8342794,41.3747957],[44.8368667,41.3633045],[44.8372965,41.363057],[44.8381156,41.3635971],[44.8393816,41.3638647],[44.839708,41.3650609],[44.8401739,41.3653909],[44.83418888,41.36176642],[44.83411838,41.36225336],[44.83852771,41.36826027]];
const ST=new Set(['residential','living_street','tertiary','unclassified','primary','unknown','service','track','trunk']);
const GAPS={trunk:3.6,primary:3,tertiary:1.9,path:.5,track:1},gap=h=>GAPS[h]??1.15;   // yol kənarından hasara qədər
const r2=v=>Math.round(v*100)/100,r1=v=>Math.round(v*10)/10;
const cross=(a,b,c,d)=>{const rx=b[0]-a[0],rz=b[1]-a[1],sx=d[0]-c[0],sz=d[1]-c[1],D=rx*sz-rz*sx;if(Math.abs(D)<1e-9)return null;const t=((c[0]-a[0])*sz-(c[1]-a[1])*sx)/D,u=((c[0]-a[0])*rz-(c[1]-a[1])*rx)/D;return t>=0&&t<=1&&u>=0&&u<=1?t:null};
export function late(ctx){const{B,BH,edges,hs,bDist,segDist,inPoly,obb,Hash,chunk,chunks,water,wline,rails,nodes,px,pz,grid,out}=ctx;
 const st={houses:0,public:0,front:0,gates:0,narrow:0,nogate:0,nofront:0,side:0,rear:0,segs:0,cutRoad:0,cutBld:0,drives:0,arbour:0,plot:0,hen:0,treesMoved:0,treesDropped:0};
 // ---- yol, su, dəmir yolu
 const RH=new Hash(25),XH=new Hash(25);for(const e of edges)for(let i=1;i<e.p.length;i++)RH.add(...e.p[i-1],...e.p[i],{a:e.p[i-1],b:e.p[i],e});
 const addX=(l,r)=>{for(let i=1;i<l.length;i++)XH.add(l[i-1][0]-9,l[i-1][1]-9,l[i][0]+9,l[i][1]+9,{a:l[i-1],b:l[i],r})};for(const l of rails)addX(l,6);for(const w of wline)if(w.k!=='river')addX(w.l,1.6);
 const wb=water.map(w=>{const x=w.r.map(q=>q[0]),z=w.r.map(q=>q[1]);return[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z),w.r]}),wet=(x,z)=>wb.some(w=>x>w[0]&&x<w[2]&&z>w[1]&&z<w[3]&&inPoly(x,z,w[4]));
 const deg=nodes.map(()=>0);for(const e of edges){deg[e.a]++;deg[e.b]++}
 // dalan küçənin ucu açıq qalır: 7 m görünməz davam (bina yoxdursa)
 for(const e of edges)if(ST.has(e.h))for(const[n,i,j]of[[e.a,0,1],[e.b,e.p.length-1,e.p.length-2]])if(deg[n]===1&&e.p.length>1){const a=e.p[i],b=e.p[j],l=Math.hypot(a[0]-b[0],a[1]-b[1])||1,dx=(a[0]-b[0])/l,dz=(a[1]-b[1])/l;let d=0;while(d<7&&bDist(a[0]+dx*(d+1),a[1]+dz*(d+1),6)>1.5)d++;if(d>1)RH.add(a[0],a[1],a[0]+dx*d,a[1]+dz*d,{a,b:[a[0]+dx*d,a[1]+dz*d],e,end:1})}
 const fr=(x,z)=>{let m=9;for(const s of RH.near(x,z,16))m=Math.min(m,segDist(x,z,s.a,s.b)-s.e.w/2-gap(s.e.h));return m};              // ≥0: hasar xəttinin arxası
 const re=(x,z)=>{let m=9;for(const s of RH.near(x,z,14))m=Math.min(m,segDist(x,z,s.a,s.b)-s.e.w/2);return m};
 const other=(x,z)=>{for(const s of XH.near(x,z,1))if(segDist(x,z,s.a,s.b)<s.r)return false;return !wet(x,z)};
 const BM=.16,free=(x,z)=>bDist(x,z,6)>BM&&other(x,z);
 const pDist=(x,z,r)=>{let m=1e9,P=null;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[j],b=r[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;let t=l?((x-a[0])*dx+(z-a[1])*dz)/l:0;t=t<0?0:t>1?1:t;const X=a[0]+dx*t,Z=a[1]+dz*t,d=Math.hypot(x-X,z-Z);if(d<m){m=d;P=[X,Z]}}return[inPoly(x,z,r)?0:m,P]};
 const bHit=(a,b,f)=>{for(const q of BH.near((a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])/2+1)){if(f&&f(q))continue;if(inPoly(...a,q.r)||inPoly(...b,q.r))return q;for(let i=0,j=q.r.length-1;i<q.r.length;j=i++)if(cross(a,b,q.r[j],q.r[i])!==null)return q}return null};
 const rHit=(a,b)=>{for(const s of RH.near((a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])/2+1))if(s.e.h!=='path'&&cross(a,b,s.a,s.b)!==null)return s;return null};
 // ---- küçə adı: düz davam edən kənarlar bir küçədir (ən yaxın küçə yoxlaması üçün)
 const sid=edges.map((_,i)=>i),fd=i=>{while(sid[i]!==i)i=sid[i];return i},at=nodes.map(()=>[]);edges.forEach((e,i)=>{if(!ST.has(e.h))return;const n=e.p.length,d=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};at[e.a].push([i,d(e.p[0],e.p[1])]);at[e.b].push([i,d(e.p[n-1],e.p[n-2])])});
 for(const l of at){const P=[];for(let i=0;i<l.length;i++)for(let j=0;j<i;j++)P.push([l[i][1][0]*l[j][1][0]+l[i][1][1]*l[j][1][1],l[i][0],l[j][0]]);const u=new Set();for(const[c,i,j]of P.sort((a,b)=>a[0]-b[0]))if(c<-.8&&!u.has(i)&&!u.has(j)){u.add(i);u.add(j);sid[fd(i)]=fd(j)}}
 const eid=new Map(edges.map((e,i)=>[e,i]));
 // ---- yaşayış evləri
 const pub=new Set();for(const[lo,la]of PUBLIC){const x=px(lo),z=pz(la);let b=null,bd=7;for(const q of BH.near(x,z,9)){if(q.kind==='gh'||q.kind==='shed')continue;const d=pDist(x,z,q.r)[0];if(d<bd){bd=d;b=q}}if(b)pub.add(b)}
 const isPub=q=>pub.has(q)||!!q.ov?.use||['church','train_station','retail','school'].includes(q.b.p.class),home=q=>q.kind==='house'&&q.A<450&&!isPub(q);
 for(const q of B){if(q.kind==='house')home(q)?st.houses++:st.public++}
 // ---- küçə xətləri (zəncir): yol birləşməsinin ofset konturu
 const Ch=[];for(let ei=0;ei<edges.length;ei++){const e=edges[ei];if(!ST.has(e.h)||e.br)continue;const off=e.w/2+gap(e.h);for(const sd of[1,-1]){const S=[],P=e.p,N=[];for(let i=1;i<P.length;i++){const l=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])||1;N.push([-(P[i][1]-P[i-1][1])/l*sd,(P[i][0]-P[i-1][0])/l*sd,l])}
   const add=(p,nx,nz)=>S.push([p[0]+nx*off,p[1]+nz*off,nx,nz]);for(let i=0;i<N.length;i++){const[nx,nz,l]=N[i],n=Math.max(1,Math.round(l));for(let k=i?1:0;k<=(i+1<N.length?n-1:n);k++)add([P[i][0]+(P[i+1][0]-P[i][0])*k/n,P[i][1]+(P[i+1][1]-P[i][1])*k/n],nx,nz);
    if(i+1<N.length){const q=N[i+1];for(let k=0;k<=4;k++){let x=nx+(q[0]-nx)*k/4,z=nz+(q[1]-nz)*k/4;const m=Math.hypot(x,z)||1;add(P[i+1],x/m,z/m)}}}
   const ok=s=>fr(s[0],s[1])>-.04&&free(s[0],s[1]),V=S.map(ok),mid=(a,b)=>{for(let k=0;k<7;k++){const m=a.map((v,i)=>(v+b[i])/2);if(ok(m))a=m;else b=m}return a};
   for(let i=0;i<S.length;){if(!V[i]){i++;continue}let j=i;while(j<S.length&&V[j])j++;const c=S.slice(i,j);if(i&&Math.hypot(S[i-1][0]-S[i][0],S[i-1][1]-S[i][1])<3)c.unshift(mid(S[i],S[i-1]));if(j<S.length&&Math.hypot(S[j][0]-S[j-1][0],S[j][1]-S[j-1][1])<3)c.push(mid(S[j-1],S[j]));if(sd<0)c.reverse();for(const s of c)s[4]=ei;Ch.push(c);i=j}}}
 // zəncirlərin uclarını birləşdir (küçə boyu düyünlər, künclər)
 {const E=[];Ch.forEach((c,i)=>{if(c.length<2)return;E.push([i,0]);E.push([i,1])});const pt=([i,s])=>s?Ch[i][Ch[i].length-1]:Ch[i][0],eh=new Hash(8);for(const q of E)eh.add(pt(q)[0],pt(q)[1],pt(q)[0],pt(q)[1],q);const L=[];for(const a of E)for(const b of eh.near(pt(a)[0],pt(a)[1],5.5))if(a[0]!==b[0]&&a[1]===1&&b[1]===0){const A=pt(a),Q=pt(b),d=Math.hypot(A[0]-Q[0],A[1]-Q[1]);if(d<5.5)L.push([d,a,b])}
  const nx=new Map(),pv=new Map();for(const[d,a,b]of L.sort((p,q)=>p[0]-q[0])){if(nx.has(a[0])||pv.has(b[0]))continue;const A=pt(a),Q=pt(b);let ok=!bHit(A,Q);for(let t=0;ok&&t<=1;t+=.125){const x=A[0]+(Q[0]-A[0])*t,z=A[1]+(Q[1]-A[1])*t;if(re(x,z)<.7||!free(x,z))ok=false}if(ok){nx.set(a[0],b[0]);pv.set(b[0],a[0])}}
  const done=new Set(),o=[];const run=i=>{const r=[];while(i!==undefined&&!done.has(i)){done.add(i);for(const s of Ch[i]){const l=r[r.length-1];if(l){const x=s[0]-l[0],z=s[1]-l[1],d=Math.hypot(x,z);if(d<.06||d<2&&x*(s[3]+l[3])-z*(s[2]+l[2])<d*.1)continue}r.push(s)}i=nx.get(i)}if(r.length>1)o.push(r)};Ch.forEach((_,i)=>{if(!pv.has(i))run(i)});Ch.forEach((_,i)=>{if(!done.has(i))run(i)});Ch.length=0;
  // seyrək yerləri 1 m-ə sıxlaşdır
  for(const c of o){const r=[c[0]];for(let i=1;i<c.length;i++){const a=c[i-1],b=c[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/1.3);for(let k=1;k<n;k++){const t=k/n,x=a[2]+(b[2]-a[2])*t,z=a[3]+(b[3]-a[3])*t,m=Math.hypot(x,z)||1;r.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,x/m,z/m,a[4]])}r.push(b)}Ch.push(r)}}
 // ---- hər nöqtənin sahibi
 const PAD=q=>6+hs(q.key,61)*6;
 const owner=([x,z,nx,nz])=>{let b=null,bd=1e9,hall=1e9,gh=1e9;for(const q of BH.near(x+nx*12,z+nz*12,26)){if(q.kind==='shed')continue;const[d,p]=pDist(x,z,q.r);if(d>30||(p[0]-x)*nx+(p[1]-z)*nz<Math.min(.5,d*.35)-.3)continue;if(!home(q)){if(q.kind==='gh')gh=Math.min(gh,d);else hall=Math.min(hall,d);continue}
   let lo=1e9,hi=-1e9;for(const v of q.r){const t=(v[0]-x)*-nz+(v[1]-z)*nx;lo=Math.min(lo,t);hi=Math.max(hi,t)}const lat=Math.max(0,lo,-hi);if(lat>PAD(q))continue;if(d<bd&&!rHit([x,z],p)){bd=d;b=q}}return b&&hall>bd-3&&gh>bd-22?b:null};
 const runs=new Map(),Fr=[];Ch.forEach((c,ci)=>{const s=[0];for(let i=1;i<c.length;i++)s.push(s[i-1]+Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]));c.s=s;const O=c.map(owner);
  for(let it=0;it<3;it++)for(let i=0;i<O.length;){let j=i;while(j<O.length&&O[j]===O[i])j++;const len=s[Math.min(j,O.length-1)]-s[i],a=i?O[i-1]:undefined,b=j<O.length?O[j]:undefined;if(len<(O[i]?6.5:4)){const t=O[i]?(a??b??(len<2.5?null:O[i])):(a&&b?a:null);if(t!==O[i]&&t!==undefined)for(let k=i;k<j;k++)O[k]=t}i=j}
  for(let i=0;i<O.length;){let j=i;while(j<O.length&&O[j]===O[i])j++;if(O[i]){const f={q:O[i],ci,c,s0:i?(s[i]+s[i-1])/2:s[i],s1:j<O.length?(s[j]+s[j-1])/2:s[j-1],prev:i?O[i-1]:undefined,next:j<O.length?O[j]:undefined};let m=1e9;for(let k=i;k<j;k++){const d=pDist(c[k][0],c[k][1],O[i].r)[0];if(d<m){m=d;f.e=c[k][4]}}f.d=m;if(f.s1-f.s0>.8){Fr.push(f);let a=runs.get(O[i]);a||runs.set(O[i],a=[]);a.push(f)}}i=j}});
 for(const[q,a]of runs)if(a.length>1){const mx=a.reduce((m,f)=>f.s1-f.s0>m.s1-m.s0?f:m);runs.set(q,a.filter(f=>{const l=f.s1-f.s0,bad=f!==mx&&(l<8&&f.d>10||f.ci===mx.ci&&!f.prev&&!f.next&&l<14);if(bad)f.off=1;return !bad}))}
 const P=(c,t)=>{const s=c.s;let a=0,b=s.length-1;while(b-a>1){const m=a+b>>1;s[m]<=t?a=m:b=m}const l=s[b]-s[a]||1,k=Math.max(0,Math.min(1,(t-s[a])/l)),x=c[a][2]+(c[b][2]-c[a][2])*k,z=c[a][3]+(c[b][3]-c[a][3])*k,m=Math.hypot(x,z)||1;return[c[a][0]+(c[b][0]-c[a][0])*k,c[a][1]+(c[b][1]-c[a][1])*k,x/m,z/m]};
 // ---- maneələr: dirək, ağac, obyekt
 const OH=new Hash(10),TR=[];for(const c of chunks.values()){for(const l of c.l)OH.add(l[0],l[1],l[0],l[1],{x:l[0],z:l[1],r:.25});for(const s of c.s)OH.add(s[0],s[1],s[0],s[1],{x:s[0],z:s[1],r:1});for(const o of c.o||[])if(Number.isFinite(o.x))OH.add(o.x,o.z,o.x,o.z,{x:o.x,z:o.z,r:Math.min(3,o.r||1.2)});for(const t of c.t){const o={x:t[0],z:t[1],r:.25,t,c};TR.push(o)}}
 const TT=new Hash(10);for(const o of TR)TT.add(o.x,o.z,o.x,o.z,o);
 const obs=(a,b,w,H)=>{let n=0;for(const o of H.near((a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])/2+w+3))if(segDist(o.x,o.z,a,b)<w+o.r)n++;return n};
 // ---- darvaza + həyət yolu
 const DH=new Hash(12),drives=[],gates=[],GW=3.4,WW=1;const addD=(a,b,w,q)=>{const d={a,b,w,q};drives.push(d);DH.add(...a,...b,d)};
 const near1=q=>{let m=1e9,e=null;for(const s of RH.near(q.cx,q.cz,60)){if(!ST.has(s.e.h)||s.end)continue;let d=1e9;for(const v of q.r)d=Math.min(d,segDist(v[0],v[1],s.a,s.b));if(d<m){m=d;e=s.e}}return e?[fd(eid.get(e)),m]:null};
 const path=(q,g,n,w,need)=>{ // g-dən içəri düz giriş, sonra evin yanına
  let d=0;while(d<7&&!bHit(g,[g[0]+n[0]*(d+.5),g[1]+n[1]*(d+.5)])&&bDist(g[0]+n[0]*(d+.5),g[1]+n[1]*(d+.5),6)>w/2)d+=.5;if(d<need)return null;let best=null;
  for(const k of[Math.min(d,3),Math.min(d,5),d]){const A=[g[0]+n[0]*k,g[1]+n[1]*k],[l,p]=pDist(A[0],A[1],q.r);if(l<w/2+1.6){best={A,T:null,len:k+l};break}const t=Math.max(0,l-1.2)/l,T=[A[0]+(p[0]-A[0])*t,A[1]+(p[1]-A[1])*t];let ok=!rHit(A,T);for(let u=.15;ok&&u<=1;u+=.17)if(bDist(A[0]+(T[0]-A[0])*u,A[1]+(T[1]-A[1])*u,5,b=>b!==q)<w/2-.25)ok=false;if(ok&&bHit(A,T))ok=false;if(ok&&(!best||k+l<best.len))best={A,T:Math.hypot(T[0]-A[0],T[1]-A[1])>1?T:null,len:k+l}}return best};
 const order=[...runs.entries()].sort((a,b)=>a[0].key<b[0].key?-1:1);
 for(const[q,fs]of order){const len=fs.reduce((a,f)=>a+f.s1-f.s0,0);if(len<3.2)continue;const ns=near1(q);st.front++;q.ns=ns;let best=null;
  for(let lv=0;lv<4&&!best;lv++)for(const f of fs){const w=lv<2?GW:lv<3?3:2.7,wk=lv===0?WW:0,tot=w+wk+.5;if(f.s1-f.s0<tot)continue;const trk=edges[f.e].h==='track'&&ns&&fd(f.e)!==ns[0];
   for(let t=f.s0+.25;t+w+wk<=f.s1-.2;t+=.5){const a=P(f.c,t),b=P(f.c,t+w),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<w*.97)continue;const M=P(f.c,t+w/2),nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,sg=nx*M[2]+nz*M[3]<0?-1:1,n=[nx*sg,nz*sg];if(n[0]*M[2]+n[1]*M[3]<.9)continue;
     const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],Eg=edges[f.c[f.c.s.findIndex(v=>v>=t+w/2)]?.[4]??f.e],bow=Math.hypot(M[0]-m[0],M[1]-m[1]);if(bow>.3)continue;if(re(...a)<.6||re(...b)<.6||bHit(a,b))continue;
     const o=[m[0]-n[0]*2.2,m[1]-n[1]*2.2],ns2=fd(eid.get(Eg)),pole=obs([a[0]-n[0]*.7,a[1]-n[1]*.7],[b[0]-n[0]*.7,b[1]-n[1]*.7],.55,OH);if(pole&&lv<3)continue;const p=path(q,m,n,w*.8,lv===0?4.5:lv===1?3:lv===2?2:1.2);if(!p)continue;
     const tr=obs([m[0]-n[0]*2,m[1]-n[1]*2],p.A,1.5,TT)+(p.T?obs(p.A,p.T,1.2,TT):0);
     const sc=p.len+(ns&&ns2!==ns[0]?60:0)+(trk?10:0)+tr*2.5+pole*8+bow*6+Math.abs(hs(q.key,62)*.5-.25)+(t-f.s0<1?1.5:0)+(f.s1-t-tot<1?1.5:0)+((q.f&&(m[0]-q.cx)*-q.o.dz*q.f+(m[1]-q.cz)*q.o.dx*q.f<0)?3:0);
     if(!best||sc<best.sc)best={sc,f,t,w,wk,a,b,m,n,p,e:Eg,lv}}}
  if(!best){st.nogate++; // maşın qapısı sığmır: yalnız kiçik qapı, o da sığmasa hasar yoxdur
   let w=null;for(const f of fs)for(let t=f.s0+.2;t+WW<=f.s1-.2;t+=.4){const a=P(f.c,t),b=P(f.c,t+WW),m=P(f.c,t+WW/2);if(Math.hypot(b[0]-a[0],b[1]-a[1])<WW*.97||bHit(a,b)||bDist(m[0]+m[2]*1,m[1]+m[3]*1,5)<.3)continue;const d=pDist(m[0],m[1],q.r)[0];if(!w||d<w.d)w={f,t,a,b,d}}if(w){w.f.wk=w;st.wicketOnly=(st.wicketOnly||0)+1}else{q.ns=undefined;st.openFront=(st.openFront||0)+1}continue}
  const g=best,f=g.f;if(g.lv>1)st.narrow++;st.gates++;let wa=null;if(g.wk){const A=P(f.c,g.t+g.w+g.wk);wa=A}g.wa=wa;f.gate=g;q.gate=g;gates.push({k:q.key,x:r2(g.m[0]),z:r2(g.m[1]),nx:r2(g.n[0]),nz:r2(g.n[1]),w:g.w});
  const R=Math.max(0,re(...g.m)-.1),o=[g.m[0]-g.n[0]*R,g.m[1]-g.n[1]*R];g.r0=o;const w=Math.min(3,g.w-.3);addD(o,g.p.A,w,q);if(g.p.T)addD(g.p.A,g.p.T,w*.9,q)}
 st.nofront=st.houses-st.front;
 // ağacı yoldan/hasardan kənara çək
 const placed=new Hash(8);const clearT=(a,b,w)=>{for(const o of TT.near((a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1])/2+w+1)){if(o.dead||segDist(o.x,o.z,a,b)>=w)continue;let ok=false;for(let r=1;r<=4&&!ok;r+=1)for(let k=0;k<8&&!ok;k++){const x=o.t[0]+Math.cos(k*.785+r)*r,z=o.t[1]+Math.sin(k*.785+r)*r;if(bDist(x,z,5)<1.5||re(x,z)<1.7||!other(x,z))continue;let bad=false;for(const d of DH.near(x,z,4))if(segDist(x,z,d.a,d.b)<d.w/2+.6){bad=true;break}if(!bad)for(const s of FH.near(x,z,3))if(segDist(x,z,s.a,s.b)<.45){bad=true;break}if(!bad)for(const y of YH.near(x,z,6))if(inY(y,x,z,.5)){bad=true;break}if(!bad)for(const u of TT.near(x,z,3))if(u!==o&&!u.dead&&Math.hypot(u.x-x,u.z-z)<2){bad=true;break}if(bad)continue;ok=true;
    o.x=x;o.z=z;o.t[0]=r1(x);o.t[1]=r1(z);TT.add(x,z,x,z,o);st.treesMoved++}if(!ok){o.dead=1;st.treesDropped++}}};
 const YH=new Hash(12),inY=(y,x,z,m)=>{const c=Math.cos(y.a),s=Math.sin(y.a),X=x-y.x,Z=z-y.z;return Math.abs(X*c+Z*s)<y.l/2+m&&Math.abs(-X*s+Z*c)<y.w/2+m};
 // ---- hasar parçaları
 const yards=new Map(),FH=new Hash(12);for(const c of chunks.values())c.f=[];
 const STY=q=>{if(q.fst)return q.fst;const t=hs(q.key,11),s=t<.32?1:t<.54?0:t<.68?2:t<.80?6:t<.92?5:t<.97?3:4;return q.fst=[s,Math.floor(hs(q.key,12)*100)/100,r1([1.9,1.7,1.5,1.7,1.35,1.45,1.8][s]+Math.floor(hs(q.key,13)*4)*.1)]};
 const yard=q=>{let y=yards.get(q);if(!y){const[s,c,h]=STY(q);y={k:q.key,s,c,h,conf:'est',p:[]};yards.set(q,y);chunk(q.cx,q.cz).f.push(y)}return y};
 const emit=(q,a,b,g)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.12)return;const n=g===1||g===3?1:Math.ceil(l/6.2),y=yard(q);for(let i=0;i<n;i++){const A=[r2(a[0]+(b[0]-a[0])*i/n),r2(a[1]+(b[1]-a[1])*i/n)],E=[r2(a[0]+(b[0]-a[0])*(i+1)/n),r2(a[1]+(b[1]-a[1])*(i+1)/n)];
   if(bHit(A,E)){st.cutBld++;continue}let m=9;const k=Math.ceil(l/n/.7);for(let j=0;j<=k;j++)m=Math.min(m,re(A[0]+(E[0]-A[0])*j/k,A[1]+(E[1]-A[1])*j/k));if(m<.35||rHit(A,E)){st.cutRoad++;continue}y.p.push(A[0],A[1],E[0],E[1],g===5?0:g);FH.add(...A,...E,{a:A,b:E,g,q});st.segs++}};
 const dp=(p,i,j,o,tol)=>{let m=0,k=-1;for(let n=i+1;n<j;n++){const d=segDist(p[n][0],p[n][1],p[i],p[j]);if(d>m){m=d;k=n}}if(m>tol||k>0&&bHit(p[i],p[j])){dp(p,i,k,o,tol);o.push(k);dp(p,k,j,o,tol)}};
 const line=(f,t0,t1,g=0)=>{if(t1-t0<.1)return;const c=f.c,p=[P(c,t0)];for(let i=0;i<c.length;i++)if(c.s[i]>t0+.05&&c.s[i]<t1-.05)p.push(c[i]);p.push(P(c,t1));const o=[0];dp(p,0,p.length-1,o,.1);o.push(p.length-1);for(let i=1;i<o.length;i++)emit(f.q,p[o[i-1]],p[o[i]],g)};
 for(const f of Fr){if(f.off)continue;const g=f.gate;if(!runs.get(f.q).some(r=>r.s1-r.s0>=3.2)||f.q.ns===undefined)continue;if(!g){const w=f.wk;if(w){line(f,f.s0,w.t);emit(f.q,w.a,w.b,3);line(f,w.t+WW,f.s1)}else line(f,f.s0,f.s1);continue}line(f,f.s0,g.t);emit(f.q,g.a,g.b,1);if(g.lv===0&&hs(f.q.key,65)<.14)yard(f.q).op=1;let e=g.t+g.w;if(g.wa){emit(f.q,g.b,g.wa,3);e+=g.wk}line(f,e,f.s1);if(hs(f.ci+'g')<.16&&edges[f.e].h!=='primary')yard(f.q).g=1}
 // ---- yan hasarlar
 const ends=new Map(),SL=[],SH=new Hash(12),nearF=(x,z,r)=>[...FH.near(x,z,r),...SH.near(x,z,r)];
 const blockD=(a,b,m)=>{for(const d of DH.near((a[0]+b[0])/2,(a[1]+b[1])/2,6))if(segDist(...a,d.a,d.b)<d.w/2+m||segDist(...b,d.a,d.b)<d.w/2+m||cross(a,b,d.a,d.b)!==null)return true;return false};
 const ok2=(x,z)=>re(x,z)>.9&&free(x,z);
 const side=(f,t,A,Bq,sgn)=>{const p=P(f.c,t),n0=[p[2],p[3]];if(ends.get(A)?.some(e=>Math.hypot(e.o?.[0]-p[0],e.o?.[1]-p[1])<2)) return;
  const far=(q,d)=>Math.max(...q.r.map(v=>(v[0]-p[0])*d[0]+(v[1]-p[1])*d[1])),sdv=(q,d)=>(q.cx-p[0])*-d[1]+(q.cz-p[1])*d[0];let best=null;
  for(let k=-7;k<=7;k++){const a=k*.0873,d=[n0[0]*Math.cos(a)-n0[1]*Math.sin(a),n0[0]*Math.sin(a)+n0[1]*Math.cos(a)];const mx=Math.min(38,Math.max(11,far(A,d)+4+hs(A.key,63)*6,Bq?far(Bq,d)+4+hs(Bq.key,63)*6:0));let l=0,hit=null,hs2=null;
   while(l<mx){const u=Math.min(mx,l+.5),x=p[0]+d[0]*u,z=p[1]+d[1]*u,q=[p[0]+d[0]*l,p[1]+d[1]*l],w=[x,z];if(!ok2(x,z)||bHit(q,w)||blockD(q,w,.35))break;if(u>1)for(const s of nearF(x,z,1)){const c=cross(q,w,s.a,s.b);if(c!==null){hit=l+(u-l)*c;hs2=s}}if(hit!==null){l=hit;break}
    if(u>8){let dA=pDist(x,z,A.r)[0],dB=Bq?pDist(x,z,Bq.r)[0]:dA,bad=false;for(const o of BH.near(x,z,14))if(o!==A&&o!==Bq&&o.kind==='house'&&pDist(x,z,o.r)[0]<Math.min(dA,dB)-2){bad=true;break}if(bad)break}l=u}
   const sA=sdv(A,d),sB=Bq?sdv(Bq,d):0;const al=q=>{const u=Math.abs(d[0]*q.o.dx+d[1]*q.o.dz),v=Math.abs(d[0]*q.o.dz-d[1]*q.o.dx);return Math.min(u,v)*7};let sc=Math.min(l,26)-Math.abs(k)*(Bq?.45:1.1)-al(A)-(Bq?al(Bq):0);if(Bq&&sA*sB>0)sc-=18;if(!Bq&&sA*sgn<0)sc-=12;if(l>=4.5&&(!best||sc>best.sc))best={sc,l,d,hit,hs2}}
  const o=[p[0],p[1]];if(!best)return;const E=[p[0]+best.d[0]*best.l,p[1]+best.d[1]*best.l],M=best.hit===null?ext(E,best.d):E;const S={a:o,b:M,A,Bq,d:best.d,f};const h=best.hs2;if(h&&h.A===A&&!h.Bq&&!Bq&&!SL.some(t=>t.to===h)){h.b=[M[0]+h.d[0]*.02,M[1]+h.d[1]*.02];h.cut=1}S.to=h;SL.push(S);SH.add(...o,...M,S);st.side++;for(const q of[A,Bq])if(q){let e=ends.get(q);e||ends.set(q,e=[]);e.push({o,S,d:best.d,f})}};
 // divara qədər uzat (≤.6 m)
 const ext=(E,d)=>{let u=0;const fx=u=>{const a=[E[0]+d[0]*u,E[1]+d[1]*u],b=[E[0]+d[0]*(u+.06),E[1]+d[1]*(u+.06)];for(const s of nearF(...b,1))if(cross(a,b,s.a,s.b)!==null)return true;return false};while(u<.6&&ok2(E[0]+d[0]*(u+.05),E[1]+d[1]*(u+.05))&&!fx(u))u+=.05;return u<.55?[E[0]+d[0]*u,E[1]+d[1]*u]:E};
 const live=q=>q.ns!==undefined;
 for(const f of Fr){if(f.off||!live(f.q))continue;const c=f.c,L=c.s[c.s.length-1];
  const wall=t=>{const p=P(c,t);return bDist(p[0],p[1],5)<.8},corner=t=>{const p=P(c,t);let b=null;for(const g of runs.get(f.q))if(g!==f)for(const u of[g.s0,g.s1]){const r=P(g.c,u),d=Math.hypot(r[0]-p[0],r[1]-p[1]);if(d<11&&(!b||d<b[0]))b=[d,r]}if(!b)return false;if(b[0]<.12)return true;const r=b[1];for(const s of FH.near(...p,1))if(s.g===5&&Math.min(Math.hypot(s.a[0]-p[0],s.a[1]-p[1]),Math.hypot(s.b[0]-p[0],s.b[1]-p[1]))<.1)return true;if(bHit(p,r)||blockD(p,r,.2))return b[0]<2.5;for(let k=1;k<12;k++){const x=p[0]+(r[0]-p[0])*k/12,z=p[1]+(r[1]-p[1])*k/12;if(re(x,z)<.6||!free(x,z))return b[0]<2.5}emit(f.q,p,r,5);return true};
  const nb=(q,t)=>q&&live(q)&&runs.get(q).some(g=>g.ci===f.ci&&(Math.abs(g.s0-t)<.1||Math.abs(g.s1-t)<.1));if(nb(f.next,f.s1))side(f,f.s1,f.q,f.next,0);else if(!wall(f.s1)&&!corner(f.s1))side(f,f.s1,f.q,null,-1);
  if(!nb(f.prev,f.s0)&&!wall(f.s0)&&!corner(f.s0))side(f,f.s0,f.q,null,1)}
 for(const s of SL)emit(s.A,s.a,s.b,2);for(const e of ends.values())for(const x of e)x.p=x.S.b;
 // ---- arxa hasar: iki yan hasarın ucları arasında
 for(const[q,es]of ends){if(es.length<2||es.some(e=>e.S.cut))continue;let b=null;for(let i=0;i<es.length;i++)for(let j=0;j<i;j++){const a=es[i],c=es[j];if(a.f.ci!==c.f.ci)continue;const l=Math.hypot(a.p[0]-c.p[0],a.p[1]-c.p[1]),w=Math.hypot(a.o[0]-c.o[0],a.o[1]-c.o[1]);if(l<5||l>58||w<5)continue;const poly=[a.o,a.p,c.p,c.o];if(!inPoly(q.cx,q.cz,poly))continue;if(!b||l<b.l)b={l,a:a.p,c:c.p}}
  if(!b)continue;const go=(A,E)=>{const l=Math.hypot(E[0]-A[0],E[1]-A[1]),d=[(E[0]-A[0])/l,(E[1]-A[1])/l];let u=.3,e=.3;while(u<l){const v=Math.min(l,u+.25),x=A[0]+d[0]*v,z=A[1]+d[1]*v,p=[A[0]+d[0]*u,A[1]+d[1]*u];if(!ok2(x,z)||blockD(p,[x,z],.3))break;let h=false;if(v<l-.3)for(const s of FH.near(x,z,1))if(cross(p,[x,z],s.a,s.b)!==null)h=true;if(h)break;u=v;e=v}return[e,d,l]};
  const[e,d,l]=go(b.a,b.c);if(e>=l-.01){emit(q,b.a,b.c,4);st.rear++}else{const[e2,d2]=go(b.c,b.a);if(e>2.5)emit(q,b.a,[b.a[0]+d[0]*e,b.a[1]+d[1]*e],4);if(e2>2.5)emit(q,b.c,[b.c[0]+d2[0]*e2,b.c[1]+d2[1]*e2],4);if(e>2.5||e2>2.5)st.rear++}}
 // ---- həyət içi
 for(const c of chunks.values()){for(const y of c.y)if(y[0]===2)YH.add(y[1]-6,y[2]-6,y[1]+6,y[2]+6,{x:y[1],z:y[2],a:y[3],l:y[4],w:y[5]+.6});c.y=c.y.filter(y=>y[0]===2)}
 const putY=(t,x,z,a,l,w,c)=>{chunk(x,z).y.push([t,r1(x),r1(z),r2(a),r1(l),r1(w),r2(c)]);if(t!==3)YH.add(x-6,z-6,x+6,z+6,{x,z,a,l,w})};
 for(const d of drives){const l=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);if(l<.5)continue;chunk((d.a[0]+d.b[0])/2,(d.a[1]+d.b[1])/2).y.push([3,r2((d.a[0]+d.b[0])/2),r2((d.a[1]+d.b[1])/2),Math.round(Math.atan2(d.b[1]-d.a[1],d.b[0]-d.a[0])*1000)/1000,r1(l),r1(d.w),r2(hs(d.q.key,64))]);st.drives++}
 const rect=(q,x,z,l,w,a,mb,mt)=>{const c=Math.cos(a),s=Math.sin(a),pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v];if(rHit([q.cx,q.cz],[x,z]))return false;for(const f of FH.near((x+q.cx)/2,(z+q.cz)/2,Math.hypot(x-q.cx,z-q.cz)/2+1))if(cross([q.cx,q.cz],[x,z],f.a,f.b)!==null)return false;
  const nu=Math.ceil(l/1.5),nv=Math.ceil(w/1.5);for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const[X,Z]=pt((i/nu-.5)*l,(j/nv-.5)*w);if(bDist(X,Z,6)<mb||re(X,Z)<2||!other(X,Z))return false;for(const d of DH.near(X,Z,4))if(segDist(X,Z,d.a,d.b)<d.w/2+.2)return false;for(const f of FH.near(X,Z,2))if(segDist(X,Z,f.a,f.b)<.5)return false;for(const y of YH.near(X,Z,1))if(inY(y,X,Z,.4))return false;if(mt)for(const o of TT.near(X,Z,2))if(!o.dead&&Math.hypot(o.x-X,o.z-Z)<mt)return false}return true};
 for(const q of B)if(home(q)){const a=Math.atan2(q.o.dz,q.o.dx),H=n=>hs(q.key,n),G=(u,v)=>[q.o.x+q.o.dx*u-q.o.dz*v,q.o.z+q.o.dz*u+q.o.dx*v],F=q.f||1;
  // talvar qapı olan divarın (rec.d) qabağında; bayır pilləkəni varsa qoyulmur
  const T=q.rec.t||0;if(H(21)<.5&&!(T&4)&&!(T&2&&q.rec.n===1)){const n=q.r.length,A=q.r[q.rec.d||0],E=q.r[((q.rec.d||0)+1)%n],L=Math.hypot(E[0]-A[0],E[1]-A[1])||1,tx=(E[0]-A[0])/L,tz=(E[1]-A[1])/L,sg=inPoly((A[0]+E[0])/2+tz*.1,(A[1]+E[1])/2-tx*.1,q.r)?-1:1,a=Math.atan2(tz,tx),w=3.6,o=T?1.75:.25;
   for(let k=0;k<4;k++){const l=Math.min(8,L*.8)*(k>1?.65:1);if(l<2.6)break;const t=(H(22+k*100)-.5)*(L-l)*(k?1:.6)+L/2,x=A[0]+tx*t+tz*sg*(o+w/2),z=A[1]+tz*t-tx*sg*(o+w/2);if(rect(q,x,z,l-.4,w-.4,a,.1,.5)){putY(0,x,z,a,l,w,H(23));st.arbour++;break}}}
  if(H(29)<.6)for(let t=0;t<12;t++){const an=H(30+t)*6.283,d=7+H(50+t)*13+q.o.l*.35,x=q.cx+Math.cos(an)*d,z=q.cz+Math.sin(an)*d,l=5+H(70+t)*5.5,w=3.5+H(90+t)*3,b=a+(H(110+t)<.5?0:Math.PI/2);if(grid(1,x,z)<.2||!rect(q,x,z,l,w,b,1,.6))continue;putY(1,x,z,b,l,w,H(130+t));st.plot++;break}
  if(q.gate&&H(140)<.09)for(let t=0;t<10;t++){const v=-F*(q.o.w/2+4+H(150+t)*8),[x,z]=G((H(160+t)-.5)*(q.o.l+6),v);if(rect(q,x,z,2.8,2.2,a,.9,.8)){putY(4,x,z,a,2.4,1.8,H(141));st.hen++;break}}}
 for(const d of drives)clearT(d.a,d.b,d.w/2+.45);for(const s of new Set([...FH.m.values()].flat()))clearT(s.a,s.b,.35);
 for(const c of chunks.values()){const dead=new Set();for(const o of TR)if(o.dead&&o.c===c)dead.add(o.t);if(dead.size)c.t=c.t.filter(t=>!dead.has(t));c.f=c.f.filter(y=>y.p.length)}
 // bir-birini kəsən yan/arxa hasarın sonrakı hissəsi atılır
 {const A=[],XF=new Hash(12);for(const y of yards.values())for(let i=0;i<y.p.length;i+=5){const s={y,i,a:[y.p[i],y.p[i+1]],b:[y.p[i+2],y.p[i+3]],g:y.p[i+4]};A.push(s);XF.add(...s.a,...s.b,s)}
  for(const s of A)if((s.g===2||s.g===4)&&!s.off)for(const t of XF.near((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2,4))if(t!==s&&!t.off&&cross(s.a,s.b,t.a,t.b)!==null&&Math.min(segDist(...s.a,t.a,t.b),segDist(...s.b,t.a,t.b),segDist(...t.a,s.a,s.b),segDist(...t.b,s.a,s.b))>.06){s.off=1;st.crossCut=(st.crossCut||0)+1;break}
  for(const y of yards.values()){const off=new Set(A.filter(s=>s.off&&s.y===y).map(s=>s.i));if(off.size){const p=[];for(let i=0;i<y.p.length;i+=5)if(!off.has(i))p.push(...y.p.slice(i,i+5));y.p=p}}}
 ctx.yards=new Map([...yards].map(([q,y])=>[q.key,y]));
 out.yard={gates,drives:drives.map(d=>[...d.a,...d.b,d.w]),segs:[...new Set([...FH.m.values()].flat())].map(s=>[...s.a,...s.b,s.g])};
 return st}
