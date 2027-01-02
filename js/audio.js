// Səs: yalnız real yazılar (bax CREDITS.md). Heç bir osilator/sintez yoxdur.
import {S} from './settings.js';import {E} from './envstate.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// yüksək dövrdə ton yumşaq sıxılır ki, yazı "cizgi filmi" kimi çıxmasın
export const pitch=r=>clamp(r>1.35?1.35+.9*(1-Math.exp(-(r-1.35)/.9)):r,.55,2);
export class Sound{
 constructor(){this.buf=new Map();this.ready=false;this.set=null;this.want=null;this.run=null;this.fire=0;this.tx={dog:12,cock:20,thump:0,sq:0}}
 async init(){if(this.ctx){if(this.ctx.state!=='running')await this.ctx.resume().catch(()=>{});return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A({latencyHint:'interactive'});c.resume?.().catch(()=>{});
  const g=(v,d)=>{const n=c.createGain();n.gain.value=v;n.connect(d);return n};this.comp=c.createDynamicsCompressor();this.comp.threshold.value=-12;this.comp.ratio.value=5;this.comp.connect(c.destination);this.master=g(S.volMaster,this.comp);this.eng=g(S.volEngine,this.master);this.fx=g(S.volFx,this.master);this.amb=g(S.volAmb,this.master);
  this.cab=c.createBiquadFilter();this.cab.type='lowpass';this.cab.Q.value=.4;this.cab.frequency.value=16000;this.cab.connect(this.fx);this.cabA=c.createBiquadFilter();this.cabA.type='lowpass';this.cabA.Q.value=.4;this.cabA.frequency.value=16000;this.cabA.connect(this.amb);
  this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=9000;this.lp.connect(this.eng);
  try{this.man=await fetch('assets/snd/manifest.json').then(r=>r.json())}catch{return}
  await Promise.all(Object.values(this.man.fx).map(f=>this.load(f.f)));this.loops={};const X=this.man.fx,D={skid:this.cab,gravel:this.cab,wetroad:this.cab,road:this.fx,rain:this.amb,wind:this.cabA,ambient:this.cabA,birds:this.cabA,crickets:this.cabA};for(const k in D)if(X[k])this.loops[k]=this.loop(X[k],D[k]);if(X.wind)this.loops.air=this.loop(X.wind,this.fx,1.25);if(this.man.fx.horn)this.hornL=this.loop(this.man.fx.horn,this.fx);this.ready=true;if(this.want)this.engine(this.want)}
 vol(){if(!this.ctx)return;this.master.gain.value=S.volMaster;this.eng.gain.value=S.volEngine;this.fx.gain.value=S.volFx;this.amb.gain.value=S.volAmb}
 async load(f){if(this.buf.has(f))return this.buf.get(f);const p=fetch('assets/snd/'+f).then(r=>r.arrayBuffer()).then(b=>new Promise((r,j)=>this.ctx.decodeAudioData(b,r,j))).then(b=>{this.buf.set(f,b);return b}).catch(()=>null);this.buf.set(f,p);const b=await p;this.buf.set(f,b);return b}
 loop(o,dst,rate=1){const b=this.buf.get(o.f);if(!b||b.then)return null;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=b;s.loop=true;s.loopStart=o.pre;s.loopEnd=Math.min(b.duration,o.pre+o.len);s.playbackRate.value=rate;g.gain.value=0;s.connect(g);g.connect(dst);s.start(0,o.pre+Math.random()*o.len*.5);return{s,g,o}}
 // id=null (elektrikli maşın): mühərrik səsi yoxdur, əvvəlki dövrə dayanır
 async engine(id){this.want=id||null;if(!this.ready||this.set===this.want)return;const m=id&&this.man.engines[id];if(!m){this.stopEngine();this.em=null;return}await Promise.all(m.loops.map(l=>this.load(l.f)));if(this.want!==id||this.set===id)return;this.stopEngine();this.set=id;this.el=m.loops.map(l=>this.loop(l,this.lp)).filter(Boolean);this.em=m}
 stopEngine(){const t=this.ctx.currentTime;if(this.el)for(const l of this.el){l.g.gain.setTargetAtTime(0,t,.05);l.s.stop(t+.4)}this.cut();this.fire=0;this.run=null;this.el=null;this.set=null}
 cut(){if(this.sq){try{this.sq.stop()}catch{}this.sq=null}}
 // starter yazısı; mühərrik dövrəsi yazıda alışma anından sonra açılır
 ignition(){if(!this.ready||!this.em)return;const k=this.em.start,o=k&&this.man.fx[k];if(!o||this.ctx.currentTime<this.fire)return;this.cut();this.sq=this.play(k,.6,1,0,this.lp);if(this.sq)this.fire=this.ctx.currentTime+(o.fire||.7)}
 // o: rpm,load,ev,slip,surf,speed(m/san),inside,horn,paused,night; istəyə bağlı: rain,wind,wet,brake,hour,temp,windowsOpen(0..1),engineOn,crank,thump,near(kəndə yaxınlıq 0..1)
 update(o){if(!this.ready)return;const t=this.ctx.currentTime,dt=clamp(t-(this.lt??t),0,.1);this.lt=t;const{rpm=0,load=0,ev,slip=0,surf=0,speed=0,inside,horn,paused,night}=o;
  const rain=o.rain??E.rain,wind=o.wind??E.wind.speed,wet=o.wet??E.wet,temp=o.temp??E.temp,brake=o.brake||0,win=clamp(o.windowsOpen||0,0,1),near=o.near??1,hour=o.hour??(night?23:13),T=(p,v,k=.06)=>p.setTargetAtTime(v,t,k),M=paused?0:1;
  const mf=inside?.45+.5*win:1;T(this.cab.frequency,inside?1100+7000*win:16000);T(this.cabA.frequency,inside?800+7000*win:16000);
  // mühərrik: işə düşmə və sönmə
  const on=o.engineOn!==false;if(!paused){if(o.crank&&!this.ck&&!on)this.ignition();this.ck=!!o.crank;if(!on&&this.run&&this.em&&!ev&&M)this.play('stop',.45,1,0,this.lp);this.run=on}
  if(this.el){const L=this.el,n=L.length;this.rs=this.rs?this.rs+(rpm-this.rs)*(1-Math.exp(-dt/.03)):rpm;const R=Math.max(300,this.rs),x=Math.log(R),gs=L.map(()=>0);
   if(R<=L[0].o.rpm)gs[0]=1;else if(R>=L[n-1].o.rpm)gs[n-1]=1;else for(let i=0;i<n-1;i++){const a=Math.log(L[i].o.rpm),b=Math.log(L[i+1].o.rpm);if(x>=a&&x<b){let k=(x-a)/(b-a);k=k*k*(3-2*k);gs[i]=Math.cos(k*Math.PI/2);gs[i+1]=Math.sin(k*Math.PI/2)}}
   // yük: qaz altında açıq və gur, qaz buraxılanda (overrun) boğuq və sakit
   this.ls=(this.ls||0)+(load-(this.ls||0))*(1-Math.exp(-dt/(load>(this.ls||0)?.05:.12)));const q=this.ls,hi=clamp((R-1200)/4500,0,1),over=(1-clamp(q*6,0,1))*hi;
   const v=(ev||!on||t<this.fire?0:1)*M*(.36+.64*q)*(1-.3*over)*(inside?.62:.9)*(.7+.3*hi)*(this.em.gain||1);
   L.forEach((l,i)=>{T(l.s.playbackRate,pitch(R/l.o.rpm),.025);T(l.g.gain,gs[i]*v,t<this.fire+1?.25:.035)});T(this.lp.frequency,((inside?1300:4200)+q*(inside?2000:10000)+hi*(inside?300:1500))*(1-.35*over))}
  const G=(k,v,r)=>{const l=this.loops[k];if(!l)return;T(l.g.gain,M*v);if(r)T(l.s.playbackRate,r,.08)};
  const hard=surf===0,sk=clamp((slip-2.2)/7,0,1),v1=clamp(speed/38,0,1.4),roll=clamp(speed/14,0,1),wr=hard?clamp(wet*1.25-.1,0,1):0,out=clamp(rain/6,0,1)**.5;
  G('skid',hard?sk*.75*(1-.65*wr)*mf:0,.86+clamp(slip/30,0,.3));
  G('gravel',(surf>0?roll*.55+sk*.35:0)*[0,1,.6,.35][surf]*(1-.4*wet*(surf>1))*(inside?.7+.3*win:1),(surf>1?.62:.75)+clamp(speed/40,0,.5));
  G('road',v1**1.4*(hard?1:.6)*(1-.25*wr)*(inside?.5:.34),.75+clamp(speed/60,0,.55));
  G('wetroad',wr*clamp(speed/24,0,1)**1.2*.6*mf,.8+clamp(speed/70,0,.45));
  G('air',Math.min(.6,(speed/50)**2*(inside?.34+.5*win:.5)),1.05+clamp(speed/90,0,.5)); // hava müqaviməti səsi ~ v²
  G('wind',clamp((wind-1.5)/13,0,1)**1.3*.55*mf,.85+clamp(wind/50,0,.3));
  G('rain',out*(inside?.62:.34),inside?.94:1.06);
  const sun=hour>=5&&hour<20.5?1:0,dawn=Math.exp(-(((hour-6.5)/1.8)**2)),calm=(1-.85*out)*(1-clamp((wind-5)/10,0,.8));
  G('ambient',sun*.3*near*calm*mf);G('birds',sun*(.3+.45*dawn+.12*Math.exp(-(((hour-18.5)/1.5)**2)))*calm*clamp((temp+4)/10,.25,1)*mf);
  G('crickets',(hour>=20||hour<5?1:0)*clamp((temp-9)/7,0,1)*(1-out)*.4*mf); // soyuqda cırcırama susur
  if(this.hornL)T(this.hornL.g.gain,horn&&!paused?(inside?.5:.8):0,.012);
  if(paused)return;const X=this.tx;
  if((X.dog-=dt)<0){X.dog=18+Math.random()*50;if(near>.15&&out<.7)this.play('dog'+(1+Math.floor(Math.random()*3)),(.06+.16*Math.random())*near*mf,.95+Math.random()*.1,Math.random()*1.6-.8,this.cabA)}
  if((X.cock-=dt)<0){const d=hour>=4.5&&hour<9;X.cock=(d?14:80)+Math.random()*(d?30:120);if(near>.15&&hour>=4.5&&hour<17&&out<.5)this.play('rooster',(.05+.12*Math.random())*near*mf,.96+Math.random()*.08,Math.random()*1.6-.8,this.cabA)}
  // asqı zərbəsi: o.thump = təkər yükü / statik yük
  if((X.thump-=dt)<0&&(o.thump||0)>2.1&&speed>1.5){X.thump=.3;this.play('bump',clamp((o.thump-2)*.16,.05,.4),1.05+Math.random()*.15)}
  // köhnə əyləcin cırıltısı: yalnız squeal işarəli maşında, dayanmağa yaxın
  if(speed>5)X.sq=1;if(X.sq&&speed<2.4&&speed>.6&&brake>.15){X.sq=0;if(this.em?.squeal&&Math.random()<.55)this.play('squeal',.16*mf,.95+Math.random()*.1,0,this.cab)}}
 // real yazı; yaxında kəskin, uzaqda yalnız alçaq tezlik qalır
 thunder(d,inside){if(!this.ready)return;const f=this.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(180,9000*Math.exp(-d/1100))*(inside?.45:1);f.connect(this.fx);const k=clamp(d/6000,0,1);this.play('thunder',(1.15-.9*k)*(inside?.7:1),1.04-.28*k+Math.random()*.06,0,f)}
 play(k,v=1,r=1,pan=0,dst=this.fx){if(!this.ready)return;const o=this.man.fx[k];if(!o)return;const b=this.buf.get(o.f);if(!b||b.then)return;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=b;s.playbackRate.value=r;g.gain.value=v;s.connect(g);if(pan&&this.ctx.createStereoPanner){const p=this.ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(dst)}else g.connect(dst);s.start();return s}
 // ən yaxın NPC maşınının səsi
 npc(c,dist,pan,id){if(!this.ready)return;if(!this.nl){const m=this.man.engines.quiet4||this.man.engines[id];if(!m)return;const l=m.loops[Math.min(1,m.loops.length-1)];this.load(l.f).then(()=>{if(this.nl)return;this.np=this.ctx.createStereoPanner?this.ctx.createStereoPanner():this.ctx.createGain();this.np.connect(this.cab);this.nl=this.loop(l,this.np)});return}const t=this.ctx.currentTime;this.nl.g.gain.setTargetAtTime(c?clamp(1-dist/38,0,1)**2*.5:0,t,.1);if(c){this.nl.s.playbackRate.setTargetAtTime(.75+c.v*.035,t,.15);this.np.pan?.setTargetAtTime(clamp(pan,-1,1),t,.08)}}
 suspend(){this.ctx?.suspend?.()}resume(){this.ctx?.resume?.()}
}
