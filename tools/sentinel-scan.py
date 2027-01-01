# Sentinel-2 L2A (sentinel-cogs, açıq) buludsuz tarixləri tapır: python game/tools/sentinel-scan.py 2025 2026 > data/scenes.json
import sys,re,json,urllib.request,concurrent.futures as cf,numpy as np,rasterio
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds
B='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
S,W,N,E=41.338,44.835,41.380,44.916
def ls(p): return re.findall(r'<Prefix>([^<]+/)</Prefix>',urllib.request.urlopen(B+'?list-type=2&delimiter=/&prefix='+p).read().decode())
sc=[s for y in sys.argv[1:] for m in range(1,13) for s in ls(f'sentinel-s2-l2a-cogs/38/T/ML/{y}/{m}/') if s.count('/')>=7]
def f(s):
    try:
        with rasterio.open('/vsicurl/'+B+s+'SCL.tif') as r:
            w=from_bounds(*transform_bounds('EPSG:4326',r.crs,W,S,E,N),r.transform);a=r.read(1,window=w)
        return s,round(float(np.isin(a,[0,1,3,8,9,10,11]).mean()),4)
    except Exception as e: return s,9
with cf.ThreadPoolExecutor(8) as x: R=sorted(x.map(f,sc))
json.dump(R,sys.stdout)
