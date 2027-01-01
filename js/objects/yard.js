// Hasar, darvaza, həyət. Məlumat formatı: tools/gen/06-yards.mjs başlığı. Hamısı ehtimaldır (conf:'est').
import {terrainH} from '../map.js';
import {L,lin,tint,SHEET,WALLC,GATE,PIPE} from '../geo.js';
const ly=(...n)=>{for(const k of n)if(L[k]!==undefined)return L[k];return 0};
let SEG=null;   // fences() və yards() eyni chunk üçün ardıcıl çağırılır; yards-a segs verilməyibsə bu işlənir
const BLK=['#a9a69c','#9c9a92','#b2ab9c'],PROFC=['#3f5f4e','#6f3a34','#7d8487','#46586b','#8a8c86','#5d4a3c'];
// üslub -> divar: qat, rəng, yarımqalınlıq, üst örtük. ov.fc varsa rəng odur
const wall=(st,c,fc)=>{const q=(c*997)%1,F=l=>fc?tint(fc,l):null;
 if(st===0){const l=ly('prof','metal');return{l,col:F(l)||tint(c<.3?SHEET[q*5|0]:PROFC[q*6|0],l),th:.025,plinth:c>.45}}
 if(st===1){const l=c<.75?ly('block','concrete'):L.concrete;return{l,col:F(l)||tint(BLK[q*3|0],l),th:.1,cap:c>.4}}
 if(st===2){const l=ly('rubble','stone');return{l,col:F(l)||[.8,.78,.74],th:.17,cap:c>.35}}
 if(st===3)return{l:L.brick,col:F(L.brick)||[.8,.78,.74],th:.12,cap:1};
 if(st===4)return{l:L.wood,col:F(L.wood)||[.42,.5,.72],th:.025};
 if(st===6){const l=c<.4?ly('plasterOld','plaster'):L.plaster;return{l,col:fc?lin(fc):WALLC[q*WALLC.length|0].map(v=>v*.86),th:.11,cap:1,pier:1}}
 return{l:L.metal,col:fc?lin(fc):[.5,.5,.48],th:.02}};
// p:[ax,az,bx,bz,növ] 0 küçə 1 darvaza 2 qonşu sərhədi 3 kiçik qapı 4 arxa.  Küçə parçasında sol tərəf (-dz,dx) həyətin içidir
export function fences(G,f,cx,cz,segs){SEG=segs;for(const y of f){const ov=y.v;if(ov&&ov.fs===-1)continue;
 const st0=ov&&ov.fs!==undefined?ov.fs:y.s,c=y.c,q=(c*613)%1,gc=ov&&ov.gc?lin(ov.gc).map(v=>v*1.3):GATE[(c*97|0)%GATE.length].map(v=>v*1.7),H=ov?.fh||y.h,W0=wall(st0,c,ov?.fc),
  sst=c<.45?5:c<.78?1:0,W2=sst===0?{l:ly('rust','metal'),col:ly('rust')?[.8,.78,.74]:tint(SHEET[2],L.metal),th:.025}:wall(sst,(c*7)%1),
  pw=st0===5||st0===4?.06:.19,pl=st0===3?L.brick:st0===2?ly('rubble','stone'):st0===6?L.plaster:pw<.1?L.metal:c<.5?L.plaster:ly('block','concrete'),pc=pl===L.metal?[.34,.35,.35]:pl===L.plaster?[.84,.82,.76]:st0===6?W0.col:[.74,.72,.68];
 for(let i=0;i<y.p.length;i+=5){const ax=y.p[i],az=y.p[i+1],bx=y.p[i+2],bz=y.p[i+3],g=y.p[i+4],l=Math.hypot(bx-ax,bz-az)||1,dx=(bx-ax)/l,dz=(bz-az)/l,ya=terrainH(ax,az)-.1,yb=terrainH(bx,bz)-.1,gt=g===1||g===3,
   h=gt?Math.max(1.95,H+.1):g===2?sst===5?1.25:1.5:g===4?1.2:H,X=ax-cx,Z=az-cz,
   // t: boyuna metr, s: eninə metr (+ içəri), y: yerdən
   P=(t,s,v)=>[X+dx*t-dz*s,ya+(yb-ya)*t/l+v,Z+dz*t+dx*s];
  const seg=(t0,s0,t1,s1)=>{const a=P(t0,s0,0),b=P(t1,s1,0);segs.push({t:0,ax:a[0]+cx,az:a[2]+cz,bx:b[0]+cx,bz:b[2]+cz,y:Math.min(a[1],b[1])+h})};
  if(gt){const w=g===1?l-pw*2:l-pw,t0=g===1?pw:0,hh=h-.12,kind=st0===5||st0===4?3:q<.4?0:q<.72?1:2,open=g===1&&y.op;
   // dirəklər: darvazanın iki yanında, kiçik qapının uzaq ucunda (yaxın dirək ortaqdır)
   for(const t of g===1?[0,l]:[l]){const p=P(t,0,0),r=g===3?pw*.7:pw;G.box(p[0],p[1],p[2],dx,dz,r,h+.18,r,pl,pc,.4);if(pw>.1)G.box(p[0],p[1]+h+.18,p[2],dx,dz,r+.04,.07,r+.04,L.concrete,[.74,.72,.68],.4)}
   // tay: oxdan (t,0) başlayıb (ex,ez) istiqamətində, en w; kind 0 dəmir lövhə 1 profil 2 aşağı lövhə, yuxarı barmaqlıq 3 boru çərçivə
   const leaf=(t,ex,es,w,u0,u1)=>{const p=(k,v)=>P(t+ex*k*w,es*k*w,v),B=(k0,k1,v0,v1,la,co,a=0,b=0,e=1,d=1)=>G.quad(p(k0,v0),p(k1,v0),p(k1,v1),p(k0,v1),la,co,a,b,e,d),fr=gc.map(v=>v*.7);
    if(kind===0)B(0,1,.16,hh,L.gate,gc,u0,0,u1,1);
    else if(kind===1){const la=ly('prof','metal');B(0,1,.16,hh,la,gc.map(v=>v*1.25),0,0,w/3,hh/3);for(const v of[.16,hh-.07])B(0,1,v,v+.07,L.metal,fr,0,0,w/3,.02)}
    else if(kind===2){B(0,1,.16,hh*.58,L.gate,gc,u0,0,u1,.55);B(0,1,hh-.06,hh,L.metal,fr,0,0,1,.02);const n=Math.max(3,Math.round(w/.2));for(let j=0;j<=n;j++)B(Math.min(1-.025/w,j/n),Math.min(1,j/n+.025/w),hh*.58,hh,L.metal,fr,0,0,.01,.3)}
    else{for(const v of[.16,hh*.45,hh-.05])B(0,1,v,v+.05,L.metal,fr,0,0,1,.02);for(const k of[0,.5,1])B(Math.max(0,k-.025/w),Math.min(1,k+.025/w),.16,hh,L.metal,fr,0,0,.02,1);for(let v=.35;v<hh-.1;v+=.2)B(0,1,v,v+.012,L.metal,[.55,.55,.52],0,0,1,.01)}};
   if(g===3){leaf(0,1,0,w,0,.5);seg(0,0,l,0)}
   else if(open){const a=1.36,C=Math.cos(a),S=Math.sin(a),lw=w/2;leaf(t0,C,S,lw,0,.5);leaf(l-t0,-C,S,lw,.5,1);seg(t0,0,t0+C*lw,S*lw);seg(l-t0,0,l-t0-C*lw,S*lw);for(const t of[0,l])seg(t-pw,0,t+pw,0)}
   else{leaf(t0,1,0,w/2,0,.5);leaf(l-t0,-1,0,w/2,1,.5);seg(0,0,l,0)}
  }else{seg(0,0,l,0);const s=g===2?sst:g===4?5:st0,W=g===2?W2:g===4?{l:L.metal,col:[.48,.47,.44],th:.02}:W0;
   if(s===5){ // tor: dirək + naqillər; geo.js-də kəsikli tor qoşulanda (L.meshCut) bir müstəvi
    const n=Math.max(1,Math.round(l/2.8));for(let k=0;k<n;k++){const p=P(l*k/n,0,0);G.post(p[0],p[1],p[2],h+.08,.035,L.metal,[.42,.41,.38])}
    if(L.meshCut)G.quad(P(0,0,.05),P(l,0,.05),P(l,0,h),P(0,0,h),L.mesh,[.8,.8,.8],0,0,l,h);else for(const v of g===4?[.3,.62,.98]:[.16,.38,.6,.82,1])G.quad(P(0,0,h*v-.012),P(l,0,h*v-.012),P(l,0,h*v+.012),P(0,0,h*v+.012),W.l,W.col,0,0,1,.02)}
   else{const t=W.th,e=t>.05?t*.6:0,k=(Math.floor((ax+az)*.5)%7)*.33,u=(l+e*2)/3,v=h/3,b=W.plinth&&g===0?.38:0;
    if(t<.05){G.quad(P(0,0,b),P(l,0,b),P(l,0,h),P(0,0,h),W.l,W.col,k,0,k+u,(h-b)/3);const p=P(0,.04,0);G.post(p[0],p[1],p[2],h+.05,.035,L.metal,[.3,.3,.3]);
     if(b){const T=.09,C=[.68,.66,.62],l0=ly('block','concrete');G.quad(P(0,T,0),P(l,T,0),P(l,T,b),P(0,T,b),l0,C,0,0,u,b/3);G.quad(P(l,-T,0),P(0,-T,0),P(0,-T,b),P(l,-T,b),l0,C,0,0,u,b/3);G.quad(P(0,T,b),P(l,T,b),P(l,-T,b),P(0,-T,b),L.concrete,C,0,0,u,.06)}}
    else{const T=W.cap?t+.04:t,C=[.72,.7,.66];G.quad(P(-e,t,0),P(l+e,t,0),P(l+e,t,h),P(-e,t,h),W.l,W.col,k,0,k+u,v);G.quad(P(l+e,-t,0),P(-e,-t,0),P(-e,-t,h),P(l+e,-t,h),W.l,W.col,k,0,k+u,v);
     if(W.cap){for(const s of[1,-1])G.quad(P(-e,T*s,h),P(l+e,T*s,h),P(l+e,T*s,h+.07),P(-e,T*s,h+.07),L.concrete,C,0,0,u,.02)}const H1=W.cap?h+.07:h;G.quad(P(-e,T,H1),P(l+e,T,H1),P(l+e,-T,H1),P(-e,-T,H1),L.concrete,C,0,0,u,.07);
     // sərbəst uclar: kəsik görünməsin
     for(const E of[-e,l+e])G.quad(P(E,T,0),P(E,-T,0),P(E,-T,H1),P(E,T,H1),W.l,W.col,0,0,.08,v);
     if(W.pier){const p=P(0,0,0);G.box(p[0],p[1],p[2],dx,dz,t+.06,h+.16,t+.06,W.l,W.col,.33)}}}}
  // qaz borusu yalnız bəzi küçələrdə, küçə boyu kəsilməz
  if(y.g&&(g===0||gt)){const Y=2.75,r=.04,o=-.24,a=P(0,o,Y),b=P(l,o,Y);G.quad([a[0],a[1]-r,a[2]],[b[0],b[1]-r,b[2]],[b[0],b[1]+r,b[2]],[a[0],a[1]+r,a[2]],L.plaster,PIPE,0,0,.2,.05);if(g!==1){const p=P(0,o,0);G.post(p[0],p[1],p[2],Y,.035,L.plaster,PIPE)}}}}}
// ------- həyət: 0 talvar, 1 bostan, 2 üzüm cərgəsi, 3 giriş yolu, 4 hin
export function yards(G,Y,cx,cz,segs=SEG){for(const[t,x,z,a,l,w,c]of Y){const dx=Math.cos(a),dz=Math.sin(a),X=x-cx,Z=z-cz,Q=(u,v,h)=>{const px=u*dx-v*dz,pz=u*dz+v*dx;return[X+px,terrainH(x+px,z+pz)+h,Z+pz]},
  line=(u0,v0,u1,v1,h)=>{if(!segs)return;const A=Q(u0,v0,0),B=Q(u1,v1,0);segs.push({t:0,ax:A[0]+cx,az:A[2]+cz,bx:B[0]+cx,bz:B[2]+cz,y:Math.min(A[1],B[1])+h})};
 if(t===1){const n=Math.max(1,Math.round(l/5)),k=.75+c*.45,col=c<.25?[.9,.74,.6]:[k*.72,k*.86,k*.66];for(let i=0;i<n;i++){const u0=-l/2+l*i/n,u1=-l/2+l*(i+1)/n;G.quad(Q(u0,w/2,.09),Q(u1,w/2,.09),Q(u1,-w/2,.09),Q(u0,-w/2,.09),L.rows,col,0,0,w/4,(u1-u0)/3)}continue}
 if(t===3){const gr=c<.55,la=gr?ly('asph','plaster'):ly('slab','concrete'),k=.85+(c*31%1)*.25,col=tint(gr?'#8a806f':'#9b978d',la).map(v=>v*k),n=Math.max(1,Math.round(l/2)),h=.06+(Math.round(w*10)%4)*.008;for(let i=0;i<n;i++){const u0=-l/2+l*i/n,u1=u0+l/n;G.quad(Q(u0,w/2,h),Q(u1,w/2,h),Q(u1,-w/2,h),Q(u0,-w/2,h),la,col,u0/3,0,u1/3,w/3)}continue}
 const y=terrainH(x,z);
 if(t===0){for(const u of[-l/2+.15,0,l/2-.15])for(const v of[-w/2+.1,w/2-.1]){const p=Q(u,v,-.1);G.post(p[0],p[1],p[2],2.45,.04,L.metal,[.4,.4,.38]);segs?.push({t:1,x:p[0]+cx,z:p[2]+cz,r:.06,y:p[1]+2.4})}G.box(X,y+2.3,Z,dx,dz,l/2,.28,w/2,L.vine,[.5+c*.25,.55+c*.2,.5],.4);G.quad(Q(-l/2,-w/2,2.3),Q(l/2,-w/2,2.3),Q(l/2,w/2,2.3),Q(-l/2,w/2,2.3),L.vine,[.35,.4,.3],0,0,l/3,w/3)}
 else if(t===4){const h=1.45,co=c<.5?[.75,.7,.62]:tint(BLK[1],ly('block','concrete')),la=c<.5?L.wood:ly('block','concrete'),u=l/2,v=w/2;G.box(X,y-.15,Z,dx,dz,u,h,v,la,co,.33);const r=.18,y1=y+h-.12,y2=y+h+.3,R=(a,b,Y)=>[X+a*dx-b*dz,Y,Z+a*dz+b*dx];G.quad(R(-u-r,v+r,y1),R(u+r,v+r,y1),R(u+r,-v-r,y2),R(-u-r,-v-r,y2),ly('rust','slate'),[.8,.78,.74],0,0,l/3,w/3);G.quad(R(-.3,v+.02,y),R(.3,v+.02,y),R(.3,v+.02,y+1),R(-.3,v+.02,y+1),L.wood,[.3,.26,.22],0,0,.3,.4);
  line(-u,-v,u,-v,h);line(u,-v,u,v,h);line(u,v,-u,v,h);line(-u,v,-u,-v,h)}
 else{G.box(X,y+.45,Z,dx,dz,l/2,1.15,w/2,L.vine,[.55+c*.25,.6+c*.2,.5],.4);line(-l/2,0,l/2,0,1.6);for(const u of[-l/2,l/2]){const p=Q(u,0,-.1);G.post(p[0],p[1],p[2],1.9,.045,L.concrete,[.7,.68,.64])}}}}
