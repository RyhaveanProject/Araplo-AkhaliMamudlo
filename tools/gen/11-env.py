# Sentinel-2 yığınından su (çay yatağı, gölməçə) və ağac namizədləri -> assets/map/features/11-water.json, tools/gen/11-trees.bin
# python tools/gen/11-env.py <data qovluğu>   (əvvəl bir dəfə node tools/build-chunks.mjs: bina/yol maskası ondan oxunur)
# Hamısı conf:"est": OSM-də bu ərazidə heç bir ağac/bağ/üzümlük obyekti yoxdur, mövqe yalnız 10 m-lik peyk siqnalındandır.
import json,glob,gzip,math,os,sys,numpy as np,duckdb
from collections import deque
from PIL import Image,ImageDraw
from scipy.ndimage import shift,label,find_objects,gaussian_filter,binary_opening,binary_closing,distance_transform_edt as edt,map_coordinates
from scipy.signal import fftconvolve
from skimage.morphology import skeletonize,disk
from rasterio.features import shapes
from shapely import wkb
from shapely.geometry import shape,Polygon,box,MultiPoint
from shapely.ops import split
from shapely import transform as _tr
transform=lambda f,g:_tr(g,lambda q:np.column_stack(f(q[:,0],q[:,1])))
from shapely.geometry import LineString
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../');A=W+'assets/map/';D=sys.argv[1].rstrip('/')+'/'
m=json.load(open(A+'meta.json'));R=2.5;ox,oz=m['height']['ox'],m['height']['oz'];h,w=(m['height']['nz']-1)*4,(m['height']['nx']-1)*4;rng=np.random.default_rng(11)
c=lambda v,a,z:np.clip((v-a)/(z-a),0,1)
# ---------- mövsüm statistikası
dt=json.load(open(D+'stack/dates.json'));mo=np.array([int(d[4:6]) for d in dt]);B=lambda b:np.load(D+f'stack/{b}.npy',mmap_mode='r');sh=lambda a:shift(a,(3.1/R,1.2/R),order=1,mode='nearest').astype(np.float32)
G_,R_,N_=B('B03'),B('B04'),B('B08');F=lambda a,ix:np.stack([np.asarray(a[i],np.float32) for i in ix])
ix=np.nonzero((mo>=5)&(mo<=10))[0];n=F(N_,ix);r=F(R_,ix);nd=(n-r)/(n+r+1);m2,sd=sh(np.sort(nd,0)[2]),sh(nd.std(0));del n,r,nd
f=np.load(D+'stack/f2.npz');red,gr,nir=f['r'],f['g'],f['n']
wi=[i for i,d in enumerate(dt) if d>'20260625'];g=F(G_,wi);n=F(N_,wi);ndw,nl=sh(np.median((g-n)/(g+n+1),0)),sh(np.median(n,0));del g,n
# ---------- SU: çay yatağı hərəkətlidir; OSM konturu 2026 yatağı ilə uyuşmur, ona görə çay üçün peyk, göllər üçün OSM (+OSM-də olmayan 3 göl və xırda sututarlar)
raster=lambda P,v=1:(lambda im:(ImageDraw.Draw(im),[ImageDraw.Draw(im).polygon([((x-ox)/R,(z-oz)/R) for x,z in p],fill=v) for p in P],np.array(im)>0)[2])(Image.new('L',(w,h),0))
con=duckdb.connect();con.execute('load spatial');toG=lambda x,y:((np.asarray(x)-m['lon0'])*m['kx'],-(np.asarray(y)-m['lat0'])*m['ky'])
ov=[(k,transform(toG,wkb.loads(bytes(b)))) for k,b in con.execute(f"select class,st_aswkb(geometry) from '{D}water.parquet'").fetchall()]
lim=box(ox+2,oz+2,ox+w*R-2,oz+h*R-2);osm=[(k,p.intersection(lim)) for k,p in ov if p.geom_type=='Polygon' and p.intersects(lim)]
lake=raster([list(p.exterior.coords) for k,p in osm if k!='river']);rk=[p for k,p in ov if k=='river' and p.geom_type=='LineString']
buf=raster([list(q.exterior.coords) for p in rk for s in [p.intersection(lim).buffer(170)] for q in getattr(s,'geoms',[s]) if q.area>0])
wt=(ndw>-.12)&(nl<1500)&~lake
L,k=label(wt);s=np.bincount(L.ravel())*R*R;inb=np.bincount(L.ravel(),buf.ravel())*R*R;mean=np.bincount(L.ravel(),ndw.ravel())*R*R/np.maximum(s,1);s[0]=0;riv=np.isin(L,np.nonzero((s>1200)&(inb>.35*s)&(mean<.36))[0])   # durğun göl parlaq (NDWI>.36), axar çay yox
riv=binary_closing(riv,disk(4))&~lake;riv=binary_opening(riv,disk(1));L,k=label(riv);s=np.bincount(L.ravel())*R*R;s[0]=0;riv=np.isin(L,np.nonzero(s>2500)[0])
L,k=label(~riv);s=np.bincount(L.ravel())*R*R;riv|=np.isin(L,np.nonzero((s<900)&(s>0))[0])
pond=binary_opening((ndw>.05)&(nl<1300)&~lake&(edt(~riv)*R>18)|(ndw>.3)&~lake&~riv,disk(1));L,k=label(pond);s=np.bincount(L.ravel())*R*R;s[0]=0;pond=np.isin(L,np.nonzero(s>600)[0])&~riv
def simple(p):   # deşikli poliqon -> deşiksiz hissələr (dünya üçbucaqlayıcısı deşik bilmir)
    if not p.interiors: return [p]
    q=max(p.interiors,key=lambda i:Polygon(i).area);x,z=Polygon(q).centroid.coords[0];b=p.bounds;o=[]
    for g in split(p,LineString([(x,b[1]-9),(x,b[3]+9)]) if b[2]-b[0]>b[3]-b[1] else LineString([(b[0]-9,z),(b[2]+9,z)])).geoms: o+=simple(g)
    return o
def vec(M,k,src):
    o=[];M=gaussian_filter(M.astype(np.float32),1.6)>.47
    for g,v in shapes(M.astype(np.uint8),mask=M):
        p=shape(g);p=transform(lambda x,z:(np.asarray(x)*R+ox,np.asarray(z)*R+oz),p).simplify(2.2).buffer(0)
        for q in getattr(p,'geoms',[p]):
            q=Polygon(q.exterior,[i for i in q.interiors if Polygon(i).area>900])
            for t in simple(q):
                if t.area>250: o.append(dict(k=k,src=src,conf='approx',r=[[round(x,1),round(z,1)] for x,z in list(t.exterior.coords)[:-1]]))
    return o
WA=vec(riv,'river','sentinel-2026-07..12')+vec(pond,'pond','sentinel-2026-07..12')
# OSM-də olub xəritə kəsiyindən (44.839) qərbdə qalanlar: axın, ot sahələri; yeraltı boru (tunnel=culvert) səthdə çəkilmir
E=json.load(open(D+'osm_all.json'));lim2=box(ox,oz,ox+w*R,oz+h*R);xz=lambda e:[toG(*(q if not isinstance(q,dict) else (q['lon'],q['lat']))) for q in e['geometry']];rr=lambda q:[[round(float(a),1),round(float(b),1)] for a,b in q]
ST=[];GR=[]
for e in E:
    t=e['tags']
    if t.get('waterway') in('stream','canal','ditch','drain') and 'tunnel' not in t:
        l=LineString(xz(e)).intersection(lim2)
        for q in getattr(l,'geoms',[l]):
            if q.length>2: ST.append(dict(id='w'+e['id'],k=t['waterway'],src='osm',conf='real',l=rr(q.coords)))
    if t.get('landuse')=='grass': GR.append(dict(id='w'+e['id'],k='grass',src='osm',conf='real',r=rr(xz(e)[:-1])))
OLD=D+'old/' if os.path.exists(D+'old/meta.json') else None      # genişlənmə: köhnə sahənin suyu və ağacları olduğu kimi qalır, yalnız yeni zolaq əlavə olunur
if OLD:
    m0=json.load(open(OLD+'meta.json'));g0=m0['height'];ob_=box(g0['ox'],g0['oz'],-g0['ox'],-g0['oz']);NW=[]
    for q in WA:
        for p in getattr(d_:=Polygon(q['r']).buffer(0).difference(ob_),'geoms',[d_]):
            if p.area>250: NW.append({**q,'r':[[round(x,1),round(z,1)] for x,z in list(p.exterior.coords)[:-1]]})
    WA=json.load(open(OLD+'11-water.json'))['water']+NW;print('yeni su',len(NW))
json.dump(dict(objects=[],water=WA,streams=ST,land=GR,note='çay: Debed/Debeda, 2026 iyul–dekabr NDWI medianı; OSM çay poliqonu köhnə yatağı göstərir'),open(A+'features/11-water.json','w'),separators=(',',':'),ensure_ascii=False)
osr=raster([list(p.exterior.coords) for k,p in osm if k=='river'])
print('su: çay ha',riv.sum()*R*R/1e4,'OSM çay ha (deşiksiz)',osr.sum()*R*R/1e4,'kəsişmə ha',(riv&osr).sum()*R*R/1e4,'yeni göl',[(round(p['r'][0][0]),round(p['r'][0][1]),round(Polygon(p['r']).area)) for p in WA if p['k']=='pond'])
water=riv|pond|lake
# ---------- mövcud bina/yol maskaları
bl,ho=[],[]
for q in glob.glob(A+'chunks/*.json'):
    for b in json.load(open(q))['b']: P=list(zip(b['p'][::2],b['p'][1::2]));bl.append(P);b['k']=='house' and ho.append(P)
dB,dH=edt(~raster(bl))*R,edt(~raster(ho))*R
rd=json.load(open(A+'roads.json'));im=Image.new('L',(w,h),0);d=ImageDraw.Draw(im)
for e in rd['edges']: d.line([((x-ox)/R,(z-oz)/R) for x,z in zip(e['p'][::2],e['p'][1::2])],fill=1)
dR=edt(np.array(im)==0)*R;dW=edt(~water)*R
# ---------- ağac siqnalı: bütün yay sabit yaşıl (biçin/şum yoxdur), tünd qırmızı və yaşıl zolaq, yem bitkisindən aşağı NIR
T=c(m2,.36,.58)*c(sd,.18,.10)*c(red,740,430)*c(gr,860,700)*c(nir,4300,3500);T[water]=0
Y=c(m2,.24,.44)*c(sd,.22,.12)*c(red,1050,620)*c(nir,4300,3600);Y[water]=0          # həyət: dam ilə qarışıq piksel
# ---------- 1) xətti cərgələr
K=[];yy,xx=np.mgrid[-14:15,-14:15]*R;best=np.full((h,w),-1,np.float32);ang=np.zeros((h,w),np.float32)
for i in range(24):
    t=i*math.pi/24;u=xx*math.cos(t)+yy*math.sin(t);v=-xx*math.sin(t)+yy*math.cos(t);a=(abs(u)<=30)&(abs(v)<=3.8);b=(abs(u)<=30)&(abs(abs(v)-19)<=3.8);k=a/a.sum()-b/b.sum();q=fftconvolve(T,k[::-1,::-1].astype(np.float32),mode='same');s=q>best;best[s]=q[s];ang[s]=t
Ts=gaussian_filter(T,1.6);ln=(best>.3)&(Ts>.38)&(dH>22);sk=skeletonize(binary_closing(ln,disk(2)));L,k=label(sk,np.ones((3,3)));cnt=np.bincount(L.ravel());cnt[0]=0;sk&=cnt[L]>=10
pts=[];occ={}
def far(x,z,r):
    i,j=int(x//12),int(z//12)
    for a in(-1,0,1):
        for b in(-1,0,1):
            for p in occ.get((i+a,j+b),()):
                if (p[0]-x)**2+(p[1]-z)**2<r*r: return False
    return True
def put(x,z,cl,s): occ.setdefault((int(x//12),int(z//12)),[]).append((x,z));pts.append((x,z,cl,s))
at=lambda a,x,z:float(map_coordinates(a,[[(z-oz)/R-.5],[(x-ox)/R-.5]],order=1,mode='nearest')[0])
seen=np.zeros((h,w),bool);N8=[(a,b) for a in(-1,0,1) for b in(-1,0,1) if a or b];ends=sorted(zip(*np.nonzero(sk)),key=lambda p:sum(sk[min(h-1,max(0,p[0]+a)),min(w-1,max(0,p[1]+b))] for a,b in N8))
for p in ends:
    if seen[p]: continue
    q=deque([p]);seen[p]=True
    while q:
        i,j=q.pop();x,z=ox+(j+.5)*R,oz+(i+.5)*R;t=ang[i,j];nx,nz=-math.sin(t),math.cos(t);o=np.arange(-7.5,7.6,1.25);v=np.array([at(T,x+nx*a,z+nz*a) for a in o])
        a=float((o*v).sum()/max(v.sum(),1e-6));x+=nx*a;z+=nz*a
        s=at(T,x,z)
        if s>.3 and far(x,z,7.8+3.5*(1-s)): put(x,z,1,s)
        for a,b in N8:
            e=(i+a,j+b)
            if 0<=e[0]<h and 0<=e[1]<w and sk[e] and not seen[e]: seen[e]=True;q.append(e)
nline=len(pts);line=edt(~sk)*R<8
# ---------- 2) bağ: həyətdən kənar, düzbucaqlı, bircins sıx örtük -> uzun oxa paralel cərgə (10 x 8 m: telefon büdcəsi, real sıxlıq deyil)
core=binary_opening((T>.55)&(dH>30)&(dR>4),disk(7));L,k=label(core);orch=[];om=np.zeros((h,w),bool)
for i,s in enumerate(find_objects(L),1):
    M=L[s]==i;a=M.sum()*R*R
    if a<9000: continue
    zz,xx=np.nonzero(M);mr=MultiPoint(np.c_[ox+(xx+s[1].start+.5)*R,oz+(zz+s[0].start+.5)*R]).minimum_rotated_rectangle;q=np.array(mr.exterior.coords);e1,e2=q[1]-q[0],q[2]-q[1]
    if np.hypot(*e1)<np.hypot(*e2): e1,e2=e2,e1
    l1,l2=np.hypot(*e1),np.hypot(*e2);fill=a/mr.area;dark=float(np.median(gr[s][M]));hom=float(gr[s][M].std())
    print('bağ namizədi',[round(v) for v in mr.centroid.coords[0]],'m2',round(a),'dolğunluq',round(fill,2),'yaşıl',round(dark),'std',round(hom),'en',round(l2))
    if fill<.75 or dark<500 or l2<25: continue
    t=math.atan2(e1[1],e1[0]);orch.append((*mr.centroid.coords[0],round(t,3),round(a)));ct,st=math.cos(t),math.sin(t);cx,cz=mr.centroid.coords[0];G=np.zeros((h,w),bool);G[s]=M;G=edt(~G)*R<6;om|=G
    for v in np.arange(-l2/2+4,l2/2,10):
        for u in np.arange(-l1/2+3,l1/2,8):
            x,z=cx+u*ct-v*st,cz+u*st+v*ct
            if 0<=x-ox<w*R and 0<=z-oz<h*R and G[int((z-oz)/R),int((x-ox)/R)] and T[int((z-oz)/R),int((x-ox)/R)]>.3: put(x+rng.normal(0,.25),z+rng.normal(0,.25),2,.8)
norch=len(pts)-nline
# ---------- 3) qalan meşə/kolluq və həyət: siqnalın zirvəsindən başlayan, sıxlığı siqnala və yola yaxınlığa bağlı seyrəltmə
def scatter(S,mask,lo,cl,rad,jit):
    i,j=np.nonzero(mask&(S>lo));o=np.argsort(-(S[i,j]+rng.random(len(i))*jit))
    for k in o:
        a,b=i[k],j[k];x,z=ox+(b+rng.random())*R,oz+(a+rng.random())*R
        if far(x,z,min(12,rad(a,b))): put(x,z,cl,float(S[a,b]))
zz_,xx_=oz+np.arange(h)*R,ox+np.arange(w)*R;ins=((zz_>m['z0']+4)&(zz_<m['z1']-4))[:,None]&((xx_>m['x0']+4)&(xx_<m['x1']-4))[None]
k0=len(pts);scatter(Y,ins&(dH<=30)&(dB>1.6)&(dR>3)&~om,.35,3,lambda a,b:6.6+4*(1-Y[a,b]),.25);nyard=len(pts)-k0
k0=len(pts);far_=ins&(dH>30)&(dB>1.6)&(dR>3)&~om&~(line&(T<.75))
scatter(T,far_,.4,4,lambda a,b:(7.2 if dR[a,b]<45 else 9.6 if dR[a,b]<130 else 11.8)+3*(1-T[a,b]),.3);nwood=len(pts)-k0
P=[p for p in pts if m['z0']<p[1]<m['z1'] and m['x0']<p[0]<m['x1']]
# sinif: 1 cərgə 2 bağ 3 həyət 4 meşə/kolluq; +8: suya yaxın (<45 m); siqnal 0..31
if OLD: P=[p for p in P if not(-3240<p[0]<m0['halfX'] and abs(p[1])<m0['halfZ'])]
rec=(gzip.decompress(open(OLD+'11-trees.bin','rb').read()) if OLD else b'')+b''.join(np.array([round(x*5),round(z*5)],'<i2').tobytes()+bytes([cl+(8 if at(dW,x,z)<45 else 0),int(s*31)]) for x,z,cl,s in P)
open(W+'tools/gen/11-trees.bin','wb').write(gzip.compress(rec,9,mtime=0));print('namizəd',len(P),dict(cərgə=nline,bağ=norch,həyət=nyard,meşə=nwood),'bağ',orch)
