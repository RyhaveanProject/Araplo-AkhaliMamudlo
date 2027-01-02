// Xəritə məlumatı: hündürlük, yol şəbəkəsi, məkan indeksi
export const M={};
const J=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});
const A=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.arrayBuffer()});
export const hash=(a,b=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export class Hash{constructor(s){this.s=s;this.m=new Map()}
 k(i,j){return (i+4096)*8192+j+4096}
 add(x0,z0,x1,z1,o){const s=this.s;for(let i=Math.floor(Math.min(x0,x1)/s);i<=Math.floor(Math.max(x0,x1)/s);i++)for(let j=Math.floor(Math.min(z0,z1)/s);j<=Math.floor(Math.max(z0,z1)/s);j++){const k=this.k(i,j);let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(o)}}
 each(x,z,r,f){const s=this.s;for(let i=Math.floor((x-r)/s);i<=Math.floor((x+r)/s);i++)for(let j=Math.floor((z-r)/s);j<=Math.floor((z+r)/s);j++){const a=this.m.get(this.k(i,j));if(a)for(let n=0;n<a.length;n++)f(a[n])}}}
export async function loadMap(progress){
 const base='assets/map/';
 const [map,roads,hb,ho]=await Promise.all([J(base+'map.json'),J(base+'roads.json'),A(base+'height.bin'),A(base+'height_outer.bin')].map(p=>p.then(v=>{progress&&progress();return v})));
 M.map=map;M.h=new Uint16Array(hb);M.ho=new Uint16Array(ho);M.nodes=roads.nodes;M.rails=roads.rails;M.cls=roads.cls;
 M.chunkSet=new Set(map.chunks);M.CH=map.chunk;
 M.edges=roads.edges.map((e,i)=>({...e,i}));
 M.out=M.nodes.map(()=>[]);M.rh=new Hash(20);
 for(const e of M.edges){const p=e.p,n=p.length/2;e.len=0;e.d=[0];for(let i=1;i<n;i++){e.len+=Math.hypot(p[i*2]-p[i*2-2],p[i*2+1]-p[i*2-1]);e.d.push(e.len)}
  for(let i=1;i<n;i++)M.rh.add(p[i*2-2],p[i*2-1],p[i*2],p[i*2+1],[e,i]);
  if(e.br){e.y0=terrainH(p[0],p[1])+.1;e.y1=terrainH(p[n*2-2],p[n*2-1])+.1}
  if(e.m){M.out[e.a].push([e,0]);if(!e.o)M.out[e.b].push([e,1])}}
 // hər düyünün ən enli yolu
 M.nw=M.nodes.map(()=>0);for(const e of M.edges){M.nw[e.a]=Math.max(M.nw[e.a],e.w);M.nw[e.b]=Math.max(M.nw[e.b],e.w)}
 rails();bumps();return M}
export function terrainH(x,z){const H=M.map.height;let u=(x-H.ox)/H.res,v=(z-H.oz)/H.res;const mu=H.nx-1.0001,mv=H.nz-1.0001;u=u<0?0:u>mu?mu:u;v=v<0?0:v>mv?mv:v;
 const i=u|0,j=v|0,a=u-i,b=v-j,k=j*H.nx+i,h=M.h;
 const q=a+b<1?h[k]+(h[k+1]-h[k])*a+(h[k+H.nx]-h[k])*b:h[k+H.nx+1]+(h[k+H.nx]-h[k+H.nx+1])*(1-a)+(h[k+1]-h[k+H.nx+1])*(1-b);return q*H.scale}
export function outerH(x,z){const O=M.map.outer;let u=(x-O.o)/O.res,v=(z-O.o)/O.res;const m=O.n-1.0001;u=u<0?0:u>m?m:u;v=v<0?0:v>m?m:v;const i=u|0,j=v|0,a=u-i,b=v-j,k=j*O.n+i,h=M.ho;return((h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+O.n]*(1-a)+h[k+O.n+1]*a)*b)*O.scale+O.off}
export function segT(x,z,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;let t=l?((x-ax)*dx+(z-az)*dz)/l:0;return t<0?0:t>1?1:t}
// ən yaxın yol: {e,i,t,d}
const R={e:null,i:0,t:0,d:99,x:0,z:0};
export function nearRoad(x,z,r=12,drivable=false){R.e=null;R.d=r;M.rh.each(x,z,r,s=>{const e=s[0];if(drivable&&!e.m)return;const i=s[1],p=e.p,ax=p[i*2-2],az=p[i*2-1],bx=p[i*2],bz=p[i*2+1],t=segT(x,z,ax,az,bx,bz),X=ax+(bx-ax)*t,Z=az+(bz-az)*t,d=Math.hypot(x-X,z-Z);if(d-e.w*.01<R.d){R.d=d;R.e=e;R.i=i;R.t=t;R.x=X;R.z=Z}});return R}
// --- dəmir yolu: çınqıl yatağı, relslər və keçidlər. Relsin başı ərazidən .34 m yuxarıdır, yol keçiddə həmin səviyyəyə qalxır
// (yerləri OSM-dəndir; yatağın və yoxuşun hündürlüyü təxminidir, mənbədə yoxdur)
const LIFT=.31,ss=(a,b,v)=>{v=(v-a)/(b-a);v=v<0?0:v>1?1:v;return v*v*(3-2*v)};
function rails(){M.rg=new Hash(24);M.xs=[];M.xg=new Hash(24);for(const r of M.rails)for(let i=2;i<r.length;i+=2){const ax=r[i-2],az=r[i-1],bx=r[i],bz=r[i+1],l=Math.hypot(bx-ax,bz-az);if(l<.01)continue;const dx=(bx-ax)/l,dz=(bz-az)/l,s=[ax,az,dx,dz,l],n=Math.ceil(l/20);for(let k=0;k<n;k++){const a=k/n*l,b=(k+1)/n*l,g=M.rg,x0=Math.min(ax+dx*a,ax+dx*b)-2.6,x1=Math.max(ax+dx*a,ax+dx*b)+2.6,z0=Math.min(az+dz*a,az+dz*b)-2.6,z1=Math.max(az+dz*a,az+dz*b)+2.6;for(let q=Math.floor(x0/24);q<=Math.floor(x1/24);q++)for(let j=Math.floor(z0/24);j<=Math.floor(z1/24);j++){const key=g.k(q,j);let c=g.m.get(key);if(!c)g.m.set(key,c=[]);if(!c.includes(s))c.push(s)}}
   for(const e of M.edges){if(e.br)continue;const p=e.p;for(let j=2;j<p.length;j+=2){const cx=p[j-2],cz=p[j-1],ex=p[j]-cx,ez=p[j+1]-cz,D=dx*ez-dz*ex;if(Math.abs(D)<1e-6)continue;const t=((cx-ax)*ez-(cz-az)*ex)/D,u=((cx-ax)*dz-(cz-az)*dx)/D;if(t<0||t>l||u<0||u>1)continue;const x=ax+dx*t,z=az+dz*t;if(!(M.map.xr||[]).some(c=>Math.hypot(c[0]-x,c[1]-z)<30)||M.xs.some(c=>Math.hypot(c.x-x,c.z-z)<.5))continue;const sn=Math.max(.3,Math.abs(D)/Math.hypot(ex,ez)),c={x,z,lx:dx,lz:dz,e,r:(e.w/2+1.5+10*Math.sqrt(1-Math.min(1,sn*sn)))/sn};M.xs.push(c);M.xg.add(x-26,z-26,x+26,z+26,c)}}}}
// sürət maneələri (yeri OSM-dən; en kəsiyi standart: .9 m, hündürlük 6 sm)
const BW=.45,BH=.06;
function bumps(){M.bg=new Hash(24);M.bumps=[];for(const[x,z]of M.map.bumps||[]){const r=nearRoad(x,z,4);if(!r.e)continue;const p=r.e.p,i=r.i,dx=p[i*2]-p[i*2-2],dz=p[i*2+1]-p[i*2-1],l=Math.hypot(dx,dz)||1,b={x:r.x,z:r.z,dx:dx/l,dz:dz/l,hw:r.e.w/2};M.bumps.push(b);M.bg.add(b.x-5,b.z-5,b.x+5,b.z+5,b)}}
export function bumpH(x,z){let h=0;M.bg.each(x,z,0,b=>{const a=x-b.x,c=z-b.z,u=Math.abs(a*b.dx+c*b.dz);if(u<BW&&Math.abs(c*b.dx-a*b.dz)<b.hw+.05){const q=BH*Math.cos(u/BW*Math.PI/2);if(q>h)h=q}});return h}
// yol keçidə qalxır. d: yolun oxundan məsafə, hw: yolun yarımeni
export function lift(x,z,d,hw){let m=0;M.xg.each(x,z,0,c=>{const ax=x-c.x,az=z-c.z,v=Math.abs(ax*c.lx+az*c.lz);if(v>c.r)return;const k=(1-ss(1.6,9.5,Math.abs(az*c.lx-ax*c.lz)))*(1-ss(c.r-1.5,c.r,v));if(k>m)m=k});return m?m*LIFT*(1-ss(hw-.05,hw+1.4,d)):0}
// ən yaxın rels xəttinin oxundan məsafə (2.6 m-dən uzaq: 9)
let rd=9,rx_=0,rz_=0;const rseg=s=>{const t=(rx_-s[0])*s[2]+(rz_-s[1])*s[3];if(t<-.5||t>s[4]+.5)return;const u=Math.abs((rz_-s[1])*s[2]-(rx_-s[0])*s[3]);if(u<rd)rd=u};
export function railD(x,z){rd=9;rx_=x;rz_=z;M.rg.each(x,z,0,rseg);return rd}
// (x0,z0)->(x1,z1) yolunda təkər neçə relsin üstündən keçdi
export function railHits(x0,z0,x1,z1){let n=0;M.rg.each(x1,z1,0,s=>{const t=(x1-s[0])*s[2]+(z1-s[1])*s[3];if(t<0||t>=s[4])return;const a=(z0-s[1])*s[2]-(x0-s[0])*s[3],b=(z1-s[1])*s[2]-(x1-s[0])*s[3];for(const r of[-.76,.76])if((a-r)*(b-r)<0)n++});return n}
// yerin hündürlüyü + səth növü (0 asfalt,1 çınqıl,2 torpaq,3 ot)
const G={h:0,s:3};
export function ground(x,z,y=1e9){const r=nearRoad(x,z,8);G.s=3;G.h=terrainH(x,z)+.03;G.br=false;
 if(r.e){const hw=r.e.w/2;if(r.d<hw+.15)G.s=r.e.s;else if(r.d<hw+1.2)G.s=1;
 }
 G.lf=false;if(M.rg.m.has(M.rg.k(Math.floor(x/24),Math.floor(z/24)))||M.xg.m.has(M.xg.k(Math.floor(x/24),Math.floor(z/24)))){const u=railD(x,z),L=r.e&&!r.e.br?lift(x,z,r.d,r.e.w/2):0;let b=0;if(u<2.6)b=.13*(1-ss(1.4,2.3,u))+.17*(1-ss(.04,.17,Math.abs(u-.76)));
  if(L>b-.01){G.h+=L;if(u<1&&L>.2)G.h+=.007*(1-ss(.03,.1,Math.abs(u-.76)))-.016*(1-ss(.03,.13,Math.abs(u-.68)))}else{G.h+=b;if(u<2)G.s=1}G.lf=L>0||b>0}
 if(M.bg.m.has(M.bg.k(Math.floor(x/24),Math.floor(z/24)))){const b=bumpH(x,z);if(b>0){G.h+=b;G.lf=true}}
 M.rh.each(x,z,1,s=>{const e=s[0];if(!e.br||G.br)return;const i=s[1],p=e.p,t=segT(x,z,p[i*2-2],p[i*2-1],p[i*2],p[i*2+1]),X=p[i*2-2]+(p[i*2]-p[i*2-2])*t,Z=p[i*2-1]+(p[i*2+1]-p[i*2-1])*t;if(Math.hypot(x-X,z-Z)<e.w/2+.5){const k=(e.d[i-1]+(e.d[i]-e.d[i-1])*t)/e.len,u=k*e.len,dy=e.y0+(e.y1-e.y0)*k-.07*Math.max(0,1-Math.min(u,e.len-u)/1.5);/*girişdə 7 sm pillə əvəzinə 1,5 m rampa*/if(y>dy-1.6){G.h=Math.max(G.h,dy);G.s=0;G.br=true}}});
 return G}
export function edgeAt(e,dist,rev,out){let d=rev?e.len-dist:dist;d=Math.max(0,Math.min(e.len,d));let i=1;const D=e.d;while(i<D.length-1&&D[i]<d)i++;const p=e.p,l=D[i]-D[i-1]||1,t=(d-D[i-1])/l,s=rev?-1:1;out.x=p[i*2-2]+(p[i*2]-p[i*2-2])*t;out.z=p[i*2-1]+(p[i*2+1]-p[i*2-1])*t;out.dx=(p[i*2]-p[i*2-2])/l*s;out.dz=(p[i*2+1]-p[i*2-1])/l*s;out.y=e.br?e.y0+(e.y1-e.y0)*(d/e.len):0;out.br=e.br;return out}
// yol üzərindəki nöqtədən (r) düyünə qədər yolun öz xətti (düz kəsmə evlərin içindən keçirdi)
const part=(r,n)=>{const e=r.e,o=[[r.x,r.z]],N=e.p.length/2;if(n===e.b&&(n!==e.a||r.t>.5))for(let i=r.i;i<N;i++)o.push([e.p[i*2],e.p[i*2+1]]);else for(let i=r.i-1;i>=0;i--)o.push([e.p[i*2],e.p[i*2+1]]);return o};
// A* yerinə sadə Dijkstra: GPS xətti üçün
export function route(x0,z0,x1,z1){const a={...nearRoad(x0,z0,400,true)},b={...nearRoad(x1,z1,400,true)};if(!a.e||!b.e)return[];
 if(a.e===b.e){const A=a.i+a.t,B=b.i+b.t,o=[[a.x,a.z]],p=a.e.p;if(A<=B){for(let i=a.i;i<b.i;i++)o.push([p[i*2],p[i*2+1]])}else for(let i=a.i-1;i>=b.i;i--)o.push([p[i*2],p[i*2+1]]);o.push([b.x,b.z]);return o}
 const dist=new Map(),prev=new Map(),q=[];const da=a.e.d[a.i-1]+(a.e.d[a.i]-a.e.d[a.i-1])*a.t;
 const push=(n,d,p)=>{if(d<(dist.get(n)??1e12)){dist.set(n,d);prev.set(n,p);q.push([d,n])}};
 push(a.e.a,da,null);push(a.e.b,a.e.len-da,null);
 while(q.length){let m=0;for(let i=1;i<q.length;i++)if(q[i][0]<q[m][0])m=i;const[d,n]=q.splice(m,1)[0];if(d>dist.get(n))continue;if(n===b.e.a||n===b.e.b){const pts=part(b,n);let c=n;while(c!==null){const p=prev.get(c);if(p){const e=p[0],P=[];for(let i=0;i<e.p.length;i+=2)P.push([e.p[i],e.p[i+1]]);if(p[1]===0)P.reverse();pts.push(...P);c=p[1]===0?e.a:e.b}else{pts.push(...part(a,c).reverse());c=null}}return pts.reverse()}
  for(const[e,r]of M.out[n])push(r?e.a:e.b,d+e.len*(e.s?1.5:1)*(e.w<4.5?1.3:1),[e,r])}
 return[]}
