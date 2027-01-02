// Yol səthi: sürtünmə, diyirlənmə, nahamarlıq, su. Kənarın sərt/yumşaq örtük qrupu OSM-dəndir (e.sc=1), dəqiq növ və nahamarlıq modeldir (ölçü deyil).
// s (map.js ground): 0 sərt örtük, 1 çınqıl, 2 torpaq, 3 ot. Sürət m/san, su mm, hündürlük m.
import {E} from './envstate.js';import {M,Hash,hash,segT} from './map.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
// mu quru asfalta nisbətən; wet: tam yaş əmsal; g: ISO 8608 Gd(n0=0.1), m³ (A 16e-6, B 64e-6, C 256e-6, D 1024e-6); pool: gölməçə meyli
export const KINDS=[
 {id:'asphalt_new',s:0,mu:1,wet:.74,roll:.012,g:24e-6,pool:.7,age:.15},
 {id:'asphalt_old',s:0,mu:.96,wet:.70,roll:.014,g:110e-6,pool:1,age:.65},
 {id:'asphalt_cracked',s:0,mu:.92,wet:.68,roll:.017,g:384e-6,pool:1.2,age:1},
 {id:'concrete',s:0,mu:.97,wet:.75,roll:.012,g:64e-6,pool:.7,age:0},
 {id:'gravel',s:1,mu:.72,wet:.90,roll:.03,g:700e-6,pool:1.2,age:0},
 {id:'dirt',s:2,mu:.64,wet:.62,roll:.05,g:1600e-6,pool:1.7,age:0},
 {id:'grass',s:3,mu:.55,wet:.68,roll:.085,g:2600e-6,pool:.6,age:0}];
const NK=KINDS.length,KI=Object.fromEntries(KINDS.map((k,i)=>[k.id,i]));for(const k of KINDS)k.ra=Math.sqrt(k.g*.01);   // ra: √(Gd·n0²)
const BYS=[1,4,5,6];
// kənarın səth növü: e.sk (dəqiq mənbə varsa) → e.s (OSM surface və ya qiymətləndirmə) → yol sinfi
export function edgeKind(e){if(e.sk in KI)return KI[e.sk];if(e.s)return e.s===1?4:5;const c=M.cls[e.c];return c==='trunk'||c==='primary'?0:1}
// ---- mikrorelyef: 5 oktavalı küy, hüceyrə 0.3..4.8 m (dalğa ~0.6..15 m; qısası təkər izində itir, uzunu relyefdədir)
export const NT=new Uint8Array(65536);for(let j=0;j<256;j++)for(let i=0;i<256;i++)NT[j*256+i]=hash(i+911,j+77)*256;
const NF=Float32Array.from(NT,v=>v/127.5-1);
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),i0=i&255,i1=i+1&255,r0=(j&255)<<8,r1=(j+1&255)<<8,p=NF[r0|i0],q=NF[r1|i0];return p+(NF[r0|i1]-p)*u+(q+(NF[r1|i1]-q)*u-p-(NF[r0|i1]-p)*u)*v};
const CAL=1.32;   // tools/surface-test.mjs spektrlə yoxlayır
// [cos/L, sin/L, dx, dy, çəki]: vahid Gd üçün oktavanın dispersiyası ~ 2L
export const OCT=[4.8,2.4,1.2,.6,.3].map((L,i)=>{const a=.5+i*1.13;return[Math.cos(a)/L,Math.sin(a)/L,37.3*i+11.7,91.1*i+5.3,CAL*Math.sqrt(2*L)*2.33]});
const oc=(o,x,z)=>vn(x*o[0]-z*o[1]+o[2],x*o[1]+z*o[0]+o[3]);
const unit=(x,z)=>{let h=0;for(let i=0;i<5;i++){const o=OCT[i];h+=o[4]*oc(o,x,z)}return h};
export const LOW=[1.9,1.35];   // alçaq yer göstəricisi: 2 böyük oktava, rms≈1; şeyder eyni düsturu işlədir
const low=(x,z)=>LOW[0]*oc(OCT[0],x,z)+LOW[1]*oc(OCT[1],x,z);
// ---- çuxurlar: yalnız assets/map/potholes.json və istifadəçinin qeyd etdikləri
const KEY='kendyolu.potholes';let PL=[],PH=new Hash(4),pid=0;export const potholeState={v:0};
const okP=p=>p&&[p.x,p.z,p.r,p.depth].every(Number.isFinite)?{x:+p.x,z:+p.z,r:clamp(+p.r,.1,1.5),depth:clamp(+p.depth,.01,.25)}:null;
const reP=()=>{PH=new Hash(4);for(const p of PL)PH.add(p.x-p.r,p.z-p.r,p.x+p.r,p.z+p.r,p);potholeState.v++};
const save=()=>{try{localStorage.setItem(KEY,exportPotholes())}catch{}};
export async function loadPotholes(url='assets/map/potholes.json'){const a=[];try{const r=await fetch(url);if(r.ok)for(const p of await r.json()){const q=okP(p);q&&a.push({...q,id:++pid,user:false})}}catch{}
 try{for(const p of JSON.parse(localStorage.getItem(KEY)||'[]')){const q=okP(p);q&&a.push({...q,id:++pid,user:true})}}catch{}PL=a;reP();return PL.length}
export function addPothole(p){const q=okP(p);if(!q)return null;q.id=++pid;q.user=true;PL.push(q);reP();save();return q.id}
// id və ya {x,z}: nöqtəyə ən yaxın (≤2 m). Yalnız istifadəçinin qeydləri silinir
export function removePothole(k){let i=-1;if(typeof k==='object'&&k){let b=2;PL.forEach((p,n)=>{const d=Math.hypot(p.x-k.x,p.z-k.z);if(p.user&&d<b){b=d;i=n}})}else i=PL.findIndex(p=>p.id===k&&p.user);if(i<0)return false;PL.splice(i,1);reP();save();return true}
export const listPotholes=()=>PL.map(p=>({...p}));
export const exportPotholes=()=>JSON.stringify(PL.filter(p=>p.user).map(({x,z,r,depth})=>({x:+x.toFixed(2),z:+z.toFixed(2),r:+r.toFixed(2),depth:+depth.toFixed(3)})));
let px,pz,pd,pw;
const hole=p=>{const q=((px-p.x)**2+(pz-p.z)**2)/(p.r*p.r);if(q>=1)return;const k=(1-q)*(1-q),d=Math.min(p.depth,p.r*p.r/.62)*k;   // təkər (R≈.31) dar çuxurun dibinə düşmür
 if(d>pd)pd=d;if(p.depth*k>pw)pw=p.depth*k};
const holes=(x,z)=>{px=x;pz=z;pd=pw=0;if(PL.length)PH.each(x,z,0,hole)};
// ---- nöqtədə səth: növlərin çəkisi yol kənarına məsafə ilə kəsilməz dəyişir
const WK=new Float64Array(NK);let sx,sz,cw,sw,tg,br;
const seg=q=>{const e=q[0];if(e.br&&!br)return;const i=q[1],p=e.p,ax=p[i*2-2],az=p[i*2-1],bx=p[i*2],bz=p[i*2+1],t=segT(sx,sz,ax,az,bx,bz),d=Math.hypot(sx-ax-(bx-ax)*t,sz-az-(bz-az)*t)-e.w/2;
 if(d<1.5){const s=1-sm((d-.9)/.6);if(s>sw)sw=s}if(d<.35){const w=1-sm((d+.05)/.4),k=e.ki??=edgeKind(e);if(w>WK[k])WK[k]=w;if(w>cw){cw=w;tg=e.sc}}};
const out0=()=>({s:0,mu:1,roll:.013,kind:'asphalt_old',conf:'approx',group:'approx',ra:0,water:0});
const O=out0();
// g: ground() nəticəsi. out: s; mu (quru asfalta nisbətən, su/qar/buz daxil, sürətsiz: sürət üçün aqua()); roll; kind; ra (roughH üçün); water mm
// conf: dəqiq növün etibarı; group: 'real' = sərt/yumşaq örtük OSM surface etiketindəndir
export function surfaceAt(x,z,g,out=O){WK.fill(0);sx=x;sz=z;cw=sw=tg=0;br=!!g.br;M.rh.each(x,z,6.5,seg);
 let W=0;for(let i=0;i<NK;i++)W+=WK[i];const c=W?cw/W:0;for(let i=0;i<NK;i++)WK[i]*=c;WK[4]+=(1-cw)*sw;WK[6]+=(1-cw)*(1-sw);
 let mu=0,wt=0,roll=0,ra=0,pool=0,b=0;for(let i=0;i<NK;i++){const w=WK[i];if(!w)continue;const k=KINDS[i];mu+=w*k.mu;wt+=w*k.wet;roll+=w*k.roll;ra+=w*k.ra;pool+=w*k.pool;if(w>WK[b])b=i}
 let wa=E.wet*.5;if(E.puddle>0){wa+=puddle(x,z,pool);holes(x,z);if(pw)wa+=Math.min(60,pw*1000)*E.puddle}
 const wet=Math.max(E.wet,Math.min(1,wa)),sn=E.snowCover,ice=clamp((-E.temp-1)/3,0,1)*wet*(1-sn)*.8;
 mu*=1+(wt-1)*wet;mu+=(.3-mu)*sn;mu+=(.13-mu)*ice;roll+=Math.min(.03,wa*.0015)+sn*.03+(b===5?wet*.03:0);
 out.s=g.s;out.mu=mu;out.roll=roll;out.kind=KINDS[b].id;out.conf='approx';out.group=tg&&cw>.5?'real':'approx';out.ra=ra;out.water=wa;return out}
const puddle=(x,z,pool)=>clamp((E.puddle*1.7-2.2-low(x,z))*6,0,12)*Math.min(1,E.puddle*4)*pool;
// səthin orta hündürlükdən fərqi, m (determinist). s: surfaceAt nəticəsi (kəsilməz keçid, tövsiyə olunur) və ya 0..3 nömrə
export function roughH(x,z,s){const ra=typeof s==='number'?KINDS[BYS[s]].ra:s.ra;let h=ra*unit(x,z);if(PL.length){holes(x,z);h-=pd}return h}
// akvaplaninq: yan/uzununa tutuş əmsalı 0.1..1. v m/san, tread protektor mm, wd su mm (surfaceAt().water); kritik sürət təxmini modeldir
export function aqua(v,tread=7,wd=E.wet*.5+E.puddle*3){if(wd<.4)return 1;const vc=clamp(22+1.6*tread-1.5*(wd-2),16,45);return 1-.9*sm((Math.abs(v)/vc-.7)/.45)*sm((wd-.4)/1.6)}
