// node tools/test-sun.mjs – günəş/ay hesabının USNO cədvəli ilə yoxlanması (Tbilisi 41.72 N 44.78 E, UTC+4, aa.usno.navy.mil, 2026)
import {sunPos,sunTimes,moonPos,nightOf,legacyHour,DayNight} from '../js/sun.js';import {E} from '../js/envstate.js';
let bad=0;const ok=(n,c,i='')=>{if(!c)bad++;console.log((c?'ok  ':'FAIL')+' '+n+' '+i)};
const A=41.72,B=44.78,hm=t=>{const d=new Date(Math.round((t+144e5)/6e4)*6e4);return d.toISOString().slice(11,16)},mn=s=>+s.slice(0,2)*60+ +s.slice(3);
for(const[d,r,n,s,b,e]of[['2026-12-21','08:24','12:59','17:33','07:53','18:05'],['2026-06-21','05:26','13:03','20:39','04:52','21:13'],['2026-03-20','07:05','13:08','19:13','06:37','19:41']]){
 const ms=Date.parse(d+'T12:00:00+04:00'),t=sunTimes(ms,A,B),c=sunTimes(ms,A,B,4,-6);
 for(const[k,v,w]of[['doğuş',t.rise,r],['zenit',t.noon,n],['batma',t.set,s],['toranlıq başı',c.rise,b],['toranlıq sonu',c.set,e]])ok(d+' '+k,Math.abs(mn(hm(v))-mn(w))<=1,hm(v)+' / '+w);
 const o=sunPos(t.noon,A,B),dec={'2026-12-21':-23.44,'2026-06-21':23.44,'2026-03-20':-.06}[d];ok(d+' zenit hündürlüyü',Math.abs(o.alt-(90-A+dec))<.3&&Math.abs(o.az-180)<.3,o.alt.toFixed(2)+' az '+o.az.toFixed(2));
 const q=sunPos(t.rise,A,B);ok(d+' doğuşda hündürlük',Math.abs(q.alt+.3)<.3,q.alt.toFixed(2)+' az '+q.az.toFixed(1))}
// Ay: işıqlı hissə (USNO, yerli günorta) və zenit anında azimut 180
for(const[d,k,tr]of[['2026-12-21',.89,'22:36'],['2026-06-21',.44,'18:46'],['2026-03-20',.02,'14:09']]){const m=moonPos(Date.parse(d+'T12:00:00+04:00'),A,B),z=moonPos(Date.parse(`${d}T${tr}:00+04:00`),A,B);ok(d+' ay fazası',Math.abs(m.k-k)<.02,m.k.toFixed(3)+' / '+k);ok(d+' ay zeniti',Math.abs(z.az-180)<1.2,z.az.toFixed(2))}
for(const[d,a]of[['2026-12-21T14:47',0],['2026-12-21T05:17',0],['2026-06-21T12:33',0],['2026-03-20T21:06',0]]){const m=moonPos(Date.parse(d+':00+04:00'),A,B);ok(d+' ay üfüqdə',Math.abs(m.alt-a)<.6,m.alt.toFixed(2))}
const s=sunPos(Date.parse('2026-06-21T07:00:00+04:00'));ok('səhər şərqdə',s.x>.5&&s.y>0);
ok('gecə 0/1',nightOf(20)===0&&nightOf(-10)===1);
const D=new DayNight(null,{mode:'fixed',hour:18,now:()=>Date.parse('2027-01-02T03:50:00+04:00')});ok('sabit saat',D.label==='18:00'&&E.t===D.t,D.label);D.setMode('cycle');D.update(60);ok('dövr',D.label==='19:00',D.label);D.setMode('live');ok('canlı',D.label==='03:50',D.label);D.setLegacy('evening');ok('axşam',E.sun.alt>0&&E.sun.alt<8,D.label+' alt '+E.sun.alt.toFixed(1));
console.log(bad?bad+' səhv':'hamısı keçdi');process.exit(bad?1:0);
