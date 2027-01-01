// Ağac, yarpaq, ot modelləri
import * as THREE from 'three';
import {terrainH,ground,hash,nearRoad,M} from '../map.js';
import {TAU,V,L,LM,Geo,lin,tint,SHEET,WALLC,YEL,WHITE,GATE,PIPE} from '../geo.js';
// ------- ağac modelləri: bir atlas (4 yarpaq növü + qabıq), ağac başına bir material = bir draw call
export const TREES=5;   // 0 qoz/enliyarpaq 1 qovaq 2 meyvə 3 tut 4 söyüd/yulğun
const AT=[[0,0,256,256],[256,0,256,256],[0,256,256,256],[0,256,256,256],[256,256,208,256]],BARK=[470,256,42,256],uvOf=([x,y,w,h],a,b)=>[(x+2+(w-4)*a)/512,1-(y+2+(h-4)*(1-b))/512];
export function leafTexture(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.clearRect(0,0,512,512);
 // [qutu, yarpaq sayı, uzunluq, en/uzunluq, rəng, topa sayı, topa radiusu]
 const clump=([X,Y,W,H],n,ll,asp,col,nl,rad)=>{g.save();g.beginPath();g.rect(X+3,Y+3,W-6,H-6);g.clip();const cx=X+W/2,cy=Y+H/2;g.strokeStyle='#4b3b25';g.lineWidth=3;for(let i=0;i<7;i++){const a=i/7*TAU;g.beginPath();g.moveTo(cx,cy);g.quadraticCurveTo(cx+Math.cos(a+.3)*W*.2,cy+Math.sin(a+.3)*H*.2,cx+Math.cos(a)*W*.37,cy+Math.sin(a)*H*.37);g.stroke()}
  const lob=[...Array(nl)].map((_,i)=>{const d=.1+r()*.19;return[cx+Math.cos(i*2.4+.3)*W*d,cy+Math.sin(i*2.4+.3)*H*d,rad*(.75+r()*.5)]});
  for(let i=0;i<n;i++){const b=lob[r()*nl|0],a=r()*TAU,d=Math.sqrt(r())*b[2]*(1+r()*.35),l=ll*(.7+r()*.7),q=.4+.6*Math.min(1,i/n*1.25)*(.6+r()*.5),k=r();g.save();g.translate(b[0]+Math.cos(a)*d,b[1]+Math.sin(a)*d);g.rotate(r()*TAU);g.fillStyle=`rgb(${(col[0]+k*48)*q|0},${(col[1]+k*50)*q|0},${(col[2]+r()*24)*q|0})`;g.beginPath();g.ellipse(0,0,l,l*asp,0,0,TAU);g.fill();g.restore()}g.restore()};
 clump(AT[0],1000,7.5,.44,[74,108,38],9,36);clump(AT[1],1500,4,.8,[72,106,40],12,31);clump(AT[2],950,7,.62,[86,122,36],8,37);
 // söyüd/yulğun: aşağı sallanan nazik çubuqlar
 {const[X,Y,W,H]=AT[4];g.save();g.beginPath();g.rect(X+3,Y+3,W-6,H-6);g.clip();for(let i=0;i<150;i++){const x=X+W*(.12+r()*.76),y=Y+H*(.05+r()*.3)*(1+Math.abs((x-X)/W-.5)),n=8+r()*14,dx=(r()-.5)*1.6,q=.5+.5*Math.min(1,i/120)*(.6+r()*.5);g.strokeStyle='#6a5a35';g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx*n,y+n*7.5);g.stroke();for(let k=0;k<n;k++){const u=r();g.fillStyle=`rgb(${(98+u*40)*q|0},${(122+u*42)*q|0},${(66+u*22)*q|0})`;g.beginPath();g.ellipse(x+dx*k+(r()-.5)*9,y+k*7.5,1.9,6,(r()-.5)*1.1,0,TAU);g.fill()}}g.restore()}
 {const[X,Y,W,H]=BARK;g.fillStyle='#75664f';g.fillRect(X,Y,W,H);for(let i=0;i<170;i++){const k=r();g.fillStyle=k<.55?`rgba(44,34,24,${.2+r()*.4})`:`rgba(168,152,126,${.15+r()*.3})`;g.fillRect(X+r()*W,Y+r()*H,1+r()*2.5,8+r()*30)}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
// h: gövdə radiusu r, tac mərkəzi cy, yarımoxlar R, kart sayı N və ölçüsü sz; f(y)= tacın en profili (y -1..1); lim: görünən budaq sayı; tn: rəng çaları
const SPEC=[{r:.21,cy:5.1,R:[3.5,2.6,3.5],N:54,sz:2.5,f:y=>y<-.45?.8:1,lim:3,tn:[.9,.96,.86]},
 {r:.19,cy:7.2,R:[1.25,5.9,1.25],N:58,sz:1.85,f:y=>1.12-.5*Math.max(0,y)-.25*Math.max(0,-y-.5),lim:0,tn:[.88,1,.9]},
 {r:.11,cy:2.8,R:[2,1.45,2],N:28,sz:1.75,f:y=>.86+.22*y,lim:3,tn:[1,1,.9]},
 {r:.18,cy:3.9,R:[2.35,2.05,2.35],N:42,sz:1.9,f:()=>1,lim:3,tn:[.96,1.08,.8]},
 {r:.15,cy:3.5,R:[2.7,2.6,2.7],N:40,sz:2.5,f:y=>1-.18*y,lim:3,tn:[1,1.02,1.08]}];
export function treeGeo(type,lod){let s=type*97+lod*13+5;const r=()=>(s=(s*16807)%2147483647)/2147483647;const p=[],n=[],u=[],c=[],ix=[];
 const S=SPEC[type]||SPEC[0],N=lod?Math.ceil(S.N*.27):S.N,sz=S.sz*(lod?1.7:1),[RX,RY,RZ]=S.R,rect=AT[type]||AT[0],wil=type===4;
 for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,q=Math.sqrt(1-y*y),a=i*2.39996+r(),lump=1+.24*Math.sin(a*3+type)*Math.cos(y*4+1.3),k=Math.min(.98,(.34+Math.sqrt(r())*.64)*lump),jt=lod?.9:k>.8?.35:.9,w=S.f(y),nx=Math.cos(a)*q,nz=Math.sin(a)*q,X=nx*RX*k*w,Y=S.cy+y*RY*k,Z=nz*RZ*k*w;
  let d,t,b;if(wil){d=V(Math.cos(a+r()-.5),.15,Math.sin(a+r()-.5)).normalize();t=V(0,1,0).cross(d).normalize();b=d.clone().cross(t)}else{d=V(nx+(r()-.5)*jt,y*.7+(r()-.5)*jt,nz+(r()-.5)*jt).normalize();t=V(r()-.5,r()-.5,r()-.5).cross(d).normalize();b=d.clone().cross(t)}
  const h=sz*(.75+r()*.5)/2*(k>.8&&!lod?.85:1),o=p.length/3,ao=.5+.5*Math.min(1,k*(.62+.45*(y*.5+.5)));
  for(const[e,f]of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(X+(t.x*e+b.x*f)*h,Math.max(.15,Y+(t.y*e+b.y*f)*h),Z+(t.z*e+b.z*f)*h);const m=V(X+t.x*e*h,(Y-S.cy)*.8*Math.min(1,RX/RY)+1+b.y*f*h*.6,Z+b.z*f*h).normalize();n.push(m.x,m.y,m.z);u.push(...uvOf(rect,e*.5+.5,f*.5+.5));c.push(ao*S.tn[0],ao*S.tn[1],ao*S.tn[2])}ix.push(o,o+1,o+2,o,o+2,o+3)}
 // gövdə və budaqlar (qabıq atlasın zolağındadır)
 const tube=(a,b,r0,r1,sg)=>{const o=p.length/3,l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);for(let i=0;i<=sg;i++){const t=i/sg*TAU,x=Math.cos(t),z=Math.sin(t);for(const[q,R,v]of[[a,r0,0],[b,r1,Math.min(1,l/5)]]){p.push(q[0]+x*R,q[1],q[2]+z*R);n.push(x,0,z);u.push(...uvOf(BARK,i/sg,v));c.push(.8,.8,.8)}}for(let i=0;i<sg;i++){const k=o+i*2;ix.push(k,k+1,k+2,k+2,k+1,k+3)}};
 const fork=S.cy-RY*.72,top=type===1?S.cy+RY*.3:lod||!S.lim?S.cy:fork;tube([0,-.4,0],[0,top,0],S.r*1.3,S.r*(type===1?.3:lod?.4:.8),lod?4:type===2?5:6);
 if(!lod)for(let i=0;i<S.lim;i++){const a=i/S.lim*TAU+type;tube([0,fork-.1,0],[Math.cos(a)*RX*.5,S.cy+RY*.25,Math.sin(a)*RZ*.5],S.r*.6,S.r*.2,3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.addGroup(0,ix.length,0);return g}
export function plantTexture(){const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<120;i++){const x=r()*128,h=18+r()*42,b=(r()-.5)*22;g.strokeStyle=`rgb(${92+r()*70|0},${118+r()*50|0},${52+r()*26|0})`;g.lineWidth=1+r()*1.6;g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+b*.3,64-h*.6,x+b,64-h);g.stroke()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
