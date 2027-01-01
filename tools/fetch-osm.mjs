// OpenStreetMap-dan təzə yol/bina/torpaq məlumatı: node tools/fetch-osm.mjs && node tools/build-chunks.mjs
// bbox assets/map/meta.json-dan götürülür (south, west, north, east). Peyk əsaslı ML binalar saxlanılır, OSM binası olan yerdə OSM üstün tutulur.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const DIR=path.join(path.dirname(fileURLToPath(import.meta.url)),'../assets/map'),meta=JSON.parse(fs.readFileSync(path.join(DIR,'meta.json')));
const b=meta.bbox.join(','),q=`[out:json][timeout:120];(way["highway"](${b});way["building"](${b});way["landuse"](${b});way["natural"="water"](${b});way["waterway"](${b});way["railway"="rail"](${b});node["place"~"village|hamlet|town"](${b}););out geom;`;
const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':'kend-yolu-map-builder/1.0','Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)});if(!r.ok)throw new Error('Overpass '+r.status);
const els=(await r.json()).elements;if(!els.some(e=>e.tags?.highway))throw new Error('Cavabda yol yoxdur, fayl dəyişdirilmədi');
const old=JSON.parse(fs.readFileSync(path.join(DIR,'area.geojson'))),F=[];
for(const e of els){if(e.type==='node'){F.push({type:'Feature',properties:{place:e.tags.place,name:e.tags.name,'name:en':e.tags['name:en'],'name:az':e.tags['name:az']},geometry:{type:'Point',coordinates:[e.lon,e.lat]}});continue}
 const t=e.tags||{},c=e.geometry?.map(g=>[g.lon,g.lat]);if(!c)continue;const closed=c.length>3&&c[0][0]===c.at(-1)[0]&&c[0][1]===c.at(-1)[1],p={};
 if(t.highway)Object.assign(p,{highway:t.highway,name:t.name,surface:t.surface,bridge:t.bridge,oneway:t.oneway});else if(t.building)Object.assign(p,{building:'yes',class:t.building,levels:t['building:levels'],source:'OpenStreetMap'});else if(t.landuse)p.landuse=t.landuse;else if(t.railway)p.railway='rail';else Object.assign(p,{water:t.water||t.waterway||'pond',name:t.name});
 const area=!t.highway&&!t.railway&&closed;if((p.building||p.landuse)&&!area)continue;F.push({type:'Feature',properties:p,geometry:area?{type:'Polygon',coordinates:[c]}:{type:'LineString',coordinates:c}})}
const cen=f=>{const c=f.geometry.coordinates[0];return[c.reduce((a,p)=>a+p[0],0)/c.length,c.reduce((a,p)=>a+p[1],0)/c.length]},osm=F.filter(f=>f.properties.building).map(cen);
for(const f of old.features)if(f.properties.building&&/Microsoft/.test(f.properties.source||'')){const[x,y]=cen(f);if(!osm.some(o=>Math.abs(o[0]-x)<1e-4&&Math.abs(o[1]-y)<8e-5))F.push(f)}
fs.copyFileSync(path.join(DIR,'area.geojson'),path.join(DIR,'area.backup.geojson'));fs.writeFileSync(path.join(DIR,'area.geojson'),JSON.stringify({...old,features:F}));console.log('Hazır:',F.length,'obyekt. İndi: node tools/build-chunks.mjs');
