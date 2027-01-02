// js/surface.js vahid testi: node tools/surface-test.mjs (spektr, diapazon, kəsilməzlik, yaş/qar, çuxur, sürət)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),LS={};globalThis.localStorage={getItem:k=>LS[k]??null,setItem:(k,v)=>LS[k]=v};
globalThis.fetch=async u=>{const b=fs.readFileSync(path.join(R,u));return{ok:true,json:async()=>JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}};
const{loadMap,M,ground}=await import('../js/map.js'),S=await import('../js/surface.js'),{E}=await import('../js/envstate.js');await loadMap();await S.loadPotholes();
let bad=0;const ok=(n,c,v='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,v)};
const mk=()=>({}),sa=(x,z)=>{const g=ground(x,z);return S.surfaceAt(x,z,g,mk())};
ok('potholes.json boşdur',S.listPotholes().length===0);
// --- spektr: ISO 8608, 0.1–1.5 dövr/m, oktava zolaqları
{const N=2048,dx=.1,bands=[[.1,.2],[.2,.4],[.4,.8],[.8,1.5]],P=new Float64Array(N/2);let T=0;for(let t=0;t<48;t++){const a=t*.41,x0=t*213-4000,z0=t*97-2000,y=[];for(let i=0;i<N;i++)y.push(S.roughH(x0+Math.cos(a)*i*dx,z0+Math.sin(a)*i*dx,{ra:1}));
  const m=y.reduce((a,b)=>a+b)/N;for(let k=1;k<N/2;k++){if(k/(N*dx)<.1||k/(N*dx)>1.5)continue;let c=0,s=0;const w=2*Math.PI*k/N;for(let i=0;i<N;i++){const h=(y[i]-m)*(1-Math.cos(2*Math.PI*i/N));c+=h*Math.cos(w*i);s+=h*Math.sin(w*i)}P[k]+=2*(c*c+s*s)*dx/(N*1.5)}T++}
 const q=bands.map(([a,b])=>{let s=0;for(let k=1;k<N/2;k++){const n=k/(N*dx);if(n>=a&&n<b)s+=P[k]/T/(N*dx)}return s/(1/a-1/b)});console.log('     zolaq enerjisi / ISO hədəfi',q.map(v=>v.toFixed(2)).join(' '));ok('spektr hədəfin 0.5–2 misli (sinif daxili)',q.slice(0,3).every(v=>v>.5&&v<2))}
// --- bütün kənarlar: diapazon, konf
const cnt={},pts=[];for(const e of M.edges){const i=e.p.length/2>>1,x=(e.p[i*2]+e.p[i*2-2])/2,z=(e.p[i*2+1]+e.p[i*2-1])/2;pts.push([x,z,e]);const o=sa(x,z),k=o.kind+'/'+o.group;cnt[k]=(cnt[k]||0)+1;if(!(o.mu>.1&&o.mu<=1&&o.roll>0&&o.roll<.15&&Number.isFinite(o.ra)))ok('diapazon '+e.i,false,JSON.stringify(o))}
console.log('     kənarlar',JSON.stringify(cnt));
// --- kəsilməzlik: yola köndələn və düyünlərdən keçən xətlər, 5 mm addım
{const sl={};let mj=0;const run=(x,z,a,l)=>{let p=null;for(let d=-l;d<l;d+=.005){const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d,o=sa(X,Z),h=S.roughH(X,Z,o);if(p!==null){const j=Math.abs(h-p[0]);sl[o.kind]=Math.max(sl[o.kind]||0,j/.005);mj=Math.max(mj,Math.abs(o.mu-p[1]))}p=[h,o.mu]}};
 for(let i=0;i<pts.length;i+=9)run(pts[i][0],pts[i][1],i,8);for(let i=0;i<M.nodes.length;i+=11)run(...M.nodes[i],i*.7,6);
 console.log('     maks. yamac',Object.entries(sl).map(([k,v])=>k+' '+v.toFixed(3)).join(', '),'| mu addımı',mj.toFixed(4));ok('hündürlük kəsilməzdir (yamac<0.35)',Object.values(sl).every(v=>v<.35));ok('mu kəsilməzdir (5 mm-də <0.02)',mj<.02)}
ok('determinist',S.roughH(12.3,45.6,2)===S.roughH(12.3,45.6,2));
// --- hava
const tr=pts.find(p=>M.cls[p[2].c]==='trunk'),dry=sa(tr[0],tr[1]);E.wet=1;const wet=sa(tr[0],tr[1]);E.puddle=1;let wm=0,nw=0;for(const p of pts){const o=sa(p[0],p[1]);wm=Math.max(wm,o.water);nw+=o.water>1}E.wet=E.puddle=0;E.snowCover=1;const sn=sa(tr[0],tr[1]);E.snowCover=0;
ok('mu quru>yaş>qar',dry.mu>wet.mu&&wet.mu>sn.mu,[dry.mu,wet.mu,sn.mu].map(v=>v.toFixed(2)).join(' '));ok('gölməçə dərinliyi 2–25 mm',wm>2&&wm<25,`maks ${wm.toFixed(1)} mm, nöqtələrin ${(nw/pts.length*100).toFixed(0)}%-i >1 mm`);
ok('akvaplaninq monoton',S.aqua(10,7,3)===1&&S.aqua(30,7,5)<S.aqua(20,7,5)&&S.aqua(30,2,5)<S.aqua(30,7,5)&&S.aqua(40,7,0)===1,[15,20,25,30,35].map(v=>S.aqua(v,7,5).toFixed(2)).join(' '));
// --- çuxur
{const x=tr[0],z=tr[1],o=sa(x,z),h=S.roughH(x,z,o),id=S.addPothole({x,z,r:.4,depth:.08});ok('çuxur dərinliyi',Math.abs(h-S.roughH(x,z,o)-.08)<1e-9);ok('kənarda təsirsiz',S.listPotholes().length===1&&S.exportPotholes().includes('"r":0.4'));await S.loadPotholes();ok('localStorage bərpası',S.listPotholes()[0]?.user===true);ok('yanlış giriş rədd',S.addPothole({x:NaN,z:0,r:1,depth:1})===null);ok('silmə',S.removePothole({x,z})&&S.listPotholes().length===0&&S.roughH(x,z,o)===h&&!S.removePothole(id))}
// --- sürət: 4 təkər x 120 Hz
{const o=mk(),n=2e5,q=pts.map(p=>({x:p[0],z:p[1],g:{...ground(p[0],p[1])}}));let a=0;const t=(f)=>{for(let i=0;i<4e4;i++)f(q[i%q.length],i);const t=process.hrtime.bigint();for(let i=0;i<n;i++)f(q[i%q.length],i);return Number(process.hrtime.bigint()-t)/n/1e3};const A=t((p,i)=>{S.surfaceAt(p.x,p.z,p.g,o);a+=o.mu}),B=t((p,i)=>{a+=S.roughH(p.x+i*.01,p.z,o)}),G=t(p=>{a+=ground(p.x,p.z).h});
 ok('ucuzdur (<2 ms/san)',(A+B)*480/1000<2,`surfaceAt ${A.toFixed(2)} µs, roughH ${B.toFixed(2)} µs (ground ${G.toFixed(2)}), cəmi ${((A+B)*.48).toFixed(2)} ms/oyun san`)}
console.log(bad?bad+' XƏTA':'HAMISI KEÇDİ');process.exit(bad?1:0);
