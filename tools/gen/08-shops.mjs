// 08 mağazalar. 1) node tools/build-chunks.mjs  2) node tools/gen/08-shops.mjs [osm_all.json]  -> features/08-shops.json  3) node tools/build-chunks.mjs
// Modul kimi (build-chunks): late() vitrinlərin qabağını hasar, ağac və həyət obyektlərindən təmizləyir.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const DIR=path.join(path.dirname(fileURLToPath(import.meta.url)),'../../assets/map'),OUT=path.join(DIR,'features/08-shops.json');
// OSM node: id, lon, lat, növ, lövhə (ad varsa addır, yoxdursa ümumi söz), vitrin eni, ad
const SHOP='მაღაზია',HAIR='საპარიკმახერო';
const POI=[['12800010902',44.839708,41.3650609,'convenience','ორი ნაბიჯი',13,'Ori Nabiji'],['1179612753',44.850821,41.3469216,'convenience',SHOP,6],['1179614178',44.8612834,41.3536639,'convenience',SHOP,6],['4788060941',44.8608989,41.3541374,'hairdresser',HAIR,4.6],['1179615278',44.888506,41.3570501,'convenience',SHOP,7],['1179610973',44.8396545,41.3652309,'butcher','ხორცი',4.6],['1179611970',44.8401295,41.3662612,'fast_food','სწრაფი კვება',5.5],['1179612295',44.8403231,41.3667453,'convenience',SHOP,7],['1179615175',44.8395944,41.3675536,'convenience',SHOP,6],['1179615585',44.8463738,41.3690124,'convenience',SHOP,7],['1179617598',44.8398525,41.3653189,'convenience',SHOP,6],['4788060942',44.8403079,41.3657405,'bureau_de_change','ვალუტის გადაცვლა',4.4],['12420180421',44.8381156,41.3635971,'convenience',SHOP,12],['12800011001',44.8401739,41.3653909,'hairdresser',HAIR,4.6],['10910948033',44.8606781,41.3542567,'payment_terminal','საქართველოს ბანკი',1,'Bank of Georgia'],['1179610975',44.8920414,41.341008,'kiosk','კიოსკი',2.6]];
// oyun relyefindən (x<-3350) və hərəkət sərhədindən kənar, qoyulmur
const OUTSIDE={'1179612971':'pharmacy','1179613788':'convenience','7876361185':'chemist Urartu'};
const FUEL={id:'12420180412',way:'810676270',r:[[44.8372975,41.3631324],[44.8372199,41.3630014],[44.8372975,41.3629755],[44.8373751,41.3631065]],shop:[44.8371995,41.3628777],pole:[-3211,-452]};
const FACE={'4788060941':[0,1]};   // nöqtə binanın cənubunda, əsas yol tərəfdədir
const MAXD=15;   // nöqtə ilə bina arasında qəbul olunan ən böyük məsafə, m
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,sdp=(x,z,a,b,c,d)=>{const dx=c-a,dz=d-b,l=dx*dx+dz*dz;let t=l?((x-a)*dx+(z-b)*dz)/l:0;t=Math.max(0,Math.min(1,t));return[Math.hypot(x-a-dx*t,z-b-dz*t),a+dx*t,b+dz*t]};
const inP=(x,z,p)=>{let c=false;for(let i=0,n=p.length/2,j=n-1;i<n;j=i++)if((p[i*2+1]>z)!==(p[j*2+1]>z)&&x<(p[j*2]-p[i*2])*(z-p[i*2+1])/(p[j*2+1]-p[i*2+1])+p[i*2])c=!c;return c};
const dP=(x,z,p)=>{if(inP(x,z,p))return 0;let m=1e9;for(let i=0,n=p.length/2,j=n-1;i<n;j=i++)m=Math.min(m,sdp(x,z,p[j*2],p[j*2+1],p[i*2],p[i*2+1])[0]);return m};
function generate(osm){const J=f=>JSON.parse(fs.readFileSync(f,'utf8')),m=J(path.join(DIR,'meta.json')),R=J(path.join(DIR,'roads.json')),B=[];for(const f of fs.readdirSync(path.join(DIR,'chunks')))B.push(...J(path.join(DIR,'chunks',f)).b);
 const px=l=>(l-m.lon0)*m.kx,pz=l=>-(l-m.lat0)*m.ky,key=b=>b.key||Math.round(b.o[0]*2)/2+'_'+Math.round(b.o[1]*2)/2;
 if(osm){const known=new Set([...POI.map(p=>p[0]),...Object.keys(OUTSIDE),FUEL.id]);for(const o of J(osm)){const t=o.tags||{};if((t.shop||/^(fuel|pharmacy|fast_food|cafe|restaurant|bar|bank|atm|bureau_de_change|payment_terminal|marketplace|car_wash|vending_machine)$/.test(t.amenity||''))&&!known.has(String(o.id)))console.warn('siyahıda yoxdur:',o.id,t)}}
 const road=(x,z)=>{let b=[1e9];for(const e of R.edges){const c=R.cls[e.c];if(c==='path'||c==='track')continue;for(let i=2;i<e.p.length;i+=2){const d=sdp(x,z,e.p[i-2],e.p[i-1],e.p[i],e.p[i+1]);if(d[0]<b[0])b=[...d,e.w]}}return b};
 // küçəyə baxan divar: yola yaxın, yola üzü dönük, nöqtəyə yaxın, qabağı açıq
 const wall=(b,x,z,w,fc)=>{const p=b.p,n=p.length/2;let A=0;for(let i=0,j=n-1;i<n;j=i++)A+=p[j*2]*p[i*2+1]-p[i*2]*p[j*2+1];const s=A>0?1:-1;let best=null;for(let i=0;i<n;i++){const j=(i+1)%n,a=[p[i*2],p[i*2+1]],c=[p[j*2],p[j*2+1]],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<Math.min(3,w))continue;const nx=(c[1]-a[1])/l*s,nz=-(c[0]-a[0])/l*s,mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2,r=road(mx,mz),dot=((r[1]-mx)*nx+(r[2]-mz)*nz)/(r[0]||1);
   let blk=0;for(const d of[1.5,3])for(const o of B)if(o!==b&&Math.abs(o.o[0]-mx)<40&&Math.abs(o.o[1]-mz)<40&&inP(mx+nx*d,mz+nz*d,o.p))blk=25;
   const sc=r[0]-dot*12+sdp(x,z,...a,...c)[0]*2.5+blk+(l<w?(w-l)*2:0)-(fc?30*(nx*fc[0]+nz*fc[1]):0);if(!best||sc<best.sc)best={sc,a,c,l,nx,nz,road:r[0]-r[3]/2,dot}}return best};
 const objects=[],buildings={},used=[],rep=[];
 const place=(id,x,z,kind,sign,w,name,b,dist)=>{const W=wall(b,x,z,Math.min(w,3),FACE[id]),ww=Math.min(w,W.l-.5),dx=(W.c[0]-W.a[0])/W.l,dz=(W.c[1]-W.a[1])/W.l;let u=(x-W.a[0])*dx+(z-W.a[1])*dz;const lo=ww/2+.25,hi=W.l-ww/2-.25,cl=v=>Math.max(lo,Math.min(hi,v));u=cl(u);
   const k=key(b),clash=v=>used.find(q=>q.k===k&&q.nx===W.nx&&q.nz===W.nz&&Math.abs(q.u-v)<(q.w+ww)/2+.3);let c=clash(u);if(c){const t=[c.u-(c.w+ww)/2-.35,c.u+(c.w+ww)/2+.35].filter(v=>v>=lo-.01&&v<=hi+.01&&!clash(v)).sort((a,b)=>Math.abs(a-u)-Math.abs(b-u));if(t.length)u=t[0];else console.warn('yer çatmır:',id)}
   const Q={k,u,w:ww,nx:W.nx,nz:W.nz,l:W.l,o:null};used.push(Q);const t=kind==='payment_terminal'?'terminal':'shopfront';
   objects.push({t,id:'osm-n'+id,x:r2(W.a[0]+dx*u),z:r2(W.a[1]+dz*u),a:Math.round(Math.atan2(W.nz,W.nx)*1e4)/1e4,w:r1(ww),kind,sign:[sign],...(name?{name:sign}:{}),src:'osm node '+id,conf:'approx',sc:name?'real':'approx',key:k,rd:r1(W.road),d:r2(Math.max(.35,Math.min(1.05,W.road-.35))),p:b.p});Q.o=objects[objects.length-1];Q.s=(W.a[0]*-W.nz+W.a[1]*W.nx)>(W.c[0]*-W.nz+W.c[1]*W.nx)?1:-1;
   if(t==='shopfront'){const o=buildings[k]||{use:'shop',t:0,conf:dist===0?'real':'approx'};if(name)o.name=sign;if(b.o[2]*b.o[3]<62||b.o[2]/b.o[3]>3.4){o.k='house';o.n=1;o.h=3.5}buildings[k]=o}
   rep.push([id,kind,t,'bina',k,'məsafə',r1(dist),'yol',r1(W.road),'dot',r2(W.dot),'en',r1(ww)].join(' '))};
 for(const[id,lon,lat,kind,sign,w,name]of POI){const x=px(lon),z=pz(lat);
  if(kind!=='kiosk'){let b=null,bd=MAXD;for(const q of B){if(q.k==='gh'||q.o[2]*q.o[3]<20)continue;const d=dP(x,z,q.p);if(d<bd){bd=d;b=q}}if(b){place(id,x,z,kind,sign,w,name,b,bd);continue}}
  // binasız: nöqtədə müstəqil model, üzü ən yaxın yola
  const r=road(x,z),d=r[0]||1,nx=(r[1]-x)/d,nz=(r[2]-z)/d;let X=x,Z=z;const k=kind==='kiosk',need=r[3]/2+3.2,c=k?0:2.3;/* ön üz = mərkəz + c */X+=nx*c;Z+=nz*c;const back=need-(d-c);if(back>0){X-=nx*back;Z-=nz*back}
  objects.push({t:k?'kiosk':'shopbox',id:'osm-n'+id,x:r2(X),z:r2(Z),a:Math.round(Math.atan2(nz,nx)*1e4)/1e4,w:k?2.6:6,kind,sign:[sign],src:'osm node '+id,conf:'approx',sc:'approx',rd:r1(d-c+Math.max(0,back)-r[3]/2)});
  rep.push([id,kind,k?'kiosk':'shopbox','binasız; yerdəyişmə',r1(Math.max(0,back)),'yol',r1(d)].join(' '))}
 // yanacaqdoldurma: örtük konturu OSM way, mağaza yanındakı kontur
 {const q=FUEL.r.map(c=>[px(c[0]),pz(c[1])]),e=[0,1].map(i=>[q[i+1][0]-q[i][0],q[i+1][1]-q[i][1]]),l=e.map(v=>Math.hypot(...v)),i=l[0]>l[1]?0:1,x=q.reduce((s,c)=>s+c[0],0)/4,z=q.reduce((s,c)=>s+c[1],0)/4,a=Math.atan2(e[i][1],e[i][0])+Math.PI/2;
  const r=road(...FUEL.pole);// dirəyin üzü yol boyu hərəkət edənlərə
  const ra=Math.atan2(r[2]-FUEL.pole[1],r[1]-FUEL.pole[0])+Math.PI/2;
  const src='osm node '+FUEL.id+' + way '+FUEL.way;
  objects.push({t:'fuel',id:'osm-n'+FUEL.id,x:r2(x),z:r2(z),a:r2(a),l:r1(l[i]),w:r1(l[1-i]),pumps:[-3,3],name:'სოკარი',sign:['სოკარი'],src,conf:'approx',sc:'real'},{t:'pricepole',id:'osm-n'+FUEL.id+'-pole',x:FUEL.pole[0],z:FUEL.pole[1],a:r2(ra),sign:['სოკარი','საწვავი','24/7'],src,conf:'approx',sc:'real'});
  const sx=px(FUEL.shop[0]),sz=pz(FUEL.shop[1]);let b=null,bd=8;for(const q of B){if(q.k==='gh')continue;const d=dP(sx,sz,q.p);if(d<bd&&Math.hypot(q.o[0]-x,q.o[1]-z)>6){bd=d;b=q}}
  if(b){const L=objects.length;place(FUEL.id+'-shop',x,z,'fuel_shop',SHOP,8,null,b,bd);objects[L].src=src}else console.warn('yanacaqdoldurma mağazası: kontur yoxdur')}
 // panelin eni: pəncərə bölgüsü (house.js, 3.2 m) yarımçıq qalmasın, qonşu vitrinə keçməsin
 for(const q of used)if(q.o.t==='shopfront'){const n=Math.max(1,Math.round(q.l/3.2)),b=q.l/n,nb=used.filter(v=>v!==q&&v.k===q.k&&v.nx===q.nx&&v.nz===q.nz&&v.o.t==='shopfront');let a=Math.max(0,Math.floor((q.u-q.w/2)/b+.02)*b),c=Math.min(q.l,Math.ceil((q.u+q.w/2)/b-.02)*b);for(const v of nb)if(v.u<q.u)a=Math.max(a,(v.u+v.w/2+q.u-q.w/2)/2);else c=Math.min(c,(v.u-v.w/2+q.u+q.w/2)/2);q.o.e=q.s>0?[r2(a-q.u),r2(c-q.u)]:[r2(q.u-c),r2(q.u-a)]}
 const canopy=(()=>{const q=FUEL.r.map(c=>[px(c[0]),pz(c[1])]),x=q.reduce((s,c)=>s+c[0],0)/4,z=q.reduce((s,c)=>s+c[1],0)/4;const b=B.find(b=>Math.hypot(b.o[0]-x,b.o[1]-z)<3);return b?key(b):PREV()})();
 function PREV(){try{return J(OUT).drop?.[0]}catch{}}
 fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,JSON.stringify({generator:'tools/gen/08-shops.mjs',objects,buildings,drop:canopy?[canopy]:[]},null,1)+'\n');console.log(rep.join('\n'));console.log({objects:objects.length,buildings:Object.keys(buildings).length,drop:canopy,outside:Object.keys(OUTSIDE).length})}
// vitrinin qabağı: [mərkəz x,z, normal, yarım en, dərinlik]
const rects=o=>{const nx=Math.cos(o.a),nz=Math.sin(o.a),R=(w,d0,d1)=>({x:o.x,z:o.z,nx,nz,w,d0,d1});if(o.t==='fuel')return[R(24,-27,27)];if(o.t==='pricepole')return[R(2,-2,2)];const d=Math.max(2,o.rd+1),h=o.w/2;
 const out=o.t==='terminal'?[R(1.2,-.1,Math.min(d,12))]:d<=16?[R(h+1,-.1,d)]:[R(h+1,-.1,5),R(2.2,-.1,Math.min(d,50))];if(o.t==='shopbox')out.push(R(h+1,-6,0));if(o.t==='kiosk')out.push(R(2.3,-2.3,3));return out};
export function late(ctx){const ob=ctx.feats.filter(f=>f.file==='08-shops.json').flatMap(f=>f.objects||[]);let cut=0,tr=0,yd=0;ctx.out.clear=ob.flatMap(rects);   // 11 və 12 bu sahələrə ağac və dirək qoymur
 for(const o of ob)for(const r of rects(o)){const loc=(x,z)=>[(x-r.x)*r.nz-(z-r.z)*r.nx,(x-r.x)*r.nx+(z-r.z)*r.nz],ins=(x,z,m=0)=>{const[u,v]=loc(x,z);return Math.abs(u)<r.w+m&&v>r.d0-m&&v<r.d1+m};
  for(const c of ctx.chunks.values()){tr+=c.t.length;c.t=c.t.filter(t=>!ins(t[0],t[1],t[2]===2?1:1.6));tr-=c.t.length;if(c.y){yd+=c.y.length;c.y=c.y.filter(y=>{for(let i=-2;i<=2;i++)for(const k of[-.5,0,.5])if(ins(y[1]+Math.cos(y[3])*y[4]*i/4-Math.sin(y[3])*y[5]*k,y[2]+Math.sin(y[3])*y[4]*i/4+Math.cos(y[3])*y[5]*k))return false;return true});yd-=c.y.length}
   for(const y of c.f){const p=[];for(let i=0;i<y.p.length;i+=5){const[ax,az,bx,bz,g]=y.p.slice(i,i+5),A=loc(ax,az),C=loc(bx,bz);let t0=0,t1=1,hit=true;for(const[a,d,lo,hi]of[[A[0],C[0]-A[0],-r.w,r.w],[A[1],C[1]-A[1],r.d0,r.d1]]){if(Math.abs(d)<1e-9){if(a<=lo||a>=hi)hit=false;continue}let p0=(lo-a)/d,p1=(hi-a)/d;if(p0>p1)[p0,p1]=[p1,p0];t0=Math.max(t0,p0);t1=Math.min(t1,p1)}
     if(!hit||t0>=t1){p.push(ax,az,bx,bz,g);continue}cut++;if(g===1)continue;const l=Math.hypot(bx-ax,bz-az),P=t=>[r2(ax+(bx-ax)*t),r2(az+(bz-az)*t)];if(t0*l>.5)p.push(ax,az,...P(t0),g);if((1-t1)*l>.5)p.push(...P(t1),bx,bz,g)}y.p=p}}}
 return{fenceCut:cut,trees:tr,yard:yd}}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))generate(process.argv[2]);
