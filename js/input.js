// Klaviatura, toxunma, giroskop, geympad — vahid idarəetmə vəziyyəti
import {S,save} from './settings.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export class Input{
 constructor(){this.keys=new Set();this.thr=0;this.brk=0;this.hb=0;this.steer=0;this.ev=new Map();this.t={thr:0,brk:0,hb:0,wheel:0,wheelOn:false,horn:false};this.g={on:false,ok:false,raw:0,zero:null,f:0,val:0,last:0};this.src='key';this.horn=false;this.enabled=false;
  const map={KeyF:'lights',KeyC:'camera',KeyR:'reset',Escape:'pause',KeyP:'pause',KeyZ:'left',KeyX:'right',Comma:'left',Period:'right',KeyQ:'down',KeyE:'up',KeyN:'neutral',KeyM:'map',KeyV:'house',KeyG:'manual',KeyT:'time',KeyB:'hazard',Digit1:'g1',Digit2:'g2',Digit3:'g3',Digit4:'g4',Digit5:'g5',Digit6:'g6'};
  addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.code!=='Escape')return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&this.enabled)e.preventDefault();if(!e.repeat&&map[e.code])this.fire(map[e.code]);this.keys.add(e.code);if(this.enabled)this.src='key'});
  addEventListener('keyup',e=>this.keys.delete(e.code));addEventListener('blur',()=>{this.keys.clear();this.t.thr=this.t.brk=this.t.hb=0;this.t.horn=false})}
 on(n,f){this.ev.set(n,f)}fire(n){this.ev.get(n)?.()}
 // --- giroskop
 async gyroStart(){if(typeof DeviceOrientationEvent==='undefined')return'unsupported';if(!isSecureContext)return'insecure';try{if(DeviceOrientationEvent.requestPermission){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted')return'denied'}}catch{return'denied'}
  if(!this.gh){this.gh=e=>{if(e.beta===null&&e.gamma===null)return;this.g.ok=true;this.g.last=performance.now();
    // cazibə vektorunu ekran müstəvisinə çevir: telefon necə tutulsa da sükan bucağı düzgün alınır
    const b=e.beta*Math.PI/180,g=e.gamma*Math.PI/180,gx=Math.cos(b)*Math.sin(g),gy=-Math.sin(b),a=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;const X=gx*Math.cos(a)-gy*Math.sin(a),Y=gx*Math.sin(a)+gy*Math.cos(a);const mag=Math.hypot(X,Y);if(mag<.25)return;this.g.raw=Math.atan2(X,-Y)*180/Math.PI;if(this.g.zero===null)this.g.zero=this.g.raw};addEventListener('deviceorientation',this.gh)}
  this.g.on=true;return await new Promise(r=>setTimeout(()=>{if(this.g.ok)r('ok');else{this.g.on=false;r('nodata')}},900))}
 gyroStop(){this.g.on=false;this.g.val=0}
 gyroZero(){this.g.zero=this.g.raw;this.g.f=0}
 gyroStep(dt){const g=this.g;if(!g.on)return 0;if(performance.now()-g.last>1500)return 0;let d=g.raw-(g.zero||0);if(d>180)d-=360;if(d<-180)d+=360;if(S.gyroInvert)d=-d;const k=1-Math.pow(S.gyroSmooth,dt*60);g.f+=(d-g.f)*k;const dz=S.gyroDead,a=Math.abs(g.f);g.val=a<dz?0:Math.sign(g.f)*clamp((a-dz)/(38/S.gyroSens-dz),0,1);return g.val}
 pad(){const p=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected);if(!p)return null;const b=i=>p.buttons[i]?.value||0,pr=this.pb||=[];const press=(i,n)=>{const v=b(i)>.5;if(v&&!pr[i])this.fire(n);pr[i]=v};press(3,'camera');press(4,'left');press(5,'right');press(2,'down');press(1,'up');press(12,'lights');press(9,'pause');press(8,'reset');const s=p.axes[0]||0;return{s:Math.abs(s)<.09?0:s*Math.abs(s)**.35,t:b(7),b:b(6),h:b(0),horn:b(10)>.5}}
 update(dt,speed){const K=this.keys,h=(...a)=>a.some(k=>K.has(k))?1:0;const p=this.pad();
  const kt=h('KeyW','ArrowUp'),kb=h('KeyS','ArrowDown'),kl=h('KeyA','ArrowLeft'),kr=h('KeyD','ArrowRight');
  const T=Math.max(kt,this.t.thr,p?.t||0),B=Math.max(kb,this.t.brk,p?.b||0);this.thr+=clamp(T-this.thr,-dt*5.5,dt*2.6);this.brk+=clamp(B-this.brk,-dt*7,dt*4.2);this.hb=Math.max(h('Space'),this.t.hb,p?.h||0);this.horn=!!(h('KeyH')||this.t.horn||p?.horn);
  // prioritet: barmaq sükanı > klaviatura > geympad > giroskop
  const gy=this.gyroStep(dt);let tgt,rate;const sp=Math.abs(speed),sl=1/(1+sp*.018);if(this.t.wheelOn){tgt=this.t.wheel;rate=14;this.src='touch'}else if(kl||kr){tgt=(kr-kl);rate=(Math.sign(tgt)!==Math.sign(this.steer)&&this.steer?5.2:2.5)*sl*S.steerSens;this.src='key'}else if(p&&p.s){tgt=p.s;rate=7;this.src='pad'}else if(this.g.on){tgt=gy;rate=9;this.src='gyro'}else{tgt=0;rate=this.src==='touch'?5:3.6}
  // mənbə dəyişəndə kəskin sıçrayış olmasın
  if(this.src!==this._ls){this.blend=.25;this._ls=this.src}this.blend=Math.max(0,(this.blend||0)-dt);if(this.blend>0)rate=Math.min(rate,4);this.steer+=clamp(tgt-this.steer,-rate*dt,rate*dt);this.steer=clamp(this.steer,-1,1)}
}
// Toxunma ilə sükan + pedallar. lostpointercapture: HUD gizlənəndə (pauza, telefon çevriləndə) pedal basılı qalmasın
const END=['pointerup','pointercancel','lostpointercapture'];
// Düymə: toxunmada barmaq qalxanda dərhal işləyir (iOS-da başqa barmaq pedalda olanda "click" gəlmir), siçan və klaviaturada adi klik
export function tap(b,f){let id=null,t=-1e9;b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||id!==null)return;id=e.pointerId;b.classList.add('prs')});
 b.addEventListener('pointerup',e=>{if(e.pointerId!==id)return;id=null;b.classList.remove('prs');t=performance.now();const r=b.getBoundingClientRect(),m=14;if(e.clientX>r.left-m&&e.clientX<r.right+m&&e.clientY>r.top-m&&e.clientY<r.bottom+m)f()});
 for(const n of['pointercancel','lostpointercapture'])b.addEventListener(n,e=>{if(e.pointerId===id){id=null;b.classList.remove('prs')}});
 b.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});b.addEventListener('click',()=>{if(performance.now()-t>700)f()})}
// Səhifənin böyüməsi, uzun basma menyusu və kopyalama bağlıdır (mətn sahələri istisna)
export function lockPage(){const txt=e=>!!e.target?.closest?.('input:not([type=range]):not([type=color]):not([type=file]),textarea'),no=e=>{if(!txt(e)&&e.cancelable)e.preventDefault()},o={passive:false,capture:true};
 for(const n of['selectstart','copy','cut','contextmenu','dragstart'])document.addEventListener(n,no,o);
 for(const n of['gesturestart','gesturechange','gestureend'])document.addEventListener(n,e=>e.preventDefault(),o);
 document.addEventListener('touchmove',e=>{if((e.touches.length>1||e.scale&&e.scale!==1)&&e.cancelable)e.preventDefault()},o);
 document.addEventListener('dblclick',no,o);addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},o);
 // iki-üç dəfə toxunma: ikinci toxunuşun standart təsiri (böyütmə) ləğv olunur, düymənin klikini özümüz göndəririk
 let lt=-1e9,sx=0,sy=0,mv=false;document.addEventListener('touchstart',e=>{const q=e.changedTouches[0];sx=q.clientX;sy=q.clientY;mv=e.touches.length>1;
  // oyun sahəsində və HUD-da uzun basma heç nə açmasın (giroskop düyməsi istisna: icazə üçün əsl klik lazımdır)
  if(e.cancelable&&e.target.closest?.('#gl,#bm,#wheel,.ped,#gear,#top,.hb:not(#bgyro)')){e.preventDefault();const f=document.activeElement;if(f&&/INPUT|SELECT/.test(f.tagName))f.blur()}},{passive:false});
 document.addEventListener('touchmove',e=>{const q=e.changedTouches[0];if(Math.hypot(q.clientX-sx,q.clientY-sy)>10)mv=true},{passive:true});
 document.addEventListener('touchend',e=>{const now=performance.now(),dbl=now-lt<400;lt=now;if(!dbl||e.defaultPrevented||!e.cancelable||e.target.closest?.('input,select,textarea'))return;e.preventDefault();if(mv)return;const b=e.target.closest?.('button,label,a');if(b&&!b.disabled)b.click()},{passive:false})}
export function bindTouch(inp,el){const w=el.querySelector('#wheel');let id=null,a0=0,acc=0;const ang=e=>{const r=w.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)};
 w.addEventListener('pointerdown',e=>{if(id!==null)return;id=e.pointerId;w.classList.add('on');inp.t.wheel=inp.steer;w.setPointerCapture(id);a0=ang(e);acc=inp.steer*130*Math.PI/180;inp.t.wheelOn=true;e.preventDefault()});w.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;let a=ang(e),d=a-a0;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;acc=clamp(acc+d,-2.35,2.35);a0=a;inp.t.wheel=clamp(acc/(130*Math.PI/180)*S.steerSens,-1,1)});
 const end=e=>{if(e.pointerId!==id)return;id=null;w.classList.remove('on');inp.t.wheelOn=false;inp.t.wheel=0};for(const n of END)w.addEventListener(n,end);
 const ped=(q,k)=>{const b=el.querySelector(q);let p=null;const val=e=>{const r=b.getBoundingClientRect();return clamp(.45+.55*(1-(e.clientY-r.top)/r.height)*1.5,.35,1)};b.addEventListener('pointerdown',e=>{if(p!==null)return;p=e.pointerId;b.setPointerCapture(p);inp.t[k]=val(e);b.classList.add('on');e.preventDefault()});b.addEventListener('pointermove',e=>{if(e.pointerId===p)inp.t[k]=val(e)});const u=e=>{if(e.pointerId!==p)return;p=null;inp.t[k]=0;b.classList.remove('on')};for(const n of END)b.addEventListener(n,u)};ped('#pgas','thr');ped('#pbrake','brk');
 const hold=(q,k,v=1)=>{const b=el.querySelector(q);b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);inp.t[k]=v;b.classList.add('on');e.preventDefault()});for(const n of END)b.addEventListener(n,()=>{inp.t[k]=v===true?false:0;b.classList.remove('on')})};hold('#phb','hb');hold('#bhorn','horn',true);
 el.addEventListener('contextmenu',e=>e.preventDefault())}
