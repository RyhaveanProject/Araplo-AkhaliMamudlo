// Günəş və ayın həqiqi yeri (NOAA / Meeus), oyunun saatı. E.t, E.sun, E.moon, E.night yazan yeganə modul.
import {E} from './envstate.js';
export const LAT=41.36,LON=44.87,TZ=4;              // kəndlər; Gürcüstan UTC+4, yay vaxtı yoxdur
const R=Math.PI/180,sn=d=>Math.sin(d*R),cs=d=>Math.cos(d*R),tn=d=>Math.tan(d*R),asn=x=>Math.asin(Math.max(-1,Math.min(1,x)))/R,w360=d=>((d%360)+360)%360,DAY=864e5;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const cent=ms=>(ms/DAY+2440587.5-2451545)/36525;
// ekliptik uzunluq, meyl, vaxt tənliyi (dəq), düz doğuş
function solar(ms){const T=cent(ms),L0=w360(280.46646+T*(36000.76983+T*.0003032)),m=357.52911+T*(35999.05029-.0001537*T),e=.016708634-T*(.000042037+.0000001267*T);
 const C=sn(m)*(1.914602-T*(.004817+.000014*T))+sn(2*m)*(.019993-.000101*T)+sn(3*m)*.000289,om=125.04-1934.136*T,lam=L0+C-.00569-.00478*sn(om),eps=23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*cs(om);
 const y=tn(eps/2)**2,eq=4/R*(y*sn(2*L0)-2*e*sn(m)+4*e*y*sn(m)*cs(2*L0)-.5*y*y*sn(4*L0)-1.25*e*e*sn(2*m));
 return{dec:asn(sn(eps)*sn(lam)),eq,lam,eps}}
// atmosfer sınması, dərəcə (NOAA)
const refr=h=>h>85?0:h>5?(58.1/tn(h)-.07/tn(h)**3+.000086/tn(h)**5)/3600:h>-.575?(1735+h*(-518.2+h*(103.4+h*(-12.79+h*.711))))/3600:-20.774/tn(h)/3600;
function hor(dec,ha,lat,o){const alt=asn(sn(lat)*sn(dec)+cs(lat)*cs(dec)*cs(ha));o.az=w360(Math.atan2(sn(ha),cs(ha)*sn(lat)-tn(dec)*cs(lat))/R+180);o.alt=alt;return o}
const vec=o=>{o.x=sn(o.az)*cs(o.alt);o.y=sn(o.alt);o.z=-cs(o.az)*cs(o.alt);return o};   // x şərq, z cənub; az şimaldan saat əqrəbi üzrə
export function sunPos(ms,lat=LAT,lon=LON,o={}){const s=solar(ms),tst=(ms%DAY)/6e4+s.eq+4*lon;hor(s.dec,tst/4-180,lat,o);o.alt+=refr(o.alt);return vec(o)}
// yerli günün doğuş, zenit və batması (ms). Günəş doğmursa/batmırsa rise, set = null
export function sunTimes(ms,lat=LAT,lon=LON,tz=TZ,h0=-.833){const d0=Math.floor((ms+tz*36e5)/DAY)*DAY-tz*36e5,at=(k)=>{let t=d0+DAY/2;for(let i=0;i<5;i++){const s=solar(t),noon=d0+(720-4*lon-s.eq+tz*60)*6e4;if(!k){t=noon;continue}const c=(sn(h0)-sn(lat)*sn(s.dec))/(cs(lat)*cs(s.dec));if(c>1||c<-1)return null;t=noon+k*Math.acos(c)/R*4*6e4}return t};return{rise:at(-1),noon:at(0),set:at(1)}}
// Ay: Meeus-un əsas hədləri (~0.1–0.3°), paralaks düzəlişi, k = işıqlı hissə 0..1, wax = böyüyən
export function moonPos(ms,lat=LAT,lon=LON,o={}){const T=cent(ms),L=218.3164477+481267.88123421*T,D=297.8501921+445267.1114034*T,m=357.5291092+35999.0502909*T,N=134.9633964+477198.8675055*T,F=93.272095+483202.0175233*T;
 const l=L+6.288774*sn(N)+1.274027*sn(2*D-N)+.658314*sn(2*D)+.213618*sn(2*N)-.185116*sn(m)-.114332*sn(2*F)+.058793*sn(2*D-2*N)+.057066*sn(2*D-m-N)+.053322*sn(2*D+N)+.045758*sn(2*D-m)-.040923*sn(m-N)-.03472*sn(D)-.030383*sn(m+N);
 const b=5.128122*sn(F)+.280602*sn(N+F)+.277693*sn(N-F)+.173237*sn(2*D-F)+.055413*sn(2*D-N+F)+.046271*sn(2*D-N-F)+.032573*sn(2*D+F),par=.950724+.051818*cs(N)+.009531*cs(2*D-N)+.007843*cs(2*D);
 const s=solar(ms),e=s.eps,dec=asn(sn(b)*cs(e)+cs(b)*sn(e)*sn(l)),ra=Math.atan2(sn(l)*cs(e)-tn(b)*sn(e),cs(l))/R,gst=280.46061837+360.98564736629*(ms/DAY+2440587.5-2451545);
 hor(dec,w360(gst+lon-ra),lat,o);o.alt-=par*cs(o.alt);o.alt+=refr(o.alt);o.k=(1-cs(b)*cs(l-s.lam))/2;o.wax=w360(l-s.lam)<180;return vec(o)}
// süni işıq ehtiyacı 0..1: günəş üfüqə yaxınlaşanda başlayır, mülki toranlığın sonunda 1; bulud tezləşdirir
export const nightOf=(alt,cloud=0)=>1-ss(-7,1.5,alt-cloud*1.5);
// Saat. setMode: 'live' kənddə indiki an | 'fixed' seçilmiş saat (bugünkü tarixdə) | 'cycle' sürətli gün (speed: oyun dəqiqəsi / real saniyə)
export class DayNight{
 constructor(world,{mode='live',hour=13,speed=1,now=Date.now}={}){this.w=world;this.now=now;this.speed=speed;this.t=now();this.mode='live';this.h=hour;this.date=null;this.setMode(mode)}
 get base(){return this.date??this.now()}
 day0(ms=this.base){return Math.floor((ms+TZ*36e5)/DAY)*DAY-TZ*36e5}
 setMode(m){const h=this.hour;this.mode=m;if(m==='live')this.t=this.now();else if(m==='fixed')this.setHour(this.h);else this.t=this.day0()+h*36e5;this.apply(true)}
 setHour(h){this.h=((h%24)+24)%24;if(this.mode==='live')this.mode='fixed';this.t=this.day0()+this.h*36e5;this.apply(true)}
 setDate(ms){this.date=ms;if(this.mode!=='live')this.setHour(this.hour)}   // null: bugün
 // köhnə ayar: gündüz / axşam / gecə -> saat (mövsümə görə)
 setLegacy(k){this.mode='fixed';this.setHour(legacyHour(k,this.base))}
 get hour(){return((this.t+TZ*36e5)%DAY)/36e5}
 get label(){const m=Math.floor(this.hour*60+1e-6);return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
 get times(){return sunTimes(this.t)}
 get dark(){return E.night>.3||E.vis<600}            // faraları avtomatik yandırmaq üçün
 update(dt){if(this.mode==='live')this.t=this.now();else if(this.mode==='cycle')this.t+=dt*this.speed*6e4;this.apply(false,dt)}
 apply(force,dt=0){E.t=this.t;sunPos(this.t,LAT,LON,E.sun);moonPos(this.t,LAT,LON,E.moon||={});E.night=nightOf(E.sun.alt,E.cloud);this.w?.light?.(force,dt)}}
export function legacyHour(k,ms=Date.now()){if(k==='night')return 22.5;if(k!=='evening')return 13;const s=sunTimes(ms);return((s.set-36e5*.4+TZ*36e5)%DAY)/36e5}
