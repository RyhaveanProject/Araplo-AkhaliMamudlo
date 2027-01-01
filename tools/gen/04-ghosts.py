# ML binalarının peyklə yoxlanması: bitki örtüyünə görə atılmış izlərdən hansı ətrafından seçilir?   python game/tools/gen/04-ghosts.py İŞ_QOVLUĞU ÇIXIŞ.json
# Meyar: 33 kadrın ≥75 %-də iz ətrafdakı 4–14 m halqadan parlaqdır VƏ bitkisi azdır, median parlaqlıq fərqi >50. Əks-yoxlama: təsadüfi yaşıl yerlərdə 1,25 % (400-dən 5) keçir.
import sys,json,duckdb,numpy as np
from shapely.geometry import shape,Polygon,LineString
from shapely.strtree import STRtree
from shapely import contains_xy
W=sys.argv[1].rstrip('/');MAP=sys.argv[3] if len(sys.argv)>3 else W+'/game/assets/map'
M=json.load(open(MAP+'/meta.json'));H=M['height'];R=2.5;ox,oz=H['ox'],H['oz'];D=W+'/data/stack/'
T=lambda c:((c[0]-M['lon0'])*M['kx'],-(c[1]-M['lat0'])*M['ky'])
S={k:np.load(D+k+'.npy',mmap_mode='r') for k in('B02','B03','B04','B08')};mo=np.array([int(d[4:6]) for d in json.load(open(D+'dates.json'))]);sm=(mo>=4)&(mo<=10)
def ser(p):
    x0,z0,x1,z1=p.bounds;X,Z=np.meshgrid(np.arange(x0,x1+1.25,1.25),np.arange(z0,z1+1.25,1.25));s=contains_xy(p,X,Z)
    ij=np.unique(np.stack([((Z[s]-3.1-oz)/R).astype(int),((X[s]-1.2-ox)/R).astype(int)],-1),axis=0)   # kadrlar 3.1/1.2 m sürüşükdür (sentinel-features.py)
    b,g,r,n=[np.median(np.asarray(S[k][:,ij[:,0].min():ij[:,0].max()+1,ij[:,1].min():ij[:,1].max()+1],np.float32)[:,ij[:,0]-ij[:,0].min(),ij[:,1]-ij[:,1].min()],axis=1) for k in('B02','B03','B04','B08')]
    return (n-r)/(n+r+1),(r+g+b)/3,(r-b)/(r+b+1),(r,g,b)
F=json.load(open(MAP+'/area.geojson'))['features'];P=lambda f:Polygon([T(c) for c in f['geometry']['coordinates'][0]]).buffer(0)
BP=[P(f) for f in F if 'building' in f['properties']];tr=STRtree(BP);RL=[LineString([T(c) for c in f['geometry']['coordinates']]) for f in F if 'highway' in f['properties']];rt=STRtree(RL)
q=duckdb.connect();q.execute('load spatial;set geometry_always_xy=true');out=[]
try: f2=np.load(D+'f2.npz');F2=[f2[k] for k in 'rgb']
except FileNotFoundError: F2=None
for g,i,ds in q.execute("select st_asgeojson(geometry),id,sources[1].dataset from '"+W+"/data/building.parquet' order by id").fetchall():
    p=Polygon([T(c) for c in json.loads(g)['coordinates'][0]]).buffer(0);c=p.centroid
    if not(-3233.5<c.x<M['halfX'] and abs(c.y)<M['halfZ']) or sum(p.intersection(BP[k]).area for k in tr.query(p))>=.5*p.area: continue
    a=p.buffer(-2);nd,br,rb,_=ser(a if a.area>20 else p);ring=p.buffer(14).difference(p.buffer(4))
    for k in tr.query(p.buffer(18)):
        if BP[k].intersection(p).area<.5*p.area: ring=ring.difference(BP[k].buffer(3))
    for k in rt.query(p.buffer(18)): ring=ring.difference(RL[k].buffer(5))
    n2,b2,r2,_=ser(ring);x,y=br-b2,nd-n2;v=dict(fb=np.mean(x>25),fn=np.mean(y<-.015),db=np.median(x),dn=np.median(y),brW=np.median(br[~sm]),rbW=np.median(rb[~sm]),nd=np.median(nd[sm]))
    col=None
    if F2:
        x0,z0,x1,z1=p.buffer(-2).bounds;X,Z=np.meshgrid(np.arange(x0,x1,1.2),np.arange(z0,z1,1.2));s=contains_xy(p.buffer(-2),X,Z);I,J=((Z[s]-oz)/R).astype(int),((X[s]-ox)/R).astype(int)
        col='#%02x%02x%02x'%tuple(int(np.clip(float(np.median(A[I,J]))/3600,0,1)**(1/1.9)*255) for A in F2)
    out.append(dict(id=i,src='ms' if ds.startswith('Micro') else 'osm',x=round(c.x,1),z=round(c.y,1),A=round(p.area),ok=bool(v['fb']>=.75 and v['fn']>=.75 and v['db']>50),film=bool(v['rbW']<.125 and v['brW']>780),rgb=col,v={k:round(float(t),3) for k,t in v.items()},r=[[round(a,2),round(b,2)] for a,b in list(p.exterior.coords)[:-1]]))
json.dump(out,open(sys.argv[2],'w'));print(len(out),'çatışmayan iz,',sum(o['ok'] for o in out),'təsdiqləndi')
