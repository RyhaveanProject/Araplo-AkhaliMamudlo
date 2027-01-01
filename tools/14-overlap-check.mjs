// Modullararası toqquşma yoxlaması: yalnız çıxış fayllarını oxuyur.  node tools/14-overlap-check.mjs [--list]
// Yol, darvaza, bina, ağac, dirək, hasar və xüsusi obyektlər bir-birinin üstünə düşməməlidir.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const D=path.join(path.dirname(fileURLToPath(import.meta.url)),'../assets/map'),R=JSON.parse(fs.readFileSync(D+'/roads.json')),LIST=process.argv.includes('--list');
const C=fs.readdirSync(D+'/chunks').map(f=>JSON.parse(fs.readFileSync(D+'/chunks/'+f)));
const sd=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l:0;t=t<0?0:t>1?1:t;return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)};
const X=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0},ss=(a,b,c,d)=>X(a,b,c,d)?0:Math.min(sd(a,c,d),sd(b,c,d),sd(c,a,b),sd(d,a,b));
const inP=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const pr=a=>{const o=[];for(let i=0;i<a.length;i+=2)o.push([a[i],a[i+1]]);return o};
class H{constructor(){this.m=new Map()}add(a,b,o,r=0){for(let i=Math.floor((Math.min(a[0],b[0])-r)/20);i<=Math.floor((Math.max(a[0],b[0])+r)/20);i++)for(let j=Math.floor((Math.min(a[1],b[1])-r)/20);j<=Math.floor((Math.max(a[1],b[1])+r)/20);j++){const k=i+','+j;this.m.has(k)||this.m.set(k,[]);this.m.get(k).push(o)}}near(a,b,r){const s=new Set();for(let i=Math.floor((Math.min(a[0],b[0])-r)/20);i<=Math.floor((Math.max(a[0],b[0])+r)/20);i++)for(let j=Math.floor((Math.min(a[1],b[1])-r)/20);j<=Math.floor((Math.max(a[1],b[1])+r)/20);j++)for(const o of this.m.get(i+','+j)||[])s.add(o);return s}}
const road=new H(),bld=new H(),fen=new H(),gate=new H(),obj=[],bs=[],fs_=[];
for(const e of R.edges)if(R.cls[e.c]!=='path'){const p=pr(e.p);for(let i=1;i<p.length;i++)road.add(p[i-1],p[i],{a:p[i-1],b:p[i],w:e.w/2},8)}
const rect=(x,z,a,l,w)=>{const c=Math.cos(a),s=Math.sin(a);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+c*u*l/2-s*v*w/2,z+s*u*l/2+c*v*w/2])};
// obyektin yerdə tutduğu sahə (sahəsi olmayanlar: naqil, zebra, vitrin = divarın özü)
const shape=o=>({memorial:()=>rect(o.x,o.z,o.a,4.4,6),fountain:()=>rect(o.x,o.z,o.a,1,1),flagpole:()=>rect(o.x,o.z,0,1.6,1.6),pitch:()=>pr(o.p),platform:()=>rect(o.x,o.z,o.a,o.l,o.w),shopbox:()=>rect(o.x-Math.cos(o.a)*2.3,o.z-Math.sin(o.a)*2.3,o.a,4.6,6),kiosk:()=>rect(o.x,o.z,o.a,2.1,2.6),terminal:()=>rect(o.x+Math.cos(o.a)*.4,o.z+Math.sin(o.a)*.4,o.a,.7,1),fuel:()=>rect(o.x,o.z,o.a+Math.PI/2,o.l-2.4,1.3),pricepole:()=>rect(o.x,o.z,o.a+Math.PI/2,1.8,.8),hvtower:()=>rect(o.x,o.z,o.a,4,4),portal:()=>rect(o.x,o.z,o.a,o.l,.6),transformer:()=>rect(o.x,o.z,o.a,4,2.6),mast:()=>rect(o.x,o.z,0,1.6,1.6),rxing:()=>rect(o.x,o.z,0,.2,.2),gravecanopy:()=>rect(o.o[0],o.o[1],o.o[4],o.o[2],o.o[3])})[o.t]?.();
for(const c of C){for(const b of c.b){const r=pr(b.p),q={b,r};bs.push(q);for(let i=0;i<r.length;i++)bld.add(r[i],r[(i+1)%r.length],q)}
 for(const y of c.f)for(let i=0;i<y.p.length;i+=5){const s={a:[y.p[i],y.p[i+1]],b:[y.p[i+2],y.p[i+3]],g:y.p[i+4]};fs_.push(s);(s.g===1||s.g===3?gate:fen).add(s.a,s.b,s)}
 for(const o of c.o||[]){const r=shape(o);if(r)obj.push({o,r});const q=o.t==='cemetery'?o.f:o.t==='pubfence'?o.s:null;if(q)for(let i=0;i<q.length;i+=4){const s={a:[q[i],q[i+1]],b:[q[i+2],q[i+3]],g:9};fs_.push(s);fen.add(s.a,s.b,s)}if(o.t==='meshfence')for(let i=0;i<o.p.length;i+=5){const s={a:[o.p[i],o.p[i+1]],b:[o.p[i+2],o.p[i+3]],g:o.p[i+4]?1:9};fs_.push(s);(s.g===1?gate:fen).add(s.a,s.b,s)}}}
const n={},ex={},hit=(k,x,z,w)=>{n[k]=(n[k]||0)+1;(ex[k]||=[]).push([Math.round(x),Math.round(z),w])};
for(const k of['ağac-yol','ağac-bina','ağac-hasar','ağac-darvaza','ağac-obyekt','ağac-dirək','dirək-yol','dirək-bina','dirək-hasar','dirək-darvaza','dirək-obyekt','hasar-yol','hasar-bina','hasar-obyekt','obyekt-yol','obyekt-bina','obyekt-obyekt','obyekt-darvaza'])n[k]=0;
const pt=(p,r,nm,poles)=>{for(const s of road.near(p,p,1))if(sd(p,s.a,s.b)<s.w+r){hit(nm+'-yol',...p);break}for(const q of bld.near(p,p,3))if(inP(...p,q.r)){hit(nm+'-bina',...p);break}
 for(const s of fen.near(p,p,1))if(sd(p,s.a,s.b)<r){hit(nm+'-hasar',...p);break}for(const s of gate.near(p,p,2))if(sd(p,s.a,s.b)<.8){hit(nm+'-darvaza',...p);break}for(const o of obj)if(Math.abs(o.o.x-p[0])<40&&Math.abs(o.o.z-p[1])<40&&inP(...p,o.r)){hit(nm+'-obyekt',...p,o.o.t);break}if(poles)for(const l of poles.near(p,p,1))if(Math.hypot(l[0]-p[0],l[1]-p[1])<.6){hit(nm+'-dirək',...p);break}};
const PL=new H();for(const c of C)for(const l of c.l)PL.add(l,l,l);for(const c of C){for(const t of c.t)pt([t[0],t[1]],.2,'ağac',PL);for(const l of c.l)pt([l[0],l[1]],.14,'dirək')}
for(const s of fs_){for(const e of road.near(s.a,s.b,1))if(ss(s.a,s.b,e.a,e.b)<e.w){hit('hasar-yol',...s.a,s.g);break}for(const q of bld.near(s.a,s.b,1)){if(q.r.some((v,i)=>X(s.a,s.b,v,q.r[(i+1)%q.r.length]))){hit('hasar-bina',...s.a,s.g);break}}for(const o of obj)if(Math.abs(o.o.x-s.a[0])<40&&Math.abs(o.o.z-s.a[1])<40&&(inP(...s.a,o.r)||o.r.some((v,i)=>X(s.a,s.b,v,o.r[(i+1)%o.r.length])))){hit('hasar-obyekt',...s.a,o.o.t);break}}
const ov=(a,b)=>a.some(p=>inP(...p,b))||b.some(p=>inP(...p,a))||a.some((v,i)=>b.some((w,j)=>X(v,a[(i+1)%a.length],w,b[(j+1)%b.length])));
obj.forEach((o,i)=>{const e=[Math.min(...o.r.map(p=>p[0])),Math.min(...o.r.map(p=>p[1]))],f=[Math.max(...o.r.map(p=>p[0])),Math.max(...o.r.map(p=>p[1]))];
 for(const s of road.near(e,f,1))if(o.r.some((v,k)=>ss(v,o.r[(k+1)%4],s.a,s.b)<s.w)){hit('obyekt-yol',o.o.x,o.o.z,o.o.t);break}
 for(const q of bld.near(e,f,1))if(!q.b.hide&&o.o.t!=='terminal'&&ov(o.r,q.r)){hit('obyekt-bina',o.o.x,o.o.z,o.o.t);break}
 for(let j=0;j<i;j++)if(Math.abs(obj[j].o.x-o.o.x)<60&&Math.abs(obj[j].o.z-o.o.z)<60&&o.o.t!==obj[j].o.t&&ov(o.r,obj[j].r))hit('obyekt-obyekt',o.o.x,o.o.z,o.o.t+'+'+obj[j].o.t);
 for(const s of gate.near(e,f,1))if(o.r.some((v,k)=>ss(v,o.r[(k+1)%4],s.a,s.b)<.6)){hit('obyekt-darvaza',o.o.x,o.o.z,o.o.t);break}});
console.log(n);if(LIST)for(const k in ex)console.log(k,JSON.stringify(ex[k].slice(0,14)));
