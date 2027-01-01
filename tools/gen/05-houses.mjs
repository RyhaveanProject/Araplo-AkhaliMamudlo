// Evlər: mərtəbə ehtimalı (mid), ön divar d, eyvan yeri, dam tipi, talvar çıxıntısı e (late). Mövcudluq və kontur dəyişmir.
const wall=(q,i)=>{const a=q.r[i],b=q.r[(i+1)%q.r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return{a,b,l,tx:(b[0]-a[0])/l,tz:(b[1]-a[1])/l}};
export function mid({B,hs}){let n=0;for(const q of B){if(q.kind!=='house'||+q.b.p.levels)continue;const w=q.A/q.o.l,p=w<4.8?0:q.A<62?.04:q.A<85?.16:q.A<115?.44:q.A<180?.6:q.A<260?.5:.38;q.b.p={...q.b.p,levels:hs(q.key,2)<p?2:1,lest:1};n++}return{levels:n}}
export function late({B,hs,bDist,clear,inPoly,area,segDist}){const st={door:0,porchKept:0,porchMoved:0,porchDropped:0,unflat:0,hfix:0,tightEaves:0};
 for(const q of B){const r=q.rec;if(!r||r.k==='gh'||r.k==='special')continue;const ov=q.ov||{},n=q.r.length,out=area(q.r)>0?1:-1;
  // düz dam yalnız mənbə deyirsə; əvvəllər mürəkkəb kontur avtomatik yastı olurdu
  if(r.r===3&&ov.r===undefined){const c=[1,3,5].map(i=>parseInt(r.rc.slice(i,i+2),16));r.r=Math.max(...c)-Math.min(...c)<15&&hs(q.key,1)<.6?2:0;st.unflat++}
  if(ov.n!==undefined&&ov.h===undefined&&r.k==='house'){r.h=Math.round((ov.n*2.95+.45)*10)/10;st.hfix++}
  const W=q.r.map((_,i)=>{const w=wall(q,i);w.nx=w.tz*out;w.nz=-w.tx*out;if(inPoly((w.a[0]+w.b[0])/2+w.nx*.1,(w.a[1]+w.b[1])/2+w.nz*.1,q.r)){w.nx=-w.nx;w.nz=-w.nz}return w});
  const own=(x,z,i)=>{if(inPoly(x,z,q.r))return 0;let m=9;W.forEach((w,j)=>{if(j!==i)m=Math.min(m,segDist(x,z,w.a,w.b))});return m};
  const free=(w,i,t,d)=>{const x=w.a[0]+w.tx*w.l*t+w.nx*d,z=w.a[1]+w.tz*w.l*t+w.nz*d;return Math.min(own(x,z,i),bDist(x,z,9,c=>c!==q),clear(x,z,null,9))};
  const fx=-q.o.dz*(r.f||0),fz=q.o.dx*(r.f||0),big=Math.max(...W.map(w=>w.l));let bi=0,bs=-1e9;
  W.forEach((w,i)=>{if(w.l<2.4)return;let s=0;for(const t of[.2,.5,.8])s+=Math.min(5,Math.max(-2,free(w,i,t,3)));s=s/3+Math.min(w.l,12)*.3+(r.k==='house'?(w.nx*fx+w.nz*fz)*4:0)+(w.l===big?.5:0);if(s>bs){bs=s;bi=i}});r.d=bi;st.door++;
  if(r.t&&r.k==='house'){const w=W[bi],ok=d=>[.15,.5,.85].every(t=>free(w,bi,t,d)>.15);let t=r.t;if(w.l<5||!ok(1.6))t=0;else if(t&4&&!ok(2.7))t&=3;if(!t)st.porchDropped++;else if(t!==r.t)st.porchMoved++;else st.porchKept++;if(t)r.t=t;else delete r.t}
  // qonşu binaya və ya yola yapışan divarda talvar qısalır
  let g=9;for(const[i,w]of W.entries())for(const t of[.02,.35,.65,.98])g=Math.min(g,bDist(w.a[0]+w.tx*w.l*t+w.nx*.02,w.a[1]+w.tz*w.l*t+w.nz*.02,3,c=>c!==q));for(const c of q.r)g=Math.min(g,bDist(c[0],c[1],3,c=>c!==q));if(g<1.15){r.e=Math.max(.06,Math.round(g*42)/100);st.tightEaves++}}
 return st}
