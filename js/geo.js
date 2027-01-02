// Ortaq həndəsə yığıcısı və bina teksturaları (bir massiv tekstura, bir material)
import * as THREE from 'three';
const img=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error(u));i.src=u});
export const TAU=Math.PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z);
// ------- bina teksturaları: bir massiv tekstura, bir draw call
export const L={plaster:0,plasterW:1,brick:2,brickW:3,concrete:4,concreteW:5,stone:6,stoneW:7,metal:8,tile:9,slate:10,gate:11,door:12,wood:13,rmetal:14,gallery:15,stairs:16,film:17,vine:18,rows:19,
 // yeni qatlar (yalnız sona əlavə olunur): ölçülər agents/13/LAYERS.md
 rubble:20,rubbleW:21,block:22,blockW:23,aslate:24,prof:25,mesh:26,shopglass:27,marble:28,granite:29,school:30,asph:31,slab:32,plasterOld:33,plasterOldW:34,rust:35,cem:36};
L.meshCut=true;   // tor kəsikli çəkilir: world.js G.mesh işlədir
// məftil: GL xətti həmişə 1 pikseldir, ona görə qalınlıq şəffaflıqla verilir (d: görünən diametr, m) və uzaqda öz-özünə itir
export const uVH={value:720};
export function wireMat(d,color=0x4a4d50){const m=new THREE.LineBasicMaterial({color,transparent:true,depthWrite:false});m.onBeforeCompile=s=>{s.uniforms.uVH=uVH;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uVH;varying float vWA;').replace('#include <project_vertex>',`#include <project_vertex>\nvWA=min(.9,projectionMatrix[1][1]*uVH*.5*${d.toFixed(4)}/max(.5,gl_Position.w));vWA*=smoothstep(.02,.07,vWA);`);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWA;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vWA;')};m.customProgramCacheKey=()=>'wire'+d;return m}
export const NL=37,LM=new Float32Array(NL*3).fill(.3);   // LM: qatın orta xətti parlaqlığı, dam rəngini peykdəki kimi almaq üçün
export const SZ=256;
export async function buildArray(){
 const n=['plaster','brick','concrete','stone','metal','tile'],I={};await Promise.all(n.map(async k=>I[k]=await img(`assets/tex/${k}.jpg`)));
 const data=new Uint8Array(SZ*SZ*4*NL),c=document.createElement('canvas');c.width=c.height=SZ;const g=c.getContext('2d',{willReadFrequently:true});
 const put=(layer,mask)=>{const d=g.getImageData(0,0,SZ,SZ).data;if(mask){mask()}const m=mask?g.getImageData(0,0,SZ,SZ).data:null;const o=layer*SZ*SZ*4;for(let y=0;y<SZ;y++)for(let x=0;x<SZ;x++){const s=((SZ-1-y)*SZ+x)*4,t=o+(y*SZ+x)*4;data[t]=d[s];data[t+1]=d[s+1];data[t+2]=d[s+2];data[t+3]=m?m[s]:0}for(let c=0;c<3;c++){let q=0;for(let i=c;i<SZ*SZ*4;i+=52)q+=d[i]/255;LM[layer*3+c]=Math.max(.08,Math.pow(q/Math.ceil(SZ*SZ/13),2.2))}};
 const base=(k,rep=1)=>{g.globalAlpha=1;const s=SZ/rep;for(let i=0;i<rep;i++)for(let j=0;j<rep;j++)g.drawImage(I[k],i*s,j*s,s,s);if(k==='metal')   /* mənbə şəkil mavidir, sink boz olmalıdır */{const d=g.getImageData(0,0,SZ,SZ),a=d.data;for(let i=0;i<a.length;i+=4)a[i]=a[i+1]=a[i+2]=a[i]*.3+a[i+1]*.59+a[i+2]*.11;g.putImageData(d,0,0)}};
 const lift=()=>{g.globalCompositeOperation='lighter';g.fillStyle='rgb(26,15,10)';g.fillRect(0,0,SZ,SZ);g.globalCompositeOperation='source-over'};   // kərpic mənbəsi çox tünddür
 const grime=(k=.38)=>{const q=g.createLinearGradient(0,SZ*.78,0,SZ);q.addColorStop(0,'rgba(60,50,38,0)');q.addColorStop(1,`rgba(60,50,38,${k})`);g.fillStyle=q;g.fillRect(0,0,SZ,SZ)};
 // mask kanalı: 0 = divar (rənglənir), 128 = çərçivə, 255 = şüşə
 const win=(k)=>{const x=78,y=62,w=100,h=112;g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x-9,y-9,w+20,h+24);g.fillStyle='#d9d4c8';g.fillRect(x-9,y-11,w+18,h+20);g.fillStyle='#b9b2a3';g.fillRect(x-13,y+h+5,w+26,8);
  g.fillStyle='#f4f2ec';g.fillRect(x,y,w,h);const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,'#5b7184');q.addColorStop(.45,'#2a3742');q.addColorStop(1,'#1a2229');g.fillStyle=q;
  g.fillRect(x+6,y+6,w/2-9,h-12);g.fillRect(x+w/2+3,y+6,w/2-9,h-12);g.fillStyle='rgba(235,232,222,.5)';g.fillRect(x+7,y+7,16,h-14);g.fillRect(x+w-23,y+7,16,h-14);g.fillStyle='#f4f2ec';g.fillRect(x+6,y+34,w-12,4)};
 const wmask=()=>{g.fillStyle='#000';g.fillRect(0,0,SZ,SZ);g.fillStyle='rgb(128,128,128)';g.fillRect(65,51,126,136);g.fillStyle='#fff';g.fillRect(84,68,41,100);g.fillRect(131,68,41,100)};
 [['plaster',0,1],['brick',2,2],['concrete',4,1],['stone',6,1]].forEach(([k,l,r])=>{base(k,r);if(k==='brick')lift();if(k==='concrete'){g.strokeStyle='rgba(40,38,34,.45)';g.lineWidth=2;for(let y=0;y<8;y++){g.beginPath();g.moveTo(0,y*32+.5);g.lineTo(SZ,y*32+.5);for(let x=0;x<5;x++){const X=x*64+(y%2)*32;g.moveTo(X,y*32);g.lineTo(X,y*32+32)}g.stroke()}}grime(.14);put(l);base(k,r);if(k==='brick')lift();win(k);put(l+1,wmask)});
 const rng=q=>()=>(q=(q*16807)%2147483647)/2147483647;
 // hər piksel üçün f(x,y)->[r,g,b]
 const px=f=>{const d=g.createImageData(SZ,SZ),a=d.data;for(let y=0,i=0;y<SZ;y++)for(let x=0;x<SZ;x++,i+=4){const c=f(x,y);a[i]=c[0];a[i+1]=c[1];a[i+2]=c[2];a[i+3]=255}g.putImageData(d,0,0)};
 // təkrarlanan yumşaq küy, 0..1
 const noise=(seed,n)=>{const r=rng(seed),q=Array.from({length:n*n},r),s=t=>t*t*(3-2*t);return(x,y)=>{const u=x/SZ*n,v=y/SZ*n,i=Math.floor(u),j=Math.floor(v),a=s(u-i),b=s(v-j),Q=(i,j)=>q[((j%n+n)%n)*n+(i%n+n)%n];return(Q(i,j)*(1-a)+Q(i+1,j)*a)*(1-b)+(Q(i,j+1)*(1-a)+Q(i+1,j+1)*a)*b}};
 const spots=(seed,n,f)=>{const r=rng(seed);for(let i=0;i<n;i++)f(r)};
 // dalğalı asbest-sement şifer: 3 m = 3 vərəq x 7 dalğa, 2 sıra; old=1 mamırlı, ləkəli
 function wave(old){const a=noise(31+old,7),b=noise(57+old,31),c=noise(83,90);px((x,y)=>{const h=Math.sin(x/SZ*21*TAU),sh=Math.floor(x/SZ*3),row=y<SZ/2?0:1,ly=y%(SZ/2);let k=(.70+.17*h)*(.97+.03*(((sh*5+row*3)%4)/3))*(1+(a(x,y)-.5)*.05)*(1+(c(x,y)-.5)*.2);
   if(ly<4)k*=.78+.05*ly;const e=x%(SZ/3);if(e<1.5)k*=.84;let o=[k*236,k*234,k*226];if(old){const m=Math.max(0,b(x,y)*.55+c(y,x)*.45-.38)*.8*(h<0?1.25:.8),l=Math.min(.4,m);o=[o[0]*(1-l)+88*l,o[1]*(1-l)+88*l,o[2]*(1-l)+66*l]}return o})}
 // çay daşı hörgüsü: təkrarlanan Voronoy, qabarıq daş + əhəng məhlulu
 const cobble=()=>{const r=rng(77),N=13,M=15,P=[];for(let j=0;j<M;j++)for(let i=0;i<N;i++){const t=r(),k=.62+r()*.5;P.push([(i+(j%2)*.5+.15+r()*.5)/N*SZ,(j+.2+r()*.5)/M*SZ,t<.45?[150*k,146*k,138*k]:t<.7?[158*k,148*k,130*k]:t<.9?[130*k,132*k,131*k]:[146*k,126*k,110*k]])}const n=noise(5,64);
  px((x,y)=>{let a=1e9,b=1e9,p=0,dx=0,dy=0;const J=Math.floor(y/SZ*M);for(let j=J-2;j<=J+2;j++)for(let i=0;i<N;i++){const q=P[((j+M)%M)*N+i];let X=x-q[0],Y=(y-q[1]);X-=Math.round(X/SZ)*SZ;Y-=Math.round(Y/SZ)*SZ;const d=X*X+Y*Y*1.25;if(d<a){b=a;a=d;p=q;dx=X;dy=Y}else if(d<b)b=d}
   const e=Math.sqrt(b)-Math.sqrt(a),t=n(x,y);if(e<2.6+t*1.6)return[158-34*t+e*6,152-34*t+e*6,140-34*t+e*6];const l=Math.max(.55,Math.min(1.28,1-(dx*.35+dy)*.035))*(.86+t*.28)*(e<4.5?.74:1);return p[2].map(c=>c*l*1.05)})};
 // suvaqsız beton blok 40x20 sm: 3 m = 7.5 -> 8 blok, 15 sıra
 const blocks=()=>{const r=rng(19),T=Array.from({length:15*8},()=>.86+r()*.26),n=noise(9,100),m=noise(4,6),H=SZ/15,W=SZ/8;px((x,y)=>{const j=Math.min(14,Math.floor(y/H)),X=(x+(j%2)*W/2)%SZ,i=Math.floor(X/W),u=X-i*W,v=y-j*H;const t=n(x,y);if(v<1.7||u<1.6){const k=150+t*34-(v<.8?34:0);return[k,k*.985,k*.94]}const k=132*T[j*8+i]*(.86+t*.3)*(.9+m(x,y)*.2)*(v>H-1.5?.84:1);return[k*1.01,k,k*.965]})};
 const ribs=(n,d)=>{for(let i=0;i<n;i++){const x=i*SZ/n,w=SZ/n,q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,`rgba(0,0,0,${d})`);q.addColorStop(.18,'rgba(255,255,255,.16)');q.addColorStop(.4,'rgba(255,255,255,0)');q.addColorStop(.8,`rgba(0,0,0,${d*.35})`);q.addColorStop(1,`rgba(0,0,0,${d})`);g.fillStyle=q;g.fillRect(x,0,w,SZ)}};base('metal',1);ribs(12,.38);grime();put(8);base('tile',2);put(9);wave(0);put(10);
 // 11 vərəq-metal darvaza: iki tay, qaynaq çərçivə, şaquli qabırğalı vərəq, üstdə bəzək zolağı
 base('metal',1);for(const o of[0,SZ/2]){const w=SZ/2;for(let i=0;i<10;i++){const x=o+10+i*(w-20)/10;g.fillStyle='rgba(0,0,0,.26)';g.fillRect(x,54,2.5,SZ-66);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x+2.5,54,2,SZ-66)}
  g.fillStyle='rgba(0,0,0,.12)';g.fillRect(o+8,10,w-16,40);g.strokeStyle='rgba(0,0,0,.42)';g.lineWidth=2.5;for(let i=0;i<4;i++){const x=o+10+(i+.5)*(w-20)/4;g.beginPath();g.moveTo(x-12,30);g.lineTo(x,14);g.lineTo(x+12,30);g.lineTo(x,46);g.closePath();g.stroke()}
  for(const[x,y,W,H]of[[o+2,2,w-4,8],[o+2,48,w-4,7],[o+2,150,w-4,7],[o+2,SZ-12,w-4,8],[o+2,2,8,SZ-6],[o+w-10,2,8,SZ-6]]){g.fillStyle='rgba(0,0,0,.34)';g.fillRect(x+1,y+2,W,H);g.fillStyle='rgba(225,225,225,.5)';g.fillRect(x,y,W,H-1)}}
 g.fillStyle='#000';g.fillRect(SZ/2-1.5,0,3,SZ);g.fillStyle='#26241f';g.fillRect(SZ/2+6,120,12,26);g.fillStyle='#b9b4a8';g.fillRect(SZ/2+9,128,16,4);grime();put(11);
 base('plaster');g.fillStyle='#4b3a2b';g.fillRect(76,46,104,210);g.fillStyle='#6b4c33';g.fillRect(84,54,88,202);g.fillStyle='rgba(0,0,0,.25)';for(const y of[66,150])for(const x of[94,134])g.fillRect(x,y,30,70);g.fillStyle='#d8c27a';g.fillRect(160,158,6,14);put(12,()=>{g.fillStyle='#000';g.fillRect(0,0,SZ,SZ);g.fillStyle='rgb(128,128,128)';g.fillRect(76,46,104,210)});
 g.fillStyle='#7a6148';g.fillRect(0,0,SZ,SZ);for(let i=0;i<8;i++){g.fillStyle=`rgba(${i%2?30:90},${i%3?24:60},18,.35)`;g.fillRect(i*32,0,28,SZ);g.fillStyle='rgba(0,0,0,.6)';g.fillRect(i*32+28,0,4,SZ)}put(13);
 base('metal',2);ribs(15,.3);put(14);
 // 15 şüşəbənd: məhəccər + ağ çərçivəli şüşələr
 {const pane=(f)=>{for(let i=0;i<4;i++)for(const[y,h]of[[34,34],[74,84]])f(i*64+6,y,52,h)};g.fillStyle='#e9e6dc';g.fillRect(0,0,SZ,SZ);g.fillStyle='#d6d0c2';g.fillRect(0,170,SZ,86);g.strokeStyle='rgba(70,60,45,.35)';g.lineWidth=2;for(let x=0;x<SZ;x+=16){g.beginPath();g.moveTo(x,174);g.lineTo(x,250);g.stroke()}g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,164,SZ,4);pane((x,y,w,h)=>{const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,'#7f97a6');q.addColorStop(.5,'#3b4b57');q.addColorStop(1,'#222c34');g.fillStyle=q;g.fillRect(x,y,w,h);g.fillStyle='rgba(240,238,230,.32)';g.fillRect(x+2,y+2,14,h-4)});
  put(15,()=>{g.fillStyle='rgb(128,128,128)';g.fillRect(0,0,SZ,SZ);g.fillStyle='#fff';pane((x,y,w,h)=>g.fillRect(x,y,w,h))})}
 base('concrete');for(let i=0;i<8;i++){g.fillStyle='rgba(0,0,0,.42)';g.fillRect(0,i*32,SZ,9);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(0,i*32+9,SZ,5)}put(16);
 // 17 istixana plyonkası: karkas qövsləri, aşağıda içəridəki bitkinin kölgəsi
 {let sd=11;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;g.fillStyle='#dfe3de';g.fillRect(0,0,SZ,SZ);for(let i=0;i<90;i++){g.fillStyle=`rgba(${r()<.5?'255,255,255':'120,128,112'},${.04+r()*.09})`;const x=r()*SZ,w=4+r()*26;g.fillRect(x,r()*SZ*.5,w,SZ*(.2+r()*.6))}const q=g.createLinearGradient(0,SZ*.45,0,SZ);q.addColorStop(0,'rgba(88,112,64,0)');q.addColorStop(.55,'rgba(84,108,60,.42)');q.addColorStop(1,'rgba(88,80,58,.72)');g.fillStyle=q;g.fillRect(0,0,SZ,SZ);for(let i=0;i<2;i++){g.fillStyle='rgba(86,90,84,.5)';g.fillRect(i*128,0,5,SZ);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(i*128+5,0,4,SZ)}g.fillStyle='rgba(90,94,88,.35)';g.fillRect(0,118,SZ,3);put(17)}
 {let sd=5;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;g.fillStyle='#39491f';g.fillRect(0,0,SZ,SZ);for(let i=0;i<1500;i++){const k=.5+r()*.7;g.fillStyle=`rgb(${92*k|0},${122*k|0},${46*k|0})`;g.beginPath();g.ellipse(r()*SZ,r()*SZ,4+r()*8,3+r()*5,r()*6,0,TAU);g.fill()}put(18);
  base('plaster');g.fillStyle='#6a5138';g.fillRect(0,0,SZ,SZ);for(let i=0;i<900;i++){g.fillStyle=`rgba(${r()<.5?'40,28,18':'150,120,88'},.25)`;g.fillRect(r()*SZ,r()*SZ,3,3)}for(let c=0;c<4;c++)for(let i=0;i<70;i++){const k=.55+r()*.65;g.fillStyle=`rgb(${84*k|0},${128*k|0},${48*k|0})`;g.beginPath();g.ellipse(c*64+32+(r()-.5)*24,r()*SZ,4+r()*6,4+r()*5,0,0,TAU);g.fill()}put(19)}
 // ---- 20+ yeni qatlar
 const bay=(f,l)=>{f();grime(.14);put(l);f();win();put(l+1,wmask);for(let c=0;c<3;c++)LM[(l+1)*3+c]=LM[l*3+c]};
 bay(cobble,20);bay(blocks,22);wave(1);put(24);
 // 25 profnastil: 3 m = 15 trapes qabırğa (20 sm), 1 m-dən bir vərəq birləşməsi
 {const n=noise(12,9);px((x,y)=>{const t=x/SZ*15%1,k=(t<.1?.98:t<.5?.8:t<.6?.56:t<.95?.76:.9)*(.95+n(x,y)*.1)*(x%(SZ/3)<1.2?.7:1);return[k*240,k*240,k*240]});g.fillStyle='rgba(40,40,40,.55)';for(const y of[30,128,226])for(let i=0;i<15;i+=2)g.fillRect((i+.28)*SZ/15,y,2,2);grime();put(25)}
 // 26 rabitə torı 1 m: romb gözlər; maska = məftil (kəsmə materialı üçün)
 {const net=(c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let i=-16;i<=32;i++){const o=i*SZ/16;g.moveTo(o,0);g.lineTo(o+SZ,SZ);g.moveTo(o,0);g.lineTo(o-SZ,SZ)}g.stroke()};g.fillStyle='#8f918f';g.fillRect(0,0,SZ,SZ);net('#c4c6c4',3);put(26,()=>{g.fillStyle='#000';g.fillRect(0,0,SZ,SZ);net('#fff',3.2)})}
 // 27 mağaza vitrini: 3 pəncərə gözü, üst nəfəslik, sokol
 {const P=[];for(let i=0;i<3;i++)P.push([10+i*81,62,74,142],[10+i*81,16,74,38]);base('plaster');g.fillStyle='#b9b9b5';g.fillRect(0,6,SZ,206);g.fillStyle='#8a8782';g.fillRect(0,212,SZ,44);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,212,SZ,4);
  for(const[x,y,w,h]of P){g.fillStyle='#6f7370';g.fillRect(x-2,y-2,w+4,h+4);const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,'#8ba0aa');q.addColorStop(.4,'#40505a');q.addColorStop(1,'#1e272d');g.fillStyle=q;g.fillRect(x,y,w,h);if(h>100){g.fillStyle='rgba(20,20,18,.45)';g.fillRect(x,y+h*.62,w,3);g.fillRect(x,y+h*.82,w,3)}g.fillStyle='rgba(255,255,255,.13)';g.beginPath();g.moveTo(x+w*.15,y);g.lineTo(x+w*.45,y);g.lineTo(x+w*.2,y+h);g.lineTo(x,y+h);g.lineTo(x,y+h*.5);g.fill()}
  put(27,()=>{g.fillStyle='#000';g.fillRect(0,0,SZ,SZ);g.fillStyle='rgb(128,128,128)';g.fillRect(0,6,SZ,206);g.fillStyle='#fff';for(const[x,y,w,h]of P)g.fillRect(x,y,w,h)})}
 // 28 mərmər, 29 cilalı tünd qranit
 {const a=noise(21,5),b=noise(22,17),c=rng(23);px((x,y)=>{const v=Math.abs(Math.sin((x+y)/SZ*TAU+a(x,y)*9+b(x,y)*2)),k=(.97-.13*Math.max(0,1-v*2.6)*b(y,x)*1.5)*(.92+a(x,y)*.06+b(x,y)*.04);return[k*238,k*238,k*234]});put(28);px((x,y)=>{const t=c(),k=34+t*t*t*t*62+b(x,y)*8;return[k,k,k*1.04]});put(29)}
 // 30 məktəb: 3 enli pəncərə, alt taxça, hər biri 3 taylı
 {const W=[0,1,2].map(i=>[9+i*85.33,62,67,112]),pane=f=>{for(const[x,y,w,h]of W)for(let k=0;k<3;k++){f(x+4+k*(w-5)/3,y+36,(w-5)/3-3,h-40);f(x+4+k*(w-5)/3,y+4,(w-5)/3-3,28)}};base('plaster');for(const[x,y,w,h]of W){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x-3,y-4,w+6,h+10);g.fillStyle='#efeee8';g.fillRect(x,y,w,h);g.fillStyle='#a9a59a';g.fillRect(x-4,y+h,w+8,6)}
  pane((x,y,w,h)=>{const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,'#6d8594');q.addColorStop(1,'#222d35');g.fillStyle=q;g.fillRect(x,y,w,h)});put(30,()=>{g.fillStyle='#000';g.fillRect(0,0,SZ,SZ);g.fillStyle='rgb(128,128,128)';for(const[x,y,w,h]of W)g.fillRect(x,y,w,h+6);g.fillStyle='#fff';pane((x,y,w,h)=>g.fillRect(x,y,w,h))});for(let c=0;c<3;c++)LM[90+c]=LM[c]}
 // 31 köhnə asfalt meydança, 32 beton plitə 1.5 m
 {const a=noise(41,5),b=noise(42,110),c=noise(43,23),e=rng(44);px((x,y)=>{const k=(98+e()*34+b(x,y)*22+a(x,y)*26)*(Math.abs(a(y,x)+c(x,y)*.35-.68)<.006?.78:1);return[k,k*.985,k*.95]});put(31);
  px((x,y)=>{const u=x%128,v=y%128,i=(x>>7)+(y>>7)*2;const k=(158+[0,9,-8,4][i]+b(x,y)*18+a(x,y)*26-c(x,y)*10)*(u<2||v<2?.52:u<4||v<4?.88:1);return[k,k*.985,k*.945]});put(32)}
 // 33 solğun, axıntılı, yer-yer tökülmüş suvaq (altından kərpic/məhlul)
 {const a=noise(61,6),b=noise(62,26),c=noise(63,80),f=()=>{base('plaster');const d=g.getImageData(0,0,SZ,SZ),D=d.data;for(let y=0,i=0;y<SZ;y++)for(let x=0;x<SZ;x++,i+=4){const e=a(x,y)*.7+b(x,y)*.38+c(x,y)*.06,lo=y>190?(y-190)/66*.24:0,k=(.84+a(y,x)*.2)*(1-.1*b(x,y*.15));if(e+lo>.985){const q=.72+c(x,y)*.3;D[i]=150*q;D[i+1]=138*q;D[i+2]=120*q}else{const s=e+lo>.965?.78:1;D[i]*=k*s;D[i+1]*=k*s*.985;D[i+2]*=k*s*.955}}g.putImageData(d,0,0)};bay(f,33)}
 // 35 paslı sink: dalğalı vərəq, birləşmələrdən aşağı pas
 {const a=noise(71,6),b=noise(72,28),c=noise(73,90);px((x,y)=>{const h=Math.sin(x/SZ*30*TAU),l=y%(SZ/2),k=(.74+.18*h)*(l<3?.6:1),r=Math.max(0,Math.min(1,(a(x,y)*.75+b(x,y*.3)*.55+(1-l/(SZ/2))*.12-.7)*2.4)),n=.9+c(x,y)*.2;return[k*n*(206*(1-r)+142*r),k*n*(207*(1-r)+100*r),k*n*(204*(1-r)+74*r)]});put(35)}
 base('concrete');g.globalCompositeOperation='lighter';g.globalAlpha=.75;g.drawImage(I.concrete,0,0,SZ,SZ);g.globalAlpha=1;g.globalCompositeOperation='source-over';put(36);
 const t=new THREE.DataArrayTexture(data,SZ,SZ,NL);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
// cut=true: rabitə toru üçün kəsmə (discard) variantı; əsas material discard-sız qalır (telefon GPU-su üçün vacibdir)
export function arrayMaterial(tex,night,cut=false){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0,side:THREE.DoubleSide});
 if(cut)m.defines.CUT=1;else m.userData.cut=arrayMaterial(tex,night,true);
 m.onBeforeCompile=s=>{s.uniforms.uArr={value:tex};s.uniforms.uNight=night;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float layer;attribute vec2 auv;varying vec3 vA;varying float vS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=vec3(auv,layer);vS=fract(layer)*100.;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uArr;uniform float uNight;varying vec3 vA;varying float vS;float gMask;')
   .replace('#include <color_fragment>','vec4 ta=texture(uArr,vec3(vA.xy,floor(vA.z+.5)));gMask=ta.a;\n#ifdef CUT\nfloat fw=max(length(dFdx(vA.xy)),length(dFdy(vA.xy)))*256.;if(ta.a<mix(.5,fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.96+.02,smoothstep(1.2,2.6,fw)))discard;\n#endif\nif(floor(vA.z+.5)==26.)gMask=0.;diffuseColor.rgb*=ta.rgb*mix(vColor.rgb*1.25,vec3(1.),smoothstep(.2,.45,gMask));')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.12+.34*uNight,smoothstep(.7,.95,gMask));float lay=floor(vA.z+.5);if(lay==8.||lay==14.||lay==11.||lay==25.)roughnessFactor=.5;else if(lay==17.||lay==28.)roughnessFactor=.34;else if(lay==29.)roughnessFactor=.16+.3*uNight;else if(lay==24.||lay==10.||lay==20.||lay==22.)roughnessFactor=.95;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat hh=fract(sin(dot(floor(vA.xy)+floor(vS+.5),vec2(41.3,17.7)))*9173.1);totalEmissiveRadiance+=smoothstep(.7,.95,gMask)*uNight*step(.45,hh)*vec3(1.,.66,.3)*.75;')};
 return m}
// ------- həndəsə yığıcısı
// layer-in kəsr hissəsi (0–.39) səthin toxumudur: gecə hər pəncərə bütöv yanır və ya sönür (şeyder floor(layer+.5) oxuyur)
const seed=a=>{const h=Math.sin(a[0]*12.9898+a[1]*4.1414+a[2]*78.233)*43758.5453;return Math.floor((h-Math.floor(h))*40)*.01};
export class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.l=[];this.c=[];this.i=[]}
 quad(a,b,c,d,layer,col,u0,v0,u1,v1){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=d[0]-a[0],wy=d[1]-a[1],wz=d[2]-a[2];let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;if(nx*nx+ny*ny+nz*nz<1e-6){const e=c[0]-a[0],f=c[1]-a[1],g=c[2]-a[2],h=d[0]-b[0],i=d[1]-b[1],j=d[2]-b[2];nx=f*j-g*i;ny=g*h-e*j;nz=e*i-f*h}   /* iki künc üst-üstədir (dördyamac damın zirvəsi): normal diaqonallardan */const q=Math.hypot(nx,ny,nz)||1;nx/=q;ny/=q;nz/=q;const o=this.p.length/3;this.p.push(...a,...b,...c,...d);const L1=layer+seed(a);for(let k=0;k<4;k++){this.n.push(nx,ny,nz);this.l.push(L1);this.c.push(col[0],col[1],col[2])}this.u.push(u0,v0,u1,v0,u1,v1,u0,v1);this.i.push(o,o+1,o+2,o,o+2,o+3)}
 tri(a,b,c,layer,col,ua,ub,uc){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2];let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const q=Math.hypot(nx,ny,nz)||1;const o=this.p.length/3;this.p.push(...a,...b,...c);for(let k=0;k<3;k++){this.n.push(nx/q,ny/q,nz/q);this.l.push(layer);this.c.push(...col)}this.u.push(...ua,...ub,...uc);this.i.push(o,o+1,o+2)}
 box(x,y,z,dx,dz,hx,hy,hz,layer,col,s=1){ // mərkəz-alt, yönlü
  const P=(a,b,c)=>[x+dx*a*hx-dz*c*hz,y+b*hy,z+dz*a*hx+dx*c*hz],q=(a,b,c,d,w,h)=>this.quad(a,b,c,d,layer,col,0,0,w*s,h*s);
  q(P(-1,0,1),P(1,0,1),P(1,1,1),P(-1,1,1),hx*2,hy);q(P(1,0,-1),P(-1,0,-1),P(-1,1,-1),P(1,1,-1),hx*2,hy);q(P(1,0,1),P(1,0,-1),P(1,1,-1),P(1,1,1),hz*2,hy);q(P(-1,0,-1),P(-1,0,1),P(-1,1,1),P(-1,1,-1),hz*2,hy);q(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),hx*2,hz*2)}
 // nazik dirək: 3 tərəfli prizma
 post(x,y,z,h,r,layer,col){for(let i=0;i<3;i++){const a=i*2.0944,b=a+2.0944,p=(t,Y)=>[x+Math.cos(t)*r,Y,z+Math.sin(t)*r];this.quad(p(b,y),p(a,y),p(a,y+h),p(b,y+h),layer,col,0,0,.1,h/3)}}
 // rabitə toru (L.mesh) olan üçbucaqlar indeksin sonuna yığılır və ayrıca qrup olur; world.js: G.mesh(mat.build)
 mesh(mat){let k=0;const I=this.i,l=this.l;for(const v of l)if(Math.floor(v)===L.mesh){k=1;break}let cut=0;if(k){const a=[],b=[];for(let t=0;t<I.length;t+=3)(Math.floor(l[I[t]])===L.mesh?b:a).push(I[t],I[t+1],I[t+2]);this.i=a.concat(b);cut=b.length}const g=this.build(),n=this.i.length;if(cut){if(n>cut)g.addGroup(0,n-cut,0);g.addGroup(n-cut,cut,1)}const m=new THREE.Mesh(g,cut?[mat,mat.userData.cut]:mat);if(cut)m.customDepthMaterial=netDepth();m.castShadow=m.receiveShadow=true;return m}
 build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('auv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('layer',new THREE.Float32BufferAttribute(this.l,1));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.p.length/3>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));return g}}
// tor kölgə salmır (gözləri kölgə xəritəsinin pikselindən kiçikdir)
let nd=null;const netDepth=()=>nd||(nd=Object.assign(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),{onBeforeCompile:s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float layer;').replace('#include <project_vertex>','#include <project_vertex>\nif(layer>25.5&&layer<26.5)gl_Position=vec4(2.,2.,2.,1.);')}}));
export const lin=(h)=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
export const WALLC=['#f1ecdf','#ece2cb','#f4f1ea','#e6dcc9','#eee6d8','#dfe5e0','#efe5c4','#dfe4ea','#ead9c8','#c8d6da','#d2d9c6','#e2cbbb','#cdc8be'].map(lin),YEL=['#ead3a0','#e6c795','#dcc08c'].map(lin),WHITE=[.8,.8,.8],GATE=['#3a5a4a','#6d3530','#3d5068','#55585a','#6a5240','#8d9499','#7b2f2a','#9aa0a2'].map(lin),PIPE=lin('#c9a227');
// dam və divar metalı: rəng ekranda verilmiş rəng kimi görünsün (teksturanın orta parlaqlığı çıxılır)
export const tint=(h,l)=>lin(h).map((v,c)=>Math.min(2.4,v*.86/(1.25*LM[l*3+c]))),SHEET=['#9a9e9d','#878a88','#a8a69e','#7f8487','#8f8577'];
