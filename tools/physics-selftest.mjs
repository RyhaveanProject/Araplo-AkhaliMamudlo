// Fizika öz-yoxlaması (Node, brauzersiz): node tools/physics-selftest.mjs [id,id] [--quick] [--cars cədvəl.js]
import fs from 'fs';import {M,Hash,terrainH} from '../js/map.js';import {E} from '../js/envstate.js';import {Vehicle,STEP as H} from '../js/physics.js';
const cf=process.argv.indexOf('--cars'),src=fs.readFileSync(cf>0?process.argv[cf+1]:new URL('../js/cars.js',import.meta.url),'utf8'),a=src.indexOf('export const CARS=['),b=src.indexOf('];',a);const CARS=Function('return '+src.slice(a+18,b+1))();
const flat=()=>{M.map={height:{ox:-1e5,oz:-1e5,res:1e5,nx:3,nz:3,scale:0}};M.h=new Uint16Array(9);M.rh=new Hash(20)};flat();
const mk=(C,slope=0,rough)=>{const v=new Vehicle(C,-C.wb/2,C.wb/2);v.env={ground:(x,z)=>({h:-z*slope,s:0}),surfaceAt:(x,z,g,o)=>{o.s=g.s;o.mu=v.sm||1;o.roll=.012;return o},roughH:rough||(()=>0)};v.warm();v.place(0,0,0);return v};
const run=(v,t,f)=>{const n=Math.round(t/H);for(let i=0;i<n;i++){if(f&&f(i*H)===false)return i*H;v.step(H,v.obst,v.cars)}return t};
const inp=(v,o)=>Object.assign(v.in,{thr:0,brk:0,hb:0,steer:0},o),f1=(x,n=1)=>x==null||Number.isNaN(x)?'-':(+x).toFixed(n);
export const settle=v=>{inp(v,{brk:1});run(v,2)};
const only=process.argv[2]&&!process.argv[2].startsWith('-')?process.argv[2].split(','):null,quick=process.argv.includes('--quick'),out=[];
for(const C of CARS){if(only&&!only.includes(C.id))continue;const r={id:C.id,tmp:0};
 {const v=mk(C);settle(v);r.rest=Math.abs(v.p[1]-C.cgh);r.restV=Math.hypot(...v.v);inp(v,{thr:1});let g=0;const t=run(v,60,t=>{g=Math.max(g,v.gear);return v.speed<27.78});r.z100=t;r.ref=C.z100;const t0=t;let t4=null;run(v,1);r.gear100=g;v.nolim=false;if(!quick){let last=0;for(let i=0;i<24;i++){run(v,5);if(v.speed-last<.05)break;last=v.speed}}r.top=v.speed*3.6;r.topRef=C.top}
 const at=(v,ms)=>{v.v[2]=-ms;v.speed=ms;for(const o of v.W)o.w=ms/C.rW;if(!v.single){v.gear=C.gears.length;while(v.gear>1&&ms/C.rW*C.gears[v.gear-1]*C.final*9.549<C.idle*1.6)v.gear--;v.we=ms/C.rW*C.gears[v.gear-1]*C.final;v.rpm=v.we*9.549;v.eng=1;v.lk=1}};
 const brake=(mu,abs=true)=>{const v=mk(C);v.sm=mu;settle(v);at(v,27.78);v.assist.abs=abs;inp(v,{});run(v,.05);at(v,27.78);const z0=v.p[2];inp(v,{brk:1});let mn=0,act=0;run(v,15,()=>{act=Math.max(act,v.act.abs);return v.speed>.1});return{d:Math.abs(v.p[2]-z0),x:Math.abs(v.p[0]),act,v}};
 r.dry=brake(1).d;r.wet=brake(.68).d;r.lock=brake(1,false).d;
 {const v=mk(C);settle(v);at(v,16);let m=0,roll=0;run(v,14,t=>{inp(v,{steer:Math.min(1,t/6),thr:Math.max(0,Math.min(1,(16-v.speed)*.5))});v.steerAssist=false;v.assist.esp=false;if(t>1){m=Math.max(m,Math.abs(v.g[0]));roll=Math.max(roll,Math.acos(Math.min(1,v.up))*57.3)}return t<7});r.lat=m;r.roll=roll;r.up=v.up}
 {const v=mk(C);at(v,27.78);v.mode='N';r.coast=run(v,90,()=>v.speed>13.89)}
 {const v=mk(C,.15);settle(v);const z=v.p[2],x=v.p[0];run(v,10);r.slope=Math.hypot(v.p[2]-z,v.p[0]-x)*1000;r.slopeV=Math.hypot(...v.v)*1000;inp(v,{hb:1});run(v,1);const z2=v.p[2];run(v,5);r.hb=Math.abs(v.p[2]-z2)*1000;if(v.K.gt!=='mt'){v.mode='P';inp(v,{});run(v,1);const z3=v.p[2];run(v,5);r.P=Math.abs(v.p[2]-z3)*1000}}
 {const v=mk(C,0,(x,z)=>z<-20&&z>-20.6?-.08:0);at(v,13.89);let N=0,up=0,pit=0,g=0;const y0=v.p[1];inp(v,{});run(v,3,()=>{for(const o of v.W)N=Math.max(N,o.N/o.load);up=Math.max(up,v.p[1]-y0);g=Math.max(g,Math.abs(v.g[1]))});r.potN=N;r.potUp=up*100;r.potY=Math.abs(v.p[1]-y0)*100}
 for(const kmh of[60,150,200]){const v=mk(C);at(v,kmh/3.6);v.obst=new Hash(12);const o={t:0,ax:-20,az:-20,bx:20,bz:-20,y:1e9};v.obst.add(-20,-20,20,-20,o);let hit=0,y=0;inp(v,{thr:.3});run(v,3,()=>{hit=Math.max(hit,v.hit);y=Math.max(y,v.p[1])});r['w'+kmh]=[f1(-v.p[2]+C.L/2-20,2),f1(hit,0),f1(y-C.cgh,2)].join('/')
  const u=mk(C);at(u,kmh/3.6);u.obst=new Hash(12);const q={t:1,x:.3,z:-20,r:.12,y:1e9};u.obst.add(.3,-20,.3,-20,q);run(u,3);r['p'+kmh]=f1(u.hit,0)+(u.p[2]<-20&&Math.abs(u.p[0])<.3?'TUNEL':'')}
 {const v=mk(C);settle(v);inp(v,{});run(v,12);r.creep=v.speed*3.6}
 out.push(r);console.log(`${r.id} 0-100 ${f1(r.z100)}/${r.ref} top ${f1(r.top,0)}/${r.topRef} g${r.gear100} | 100-0 quru ${f1(r.dry)} yaş ${f1(r.wet)} kilid ${f1(r.lock)} | lat ${f1(r.lat,2)}g roll ${f1(r.roll)} | coast100-50 ${f1(r.coast)}s | yamac15% ${f1(r.slope,1)}mm v=${f1(r.slopeV,2)} hb ${f1(r.hb,1)} P ${f1(r.P,1)} | çuxur N×${f1(r.potN)} qalx ${f1(r.potUp)} son ${f1(r.potY)}cm | divar ${r.w60} ${r.w150} ${r.w200} dirək ${r.p60} ${r.p150} ${r.p200} | creep ${f1(r.creep)} | rest ${f1(r.rest*1000,1)}mm v=${f1(r.restV*1000,2)}`)}
export {CARS,mk,run,inp,out};
