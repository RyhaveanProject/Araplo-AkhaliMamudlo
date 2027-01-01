// Ev redaktorunun məlumatı: assets/map/houses.json (paylaşılan) + bu brauzerdəki dəyişikliklər (IndexedDB)
export const H={all:{},mine:{}};
export const bkey=b=>b.key||Math.round(b.o[0]*2)/2+'_'+Math.round(b.o[1]*2)/2;
export function merged(b){const v=H.all[bkey(b)];if(!v)return b;const o={...b,...v};if(v.r!==undefined&&v.r!==3&&b.r===3&&!v.rs)o.rs='gable';if(v.n!==undefined||v.fl)o.h=Math.round(((v.n??b.n)*(v.fl||2.9)+.5)*10)/10;return o}
const db=()=>new Promise((r,j)=>{const q=indexedDB.open('kendyolu',1);q.onupgradeneeded=()=>q.result.createObjectStore('h');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=async(m,f)=>{const d=await db();return new Promise((r,j)=>{const t=d.transaction('h',m),q=f(t.objectStore('h'));t.oncomplete=()=>r(q.result);t.onerror=()=>j(t.error)})};
export async function loadHouses(){let base={};try{const r=await fetch('assets/map/houses.json',{cache:'no-cache'});if(r.ok)base=(await r.json()).houses||{}}catch{}try{H.mine=await tx('readonly',s=>s.get('mine'))||{}}catch{H.mine={}}H.all={...base,...H.mine}}
export async function saveHouse(k,v){if(v){H.all[k]=v;H.mine[k]=v}else{delete H.all[k];delete H.mine[k]}try{await tx('readwrite',s=>s.put(H.mine,'mine'));return true}catch{return false}}
export const exportHouses=()=>new Blob([JSON.stringify({version:1,houses:H.all})],{type:'application/json'});
export async function importHouses(file){const j=JSON.parse(await file.text());if(!j.houses||typeof j.houses!=='object')throw new Error('format');for(const k in j.houses)if(/^-?[\d.]+_-?[\d.]+$/.test(k))H.all[k]=H.mine[k]=j.houses[k];await tx('readwrite',s=>s.put(H.mine,'mine'));return Object.keys(j.houses).length}
