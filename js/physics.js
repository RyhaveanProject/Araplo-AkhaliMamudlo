// Avtomobil fizikası: 4 təkərli bərk cisim, asqı, kombinə edilmiş sürüşmə, mühərrik/ötürmə, ABS/TCS/ESP
import {ground,Hash} from './map.js';
const G=9.81,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sgn=Math.sign;
const MU=[1,.72,.64,.55],ROLL=[.013,.03,.05,.085],ROUGH=[0,.010,.018,.022];
const gr={h:0,s:0};
export class Vehicle{
 constructor(C,AF,AR){this.C=C;this.p=[0,0,0];this.q=[0,0,0,1];this.v=[0,0,0];this.w=[0,0,0];
  const m=C.mass+75;this.m=m;const b=C.wd;this.za=-(1-b)*C.wb;this.zb=b*C.wb;this.zoff=(AF+AR)/2-(this.za+this.zb)/2; // KM → model mərkəzi
  this.I=[m*(C.H*C.H*.7+C.L*C.L)/12*1.02,m*(C.W*C.W+C.L*C.L)/12*1.05,m*(C.W*C.W+C.H*C.H)/12*1.25];
  const mk=(x,z,f)=>{const load=m*G*(f?b:1-b)/2,k=(f?C.kF:C.kR),sag=load/k;return{x:x*C.tr/2,z,f,load,k,c:f?C.cF:C.cR,sag,w:0,rot:0,comp:sag,prev:sag,len:0,N:load,on:false,sx:0,sy:0,slip:0,surf:0,steer:0,Iw:.5*(C.rW>.35?28:C.rW>.32?22:15)*C.rW*C.rW*1.4,bt:0}};
  this.W=[mk(-1,this.za,1),mk(1,this.za,1),mk(-1,this.zb,0),mk(1,this.zb,0)];
  this.in={thr:0,brk:0,hb:0,steer:0,clutch:0};this.gear=1;this.mode='D';this.rpm=C.idle;this.shiftT=0;this.assist={abs:true,tcs:true,esp:true};this.act={abs:0,tcs:0,esp:0};this.manual=false;this.hit=0;this.g=[0,0,0];this.speed=0;this.drift=0;this.engineOn=true;this.ev=false;this.steerAng=0;this.thrEff=0}
 fwd(o=[0,0,0]){const[x,y,z,w]=this.q;o[0]=-2*(x*z+w*y);o[1]=-2*(y*z-w*x);o[2]=-(1-2*(x*x+y*y));return o}
 place(x,z,yaw){const g=ground(x,z);this.p=[x,g.h+this.C.cgh+.05,z];this.q=[0,Math.sin(yaw/2),0,Math.cos(yaw/2)];this.v=[0,0,0];this.w=[0,0,0];for(const w of this.W){w.w=0;w.comp=w.prev=w.sag}this.gear=1;this.rpm=this.C.idle;this.hit=0}
 get yaw(){const f=this.fwd();return Math.atan2(-f[0],-f[2])}
 torque(r){const T=this.C.torque;if(r<=T[0][0])return T[0][1]*clamp(r/T[0][0],.3,1);for(let i=1;i<T.length;i++)if(r<=T[i][0])return lerp(T[i-1][1],T[i][1],(r-T[i-1][0])/(T[i][0]-T[i-1][0]));return T[T.length-1][1]*clamp(1-(r-T[T.length-1][0])/500,0,1)}
 ratio(){const C=this.C;if(this.mode==='N')return 0;if(C.cvt)return this.mode==='R'?-9:this.cvtR||9;if(this.mode==='R')return-C.rev*C.final;return C.gears[this.gear-1]*C.final}
 shift(d){const C=this.C;if(C.cvt)return;const n=clamp(this.gear+d,1,C.gears.length);if(n!==this.gear){if(d<0&&this.manual){const r=Math.abs(this.wheelRpm())*C.gears[n-1]*C.final;if(r>C.red*1.06)return}this.gear=n;this.shiftT=C.shift;this.shifted=d}}
 wheelRpm(){const d=this.C.drive,W=this.W;const w=d==='FWD'?(W[0].w+W[1].w)/2:d==='RWD'?(W[2].w+W[3].w)/2:(W[0].w+W[1].w+W[2].w+W[3].w)/4;return w*9.5493}
 step(dt,obst,cars){const C=this.C,I=this.in,q=this.q,p=this.p,v=this.v,w=this.w,m=this.m;
  // fırlanma matrisi
  const[x,y,z,s]=q,R0=1-2*(y*y+z*z),R1=2*(x*y-s*z),R2=2*(x*z+s*y),R3=2*(x*y+s*z),R4=1-2*(x*x+z*z),R5=2*(y*z-s*x),R6=2*(x*z-s*y),R7=2*(y*z+s*x),R8=1-2*(x*x+y*y);
  const fx=-R2,fy=-R5,fz=-R8,rx=R0,ry=R3,rz=R6,ux=R1,uy=R4,uz=R7;
  const vf=v[0]*fx+v[1]*fy+v[2]*fz,vr=v[0]*rx+v[1]*ry+v[2]*rz,sp=Math.hypot(v[0],v[1],v[2]);this.speed=vf;const av=Math.abs(vf);
  let Fx=0,Fy=-m*G,Fz=0,Tx=0,Ty=0,Tz=0;const add=(fx_,fy_,fz_,rx_,ry_,rz_)=>{Fx+=fx_;Fy+=fy_;Fz+=fz_;Tx+=ry_*fz_-rz_*fy_;Ty+=rz_*fx_-rx_*fz_;Tz+=rx_*fy_-ry_*fx_};
  // hava müqaviməti
  const dr=.5*1.2*C.cd*C.A*sp;Fx-=dr*v[0];Fy-=dr*v[1];Fz-=dr*v[2];
  // --- mühərrik
  const W=this.W;let thr=I.thr;const wr=this.wheelRpm();this.shiftT=Math.max(0,this.shiftT-dt);
  if(C.cvt){const kw=C.hp*.7355*1000,want=lerp(1100,C.red,Math.pow(thr,1.15));this.rpm+=(want-this.rpm)*Math.min(1,dt*(want>this.rpm?2.2:3));this.cvtR=clamp(this.rpm/Math.max(60,Math.abs(wr)),2.6,11.5);this.ev=av<12&&thr<.38||thr<.03;this._kw=kw}
  const rt=this.ratio(),er=Math.abs(wr*rt);
  let Te=0;if(this.engineOn&&rt){ // moment çeviricisi / mufta sürüşməsi
   if(!C.cvt){const stall=C.idle+thr*(C.drive==='AWD'||C.hp>200?1900:1500),tgt=er<stall?lerp(er,stall,clamp(1-er/stall,0,1)*.9+.1*(1-thr)):er;this.rpm+=(Math.max(tgt,C.idle*.95)-this.rpm)*Math.min(1,dt*(this.shiftT>0?9:22))}
   const lim=this.rpm>C.red?0:1;let tcs=1;if(this.assist.tcs){let sl=0;for(const o of W)if(this.driven(o))sl=Math.max(sl,o.sx*sgn(rt));tcs=clamp(1-(sl-.11)*5,.06,1);this.act.tcs=lerp(this.act.tcs,tcs<.85&&thr>.1?1:0,.1)}else this.act.tcs*=.9;
   const cut=(1-(this.espCut||0));let t=C.cvt?Math.min(this._kw/Math.max(20,Math.abs(wr)/9.549)/Math.abs(rt),C.torque[2][1]*1.55)*Math.pow(thr,.9):this.torque(this.rpm)*thr*lim;t*=tcs*cut;if(av*3.6>C.top&&!this.nolim)t*=clamp(1-(av*3.6-C.top)/4,0,1);
   const eb=C.cvt?20+.02*er:(.055+.028*er/1000)*C.torque[2][1]*(er>C.idle*.9?1:0);Te=t-(1-thr)*eb*sgn(wr*rt||1)*(er>50?1:0);if(C.cvt===undefined&&er<C.idle&&thr<.02&&I.brk<.05&&!I.hb&&!this.manual)Te=C.torque[0][1]*.09;if(C.cvt&&er<1500&&thr<.02&&I.brk<.05&&!I.hb&&av<2)Te=14;if(this.shiftT>0)Te*=.12;this.thrEff=thr*tcs*(this.shiftT>0?.2:1)}
  else{const tgt=this.engineOn?C.idle+thr*(C.red*1.02-C.idle):0;this.rpm+=(tgt-this.rpm)*Math.min(1,dt*(tgt>this.rpm?5:2.4));this.thrEff=thr}
  const Tw=Te*rt*.9;
  // avtomat qutu
  if(!C.cvt&&!this.manual&&this.mode==='D'&&this.shiftT<=0){const n=C.gears.length,up=lerp(C.idle+1150+C.red*.05,C.red*.965,Math.pow(thr,1.3)),dn=lerp(C.idle+330,C.red*.56,Math.pow(thr,1.6)),slide=er>C.red*1.0?false:W.some(o=>this.driven(o)&&Math.abs(o.sx)>.28);if(er>up&&this.gear<n&&thr>.02&&!slide&&(this.holdT=(this.holdT||0)+dt)>.12){this.shift(1);this.holdT=0}else if(er<dn&&this.gear>1){const nr=er*C.gears[this.gear-2]/C.gears[this.gear-1];if(nr<C.red*.88)this.shift(-1)}else if(er<=up)this.holdT=0}
  // --- sükan
  const maxS=C.steer,lim=this.steerAssist===false?maxS:Math.min(maxS,Math.atan(C.wb*(C.mu*G*1.12)/Math.max(av*av,9))+.085);const beta=av>4?Math.atan2(vr,av):0;let tgt=I.steer*lim;if(this.steerAssist!==false&&av>6&&Math.abs(beta)>.06)tgt+=clamp(beta*.55,-.3,.3)*(vf>0?1:-1);tgt=clamp(tgt,-maxS,maxS);this.steerAng+=clamp(tgt-this.steerAng,-3.2*dt,3.2*dt);
  const tw=Math.tan(this.steerAng);const ack=(sd)=>Math.atan(tw/(1+sd*tw*C.tr/2/C.wb));
  // --- ESP
  const yr=w[0]*ux+w[1]*uy+w[2]*uz;let espB=[0,0,0,0];this.espCut=(this.espCut||0)*.97;if(this.assist.esp&&av>6&&!I.hb){const ref=-clamp(vf*Math.tan(this.steerAng)/(C.wb*(1+av*av/900)),-C.mu*G/av,C.mu*G/av),er_=yr-ref;const over=Math.abs(yr)>Math.abs(ref)||yr*ref<0,th=over?.13:.4;if(Math.abs(er_)>th){const a=clamp((Math.abs(er_)-th)*2.2,0,1);if(over)espB[er_>0?1:0]=a*C.brake*.20;else espB[er_>0?3:2]=a*C.brake*.10;this.espCut=Math.max(this.espCut,a*.75);this.act.esp=1}else this.act.esp*=.96}else this.act.esp*=.95;
  // --- təkərlər
  let absA=0,maxSlip=0,onN=0,nx=0,ny=0,nz=0;const comps=[];
  for(let i=0;i<4;i++){const o=W[i];o.steer=o.f?ack(o.x<0?1:-1)*1:0;if(!o.f)o.steer=0;
   const lx=o.x,ly=-.06,lz=o.z;const ax=R0*lx+R1*ly+R2*lz,ay=R3*lx+R4*ly+R5*lz,az=R6*lx+R7*ly+R8*lz,wx=p[0]+ax,wy=p[1]+ay,wz=p[2]+az;
   const g=ground(wx,wz,wy);gr.h=g.h;gr.s=g.s;if(ROUGH[gr.s])gr.h+=ROUGH[gr.s]*(Math.sin(wx*2.1+wz*1.3)+Math.sin(wx*.9-wz*2.7));o.surf=gr.s;
   const e=.5,hx=ground(wx+e,wz,wy).h-ground(wx-e,wz,wy).h,hz=ground(wx,wz+e,wy).h-ground(wx,wz-e,wy).h;let gx=-hx/(2*e),gz=-hz/(2*e);const gl=1/Math.hypot(gx,1,gz);gx*=gl;const gy=gl;gz*=gl;
   const ud=ux*gx+uy*gy+uz*gz;o.on=false;const rest=C.cgh-.06-C.rW+o.sag; // statik uzunluq + çökmə
   let len=rest;if(ud>.25){const d=((wy-gr.h)*gy)/ud-C.rW;if(d<rest){len=d;o.on=true}}
   const comp=rest-len;o.prev=o.comp;o.comp=comp;comps.push(comp);o.len=Math.max(-.02,len);
   if(!o.on){o.N=0;o.sx=o.sy=o.slip=0;const T=this.driven(o)?Tw/this.nd():0;o.w+=(T-clamp(o.w*40,-1,1)*(I.brk*C.brake*.25+5))/o.Iw*dt*.5;o.w*=.999;o.rot+=o.w*dt;continue}
   onN++;nx+=gx;ny+=gy;nz+=gz;
   // kontakt nöqtəsi
   const cx=ax-ux*(len+C.rW),cy=ay-uy*(len+C.rW),cz=az-uz*(len+C.rW);const pvx=v[0]+w[1]*cz-w[2]*cy,pvy=v[1]+w[2]*cx-w[0]*cz,pvz=v[2]+w[0]*cy-w[1]*cx;
   const cv=-(pvx*gx+pvy*gy+pvz*gz);let N=o.k*comp+o.c*clamp(cv,-2.2,2.2)*(cv>0?.85:1.25);const bump=comp-(o.sag+.085);if(bump>0)N+=bump*o.k*5+clamp(cv,0,3)*o.c*1.2;
   const other=W[i^1];if(other.on||other.comp)N+=C.arb*(o.f?1:.72)*(comp-other.comp);N=clamp(N,0,m*G*2.4);o.N=N;
   add(gx*N,gy*N,gz*N,cx,cy,cz);
   // istiqamətlər
   const cs=Math.cos(o.steer),sn=Math.sin(o.steer);let dx=fx*cs+rx*sn,dy=fy*cs+ry*sn,dz=fz*cs+rz*sn;const dn=dx*gx+dy*gy+dz*gz;dx-=gx*dn;dy-=gy*dn;dz-=gz*dn;const dl=1/Math.hypot(dx,dy,dz);dx*=dl;dy*=dl;dz*=dl;
   const sx=dy*gz-dz*gy,sy=dz*gx-dx*gz,sz=dx*gy-dy*gx;const vl=pvx*dx+pvy*dy+pvz*dz,vs=pvx*sx+pvy*sy+pvz*sz;
   // əyləc momenti
   const bias=o.f?.66:.34;let Tb=I.brk*C.brake*bias*.5+espB[i]*.5;if(this.assist.abs&&Math.abs(vl)>2.2&&Tb>0){const sl=(Math.abs(vl)-Math.abs(o.w*C.rW))/Math.abs(vl);o.abs=(o.abs??1);o.abs+=(clamp(1-(sl-.075)*6,.1,1)-o.abs)*Math.min(1,dt*45);Tb*=o.abs;if(o.abs<.8&&I.brk>.2)absA=1}else o.abs=1;
   if(I.hb&&!o.f)Tb+=I.hb*C.brake*.62;Tb+=ROLL[gr.s]*N*C.rW*.6;
   const Td=this.driven(o)?Tw/this.nd():0;let Tdiff=0;if(this.driven(o)){const ow=W[i^1].w-o.w;Tdiff=clamp(ow*o.Iw*.25/dt*.5,-1,1)*Math.min(Math.abs(ow)*60,C.hp>200?700:60)*1;Tdiff=clamp(ow*(C.hp>200?45:4),-900,900)}
   const mu=C.mu*MU[gr.s]*(1-.06*clamp(N/o.load-1,-1,2)),Fm=mu*N,vref=Math.max(Math.abs(vl),2.2);
   // yanal + uzununa sürüşmə, əyri: pik ~0.10, sonra 0.78-ə enir
   const mEff=Math.max(60,N/G);const rr=C.rW;
   const curve=S=>{const k=S/(gr.s?.16:.105);return k<1?(1.5*k-.5*k*k*k):1-(.20*(1-1/(1+(k-1)*.28)))};
   const ty=-vs/vref*(o.f?.94:1.0);let sxx=(o.w*rr-vl)/vref;let S=Math.hypot(sxx,ty),K=S>1e-6?Fm*curve(S)/S/vref:Fm*1.5/.105/vref; // sekant sərtlik (N/(m/s))
   const Kmax=mEff/dt*.35;if(K>Kmax)K=Kmax;
   // ω üçün gizli (implicit) həll
   const Iw=o.Iw+(this.driven(o)&&rt?Math.min(3.2,.10*rt*rt/this.nd()):0);let nw=(Iw*o.w/dt+Td+Tdiff+rr*K*vl)/(Iw/dt+rr*rr*K);
   // əyləc: sıfırdan keçməsin
   const bd=Tb/(Iw/dt+rr*rr*K);if(Math.abs(nw)<=bd)nw=0;else nw-=sgn(nw)*bd;
   let FL=K*(nw*rr-vl),FS=-K*vs*(o.f?.94:1);const Fa=Math.hypot(FL,FS);if(Fa>Fm){FL*=Fm/Fa;FS*=Fm/Fa}
   o.w=nw;o.rot+=nw*dt;o.sx=(nw*rr-vl)/vref;o.sy=vs/vref;o.slip=Math.hypot(nw*rr-vl,vs);o.slipN=S;maxSlip=Math.max(maxSlip,o.slip*(N>100?1:0));
   const h=.35;add(dx*FL+sx*FS,dy*FL+sy*FS,dz*FL+sz*FS,cx,cy+(0)*h,cz)}
  this.act.abs=lerp(this.act.abs,absA,.12);this.onN=onN;
  // kuza yerə dəyir (tərs aşma)
  for(const[lx,ly,lz]of BP){const X=lx*C.W,Y=ly*C.H-C.cgh+.0,Z=lz*C.L+0,ax=R0*X+R1*Y+R2*Z,ay=R3*X+R4*Y+R5*Z,az=R6*X+R7*Y+R8*Z;const g=ground(p[0]+ax,p[2]+az,p[1]+ay),d=g.h-(p[1]+ay);if(d>0){const pvx=v[0]+w[1]*az-w[2]*ay,pvy=v[1]+w[2]*ax-w[0]*az,pvz=v[2]+w[0]*ay-w[1]*ax,N=Math.max(0,d*m*90-pvy*m*3.2);const t=Math.hypot(pvx,pvz)||1,f=Math.min(.55*N,t*m*.6/dt*.2);add(-pvx/t*f,N,-pvz/t*f,ax,ay,az);if(-pvy>1.4&&N>0)this.hit=Math.max(this.hit,-pvy*.5)}}
  // inteqrasiya
  const ovx=v[0],ovy=v[1],ovz=v[2];v[0]+=Fx/m*dt;v[1]+=Fy/m*dt;v[2]+=Fz/m*dt;
  let lx=Tx*R0+Ty*R3+Tz*R6,ly=Tx*R1+Ty*R4+Tz*R7,lz=Tx*R2+Ty*R5+Tz*R8;const wl=[w[0]*R0+w[1]*R3+w[2]*R6,w[0]*R1+w[1]*R4+w[2]*R7,w[0]*R2+w[1]*R5+w[2]*R8],J=this.I;
  lx-=(J[2]-J[1])*wl[1]*wl[2];ly-=(J[0]-J[2])*wl[2]*wl[0];lz-=(J[1]-J[0])*wl[0]*wl[1];wl[0]+=lx/J[0]*dt;wl[1]+=ly/J[1]*dt;wl[2]+=lz/J[2]*dt;const dm=1-dt*.12;for(let k=0;k<3;k++)wl[k]=clamp(wl[k]*dm,-9,9);
  w[0]=wl[0]*R0+wl[1]*R1+wl[2]*R2;w[1]=wl[0]*R3+wl[1]*R4+wl[2]*R5;w[2]=wl[0]*R6+wl[1]*R7+wl[2]*R8;
  // tam dayanma: titrəmə olmasın
  if(sp<.12&&(I.brk>.1||I.hb||thr<.02&&this.mode!=='D')&&onN===4){v[0]*=.9;v[2]*=.9;w[1]*=.9}
  p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;const hx=w[0]*dt*.5,hy=w[1]*dt*.5,hz=w[2]*dt*.5;const q0=q[0]+hx*q[3]+hy*q[2]-hz*q[1],q1=q[1]+hy*q[3]+hz*q[0]-hx*q[2],q2=q[2]+hz*q[3]+hx*q[1]-hy*q[0],q3=q[3]-hx*q[0]-hy*q[1]-hz*q[2],ql=1/Math.hypot(q0,q1,q2,q3);q[0]=q0*ql;q[1]=q1*ql;q[2]=q2*ql;q[3]=q3*ql;
  const k=Math.min(1,dt*7);this.g[0]=lerp(this.g[0],((v[0]-ovx)*rx+(v[2]-ovz)*rz)/dt/G,k);this.g[2]=lerp(this.g[2],((v[0]-ovx)*fx+(v[2]-ovz)*fz)/dt/G,k);
  this.maxSlip=maxSlip;this.driftAng=sp>5?Math.atan2(vr,Math.abs(vf))*57.3:0;this.up=uy;
  this.collide(obst,cars);
  if(!isFinite(p[0]+p[1]+p[2]+v[0]+q[0])){this.place(this.safe?.[0]||0,this.safe?.[1]||0,0)}}
 driven(o){const d=this.C.drive;return d==='AWD'||d==='FWD'===!!o.f}
 nd(){return this.C.drive==='AWD'?4:2}
 impulse(cx,cz,nx,nz,pen,e,mu,om,ovx,ovz){ // cx,cz dünyada kontakt nöqtəsi; n maşına tərəf
  const p=this.p,v=this.v,w=this.w,rx=cx-p[0],rz=cz-p[2];if(pen>0){const k=om?.5:1;p[0]+=nx*pen*k;p[2]+=nz*pen*k}const pvx=v[0]+w[1]*rz-ovx,pvz=v[2]-w[1]*rx-ovz,vn=pvx*nx+pvz*nz;if(vn>=0)return 0;const Iy=this.I[1],rn=rz*nx-rx*nz,tx=-nz,tz=nx,rt=rz*tx-rx*tz,im=1/this.m+(om?1/om:0);const j=-(1+e)*vn/(im+rn*rn/Iy),vt=pvx*tx+pvz*tz;let jt=-vt/(im+rt*rt/Iy);jt=clamp(jt,-mu*j,mu*j);const Jx=nx*j+tx*jt,Jz=nz*j+tz*jt;v[0]+=Jx/this.m;v[2]+=Jz/this.m;w[1]+=(rz*Jx-rx*Jz)/Iy;this.hit=Math.max(this.hit,-vn);this.hitN=[nx,nz];return j}
 collide(obst,cars){const C=this.C,p=this.p,f=this.fwd(),l=Math.hypot(f[0],f[2])||1,fx=f[0]/l,fz=f[2]/l,rx=-fz,rz=fx,hl=C.L/2-.05,hw=C.W/2,ox=p[0]-fx*-this.zoffW(),oz=p[2]-fz*-this.zoffW();if(this.up<.5)return;let cx=p[0]-fx*this.zoff,cz=p[2]-fz*this.zoff;const y=p[1]-C.cgh;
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
 zoffW(){return 0}
}
const BP=[];for(const x of[-.47,.47])for(const z of[-.45,-.15,.2,.45])BP.push([x,z===-.15||z===.2?.98:.72,z],[x,.16,z]);
