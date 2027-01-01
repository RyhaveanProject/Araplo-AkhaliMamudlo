// Mağaza, köşk, ödəniş terminalı, yanacaqdoldurma məntəqəsi. Məlumat: features/08-shops.json (tools/gen/08-shops.mjs yaradır)
// a = fasadın baxdığı istiqamət, atan2(nz,nx); x,z = fasadın divardakı ortası (front, terminal) və ya modelin mərkəzi (qalanlar)
import {terrainH,hash} from '../map.js';
import {L,lin,tint} from '../geo.js';
import {signMesh} from './sign.js';
const FR=[.16,.17,.18],AW=['#5f7466','#7c4038','#4c6078','#8a8272','#6c6a66'],GL=[.404,.63,.482,.73];   // GL: plasterW qatında yalnız şüşə olan hissə
// yerli çərçivə: u = baxana görə sağa, o = divardan çölə
function frame(G,x,z,a,cx,cz){const nx=Math.cos(a),nz=Math.sin(a),ux=nz,uz=-nx,P=(u,y,o)=>[x-cx+ux*u+nx*o,y,z-cz+uz*u+nz*o];
 return{P,nx,nz,ux,uz,yaw:Math.atan2(nx,nz),th:(u,o)=>terrainH(x+ux*u+nx*o,z+uz*u+nz*o),w:(u,o)=>[x+ux*u+nx*o,z+uz*u+nz*o],
  box(u0,u1,y0,y1,o0,o1,l,c,s=.33){const p=P((u0+u1)/2,y0,(o0+o1)/2);G.box(p[0],y0,p[2],ux,uz,(u1-u0)/2,y1-y0,(o1-o0)/2,l,c,s)},
  q(u0,u1,y0,y1,o,l,c,uv=[0,0,1,1]){G.quad(P(u0,y0,o),P(u1,y0,o),P(u1,y1,o),P(u0,y1,o),l,c,...uv)},
  sign(extra,u,y,o,W,H,lines,opt,back){const p=P(u,y,o);extra.push(signMesh(p[0],y,p[2],this.yaw+(back?Math.PI:0),W,H,lines,opt))}}}
const box4=(f,segs,u0,u1,o0,o1,y)=>{const c=[[u0,o0],[u1,o0],[u1,o1],[u0,o1]].map(k=>f.w(...k));for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4];segs.push({t:0,ax:a[0],az:a[1],bx:b[0],bz:b[1],y})}};
const floorOf=p=>{let y=-1e9;for(let i=0;i<p.length;i+=2)y=Math.max(y,terrainH(p[i],p[i+1]));return y+.12};   // house.js ilə eyni döşəmə səviyyəsi
const SG={bg:'#ece9e0',fg:'#23282c',border:'#8b8a84'};
// vitrin: panel, şüşələr, qapı, çardaq, lövhə yeri, pillə. fl = döşəmə
function front(G,f,o,fl){const W=o.w,h=W/2,R=k=>hash(Math.round(o.x*10)+k,Math.round(o.z*10)),dw=W>7?1.7:1.05,T=.14,aw=tint(AW[R(1)*AW.length|0],L.metal);
 const pc=[.84,.82,.76],[e0,e1]=o.e||[-h,h],ST=tint('#9a968c',L.concrete);f.box(e0,e1,fl-.02,fl+.42,0,T,L.concrete,ST);f.box(e0,e1,fl+.42,fl+3.06,0,T,L.plaster,pc);
 const side=W<4.2?(R(2)<.5?-1:1):0,d0=side?side*(h-.25-dw/2)-dw/2:-dw/2,d1=d0+dw,g=T+.015,k=T+.05;
 const pane=(a,b,y0,y1)=>{f.q(a,b,y0,y1,g,L.plasterW,[1,1,1],GL);f.box(a-.05,b+.05,y0-.06,y0,T-.02,k,L.metal,FR);f.box(a-.05,b+.05,y1,y1+.06,T-.02,k,L.metal,FR)},bar=(u,y0,y1)=>f.box(u-.03,u+.03,y0,y1,T-.02,k,L.metal,FR);
 for(const[a,b]of[[-h+.25,d0-.25],[d1+.25,h-.25]]){const l=b-a;if(l<.6)continue;pane(a,b,fl+.55,fl+2.25);const n=Math.max(1,Math.round(l/1.5));for(let i=0;i<=n;i++)bar(a+l*i/n,fl+.55,fl+2.25)}
 pane(d0+.04,d1-.04,fl+.08,fl+2.2);bar(d0+.02,fl,fl+2.2);bar(d1-.02,fl,fl+2.2);if(dw>1.2)bar((d0+d1)/2,fl,fl+2.2);f.box(d0,d1,fl+.02,fl+.3,T-.02,k-.01,L.metal,FR);
 // çardaq
 const D=o.d||1.05,y1=fl+2.52,y0=fl+2.26,A=f.P(-h,y0,D+T),B=f.P(h,y0,D+T),C=f.P(h,y1,T),E=f.P(-h,y1,T);G.quad(A,B,C,E,L.metal,aw,0,0,W/2,.5);f.q(-h,h,y0-.16,y0,D+T,L.metal,aw,[0,0,W/2,.1]);
 for(const s of[-h,h]){const a=f.P(s,y0,T),b=f.P(s,y0,D+T),c=f.P(s,y1,T);G.tri(a,b,c,L.metal,aw,[0,0],[.5,0],[0,.2])}
 // lövhənin altlığı
 const sw=Math.min(W-.3,o.sw||5.2);f.box(-sw/2-.05,sw/2+.05,fl+2.53,fl+3.05,T,T+.06,L.metal,[.3,.3,.3]);
 // giriş pilləsi: döşəmədən yerə qədər
 const m=(d0+d1)/2,gy=Math.min(f.th(m-1,1.2),f.th(m+1,1.2),f.th(m,0)),n=Math.max(1,Math.min(12,Math.ceil((fl-f.th(m,1.2))/.19)));for(let i=0;i<n;i++)f.box(m-dw/2-.3,m+dw/2+.3,gy-.3,fl-.02-i*.17,i?D+.28*(i-1):0,D+.28*i,L.concrete,ST)}
const frontSign=(f,o,fl,extra)=>{const sw=Math.min(o.w-.3,o.sw||5.2);f.sign(extra,0,fl+2.79,.215,sw,.48,o.sign,SG)};
// ------- müstəqil kiçik mağaza (binası xəritədə olmayan nöqtə): W×D qutu, yastı dam
const SW=6,SD=4.6,shopFl=(f)=>Math.max(f.th(-SW/2,0),f.th(SW/2,0),f.th(-SW/2,-SD),f.th(SW/2,-SD))+.12;
const shopbox={far(G,o,cx,cz,segs){const f=frame(G,o.x,o.z,o.a,cx,cz),fl=shopFl(f),lo=Math.min(f.th(-SW/2,0),f.th(SW/2,0),f.th(-SW/2,-SD),f.th(SW/2,-SD))-.4,h=SW/2;
  f.box(-h,h,lo,fl,-SD,0,L.concrete,tint('#9a968c',L.concrete));f.box(-h,h,fl,fl+3.2,-SD,0,L.plaster,[.88,.85,.77]);f.box(-h-.25,h+.25,fl+3.2,fl+3.36,-SD-.25,.25,L.concrete,tint('#8a877f',L.concrete));front(G,f,{...o,w:SW-.4},fl);box4(f,segs,-h,h,-SD,.14,1e9)},
 near(G,o,cx,cz,segs,extra){const f=frame(G,o.x,o.z,o.a,cx,cz);frontSign(f,{...o,w:SW-.4},shopFl(f),extra)}};
// ------- mövcud binanın küçə divarında vitrin
const shopfront={far(G,o,cx,cz){front(G,frame(G,o.x,o.z,o.a,cx,cz),o,floorOf(o.p))},near(G,o,cx,cz,segs,extra){frontSign(frame(G,o.x,o.z,o.a,cx,cz),o,floorOf(o.p),extra)}};
// ------- köşk 2.6×2.1 m
const kb=f=>Math.max(f.th(-1.3,1),f.th(1.3,1),f.th(-1.3,-1),f.th(1.3,-1))+.1;
const kiosk={far(G,o,cx,cz,segs){const f=frame(G,o.x,o.z,o.a,cx,cz),y=kb(f),c=tint('#8d9a94',L.metal),h=1.3,d=1.05;f.box(-h-.1,h+.1,y-.6,y,-d-.1,d+.1,L.concrete,tint('#9a968c',L.concrete));f.box(-h,h,y,y+2.45,-d,d,L.metal,c);f.box(-h-.25,h+.25,y+2.45,y+2.57,-d-.2,d+.55,L.metal,[.32,.33,.34]);
  f.q(-h+.15,h-.15,y+1,y+1.95,d+.02,L.plasterW,[1,1,1],GL);for(const u of[-h+.12,0,h-.12])f.box(u-.03,u+.03,y+.97,y+1.98,d,d+.05,L.metal,FR);for(const v of[.94,1.95])f.box(-h+.09,h-.09,y+v,y+v+.06,d,d+.05,L.metal,FR);f.box(-h+.1,h-.1,y+.86,y+.92,d,d+.32,L.metal,[.5,.5,.48]);
  f.box(-.42,.42,y+.02,y+2.05,-d-.03,-d,L.metal,tint('#6d7873',L.metal));box4(f,segs,-h,h,-d,d,1e9)},
 near(G,o,cx,cz,segs,extra){const f=frame(G,o.x,o.z,o.a,cx,cz);f.sign(extra,0,kb(f)+2.2,1.07,2.2,.38,o.sign,SG)}};
// ------- divardakı ödəniş terminalı
const terminal={far(G,o,cx,cz){const f=frame(G,o.x,o.z,o.a,cx,cz),y=f.th(0,.3);f.box(-.5,.5,y-.3,y+.06,0,.75,L.concrete,tint('#9a968c',L.concrete));f.box(-.36,.36,y+.06,y+1.75,0,.42,L.metal,tint('#6e757c',L.metal));f.q(-.24,.24,y+1.05,y+1.45,.43,L.plasterW,[1,1,1],GL);f.box(-.26,.26,y+.84,y+.92,.42,.52,L.metal,[.6,.6,.6]);f.box(-.12,.12,y+.55,y+.68,.42,.45,L.metal,[.1,.1,.1])},
 near(G,o,cx,cz,segs,extra){const f=frame(G,o.x,o.z,o.a,cx,cz);f.sign(extra,0,f.th(0,.3)+1.61,.43,.66,.17,o.sign,{...SG,border:null})}};
// ------- yanacaqdoldurma: l×w örtük (OSM konturu), ada, kolonkalar, sütunlar; a = örtüyün uzun oxuna perpendikulyar
const pump=(f,u,y)=>{f.box(u-.42,u+.42,y,y+1.55,-.27,.27,L.metal,[.78,.78,.76]);f.box(u-.44,u+.44,y+1.55,y+1.72,-.29,.29,L.metal,[.3,.32,.34]);for(const s of[-1,1]){f.q(u-.28,u+.28,y+1.08,y+1.4,.285*s,L.plasterW,[1,1,1],GL);f.box(u+.44,u+.5,y+.55,y+1.15,s*.15-.05,s*.15+.05,L.metal,[.08,.08,.08])}};
const fuel={far(G,o,cx,cz,segs){const f=frame(G,o.x,o.z,o.a,cx,cz),h=o.l/2,d=o.w/2;let y=-1e9;for(const u of[-h,0,h])for(const v of[-d,0,d])y=Math.max(y,f.th(u,v));const g=y+.16,t=y+4.7;
  f.box(-h+1.2,h-1.2,y-.7,g,-.62,.62,L.concrete,tint('#9a968c',L.concrete));for(const u of[-h+2.2,h-2.2]){f.box(u-.17,u+.17,g,t,-.17,.17,L.metal,[.74,.74,.72]);const p=f.w(u,0);segs.push({t:1,x:p[0],z:p[1],r:.3,y:1e9})}
  f.box(-h,h,t,t+.75,-d,d,L.plaster,[.82,.83,.82]);f.box(-h-.03,h+.03,t,t+.09,-d-.03,d+.03,L.metal,FR);G.quad(f.P(-h,t,d),f.P(h,t,d),f.P(h,t,-d),f.P(-h,t,-d),L.plaster,[.8,.8,.78],0,0,4,2);
  for(const u of o.pumps){pump(f,u,g);const p=f.w(u,0);segs.push({t:1,x:p[0],z:p[1],r:.55,y:1e9})}box4(f,segs,-h+1.2,h-1.2,-.62,.62,g)},
 near(G,o,cx,cz,segs,extra){const f=frame(G,o.x,o.z,o.a,cx,cz),h=o.l/2,d=o.w/2;let y=-1e9;for(const u of[-h,0,h])for(const v of[-d,0,d])y=Math.max(y,f.th(u,v));for(const b of[0,1])f.sign(extra,0,y+5.11,(b?-1:1)*(d+.05),3.6,.52,o.sign,{...SG,border:null},b)}};
const pricepole={far(G,o,cx,cz,segs){const f=frame(G,o.x,o.z,o.a,cx,cz),y=f.th(0,0);f.box(-.9,.9,y-.4,y+.2,-.4,.4,L.concrete,tint('#9a968c',L.concrete));for(const u of[-.62,.62])f.box(u-.07,u+.07,y+.2,y+5.4,-.07,.07,L.metal,[.5,.51,.52]);f.box(-.85,.85,y+2.5,y+5.4,-.13,.13,L.metal,tint('#d9d9d4',L.metal));box4(f,segs,-.9,.9,-.4,.4,y+5)},
 near(G,o,cx,cz,segs,extra){const f=frame(G,o.x,o.z,o.a,cx,cz),y=f.th(0,0);for(const b of[0,1])f.sign(extra,0,y+3.95,(b?-1:1)*.15,1.6,2.7,o.sign,{...SG},b)}};
export const kinds={shopfront,shopbox,kiosk,terminal,fuel,pricepole};
