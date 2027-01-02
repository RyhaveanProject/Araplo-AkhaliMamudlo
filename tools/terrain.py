# Relyef: Terrain Tiles on AWS (Terrarium, z13) -> assets/map/height_raw.bin + meta.json hüdudları.   python3 tools/terrain.py KEŞ_QOVLUĞU
# Koordinat başlanğıcı (lat0, lon0, kx, ky), baza və chunk nömrələri DƏYİŞMİR, yalnız hüdud böyüyür.
# x0,x1,z0,z1 – oynanan sahə; height.ox/oz/nx/nz – relyef şəbəkəsi (oynanan sahədən ən azı 1 chunk + kənar böyük).
import json,math,os,sys,gzip,urllib.request,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/map/');D=sys.argv[1];m=json.load(open(A+'meta.json'));H=m['height'];R=H['res']
old=(H['ox'],H['oz'],H['nx'],H['nz']);raw=open(A+'height_raw.bin','rb').read();raw=np.frombuffer(gzip.decompress(raw),'<u2').reshape(H['nz'],H['nx'])
x0,x1,z0,z1=-4500.,round(m['halfX'],2) if 'x1' not in m else m['x1'],-2240.,2000.38   # qərb: Şüləvər (landuse sərhədi -4461), şimal: Şüləvər/Metsamula (-2218)
ox,oz,ex,ez=-4850.,-2600.,3350.,2300.
nx,nz=int((ex-ox)/R)+1,int((ez-oz)/R)+1;X,Z=np.meshgrid(ox+np.arange(nx)*R,oz+np.arange(nz)*R);lon,lat=m['lon0']+X/m['kx'],m['lat0']-Z/m['ky']
n=2**13;fx=(lon+180)/360*n;fy=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n;a0,a1,b0,b1=int(fx.min()-.1),int(fx.max()+.1),int(fy.min()-.1),int(fy.max()+.1)
T=np.zeros(((b1-b0+1)*256,(a1-a0+1)*256),np.float32);os.makedirs(D,exist_ok=True)
for x in range(a0,a1+1):
    for y in range(b0,b1+1):
        p=f'{D}/{x}_{y}.png'
        if not os.path.exists(p): urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{x}/{y}.png',p)
        t=np.asarray(Image.open(p).convert('RGB')).astype(np.float32);T[(y-b0)*256:(y-b0+1)*256,(x-a0)*256:(x-a0+1)*256]=t[...,0]*256+t[...,1]+t[...,2]/256-32768
h=map_coordinates(gaussian_filter(T,2.6),[(fy-b0)*256-.5,(fx-a0)*256-.5],order=1,mode='nearest');q=np.clip((h-H['base'])/H['scale'],0,65535).astype('<u2');print('min',h.min(),'max',h.max(),nx,nz)
i,j=round((old[1]-oz)/R),round((old[0]-ox)/R);c=q[i:i+old[3],j:j+old[2]].astype(int)-raw;print('köhnə sahədə fərq (m): max',abs(c).max()*H['scale'],'orta',abs(c).mean()*H['scale'])
q[i:i+old[3],j:j+old[2]]=raw
open(A+'height_raw.bin','wb').write(gzip.compress(q.tobytes(),9,mtime=0))
la=lambda z:round(m['lat0']-z/m['ky'],6);lo=lambda x:round(m['lon0']+x/m['kx'],6)
m.update(bbox=[la(z1),lo(x0),la(z0),lo(x1)],x0=x0,x1=x1,z0=z0,z1=z1,halfX=max(-x0,x1),halfZ=max(-z0,z1),height={**H,'nx':nx,'nz':nz,'ox':ox,'oz':oz});json.dump(m,open(A+'meta.json','w'));print(m)
