// Elektrik və küçə detalları.
//  node tools/gen/12-street.mjs [osm_all.json]  -> assets/map/features/12-street.json (OSM-dəki obyektlər, real yer)
//  build-chunks hook-ları: early – köhnə infra siyahısını boşaldır (dayaqları street.js çəkir); late – keçid nişanları, kənd dirəkləri (est), evə xətlər
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const ME=fileURLToPath(import.meta.url),MAP=path.join(path.dirname(ME),'../../assets/map'),OUT=path.join(MAP,'features/12-street.json');
const r2=v=>Math.round(v*100)/100,D=Math.hypot;
function generate(src){const E=JSON.parse(fs.readFileSync(src,'utf8')),m=JSON.parse(fs.readFileSync(path.join(MAP,'meta.json'),'utf8')),P=(o,a)=>[r2((o-m.lon0)*m.kx),r2(-(a-m.lat0)*m.ky)],tg=(k,v,t)=>E.filter(e=>e.tags[k]===v&&(!t||e.type===t));
 const H=m.height,C=250,[gx0,gz0]=[H.ox,H.oz].map(v=>Math.ceil(v/C)*C),gx1=Math.floor((H.ox+(H.nx-1)*H.res)/C)*C,gz1=Math.floor((H.oz+(H.nz-1)*H.res)/C)*C,out=(x,z)=>D(Math.max(0,gx0-x,x-gx1),Math.max(0,gz0-z,z-gz1)),objects=[],outer=[],put=o=>(out(o.x,o.z)>0?outer:objects).push(o);
 const T=new Map();for(const e of tg('power','tower')){const[x,z]=P(e.lon,e.lat);T.set(x+'_'+z,{t:'hvtower',id:'n'+e.id,x,z,a:0,k:0,w:[],src:'osm',conf:'real',look:'approx'})}
 const por=tg('power','portal','way').map(e=>{const g=e.geometry.map(c=>P(...c)),a=g[0],b=g[g.length-1];return{t:'portal',id:'w'+e.id,x:r2((a[0]+b[0])/2),z:r2((a[1]+b[1])/2),a:r2(Math.atan2(b[1]-a[1],b[0]-a[0])),l:r2(D(b[0]-a[0],b[1]-a[1])),h:8,w:[],src:'osm',conf:'real',look:'approx'}});
 const ls=tg('power','line').map(e=>({id:e.id,g:e.geometry.map(c=>P(...c))})).sort((a,b)=>b.g.length-a.g.length),at=p=>T.get(p[0]+'_'+p[1]),portAt=p=>por.find(q=>D(q.x-p[0],q.z-p[1])<2),miss=[];
 const dir=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]),deg=new Map();
 // dayağın istiqaməti: qonşu aşırımların tənböləni; iki xətt birləşəndə uzun dönməyən xətt əsasdır (651981630 tranzit)
 for(const l of ls){l.tw=l.g.map(at);l.g.forEach((p,i)=>{const t=l.tw[i];if(!t){if(!portAt(p))miss.push([l.id,i,...p]);return}const a=i?dir(l.g[i-1],p):null,b=i<l.g.length-1&&l.tw[i+1]?dir(p,l.g[i+1]):null,q=a===null?b:b===null?a:Math.atan2(Math.sin(a)+Math.sin(b),Math.cos(a)+Math.cos(b));if(q===null)return;const thru=a!==null&&b!==null,n=deg.get(t)||0;if(!n||thru&&n<2)t.a=r2(q);deg.set(t,Math.max(n,thru?2:1));if(!thru||Math.abs(Math.sin((a-b)/2))>.06)t.k=1})}
 for(const l of ls)for(let i=1;i<l.g.length;i++){const A=l.tw[i-1],B=l.tw[i],pa=portAt(l.g[i-1]),pb=portAt(l.g[i]);if(A&&B)A.w.push([B.x,B.z,B.a,B.k]);else if(A&&pb){pb.h=11;const s=Math.sign((pb.x-A.x)*-Math.sin(A.a)+(pb.z-A.z)*Math.cos(A.a))||1;(A.pw||=[]).push([pb.x,pb.z,pb.a,pb.l,11,s,1])}else if(pa&&pb)pa.w.push([pb.x,pb.z,pb.a,pb.l,8])}
 // iki enmə eyni dövrəyə düşməsin
 for(const t of T.values())if(t.pw?.length===2&&t.pw[0][5]===t.pw[1][5]){const v=p=>(p[0]-t.x)*-Math.sin(t.a)+(p[1]-t.z)*Math.cos(t.a);const[a,b]=t.pw;if(v(a)>v(b)){a[5]=1;b[5]=-1}else{a[5]=-1;b[5]=1}}
 const near=[...T.values()].filter(t=>out(t.x,t.z)<=1300||t.w.some(w=>out(w[0],w[1])<=0));near.forEach(put);
 const sub=tg('power','substation','way').map(e=>({id:'w'+e.id,p:e.geometry.map(c=>P(...c))}));
 for(const p of por)if(!p.w.length){const q=por.find(o=>o.w.some(w=>w[0]===p.x&&w[1]===p.z));if(!q)continue;const l=D(p.x-q.x,p.z-q.z),ux=(p.x-q.x)/l,uz=(p.z-q.z)/l,x=r2(p.x+ux*9),z=r2(p.z+uz*9);p.tr=[[x,z]];put({t:'transformer',id:'tr-'+p.id,x,z,a:p.a,src:'osm:'+sub[0].id,conf:'est'})}
 por.forEach(put);
 const lat={};for(const e of tg('man_made','mast')){const[x,z]=P(e.lon,e.lat);put({t:'mast',id:'n'+e.id,x,z,a:0,h:36,lat:e.tags['tower:construction']==='lattice'?1:0,src:'osm',conf:'real',look:'approx'})}
 for(const e of tg('highway','crossing')){const[x,z]=P(e.lon,e.lat);if(e.tags['crossing:markings']==='zebra')put({t:'zebra',id:'n'+e.id,x,z,a:0,w:7,src:'osm',conf:'real'})}
 const crossings=tg('railway','level_crossing').map(e=>{const[x,z]=P(e.lon,e.lat);return{id:'n'+e.id,x,z,tags:e.tags}}),inn=crossings.filter(c=>!out(c.x,c.z));
 const rails=tg('railway','rail').map(e=>({el:e.tags.electrified==='contact_line'?1:0,p:e.geometry.map(c=>P(...c)).filter(p=>p[0]>H.ox&&p[0]<gx1+100&&p[1]>H.oz&&p[1]<gz1+50).filter((_,i)=>i%3===0)})).filter(r=>r.el);
 fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify({about:'tools/gen/12-street.mjs; OSM (ODbL). conf: yer, look: görünüş',objects,outer,substation:sub,crossings:inn,electrified:rails.map(r=>r.p)}));
 console.log({towersOSM:T.size,towersDrawn:near.length,inside:near.filter(t=>!out(t.x,t.z)).length,portals:por.length,lineVertexWithoutSupport:miss,crossingsOSM:crossings.length,crossingsInside:inn.length,objects:objects.length,outer:outer.length})}
if(process.argv[1]&&path.resolve(process.argv[1])===ME)generate(process.argv[2]||['../../../data/osm_all.json','../../../../../data/osm_all.json'].map(f=>path.join(path.dirname(ME),f)).find(f=>fs.existsSync(f)));

const mine=c=>c.feats.find(f=>f.file==='12-street.json');
export function early(c){const F=mine(c);if(!F)return;const{infra}=c;infra.tow.length=infra.com.length=infra.hv.length=0;
 // yalnız electrified=contact_line olan xəttin kontakt dirəyi olmalıdır (world.js infra üçün: M.map.railEl)
 c.out.railEl=c.rails.map(l=>{const m=l[l.length>>1];return F.electrified.some(p=>p.some((q,i)=>i&&c.segDist(m[0],m[1],p[i-1],q)<2.5))?1:0})}
const E34=34,VIL=new Set(['residential','living_street','tertiary','unclassified','primary','unknown']),RANK={primary:0,tertiary:1,unclassified:2,residential:3,living_street:4,unknown:5};
export function late(c){const F=mine(c);if(!F)return;const{chunk,chunks,edges,nodes,rails,segDist,clear,bDist,Hash,hs,water,inPoly}=c,st={};
 const poly=(x,z,p)=>{let m=1e9;for(let i=1;i<p.length;i++)m=Math.min(m,segDist(x,z,p[i-1],p[i]));return m};
 const railD=(x,z)=>{let m=1e9;for(const l of rails)m=Math.min(m,poly(x,z,l));return m},wet=(x,z)=>water.some(w=>inPoly(x,z,w.r));
 const push=(o,x=o.x,z=o.z)=>{const k=chunk(x,z);(k.o||=[]).push(o)};
 const G=new Hash(10),FN=new Hash(10);for(const y of c.yards.values())for(let i=0;i<y.p.length;i+=5){const[ax,az,bx,bz,g]=y.p.slice(i,i+5);(g===1||g===3?G:FN).add(ax,az,bx,bz,[[ax,az],[bx,bz]])}
 for(const k of chunks.values())for(const o of k.o||[]){const q=o.t==='cemetery'?o.f:o.t==='pubfence'?o.s:null;if(q)for(let i=0;i<q.length;i+=4)FN.add(q[i],q[i+1],q[i+2],q[i+3],[[q[i],q[i+1]],[q[i+2],q[i+3]]]);if(o.gate)G.add(o.gate[0]-o.gate[3],o.gate[1]-o.gate[3],o.gate[0]+o.gate[3],o.gate[1]+o.gate[3],[[o.gate[0]-Math.cos(o.gate[2])*o.gate[3],o.gate[1]-Math.sin(o.gate[2])*o.gate[3]],[o.gate[0]+Math.cos(o.gate[2])*o.gate[3],o.gate[1]+Math.sin(o.gate[2])*o.gate[3]]])}
 const shopR=(x,z)=>(c.out.clear||[]).some(r=>{const u=(x-r.x)*r.nz-(z-r.z)*r.nx,v=(x-r.x)*r.nx+(z-r.z)*r.nz;return Math.abs(u)<r.w&&v>r.d0&&v<r.d1+.3});
 const hd=(H,x,z,r)=>{let m=99;for(const s of H.near(x,z,r))m=Math.min(m,segDist(x,z,s[0],s[1]));return m};
 const solid=[];for(const o of F.objects)if(o.t!=='zebra')solid.push([o.x,o.z,o.t==='hvtower'?4:o.t==='portal'?o.l/2+1:o.t==='transformer'?4:1.5]);
 for(const k of chunks.values())for(const s of k.s)solid.push([s[0],s[1],3.5,9]);   // kənd lövhələri
 // --- şəbəkədən kənar dayaqlar ən yaxın chunk-a bağlanır
 {const H=c.meta.height,C=c.CH,lo=v=>Math.ceil(v/C)*C+1,hi=(v,n)=>Math.floor((v+(n-1)*H.res)/C)*C-1;for(const o of F.outer)push(o,Math.max(lo(H.ox),Math.min(hi(H.ox,H.nx),o.x)),Math.max(lo(H.oz),Math.min(hi(H.oz,H.nz),o.z)))}
 // --- yola görə istiqamət
 const roadAt=(x,z,r=20)=>{let b=null;for(const e of edges){if(e.h==='path')continue;let s=0;for(let i=1;i<e.p.length;i++){const A=e.p[i-1],B=e.p[i],l=D(B[0]-A[0],B[1]-A[1]);const d=segDist(x,z,A,B);if(d<r&&(!b||d<b.d)){const t=Math.max(0,Math.min(1,((x-A[0])*(B[0]-A[0])+(z-A[1])*(B[1]-A[1]))/(l*l||1)));b={d,e,i,s:s+l*t,a:Math.atan2(B[1]-A[1],B[0]-A[0]),x:A[0]+(B[0]-A[0])*t,z:A[1]+(B[1]-A[1])*t}}s+=l}}return b};
 for(const k of chunks.values())for(const o of k.o||[]){if(o.t==='zebra'){const r=roadAt(o.x,o.z);if(r){o.a=r2(r.a);o.w=r.e.w;o.x=r2(r.x);o.z=r2(r.z)}}}
 // --- yarımstansiya hasarı: OSM poliqonunun kənarı; darvaza yola ən yaxın hissədə
 for(const S of F.substation){const p=S.p,seg=[];for(let i=1;i<p.length;i++){const A=p[i-1],B=p[i],l=D(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.round(l/3));for(let k=0;k<n;k++){const q=t=>[r2(A[0]+(B[0]-A[0])*t),r2(A[1]+(B[1]-A[1])*t)],a=q(k/n),b=q((k+1)/n),m=q((k+.5)/n);if([a,m,b].some(v=>bDist(...v,6)<.3||clear(...v,null,8)<.4))continue;seg.push([...a,...b,0,clear(...m,null,60)])}}
  const g=seg.reduce((a,b)=>b[5]<a[5]?b:a);g[4]=1;const i=seg.indexOf(g);if(seg[i+1]&&seg[i+1][0]===g[2])seg[i+1][4]=1;
  push({t:'meshfence',id:'fence-'+S.id,x:r2(g[0]),z:r2(g[1]),p:seg.flatMap(s=>s.slice(0,5)),src:'osm:'+S.id,conf:'approx'});st.subFence=seg.length;
  // ərazidəki binaların təxmini həyət hasarını ləğv et: real sərhəd budur
  let n=0;const keys=new Set(c.B.filter(q=>inPoly(q.cx,q.cz,p.slice(0,-1))).map(q=>q.key));for(const y of c.yards.values())if(keys.has(y.k)){n+=y.p.length/5;y.p=[]}st.subBuildings=keys.size;st.yardFenceRemoved=n;st.subTrees=0;
  for(const k of chunks.values()){const b=k.t.length;k.t=k.t.filter(t=>!inPoly(t[0],t[1],p.slice(0,-1)));st.subTrees+=b-k.t.length;k.y=k.y.filter(t=>!inPoly(t[1],t[2],p.slice(0,-1)))}}
 // --- dəmir yolu keçidləri: hər yaxınlaşmada sağda Andrey xaçı
 const inc=nodes.map(()=>[]);for(const e of edges)if(e.h!=='path'){inc[e.a].push(e);if(e.b!==e.a)inc[e.b].push(e)}
 const end=(e,n)=>{const q=e.a===n?e.p:e.p.slice().reverse();return Math.atan2(q[1][1]-q[0][1],q[1][0]-q[0][0])};
 const follow=(r,sg,max,cb)=>{let e=r.e,pts=sg>0?[[r.x,r.z],...e.p.slice(r.i)]:[[r.x,r.z],...e.p.slice(0,r.i).reverse()],n=sg>0?e.b:e.a,d=0;for(let h=0;h<6;h++){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=D(b[0]-a[0],b[1]-a[1]);for(let s=0;s<l;s+=1){if(cb(a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l,(b[0]-a[0])/l,(b[1]-a[1])/l,d+s,e))return true;if(d+s>max)return false}d+=l}
   const ia=Math.atan2(pts.at(-1)[1]-pts.at(-2)[1],pts.at(-1)[0]-pts.at(-2)[0]),nx=inc[n].filter(o=>o!==e).map(o=>[o,Math.cos(end(o,n)-ia)]).sort((a,b)=>b[1]-a[1])[0];if(!nx||nx[1]<.3)return false;e=nx[0];pts=e.a===n?e.p:e.p.slice().reverse();n=e.a===n?e.b:e.a}};
 st.crossings=0;st.crossSigns=0;const noSign=[],xs=[];
 for(const q of F.crossings){const r=roadAt(q.x,q.z,6);if(!r){noSign.push([q.id,'yol yoxdur']);continue}st.crossings++;
  let tracks=0;const hit=new Set();for(const s of[1,-1])follow(r,s,14,(x,z)=>{rails.forEach((l,i)=>{if(poly(x,z,l)<.8)hit.add(i)})});tracks=Math.max(1,hit.size);
  for(const s of[1,-1]){let ok=false;for(const[extraOff,mr]of[[1.1,5],[.7,5],[1.8,5],[2.6,5],[1.1,3],[.5,2.8],[1.8,2.8]]){ok=follow(r,s,32,(x,z,dx,dz,d,e)=>{if(d<mr)return;/* sürücü (-dx,-dz) istiqamətində gəlir, sağı = (dz,-dx) */const o=e.w/2+extraOff,X=x+dz*o,Z=z-dx*o;if(railD(X,Z)<mr||clear(X,Z,null,10)<.45||bDist(X,Z,5)<.5||hd(G,X,Z,5)<1.4||hd(FN,X,Z,3)<.15||wet(X,Z)||solid.some(o=>D(o[0]-X,o[1]-Z)<(mr===5&&o[3]||o[2])))return;const ob={t:'rxing',id:q.id+(s>0?'a':'b'),x:r2(X),z:r2(Z),a:r2(Math.atan2(dz,dx)),n:tracks,d:r2(d),src:'osm:'+q.id,conf:'approx'};push(ob);xs.push(ob);solid.push([X,Z,1.5]);return true});if(ok)break}ok?st.crossSigns++:noSign.push([q.id,s])}}
 if(noSign.length)st.noSign=noSign;
 // --- kənd dirəkləri (0.4 kV + küçə lampası): varlığı təxmindir. Küçə boyu bir tərəfdə, qovşaqdan keçərək
 for(const k of chunks.values()){k.l=[];for(const o of k.o||[])if(o.t==='drops')o.p=[]}
 const el=edges.filter(e=>VIL.has(e.h)&&!e.br&&e.len>3),inE=new Set(el),used=new Set(),pair=new Map();
 nodes.forEach((_,n)=>{const L=inc[n].filter(e=>inE.has(e)&&e.a!==e.b),c=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const v=-Math.cos(end(L[i],n)-end(L[j],n));if(v>.8)c.push([v+(L[i].h===L[j].h?.3:0),L[i],L[j]])}c.sort((a,b)=>b[0]-a[0]);const t=new Set();for(const[,a,b]of c)if(!t.has(a)&&!t.has(b)){t.add(a);t.add(b);pair.set(a.a+'|'+edges.indexOf(a)+'|'+n,b);pair.set(b.a+'|'+edges.indexOf(b)+'|'+n,a)}});
 const nxt=(e,n)=>pair.get(e.a+'|'+edges.indexOf(e)+'|'+n),runs=[];
 for(const e0 of el){if(used.has(e0))continue;used.add(e0);const go=n=>{const o=[];let e=e0;for(;;){const f=nxt(e,n);if(!f||used.has(f))return o;used.add(f);const fw=f.a===n;o.push([f,fw]);n=fw?f.b:f.a;e=f}};const A=go(e0.b),B=go(e0.a).map(([e,f])=>[e,!f]).reverse(),C=[...B,[e0,true],...A],pt=[];let s=0;for(const[e,f]of C){const q=f?e.p:e.p.slice().reverse();for(let i=0;i<q.length;i++){if(pt.length){const l=D(q[i][0]-pt.at(-1)[0],q[i][1]-pt.at(-1)[1]);if(l<.01){pt.at(-1)[3]=e;continue}s+=l}pt.push([q[i][0],q[i][1],s,e])}}if(s>24)runs.push({pt,len:s,r:Math.min(...C.map(([e])=>RANK[e.h]))})}
 runs.sort((a,b)=>a.r-b.r||b.len-a.len);
 const PH=new Hash(20),poles=[],nearP=(x,z,r)=>{let m=r,b=null;for(const p of PH.near(x,z,r)){const d=D(p[0]-x,p[1]-z);if(d<m){m=d;b=p}}return b},TR=new Hash(6);for(const k of chunks.values())for(const t of k.t)TR.add(t[0],t[1],t[0],t[1],t);
 const pos=(R,s,sd)=>{const P=R.pt;let i=1;while(i<P.length-1&&P[i][2]<s)i++;const a=P[i-1],b=P[i],l=b[2]-a[2]||1,t=(s-a[2])/l,dx=(b[0]-a[0])/l*sd,dz=(b[1]-a[1])/l*sd,e=b[3]&&a[3]!==b[3]&&t<.5?a[3]:b[3],off=e.w/2+(e.h==='primary'?2.3:e.h==='tertiary'?1.25:.62);return{x:a[0]+(b[0]-a[0])*t+dz*off,z:a[1]+(b[1]-a[1])*t-dx*off,a:Math.atan2(dz,dx),e,off}};
 const why={road:0,gate:0,building:0,rail:0,other:0,far:0},good=(q,w)=>{const{x,z}=q,no=k=>{if(w)why[k]++;return false};if(bDist(x,z,40,b=>b.kind==='house')>38)return no('far');if(clear(x,z,null,10)<.4)return no('road');if(hd(G,x,z,5)<1.5)return no('gate');if(bDist(x,z,4)<1)return no('building');if(railD(x,z)<5)return no('rail');if(shopR(x,z)||wet(x,z)||hd(FN,x,z,3)<.2||solid.some(o=>D(o[0]-x,o[1]-z)<o[2]+.5))return no('other');for(const t of TR.near(x,z,2))if(D(t[0]-x,t[1]-z)<.8)return no('other');return true};
 const free=(a,b)=>{const l=D(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/2.5);for(let i=1;i<n;i++)if(bDist(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,6)<.3)return false;return true};
 const lay=(R,sd,w)=>{const o=[];let s=Math.min(6,R.len/2),pv=null;while(s<R.len-2){let q=null,S=s;for(const d of[0,2,-2,4,-4,6,-6]){const t=s+d;if(t<1||t>R.len-1)continue;const c=pos(R,t,sd);if(good(c,w&&d===0)&&(!pv||free([pv.x,pv.z],[c.x,c.z])||Math.abs(d)===6)){q=c;S=t;break}}
   if(q){q.s=S;q.pv=pv&&D(pv.x-q.x,pv.z-q.z)<50&&free([pv.x,pv.z],[q.x,q.z])?pv:null;o.push(q);pv=q;s=S+E34}else s+=8}return o};
 let lamps=0;const gapR=[];
 for(const R of runs){const flip=()=>{R.pt=R.pt.slice().reverse().map(p=>[p[0],p[1],R.len-p[2],p[3]]);for(let i=R.pt.length-1;i>0;i--);};
  const a=R.pt[0],b=R.pt.at(-1);if(!nearP(a[0],a[1],40)&&nearP(b[0],b[1],40))flip();
  const A=lay(R,1),B=lay(R,-1),linked=o=>o.filter(q=>q.pv).length+o.length*.5,da=linked(A),db=linked(B),h=hs(Math.round(R.pt[0][0])+'_'+Math.round(R.pt[0][1]),51),sd=Math.abs(da-db)<1?(h<.5?1:-1):da>db?1:-1,O=lay(R,sd,1);let n=0;
  for(const q of O){const x=r2(q.x),z=r2(q.z);if(nearP(x,z,14)){q.drop=1;continue}let pv=q.pv&&!q.pv.drop?[q.pv.rx,q.pv.rz]:null;if(!pv){const m=nearP(x,z,42);if(m&&free([x,z],m))pv=m}
   q.rx=x;q.rz=z;const main=q.e.h==='primary'||q.e.h==='tertiary',l=main||n%2===0?1:0;n++;lamps+=l;const k=chunk(x,z);k.l.push([x,z,r2(q.a),l,pv?pv[0]:0,pv?pv[1]:0]);k.lc='est';if(pv)gapR.push(D(pv[0]-x,pv[1]-z))}
  for(const q of O)if(!q.drop){const p=[q.rx,q.rz];PH.add(p[0],p[1],p[0],p[1],p);poles.push(p)}}
 // --- evə xətt: ən yaxın dirəkdən divarın ən yaxın nöqtəsinə
 let nd=0;const dr=new Map();for(const q of c.B){if(q.kind!=='house'||!q.rec)continue;let b=null;const r=q.r;for(const p of PH.near(q.cx,q.cz,34))for(let i=0,j=r.length-1;i<r.length;j=i++){const A=r[j],B=r[i],l=(B[0]-A[0])**2+(B[1]-A[1])**2||1,t=Math.max(.08,Math.min(.92,((p[0]-A[0])*(B[0]-A[0])+(p[1]-A[1])*(B[1]-A[1]))/l)),x=A[0]+(B[0]-A[0])*t,z=A[1]+(B[1]-A[1])*t,d=D(x-p[0],z-p[1]);if(d<28&&(!b||d<b.d))b={d,x,z,p}}
  if(!b||b.d<1.5)continue;const n=Math.ceil(b.d/2);let ok=true;for(let i=1;i<n&&ok;i++){const t=i/n;if(bDist(b.p[0]+(b.x-b.p[0])*t,b.p[1]+(b.z-b.p[1])*t,4,o=>o!==q)<.2)ok=false}if(!ok)continue;const k=Math.floor(b.p[0]/c.CH)+'_'+Math.floor(b.p[1]/c.CH);let o=dr.get(k);if(!o)dr.set(k,o={t:'drops',id:'drops-'+k,x:b.p[0],z:b.p[1],p:[],src:'rule',conf:'est'});o.p.push(b.p[0],b.p[1],r2(b.x),r2(b.z),r2(Math.min(q.rec.h,6.4)-.15));nd++}
 for(const o of dr.values())push(o);
 // --- yoxlama: yekun dirəklər yolda/darvazada/binada deyil
 const bad={road:0,gate:0,building:0,rail:0};for(const[x,z]of poles){if(clear(x,z,null,10)<.16)bad.road++;if(hd(G,x,z,5)<1)bad.gate++;if(bDist(x,z,4)<.5)bad.building++;if(railD(x,z)<4)bad.rail++}
 gapR.sort((a,b)=>a-b);const pc=p=>r2(gapR[Math.floor(gapR.length*p)]||0);Object.assign(st,{poles:poles.length,lamps,wired:gapR.length,span:{p5:pc(.05),median:pc(.5),p95:pc(.95),max:pc(.9999)},drops:nd,rejected:why,bad});
 const tw=F.objects.concat(F.outer).filter(o=>o.t==='hvtower');st.towerConflicts=tw.filter(t=>bDist(t.x,t.z,8)<2||clear(t.x,t.z,null,8)<2).map(t=>t.id);
 return JSON.stringify(st)}
