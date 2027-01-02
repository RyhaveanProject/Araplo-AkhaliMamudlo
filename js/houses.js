// Ev redaktorunun məlumatı: assets/map/houses.json (paylaşılan) + bu brauzerdəki dəyişikliklər (IndexedDB)
// Qeydin sahələri (hamısı seçimli; konturun özü heç vaxt dəyişmir). i: kontur kənarının nömrəsi (p massivində), p: 0..1 bayırdan baxanda soldan sağa, f: mərtəbə 1..n
//  köhnə: w divar materialı, wc rəng, k tip, n mərtəbə, fl mərtəbə hündürlüyü, win 1/0, photo{i:dataURL}, r örtük (0 dəmir 1 kirəmit 2 şifer 3 yastı 4 profil 5 köhnə sink), rs gable|hip|shed|mansard, urc, rh, bal, ch, fs, fc, gc, fh, hide
//  yeni: w1,w1c 1-ci mərtəbənin materialı/rəngi (w1=-1: divarla eyni) · wf pəncərə çərçivəsinin rəngi · fa{i:{w,c,f{mərtəbə0:{n say,s ölçü 0-3,t növ 0-3}}}}
//   drs[{i,p,t 0 taxta 1 dəmir 2 şüşəli 3 qaraj 4 rolet,w,c,f}] · ey[{i,p,f,w,d,g 0 açıq 1 şüşəbənd,r 0 barmaqlıq 1 taxta 2 hörgü 3 yoxdur,c}] · st[{i,p,f,dr ±1,c}] bayır pilləkəni · an[{i,p,w,d,h,g 0 yox 1 qapı 2 qaraj,m,c,r 0 maili 1 yastı}] əlavə tikili
//   rd zirvənin istiqaməti (gable/mansard: 0 uzununa 1 eninə; shed: hündür tərəf 0..3 = +v,-v,+u,-u) · eo damın çıxıntısı m · cw çardaq pəncərəsi · chp bacanın yeri -1..1 · gb damın alın üçbucağının materialı
//   hasar: gt darvaza növü 0-3, gp yeri 0..1, gw eni, go açıq, wk kiçik qapı -1 sol 0 yox 1 sağ · vf{s:'VERIFIED'|'PARTIAL',m:'eye'|'photo',d:'2027-01-02'}
export const H={all:{},mine:{},base:{}};
export const N={on:false};
// "Yalnız təsdiqlənmiş detallar". Çağırandan sonra: for(const k of[...world.chunks.keys()])world.rebuild(k)
export const setNeutral=on=>{const c=N.on!==!!on;N.on=!!on;return c};
export const isVerified=v=>v?.vf?.s==='VERIFIED';
export const bkey=b=>b.key||Math.round(b.o[0]*2)/2+'_'+Math.round(b.o[1]*2)/2;
const EDIT={house:1,hall:1,shed:1};
export function full(b,v=H.all[bkey(b)]){if(!v)return b;const o={...b,...v};if(v.r!==undefined&&v.r!==3&&b.r===3&&!v.rs)o.rs='gable';if(v.n!==undefined||v.fl)o.h=Math.round(((v.n??b.n)*(v.fl||2.9)+.5)*10)/10;return o}
// neytral görünüş: yalnız kontur, düz divar, peyk rəngində dam; uydurma pəncərə, qapı, eyvan yoxdur. Çəkilmiş şəkil qalır
const plain=(b,v)=>({...b,...(v?.hide?{hide:1}:{}),...(v?.photo?{photo:v.photo}:{}),pl:1,w:0,w1:-1,wc:'#c9c5bb',win:0,drs:[],ey:[],ch:false,bal:0,t:0,rs:b.r===3?undefined:'hip'});
export function merged(b){const v=H.all[bkey(b)];if(N.on&&b.sr==='est'&&!isVerified(v))return{...b,hide:1};return N.on&&EDIT[b.k]&&!isVerified(v)?plain(b,v):full(b,v)}
// hasar üçün: neytral rejimdə təsdiqlənməmiş evin hasarı çəkilmir
export const fenceHidden=k=>N.on&&!isVerified(H.all[k]);
const db=()=>new Promise((r,j)=>{const q=indexedDB.open('kendyolu',1);q.onupgradeneeded=()=>q.result.createObjectStore('h');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(m,f)=>{const d=await db();return new Promise((r,j)=>{const t=d.transaction('h',m),q=f(t.objectStore('h'));t.oncomplete=()=>{d.close();r(q.result)};t.onerror=t.onabort=()=>{d.close();j(t.error)}})};
const KEY=/^-?[\d.]+_-?[\d.]+$/;
// fayldan gələn qeyd: yalnız obyekt, şəkil yalnız data:image və ya assets/ yolu ola bilər
const clean=v=>{if(!v||typeof v!=='object'||Array.isArray(v))return null;const o={...v};for(const k of['drs','ey','st','an'])if(o[k]!==undefined&&!Array.isArray(o[k]))delete o[k];for(const k of['fa','photo','vf'])if(o[k]!==undefined&&(typeof o[k]!=='object'||!o[k]))delete o[k];for(const k of['wc','w1c','wf','urc','fc','gc'])if(o[k]!==undefined&&!/^#[\da-f]{6}$/i.test(o[k]))delete o[k];if(o.photo){const p={};for(const i in o.photo)if(/^\d+$/.test(i)&&/^(data:image\/(jpeg|png|webp);base64,|assets\/[\w./-]+$)/.test(o.photo[i])&&!String(o.photo[i]).includes('..'))p[i]=o.photo[i];o.photo=p;if(!Object.keys(p).length)delete o.photo}return o};
export async function loadHouses(){H.base={};try{const r=await fetch('assets/map/houses.json',{cache:'no-cache'});if(r.ok){const j=(await r.json()).houses||{};for(const k in j){const v=clean(j[k]);if(v)H.base[k]=v}}}catch{}try{H.mine=await tx('readonly',s=>s.get('mine'))||{}}catch{H.mine={}}H.all={...H.base,...H.mine}}
const put=()=>tx('readwrite',s=>s.put(H.mine,'mine'));
// v=null: ilkin hal. Paylaşılan faylda qeyd varsa onu boş qeyd örtür, yoxsa yenidən açanda qayıdardı
export async function saveHouse(k,v){if(v){H.all[k]=v;H.mine[k]=v}else{delete H.all[k];if(H.base[k])H.mine[k]={};else delete H.mine[k]}try{await put();return true}catch{return false}}
export const houseCount=()=>{const a=Object.values(H.all).filter(v=>Object.keys(v).length);return{all:a.length,ver:a.filter(isVerified).length,photo:a.filter(v=>v.photo).length}};
export const exportHouses=(photos=true)=>{const o={};for(const k of Object.keys(H.all).sort()){const v={...H.all[k]};if(!photos)delete v.photo;if(Object.keys(v).length)o[k]=v}return new Blob([JSON.stringify({version:2,houses:o})],{type:'application/json'})};
export async function importHouses(file){const j=JSON.parse(await file.text());if(!j.houses||typeof j.houses!=='object')throw new Error('format');let n=0;for(const k in j.houses){const v=KEY.test(k)&&clean(j.houses[k]);if(v){H.all[k]=H.mine[k]=v;n++}}await put();return n}
