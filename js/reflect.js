// Dinamik əks: maşının ətrafı (evlər, ağaclar, yol, səma) kiçik kub xəritəyə çəkilir, kuzov, şüşə, gölməçə və su onu əks etdirir.
// Yük kadrlara bölünür: bir kadrda ən çoxu bir üz. Aşağı profildə söndürülüdür, yalnız səma əks olunur.
import * as THREE from 'three';
const SEQ=[0,1,2,4,5];   // üst, yan üzlər; alt üz yolun rəngi ilə doldurulur
export class Reflect{
 constructor(renderer,scene){this.r=renderer;this.scene=scene;this.i=-1;this.on=false;this.set=new Map();this.rt=null;this.c=new THREE.Color()}
 // k: 0 sönük, 1 orta (64 px), 2 yüksək (128 px)
 quality(k){const sz=[0,64,128][k];if(sz===this.sz)return;this.sz=sz;this.clear();this.cube?.dispose();this.cube=null;this.on=!!sz;if(!sz)return;this.gap=k===2?3:5;this.cube=new THREE.WebGLCubeRenderTarget(sz,{type:THREE.HalfFloatType,generateMipmaps:false});this.cam=new THREE.CubeCamera(.3,k===2?420:140,this.cube);if(k===2)for(const c of this.cam.children)c.layers.enable(1);this.cam.coordinateSystem=this.r.coordinateSystem;this.cam.updateCoordinateSystem();this.i=-1;this.w=0}
 // material siyahısı: [[material, intensivlik əmsalı]]
 use(list){for(const[m,k]of list)if(!this.set.has(m)){this.set.set(m,{k,i:m.envMapIntensity});if(this.rt)this.put(m)}}
 put(m){const o=this.set.get(m);m.envMap=this.rt.texture;m.envMapIntensity=o.i*o.k*(this.scene.environmentIntensity??1)}
 clear(){for(const[m,o]of this.set){if(m.envMap){m.envMap=null;m.envMapIntensity=o.i;m.needsUpdate=true}}this.rt?.dispose();this.rt=null}
 remove(m){const o=this.set.get(m);if(o){m.envMap=null;m.envMapIntensity=o.i;this.set.delete(m)}}
 drop(){for(const[m,o]of this.set){m.envMap=null;m.envMapIntensity=o.i}this.set.clear()}
 step(pos,hide){if(!this.on)return;if(++this.w<this.gap*(this.slow?2:1)&&this.rt)return;this.w=0;const r=this.r,C=this.cam;
  do{if(this.i<0){C.position.copy(pos);C.updateMatrixWorld(true);this.i=0}
   const vis=hide.map(o=>o.visible);for(const o of hide)o.visible=false;const old=r.getRenderTarget(),au=r.shadowMap.autoUpdate,fog=this.scene.fog;r.shadowMap.autoUpdate=false;
   if(this.i<SEQ.length){const f=SEQ[this.i];r.setRenderTarget(this.cube,f);r.clear();r.render(this.scene,C.children[f]);
    if(this.i===0){r.getClearColor(this.c);const a=r.getClearAlpha(),h=this.scene.fog?.color;r.setRenderTarget(this.cube,3);r.setClearColor(h?CL.copy(h).multiplyScalar(.28):0x222222,1);r.clear();r.setClearColor(this.c,a)}
    this.i++}
   else{const first=!this.rt;this.pm||=new THREE.PMREMGenerator(r);const ex=r.toneMappingExposure;this.rt=this.pm.fromCubemap(this.cube.texture,this.rt);r.toneMappingExposure=ex;this.i=-1;if(first)for(const m of this.set.keys()){this.put(m);m.needsUpdate=true}}
   r.setRenderTarget(old);r.shadowMap.autoUpdate=au;hide.forEach((o,i)=>o.visible=vis[i])}while(!this.rt)}}
const CL=new THREE.Color();
