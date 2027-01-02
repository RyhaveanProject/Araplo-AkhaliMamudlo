// Ətraf mühit: su və ağaclar (məlumat: tools/gen/11-env.py). Ağacların hamısı conf:"est": OSM-də ağac/bağ obyekti yoxdur,
// yer 10 m-lik Sentinel-2 siqnalından, növ isə bölgənin adi ağaclarından seçilib (real növ məlum deyil).
// d.t=[x,z,növ 0..2,miqyas(,növ 3..4)]  0 qoz/enliyarpaq 1 qovaq 2 meyvə 3 tut 4 söyüd/yulğun; 5-ci element yoxdursa növ = 3-cü
import fs from 'node:fs';import zlib from 'node:zlib';
const CAP=34800;                                         // namizədlərə mütənasib (v4: 40248 namizəd → 26500; v5 genişlənmə: 52852)
const F=c=>c.feats.find(f=>f.file==='11-water.json');
const h=(a,b,n)=>{let q=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(n,1442695041)|0;q=Math.imul(q^q>>>13,1274126177);q=Math.imul(q^q>>>15,2246822519);return((q^q>>>16)>>>0)/4294967296};
export function early(ctx){const f=F(ctx);if(!f)return'11-water.json yoxdur';const{water,wline,land}=ctx;
 const keep=water.filter(w=>w.k!=='river');water.length=0;water.push(...keep,...f.water.map(w=>({r:w.r,k:w.k,src:w.src,conf:w.conf})));
 const oth=wline.filter(w=>w.k==='river');wline.length=0;wline.push(...oth,...f.streams.map(s=>({l:s.l,k:s.k})));
 for(const l of f.land)if(!land.some(q=>q.k===l.k))l._n=1;for(const l of f.land)if(l._n)land.push({r:l.r,k:l.k});
 return{river:f.water.filter(w=>w.k==='river').length,pond:f.water.filter(w=>w.k!=='river').length,streams:f.streams.length,grass:f.land.length}}
export function late(ctx){const{chunks,chunk,clear,bDist,water,inPoly,rails,segDist,YH,TH,Hash,r1,r2,meta}=ctx;
 const b=zlib.gunzipSync(fs.readFileSync(new URL('./11-trees.bin',import.meta.url))),C=[];for(let i=0;i<b.length;i+=6)C.push([b.readInt16LE(i)/5,b.readInt16LE(i+2)/5,b[i+4]&7,b[i+4]>>3,b[i+5]/31]);
 const WB=water.map(w=>{const x=w.r.map(p=>p[0]),z=w.r.map(p=>p[1]);return[w.r,Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)]}),wet=(x,z)=>WB.some(w=>x>w[1]&&x<w[2]&&z>w[3]&&z<w[4]&&inPoly(x,z,w[0]));
 const RL=new Hash(25);for(const l of rails)for(let i=1;i<l.length;i++)RL.add(...l[i-1],...l[i],[l[i-1],l[i]]);
 const OB=new Hash(12);for(const c of chunks.values()){for(const o of c.o||[])OB.add(o.x,o.z,o.x,o.z,[o.x,o.z,o.r||Math.min(9,Math.max(o.l||0,o.w||0,2)/2+1.5)]);for(const l of c.l)OB.add(l[0],l[1],l[0],l[1],[l[0],l[1],1.1]);for(const s of c.s)OB.add(s[0],s[1],s[0],s[1],[s[0],s[1],3]);c.t=[]}
 // əvvəlki hook-ların nəticəsi: hasar, həyət yolu, talvar/bostan, vitrin qabağı, obyekt hasarları
 const SG=new Hash(12),addS=(a,b,r)=>SG.add(Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r,[a,b,r]),RC=ctx.out.clear||[];
 for(const c of chunks.values()){for(const y of c.f)for(let i=0;i<y.p.length;i+=5)addS([y.p[i],y.p[i+1]],[y.p[i+2],y.p[i+3]],y.p[i+4]===1||y.p[i+4]===3?1.6:.5);
  for(const[t,x,z,a,l,w]of c.y){const u=Math.cos(a),v=Math.sin(a),k=Math.max(0,l-w)/2;addS([x-u*k,z-v*k],[x+u*k,z+v*k],w/2*(t===3?1:1.25)+.55)}
  for(const o of c.o||[]){const q=o.t==='cemetery'?o.f:o.t==='pubfence'?o.s:null;if(q)for(let i=0;i<q.length;i+=4)addS([q[i],q[i+1]],[q[i+2],q[i+3]],.6);if(o.fe!==undefined&&o.p){const P=o.p,i=o.fe*2,j=(i+2)%P.length,l=Math.hypot(P[j]-P[i],P[j+1]-P[i+1])||1,dx=(P[j]-P[i])/l,dz=(P[j+1]-P[i+1])/l,X=P[i]+dx*l*(o.ft??.5),Z=P[i+1]+dz*l*(o.ft??.5);addS([X,Z],[X+dz*12,Z-dx*12],2.6)}if(o.gate)addS([o.gate[0],o.gate[1]],[o.gate[0],o.gate[1]],o.gate[3]+1.5)}}
 for(const g of ctx.out.yard?.gates||[])addS([g.x-g.nx*2,g.z-g.nz*2],[g.x+g.nx*3.6,g.z+g.nz*3.6],g.w/2+.3);
 const inR=(x,z)=>RC.some(r=>{const u=(x-r.x)*r.nz-(z-r.z)*r.nx,v=(x-r.x)*r.nx+(z-r.z)*r.nz;return Math.abs(u)<r.w+1&&v>r.d0-1&&v<r.d1+1});
 TH.m.clear();const free=(x,z,cl)=>{if(inR(x,z))return false;for(const s of SG.near(x,z,1))if(segDist(x,z,s[0],s[1])<s[2])return false;if(Math.abs(z)>=meta.halfZ||x<=-3240||x>=meta.halfX||clear(x,z,null,8)<1.9||bDist(x,z,5)<(cl===3?1.6:2.2)||wet(x,z))return false;
  for(const s of RL.near(x,z,5))if(segDist(x,z,s[0],s[1])<4.5)return false;for(const y of YH.near(x,z,5))if(Math.hypot(y[0]-x,y[1]-z)<y[2]+.9)return false;for(const o of OB.near(x,z,9))if(Math.hypot(o[0]-x,o[1]-z)<o[2])return false;
  for(const o of TH.near(x,z,5))if(Math.hypot(o[0]-x,o[1]-z)<4.2)return false;return true};
 const ok=[];let moved=0,lost=0;for(const[x0,z0,cl,wa,s]of C){let x=x0,z=z0,f=free(x,z,cl);
  if(!f&&cl!==2)for(const d of[1.5,3,4.5]){for(let k=0;k<8&&!f;k++){x=x0+Math.cos(k*.785)*d;z=z0+Math.sin(k*.785)*d;f=free(x,z,cl)}if(f){moved++;break}}
  if(!f){lost++;continue}TH.add(x,z,x,z,[x,z]);ok.push([x,z,cl,wa,s,(cl===2?9:cl===1?.18:0)+s+h(x*10,z*10,1)*.7])}
 let T=ok;if(ok.length>CAP){T=[...ok].sort((a,b)=>b[5]-a[5]).slice(0,CAP)}
 TH.m.clear();const st={namizəd:C.length,sürüşdü:moved,yersiz:lost,qaldı:T.length,sinif:[0,0,0,0,0],növ:[0,0,0,0,0]};
 for(const[x,z,cl,wa,s]of T){const q=h(x*10,z*10,2),sz=h(x*10,z*10,3),g=h(Math.floor(x/180),Math.floor(z/180),4);let sp,sc;
  const bd=cl===3?bDist(x,z,6):9;
  if(cl===2){sp=2;sc=1.15+sz*.15}
  else if(cl===3){sp=q<.5?2:q<.72?3:q<.93?0:1;if(bd<3.2&&sp!==1)sp=2;sc=[.72,.7,.8,.8][sp]+sz*.4}
  else if(cl===1){const po=g<.34?.72:g<.5?.3:.1,wi=wa?.45:s<.55?.45:.2;sp=q<po?1:q<po+(1-po)*wi?4:q<po+(1-po)*(wi+.35)?3:0;sc=[.8,.8,1,.85,.8][sp]+sz*.4;if(s<.5)sc*=.82}   // arx və yol boyu cərgə: hər 180 m-də üstün növ
  else{sp=wa?(q<.5?4:q<.72?1:q<.85?3:0):q<.55?0:q<.68?1:q<.84?3:4;sc=.9+sz*.45;if(s>.8)sc+=.12}
  if(sp===4&&clear(x,z,null,8)<3.8)sp=3;   // sallanan söyüd budağı yolun üstünə düşməsin
  const e=[r1(x),r1(z),sp===3?2:sp===4?0:sp,r2(sc)];if(sp>2)e.push(sp);const c=chunk(x,z);c.t.push(e);TH.add(x,z,x,z,[x,z]);st.sinif[cl]++;st.növ[sp]++}
 for(const c of chunks.values())if(c.t.length)c.tc='est';return st}
