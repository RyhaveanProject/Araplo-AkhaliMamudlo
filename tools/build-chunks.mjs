// area.geojson -> roads.json + map.json + chunks/*.json      (node tools/build-chunks.mjs)
// Heç bir npm paketi tələb etmir. Node 18+.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const DIR=path.join(path.dirname(fileURLToPath(import.meta.url)),'../assets/map');
const gj=JSON.parse(fs.readFileSync(path.join(DIR,'area.geojson'),'utf8'));
const meta=JSON.parse(fs.readFileSync(path.join(DIR,'meta.json'),'utf8'));
const START=[41.3570260,44.8537106], END=[41.3602268,44.8989847];
const CH=250;
const px=lon=>(lon-meta.lon0)*meta.kx, pz=lat=>-(lat-meta.lat0)*meta.ky;
const P=c=>[px(c[0]),pz(c[1])];
let seed=12345; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const r1=v=>Math.round(v*10)/10, r2=v=>Math.round(v*100)/100;
const W={trunk:10.5,primary:8.6,secondary:8,tertiary:6.8,unclassified:5.8,residential:5,living_street:4.8,service:4,unknown:4.2,track:3.4,path:1.8,footway:1.8};
const CLS=Object.keys(W);
const segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;let t=l?((x-a[0])*dx+(z-a[1])*dz)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
const inPoly=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2};
class Hash{constructor(s){this.s=s;this.m=new Map()}
 add(x0,z0,x1,z1,o){for(let i=Math.floor(Math.min(x0,x1)/this.s);i<=Math.floor(Math.max(x0,x1)/this.s);i++)for(let j=Math.floor(Math.min(z0,z1)/this.s);j<=Math.floor(Math.max(z0,z1)/this.s);j++){const k=i+','+j;let a=this.m.get(k);a||this.m.set(k,a=[]);a.push(o)}}
 near(x,z,r){const out=new Set();for(let i=Math.floor((x-r)/this.s);i<=Math.floor((x+r)/this.s);i++)for(let j=Math.floor((z-r)/this.s);j<=Math.floor((z+r)/this.s);j++){const a=this.m.get(i+','+j);if(a)for(const o of a)out.add(o)}return out}}
// ---------- classify features
const roads=[],rails=[],blds=[],land=[],water=[],wline=[],places=[];
for(const f of gj.features){const p=f.properties||{},g=f.geometry;if(!g)continue;
 const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:null;
 const lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:null;
 if(p.highway&&lines){let h=p.highway.replace(/_link$/,'');if(!W[h])h=/foot|cycle|steps|pedestrian|path/.test(h)?'path':'unknown';for(const l of lines)roads.push({h,l,p})}
 else if(p.railway&&lines)for(const l of lines)rails.push(l.map(P));
 else if((p.building||p['building:part'])&&polys)for(const q of polys)blds.push({r:q[0].map(P).slice(0,-1),p});
 else if(p.landuse&&polys)for(const q of polys)land.push({r:q[0].map(P).slice(0,-1),k:p.landuse});
 else if((p.water||p.natural==='water'||p.waterway)&&polys)for(const q of polys)water.push({r:q[0].map(P).slice(0,-1),k:p.water||p.waterway||'pond'});
 else if((p.water||p.waterway)&&lines)for(const l of lines)wline.push({l:l.map(P),k:p.water||p.waterway,n:p.name});
 else if(p.place&&g.type==='Point')places.push({p:P(g.coordinates),ka:p['name:ka']||p.name,en:p['name:en']||p.name,az:p['name:az']||p['name:en']||p.name});}
// ---------- road graph
const key=c=>c[0].toFixed(7)+','+c[1].toFixed(7), use=new Map();
for(const r of roads)r.l.forEach((c,i)=>{const k=key(c);use.set(k,(use.get(k)||0)+(i===0||i===r.l.length-1?2:1))});
const nodes=[],nid=new Map(),edges=[];
const node=c=>{const k=key(c);if(!nid.has(k)){nid.set(k,nodes.length);nodes.push(P(c))}return nid.get(k)};
const smooth=pts=>{for(let it=0;it<2;it++){if(pts.length<3)return pts;const o=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];const la=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]);const ta=Math.min(.3,7/la),tc=Math.min(.3,7/lc);o.push([b[0]+(a[0]-b[0])*ta,b[1]+(a[1]-b[1])*ta],[b[0]+(c[0]-b[0])*tc,b[1]+(c[1]-b[1])*tc])}o.push(pts[pts.length-1]);pts=o}return pts};
for(const r of roads){let cur=[r.l[0]];for(let i=1;i<r.l.length;i++){cur.push(r.l[i]);if(i===r.l.length-1||use.get(key(r.l[i]))>1){
  const a=node(cur[0]),b=node(cur[cur.length-1]);const pts=smooth(cur.map(P));let len=0;for(let k=1;k<pts.length;k++)len+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);
  if(len>.5){const paved=r.p.surface?!/unpaved|gravel|dirt|ground|earth|sand|grass/.test(r.p.surface):!(r.h==='track'||r.h==='path'||r.h==='service'&&rnd()<.4);
   edges.push({a,b,h:r.h,w:W[r.h],s:paved?0:(r.h==='track'||r.h==='path')?2:1,o:/yes|1|true/.test(r.p.oneway||'')?1:0,br:r.p.bridge&&r.p.bridge!=='no'?1:0,p:pts,len})}
  cur=[r.l[i]]}}}
// connected component of drivable roads
const comp=nodes.map((_,i)=>i),find=i=>{while(comp[i]!==i)i=comp[i]=comp[comp[i]];return i};
for(const e of edges)if(e.h!=='path')comp[find(e.a)]=find(e.b);
const cl={};for(const e of edges){const c=find(e.a);cl[c]=(cl[c]||0)+e.len}
const main=+Object.entries(cl).sort((a,b)=>b[1]-a[1])[0][0];
const RH=new Hash(25);for(const e of edges)for(let i=1;i<e.p.length;i++)RH.add(e.p[i-1][0],e.p[i-1][1],e.p[i][0],e.p[i][1],{a:e.p[i-1],b:e.p[i],e});
const clear=(x,z,skip,r=14)=>{let m=99;for(const s of RH.near(x,z,r)){if(s.e===skip)continue;m=Math.min(m,segDist(x,z,s.a,s.b)-s.e.w/2)}return m};
// ---------- heights: carve rivers and ponds
const H=meta.height,raw=fs.readFileSync(path.join(DIR,fs.existsSync(path.join(DIR,'height_raw.bin'))?'height_raw.bin':'height.bin'));
if(!fs.existsSync(path.join(DIR,'height_raw.bin')))fs.writeFileSync(path.join(DIR,'height_raw.bin'),raw);
const hg=new Uint16Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)),h0=Float32Array.from(hg,v=>v*H.scale),h1=Float32Array.from(h0);
const hAt=(x,z,h=h0)=>{let u=(x-H.ox)/H.res,v=(z-H.oz)/H.res;u=Math.max(0,Math.min(H.nx-1.001,u));v=Math.max(0,Math.min(H.nz-1.001,v));const i=u|0,j=v|0,a=u-i,b=v-j,k=j*H.nx+i;return (h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+H.nx]*(1-a)+h[k+H.nx+1]*a)*b};
const roadNear=(x,z)=>{let m=99;for(const s of RH.near(x,z,16))if(!s.e.br)m=Math.min(m,segDist(x,z,s.a,s.b)-s.e.w/2);return m};
const wat=[];
for(const w of water){const lvl=w.k==='river'||w.k==='stream'?null:Math.min(...w.r.map(p=>hAt(p[0],p[1])))-.35;
 const xs=w.r.map(p=>p[0]),zs=w.r.map(p=>p[1]);
 for(let j=Math.max(0,Math.floor((Math.min(...zs)-H.oz)/H.res));j<=Math.min(H.nz-1,Math.ceil((Math.max(...zs)-H.oz)/H.res));j++)for(let i=Math.max(0,Math.floor((Math.min(...xs)-H.ox)/H.res));i<=Math.min(H.nx-1,Math.ceil((Math.max(...xs)-H.ox)/H.res));i++){const x=H.ox+i*H.res,z=H.oz+j*H.res;if(inPoly(x,z,w.r)&&roadNear(x,z)>11){const k=j*H.nx+i;h1[k]=Math.min(h1[k],lvl===null?h0[k]-2.1:lvl-1.8)}}
 wat.push({k:w.k,p:w.r.flatMap(p=>[r1(p[0]),r1(p[1]),r2(lvl===null?hAt(p[0],p[1])-.95:lvl)])})}
for(let i=0;i<hg.length;i++)hg[i]=Math.max(0,Math.round(h1[i]/H.scale));
fs.writeFileSync(path.join(DIR,'height.bin'),Buffer.from(hg.buffer));
// ---------- ground picture is only used in the browser; tree likelihood grid
const tg=fs.existsSync(path.join(DIR,'trees.bin'))?fs.readFileSync(path.join(DIR,'trees.bin')):null;
const green=(x,z)=>{if(!tg)return .3;const i=Math.round((x-H.ox)/H.res),j=Math.round((z-H.oz)/H.res);return i<0||j<0||i>=H.nx||j>=H.nz?0:tg[j*H.nx+i]/255};
// ---------- chunks
const chunks=new Map(),chunk=(x,z)=>{const i=Math.floor(x/CH),j=Math.floor(z/CH),k=i+'_'+j;if(!chunks.has(k))chunks.set(k,{b:[],f:[],t:[],l:[],s:[]});return chunks.get(k)};
// buildings
const BH=new Hash(25),B=[];let dropped=0;
const obb=p=>{let best=null;for(let i=0,j=p.length-1;i<p.length;j=i++){let dx=p[i][0]-p[j][0],dz=p[i][1]-p[j][1],l=Math.hypot(dx,dz);if(l<.5)continue;dx/=l;dz/=l;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p){const u=q[0]*dx+q[1]*dz,v=-q[0]*dz+q[1]*dx;a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v)}const A=(b-a)*(d-c);if(!best||A<best.A){const u=(a+b)/2,v=(c+d)/2;best={A,x:u*dx-v*dz,z:u*dz+v*dx,l:b-a,w:d-c,dx,dz}}}
 if(best.w>best.l){[best.l,best.w]=[best.w,best.l];[best.dx,best.dz]=[-best.dz,best.dx]}return best};
for(const b of blds){const A=Math.abs(area(b.r));if(A<9||b.r.length<3)continue;if(area(b.r)<0)b.r.reverse();
 let cx=0,cz=0;for(const q of b.r){cx+=q[0];cz+=q[1]}cx/=b.r.length;cz/=b.r.length;
 let hit=false;for(const s of RH.near(cx,cz,Math.sqrt(A)+12)){if(s.e.h==='path')continue;const lim=s.e.w/2-.1;if(inPoly(s.a[0],s.a[1],b.r)||segDist(cx,cz,s.a,s.b)<lim){hit=true;break}
  for(let i=0,j=b.r.length-1;i<b.r.length&&!hit;j=i++)for(let t=0;t<=1;t+=.25)if(segDist(b.r[j][0]+(b.r[i][0]-b.r[j][0])*t,b.r[j][1]+(b.r[i][1]-b.r[j][1])*t,s.a,s.b)<lim){hit=true;break}if(hit)break}
 if(hit){dropped++;continue}
 const o=obb(b.r),rect=A/o.A>.84,el=o.l/o.w;
 let kind;const cls=b.p.class||'';
 if(cls==='church')kind='church';else if(A>420||el>4.2&&A>120)kind='hall';else if(A<34)kind='shed';else kind='house';
 const lev=+b.p.levels||(kind==='house'?(A>85&&rnd()<.5?2:1):1);
 const wall=kind==='hall'?[3,4,5][rnd()*3|0]:kind==='shed'?[3,2,5][rnd()*3|0]:kind==='church'?6:[0,0,1,2,3,6,0][rnd()*7|0];   // 0 suvaq 1 sarı suvaq 2 kərpic 3 beton 4 panel metal 5 blok 6 daş
 const rgb=b.p.roofrgb?[1,3,5].map(i=>parseInt(b.p.roofrgb.slice(i,i+2),16)):null,lum=rgb?(rgb[0]+rgb[1]+rgb[2])/3:0;
 let roof=!rect?3:kind==='church'?1:kind==='hall'?(rnd()<.75?0:2):kind==='shed'?(rnd()<.5?2:0):[0,0,1,2,2,1][rnd()*6|0];       // 0 metal 1 kirəmit 2 şifer 3 yastı
 if(rgb&&roof!==3&&kind!=='church')roof=rgb[0]-rgb[1]>14?(rgb[0]-rgb[2]>34?1:0):lum>150||rgb[2]-rgb[0]>10?0:lum>105?2:0;   // peykdə görünən rəngə uyğun örtük
 const h=kind==='hall'?4.2+rnd()*2.2:kind==='shed'?2.3+rnd()*.5:kind==='church'?6.5:lev*2.9+.5;
 const rec={k:kind,p:b.r.flatMap(q=>[r1(q[0]),r1(q[1])]),h:r1(h),n:lev,w:wall,r:roof,c:Math.floor(rnd()*1000)/1000,o:[r1(o.x),r1(o.z),r1(o.l),r1(o.w),r2(Math.atan2(o.dz,o.dx))]};
 if(rgb)rec.rc=b.p.roofrgb;B.push({r:b.r,A,cx,cz,rec});const xs=b.r.map(q=>q[0]),zs=b.r.map(q=>q[1]);BH.add(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),B[B.length-1]);chunk(cx,cz).b.push(rec)}
const bDist=(x,z,r=12)=>{let m=99;for(const b of BH.near(x,z,r)){if(inPoly(x,z,b.r))return -1;for(let i=0,j=b.r.length-1;i<b.r.length;j=i++)m=Math.min(m,segDist(x,z,b.r[j],b.r[i]))}return m};
const wDist=(x,z)=>water.some(w=>inPoly(x,z,w.r));
// fences, gates, gas pipes, poles
const walk=(e,step,cb)=>{let acc=0,next=step/2,tot=e.len;for(let i=1;i<e.p.length;i++){const a=e.p[i-1],b=e.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;while(acc+l>=next){const t=(next-acc)/l;cb(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l,next,tot);next+=step}acc+=l}};
const nodeDeg=nodes.map(()=>0);for(const e of edges){nodeDeg[e.a]++;nodeDeg[e.b]++}
let nf=0,np=0;const village=['residential','living_street','tertiary','unclassified','primary','unknown','service'];
for(const e of edges){if(!village.includes(e.h)||e.br)continue;
 for(const sd of[-1,1]){let prev=null,style=0,left=0,col=0,gate=0;const off=e.w/2+(e.h==='primary'?4.2:e.h==='tertiary'?2.6:1.6);const pts=[];
  walk(e,2,(x,z,dx,dz)=>{const X=x-dz*off*sd,Z=z+dx*off*sd;let ok=clear(X,Z,e,10)>1.3&&clear(X,Z,null,10)>.9;
   if(ok){const bd=bDist(X,Z,8);if(bd<.5)ok=false}
   if(ok)ok=bDist(X-dz*12*sd,Z+dx*12*sd,26)<26;
   if(!ok){prev=null;return}
   if(left<=0){left=8+rnd()*16|0;style=[0,1,2,3,0,4][rnd()*6|0];col=Math.floor(rnd()*100)/100;gate=3}
   left--;const g=gate>0&&left<8&&left>4;
   if(prev&&Math.hypot(X-prev[0],Z-prev[1])<4.5){chunk(X,Z).f.push([r2(prev[0]),r2(prev[1]),r2(X),r2(Z),g?9:style,col]);nf++}
   prev=[X,Z]})}
 // poles with wires on one side
 if(e.h!=='service'&&e.len>24){let pr=null;const off=e.w/2+(e.h==='primary'?2.6:e.h==='tertiary'?1.5:.75);
  const near=(x,z)=>bDist(x,z,40)<40;
  walk(e,34,(x,z,dx,dz)=>{const X=x+dz*off,Z=z-dx*off;if(!near(x,z)||clear(X,Z,null,10)<.45||bDist(X,Z,4)<.6){pr=null;return}
   chunk(X,Z).l.push([r2(X),r2(Z),r2(Math.atan2(dz,dx)),1,pr?r2(pr[0]):0,pr?r2(pr[1]):0]);np++;pr=[X,Z]})}}
// trees
let nt=0;const X1=meta.halfX,Z1=meta.halfZ,G=8;
const urban=(x,z)=>bDist(x,z,38)<38;
for(let gx=-X1;gx<X1;gx+=G)for(let gz=-Z1;gz<Z1;gz+=G){const x=gx+rnd()*G,z=gz+rnd()*G,g=green(x,z),q=rnd();
 const u=urban(x,z);let p=u?.10+g*.55:0;if(!u){let rd=99;for(const s of RH.near(x,z,14))rd=Math.min(rd,segDist(x,z,s.a,s.b)-s.e.w/2);p=rd<9?.03+g*.5:.002+(g>.85?.05:0)}
 if(q>p)continue;if(clear(x,z,null,8)<1.9)continue;if(bDist(x,z,5)<2)continue;if(wDist(x,z))continue;
 const ty=u?(rnd()<.14?1:rnd()<.45?2:0):(rnd()<.4?1:0);chunk(x,z).t.push([r1(x),r1(z),ty,r2(.75+rnd()*.6)]);nt++}
// village signs where main roads cross the residential border
const near=(p,l)=>l.reduce((a,b)=>Math.hypot(a.p[0]-p[0],a.p[1]-p[1])<Math.hypot(b.p[0]-p[0],b.p[1]-p[1])?a:b);
let ns=0;const signs=[];
if(places.length)for(const e of edges)if(['trunk','primary','tertiary','unclassified'].includes(e.h))for(const l of land)if(l.k==='residential'){let was=null;walk(e,3,(x,z,dx,dz)=>{const now=inPoly(x,z,l.r);if(was!==null&&was!==now){const d=now?1:-1,o=e.w/2+1.5,X=x-dz*o*d,Z=z+dx*o*d;
  if(clear(X,Z,null,8)>.8&&bDist(X,Z,5)>1&&!signs.some(s=>Math.hypot(s[0]-X,s[1]-Z)<60)){const pl=near([x+dx*d*150,z+dz*d*150],places);signs.push([X,Z]);chunk(X,Z).s.push([r1(X),r1(Z),r2(Math.atan2(dz*d,dx*d)),pl.ka,pl.en]);ns++}}was=now})}
// ---------- output
const snap=(la,lo)=>{const x=px(lo),z=pz(la);let b=null;edges.forEach((e,ei)=>{if(find(e.a)!==find(main)||e.h==='path')return;for(let i=1;i<e.p.length;i++){const d=segDist(x,z,e.p[i-1],e.p[i]);if(!b||d<b.d)b={d,e:ei,i}}});const e=edges[b.e],A=e.p[b.i-1],C=e.p[b.i],dx=C[0]-A[0],dz=C[1]-A[1],l2=dx*dx+dz*dz;const t=Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[1])*dz)/l2));return{lat:la,lon:lo,x:r2(A[0]+dx*t),z:r2(A[1]+dz*t),dir:r2(Math.atan2(dz,dx)),off:r1(b.d),edge:b.e}};
fs.writeFileSync(path.join(DIR,'roads.json'),JSON.stringify({cls:CLS,nodes:nodes.map(n=>[r2(n[0]),r2(n[1])]),edges:edges.map(e=>({a:e.a,b:e.b,c:CLS.indexOf(e.h),w:e.w,s:e.s,o:e.o,br:e.br,m:find(e.a)===find(main)&&e.h!=='path'?1:0,p:e.p.flatMap(q=>[r2(q[0]),r2(q[1])])})),rails:rails.map(l=>l.flatMap(q=>[r2(q[0]),r2(q[1])]))}));
const cdir=path.join(DIR,'chunks');fs.rmSync(cdir,{recursive:true,force:true});fs.mkdirSync(cdir);let bytes=0;
for(const[k,c]of chunks){const s=JSON.stringify(c);bytes+=s.length;fs.writeFileSync(path.join(cdir,k+'.json'),s)}
const out={...meta,chunk:CH,start:snap(...START),end:snap(...END),places:places.map(p=>({x:r1(p.p[0]),z:r1(p.p[1]),ka:p.ka,en:p.en,az:p.az})),chunks:[...chunks.keys()],water:wat,streams:wline.filter(w=>w.k!=='river').map(w=>w.l.flatMap(q=>[r1(q[0]),r1(q[1])])),land:land.map(l=>({k:l.k,p:l.r.flatMap(q=>[Math.round(q[0]),Math.round(q[1])])})),attribution:gj.attribution||'© OpenStreetMap contributors (ODbL)'};
fs.writeFileSync(path.join(DIR,'map.json'),JSON.stringify(out));
console.log({edges:edges.length,nodes:nodes.length,km:Math.round(edges.reduce((a,e)=>a+e.len,0)/100)/10,mainKm:Math.round(cl[main]/100)/10,buildings:B.length,dropped,fences:nf,poles:np,trees:nt,signs:ns,chunks:chunks.size,chunkMB:(bytes/1e6).toFixed(2),start:out.start,end:out.end});
