// Xüsusi obyektlərin reyestri. Chunk JSON-da d.o=[{t:'növ',id,x,z,a,src,conf,...}]
// Hər modul: export const kinds={növ:{far(G,o,cx,cz,segs,extra){}, near(G,o,cx,cz,segs,extra){}}}
//  far  – chunk yüklənəndə (uzaqdan da görünən əsas həcm), near – yalnız yaxın chunk-larda (xırda detal, yazı)
//  G: js/geo.js Geo; koordinat: X=o.x-cx, Y=terrainH, Z=o.z-cz; segs: kolliziya {t:0,ax,az,bx,bz,y}|{t:1,x,z,r,y} dünya koordinatında; extra: THREE.Mesh siyahısı
import * as shop from './shop.js';import * as worship from './worship.js';import * as pub from './public.js';import * as street from './street.js';
const K=Object.assign({},shop.kinds,worship.kinds,pub.kinds,street.kinds),miss=new Set();
const run=(f,G,o,cx,cz,segs,extra)=>{const k=K[o.t];if(!k){if(!miss.has(o.t)){miss.add(o.t);console.warn('Naməlum obyekt növü:',o.t)}return}k[f]?.(G,o,cx,cz,segs,extra)};
export const buildObject=(...a)=>run('far',...a),nearObject=(...a)=>run('near',...a);
