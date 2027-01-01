// area.geojson -> roads.json + map.json + chunks/*.json      (node tools/build-chunks.mjs)
// Heç bir npm paketi tələb etmir. Node 18+.
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const DIR=path.join(path.dirname(fileURLToPath(import.meta.url)),'../assets/map');
const gj=JSON.parse(fs.readFileSync(path.join(DIR,'area.geojson'),'utf8'));
const meta=JSON.parse(fs.readFileSync(path.join(DIR,'meta.json'),'utf8'));
const START=[41.3570260,44.8537106], END=[41.3602268,44.8989847];
const CH=250;
const px=lon=>(lon-meta.lon0)*meta.kx, pz=lat=>-(lat-meta.lat0)*meta.ky;
const P=c=>[px(c[0]),pz(c[1])];
let seed=12345; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const r1=v=>Math.round(v*10)/10, r2=v=>Math.round(v*100)/100;
const W={trunk:9.5,primary:7.6,secondary:7.2,tertiary:6.4,unclassified:5.4,residential:4.8,living_street:4.6,service:4,unknown:4.2,track:3.2,path:1.6};
const CLS=Object.keys(W);
const segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;let t=l?((x-a[0])*dx+(z-a[1])*dz)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
const inPoly=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2};
class Hash{constructor(s){this.s=s;this.m=new Map()}
 add(x0,z0,x1,z1,o){for(let i=Math.floor(Math.min(x0,x1)/this.s);i<=Math.floor(Math.max(x0,x1)/this.s);i++)for(let j=Math.floor(Math.min(z0,z1)/this.s);j<=Math.floor(Math.max(z0,z1)/this.s);j++){const k=i+','+j;let a=this.m.get(k);a||this.m.set(k,a=[]);a.push(o)}}
 near(x,z,r){const out=new Set();for(let i=Math.floor((x-r)/this.s);i<=Math.floor((x+r)/this.s);i++)for(let j=Math.floor((z-r)/this.s);j<=Math.floor((z+r)/this.s);j++){const a=this.m.get(i+','+j);if(a)for(const o of a)out.add(o)}return out}}
// ---------- classify features
const roads=[],rails=[],blds=[],land=[],water=[],wline=[],places=[],vines=[],infra={tow:[],com:[],plat:[],hv:[]};
for(const f of gj.features){const p=f.properties||{},g=f.geometry;if(!g)continue;
 const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:null;
 const lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:null;
 if(p.highway&&lines){let h=p.highway.replace(/_link$/,'');if(!W[h])h=/foot|cycle|steps|pedestrian|path/.test(h)?'path':'unknown';for(const l of lines)roads.push({h,l,p})}
 else if(p.railway&&lines)for(const l of lines)rails.push(l.map(P));
 else if((p.building||p['building:part'])&&polys)for(const q of polys)blds.push({r:q[0].map(P).slice(0,-1),p});
 else if(p.landuse==='vines'&&polys)vines.push(polys[0][0].map(P).slice(0,-1));
 else if(p.infra){const k=p.infra,c=g.coordinates;if(k==='power_tower')infra.tow.push(P(c));else if(k==='communication_tower')infra.com.push(P(c));else if(k==='platform'&&lines)infra.plat.push(c.map(P));else if(k==='power_line'&&lines)infra.hv.push(c.map(P))}
 else if(p.landuse&&polys)for(const q of polys)land.push({r:q[0].map(P).slice(0,-1),k:p.landuse});
 else if((p.water||p.natural==='water'||p.waterway)&&polys)for(const q of polys)water.push({r:q[0].map(P).slice(0,-1),k:p.water||p.waterway||'pond'});
 else if((p.water||p.waterway)&&lines)for(const l of lines)wline.push({l:l.map(P),k:p.water||p.waterway,n:p.name});
 else if(p.place&&g.type==='Point')places.push({p:P(g.coordinates),ka:p['name:ka']||p.name,en:p['name:en']||p.name,az:p['name:az']||p['name:en']||p.name});}
// ---------- road graph
const key=c=>c[0].toFixed(7)+','+c[1].toFixed(7), use=new Map();
for(const r of roads)r.l.forEach((c,i)=>{const k=key(c);use.set(k,(use.get(k)||0)+(i===0||i===r.l.length-1?2:1))});
const nodes=[],nid=new Map(),edges=[];
const node=c=>{const k=key(c);if(!nid.has(k)){nid.set(k,nodes.length);nodes.push(P(c))}return nid.get(k)};
const smooth=pts=>{for(let it=0;it<2;it++){if(pts.length<3)return pts;const o=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i],c=pts[i+1];const la=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]);const ta=Math.min(.3,2.6/la),tc=Math.min(.3,2.6/lc);o.push([b[0]+(a[0]-b[0])*ta,b[1]+(a[1]-b[1])*ta],[b[0]+(c[0]-b[0])*tc,b[1]+(c[1]-b[1])*tc])}o.push(pts[pts.length-1]);pts=o}return pts};
// örtük: OSM etiketi varsa o; yoxdursa 400 m-dəki etiketli küçələrin əksəriyyəti (uzunluqla), sinifə görə düzəlişlə
const UNP=/unpaved|gravel|dirt|ground|earth|sand|grass/,minor=new Set(['residential','living_street','unknown','service']);
const tagged=roads.filter(r=>r.p.surface&&(minor.has(r.h)||r.h==='unclassified')).flatMap(r=>{const o=[];for(let i=1;i<r.l.length;i++){const a=P(r.l[i-1]),b=P(r.l[i]);o.push([(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1]),UNP.test(r.p.surface)?1:0])}return o});
const surf=r=>{if(r.h==='track'||r.h==='path')return 2;if(r.p.surface)return UNP.test(r.p.surface)?1:0;if(!minor.has(r.h))return 0;const c=P(r.l[r.l.length>>1]);let u=0,t=0;for(const g of tagged){const d=Math.hypot(g[0]-c[0],g[1]-c[1]);if(d<400){const w=g[2]/(60+d);t+=w;u+=w*g[3]}}return t===0||u/t>.5?1:0};
for(const r of roads){const sf=surf(r);let cur=[r.l[0]];for(let i=1;i<r.l.length;i++){cur.push(r.l[i]);if(i===r.l.length-1||use.get(key(r.l[i]))>1){
  const a=node(cur[0]),b=node(cur[cur.length-1]);const pts=smooth(cur.map(P));let len=0;for(let k=1;k<pts.length;k++)len+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);
  if(len>.5)edges.push({a,b,h:r.h,w:W[r.h],s:sf,q:sf===0&&(minor.has(r.h)||r.h==='unclassified')?1:0,o:/yes|1|true/.test(r.p.oneway||'')?1:0,br:r.p.bridge&&r.p.bridge!=='no'?1:0,p:pts,len});
  cur=[r.l[i]]}}}
// connected component of drivable roads
const comp=nodes.map((_,i)=>i),find=i=>{while(comp[i]!==i)i=comp[i]=comp[comp[i]];return i};
for(const e of edges)if(e.h!=='path')comp[find(e.a)]=find(e.b);
const cl={};for(const e of edges){const c=find(e.a);cl[c]=(cl[c]||0)+e.len}
const main=+Object.entries(cl).sort((a,b)=>b[1]-a[1])[0][0];
const RH=new Hash(25);for(const e of edges)for(let i=1;i<e.p.length;i++)RH.add(e.p[i-1][0],e.p[i-1][1],e.p[i][0],e.p[i][1],{a:e.p[i-1],b:e.p[i],e});
const clear=(x,z,skip,r=14)=>{let m=99;for(const s of RH.near(x,z,r)){if(s.e===skip)continue;m=Math.min(m,segDist(x,z,s.a,s.b)-s.e.w/2)}return m};
// ---------- heights: carve rivers and ponds
const H=meta.height,RAW=path.join(DIR,'height_raw.bin');let raw=fs.readFileSync(fs.existsSync(RAW)?RAW:path.join(DIR,'height.bin'));
if(raw[0]===0x1f&&raw[1]===0x8b&&raw.length!==H.nx*H.nz*2)raw=zlib.gunzipSync(raw);else fs.writeFileSync(RAW,zlib.gzipSync(raw,{level:9}));   // çay yatağı qazılmamış ilkin relyef (gzip)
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
// ---------- ağac (T) və həyət yaşıllığı (gp) şəbəkəsi: sentinel-features.py, 5 m, 0..7
const TN=[(H.nx-1)*2+1,(H.nz-1)*2+1];let tg=null;try{tg=zlib.gunzipSync(fs.readFileSync(path.join(DIR,'trees.bin')))}catch{}
const grid=(l,x,z)=>{if(!tg)return .25;const i=Math.round((x-H.ox)/H.res*2),j=Math.round((z-H.oz)/H.res*2);return i<0||j<0||i>=TN[0]||j>=TN[1]?0:tg[(l*TN[1]+j)*TN[0]+i]/7};
// ---------- chunks
const chunks=new Map(),chunk=(x,z)=>{const i=Math.floor(x/CH),j=Math.floor(z/CH),k=i+'_'+j;if(!chunks.has(k))chunks.set(k,{b:[],f:[],t:[],l:[],s:[],y:[]});return chunks.get(k)};
// buildings
const obb=p=>{let best=null;for(let i=0,j=p.length-1;i<p.length;j=i++){let dx=p[i][0]-p[j][0],dz=p[i][1]-p[j][1],l=Math.hypot(dx,dz);if(l<.5)continue;dx/=l;dz/=l;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p){const u=q[0]*dx+q[1]*dz,v=-q[0]*dz+q[1]*dx;a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v)}const A=(b-a)*(d-c);if(!best||A<best.A){const u=(a+b)/2,v=(c+d)/2;best={A,x:u*dx-v*dz,z:u*dz+v*dx,l:b-a,w:d-c,dx,dz}}}
 if(best.w>best.l){[best.l,best.w]=[best.w,best.l];[best.dx,best.dz]=[-best.dz,best.dx]}return best};
const hs=(k,n=0)=>{let h=2166136261^n*16777619;for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;h=Math.imul(h,3266489917);h^=h>>>16;return(h>>>0)/4294967296};   // binanın açarından sabit təsadüf
const mv=(r,x,z)=>r.map(q=>[q[0]+x,q[1]+z]);
const pSeg=(r,a,b)=>{let m=99;if(inPoly(a[0],a[1],r)||inPoly(b[0],b[1],r))return 0;const X=(p,q,u,v)=>{const d=(q[0]-p[0])*(v[1]-u[1])-(q[1]-p[1])*(v[0]-u[0]);if(!d)return false;const t=((u[0]-p[0])*(v[1]-u[1])-(u[1]-p[1])*(v[0]-u[0]))/d,s=((u[0]-p[0])*(q[1]-p[1])-(u[1]-p[1])*(q[0]-p[0]))/d;return t>=0&&t<=1&&s>=0&&s<=1};
 for(let i=0,j=r.length-1;i<r.length;j=i++){if(X(a,b,r[j],r[i]))return 0;m=Math.min(m,segDist(r[i][0],r[i][1],a,b),segDist(a[0],a[1],r[j],r[i]),segDist(b[0],b[1],r[j],r[i]))}return m};
const bbox=r=>{const xs=r.map(q=>q[0]),zs=r.map(q=>q[1]);return[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
const roadHit=(r,cb)=>{const b=bbox(r),cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2;for(const s of RH.near(cx,cz,Math.hypot(b[2]-b[0],b[3]-b[1])/2+8)){if(s.e.h==='path')continue;cb(s,pSeg(r,s.a,s.b))}};
const clipHP=(r,x,z,nx,nz)=>{const o=[];for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[j],b=r[i],da=(a[0]-x)*nx+(a[1]-z)*nz,db=(b[0]-x)*nx+(b[1]-z)*nz;if(da*db<0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}if(db>=0)o.push(b)}return o};
// 1) yol lenti real enindən genişdirsə daralt: evlər yerindədir, yol sahəsi ehtimaldır
const GAP=.35,MINW={residential:4.2,living_street:4.2,unknown:3.6,service:3.2,unclassified:4.6,tertiary:5.6,track:2.8};
const src=blds.filter(b=>Math.abs(area(b.r))>=9&&b.r.length>=3);for(const b of src){b.A=Math.abs(area(b.r));if(area(b.r)<0)b.r.reverse();b.gh=b.p.class==='greenhouse'}
for(const b of src)if(b.p.source!=='sentinel-gh')roadHit(b.r,(s,d)=>{const e=s.e,mn=MINW[e.h];if(!mn)return;if(d<e.w/2+GAP&&d>mn/2-1.2)e.w=Math.max(mn,Math.min(e.w,2*(d-GAP)))});
let narrowed=0;for(const e of edges){e.w=Math.floor(e.w*10)/10;if(e.w<W[e.h])narrowed++}
// 2) hələ toxunanlar: yoldan uzağa sürüşdür (≤4.5 m), olmasa yol tərəfdən kəs
const BH=new Hash(25),B=[];const st={src:src.length,tiny:blds.length-src.length,shifted:0,trimmed:0,dropped:0,maxShift:0};
const pen=r=>{let w=0,S=null;roadHit(r,(s,d)=>{const q=s.e.w/2+GAP-d;if(q>w){w=q;S=s}});return[w,S]};
const polyHit=(r,self)=>{const b=bbox(r),cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2;for(const o of BH.near(cx,cz,Math.hypot(b[2]-b[0],b[3]-b[1])/2+1))if(o!==self){for(const q of r)if(inPoly(q[0],q[1],o.r))return o;for(const q of o.r)if(inPoly(q[0],q[1],r))return o;if(inPoly(cx,cz,o.r))return o}return null};
const cen=r=>{let x=0,z=0;for(const q of r){x+=q[0];z+=q[1]}return[x/r.length,z/r.length]};
const put=(b,r)=>{const[cx,cz]=cen(r),o=obb(r),q={r,A:Math.abs(area(r)),cx,cz,o,b};B.push(q);BH.add(...bbox(r),q)};
const later=[];for(const b of src){if(pen(b.r)[0]>0)later.push(b);else put(b,b.r)}
for(const b of later){let r=b.r,ok=false,sh=0;for(let it=0;it<5;it++){const[w,s]=pen(r);if(!s){ok=true;break}const c=cen(r),t=(()=>{const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=dx*dx+dz*dz||1;return[dx/Math.sqrt(l),dz/Math.sqrt(l)]})();let nx=-t[1],nz=t[0],sd=(c[0]-s.a[0])*nx+(c[1]-s.a[1])*nz;if(sd<0){nx=-nx;nz=-nz;sd=-sd}
   // lazımi sürüşmə: ən yaxın künc yolun kənarına çıxsın
   let mn=1e9;for(const q of r)mn=Math.min(mn,(q[0]-s.a[0])*nx+(q[1]-s.a[1])*nz);const need=Math.max(w,Math.min(s.e.w/2+GAP-mn,9))+.03;
   const m=mv(r,nx*Math.min(need,w+2.5>need?need:w+.03),nz*Math.min(need,w+2.5>need?need:w+.03));const d=Math.hypot(cen(m)[0]-cen(b.r)[0],cen(m)[1]-cen(b.r)[1]);
   if(d<=4.5&&!polyHit(m)){r=m;sh=d;continue}
   const k=s.e.w/2+GAP+.03,q=clipHP(r,s.a[0]+nx*k,s.a[1]+nz*k,nx,nz);if(q.length<3||Math.abs(area(q))<Math.max(9,b.A*.3)||obb(q).w<2.2)break;r=q;b.cut=1}
  if(!ok){ok=pen(r)[0]<=0}if(!ok){st.dropped++;continue}if(polyHit(r)){const o=polyHit(r);if(o&&Math.abs(area(r))<o.A*.5&&0)continue}
  if(b.cut)st.trimmed++;else{st.shifted++;st.maxShift=Math.max(st.maxShift,r1(sh))}put(b,r)}
// 3) növ, mərtəbə, material
const hexc=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),toHex=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
// peykdəki rəng -> örtük növü + bir az sakitləşdirilmiş rəng
const roofOf=(hx,k)=>{const q=hs(k,1);if(!hx)return q<.5?[2,'#8e8d88']:[0,['#a7abad','#8c8f90','#7a6a5e'][q*6|0]??'#9a9d9e'];const c=hexc(hx),[R0,G0,B0]=c,l=(R0+G0+B0)/3;
 if(R0-G0>34)return R0>175&&q<.45?[1,toHex([R0*.95+8,G0*.86,B0*.66])]:[0,toHex([Math.min(178,R0*.82),G0*.6,B0*.46])];      // qırmızı profil / kirəmit
 if(R0-G0>16)return[0,toHex([R0*.9,G0*.82,B0*.68])];                                                                       // paslı, qəhvəyi
 if(B0-R0>12)return[0,toHex([l*.88,l*.92,Math.min(205,l*.95)])];                                                            // mavimtıl sink
 if(l>190)return[0,toHex([l*.97,l*.97,l*.91].map(v=>Math.min(222,v)))];
 return q<.6?[2,toHex([l*.95,l*.94,l*.88])]:[0,toHex([l*.95,l*.95,l*.91])]};                                                     // şifer / köhnə sink
const inLand=(x,z,k)=>land.some(l=>l.k===k&&inPoly(x,z,l.r));
for(const q of B){const{b,o,A}=q,el=o.l/o.w,cls=b.p.class||'',fill=A/o.A,k=q.key=Math.round(r1(o.x)*2)/2+'_'+Math.round(r1(o.z)*2)/2;
 q.kind=b.gh?'gh':cls==='church'?'church':cls==='train_station'||cls==='retail'||cls==='school'?'house':A>420||el>3.4&&A>70||A>230&&el>2.4?'hall':A<30?'shed':'house';if(q.kind==='hall'&&b.p.source==='OpenStreetMap'&&inLand(q.cx,q.cz,'residential')&&o.w>9)q.kind='house'}
// həyətdəki kiçik tikili: 18 m-də daha böyük ev varsa, o yardımçı binadır
for(const q of B)if(q.kind==='house'&&q.A<62)for(const u of BH.near(q.cx,q.cz,24))if(u.kind==='house'&&u.A>q.A*1.45&&u.A>60&&Math.hypot(u.cx-q.cx,u.cz-q.cz)<22){q.kind='shed';break}
const bDist=(x,z,r=12,f)=>{let m=99;for(const b of BH.near(x,z,r)){if(f&&!f(b))continue;if(inPoly(x,z,b.r))return -1;for(let i=0,j=b.r.length-1;i<b.r.length;j=i++)m=Math.min(m,segDist(x,z,b.r[j],b.r[i]))}return m};
const ogrid=(q,u,v)=>[q.o.x+q.o.dx*u-q.o.dz*v,q.o.z+q.o.dz*u+q.o.dx*v];
const cnt={};
for(const q of B){const{b,o,A,kind,key:k}=q,H1=n=>hs(k,n),lev0=+b.p.levels||0;let lev=1,wall=0,roof=0,rc,h;
 if(kind==='house')lev=lev0||(A>420?2:A<78?(H1(2)<.12?2:1):A<165?(H1(2)<.56?2:1):H1(2)<.5?2:1);
 if(kind==='gh'){wall=7;h=Math.min(3.4,2.3+o.w*.07+H1(3)*.3)}
 else if(kind==='church'){wall=6;roof=0;rc='#5d6b62';h=6.5}
 else if(kind==='hall'){const t=H1(4);wall=t<.34?4:t<.78?5:3;h=o.w<9?2.9+H1(3)*.5:4+H1(3)*1.6}
 else if(kind==='shed'){const t=H1(4);wall=t<.5?5:t<.68?4:t<.8?2:3;h=2.2+H1(3)*.45}
 else{const t=H1(4);wall=t<.50?0:t<.64?1:t<.85?5:t<.96?2:6;h=lev*2.95+.45}                     // 0 suvaq 1 sarı suvaq 2 kərpic 3 beton 4 panel 5 blok 6 daş 7 plyonka
 if(!rc)[roof,rc]=roofOf(b.p.roofrgb,k);if(kind==='gh')roof=4;else if(A/o.A<.58||kind==='hall'&&A/o.A<.7)roof=3;
 const rec={k:kind,p:q.r.flatMap(v=>[r1(v[0]),r1(v[1])]),h:r1(h),n:lev,w:wall,r:roof,c:Math.floor(H1(5)*1000)/1000,o:[r1(o.x),r1(o.z),r1(o.l),r1(o.w),r2(Math.atan2(o.dz,o.dx))]};
 if(kind==='gh')rec.rc=b.p.roofrgb||'#b9bfbb';else rec.rc=rc;
 if(kind==='house'){ // üz tərəf: uzun divarlardan hansının qabağı daha açıqdır (bərabərdirsə yola baxan)
  const fr=s=>{let m=0;for(const u of[-.3,0,.3]){const[x,z]=ogrid(q,o.l*u,s*(o.w/2+3.2));m+=Math.min(6,bDist(x,z,8,c=>c!==q))+Math.min(3,Math.max(-3,clear(x,z,null,8)))}return m};const a=fr(1),c=fr(-1);let f=Math.abs(a-c)<2?(clear(...ogrid(q,0,o.w/2+2),null,40)<clear(...ogrid(q,0,-o.w/2-2),null,40)?1:-1):a>c?1:-1;
  const room=Math.min(a,c)>-99?(f===1?a:c):0;let t=0;if(o.l>6.5&&room>8){const v=H1(6);if(lev>1)t=v<.42?1|4:v<.84?2|4:0;else t=v<.36?1:v<.66?2:0}                       // 1 şüşəbənd 2 eyvan 4 bayır pilləkəni
  rec.f=f;if(t)rec.t=t;q.f=f;q.t=t}
 cnt[kind]=(cnt[kind]||0)+1;q.rec=rec;chunk(q.cx,q.cz).b.push(rec)}
const wDist=(x,z)=>water.some(w=>inPoly(x,z,w.r));
// ---------- həyətlər: hasar hər ev üçün bir dəfə seçilir
const walk=(e,step,cb)=>{let acc=0,next=step/2,tot=e.len;for(let i=1;i<e.p.length;i++){const a=e.p[i-1],b=e.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;while(acc+l>=next){const t=(next-acc)/l;cb(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/l,(b[1]-a[1])/l,next,tot);next+=step}acc+=l}};
let nf=0,np=0,ngate=0;const village=new Set(['residential','living_street','tertiary','unclassified','primary','unknown','service']),yards=new Map(),pipes=new Set(),runs=[];
const FS=q=>{if(!q.fs){const t=hs(q.key,11),c=Math.floor(hs(q.key,12)*100)/100;q.fs=q.kind==='gh'?[5,c,1.25]:[t<.34?0:t<.62?1:t<.72?3:t<.77?2:t<.80?4:5,c,0];q.fs[2]||=[1.9,1.75,1.5,1.8,1.35,1.4][q.fs[0]]+Math.floor(hs(q.key,13)*4)*.1}return q.fs};   // 0 dəmir vərəq 1 blok/beton 2 daş 3 kərpic 4 taxta 5 tor
const fence=(q,pipe)=>{const id=q.key+(pipe?'|p':'');let y=yards.get(id);if(!y){const[s,c,h]=FS(q);y={k:q.key,s,c,h:r1(h),p:[]};if(pipe)y.g=1;yards.set(id,y);chunk(q.cx,q.cz).f.push(y)}return y.p};
const owner=(X,Z,nx,nz)=>{let m=1e9,o=null,d0=99;for(const q of BH.near(X+nx*13,Z+nz*13,22)){if(q.kind==='shed')continue;if((q.cx-X)*nx+(q.cz-Z)*nz<0)continue;let d=99;for(let i=0,j=q.r.length-1;i<q.r.length;j=i++)d=Math.min(d,segDist(X,Z,q.r[j],q.r[i]));const s=d+(q.kind==='house'?0:q.kind==='gh'?13:9);if(d<30&&s<m){m=s;o=q;d0=d}}return o&&[o,d0]};
edges.forEach((e,ei)=>{if(!village.has(e.h)||e.br)return;for(const sd of[-1,1]){const off=e.w/2+(e.h==='primary'?3:e.h==='tertiary'?1.9:1.15),S=[];const pipe=e.h!=='primary'&&hs(ei+'g'+sd)<.16;
  walk(e,2,(x,z,dx,dz)=>{const nx=-dz*sd,nz=dx*sd,X=x+nx*off,Z=z+nz*off;let ow=null;if(clear(X,Z,null,10)>.75&&clear(X,Z,e,10)>1.1&&bDist(X,Z,6)>.45&&!wDist(X,Z))ow=owner(X,Z,nx,nz);S.push({X,Z,dx,dz,nx,nz,q:ow?ow[0]:null})});
  // 3 nöqtədən qısa parçaları qonşuya qat
  for(let it=0;it<2;it++)for(let i=0;i<S.length;){let j=i;while(j<S.length&&S[j].q===S[i].q)j++;if(S[i].q&&j-i<4&&i&&S[i-1].q&&(it||j-i<3))for(let k=i;k<j;k++)S[k].q=S[i-1].q;i=j}
  for(let i=0;i<S.length;){let j=i;while(j<S.length&&S[j].q===S[i].q)j++;if(S[i].q)runs.push({q:S[i].q,S:S.slice(i,Math.min(S.length,j+1)).filter((s,n)=>n<j-i||s.q),n:j-i,pipe,next:S[j]?.q,e});i=j}}});
// darvaza: hər evə bir dənə, evə ən yaxın cərgədə
const gates=new Map();for(const r of runs){if(r.S.length<4)continue;let bi=-1,bd=1e9;for(let i=1;i+2<r.S.length;i++){const s=r.S[i],d=Math.abs(Math.hypot(s.X-r.q.cx,s.Z-r.q.cz)-0)+(bDist(s.X+s.nx*3,s.Z+s.nz*3,5)<1.6?9:0)+(r.q.kind==='house'?0:4);if(d<bd){bd=d;bi=i}}const g=gates.get(r.q);if(bi>0&&(!g||bd<g.d))gates.set(r.q,{r,i:bi,d:bd})}
for(const r of runs){const P0=fence(r.q,r.pipe),g=gates.get(r.q);for(let i=0;i+1<r.S.length;i++){const a=r.S[i],b=r.S[i+1];if(Math.hypot(a.X-b.X,a.Z-b.Z)>4.6)continue;const t=g&&g.r===r&&(i===g.i||i===g.i+1)?1:0;if(t&&i===g.i)ngate++;P0.push(r2(a.X),r2(a.Z),r2(b.X),r2(b.Z),t)}
 // qonşu həyətlər arasında yan hasar
 if(r.next&&r.next!==r.q&&r.S.length>2){const s=r.S[r.S.length-1],pts=[[s.X,s.Z]];for(let d=2.5;d<=32;d+=2.5){const x=s.X+s.nx*d,z=s.Z+s.nz*d;if(bDist(x,z,5)<.55||clear(x,z,null,8)<1.6)break;pts.push([x,z])}
  if(pts.length>3){const Q=fence(r.q);for(let i=1;i<pts.length;i++){Q.push(r2(pts[i-1][0]),r2(pts[i-1][1]),r2(pts[i][0]),r2(pts[i][1]),2)}}}}
// düz parçaları birləşdir (≤6 m), fayl və üçbucaq sayı azalır
for(const y of yards.values()){const p=y.p,o=[];for(let i=0;i<p.length;i+=5){const n=o.length-5,g=p[i+4];if(n>=0&&g!==1&&o[n+4]===g&&o[n+2]===p[i]&&o[n+3]===p[i+1]){const ax=p[i]-o[n],az=p[i+1]-o[n+1],bx=p[i+2]-p[i],bz=p[i+3]-p[i+1],la=Math.hypot(ax,az),lb=Math.hypot(bx,bz);if(la+lb<=6.3&&Math.abs(ax*bz-az*bx)/(la*lb||1)<.035){o[n+2]=p[i+2];o[n+3]=p[i+3];continue}}o.push(p[i],p[i+1],p[i+2],p[i+3],g)}y.p=o;nf+=o.length/5}
// dirəklər: naqil kənd içində; lampa əsas küçədə hər dirəkdə, ara küçədə hər ikincidə
let nlamp=0;for(const e of edges)if(village.has(e.h)&&e.h!=='service'&&!e.br&&e.len>24){let pr=null,n=0;const off=e.w/2+(e.h==='primary'?2.3:e.h==='tertiary'?1.25:.6);
  walk(e,34,(x,z,dx,dz)=>{const X=x+dz*off,Z=z-dx*off;if(bDist(x,z,40,q=>q.kind==='house')>38||clear(X,Z,null,10)<.4||bDist(X,Z,4)<.5){pr=null;return}
   const main=['trunk','primary','tertiary'].includes(e.h),l=main||n%2===0?1:0;n++;nlamp+=l;chunk(X,Z).l.push([r2(X),r2(Z),r2(Math.atan2(dz,dx)),l,pr?r2(pr[0]):0,pr?r2(pr[1]):0]);np++;pr=[X,Z]})}
// ---------- həyətdə: tənək talvarı, bostan ləkləri, üzüm cərgələri   y:[növ,x,z,bucaq,uzun,en,c]
const YH=new Hash(12),yFree=(x,z,l,w,a,m=.5)=>{const c=Math.cos(a),s=Math.sin(a);for(const u of[-.5,-.17,.17,.5])for(const v of[-.5,0,.5]){const X=x+c*u*l-s*v*w,Z=z+s*u*l+c*v*w;if(bDist(X,Z,6)<m||clear(X,Z,null,9)<2.2||wDist(X,Z))return false;for(const y of YH.near(X,Z,5))if(Math.hypot(y[0]-X,y[1]-Z)<y[2]+.4)return false}return true};
const yPut=(t,x,z,l,w,a,c)=>{chunk(x,z).y.push([t,r1(x),r1(z),r2(a),r1(l),r1(w),r2(c)]);const n=Math.max(1,Math.round(l/w));for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*l;YH.add(x-9,z-9,x+9,z+9,[x+Math.cos(a)*u,z+Math.sin(a)*u,w*.55])}};
const ny=[0,0,0];for(const q of B)if(q.kind==='house'){const a=Math.atan2(q.o.dz,q.o.dx);if(hs(q.key,21)<.46&&!(q.t&2&&q.rec.n===1)){const l=Math.min(8,q.o.l*.7),w=3.6,out=q.t&2?1.5:.25,[x,z]=ogrid(q,(hs(q.key,22)-.5)*(q.o.l-l)*.6,q.f*(q.o.w/2+out+w/2));if(yFree(x,z,l-.6,w-.8,a,.25)){yPut(0,x,z,l,w,a,hs(q.key,23));ny[0]++}}
 for(let t=0,n=0;t<7&&n<1&&hs(q.key,29)<.55;t++){const an=hs(q.key,30+t)*6.283,d=8+hs(q.key,40+t)*13+q.o.l*.4,x=q.cx+Math.cos(an)*d,z=q.cz+Math.sin(an)*d,l=6+hs(q.key,50+t)*5,w=4+hs(q.key,60+t)*3;const ba=a+(hs(q.key,90+t)<.5?0:Math.PI/2);if(grid(1,x,z)<.2||hs(q.key,70+t)<.25||!yFree(x,z,l,w,ba,1))continue;yPut(1,x,z,l,w,ba,hs(q.key,80+t));ny[1]++;n++}}
for(const v of vines){const o=obb(area(v)<0?v.slice().reverse():v),a=Math.atan2(o.dz,o.dx),n=Math.floor(o.w/2.8);for(let i=0;i<n;i++){const t=(i+.5)*2.8-o.w/2;for(let u=-o.l/2+5;u<=o.l/2-3;u+=10.2){const x=o.x+o.dx*u-o.dz*t,z=o.z+o.dz*u+o.dx*t;if(yFree(x,z,9.5,.4,a,.5)){chunk(x,z).y.push([2,r1(x),r1(z),r2(a),9.6,.5,r2(hs(x+'v',i))]);YH.add(x-6,z-6,x+6,z+6,[x,z,2]);ny[2]++}}}}
// ---------- ağaclar: yalnız peykdə (NDVI + tündlük, aprel–oktyabr) iz varsa, üstəgəl həyətdə meyvə ağacı
let nt=0;const Z1=meta.halfZ,G=5.5,TH=new Hash(8);
for(let gx=-3240;gx<meta.halfX;gx+=G)for(let gz=-Z1;gz<Z1;gz+=G){const x=gx+rnd()*G,z=gz+rnd()*G,g=grid(0,x,z),q=rnd(),t=rnd(),sz=rnd(),hd=g>0||grid(1,x,z)>.15?bDist(x,z,30,b=>b.kind==='house'):99,u=hd<30;
 const p=u?g*.42+(grid(1,x,z)>.3?.045:.0):g*g*.2;if(q>p)continue;if(clear(x,z,null,8)<1.7||bDist(x,z,5)<(u?1.5:1.2)||wDist(x,z))continue;let bad=false;for(const y of YH.near(x,z,5))if(Math.hypot(y[0]-x,y[1]-z)<y[2]+.9){bad=true;break}if(bad)continue;for(const o of TH.near(x,z,4))if(Math.hypot(o[0]-x,o[1]-z)<2.6){bad=true;break}if(bad)continue;
 let rl=99;for(const l of rails)for(let i=1;i<l.length;i++)rl=Math.min(rl,Math.abs(l[i][0]-x)>400&&Math.abs(l[i-1][0]-x)>400?99:segDist(x,z,l[i-1],l[i]));if(rl<4.5)continue;
 const ty=u?(t<.05?1:t<.3?0:2):(t<.1?1:t<.62?0:2);chunk(x,z).t.push([r1(x),r1(z),ty,r2((u?.7:.95)+sz*.55)]);TH.add(x,z,x,z,[x,z]);nt++}
// village signs where main roads cross the residential border
const near=(p,l)=>l.reduce((a,b)=>Math.hypot(a.p[0]-p[0],a.p[1]-p[1])<Math.hypot(b.p[0]-p[0],b.p[1]-p[1])?a:b);
let ns=0;const signs=[];
if(places.length)for(const e of edges)if(['trunk','primary','tertiary','unclassified'].includes(e.h))for(const l of land)if(l.k==='residential'){let was=null;walk(e,3,(x,z,dx,dz)=>{const now=inPoly(x,z,l.r);if(was!==null&&was!==now){const d=now?1:-1,o=e.w/2+1.5,X=x-dz*o*d,Z=z+dx*o*d;
  if(clear(X,Z,null,8)>.8&&bDist(X,Z,5)>1&&!signs.some(s=>Math.hypot(s[0]-X,s[1]-Z)<60)){const pl=near([x+dx*d*150,z+dz*d*150],places);signs.push([X,Z]);chunk(X,Z).s.push([r1(X),r1(Z),r2(Math.atan2(dz*d,dx*d)),pl.ka,pl.en]);ns++}}was=now})}
// ---------- output
const snap=(la,lo)=>{const x=px(lo),z=pz(la);let b=null;edges.forEach((e,ei)=>{if(find(e.a)!==find(main)||e.h==='path')return;for(let i=1;i<e.p.length;i++){const d=segDist(x,z,e.p[i-1],e.p[i]);if(!b||d<b.d)b={d,e:ei,i}}});const e=edges[b.e],A=e.p[b.i-1],C=e.p[b.i],dx=C[0]-A[0],dz=C[1]-A[1],l2=dx*dx+dz*dz;const t=Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[1])*dz)/l2));return{lat:la,lon:lo,x:r2(A[0]+dx*t),z:r2(A[1]+dz*t),dir:r2(Math.atan2(dz,dx)),off:r1(b.d),edge:b.e}};
fs.writeFileSync(path.join(DIR,'roads.json'),JSON.stringify({cls:CLS,nodes:nodes.map(n=>[r2(n[0]),r2(n[1])]),edges:edges.map(e=>({a:e.a,b:e.b,c:CLS.indexOf(e.h),w:e.w,s:e.s,...(e.q?{q:1}:{}),o:e.o,br:e.br,m:find(e.a)===find(main)&&e.h!=='path'?1:0,p:e.p.flatMap(q=>[r2(q[0]),r2(q[1])])})),rails:rails.map(l=>l.flatMap(q=>[r2(q[0]),r2(q[1])]))}));
const cdir=path.join(DIR,'chunks');fs.rmSync(cdir,{recursive:true,force:true});fs.mkdirSync(cdir);let bytes=0;
for(const[k,c]of chunks){const s=JSON.stringify(c);bytes+=s.length;fs.writeFileSync(path.join(cdir,k+'.json'),s)}
const out={...meta,chunk:CH,start:snap(...START),end:snap(...END),places:places.map(p=>({x:r1(p.p[0]),z:r1(p.p[1]),ka:p.ka,en:p.en,az:p.az})),chunks:[...chunks.keys()],water:wat,streams:wline.filter(w=>w.k!=='river').map(w=>w.l.flatMap(q=>[r1(q[0]),r1(q[1])])),infra:{tow:infra.tow.map(p=>p.map(r1)),com:infra.com.map(p=>p.map(r1)),plat:infra.plat.map(l=>l.flatMap(p=>p.map(r1))),hv:infra.hv.map(l=>l.flatMap(p=>p.map(r1)))},land:land.map(l=>({k:l.k,p:l.r.flatMap(q=>[Math.round(q[0]),Math.round(q[1])])})),attribution:gj.attribution||'© OpenStreetMap contributors (ODbL)'};
fs.writeFileSync(path.join(DIR,'map.json'),JSON.stringify(out));
console.log({edges:edges.length,nodes:nodes.length,km:Math.round(edges.reduce((a,e)=>a+e.len,0)/100)/10,mainKm:Math.round(cl[main]/100)/10,buildings:B.length,kinds:cnt,conflict:st,narrowed,fences:nf,yards:yards.size,gates:ngate,poles:np,lamps:nlamp,yard:ny,trees:nt,signs:ns,chunks:chunks.size,chunkMB:(bytes/1e6).toFixed(2),start:out.start,end:out.end});
