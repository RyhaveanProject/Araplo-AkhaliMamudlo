# Çoxtarixli Sentinel-2 yığını (oyun şəbəkəsi, 2.5 m): data/stack/*.npy
# python game/tools/sentinel-stack.py   (iş qovluğundan; data/scenes.json sentinel-scan.py-dan gəlir)
import json,os,numpy as np,rasterio,concurrent.futures as cf
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_origin
from scipy.ndimage import gaussian_filter,shift
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
m=json.load(open('game/assets/map/meta.json'));H=m['height'];R=2.5
w,h=int((H['nx']-1)*H['res']/R),int((H['nz']-1)*H['res']/R);tr=from_origin(m['lon0']+H['ox']/m['kx'],m['lat0']-H['oz']/m['ky'],R/m['kx'],R/m['ky'])
SC=[s for s,c in json.load(open('data/scenes.json')) if c<.001];os.makedirs('data/stack',exist_ok=True)
# ildə hər aydan bir neçə, 2026 üstün
pick=[];cnt={}
for s in sorted(SC,key=lambda s:-int(s.split('_')[-3])):
    d=s.split('_')[-3];k=d[4:6]
    if cnt.get(k,0)<3: pick.append(s);cnt[k]=cnt.get(k,0)+1
pick.sort(key=lambda s:s.split('_')[-3][4:]);print(len(pick),[s.split('_')[-3] for s in pick],flush=True)
def one(a):
    s,b=a
    o=np.zeros((h,w),np.float32)
    with rasterio.open('/vsicurl/'+B+s+b+'.tif') as r: reproject(rasterio.band(r,1),o,dst_transform=tr,dst_crs='EPSG:4326',resampling=Resampling.cubic)
    return o
bands=['B02','B03','B04','B08']
# sahə genişlənəndə köhnə yığının sürüşmələri saxlanılır (data/shifts.json: {tarix:[dz,dx] m}), yoxsa hər şey yenidən hesablanar
SH=json.load(open('data/shifts.json')) if os.path.exists('data/shifts.json') else {}
ref=None;F={b:[] for b in bands}
def reg(a,b):  # alt-piksel sürüşmə (faza korrelyasiyası, parlaqlıq qradiyenti)
    f=lambda q:np.fft.rfft2((q-gaussian_filter(q,8))*np.hanning(q.shape[0])[:,None]*np.hanning(q.shape[1])[None])
    c=np.fft.irfft2(f(a)*np.conj(f(b)),s=a.shape);c=gaussian_filter(c,1);i,j=np.unravel_index(c.argmax(),c.shape)
    p=lambda l,o,r:(l-r)/(2*(l-2*o+r)+1e-9);n,k=c.shape
    di=i+p(c[i-1,j],c[i,j],c[(i+1)%n,j]);dj=j+p(c[i,j-1],c[i,j],c[i,(j+1)%k])
    return (di-n if di>n/2 else di),(dj-k if dj>k/2 else dj)
with cf.ThreadPoolExecutor(6) as ex:
    for s in pick:
        r=list(ex.map(one,[(s,b) for b in bands]));off=1000 if min(q.min() for q in r)>=900 else 0
        r=[np.clip(q-off,1,None) for q in r];g=np.log(r[1])
        if ref is None: ref=g;d=(0,0)
        elif (k:=s.split('_')[-3]) in SH: d=[v/R for v in SH[k]]
        else: d=reg(ref,g)
        if max(map(abs,d))>6: print('atıldı',s,d);continue
        print(s.split('_')[-3],off,[round(v*R,1) for v in d],flush=True)
        for b,q in zip(bands,r): F[b].append(shift(q,d,order=1,mode='nearest').astype(np.float16))
for b in bands: np.save(f'data/stack/{b}.npy',np.stack(F[b]))
json.dump([s.split('_')[-3] for s in pick],open('data/stack/dates.json','w'))
