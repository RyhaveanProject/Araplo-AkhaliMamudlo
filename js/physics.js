// Avtomobil fizikası v5: kuza (6 sərbəstlik) + 4 yaylanmayan kütlə, birləşmiş sürüşməli təkər (relaksasiya ilə),
// mühərrik/mufta/hidrotransformator, avtomat, MCT, mexanika, hibrid (e-CVT), elektrik; ABS/EBD/TCS/ESP.
// Oxlar: x sağ, y yuxarı, −z irəli. Sükan və FS müsbət = sağa. Bütün sahələr və cihazlar: agents5/15/NEEDS.md
import {ground,terrainH} from './map.js';
import {surfaceAt,roughH} from './surface.js';
import {E} from './envstate.js';
const G=9.81,RPM=9.5493,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sgn=Math.sign,hyp=(a,b)=>Math.sqrt(a*a+b*b);
export const STEP=1/240;const MAXH=1/145;
// səth növü üzrə təkər: sərtlik əmsalı və əyri forması (1.5 asfalt: pikdən sonra enir; 1.15 yumşaq səth: enmir)
const STIFF=[1,.6,.5,.5],SHAPE=[1.5,1.25,1.18,1.15],PEAK=SHAPE.map(c=>c*Math.tan(Math.PI/2/c));
const env0={ground,surfaceAt,roughH};
// CARS sətrindən hesabi parametrlər (yeni sahələr yoxdursa, köhnələrdən təxmin olunur)
function derive(C){const m=C.mass+75,b=C.wd,T=Math.max(...C.torque.map(t=>t[1])),et=C.engineType||(C.hybrid?'hybrid':T/C.hp>1.25?'turbo':'na'),
 gt=C.gearboxType||(C.ev?'ev':C.cvt?'ecvt':C.hp<100?'mt':C.id==='amg'?'mct':'at'),big=C.hp>200,mF=C.mUF||m*.024+2,mR=C.mUR||m*.024+2,na=et==='turbo'?C.naFrac??.6:1,disp=C.disp||T/(et==='turbo'?150:et==='sc'?125:80);
 const K={m,T,et,gt,ms:m-2*mF-2*mR,mF,mR,na,disp,lag:C.lag??(et==='turbo'?.3:0),Ie:C.Ie||(.05+disp*.045)*(gt==='at'?1.25:1),eff:C.eff??(gt==='mt'?.93:gt==='ev'?.96:C.drive==='AWD'?.87:.9),stall:C.convStall||(et==='turbo'?2300:2100),TR:C.convTR||1.9,cl:C.clutchMax||T*(gt==='mt'?1.6:1.5),
  split:C.split??(C.drive==='FWD'?1:C.drive==='RWD'?0:.4),J:C.J||[m*C.wb*C.wb*.205,m*C.wb*C.wb*.222,m*C.tr*C.tr*.155],kT:C.kT||(C.hp<100?185000:big?250000:210000),cK:C.cK||22,cA:C.cA||17,ls:C.lsens??.1,
  dB:C.dBump??.7,dR:C.dReb??1.3,arbR:C.arbR??C.arb*.55,tB:C.travB??.085,tR:C.travR??.085,rcF:C.rcF??.05,rcR:C.rcR??(gt==='mt'?.2:.1),aD:C.antiD??.2,aS:C.antiS??.3,sR:C.sRatio||16,bb:C.bb??clamp(b+.14,.55,.78),
  clF:C.clF??.05,clR:C.clR??.06,vlim:C.vlim??(C.top===250||C.hybrid?C.top:0),aids:C.aids||{abs:true,tcs:true,esp:true},drF:C.trF||C.tr,drR:C.trR||C.tr};
 const d=C.diff||{};K.difF=d.f||{pre:12,lock:.04};K.difR=d.r||{pre:big?30:12,lock:C.id==='amg'?.3:.05};K.difC=d.c||{pre:120,lock:.6};
 K.cTC=Math.max(60,tq(C,K.stall)*(na<1?.8:1))/(K.stall/RPM)**2;K.Bmax=Math.max(C.brake,1.3*C.mu*m*G*C.rW);
 if(gt==='ecvt')K.hyb={ice:73,sys:100,batt:27,Fmax:1750,regen:25,soc0:.6,kWh:1.3,...(C.hyb||{})};
 if(gt==='ev')K.ev={kw:C.hp*.7355,T:T,ratio:C.final||9.73,regenKw:60,regenG:.2,creep:450,kWh:85,Im:.06,...(C.ev||{})};
 K.upLo=C.idle+(et==='na'?1350:850);return K}
function tq(C,r){const T=C.torque,n=T.length;if(r<=T[0][0])return T[0][1]*(T[0][0]>200?clamp(r/T[0][0],.3,1):1);for(let i=1;i<n;i++)if(r<=T[i][0])return lerp(T[i-1][1],T[i][1],(r-T[i-1][0])/(T[i][0]-T[i-1][0]));return T[n-1][1]*clamp(1-(r-T[n-1][0])/500,0,1)}
export class Vehicle{
 constructor(C,AF,AR){this.C=C;this.p=[0,0,0];this.q=[0,0,0,1];this.v=[0,0,0];this.w=[0,0,0];const K=this.K=derive(C),m=this.m=K.m,b=C.wd;this.env=null;
  this.za=-(1-b)*C.wb;this.zb=b*C.wb;this.zoff=(AF+AR)/2-(this.za+this.zb)/2; // KM → model mərkəzi
  this.I=K.J;const mk=(s,z,f)=>{const load=m*G*(f?b:1-b)/2,k=f?C.kF:C.kR,mu=f?K.mF:K.mR,st=load-mu*G;return{x:s*(f?K.drF:K.drR)/2,z,f,load,st,mu,k,c:f?C.cF:C.cR,La:1.3*st/k,Rf:C.rW+load/K.kT,Iw:C.Iw||.6*C.rW*C.rW*(C.rW>.35?33:C.rW>.32?25:17),
    w:0,rot:0,comp:0,cv:0,len:0,N:load,on:false,sx:0,sy:0,sn:0,slip:0,slipN:0,surf:0,steer:0,abs:1,ab:0,ux:0,uy:0,FL:0,FS:0,mu_:1,Tb:0,hot:20,
    drv:C.drive==='AWD'||(C.drive==='FWD')===!!f,sh:0,ax:0,ay:0,az:0,cx:0,cy:0,cz:0,dx:0,dy:0,dz:0,tx:0,ty:0,tz:0,gx:0,gy:1,gz:0,ud:1,Fs:0,Im:1,X:0,cap:1,pk:.12,rot0:0,len0:0,st0:0}};
  this.W=[mk(-1,this.za,1),mk(1,this.za,1),mk(-1,this.zb,0),mk(1,this.zb,0)];for(const o of this.W){o.sh=o.drv?(o.f?K.split:1-K.split)/2:0;this._len(o)}
  this.in={thr:0,brk:0,hb:0,steer:0,clutch:0,starter:0};this.gear=1;this.mode='D';this.assist={abs:true,tcs:true,esp:true};this.act={abs:0,tcs:0,esp:0};this.manual=false;this.autoClutch=true;this.sport=false;
  this.hit=0;this.g=[0,0,0];this.speed=0;this.engineOn=true;this.ev=K.gt==='ev';this.Tc=E.temp??15;this.fuel=0;this.soc=K.hyb?K.hyb.soc0:.8;this.p0=[0,0,0];this.q0=[0,0,0,1];this._f=[0,0,0];this._s={s:0,mu:1,roll:.013};this._b=[0,0,0,0];this._acc=0;this._reset()}
 _reset(){const C=this.C;this.rpm=this.ev?0:C.idle;this.we=this.rpm/RPM;this.shiftT=0;this.shDir=0;this.tSh=9;this.eng=1;this.lk=0;this.load=0;this.boost=0;this.ii=0;this.cut=false;this.tcsC=1;this.espCut=0;this.espF=0;this.ped=0;this.steerAng=0;this.rack=0;this.sat=0;this.thrEff=0;this.Te=0;this.Tw=0;this.kw=0;this.iceOn=false;this.iceT=0;this.driftAng=0;this.maxSlip=0;this.onN=4;this.up=1;this.muAvg=1;this.hit=0;this.holdT=0;this.crank=0;this.stalled=false;this.g.fill(0);for(const o of this.W){o.w=o.comp=o.cv=o.ux=o.uy=o.FL=o.FS=o.Fs=0;o.N=o.load;o.abs=1;o.ab=0;this._len(o)}}
 _len(o){o.len=this.C.cgh-.06-this.C.rW-o.comp}
 _save(){for(let i=0;i<3;i++)this.p0[i]=this.p[i];for(let i=0;i<4;i++){this.q0[i]=this.q[i];const o=this.W[i];o.rot0=o.rot;o.len0=o.len;o.st0=o.steer}}
 fwd(o=[0,0,0]){const[x,y,z,w]=this.q;o[0]=-2*(x*z+w*y);o[1]=-2*(y*z-w*x);o[2]=-(1-2*(x*x+y*y));return o}
 place(x,z,yaw){const g=this.env.ground(x,z),e=1.2,h=g.h,sx=(this.env.ground(x+e,z).h-this.env.ground(x-e,z).h)/2/e,sz=(this.env.ground(x,z+e).h-this.env.ground(x,z-e).h)/2/e;
  this.p[0]=x;this.p[1]=h+this.C.cgh+.02;this.p[2]=z; // yerin mailliyinə görə qoyulur
  const fs=-Math.sin(yaw)*sx-Math.cos(yaw)*sz,rs=Math.cos(yaw)*sx-Math.sin(yaw)*sz,a=Math.atan(fs)/2,r=Math.atan(rs)/2,cy=Math.cos(yaw/2),sy=Math.sin(yaw/2),ca=Math.cos(a),sa=Math.sin(a),cr=Math.cos(r),sr=Math.sin(r);
  const q0=cy*sa,q1=sy*ca,q2=-sy*sa,q3=cy*ca;this.q[0]=q0*cr+q1*sr;this.q[1]=q1*cr-q0*sr;this.q[2]=q2*cr+q3*sr;this.q[3]=q3*cr-q2*sr;this.v.fill(0);this.w.fill(0);this.gear=1;if(Number.isFinite(x+z+yaw))this.safe=[x,z,yaw];this._reset();this._save()}
 get yaw(){const f=this.fwd();return Math.atan2(-f[0],-f[2])}
 torque(r){return tq(this.C,r)}
 warm(){this.Tc=90}
 get env(){return this._env}
 set env(e){this._env={...env0,...e}} // {ground,surfaceAt,roughH} istənilən hissəsi əvəz oluna bilər
 driven(o){return o.drv}
 nd(){return this.C.drive==='AWD'?4:2}
 has(k){return!!this.assist[k]&&this.K.aids[k]!==false}
 get single(){const g=this.K.gt;return g==='ecvt'||g==='ev'}
 ratio(){const C=this.C,g=this.K.gt,m=this.mode;if(m==='N'||m==='P')return 0;if(g==='ev')return(m==='R'?-1:1)*this.K.ev.ratio;if(g==='ecvt')return m==='R'?-9:9;return(m==='R'?-C.rev:C.gears[this.gear-1])*C.final}
 wheelRpm(){let s=0;for(const o of this.W)s+=o.w*o.sh;return s*RPM}
 // Ötürmə seçimi; qaytarır: true | 'brake' (P-dən çıxmaq üçün əyləc) | 'speed' (əvvəl dayan)
 select(m){if(m===this.mode)return true;const v=this.speed;if(this.mode==='P'&&this.in.brk<.1&&this.K.gt!=='mt')return'brake';if(m==='P'&&Math.abs(v)>1||m==='R'&&v>1.5||(m==='D'||m==='S')&&v<-1.5)return'speed';this.sport=m==='S';this.mode=m==='S'?'D':m;this.gear=1;if(this.K.gt==='mt')this.eng=0;return true}
 shift(d){const C=this.C,K=this.K;if(this.single)return false;const n=clamp(this.gear+d,1,C.gears.length);if(n===this.gear)return false;const er=Math.abs(this.wheelRpm())*C.gears[n-1]*C.final;if(n<this.gear&&er>C.red*1.03)return false;
  this.shDir=n>this.gear?1:-1;this.gear=n;this.shiftT=C.shift;this.tSh=0;this.eng=0;this.shifted=d;return true}
 start(){if(this.engineOn||this.single){this.engineOn=true;return true}if(this.K.gt!=='mt'&&this.mode!=='P'&&this.mode!=='N'&&this.in.brk<.1)return false;this._auto=true;return true}
 stop(){this.engineOn=false;this._auto=false;this.crank=0}
 // sabit addımlı irəliləyiş; qaytarır alpha (pose üçün)
 advance(dt,obst,cars){this._acc=Math.min(this._acc+(dt>0?dt:0),.07);while(this._acc>=STEP){this._acc-=STEP;this.step(STEP,obst,cars)}return this._acc/STEP}
 // iki addım arası: {p,q,len[4],rot[4],steer[4]}
 pose(a,o=this._o||={p:[0,0,0],q:[0,0,0,1],len:[0,0,0,0],rot:[0,0,0,0],steer:[0,0,0,0]}){for(let i=0;i<3;i++)o.p[i]=lerp(this.p0[i],this.p[i],a);let d=0,l=0;for(let i=0;i<4;i++)d+=this.q0[i]*this.q[i];for(let i=0;i<4;i++){o.q[i]=lerp(d<0?-this.q0[i]:this.q0[i],this.q[i],a);l+=o.q[i]**2;const w=this.W[i];o.len[i]=lerp(w.len0,w.len,a);o.rot[i]=lerp(w.rot0,w.rot,a);o.steer[i]=lerp(w.st0,w.steer,a)}l=1/Math.sqrt(l);for(let i=0;i<4;i++)o.q[i]*=l;return o}
 step(dt,obst,cars){if(!(dt>0))return;dt=Math.min(dt,.1);this._save();const n=Math.ceil(dt/MAXH-1e-6),h=dt/n;for(let i=0;i<n;i++)this._sub(h,obst,cars)}

 // ---------- güc aqreqatı. Nəticə: Tw (çarxlara ümumi moment), ya da mufta üçün _R,_cap,_Tt,_Tp (həll _sub-da)
 _power(dt,vf){const C=this.C,K=this.K,I=this.in,av=Math.abs(vf);let thr=clamp(+I.thr||0,0,1);const mode=this.mode;this._R=0;this._cap=0;this._Tt=0;this._Tp=0;this.Tw=0;this._reg=0;this.tSh+=dt;
  if(C.top&&K.vlim&&!this.nolim)thr*=clamp((K.vlim+1-av*3.6)/3,0,1);
  if(mode==='R'&&K.gt==='at')thr*=clamp((12-av)/3,0,1); // arxaya sürət həddi (təxmini ~40 km/saat)
  // TCS: qaz kəsilməsi
  if(this.has('tcs')&&thr>.03){let s=0;for(const o of this.W)if(o.drv&&o.on)s=Math.max(s,o.sx*Math.max(Math.abs(o.vl),2.2)*(mode==='R'?-1:1)/(o.pk*Math.abs(o.vl)+.1+.5*clamp(1-av/6,0,1)));const ds=clamp((s-(this._ts??s))/dt,-20,20);this._ts=s;this.tcsC=clamp(this.tcsC+((s>1?-Math.min(s-1,1.5)*9:5*(1-s))-(s>.7?ds*.25:0))*dt,av<4?.2:.04,1);this.act.tcs=lerp(this.act.tcs,this.tcsC<.9?1:0,.08)}else{this.tcsC=Math.min(1,this.tcsC+dt*4);this.act.tcs*=.95}
  const red=this.tcsC*(1-this.espCut);const wm=Math.abs(this.wheelRpm())/RPM,ped=this.ped;
  // R/D yalnız uyğun istiqamətdə qoşulur
  const bad=mode==='R'&&vf>2.2||mode==='D'&&vf<-2.2&&K.gt==='mt',drive=(mode==='D'||mode==='R')&&!bad,dir=mode==='R'?-1:1;
  if(K.gt==='ev'){const e=K.ev,Tm=Math.min(tq(C,wm*e.ratio*RPM)*e.ratio,e.kw*1000/Math.max(wm,1))*(this.soc>.01?1:0)*(mode==='R'?.5*clamp((7+vf)/1.5,0,1):1);let t=0;if(drive&&this.engineOn){const lift=clamp(1-thr/.06,0,1),p=clamp((thr-.06)/.94,0,1),fv=vf*dir;t=Math.pow(p,1.05)*Tm*red;
     const rg=Math.min(e.regenG*K.m*G*C.rW,e.regenKw*1000/Math.max(wm,1))*clamp((fv-.8)/4,0,1)*lift*(this.soc<.97?1:.1)*(this.act.abs>.3?.3:1);t-=rg;if(fv<2)t+=e.creep*clamp(1-fv/1.9,0,1)*clamp(1-ped*6,0,1)*(1-I.hb)*(thr>.06?0:1)}
    this.load+=(t-this.load)*Math.min(1,dt/.03);this.Tw=this.load*dir;this.rpm=wm*e.ratio*RPM;this.we=0;this.kw=this.load*wm/1000*(mode==='R'?1:1);this.soc=clamp(this.soc-(this.kw*(this.kw>0?1.08:.9)+.4)*dt/3600/e.kWh,0,1);this.thrEff=clamp(Math.abs(this.load)/(e.T*e.ratio),0,1);this.ev=true;return}
  if(K.gt==='ecvt'){const h=K.hyb,fv=vf*dir;let P=0,F=0;if(drive&&this.engineOn){const Pmax=mode==='R'?30:h.sys*.93*(this.soc>.38?1:.8);F=Math.pow(thr,.9)*Math.min(h.Fmax*(mode==='R'?.6:1),Pmax*1000/Math.max(wm,1))*red;P=F*wm/1000}
    // benzin mühərriki: lazım olanda işə düşür
    const need=drive&&(P>11||av>20||this.soc<.42)||this.Tc<45&&this.engineOn;if(need){this.iceOn=true;this.iceT=0}else if((this.iceT+=dt)>1.2)this.iceOn=false;if(!this.engineOn)this.iceOn=false;
    const pi=this.iceOn?clamp(P-(P>45?h.batt:0)+(.6-this.soc)*60,0,h.ice):0,tgt=this.iceOn?Math.max(C.idle+clamp(40-this.Tc,0,40)*8,clamp(1000+pi*57.5,1000,C.red)):0;this.rpm+=clamp(tgt-this.rpm,-3800*dt,3000*dt);this._ice=(this._ice||0)+(pi-(this._ice||0))*Math.min(1,dt*2.2);
    F=Math.min(F,(h.batt+this._ice)*1000/Math.max(wm,1)*.94);let t=F,bk=0;
    if(drive){if(thr<.03)t-=Math.min(.045*K.m*G*C.rW,15000/Math.max(wm,1))*clamp((fv-1.5)/3,0,1);if(fv<1.9&&thr<.05)t+=300*clamp(1-fv/1.8,0,1)*clamp(1-ped*6,0,1)*(1-I.hb);
     if(ped>.01&&fv>1.5&&this.act.abs<.2){bk=Math.min(ped*K.Bmax,h.regen*1000/Math.max(wm,1),.22*K.m*G*C.rW)*clamp((fv-1.5)/2.5,0,1)*(this.soc<.79?1:.1);t-=bk}}
    this._reg=bk;this.load+=(t-this.load)*Math.min(1,dt/.05);this.Tw=this.load*dir;this.kw=this.load*wm/1000;this.ev=!this.iceOn;const pb=this.kw-this._ice;this.soc=clamp(this.soc-pb*(pb>0?1.1:.85)*dt/3600/h.kWh,.2,.8);this.fuel+=this._ice*dt/3600*.23;this._warm(dt,this._ice);this.thrEff=this.iceOn?clamp(this._ice/h.ice,0,1):0;this.we=this.rpm/RPM;return}
  // --- daxili yanma mühərriki
  const mt=K.gt==='mt',at=K.gt==='at',R=drive?this.ratio():0,er=Math.max(0,this.wheelRpm()*R);this.shiftT=Math.max(0,this.shiftT-dt);const sh=this.shiftT>0;
  if(drive&&mode==='D')this._auto_(dt,thr,er);
  let th=thr*red;const cold=clamp((80-this.Tc)/80,0,1.3);
  // mexanika: ötürmə dəyişəndə qaz buraxılır, aşağı keçiddə dövr uyğunlaşdırılır
  if(!at&&sh){const tg=Math.abs(this.wheelRpm()*R);th=this.shDir<0&&(this.autoClutch||!mt)?(this.rpm<tg?.6:0):mt?0:th*.6}
  const rpm=this.rpm,k=rpm/1000,Tf=K.disp*(9+3.2*k)*(1+.9*cold),idle=C.idle+clamp(60-this.Tc,0,60)*(mt?9:7);
  const ld=1-Math.pow(1-th,(mt?1.75:1.6)-.7*clamp(rpm/C.red,0,1));this.load+=(ld-this.load)*Math.min(1,dt/(ld>this.load?.07:.045));
  if(K.na<1){const bt=Math.sqrt(this.load)*clamp((rpm-900)/700,0,1),tl=K.lag*clamp(2500/Math.max(rpm,700),.35,2.2);this.boost+=(bt-this.boost)*Math.min(1,dt/(bt>this.boost?tl:.25))}
  const Tc_=tq(C,rpm)*(K.na+(1-K.na)*this.boost)*(1-.07*cold);if(rpm>C.red+30)this.cut=true;else if(rpm<C.red-60)this.cut=false;
  let Te;if(this.engineOn){const er_=idle-rpm;this.ii=er_<-180?0:clamp(this.ii+er_*dt*K.T*.012,0,K.T*.45);const Ti=er_<-180?0:clamp(Tf+er_*K.T*.0035+this.ii,0,K.T*.6);const lf=Tf/(Tc_+Tf)*clamp(this.load/.12,0,1);Te=(this.cut?0:Math.max((lf+(1-lf)*this.load)*(Tc_+Tf),Ti))-Tf;
    if(rpm<C.idle*.42){if(mt&&!this.autoClutch){this.engineOn=false;this.stalled=true;this.crank=0}}}
  else{Te=-Tf*(rpm>5?1:0);const st=(I.starter>.5||this._auto)&&(at?mode==='P'||mode==='N'||ped>.05:true);if(st){if(rpm<240)Te=K.T*.35+Tf;this.crank+=dt;if(this.crank>.55+cold*.8){this.engineOn=true;this.engineStart=true;this.stalled=false;this._auto=false;this.we=Math.max(this.we,C.idle*.8/RPM);this.ii=Tf*.5}}else{this.crank=0;if(mt&&R&&rpm>550&&er>550)this.engineOn=true}}
  this.Te=Te;this.thrEff=this.engineOn&&!this.cut?clamp(this.load*(sh&&!at?.3:1),0,1):0;this.kw=Te*this.we/1000;if(this.engineOn)this.fuel+=Math.max(0,Te+Tf)*this.we/1000*dt/3600*.24;this._warm(dt,this.engineOn?Math.max(0,Te+Tf)*this.we/1000:0);
  this._R=R;if(!R){return}
  if(at){const we=Math.max(this.we,5),wt=this.wheelRpm()*R/RPM,sr=wt/we;let Tp,tr=1;
    if(sr<=1){const s=Math.max(sr,0);Tp=K.cTC*we*we*(1-.2*s-.8*Math.pow(s,8));tr=s<.87?lerp(K.TR,1,s/.87):1;if(thr<.02)Tp*=ped>.05&&av<1?.35:.7}else Tp=-K.cTC*we*we*Math.min(1,(sr-1)*4)*.5;
    const on=er>1200+thr*650&&!(sh&&this.shDir<0),off=er<1050+thr*350;if(off||sh&&this.shDir<0)this.lk=Math.max(0,this.lk-dt*9);else if(on)this.lk=Math.min(1,this.lk+dt*3.5);
    this._Tp=Tp;this._Tt=Tp*tr;this._cap=this.engineOn?sh?Math.min(1,this.lk)*(Math.abs(Te)*1.15+.25*K.T):K.cl*this.lk*this.lk:0;return}
  if(mt&&!this.autoClutch){this._cap=K.cl*Math.pow(1-clamp(+I.clutch||0,0,1),2);return}
  // avtomatik mufta (MCT və ya köməkçi ayaq)
  if(mt&&sh){this._cap=0;return}this.eng=Math.min(1,this.eng+dt/(mt?.3:.12));const sy=er>C.idle*1.15;let cap=sy?K.cl*this.eng*this.eng:K.cl*this.eng*Math.pow(clamp((rpm-C.idle*.92)/(500+2300*thr),0,1),1.4)*(thr>.02||er>C.idle*.7?1:0);if(!mt){if(!sy)cap*=.35+.65*this.tcsC;if(sh)cap=this.shDir>0?Math.abs(Te)*1.1+.35*K.T:.12*K.T;if(thr<.02&&!sy)cap=ped>.05||I.hb?0:.07*K.T*clamp(1-er/C.idle,0,1)}
  if(!this.engineOn&&!sy)cap=0;if(mt&&thr<.02&&er<C.idle*.95)cap=0;this._cap=cap}
 _warm(dt,kw){const a=E.temp??15;this.Tc+=(kw*.55*(this.Tc<88?1:.0)+(kw>0?1.2:0)*(this.Tc<88?1:0)-(this.Tc-a)*(this.Tc>90?.06:.012))*dt*.016*(1400/this.m)}
 // avtomat keçid xəritəsi: qaz + dövr, histerezis, kickdown, döngədə saxlama
 _auto_(dt,thr,er){const C=this.C,K=this.K,n=C.gears.length,g=this.gear;if(this.shiftT>0)return;
  if(this.manual){if(K.gt!=='mt'&&g>1&&er<C.idle*1.05&&this.tSh>.4)this.shift(-1);return}
  const t=clamp(thr+(this.sport?.3:0),0,1),hi=C.red*.968,up=lerp(K.upLo,hi,Math.pow(t,1.35)),step=g<n?C.gears[g-1]/C.gears[g]:1,down=g>1?C.gears[g-2]/C.gears[g-1]:1;
  const dn=Math.min(lerp(C.idle+300+(K.et==='na'?250:0),C.red*.6,Math.pow(t,1.5)),up/down*.84);let spin=false;for(const o of this.W)if(o.drv&&Math.abs(o.sx)>.25)spin=true;
  const lat=Math.abs(this.g[0])>.45&&er<hi;if(g<n&&er>up&&!spin&&!lat&&(thr>.02||er>C.red*.55)){this.holdT+=dt;if(this.holdT>.1&&this.tSh>.35){this.holdT=0;this.shift(1)}}
  else{this.holdT=0;const br=this.ped>.3?1.35:1;if(g>1&&er<dn*br&&er*down<C.red*.9&&this.tSh>(thr>.8?.25:.7)){let d=-1;if(thr>.8)while(g+d>1&&er*C.gears[g+d-2]/C.gears[g-1]<C.red*.72)d--;if(this.ped>.05&&this.C.rW*er/RPM/Math.abs(this.ratio())<2)d=1-g;this.shift(d)}}}

 _sub(dt,obst,cars){const C=this.C,K=this.K,I=this.in,q=this.q,p=this.p,v=this.v,w=this.w,m=this.m,W=this.W,V=this.env,B=this._b;
  const x=q[0],y=q[1],z=q[2],s=q[3],R0=1-2*(y*y+z*z),R1=2*(x*y-s*z),R2=2*(x*z+s*y),R3=2*(x*y+s*z),R4=1-2*(x*x+z*z),R5=2*(y*z-s*x),R6=2*(x*z-s*y),R7=2*(y*z+s*x),R8=1-2*(x*x+y*y);
  const fx=-R2,fy=-R5,fz=-R8,rx=R0,ry=R3,rz=R6,ux=R1,uy=R4,uz=R7;
  const vf=v[0]*fx+v[1]*fy+v[2]*fz,vr=v[0]*rx+v[1]*ry+v[2]*rz,av=Math.abs(vf),sp=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]);this.speed=vf;
  let Fx=0,Fy=0,Fz=0,Tx=0,Ty=0,Tz=0;const add=(a,b,c,X,Y,Z)=>{Fx+=a;Fy+=b;Fz+=c;Tx+=Y*c-Z*b;Ty+=Z*a-X*c;Tz+=X*b-Y*a};
  // hava: küləyə nisbətən sürət, yan sahə, qaldırma
  {const ex=v[0]-(E.wind?.x||0),ez=v[2]-(E.wind?.z||0),ey=v[1],a=ex*fx+ey*fy+ez*fz,l=ex*rx+ey*ry+ez*rz,V_=Math.sqrt(ex*ex+ey*ey+ez*ez),h=.6*C.A*V_,D=h*C.cd*a,S=h*1.9*l,L=.6*C.A*a*a;add(-D*fx-S*rx,-D*fy-S*ry,-D*fz-S*rz,ux*.05+fx*.1,uy*.05+fy*.1,uz*.05+fz*.1);
   const LF=K.clF*L,LR=K.clR*L;add(ux*LF,uy*LF,uz*LF,-fx*this.za,-fy*this.za,-fz*this.za);add(ux*LR,uy*LR,uz*LR,-fx*this.zb,-fy*this.zb,-fz*this.zb)}
  this.ped+=(clamp(+I.brk||0,0,1)-this.ped)*Math.min(1,dt/.06);const ped=this.ped;
  this._power(dt,vf);
  // --- sükan: çarx bucağı hədəfi, sürətə görə hədd, reyka sürəti, qaytarma momenti, elastiklik
  const mu0=C.mu*this.muAvg,si=clamp(+I.steer||0,-1,1),free=Math.abs(si)<.01,maxS=C.steer;let lim=maxS,beta=av>4?Math.atan2(vr,av):0;if(this.steerAssist!==false){const e=this.has('esp');lim=Math.min(maxS,Math.atan(C.wb*mu0*G*(e?.95:.8)/Math.max(av*av,9))+(e?.095:.06))};
  let tgt=si*lim;if(this.steerAssist!==false&&vf>6&&Math.abs(beta)>.07)tgt+=clamp((beta-.07*sgn(beta))*.7,-.35,.35);tgt=clamp(tgt,-maxS,maxS);const rate=16/K.sR*(free?lerp(.45,1,clamp(av/5,0,1)):1)*dt;this.rack+=clamp(tgt-this.rack,-rate,rate);
  const Mz=(W[0].Mz||0)+(W[1].Mz||0);this.sat+=(Mz/K.sR-this.sat)*Math.min(1,dt*25);this.steerAng=clamp(this.rack-this.sat*K.sR*1.6e-5,-maxS,maxS);const tw=Math.tan(this.steerAng);
  // --- ESP
  const yr=w[0]*ux+w[1]*uy+w[2]*uz;B[0]=B[1]=B[2]=B[3]=0;this.espCut*=Math.exp(-dt*7);let eA=0;
  if(this.has('esp')&&vf>6&&!(I.hb>.1)){const mx=mu0*G/av*.97,ref=-clamp(vf*tw/(C.wb*(1+av*av/900)),-mx,mx);this.espR=(this.espR??ref)+(ref-(this.espR??ref))*Math.min(1,dt*9);const e=yr-this.espR,over=Math.abs(yr)>Math.abs(this.espR)||yr*this.espR<0,th=over?.10+.5/av:.3+1/av;if(Math.abs(e)>th)eA=clamp((Math.abs(e)-th)*3.2,0,1);if(over&&Math.abs(beta)>.1&&beta*yr>0)eA=Math.max(eA,clamp((Math.abs(beta)-.1)*5,0,1));this.espF+=(eA-this.espF)*Math.min(1,dt*22);if(this.espF>.02){if(over){B[e>0?1:0]=this.espF*K.Bmax*.3}else B[e>0?3:2]=this.espF*K.Bmax*.12;this.espCut=Math.max(this.espCut,this.espF*.85)}}else{this.espF*=.9;this.espR=undefined}
  this.act.esp=lerp(this.act.esp,eA>.1?1:0,eA>.1?.3:.03);
  // --- çarxlar, 1-ci keçid: təmas, normal yük, təkər qüvvəsi
  let onN=0,mus=0,maxC=0,absA=0,maxSlip=0;const S=this._s;
  for(let i=0;i<4;i++){const o=W[i],sd=o.x<0?1:-1;o.steer=o.f?Math.atan(tw/(1+sd*tw*C.tr/2/C.wb)):0;
   const ly=C.rW-C.cgh+o.comp,ax=o.ax=R0*o.x+R1*ly+R2*o.z,ay=o.ay=R3*o.x+R4*ly+R5*o.z,az=o.az=R6*o.x+R7*ly+R8*o.z,wx=p[0]+ax,wy=p[1]+ay,wz=p[2]+az;
   const g=V.ground(wx,wz,wy),gh=g.h,br=g.br;V.surfaceAt(wx,wz,g,S);const gs=o.surf=S.s??g.s??0,e=.5;let gx,gz;
   if(br||g.lf||V.ground!==ground){gx=V.ground(wx-e,wz,wy).h-V.ground(wx+e,wz,wy).h;gz=V.ground(wx,wz-e,wy).h-V.ground(wx,wz+e,wy).h;if(gx>.9||gx<-.9)gx=0;if(gz>.9||gz<-.9)gz=0}else{gx=terrainH(wx-e,wz)-terrainH(wx+e,wz);gz=terrainH(wx,wz-e)-terrainH(wx,wz+e)}
   const gy=1/Math.sqrt(gx*gx+1+gz*gz);gx*=gy;gz*=gy;
   // təkər profilinin səthi örtməsi: 5 nöqtə
   const hl=hyp(fx,fz)||1,hx=fx/hl,hz=fz/hl;let rh=V.roughH(wx,wz,S)||0;rh=Math.max(rh,(V.roughH(wx+hx*.09,wz+hz*.09,S)||0)-.0125,(V.roughH(wx-hx*.09,wz-hz*.09,S)||0)-.0125,(V.roughH(wx+hx*.18,wz+hz*.18,S)||0)-.053,(V.roughH(wx-hx*.18,wz-hz*.18,S)||0)-.053);
   const ud=ux*gx+uy*gy+uz*gz;o.gx=gx;o.gy=gy;o.gz=gz;o.ud=ud;const hvx=v[0]+w[1]*az-w[2]*ay+ux*o.cv,hvy=v[1]+w[2]*ax-w[0]*az+uy*o.cv,hvz=v[2]+w[0]*ay-w[1]*ax+uz*o.cv;
   let D=9,N=0;if(ud>.3){D=(wy-gh-rh)*gy/ud;const d=o.Rf-D;if(d>0){N=Math.max(0,K.kT*d*(1+(d>.07?(d-.07)*12:0))-350*clamp(hvx*gx+hvy*gy+hvz*gz,-4,4));N=Math.min(N,o.load*9)}}
   o.on=N>0;o.N=N;
   // asqı qüvvəsi
   const c=o.comp,cv=o.cv,ac=Math.abs(cv);let Fs=C.air?o.st*Math.pow(1-clamp(c/o.La,-2,.72),-1.3):o.st+o.k*c;Fs=Math.max(0,Fs);const dk=o.c*(cv>0?K.dB:K.dR);Fs+=sgn(cv)*dk*(ac<.3?ac:.3+(ac-.3)*.65);Fs+=(o.f?C.arb:K.arbR)*(c-W[i^1].comp);
   if(c>K.tB){const b=c-K.tB;Fs+=b*o.k*(3+b*60)+Math.max(0,cv)*o.c*.5}if(c<-K.tR)Fs+=(c+K.tR)*o.k*5+Math.min(cv,0)*o.c*.5;
   // kinematika: yırğalanma mərkəzi, anti-dive / anti-squat
   Fs+=clamp(-sgn(o.x)*o.FS*(o.f?K.rcF:K.rcR)/Math.abs(o.x)+(o.f?-K.aD:K.aS)*o.FL*C.cgh/C.wb*1.6,-o.load*.6,o.load*.6);o.Fs=Fs;maxC=Math.max(maxC,c);
   if(!o.on){o.FL=o.FS=o.sx=o.sy=o.sn=o.slip=o.slipN=o.ux=o.uy=o.Mz=0;o.Im=o.Iw;o.X=0;o.roll=0;o.kx=0;mus+=this.muAvg;continue}
   onN++;const cx=o.cx=ax-ux*D,cy=o.cy=ay-uy*D,cz=o.cz=az-uz*D,px=v[0]+w[1]*cz-w[2]*cy,py=v[1]+w[2]*cx-w[0]*cz,pz=v[2]+w[0]*cy-w[1]*cx;
   const cs=Math.cos(o.steer),sn=Math.sin(o.steer);let dx=fx*cs+rx*sn,dy=fy*cs+ry*sn,dz=fz*cs+rz*sn;const dn=dx*gx+dy*gy+dz*gz;dx-=gx*dn;dy-=gy*dn;dz-=gz*dn;const dl=1/Math.sqrt(dx*dx+dy*dy+dz*dz);dx*=dl;dy*=dl;dz*=dl;const tx=dy*gz-dz*gy,ty=dz*gx-dx*gz,tz=dx*gy-dy*gx;o.dx=dx;o.dy=dy;o.dz=dz;o.tx=tx;o.ty=ty;o.tz=tz;
   const vl=px*dx+py*dy+pz*dz,vs=px*tx+py*ty+pz*tz,al=Math.abs(vl),vk=o.w*C.rW-vl;o.vl=vl;o.vs=vs;
   // sürtünmə: səth × yük həssaslığı × (yaş yolda sürət, akvaplaninq)
   let ms=S.mu??1;mus+=ms;if(gs===0&&E.wet>0)ms*=1-clamp((al-14)/30,0,1)*(.12*E.wet+.35*(E.puddle||0));const roll=Math.asin(clamp(ry,-1,1));const mu=o.mu_=Math.max(.03,C.mu*(o.f?1:1.02)*ms*clamp(1-K.ls*(N/o.load-1),.72,1.1)),Fm=mu*N,wet=E.wet>.3&&gs===0?1:0;
   const sf=STIFF[gs]??.5,sc=(SHAPE[gs]??1.15)+wet*.06,pk=PEAK[gs]??4,lk=N/o.load,CK=K.cK*N*sf,CA=K.cA*(o.f?1:1.12)*sf*o.load*1.28*Math.sin(2*Math.atan(lk/2.3))/.752*.77;o.pk=Math.min(.3,pk*Fm/CK*.95);
   const sgx=.28,sgy=.45;o.ux=(o.ux+vk*dt)/(1+al*dt/sgx);o.uy=(o.uy-vs*dt)/(1+al*dt/sgy);let a=CK*o.ux/sgx/Fm,b=CA*o.uy/sgy/Fm,n=hyp(a,b);const vS=Math.max(al,Math.abs(vk),Math.abs(vs)),mx=pk*.8+Math.max(0,vS-.4)*14;if(n>mx){const k=mx/n;o.ux*=k;o.uy*=k;a*=k;b*=k;n=mx}
   const f=n>1e-6?Fm*Math.sin(sc*Math.atan(n/sc))/n:Fm,lo=clamp(1-vS/2.5,0,1),cd=lo*2.2*Math.sqrt(CK/sgx*m/4)*.35;let FL=a*f+vk*cd,FS=b*.94*(1-.12*Math.abs(roll))*f-vs*cd;const Fa=hyp(FL,FS);if(Fa>Fm){FL*=Fm/Fa;FS*=Fm/Fa}
   o.FL=FL;o.FS=FS;o.kx=(CK/sgx*dt/(1+n*n*.25)+cd);o.X=-FL*C.rW;o.Im=o.Iw+dt*C.rW*C.rW*o.kx;o.roll=(S.roll??.013)*N*C.rW*(1+al*al*1.1e-4);
   const vr_=Math.max(al,2.2);o.sx=vk/vr_;o.sy=vs/vr_;o.sn=n/pk;o.slipN=n;o.slip=hyp(vk,vs);if(N>100)maxSlip=Math.max(maxSlip,o.slip);o.Mz=FS*(.03+.045*clamp(1-Math.abs(b)/3,-.1,1))}
  this.muAvg+=(mus/4-this.muAvg)*Math.min(1,dt*8);
  // --- əyləc: təzyiq, EBD, ABS, əl əyləci, P
  const real=K.aids.abs!==false,absOn=!!this.assist.abs;let rearS=0,frS=0;if(av>2)for(const o of W)o.f?frS=Math.max(frS,-o.sx*sgn(vf)):rearS=Math.max(rearS,-o.sx*sgn(vf));
  this.ebd=clamp((this.ebd??1)+(rearS>frS+.012&&absOn?-6:3)*dt,.25,1);const Bt=Math.max(0,ped*K.Bmax-this._reg);
  for(let i=0;i<4;i++){const o=W[i],fade=1-.35*clamp((o.hot-420)/350,0,1);let T=Bt*(o.f?K.bb:(1-K.bb)*1.25*this.ebd)*.5*fade+B[i];
   if(T>0&&absOn&&Math.abs(o.vl||0)>1.6&&o.on){const sl=-o.sx*sgn(o.vl),r=sl/o.pk,hi=real?1.25:1.15,md=real?.85:.92;
     // təzyiq buraxılır / saxlanır / pilləli artır
     if(r>hi)o.abs-=dt*(real?14:9)*Math.min(2.2,r/hi);else if(r<md)o.abs+=dt*(real?6.5:4)*(1-.55*r/md);o.abs=clamp(o.abs,.04,1);if(real&&o.abs<.9&&ped>.1)absA=1}else o.abs=Math.min(1,o.abs+dt*6);
   // TCS: boşda fırlanan çarxın əyləclənməsi
   T*=o.abs;const mt_=W[i^1];if(o.drv&&this.has('tcs')&&I.thr>.05&&av<20&&Math.abs(o.sx)>o.pk*1.4&&Math.abs(o.w)>Math.abs(mt_.w)*1.1)T+=clamp((Math.abs(o.sx)-o.pk*1.4)*2,0,1)*K.Bmax*.13;
   if(I.hb>0&&!o.f)T+=clamp(I.hb,0,1)*K.Bmax*.26;if(this.mode==='P'&&o.drv&&av<1.8)T+=4000;
   const pw=T*Math.abs(o.w);o.hot+=(pw/(o.f?6200:4200)-(o.hot-(E.temp??15))*(.004+av*.0006))*dt;o.Tb=T+(o.roll||0)}
  this.act.abs=lerp(this.act.abs,absA,dt*18);
  // --- ötürücü: mufta/LU sinxronlaşması + diferensiallar
  const R=this._R,eff=K.eff,Im=K.gt==='ev'?K.ev.Im*K.ev.ratio**2:K.gt==='ecvt'?3.2:0;let wg=0,A1=0,A2=0;
  const ax_=(a,b,d,Ta)=>{const D=W[b].w-W[a].w,lm=Math.min(W[a].Im,W[b].Im)*.35/dt,t=clamp(D*Math.min(lm,120),-(d.pre+d.lock*Math.abs(Ta)),d.pre+d.lock*Math.abs(Ta));W[a].X+=t;W[b].X-=t};
  const Tl=this._last||0;if(W[0].drv)ax_(0,1,K.difF,Tl*K.split);if(W[2].drv)ax_(2,3,K.difR,Tl*(1-K.split));
  if(C.drive==='AWD'&&K.gt!=='ev'){const D=(W[2].w+W[3].w-W[0].w-W[1].w)/2,cp=K.difC.pre+K.difC.lock*Math.abs(Tl),t=clamp(D*Math.min(150,W[0].Im*.5/dt),-cp,cp)/2;W[0].X+=t;W[1].X+=t;W[2].X-=t;W[3].X-=t}
  let Tc=0;if(R){const iE=1/K.Ie;let c=0;for(const o of W)if(o.drv){const k=o.sh*R;wg+=o.w*k;A1+=k*(o.X+k*this._Tt*eff)/o.Im;c+=k*k/o.Im}
   const Ts=((this.we-wg)/dt+(this.Te-this._Tp)*iE-A1)/(iE+c);Tc=clamp(Ts,-this._cap,this._cap);this.slipC=Ts!==Tc;this.we+=(this.Te-this._Tp-Tc)*iE*dt}
  else if(!this.single)this.we+=this.Te/K.Ie*dt;
  const Tg=Tc+this._Tt,Tout=R?Tg*R*(Tg*wg>=0?eff:1):this.Tw*(this.Tw>0===wg>=0?1:1);this._last=Tout;
  if(!this.single){const mn=this.engineOn&&(K.gt!=='mt'||this.autoClutch)?C.idle*.5/RPM:0;this.we=clamp(this.we,mn,(C.red+700)/RPM);this.rpm=this.we*RPM}
  for(const o of W){const Ii=o.Im+(o.drv&&this.single?Im/2:0);let nw=o.w+(o.X+(o.drv?Tout*o.sh:0))/Ii*dt;const bd=(o.Tb+(o.on?0:3))/Ii*dt;nw=Math.abs(nw)<=bd?0:nw-sgn(nw)*bd;
   // təkər qüvvəsinin gizli düzəlişi (addım daxilində dəyişən sürüşmə)
   if(o.on){let F=o.FL+(nw-o.w)*C.rW*o.kx;const M=Math.sqrt(Math.max(0,(o.mu_*o.N)**2-o.FS*o.FS));o.FL=clamp(F,-M,M);add(o.dx*o.FL+o.tx*o.FS,o.dy*o.FL+o.ty*o.FS,o.dz*o.FL+o.tz*o.FS,o.cx,o.cy,o.cz);
    const N=o.N,n=N*o.ud;add(N*o.gx-ux*n,N*o.gy-uy*n,N*o.gz-uz*n,o.ax,o.ay,o.az)}
   o.w=clamp(nw,-400,400);o.rot+=o.w*dt;if(o.rot>1e5||o.rot<-1e5){o.rot%=6.283185307}
   add(ux*o.Fs,uy*o.Fs,uz*o.Fs,o.ax,o.ay,o.az)}
  this.onN=onN;
  // kuza yerə dəyir
  if(onN<4||uy<.95||maxC>.05){for(const b of BP){const X=b[0]*C.W,Y=(b[1]===0?C.clr:b[1]*C.H)-C.cgh,Z=b[2]*C.L,ax=R0*X+R1*Y+R2*Z,ay=R3*X+R4*Y+R5*Z,az=R6*X+R7*Y+R8*Z,g=V.ground(p[0]+ax,p[2]+az,p[1]+ay),d=Math.min(.5,g.h-(p[1]+ay));if(d>0){const a=v[0]+w[1]*az-w[2]*ay,h=v[1]+w[2]*ax-w[0]*az,c=v[2]+w[0]*ay-w[1]*ax,N=Math.max(0,d*m*90-clamp(h,-12,2)*m*(h<0?4:8));const t=hyp(a,c)||1,f=Math.min(.5*N,t*m*12);add(-a/t*f,N,-c/t*f,ax,ay,az);if(h<-1.4)this.hit=Math.max(this.hit,-h*.5)}}}
  // --- inteqrasiya: müstəvidə tam kütlə, şaquli (asqı oxu) yaylanan kütlə
  const ov0=v[0],ov1=v[1],ov2=v[2],ow0=w[0],ow1=w[1],ow2=w[2],Fu=Fx*ux+Fy*uy+Fz*uz,ku=Fu*(1/K.ms-1/m),im=1/m;v[0]+=(Fx*im+ux*ku)*dt;v[1]+=(Fy*im+uy*ku-G)*dt;v[2]+=(Fz*im+uz*ku)*dt;
  const J=this.I,w0=w[0]*R0+w[1]*R3+w[2]*R6,w1=w[0]*R1+w[1]*R4+w[2]*R7,w2=w[0]*R2+w[1]*R5+w[2]*R8,dm=1-dt*.05;
  const n0=clamp((w0+(Tx*R0+Ty*R3+Tz*R6-(J[2]-J[1])*w1*w2)/J[0]*dt)*dm,-8,8),n1=clamp((w1+(Tx*R1+Ty*R4+Tz*R7-(J[0]-J[2])*w2*w0)/J[1]*dt)*dm,-8,8),n2=clamp((w2+(Tx*R2+Ty*R5+Tz*R8-(J[1]-J[0])*w0*w1)/J[2]*dt)*dm,-8,8);
  w[0]=n0*R0+n1*R1+n2*R2;w[1]=n0*R3+n1*R4+n2*R5;w[2]=n0*R6+n1*R7+n2*R8;
  // yaylanmayan kütlələr (kuzaya nisbi hərəkət)
  const d0=v[0]-ov0,d1=v[1]-ov1,d2=v[2]-ov2,e0=w[0]-ow0,e1=w[1]-ow1,e2=w[2]-ow2;for(const o of W){const a=(d0+e1*o.az-e2*o.ay)*ux+(d1+e2*o.ax-e0*o.az)*uy+(d2+e0*o.ay-e1*o.ax)*uz;o.cv=clamp(o.cv+((o.N*o.ud-o.Fs)/o.mu-G*uy)*dt-a,-9,9);o.comp+=o.cv*dt;if(o.comp>K.tB+.1){o.comp=K.tB+.1;o.cv=Math.min(0,o.cv)}else if(o.comp<-K.tR-.08){o.comp=-K.tR-.08;o.cv=Math.max(0,o.cv)}this._len(o)}
  p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;const hx=w[0]*dt*.5,hy=w[1]*dt*.5,hz=w[2]*dt*.5,q0=x+hx*s+hy*z-hz*y,q1=y+hy*s+hz*x-hx*z,q2=z+hz*s+hx*y-hy*x,q3=s-hx*x-hy*y-hz*z,ql=1/Math.sqrt(q0*q0+q1*q1+q2*q2+q3*q3);q[0]=q0*ql;q[1]=q1*ql;q[2]=q2*ql;q[3]=q3*ql;
  const k=Math.min(1,dt*7);this.g[0]=lerp(this.g[0],(d0*rx+(d1+G*dt*(onN?1:0)-G*dt*(onN?1:0))*ry+d2*rz)/dt/G,k);this.g[1]=lerp(this.g[1],d1/dt/G,k);this.g[2]=lerp(this.g[2],(d0*fx+d1*fy+d2*fz)/dt/G,k);
  this.maxSlip=maxSlip;this.driftAng=sp>5?Math.atan2(vr,av)*57.3:0;this.up=uy;
  this.collide(obst,cars);
  // yerin altına düşmə və NaN-dan qorunma
  if(!Number.isFinite(p[0]+p[1]+p[2]+v[0]+v[1]+v[2]+w[0]+w[1]+w[2]+q[0]+q[3]+this.rpm+W[0].w+W[1].w+W[2].w+W[3].w+W[0].comp+W[1].comp+W[2].comp+W[3].comp)){const a=this.safe||[0,0,0];this.resets=(this.resets||0)+1;this.Tc=Number.isFinite(this.Tc)?this.Tc:20;this.place(a[0],a[1],a[2]);return}
  if(onN===4&&uy>.9&&(this._sf=(this._sf||0)+dt)>1){this._sf=0;const a=this.safe||=[0,0,0];a[0]=p[0];a[1]=p[2];a[2]=Math.atan2(-fx,-fz)}}
 impulse(cx,cz,nx,nz,pen,e,mu,om,ovx,ovz){ // cx,cz dünyada kontakt nöqtəsi; n maşına tərəf
  const p=this.p,v=this.v,w=this.w,rx=cx-p[0],rz=cz-p[2];if(pen>0){const k=om?.5:1;p[0]+=nx*pen*k;p[2]+=nz*pen*k}const pvx=v[0]+w[1]*rz-ovx,pvz=v[2]-w[1]*rx-ovz,vn=pvx*nx+pvz*nz;if(vn>=0)return 0;const Iy=this.I[1],rn=rz*nx-rx*nz,tx=-nz,tz=nx,rt=rz*tx-rx*tz,im=1/this.m+(om?1/om:0);const j=-(1+e)*vn/(im+rn*rn/Iy),vt=pvx*tx+pvz*tz;let jt=-vt/(im+rt*rt/Iy);jt=clamp(jt,-mu*j,mu*j);const Jx=nx*j+tx*jt,Jz=nz*j+tz*jt;v[0]+=Jx/this.m;v[2]+=Jz/this.m;w[1]+=(rz*Jx-rx*Jz)/Iy;this.hit=Math.max(this.hit,-vn);this.hitN=[nx,nz];return j}
 collide(obst,cars){const C=this.C,p=this.p,f=this.fwd(this._f),l=Math.hypot(f[0],f[2]);if(l<.05)return;const fx=f[0]/l,fz=f[2]/l,rx=-fz,rz=fx,hl=C.L/2,hw=this.up<.5?Math.max(C.W,C.H)/2:C.W/2; let cx=p[0]-fx*this.zoff,cz=p[2]-fz*this.zoff;const y=p[1]-C.cgh;
  const seen=this._seen||=new Set();seen.clear();obst&&obst.each(cx,cz,3.4,o=>{if(seen.has(o))return;seen.add(o);if(o.y<y+.25)return;
   if(o.t){const dx=o.x-cx,dz=o.z-cz,a=dx*fx+dz*fz,b=dx*rx+dz*rz,qa=clamp(a,-hl,hl),qb=clamp(b,-hw,hw);let da=a-qa,db=b-qb,d=Math.hypot(da,db);if(d>=o.r)return;if(d<1e-4){if(hl-Math.abs(a)<hw-Math.abs(b)){da=sgn(a)||1;db=0;d=-(hl-Math.abs(a))}else{da=0;db=sgn(b)||1;d=-(hw-Math.abs(b))}}else{da/=d;db/=d}const nx=-(fx*da+rx*db),nz=-(fz*da+rz*db),pen=o.r-d;this.impulse(o.x+nx*o.r,o.z+nz*o.r,nx,nz,pen,.12,.25,0,0,0);cx+=nx*pen;cz+=nz*pen}
   else{ // parça–düzbucaqlı
    let a0=(o.ax-cx)*fx+(o.az-cz)*fz,b0=(o.ax-cx)*rx+(o.az-cz)*rz,a1=(o.bx-cx)*fx+(o.bz-cz)*fz,b1=(o.bx-cx)*rx+(o.bz-cz)*rz;let t0=0,t1=1;const da=a1-a0,db=b1-b0;const cl=(pp,qq)=>{if(Math.abs(pp)<1e-9)return qq>=0;const r=qq/pp;if(pp<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}return true};if(!(cl(-da,a0+hl)&&cl(da,hl-a0)&&cl(-db,b0+hw)&&cl(db,hw-b0))||t0>t1)return;
    const sl=Math.hypot(da,db)||1;let na=-db/sl,nb=da/sl,dist=a0*na+b0*nb;if(dist>0){na=-na;nb=-nb;dist=-dist}const ext=Math.abs(na)*hl+Math.abs(nb)*hw;let pen=ext+dist,Na=na,Nb=nb; // səthin normalı
    const lo=Math.min(a0,a1),hi=Math.max(a0,a1),lb=Math.min(b0,b1),hb=Math.max(b0,b1);const c=[[hi+hl,1,0],[hl-lo,-1,0],[hb+hw,0,1],[hw-lb,0,-1]];for(const[q,u,v_]of c)if(q<pen*.8){pen=q;Na=u;Nb=v_}
    const tm=(t0+t1)/2,ca=a0+da*tm,cb=b0+db*tm,nx=fx*Na+rx*Nb,nz=fz*Na+rz*Nb;this.impulse(cx+fx*ca+rx*cb,cz+fz*ca+rz*cb,nx,nz,Math.min(pen,.25),.10,.28,0,0,0);cx+=nx*Math.min(pen,.25);cz+=nz*Math.min(pen,.25)}});
  // digər maşınlar (OBB–OBB)
  if(cars)for(const o of cars){const dx=o.x-cx,dz=o.z-cz;if(!(dx*dx+dz*dz<=49))continue;if(Math.abs((o.y||0)-y)>2)continue;const A=[[fx,fz,hl],[rx,rz,hw]],B=[[o.dx,o.dz,o.hl],[-o.dz,o.dx,o.hw]];let pen=1e9,nx=0,nz=0,ok=true;for(const ax of[A[0],A[1],B[0],B[1]]){const d=dx*ax[0]+dz*ax[1];let r=0;for(const q of[...A,...B])r+=Math.abs(q[0]*ax[0]+q[1]*ax[1])*q[2];const s=r-Math.abs(d);if(s<=0){ok=false;break}if(s<pen){pen=s;const g=d>0?-1:1;nx=ax[0]*g;nz=ax[1]*g}}if(!ok)continue;
   let bx=0,bz=0,n=0;const inB=(X,Z,P,Q)=>Math.abs((X-P[0])*Q[0][0]+(Z-P[1])*Q[0][1])<=Q[0][2]+.05&&Math.abs((X-P[0])*Q[1][0]+(Z-P[1])*Q[1][1])<=Q[1][2]+.05;for(const[i,j]of[[1,1],[1,-1],[-1,1],[-1,-1]]){let X=cx+fx*hl*i+rx*hw*j,Z=cz+fz*hl*i+rz*hw*j;if(inB(X,Z,[o.x,o.z],B)){bx+=X;bz+=Z;n++}X=o.x+o.dx*o.hl*i-o.dz*o.hw*j;Z=o.z+o.dz*o.hl*i+o.dx*o.hw*j;if(inB(X,Z,[cx,cz],A)){bx+=X;bz+=Z;n++}}if(n){bx/=n;bz/=n}else{bx=(cx+o.x)/2;bz=(cz+o.z)/2}
   const j=this.impulse(bx,bz,nx,nz,pen,.18,.25,o.m,o.vx,o.vz);o.hitBy&&o.hitBy(-nx*j,-nz*j,bx,bz,nx,nz,pen)}}
}
const BP=[];for(const x of[-.47,.47])for(const z of[-.45,-.15,.2,.45])BP.push([x,z===-.15||z===.2?.98:.72,z],[x,0,z]);
