// Yol oxları: künclər ən çox DEV metr yumşaldılır (mənbə xəttinin hər nöqtəsi yerində qalır), yol atributlarının mənbəyi yazılır.
// e.x – kənarın əlavə sahələri: sc örtük 1=OSM etiketi, 0=təxmin; ms sürət həddi (OSM maxspeed); hz təhlükə (OSM hazard); gs 'tt' = xətt yalnız Overture/TomTom-dan
// En (w) heç bir yolda etiketlənməyib, həmişə təxmindir.
const DEV=.4;
const bend=P=>{const o=[P[0]];for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],ax=a[0]-b[0],az=a[1]-b[1],cx=c[0]-b[0],cz=c[1]-b[1],la=Math.hypot(ax,az),lc=Math.hypot(cx,cz);if(la<1e-6||lc<1e-6)continue;
 const th=Math.PI-Math.acos(Math.max(-1,Math.min(1,(ax*cx+az*cz)/(la*lc))));if(th<.07){o.push(b);continue}
 const d=Math.min(.45*la,.45*lc,6,2*DEV/Math.sin(th/2)),A=[b[0]+ax/la*d,b[1]+az/la*d],C=[b[0]+cx/lc*d,b[1]+cz/lc*d],n=Math.max(2,Math.min(6,Math.ceil(th/.3)));
 for(let k=0;k<=n;k++){const t=k/n,u=1-t;o.push([u*u*A[0]+2*u*t*b[0]+t*t*C[0],u*u*A[1]+2*u*t*b[1]+t*t*C[1]])}}o.push(P[P.length-1]);return o};
const len=p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l};
export function early(ctx){const{gj,P,edges,nodes,RH,segDist,feats}=ctx,key=c=>c[0].toFixed(7)+','+c[1].toFixed(7);
 // build-chunks ilə eyni ardıcıllıqla yumşaldılmamış parçalar
 const src=[];for(const f of gj.features){const p=f.properties||{},g=f.geometry;if(!g||!p.highway)continue;for(const l of g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[])src.push({l,p})}
 const use=new Map();for(const r of src)r.l.forEach((c,i)=>{const k=key(c);use.set(k,(use.get(k)||0)+(i===0||i===r.l.length-1?2:1))});
 const raw=[];for(const r of src){let cur=[r.l[0]];for(let i=1;i<r.l.length;i++){cur.push(r.l[i]);if(i===r.l.length-1||use.get(key(r.l[i]))>1){raw.push({p:cur.map(P),s:r.p});cur=[r.l[i]]}}}
 const same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.01,ways=feats.flatMap(f=>f.ways||[]);let j=0,miss=0,mx=0,ms=0;
 for(const e of edges){let k=j;while(k<raw.length&&!(same(raw[k].p[0],nodes[e.a])&&same(raw[k].p.at(-1),nodes[e.b])))k++;if(k===raw.length){miss++;continue}j=k+1;
  const r=raw[k];e.p=bend(r.p);e.len=len(e.p);for(const q of r.p){let m=1e9;for(let i=1;i<e.p.length;i++)m=Math.min(m,segDist(q[0],q[1],e.p[i-1],e.p[i]));mx=Math.max(mx,m)}
  e.x={sc:r.s.surface?1:0};if(r.s.highway==='unknown')e.x.gs='tt';
  // sürət həddi/təhlükə: kənar bir neçə OSM yolunu əhatə edə bilər, uzunluğun yarıdan çoxu sayılır
  const T={ms:{},hz:{}};let n=0;const L=e.len;let acc=0,next=.5;for(let i=1;i<e.p.length;i++){const a=e.p[i-1],b=e.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(l&&acc+l>=next&&ways.length){const t=(next-acc)/l,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;n++;for(const w of ways){let hit=false;for(let q=2;q<w.p.length&&!hit;q+=2)hit=segDist(x,z,[w.p[q-2],w.p[q-1]],[w.p[q],w.p[q+1]])<.6;if(hit){for(const f of['ms','hz'])if(w[f])T[f][w[f]]=(T[f][w[f]]||0)+1;break}}next+=Math.max(1,L/60)}acc+=l}
  for(const f of['ms','hz'])for(const v in T[f])if(T[f][v]>n/2){e.x[f]=f==='ms'?+v:v;if(f==='ms')ms++}}
 if(miss)throw new Error('07-roads: mənbə xətti tapılmayan kənar: '+miss);
 RH.m.clear();for(const e of edges)for(let i=1;i<e.p.length;i++)RH.add(e.p[i-1][0],e.p[i-1][1],e.p[i][0],e.p[i][1],{a:e.p[i-1],b:e.p[i],e});
 return `kənar ${edges.length}, künc sürüşməsi ≤${mx.toFixed(2)} m, maxspeed ${ms}, örtük etiketi ${edges.filter(e=>e.x.sc).length}`}
