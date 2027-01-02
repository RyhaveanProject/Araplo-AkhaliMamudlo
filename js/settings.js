// Ayarlar: yaddaş, keyfiyyət profilləri, cihazın avtomatik tanınması
const KEY='kendyolu.settings.v1';
export const PRESETS={
 low:   {pixel:.8, shadows:'off', draw:500,  trees:.45,grass:0,    aa:'off',fx:false,traffic:8, peds:6, env:'low'},
 medium:{pixel:1.5, shadows:'low', draw:750,  trees:.75,grass:0,    aa:'msaa',fx:false,traffic:12,peds:12,env:'low'},
 high:  {pixel:1.5,shadows:'high',draw:1100, trees:1,  grass:.6,   aa:'msaa',fx:true, traffic:18,peds:18,env:'high'},
 ultra: {pixel:2,  shadows:'ultra',draw:1600,trees:1,  grass:1,    aa:'msaa',fx:true, traffic:26,peds:26,env:'high'},
};
export const DEFAULTS={quality:'auto',fps:60,time:'day',car:'vaz011',weather:'live',vibro:true,flash:true,onlyReal:false,tmode:null,hour:13,tspeed:10,autoClutch:true,plates:{},colors:{},
 units:'kmh',steerSens:1,steerAssist:true,gyro:false,gyroSens:1,gyroDead:3,gyroSmooth:.75,gyroInvert:false,
 abs:true,tcs:true,esp:true,gearbox:'auto',autoCancel:true,camShake:true,dynFov:true,
 volMaster:.9,volEngine:.9,volFx:.9,volAmb:.6,camera:0,traffic:true,peds:true,autoReset:true,showPerf:false,lastPos:null,
 btnSize:'s',btnAlpha:.5,showG:null,startAt:'',hintHome:false};
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
export const S=Object.assign({},DEFAULTS);
export function load(){let j={};try{j=JSON.parse(store.get(KEY)||'{}')||{}}catch{}Object.assign(S,DEFAULTS,j);S.first=!store.get(KEY);if(!S.gfx)S.gfx={...PRESETS.medium};return S}
export function save(){const {first,...o}=S;store.set(KEY,JSON.stringify(o))}
export function applyPreset(q){S.quality=q;S.gfx={...PRESETS[q]};save()}
export const isTouch=()=>matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&!matchMedia('(pointer:fine)').matches;
// Cihazı yoxla: GPU adı + yaddaş + nüvə + qısa WebGL testi
export function detect(renderer){
 const gl=renderer.getContext();let gpu='';try{const e=gl.getExtension('WEBGL_debug_renderer_info');gpu=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch{}
 const mobile=isTouch(),mem=navigator.deviceMemory||(mobile?4:8),cores=navigator.hardwareConcurrency||4,px=screen.width*screen.height*Math.min(devicePixelRatio,2)**2;
 let s=mobile?1.2:2.2;
 if(/swiftshader|llvmpipe|software|basic render/i.test(gpu))s=0;
 else{if(/RTX|RX [5-9]\d{3}|Apple M[1-9]|Radeon Pro|Arc/i.test(gpu))s+=1.3;else if(/GTX 1[06]|GTX 9[78]|RX [45]\d\d/i.test(gpu))s+=.7;else if(/Intel.*(HD|UHD)/i.test(gpu))s-=.9;
  if(/Apple GPU/i.test(gpu))s+=mobile?.6:1;if(/Adreno.*[78]\d\d|Mali-G[67]1[05]|Immortalis|Xclipse/i.test(gpu))s+=.6;if(/Adreno.*[3-5]\d\d|Mali-[T4]|Mali-G[357][12]\b|PowerVR/i.test(gpu))s-=.7;
  if(mem<=3)s-=.7;if(cores>=8)s+=.2;if(cores<=4)s-=.3;if(px>6e6)s-=.3}
 const q=s<1?'low':s<2?'medium':s<3.2?'high':'ultra';
 return{q,gpu,mobile,mem,cores,score:s};
}
