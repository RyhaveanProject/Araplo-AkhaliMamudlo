// Su səthi: hərəkətli dalğa, fresnel, səma və ətrafın əksi, yağış halqaları. Forması OSM-dəndir; rəng və bulanıqlıq effektdir.
import * as THREE from 'three';
import {roadU,RIPPLE} from './road.js';
import {E} from '../envstate.js';
export const waterU={uWv:{value:.5}};
export function waterMaterial(uTime){const m=new THREE.MeshStandardMaterial({color:0x2c3a30,roughness:.07,metalness:0,transparent:true,opacity:1,depthWrite:false,envMapIntensity:1});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uNs:roadU.uNs,uRn:roadU.uRn,uTime,uWv:waterU.uWv});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform sampler2D uNs;uniform float uTime,uRn,uWv;
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNs,(i+f+.5)/256.).r*2.-1.;}
float wh(vec2 p){float t=uTime;return ns(p*.55+vec2(t*.22,t*.13))*.5+ns(p*vec2(1.5,1.2)+vec2(-t*.35,t*.41))*.28+ns(p*3.7+vec2(t*.8,-t*.62))*.12;}
${RIPPLE}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
vec2 wP=vW.xz;float wd=length(vW-cameraPosition),wf=1./(1.+wd*.03),e_=.06+wd*.004;float h0=wh(wP);vec2 wg=vec2(wh(wP+vec2(e_,0.))-h0,wh(wP+vec2(0.,e_))-h0)/e_*uWv*.16*wf;
if(uRn>.05&&wd<45.)wg+=ripple(wP*2.6,uTime)*min(1.,uRn*.3)*.35*(1.-wd/45.);
vec3 wN=normalize(vec3(-wg.x,1.,-wg.y));float wF=pow(1.-max(dot(wN,normalize(cameraPosition-vW)),0.),4.);
diffuseColor.rgb*=1.+.35*ns(wP*.07+9.);diffuseColor.a=mix(.74,.97,wF);`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(wN,0.)).xyz);')};
 m.customProgramCacheKey=()=>'water';return m}
export const waterStep=()=>{waterU.uWv.value=.35+Math.min(1.3,(E.wind.speed||0)*.11)};
