# Sentinel-2 yığınından: istixanalar, səhv/çatışmayan binalar, dam rəngi, ağac xəritəsi, yer şəkli -> assets/map
# python game/tools/sentinel-features.py   (iş qovluğundan, sentinel-stack.py və geojson.py-dan sonra)
import json,gzip,math,os,numpy as np,numba as nb
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,shift,label,binary_opening,binary_closing,binary_dilation,find_objects
from shapely.geometry import Polygon,LineString,box
from shapely.strtree import STRtree
D='game/assets/map/';m=json.load(open(D+'meta.json'));H=m['height'];R=2.5;ox,oz=H['ox'],H['oz'];rng=np.random.default_rng(7)
# ---------- genişlənmə rejimi: data/old/ (əvvəlki area.geojson, trees.bin, meta.json, f2.npz) varsa köhnə sahə olduğu kimi qalır,
# yalnız yeni zolaq hesablanır. Yeni zolaqda peyk əlaməti ilə bina/istixana YARADILMIR (sentinel-gh/roof yoxdur), yalnız mənbə konturları.
OLD='data/old/' if os.path.exists('data/old/meta.json') else None
if OLD: m0=json.load(open(OLD+'meta.json'));H0=m0['height'];I0,J0=round((H0['oz']-oz)/R),round((H0['ox']-ox)/R);oldin=lambda x,z:-3233.5<x<m0['halfX'] and abs(z)<m0['halfZ']
# ---------- xüsusiyyətlər (buludsuz kadrların medianı + Richardson-Lucy kəskinləşdirmə)
def feats():
    dt=json.load(open('data/stack/dates.json'));mo=np.array([int(d[4:6]) for d in dt]);MM=[np.load(f'data/stack/{b}.npy',mmap_mode='r') for b in('B02','B03','B04','B08')];sm=(mo>=4)&(mo<=10);sp=np.isin(np.array(dt),['20260517','20260520','20260604'])
    parts=[]   # yaddaş üçün 200 sətirlik hissələrlə
    for y in range(0,MM[0].shape[1],200):
        A=[np.asarray(q[:,y:y+200],np.float32) for q in MM];nd=((A[3]-A[2])/(A[3]+A[2]+1))[sm];q=dict(nlo=np.percentile(nd,25,axis=0),nmed=np.median(nd,0))
        for n,a in zip('bgrn',A): q.update({n:np.median(a[sm],0),n+'w':np.median(a[~sm],0),n+'m':np.median(a[sp],0)})
        parts.append(q)
    q={k:np.concatenate([a[k] for a in parts]) for k in parts[0]};o=dict(nlo=q['nlo'],nmed=q['nmed'])
    def sharp(a,s=1.9,it=12):
        a=np.clip(a,1,None);x=a.copy()
        for _ in range(it): x=np.clip(x*gaussian_filter(a/np.maximum(gaussian_filter(x,s),1),s),1,None)
        return x
    for n in 'bgrn':
        o[n]=sharp(q[n]);o[n+'w']=q[n+'w']
        if n!='n': o[n+'m']=sharp(q[n+'m'],1.7,8)
    return {k:shift(v,(3.1/R,1.2/R),order=1,mode='nearest').astype(np.float32) for k,v in o.items()}  # kadrların orta yerinə qaytar
try: f=dict(np.load('data/stack/f2.npz'))
except FileNotFoundError:
    f=feats()
    if OLD:   # köhnə sahə dəyişmir; kənarında 40 m hamar keçid
        f0=np.load(OLD+'f2.npz');hh,ww=f0['r'].shape;a=np.zeros((hh,ww),np.float32);a[24:-24,24:-24]=1;a=np.clip(gaussian_filter(a,5)*2-1,0,1);d=(slice(I0,I0+hh),slice(J0,J0+ww))
        for k in f: print(k,'köhnə/yeni fərq medianı',round(float(np.median(abs(f[k][d]-f0[k])[40:-40,40:-40])),4),'qiymət',round(float(np.median(f0[k])),4));f[k][d]=f[k][d]*(1-a)+f0[k]*a
    np.savez('data/stack/f2.npz',**f)
r,g,b,n=[f[k] for k in 'rgbn'];rw,gw,bw=[f[k] for k in('rw','gw','bw')];h,w=r.shape
c=lambda v,a,z:np.clip((v-a)/(z-a),0,1)
nd=(n-r)/(n+r);rb=(r-b)/(r+b);rbw=(rw-bw)/(rw+bw);br=(r+g+b)/3;brw=(rw+gw+bw)/3
# plyonka əlaməti: neytral rəng (R~B) həm yayda, həm qışda + parlaqlıq + orta NDVI
P=((c(rb,.20,.10)+c(rbw,.20,.10))*.5*c(br,700,1050)*c(brw,800,1050)*c(nd,.60,.46)*c((g-r)/(g+r),-.1,-.04)).astype(np.float32)
px=lambda q:np.array([((a[0]-m['lon0'])*m['kx'],-(a[1]-m['lat0'])*m['ky']) for a in q])
ll=lambda q:[[round(float(x/m['kx']+m['lon0']),7),round(float(-z/m['ky']+m['lat0']),7)] for x,z in q]
at=lambda a,x,z:a[np.clip(((z-oz)/R).astype(int),0,h-1),np.clip(((x-ox)/R).astype(int),0,w-1)]
def inner(p,k=1.2):
    q=p.buffer(-min(2.0,math.sqrt(p.area)*.16));q=q if q.area>4 else p;x0,z0,x1,z1=q.bounds
    X,Z=np.meshgrid(np.arange(x0+k/2,x1,k),np.arange(z0+k/2,z1,k));from shapely import contains_xy
    s=contains_xy(q,X,Z);return (X[s],Z[s]) if s.any() else (np.array([p.centroid.x]),np.array([p.centroid.y]))
def obb(p):
    q=np.array(p.minimum_rotated_rectangle.exterior.coords)[:4];a,bb=q[1]-q[0],q[2]-q[1];la,lb=np.hypot(*a),np.hypot(*bb)
    if la<lb: a,la,lb=bb,lb,la
    return la,lb,math.atan2(a[1],a[0])
gj=json.load(open(D+'area.geojson'));F=[q for q in gj['features'] if  q['properties'].get('source') not in('sentinel-gh','sentinel-roof')]
W=dict(trunk=9.5,primary=7.6,secondary=7.2,tertiary=6.4,unclassified=5.4,residential=4.8,living_street=4.6,service=4,track=3.2,path=1.6)
BL=[q for q in F if 'building' in q['properties']];PG=[Polygon(px(q['geometry']['coordinates'][0])) for q in BL];keep=[];st=dict(ghost=0,gh=0,old=0,new=0)
K=lambda q:json.dumps(q['geometry']['coordinates']);old={K(q):q for q in json.load(open(OLD+'area.geojson'))['features'] if 'building' in q['properties']} if OLD else {}
ghp=[];bld=[]
for q,p in zip(BL,PG):
    if not p.is_valid: p=p.buffer(0)
    if OLD and (K(q) in old or oldin(p.centroid.x,p.centroid.y)):
        if K(q) in old: q['properties']=old[K(q)]['properties'];bld.append(p);st['old']+=1
        else: q['properties']['ghost']=1
        continue
    st['new']+=1
    pr=q['properties'];pr.pop('roofrgb',None);X,Z=inner(p);v={k:float(np.median(at(a,X,Z))) for k,a in dict(P=P,nd=nd,nmed=f['nmed'],nlo=f['nlo'],r=r,g=g,b=b).items()};la,lb,th=obb(p);A=p.area
    if pr.get('source','').startswith('Micro'):
        if A>250 and v['nmed']>.55 and v['P']<.2: st['ghost']+=1;q['properties']['ghost']=1 if A>1500 else 0;F.append(dict(type='Feature',properties=dict(landuse='vines'),geometry=q['geometry'])) if A<=1500 else 0;q['properties']['ghost']=1;continue
        pr.pop('class',None)
        if A>=70 and v['P']>.5 and v['nd']>.12 and (la/lb>=2.2 or A>=220): pr['class']='greenhouse';st['gh']+=1;ghp.append((p.centroid.x,p.centroid.y,th))
    bld.append(p)
    if A>=28: pr['roofrgb']='#%02x%02x%02x'%tuple(int(np.clip(v[k]/3600,0,1)**(1/1.9)*255) for k in 'rgb')
    keep.append(q)
F=[q for q in F if not('building' in q['properties'] and q['properties'].pop('ghost',0))]
if OLD: F+=[q for q in old.values() if q['properties'].get('source','').startswith('sentinel')]
# ---------- tutulu sahə (1 m)
ow,oh=int(w*R),int(h*R);im=Image.new('L',(ow,oh),0);d=ImageDraw.Draw(im);I=lambda q:[(x-ox,z-oz) for x,z in q]
pol=lambda gg,v:[d.polygon(I(s.exterior.coords),fill=v) for s in getattr(gg,'geoms',[gg]) if s.area>0]
for p in bld: pol(p.buffer(1.2,join_style=2),1)
RL=[]
for q in F:
    pr=q['properties'];t=q['geometry']
    if 'highway' in pr: L=LineString(px(t['coordinates']));hw=W.get(pr['highway'],4.2)/2;RL.append((L,hw));pol(L.buffer(hw+2.4),1)
    elif 'railway' in pr: pol(LineString(px(t['coordinates'])).buffer(5),1)
    elif 'water' in pr and t['type']=='Polygon': pol(Polygon(px(t['coordinates'][0])).buffer(0),1)
occ=np.array(im,np.uint8)
# ---------- çatışmayan damlar: bitkisiz (NDVI<0.1) parlaq və ya qırmızı ləkə, üstündə bina yoxdur
far=np.array(Image.fromarray(occ).resize((w,h),Image.BOX))  # 0..1
near=binary_dilation(np.array(Image.fromarray(occ*255).resize((w,h),Image.BOX))>90,iterations=1)
red=(r-g)/(r+g);vill=gaussian_filter((np.array(Image.fromarray(occ*255).resize((w,h),Image.BOX))>90).astype(np.float32),16)>.08
roof=(nd<.14)&(f['nmed']<.16)&((br>2000)|((red>.2)&(r>1500)))&~near&vill;roof=binary_opening(roof,iterations=1);lb_,k=label(roof);new=[]
for i,sl in enumerate([] if OLD else find_objects(lb_),1):
    zz,xx=np.nonzero(lb_[sl]==i);zz=zz+sl[0].start;xx=xx+sl[1].start;A=len(zz)*R*R
    if not 45<=A<=1500: continue
    from shapely.geometry import MultiPoint
    p=MultiPoint([(ox+(x+.5)*R,oz+(z+.5)*R) for x,z in zip(xx,zz)]).buffer(.9).minimum_rotated_rectangle
    if A/p.area<.55: continue
    new.append(p);pol(p.buffer(1.2,join_style=2),1);F.append(dict(type='Feature',properties=dict(building='yes',source='sentinel-roof',roofrgb='#%02x%02x%02x'%tuple(int(np.clip(float(np.median(a[zz,xx]))/3600,0,1)**(1/1.9)*255) for a in(r,g,b))),geometry=dict(type='Polygon',coordinates=[ll(p.exterior.coords)])))
st['yeni dam']=len(new);occ=np.array(im,np.uint8)
# ---------- istiqamət sahəsi: struktur tenzoru + uzun ML binalar
lg=np.log(br+brw);gz,gx=np.gradient(gaussian_filter(lg,.7));Jx,Jz,Jc=[gaussian_filter(v,5) for v in(gx*gx,gz*gz,gx*gz)]
C2,S2=(Jz-Jx),-2*Jc;mag=np.hypot(C2,S2)/(Jx+Jz+1e-6);nrm=np.hypot(C2,S2)+1e-9;C2,S2=C2/nrm*mag,S2/nrm*mag   # 2θ vektoru, zolaq boyunca
ca,sa,wa=[np.zeros((h,w),np.float32) for _ in range(3)]
for x,z,t in ghp: i,j=int((z-oz)/R),int((x-ox)/R);ca[i,j]+=math.cos(2*t);sa[i,j]+=math.sin(2*t);wa[i,j]+=1
ca,sa,wa=[gaussian_filter(v,9) for v in(ca,sa,wa)];k=c(wa,0,.0012);q=np.hypot(ca,sa)+1e-9;C2=C2*(1-k)+ca/q*k;S2=S2*(1-k)+sa/q*k
@nb.njit(cache=False)
def mean(P,occ,x,z,ct,stt,L,Wd,ox,oz,R):
    s=0.;k=0;nl=int(L/2.)+1;nw=int(Wd/1.9)+1
    for i in range(nl):
        u=-L/2+L*i/(nl-1)
        for j in range(nw):
            v=-Wd/2+Wd*j/(nw-1);X=x+u*ct-v*stt;Z=z+u*stt+v*ct;a=int(Z-oz);e=int(X-ox)
            if a<0 or e<0 or a>=occ.shape[0] or e>=occ.shape[1] or occ[a,e]: return -1.
            s+=P[int((Z-oz)/R),int((X-ox)/R)];k+=1
    return s/k
@nb.njit(cache=False)
def fill(occ,x,z,ct,stt,L,Wd,ox,oz):
    L+=1.2;Wd+=1.;nl=int(L/.6)+1;nw=int(Wd/.6)+1
    for i in range(nl):
        for j in range(nw):
            u=-L/2+L*i/(nl-1);v=-Wd/2+Wd*j/(nw-1);a=int(z+u*stt+v*ct-oz);e=int(x+u*ct-v*stt-ox)
            if 0<=a<occ.shape[0] and 0<=e<occ.shape[1]: occ[a,e]=1
LN=np.array([14.,18,23,29,36,44,54,66]);MN=.74
@nb.njit(cache=False)
def best(P,occ,C2,S2,x,z,ox,oz,R,MN):
    i=int((z-oz)/R);j=int((x-ox)/R);bs=0.;o=(0.,0.,0.,0.)
    for t in range(24):
        th=t*math.pi/24;ct=math.cos(th);s=math.sin(th);al=C2[i,j]*math.cos(2*th)+S2[i,j]*math.sin(2*th)
        for Wd in(6.5,8.):
            for L in LN:
                q=mean(P,occ,x,z,ct,s,L,Wd,ox,oz,R)
                if q<0: break
                if q<MN: continue
                v=L**.8*Wd*(q-.5)*(1+.7*al)
                if v>bs: bs=v;o=(th,L,Wd,q)
    return bs,o
@nb.njit(cache=False)
def pack(P,occ,C2,S2,ox,oz,R,MN,seeds):
    out=[]
    for ps in range(5):
        sc=np.zeros(len(seeds))
        for k in range(len(seeds)): sc[k]=best(P,occ,C2,S2,seeds[k,0],seeds[k,1],ox,oz,R,MN)[0]
        for k in np.argsort(-sc):
            if sc[k]<=14: break
            bs,(th,L,Wd,q)=best(P,occ,C2,S2,seeds[k,0],seeds[k,1],ox,oz,R,MN)
            if bs<sc[k]*.8 or bs<=14: continue
            x,z=seeds[k];ct=math.cos(th);s=math.sin(th);fill(occ,x,z,ct,s,L,Wd,ox,oz);out.append((x,z,th,L,Wd,q))
            for sd in(-1,1):      # yanaşı paralel cərgə
                X,Z=x,z;LL=L
                for it in range(14):
                    X0=X-s*(Wd+1.3)*sd;Z0=Z+ct*(Wd+1.3)*sd;bv=0.;bb=(0.,0.,0.)
                    for L2 in LN:
                        for du in range(-8,9,2):
                            X1=X0+ct*du;Z1=Z0+s*du;q2=mean(P,occ,X1,Z1,ct,s,L2,Wd,ox,oz,R)
                            if q2>=MN*.95 and L2*(q2-.4)>bv: bv=L2*(q2-.4);bb=(X1,Z1,L2)
                    if bv<5: break
                    X,Z,LL=bb;fill(occ,X,Z,ct,s,LL,Wd,ox,oz);out.append((X,Z,th,LL,Wd,0.))
    return out
if __name__=='__main__':
    xx_=ox+np.arange(w)*R;lim=((xx_>m['x0']+4)&(xx_<m['x1']-4))[None]&((oz+np.arange(h)*R>m['z0']+4)&(oz+np.arange(h)*R<m['z1']-4))[:,None]
    i,j=np.nonzero((P>.7)&lim);seeds=np.stack([ox+(j+.5)*R,oz+(i+.5)*R],-1);print('toxum',len(seeds),flush=True)
    O=[] if OLD else pack(P,occ.copy(),C2,S2,ox,oz,R,MN,seeds.astype(np.float64));st['istixana']=len(O);st['istixana m2']=round(sum(o[3]*o[4] for o in O));st['plyonka m2']=round(float((P*lim).sum()*R*R))
    for x,z,t,L,Wd,_ in O:
        ct,s=math.cos(t),math.sin(t);q=[(x+ct*u*L/2-s*v*Wd/2,z+s*u*L/2+ct*v*Wd/2) for u,v in((-1,-1),(1,-1),(1,1),(-1,1),(-1,-1))]
        F.append(dict(type='Feature',properties=dict(building='yes',**{'class':'greenhouse'},source='sentinel-gh',roofrgb='#%02x%02x%02x'%tuple(int(np.clip(float(at(a,np.array([x]),np.array([z]))[0])/3000,0,1)**(1/1.9)*255) for a in(r,g,b))),geometry=dict(type='Polygon',coordinates=[[[round(a,6),round(e,6)] for a,e in ll(q)]])))
    gj['features']=F;gj['attribution']='© OpenStreetMap contributors (ODbL); Microsoft ML Buildings (ODbL) via Overture Maps 2026-12-16; contains modified Copernicus Sentinel data 2025-2026'
    json.dump(gj,open(D+'area.geojson','w'),separators=(',',':'),ensure_ascii=False)
    # ---------- ağac ehtimalı + həyət yaşıllığı, 5 m, 0..7 (gzip): yay boyu yaşıl + tünd + NIR tarla bitkisindən aşağı
    big=binary_opening((f['nlo']>.45)&(n>3600),iterations=5);T=c(f['nlo'],.44,.66)*c(r,720,420)*np.where(gaussian_filter(big.astype(np.float32),1.5)>.35,0,1)
    gp=c(f['nmed'],.3,.6)
    nx,nz=(H['nx']-1)*2+1,(H['nz']-1)*2+1;rs=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((nx,nz),Image.BOX))
    TB=(np.stack([rs(T),rs(gp)])*7.99).astype(np.uint8)
    if OLD: th_,tw_=(H0['nz']-1)*2+1,(H0['nx']-1)*2+1;TB[:,I0//2:I0//2+th_,J0//2:J0//2+tw_]=np.frombuffer(gzip.decompress(open(OLD+'trees.bin','rb').read()),np.uint8).reshape(2,th_,tw_)
    open(D+'trees.bin','wb').write(gzip.compress(TB.tobytes(),9,mtime=0))
    Image.fromarray((T*255).astype(np.uint8)).save('data/img/T.png')
    # ---------- yer şəkli: may 2026; dam/plyonka/yol altı ən yaxın AÇIQ torpaqla doldurulur
    im=Image.new('L',(w,h),0);d=ImageDraw.Draw(im);I=lambda q:[((x-ox)/R,(z-oz)/R) for x,z in q]
    for q in F:
        if 'building' in q['properties']: pol(Polygon(px(q['geometry']['coordinates'][0])).buffer(2.6),255)
    for L,hw in RL: pol(L.buffer(hw+1),255)
    M=np.asarray(im)>0;M|=binary_dilation(binary_opening(P>.45,iterations=1),iterations=1);ok=(~M).astype(np.float32)
    col=np.stack([f[k] for k in('rm','gm','bm')],-1);cur=np.zeros_like(col);wt=np.zeros((h,w),np.float32)
    for s,k in((1.6,1),(4,.05),(12,.001),(40,.00001)): cur+=k*np.stack([gaussian_filter(col[...,i]*ok,s) for i in range(3)],-1);wt+=k*gaussian_filter(ok,s)
    fillc=cur/np.maximum(wt,1e-9)[...,None];a=gaussian_filter(M.astype(np.float32),.8)[...,None]
    # istixanalar arasında: tapdanmış torpaq
    dens=gaussian_filter(M.astype(np.float32),7)[...,None];earth=np.array([1290,1130,870.]);fillc=fillc*(1-.55*c(dens,.25,.7))+earth*.55*c(dens,.25,.7)
    tone=lambda v:(np.clip(v/3200,0,1)**(1/1.9)*255).astype(np.uint8)
    out=Image.fromarray(tone(col*(1-a)+fillc*a));gw=round(2048*w/2680);out.resize((gw,round(gw*h/w)),Image.LANCZOS).save(D+'ground.jpg',quality=80)
    Image.fromarray(tone(np.stack([r,g,b],-1)*.5+col*.5)).resize((w//2,h//2),Image.BOX).save(D+'ground_far.jpg',quality=82)
    Image.fromarray(tone(np.stack([f[k] for k in('r','g','b')],-1))).save('data/img/sharp.png')
    print(st)
