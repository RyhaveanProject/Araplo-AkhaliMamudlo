// İctimai obyektlər: OSM/Overture nöqtələri + bina konturları -> assets/map/features/10-public.json
// node tools/build-chunks.mjs && node tools/make-public.mjs [osm_all.json] && node tools/build-chunks.mjs
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const D=path.join(path.dirname(fileURLToPath(import.meta.url)),'../assets/map/'),J=f=>JSON.parse(fs.readFileSync(f,'utf8')),m=J(D+'meta.json'),R=J(D+'roads.json');
const el=new Map(J(process.argv[2]||'/home/claude/work/data/osm_all.json').map(e=>[e.type[0]+e.id,e]));
const X=l=>(l-m.lon0)*m.kx,Z=l=>-(l-m.lat0)*m.ky,r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
const node=id=>{const e=el.get(id);if(!e)throw new Error('OSM yoxdur: '+id);return[X(e.lon??e.center.lon),Z(e.lat??e.center.lat)]},line=id=>el.get(id).geometry.map(c=>[X(c[0]),Z(c[1])]),ring=id=>line(id).slice(0,-1);
const B=new Map();for(const f of fs.readdirSync(D+'chunks'))for(const b of J(D+'chunks/'+f).b)B.set(b.key||Math.round(b.o[0]*2)/2+'_'+Math.round(b.o[1]*2)/2,b);
const sd=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return[Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),a[0]+dx*t,a[1]+dz*t]};
const road=(x,z)=>{let b=[1e9];for(const e of R.edges)if(R.cls[e.c]!=='path')for(let i=2;i<e.p.length;i+=2){const d=sd(x,z,[e.p[i-2],e.p[i-1]],[e.p[i],e.p[i+1]]);if(d[0]-e.w/2<b[0])b=[d[0]-e.w/2,d[1],d[2]]}return b};
const door=[],objects=[],buildings={},drop=[],FH={school:3.5,police:3.1,clinic:3.2,station:4.2,civic:3.3};
// bina: giriş = hədəfə (yol və ya verilmiş nöqtə) baxan ən uzun kənar; ft = at nöqtəsinin proyeksiyası, yoxdursa orta
const bld=(t,id,key,o)=>{const b=B.get(key);if(!b)throw new Error(id+': bina yoxdur '+key);const P=b.p,n=P.length/2,cx=b.o[0],cz=b.o[1],g=o.to||road(cx,cz).slice(1);let best=null;
 for(let i=0;i<n;i++){const j=(i+1)%n,ax=P[i*2],az=P[i*2+1],l=Math.hypot(P[j*2]-ax,P[j*2+1]-az),dx=(P[j*2]-ax)/l,dz=(P[j*2+1]-az)/l,mx=(ax+P[j*2])/2,mz=(az+P[j*2+1])/2,q=Math.hypot(g[0]-mx,g[1]-mz)||1,c=(dz*(g[0]-mx)-dx*(g[1]-mz))/q,s=l*Math.max(0,c+.15);if(l>4&&(!best||s>best.s))best={s,i,l,ax,az,dx,dz}}
 let ft=.5;if(o.at)ft=Math.max(.12,Math.min(.88,((o.at[0]-best.ax)*best.dx+(o.at[1]-best.az)*best.dz)/best.l));const ex=best.ax+best.dx*best.l*ft,ez=best.az+best.dz*best.l*ft;if(o.ap){let d=2;while(d<o.ap&&road(ex+best.dz*(d+1.7),ez-best.dx*(d+1.7))[0]>.4)d++;o.ap=d<3?0:d;door.push([[ex,ez],[ex+best.dz*12,ez-best.dx*12]])}
 const{to,at,n:lv=1,...rest}=o,h=r1(FH[t]*lv+.35),rc=o.rc||b.rc;
 objects.push({t,id,x:r1(cx),z:r1(cz),key,p:P,h,n:lv,w:0,r:b.r===3?2:b.r===4?0:b.r,rc,fe:best.i,ft:r2(ft),...rest});
 buildings[key]={k:'special',sp:t,h,n:lv,rc,r:objects.at(-1).r,conf:o.conf,...(o.az?{name:o.az}:{})}};
const osmName=id=>el.get(id.replace(/-.*/,'')).tags['name:ka'];
// ---- məktəblər
const MS='footprint Microsoft ML',SG='footprint Sentinel-2 (earlier misread as greenhouse)',ST='storeys est: Sentinel-2 winter shadow';
const school=(id,key,az,o)=>bld('school',id,key,{az,sg:[osmName(id)],sw:5.4,sh:.8,wc:'#e6d9b8',ap:9,conf:'approx',...o});
school('n1179613095','-1144_480.5','Araplı məktəbi',{at:node('n1179613095'),to:node('n1179613095'),n:2,src:'OSM node/1179613095; '+SG+'; '+ST+'; roof renewed 2019 (marneuli.gov.ge), metal assumed'});drop.push('-1141_494');
school('n1179615511','-2003.5_1439','Seyidqocalı məktəbi',{n:2,wc:'#e9e2d2',sw:5,ap:6,src:'OSM node/1179615511 inside building; '+MS+'; '+ST});
school('n1179616132','79_521','Yeni Mahmudlu məktəbi',{n:2,wc:'#dfd6c4',src:'OSM node/1179616132 inside building; '+MS+'; '+ST+' (weak)'});
school('n1179617668','-2310.5_-1397','Daştəpə məktəbi',{at:node('n1179617668'),n:2,wc:'#e4dccb',src:'OSM node/1179617668 inside building; '+SG+'; '+ST});drop.push('-2299_-1384');
const no2=ring('w744947506'),pS=node('w815950723');
school('w744947506','-3063.5_-1073','Şüləver 2 saylı məktəb',{to:pS,n:2,wc:'#dcd2bd',src:'OSM way/744947506 grounds; building OSM way/815950722; '+ST});
school('w744947506-b','-3023_-1073.5','Şüləver 2 saylı məktəb, 2-ci korpus',{to:pS,n:1,sg:undefined,ap:0,wc:'#dcd2bd',src:'inside OSM way/744947506 grounds; '+MS+'; use as school block inferred; '+ST});drop.push('-3056_-1059');
// Overture "შულავერის საჯარო სკოლა" nöqtəsinin yanındakı L bina OSM-də abandoned=yes: məktəb lövhəsi qoyulmur
bld('civic','w815950720','-3087_-1029.5',{ab:1,n:2,w:3,wc:'#a39c8e',sl:.28,conf:'approx',src:'OSM way/815950720 abandoned=yes; look and storeys inferred'});
bld('civic','w1428814367','-2942_-1193',{n:2,wc:'#ddd8cc',conf:'approx',src:'OSM way/1428814367 building=yes, use unknown; storeys est'});
// ---- digər binalar
bld('police','n1179611470','-2800_-909.5',{az:'Polis',n:2,wc:'#e8e6df',sg:['პოლიცია'],sb:'#1f3f7a',sf:'#ffffff',sw:2.4,ap:4,conf:'approx',src:'OSM node/1179611470 inside way/815950717; '+ST});
bld('police','n12420180411','-3227.5_-479',{az:'Polis',n:1,wc:'#eceae4',sg:['პოლიცია'],sb:'#1f3f7a',sf:'#ffffff',sw:2.4,ap:4,conf:'approx',src:'OSM node/12420180411 inside way/810676269'});
bld('clinic','n1179612420','-2963.5_-895.5',{az:'Xəstəxana',n:1,wc:'#e9ecea',sg:['საავადმყოფო'],sf:'#a3161d',sw:3.4,sh:.7,ap:5,conf:'approx',src:'OSM node/1179612420; largest building within 15 m, '+MS+'; alternative way/815950718 at 7 m'});
bld('clinic','n1179615120','-1962.5_-1109',{az:'Həkim məntəqəsi',n:1,to:node('n1179615120'),at:node('n1179615120'),wc:'#e6ebe6',sg:['ამბულატორია'],sf:'#a3161d',sw:3,sh:.7,ap:3,conf:'approx',src:'OSM node/1179615120 amenity=doctors; nearest building, 7 m, '+MS});
const pl=['w872716224','w872716225'].map(line),mid=[0,1].map(k=>(pl[0][0][k]+pl[0][1][k])/2);
bld('station','w872716223','-2821.5_-1097.5',{az:'Şüləver stansiyası',n:1,to:mid,wc:'#e3cf9f',sg:['შულავერი'],sw:3,sh:.75,ap:6,conf:'approx',src:'OSM way/872716223 building=train_station; name node/618739991; look inferred'});
// ---- perronlar: 20 m hissələr
pl.forEach((l,k)=>{const[a,b]=l,L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/20),c=Math.atan2(b[1]-a[1],b[0]-a[0]);for(let i=0;i<n;i++){const t=(i+.5)/n,end=[...(i?[]:[-1]),...(i===n-1?[1]:[])];objects.push({t:'platform',id:['w872716224','w872716225'][k]+'/'+i,x:r2(a[0]+(b[0]-a[0])*t),z:r2(a[1]+(b[1]-a[1])*t),a:Math.round(c*1e4)/1e4,l:r2(L/n),w:2.2,h:.5,...(end.length?{end}:{}),...(i===n>>1?{sg:['შულავერი']}:{}),conf:'approx',src:'OSM way; width and height inferred'})}});
// ---- abidə, bulaq, bayraq
const sq=(x,z,q)=>[x-q,z-q,x+q,z-q,x+q,z+q,x-q,z+q].map(r1);   // occ: hasar, ağac, dirək qoyulmayan sahə
const pt=(t,id,{q,...o})=>{const[x,z]=node(id),g=road(x,z);objects.push({t,id,x:r2(x),z:r2(z),a:r2(Math.atan2(g[2]-z,g[1]-x)),occ:sq(x,z,q),conf:'approx',src:'OSM node/'+id.slice(1)+'; look inferred',...o})};
pt('memorial','n1531273893',{az:'İkinci Dünya müharibəsi abidəsi',sg:['1941 – 1945'],q:4});
pt('fountain','n1179612692',{az:'İçməli su',q:1.2});
pt('flagpole','n13127827801',{az:'Gürcüstan bayrağı',h:20,a:.6,q:1.5});
school("w856943326",'-4137.5_1669','Aşağı Saralı məktəbi',{n:2,sg:["სკოლა"],src:'OSM way/856943326 building=school; name way/856943327; storeys and look inferred'});
// ---- meydançalar
for(const[id,sp,c]of[['w815950723','','#7d8a5c'],['w1428814368','basketball','#6f9a63'],['w1342429914','basketball','#818b6f']]){const P=ring(id),x=P.reduce((a,p)=>a+p[0],0)/4,z=P.reduce((a,p)=>a+p[1],0)/4;objects.push({t:'pitch',id,x:r2(x),z:r2(z),p:P.flatMap(p=>p.map(r2)),occ:P.flatMap(p=>p.map(r1)),sp,c,conf:'approx',src:'OSM way polygon; markings and goals inferred, colour from Sentinel-2'})}
// ---- 2 saylı məktəbin həyət hasarı: real poliqon; binaya, yola yaxın hissə və giriş buraxılır
{const S=[],g=road(...no2.reduce((a,p)=>[a[0]+p[0]/no2.length,a[1]+p[1]/no2.length],[0,0])),bs=[...B.values()].filter(b=>!drop.includes(b.key||Math.round(b.o[0]*2)/2+'_'+Math.round(b.o[1]*2)/2));let gate=null,gd=1e9;const seg=[];
 no2.forEach((a,i)=>{const b=no2[(i+1)%no2.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/5));for(let k=0;k<n;k++){const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],s=p(k/n),e=p((k+1)/n),c=p((k+.5)/n);let bad=road(...c)[0]<1||door.some(q=>[s,c,e].some(w=>sd(...w,...q)[0]<1.6));for(const q of bs){for(let j=0;j<q.p.length&&!bad;j+=2){const v=(j+2)%q.p.length;for(const w of[s,c,e])if(sd(...w,[q.p[j],q.p[j+1]],[q.p[v],q.p[v+1]])[0]<1)bad=true}}if(bad)continue;const d=road(...c)[0];if(d<gd){gd=d;gate=seg.length}seg.push([...s,...e])}});
 seg.splice(gate,1);for(const s of seg)S.push(...s.map(r2));objects.push({t:'pubfence',id:'w744947506-f',x:r1(no2.reduce((a,p)=>a+p[0],0)/no2.length),z:r1(no2.reduce((a,p)=>a+p[1],0)/no2.length),s:S,conf:'est',src:'line = OSM way/744947506 boundary; fence itself inferred'})}
fs.mkdirSync(D+'features',{recursive:true});fs.writeFileSync(D+'features/10-public.json',JSON.stringify({objects,buildings,drop}).replace(/\{"t"/g,'\n{"t"'));
console.log(objects.reduce((a,o)=>(a[o.t]=(a[o.t]||0)+1,a),{}),Object.keys(buildings).length,'bina',drop.length,'atılan');for(const o of objects)if(o.fe!==undefined)console.log(o.t,o.id,o.key,'n',o.n,'fe',o.fe,o.ft,'r',o.r,o.rc);
