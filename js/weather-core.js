// Hava məntiqi (DOM və three olmadan, Node-da sınanır): Open-Meteo sorğusu, keş, saat üzrə oxu, yaş/quru yol, şüşəsilən
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,H=3600e3,MIN=60e3;
export const PLACE={lat:41.36,lon:44.87};
export const CREDIT={text:'Hava məlumatı: Open-Meteo.com (CC BY 4.0)',url:'https://open-meteo.com/',licence:'https://creativecommons.org/licenses/by/4.0/'};
// cədvəl: bizim ad → API adı. Yağıntı cəmləri "əvvəlki saat" üçündür, qalanları ani qiymətdir
const V={temp:'temperature_2m',hum:'relative_humidity_2m',prec:'precipitation',rain:'rain',shw:'showers',snow:'snowfall',depth:'snow_depth',cloud:'cloud_cover',vis:'visibility',ws:'wind_speed_10m',wd:'wind_direction_10m',wg:'wind_gusts_10m',code:'weather_code'};
export const apiURL=()=>`https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&hourly=${Object.values(V).join(',')}&past_days=2&forecast_days=3&timeformat=unixtime&wind_speed_unit=ms&timezone=GMT`;
// API cavabı → {t:[ms],temp:[],...}. Yararsız cavabda xəta atır
export function parse(j){
 if(!j||j.error)throw Error('Open-Meteo: '+(j?.reason||'boş cavab'));const h=j.hourly;if(!h||!Array.isArray(h.time)||h.time.length<2)throw Error('Open-Meteo: hourly yoxdur');
 const u=j.hourly_units||{};if(u.wind_speed_10m&&u.wind_speed_10m!=='m/s')throw Error('Open-Meteo: külək vahidi '+u.wind_speed_10m);
 const d={t:h.time.map(t=>t*1000)};if(!d.t.every((t,i)=>Number.isFinite(t)&&(!i||t>d.t[i-1])))throw Error('Open-Meteo: vaxt sırası');
 for(const k in V)d[k]=d.t.map((_,i)=>{const v=h[V[k]]?.[i];return Number.isFinite(v)?v:null});
 if(d.temp.every(v=>v===null))throw Error('Open-Meteo: temperatur yoxdur');return d}
// t (ms) anı üçün vəziyyət; aralıqdan kənarda və ya temperatur yoxdursa null
export function sample(d,t){
 const T=d?.t;if(!T||!(t>=T[0]&&t<T[T.length-1]))return null;let a=0,b=T.length-1;while(b-a>1){const m=a+b>>1;T[m]<=t?a=m:b=m}const f=(t-T[a])/(T[b]-T[a]);
 const L=(k,z)=>{const p=d[k][a],q=d[k][b];return p===null?q===null?z:q:q===null?p:lerp(p,q,f)};const temp=L('temp',null);if(temp===null)return null;
 const sum=k=>Math.max(0,d[k][b]??0);let rain=sum('rain')+sum('shw');const snow=sum('snow')*10/7;if(d.rain[b]===null&&d.shw[b]===null)rain=Math.max(0,sum('prec')-snow); // 7 sm qar = 10 mm su
 const wv=i=>{const s=d.ws[i],g=d.wd[i];return s===null||g===null?null:[-Math.sin(g*Math.PI/180)*s,Math.cos(g*Math.PI/180)*s]},w0=wv(a),w1=wv(b),p=w0||w1||[0,0],q=w1||p,x=lerp(p[0],q[0],f),z=lerp(p[1],q[1],f),speed=L('ws',Math.hypot(x,z)),l=Math.hypot(x,z)||1;
 const code=d.code[f<.5?a:b],fog=code===45||code===48;let vis=L('vis',null);const visEst=vis===null;if(visEst)vis=fog?500:20000/(1+rain*.6+snow*6);if(fog)vis=Math.min(vis,1000); // ÜMT: duman = 1 km-dən az
 return{temp,hum:clamp(L('hum',50),0,100),cloud:clamp(L('cloud',0)/100,0,1),rain,snow,depth:Math.max(0,L('depth',0)),vis:clamp(vis,30,50000),visEst,wind:{x:x/l*speed,z:z/l*speed,speed,gust:Math.max(speed,d.wg[b]??speed)},code}}
export function sinAlt(t){const D=new Date(t),n=(Date.UTC(D.getUTCFullYear(),D.getUTCMonth(),D.getUTCDate())-Date.UTC(D.getUTCFullYear(),0,0))/864e5,h=(D.getUTCHours()+D.getUTCMinutes()/60+PLACE.lon/15-12)*Math.PI/12,dc=-.4091*Math.cos(2*Math.PI*(n+10)/365),la=PLACE.lat*Math.PI/180;return Math.sin(la)*Math.sin(dc)+Math.cos(la)*Math.cos(dc)*Math.cos(h)}
// Yol: film = səthdəki su pərdəsi, pud = gölməçə, pack = qar (hamısı mm su). Əmsallar mühəndis təxminidir, ölçülməyib
export class Road{
 constructor(){this.film=this.pud=this.pack=0}
 evap(w,sun){const sat=Math.exp(.06*(w.temp-15));return Math.max(0,(1-w.hum/100)*(.35+.12*w.wind.speed)*sat+.55*Math.max(0,sun)*(1-.75*w.cloud))*(w.temp<0?.15:1)} // mm/saat
 step(sec,w,sun){const n=Math.min(600,Math.max(1,Math.ceil(sec/120))),h=sec/3600/n;for(let i=0;i<n;i++){
   this.pack+=w.snow*h;const melt=Math.min(this.pack,(Math.max(0,w.temp)*.18+(w.temp>0?w.rain*.25:0))*h);this.pack-=melt;
   const e=this.evap(w,sun)*h;this.film+=w.rain*h+melt-e;const over=Math.max(0,this.film-.45);if(over){this.film=.45;this.pud+=over*.8}
   this.pud-=Math.min(this.pud,e*.8+this.pud*.9*h);if(this.film<0){this.film=0}if(this.pud>5)this.pud=5;
   if(this.pud>.3)this.film=Math.max(this.film,Math.min(.45,this.pud*.15))}return this}
 get wet(){return clamp(1-Math.exp(-this.film/.1),0,1)} get puddle(){return clamp((this.pud-.15)/2.6,0,1)} get snowCover(){return clamp(this.pack/3,0,1)}
 // son 36 saatın yağıntısından indiki vəziyyət
 static from(d,t){const r=new Road(),t0=Math.max(d.t[0],t-36*H);let s=sample(d,t0);if(!s)return r;r.pack=s.depth*200;for(let q=t0;q<t;q+=H/2){const m=Math.min(H/2,t-q);s=sample(d,q+m/2);if(!s)break;r.step(m/1000,s,sinAlt(q));if(s.depth<.002&&!s.snow)r.pack=Math.min(r.pack,.2)}return r}}
// Canlı məlumat: 15 dəq keş, saatda bir yenilənmə, 6 s gözləmə, 429-da bir saat susur
const KEY='kendyolu.weather.v1';
export class Feed{
 constructor(o={}){this.fetch=o.fetch||((...a)=>globalThis.fetch(...a));this.now=o.now||Date.now;this.ls=o.store||{get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};this.timeout=o.timeout||6000;this.d=null;this.at=0;this.next=0;this.ok=false;this.fail=0;this.err='';this.busy=null;
  try{const c=JSON.parse(this.ls.get(KEY)||'null');if(c){if(c.d?.t?.length>1&&Object.keys(V).every(k=>Array.isArray(c.d[k]))&&c.at<=this.now()+MIN){this.d=c.d;this.at=c.at}if(c.next>this.now()&&c.next<this.now()+2*H)this.next=c.next}}catch{}
  if(this.d&&this.now()-this.at<15*MIN){this.ok=true;this.next=Math.max(this.next,this.at+H)}}
 save(){this.ls.set(KEY,JSON.stringify({at:this.at,d:this.d,next:this.fail?this.next:0}))}
 get src(){return!this.d?'default':this.ok&&this.now()-this.at<75*MIN?'live':'cache'}
 poll(){if(this.busy||this.now()<this.next)return this.busy;return this.busy=this.load().finally(()=>this.busy=null)}
 async load(){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),this.timeout);let wait=0;
  try{const r=await this.fetch(apiURL(),{signal:ac.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(r.status===429){wait=H;throw Error('HTTP 429')}const j=await r.json().catch(()=>null);if(!r.ok)throw Error(j?.reason||'HTTP '+r.status);this.d=parse(j);this.at=this.now();this.ok=true;this.fail=0;this.err='';this.next=this.at+H;this.save();return true}
  catch(e){this.ok=false;this.fail++;this.err=e.name==='AbortError'?'vaxt bitdi':String(e.message||e);this.next=this.now()+(wait||Math.min(H,5*MIN*2**(this.fail-1)));this.save();return false}
  finally{clearTimeout(tm)}}}
export const MODES=[['live','Canlı'],['clear','Açıq'],['cloudy','Buludlu'],['rain','Yağış'],['heavy','Güclü yağış'],['storm','Tufan və ildırım'],['fog','Duman'],['snow','Qar']];
const MAN={clear:{cloud:.08,rain:0,snow:0,vis:20000,k:1},cloudy:{cloud:.85,rain:0,snow:0,vis:15000,k:1},rain:{cloud:.95,rain:3,snow:0,vis:6000,k:1.2,hum:92},heavy:{cloud:1,rain:18,snow:0,vis:1800,k:1.6,hum:96},storm:{cloud:1,rain:22,snow:0,vis:1600,k:2.2,hum:97,storm:true},fog:{cloud:.9,rain:0,snow:0,vis:130,k:.2,hum:99},snow:{cloud:1,rain:0,snow:1.5,vis:1500,k:1,hum:92}};
export const NEUTRAL={temp:15,hum:50,cloud:0,rain:0,snow:0,depth:0,vis:20000,wind:{x:0,z:0,speed:0,gust:0},code:null};
export function snowAllowed(temp,t){const m=new Date(t+4*H).getUTCMonth();return temp<=2&&(m>=10||m<=2)} // Gürcüstan vaxtı, noyabr–mart
// əl rejimi: temperatur və külək canlı məlumatdan, qalanı seçimdən
export function manual(mode,b){const m=MAN[mode]||MAN.clear,w=b.wind,s=clamp(w.speed||2,1,mode==='fog'?1.5:20)*m.k,l=Math.hypot(w.x,w.z),x=l?w.x/l:.8,z=l?w.z/l:.6;return{...b,...m,hum:m.hum??Math.min(b.hum,70),temp:m.rain?Math.max(2,b.temp):b.temp,depth:0,code:null,wind:{x:x*s,z:z*s,speed:s,gust:s*1.5}}}
export function label(w){return w.snow>.05&&w.snow>=w.rain?'Qar':w.storm||w.code>=95&&w.code<=99?'Tufan, ildırım':w.rain>=7?'Güclü yağış':w.rain>.05?'Yağış':w.vis<1000?'Duman':w.cloud>.7?'Buludlu':w.cloud>.3?'Az buludlu':'Açıq'}
// Şüşəsilən: bir gediş-gəliş ph 0..1, angle 0 (yatıq) .. 1 (ən yuxarı)
export class Wiper{
 constructor(){this.mode='auto';this.ph=1;this.T=1.25;this.since=99;this.gap=99;this.n=0;this.speed=0}
 get on(){return this.ph<1} get angle(){return .5-.5*Math.cos(2*Math.PI*this.ph)}
 update(dt,rain,drops=0,power=true){const m=this.mode;let pause=-1;if(power&&m!=='off'){if(m==='slow')pause=0;else if(m==='fast')pause=-2;else if(rain>.05)pause=rain<1?4:rain<4?1.4:rain<10?0:-2;else if(drops>.25)pause=3}
  if(this.ph<1){this.ph+=dt/this.T;if(this.ph>=1){this.since=(this.ph-1)*this.T;this.ph=1;this.n++}}
  else{this.since+=dt;if(pause!==-1&&this.since>=Math.max(0,pause)){this.gap=this.since;this.T=pause===-2?.8:1.25;this.ph=0}}
  this.speed=pause===-1?0:pause===-2?3:pause===0?2:1;return this.angle}
 // a hündürlüyündəki nöqtə neçə saniyə əvvəl silinib (şeyderdəki düsturun eynisi)
 age(a){const q=Math.acos(1-2*clamp(a,0,1))/(2*Math.PI),T=this.T;return this.ph>=1?q*T+this.since:this.ph>=1-q?(this.ph-1+q)*T:this.ph>=q?(this.ph-q)*T:(this.ph+q)*T+this.gap}}
