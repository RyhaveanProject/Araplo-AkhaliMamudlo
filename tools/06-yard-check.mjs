// Hasar/darvaza yoxlaması (agent 06): node tools/06-yard-check.mjs [--list]   Yalnız çıxış fayllarını oxuyur (chunks/*.json, roads.json), generatordan asılı deyil.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const D=path.join(path.dirname(fileURLToPath(import.meta.url)),'../assets/map'),R=JSON.parse(fs.readFileSync(D+'/roads.json')),LIST=process.argv.includes('--list');
const C=fs.readdirSync(D+'/chunks').map(f=>JSON.parse(fs.readFileSync(D+'/chunks/'+f)));
const ST=new Set(['residential','living_street','tertiary','unclassified','primary','unknown','service','track','trunk']);
const sd=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;let t=l?((x-a[0])*dx+(z-a[1])*dz)/l:0;t=t<0?0:t>1?1:t;return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
const X=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
const ss=(a,b,c,d)=>X(a,b,c,d)?0:Math.min(sd(...a,c,d),sd(...b,c,d),sd(...c,a,b),sd(...d,a,b));
const inP=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const pairs=a=>{const o=[];for(let i=0;i<a.length;i+=2)o.push([a[i],a[i+1]]);return o};
class H{constructor(s=25){this.s=s;this.m=new Map()}add(a,b,o){for(let i=Math.floor(Math.min(a[0],b[0])/this.s);i<=Math.floor(Math.max(a[0],b[0])/this.s);i++)for(let j=Math.floor(Math.min(a[1],b[1])/this.s);j<=Math.floor(Math.max(a[1],b[1])/this.s);j++){const k=i+','+j;this.m.has(k)||this.m.set(k,[]);this.m.get(k).push(o)}}
 near(a,b,r){const s=new Set();for(let i=Math.floor((Math.min(a[0],b[0])-r)/this.s);i<=Math.floor((Math.max(a[0],b[0])+r)/this.s);i++)for(let j=Math.floor((Math.min(a[1],b[1])-r)/this.s);j<=Math.floor((Math.max(a[1],b[1])+r)/this.s);j++)for(const o of this.m.get(i+','+j)||[])s.add(o);return s}}
// yollar + küçə qrupları
const E=R.edges.map((e,i)=>({...e,i,h:R.cls[e.c],P:pairs(e.p)})),rh=new H();for(const e of E)for(let i=1;i<e.P.length;i++)rh.add(e.P[i-1],e.P[i],{a:e.P[i-1],b:e.P[i],e});
const g=E.map((_,i)=>i),fd=i=>{while(g[i]!==i)i=g[i];return i},at=R.nodes.map(()=>[]);for(const e of E)if(ST.has(e.h)){const n=e.P.length,d=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};at[e.a].push([e.i,d(e.P[0],e.P[1])]);at[e.b].push([e.i,d(e.P[n-1],e.P[n-2])])}
for(const l of at){const q=[];for(let i=0;i<l.length;i++)for(let j=0;j<i;j++)q.push([l[i][1][0]*l[j][1][0]+l[i][1][1]*l[j][1][1],l[i][0],l[j][0]]);const u=new Set();for(const[c,i,j]of q.sort((a,b)=>a[0]-b[0]))if(c<-.8&&!u.has(i)&&!u.has(j)){u.add(i);u.add(j);g[fd(i)]=fd(j)}}
const B=new Map(),bh=new H(),th=new H(),F=[],fh=new H(),Y=[];
for(const c of C){for(const b of c.b){const r=pairs(b.p),big=Math.abs(r.reduce((a,v,i)=>{const w=r[(i+1)%r.length];return a+v[0]*w[1]-w[0]*v[1]},0)/2)>=450,k=b.key||Math.round(b.o[0]*2)/2+'_'+Math.round(b.o[1]*2)/2,q={b,r,k,big};B.set(k,q);const xs=r.map(v=>v[0]),zs=r.map(v=>v[1]);bh.add([Math.min(...xs),Math.min(...zs)],[Math.max(...xs),Math.max(...zs)],q)}
 for(const t of c.t)th.add([t[0],t[1]],[t[0],t[1]],{x:t[0],z:t[1],w:'ağac'});for(const t of c.l)th.add([t[0],t[1]],[t[0],t[1]],{x:t[0],z:t[1],w:'dirək'});Y.push(...c.y);for(const y of c.f)for(let i=0;i<y.p.length;i+=5){const s={y,a:[y.p[i],y.p[i+1]],b:[y.p[i+2],y.p[i+3]],g:y.p[i+4]};F.push(s);fh.add(s.a,s.b,s)}}
const o={segments:F.length,km:+(F.reduce((a,s)=>a+Math.hypot(s.a[0]-s.b[0],s.a[1]-s.b[1]),0)/1000).toFixed(1),yards:new Set(F.map(s=>s.y.k)).size,notEst:F.filter(s=>s.y.conf!=='est').length,gates:0,wickets:0,facingNearest:0,facingPct:0,multiGate:0,fenceRoad:0,fenceRoadEdge:0,fenceRailNear:0,fenceBuilding:0,fenceFence:0,deadEnd:0,nonResidential:0,gateBlocked:0,gateNoDepth:0,treeInFence:0,driveBuilding:0,driveFence:0,housesNear25:0,housesNear25NoGate:0,noGateOpenFront:0},bad={};
const note=(k,p)=>{o[k]++;(bad[k]||=[]).push(p.map(v=>Math.round(v)))};
const near=q=>{let m=1e9,e=null;const c=[q.b.o[0],q.b.o[1]];for(const s of rh.near(c,c,60)){if(!ST.has(s.e.h))continue;for(const v of q.r){const d=sd(...v,s.a,s.b);if(d<m){m=d;e=s.e}}}return[e,m]};
const per=new Map();for(const s of F){const M=[(s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2],q=B.get(s.y.k);
 if(!q||q.b.k!=='house'||q.b.use)note('nonResidential',M);
 let rx=0,rd=9;for(const r of rh.near(s.a,s.b,8)){if(r.e.h==='path')continue;if(X(s.a,s.b,r.a,r.b))rx=1;rd=Math.min(rd,ss(s.a,s.b,r.a,r.b)-r.e.w/2)}if(rx)note('fenceRoad',M);if(rd<.3)note('fenceRoadEdge',M);
 for(const l of R.rails)for(let i=2;i<l.length;i+=2)if(ss(s.a,s.b,[l[i-2],l[i-1]],[l[i],l[i+1]])<3){note('fenceRailNear',M);i=1e9}
 for(const u of bh.near(s.a,s.b,1)){let h=inP(...s.a,u.r)||inP(...s.b,u.r);for(let i=0,j=u.r.length-1;!h&&i<u.r.length;j=i++)h=X(s.a,s.b,u.r[j],u.r[i]);if(h){note('fenceBuilding',M);break}}
 for(const t of fh.near(s.a,s.b,1))if(t!==s&&X(s.a,s.b,t.a,t.b)){const e=.06,nr=Math.min(sd(...s.a,t.a,t.b),sd(...s.b,t.a,t.b),sd(...t.a,s.a,s.b),sd(...t.b,s.a,s.b));if(nr>e)note('fenceFence',M)}
 for(const t of th.near(s.a,s.b,1))if(t.w==='ağac'&&sd(t.x,t.z,s.a,s.b)<.25)note('treeInFence',M);
 if(s.g===3)o.wickets++;if(s.g!==1)continue;o.gates++;per.set(s.y.k,(per.get(s.y.k)||0)+1);if(!q)continue;
 const L=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]);let gs=null,gd=1e9;for(const r of rh.near(M,M,16)){if(!ST.has(r.e.h))continue;const d=sd(...M,r.a,r.b)-r.e.w/2;if(d<gd){gd=d;gs=r}}const[ne,nd]=near(q);if(!gs){note('gateNoDepth',M);continue}
 const rl=Math.hypot(gs.b[0]-gs.a[0],gs.b[1]-gs.a[1])||1,par=Math.abs((s.b[0]-s.a[0])*(gs.b[0]-gs.a[0])+(s.b[1]-s.a[1])*(gs.b[1]-gs.a[1]))/L/rl;let me=1e9;for(const r of rh.near(q.r[0],q.r[0],60))if(r.e.i===gs.e.i)for(const v of q.r)me=Math.min(me,sd(...v,r.a,r.b));
 if(par>.8&&(fd(gs.e.i)===fd(ne.i)||me<=nd+.5))o.facingNearest++;else(bad.notNearest||=[]).push(M.map(Math.round));
 let n=[(s.b[1]-s.a[1])/L,-(s.b[0]-s.a[0])/L];const nr=[...rh.near(M,M,16)].filter(r=>r===gs)[0],T=Math.max(0,Math.min(1,((M[0]-nr.a[0])*(nr.b[0]-nr.a[0])+(M[1]-nr.a[1])*(nr.b[1]-nr.a[1]))/rl/rl)),pr=[nr.a[0]+(nr.b[0]-nr.a[0])*T,nr.a[1]+(nr.b[1]-nr.a[1])*T];if((pr[0]-M[0])*n[0]+(pr[1]-M[1])*n[1]>0)n=[-n[0],-n[1]];
 let bl=0;for(const t of th.near(M,M,5)){const u=((t.x-M[0])*(s.b[0]-s.a[0])+(t.z-M[1])*(s.b[1]-s.a[1]))/L,v=(t.x-M[0])*n[0]+(t.z-M[1])*n[1];if(Math.abs(u)<L/2&&v>-2&&v<3.5)bl=1}if(bl)note('gateBlocked',M);
 const In=[M[0]+n[0]*2.5,M[1]+n[1]*2.5],A=[M[0]+n[0]*.1,M[1]+n[1]*.1];for(const u of bh.near(A,In,1)){let h=inP(...In,u.r);for(let i=0,j=u.r.length-1;!h&&i<u.r.length;j=i++)h=X(A,In,u.r[j],u.r[i]);if(h){note('gateNoDepth',M);break}}}
for(const[k,n]of per)if(n>1)o.multiGate++;
// dalan küçələrin ucu
const deg=R.nodes.map(()=>0);for(const e of E){deg[e.a]++;deg[e.b]++}for(const e of E)if(ST.has(e.h))for(const[n,i,j]of[[e.a,0,1],[e.b,e.P.length-1,e.P.length-2]])if(deg[n]===1){const a=e.P[i],b=e.P[j],l=Math.hypot(a[0]-b[0],a[1]-b[1])||1,c=[a[0]+(a[0]-b[0])/l*3,a[1]+(a[1]-b[1])/l*3];for(const s of fh.near(a,c,1))if(X(a,c,s.a,s.b)){note('deadEnd',a);break}}
for(const[t,x,z,a,l]of Y)if(t===3){const c=Math.cos(a)*l/2,s=Math.sin(a)*l/2,A=[x-c,z-s],Z=[x+c,z+s];for(const u of bh.near(A,Z,1)){let h=0;for(let i=0,j=u.r.length-1;!h&&i<u.r.length;j=i++)h=X(A,Z,u.r[j],u.r[i]);if(h){note('driveBuilding',[x,z]);break}}for(const f of fh.near(A,Z,1))if(f.g!==1&&X(A,Z,f.a,f.b)){note('driveFence',[x,z]);break}}
for(const q of B.values())if(q.b.k==='house'&&!q.b.use&&!q.big){const[e,d]=near(q);if(e&&d-e.w/2<25){o.housesNear25++;if(!per.has(q.k)){o.housesNear25NoGate++;const c=[q.b.o[0],q.b.o[1]];(bad.noGate||=[]).push(c.map(Math.round));let b=1e9,T=null;for(const s of rh.near(c,c,60))if(s.e===e){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=Math.max(0,Math.min(1,((c[0]-s.a[0])*dx+(c[1]-s.a[1])*dz)/(dx*dx+dz*dz||1))),z=[s.a[0]+dx*t,s.a[1]+dz*t],w=Math.hypot(z[0]-c[0],z[1]-c[1]);if(w<b){b=w;T=z}}let k=0;for(const u of bh.near(c,T,1))if(u!==q)for(let i=0,j=u.r.length-1;i<u.r.length;j=i++)if(X(c,T,u.r[j],u.r[i]))k=1;if(!k)note('noGateOpenFront',c)}}}
o.facingPct=+(o.facingNearest/o.gates*100).toFixed(1);console.log(JSON.stringify(o,null,1));if(LIST)for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,+process.env.N||12)));
process.exitCode=o.fenceRoad||o.fenceBuilding||o.multiGate?1:0;
