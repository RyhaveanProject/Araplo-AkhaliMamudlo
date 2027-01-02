#!/usr/bin/env python3
# Dini obyektlər -> assets/map/features/09-worship.json
#   node tools/build-chunks.mjs && python3 tools/09-worship.py <data qovluğu> && node tools/build-chunks.mjs
# Mənbə: OSM (osm_all.json), Overture land_use.parquet, qurulmuş chunk-lardakı real bina konturları. Təsadüf yoxdur, nəticə təkrarlanır.
import json,glob,math,sys,os,duckdb
from shapely.geometry import Polygon,Point,LineString,box
from shapely.ops import unary_union,nearest_points
from shapely import wkb
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');D=sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/data'
MP=os.path.join(ROOT,'assets/map');m=json.load(open(MP+'/meta.json'));CH=250
px=lambda o:(o-m['lon0'])*m['kx'];pz=lambda a:-(a-m['lat0'])*m['ky']
jr=lambda v,k=1:math.floor(v*k+.5)/k
num=lambda v:int(v) if v==int(v) else v
bkey=lambda o:f"{num(jr(o[0],2))}_{num(jr(o[1],2))}"          # build-chunks.mjs / houses.js ilə eyni
r1=lambda v:round(v,1);r2=lambda v:round(v,2)
def h2(a,b=0):                                                # 0..1, sabit
    h=(a*374761393+b*668265263)&0xffffffff;h=((h^h>>13)*1274126177)&0xffffffff;return((h^h>>16)&0xffffffff)/4294967296
B=[];T=[]
for f in sorted(glob.glob(MP+'/chunks/*.json')):
    c=json.load(open(f));T+=c['t']
    for b in c['b']:B.append((b.get('key') or bkey(b['o']),b,Polygon(list(zip(b['p'][::2],b['p'][1::2]))).buffer(0)))
osm={(e['type'],e['id']):e for e in json.load(open(D+'/osm_all.json'))}
roads=[(e,LineString(list(zip(e['p'][::2],e['p'][1::2])))) for e in json.load(open(MP+'/roads.json'))['edges']]
# qiblə: nöqtədən Məkkəyə böyük dairə istiqaməti (oyun koordinatında vahid vektor)
def qibla(x,z):
    la=math.radians(m['lat0']-z/m['ky']);lo=math.radians(m['lon0']+x/m['kx']);a,o=math.radians(21.4225),math.radians(39.8262)
    t=math.atan2(math.sin(o-lo)*math.cos(a),math.cos(la)*math.sin(a)-math.sin(la)*math.cos(a)*math.cos(o-lo));return math.sin(t),-math.cos(t)
ob=[];bl={};drop=[];log={}
# ---------- məscidlər və kilsə: nöqtəni saxlayan, yoxdursa ən yaxın real kontur
def match(x,z):
    s=sorted((b[2].distance(Point(x,z)),b[0],b) for b in B if b[1]['sr']!='est');return s[0],s[1]
for n,i in enumerate(['1179616316','1179613717','1179614324','856943329']):   # sonuncu: Aşağı Saralı, bina konturu OSM way
    e=osm.get(('node',i)) or {**osm['way',i],**osm['way',i]['center']};x,z=px(e['lon']),pz(e['lat']);(d,k,b),s=match(x,z);b=b[1];q=qibla(x,z)
    # giriş: qibləyə əks tərəfdəki divar
    a=b['o'][4];best=max(((u*math.cos(a+r)*q[0]+u*math.sin(a+r)*q[1])*-1,a+r+(math.pi if u<0 else 0)) for r in(0,math.pi/2) for u in(1,-1))[1]
    ob.append({'t':'mosque','id':'node/'+i,'x':b['o'][0],'z':b['o'][1],'a':r2(math.remainder(best,math.tau)),'o':b['o'],'p':b['p'],'v':n%3,'src':f"OSM {e['type']}/{i} (ODbL)"+('' if e['type']=='way' else '; kontur: Microsoft ML'),'conf':'approx','d':r1(d)})
    bl[k]={'k':'mosque','hide':True,'name':'Məscid','conf':'approx'};log[i]=dict(key=k,d=r1(d),second=(s[1],r1(s[0])))
e=osm['node','12420180461'];(d,k,b),_=match(px(e['lon']),pz(e['lat']));b=b[1];P=list(zip(b['p'][::2],b['p'][1::2]))
part=[(px(u),pz(v)) for u,v in osm['way','1342429917']['geometry'][:-1]];c=Polygon(part).centroid
ring=[p for p in P if math.hypot(p[0]-c.x,p[1]-c.y)<8.2];rest=[p for p in P if p not in ring];R=Polygon(ring).centroid
pa=math.atan2(sum(p[1] for p in rest)/len(rest)-R.y,sum(p[0] for p in rest)/len(rest)-R.x)
i0=max(range(len(ring)),key=lambda i:math.cos(math.atan2(ring[i][1]-R.y,ring[i][0]-R.x)-pa)) # yoxlama üçün
ob.append({'t':'church','id':'node/12420180461','x':r2(R.x),'z':r2(R.y),'a':r2(pa),'p':b['p'],'ring':[v for p in ring for v in(r2(p[0]),r2(p[1]))],'drum':[r2(c.x),r2(c.y),r2(math.sqrt(Polygon(part).area/math.pi))],'porch':[v for p in rest for v in(r2(p[0]),r2(p[1]))],'src':'OSM node/12420180461, relation/18417891, way/1342429917 roof:shape=cone (ODbL)','conf':'approx'})
bl[k]={'k':'church','hide':True,'name':'Kilsə','conf':'approx'};log['church']=dict(key=k,d=r1(d),R=r2(math.sqrt(Polygon(ring).area/math.pi)),drum=ob[-1]['drum'],ring=len(ring),porch=rest)
# ---------- xaç: çəkilən chunk sahəsindən kənardadırsa x,z lövbərdir, real yer X,Z
Hg=m['height'];X0,Z0,X1,Z1=math.ceil(Hg['ox']/CH)*CH,math.ceil(Hg['oz']/CH)*CH,math.floor((Hg['ox']+(Hg['nx']-1)*Hg['res'])/CH)*CH,math.floor((Hg['oz']+(Hg['nz']-1)*Hg['res'])/CH)*CH
anchor=lambda x,z:(min(max(x,X0+1),X1-1),min(max(z,Z0+1),Z1-1))
for i,tx in(('14246813602',', luminous=yes, light:colour=green'),('13127831301','')):
    e=osm['node',i];x,z=px(e['lon']),pz(e['lat']);ax,az=anchor(x,z)
    ob.append({'t':'cross','id':'node/'+i,'x':r1(ax),'z':r1(az),'X':r1(x),'Z':r1(z),'a':0,'src':f'OSM node/{i} man_made=cross{tx} (ODbL)','conf':'approx',**({} if tx else {'lt':0})})
# uzaq relyef 300 m-lik şəbəkədir; sərhəddəki ilk xana aşağı əyilir, orada obyekt havada qalardı
Zo=lambda v,a,b:a<=v<=b or v<=math.floor(a/300)*300 or v>=math.ceil(b/300)*300
drawn=lambda x,z:Zo(x,X0,X1) and Zo(z,Z0,Z1)
# ---------- qəbiristanlıqlar
C={};lu=duckdb.connect().execute(f"select sources,source_tags,geometry from '{D}/land_use.parquet' where class='cemetery'").fetchall()
for s,t,g in lu:C[s[0]['record_id'].split('@')[0][1:]]=(dict(t or {}),[(px(u),pz(v)) for u,v in wkb.loads(bytes(g)).exterior.coords])
for (ty,i),e in osm.items():
    if ty=='way' and e.get('tags',{}).get('landuse')=='cemetery':C[i]=(e['tags'],[(px(u),pz(v)) for u,v in e['geometry']])
ALL=[b[2] for b in B]
for i,(tg,pts) in sorted(C.items()):
    pg=Polygon(pts).buffer(0);q=qibla(pg.centroid.x,pg.centroid.y)
    rel='christian' if tg.get('religion')=='christian' else None if pg.centroid.x<-2900 else 'muslim'       # Şüləvərdə etiket yoxdur: neytral
    # bədən oxu: müsəlman – qibləyə perpendikulyar, baş qərbdə; digər – şərq-qərb, baş qərbdə
    hx,hz=(q[1]*-1,q[0]) if rel=='muslim' else (-1.,0.)
    if hx>0:hx,hz=-hx,-hz
    ins=[b for b in B if b[2].intersection(pg).area>.5*b[2].area]
    for k,b,p in ins:
        if b['sr']=='est':continue
        if p.area<46:
            bl[k]={'k':'shed','hide':True,'conf':'approx'};ob.append({'t':'gravecanopy','id':'way/'+i+'#'+k,'x':b['o'][0],'z':b['o'][1],'a':b['o'][4],'o':b['o'],'src':'kontur: Microsoft ML; qəbiristanlıq içində','conf':'approx'})
        else:bl[k]={'k':'shed','conf':'approx'}
    near=[p for p in ALL if p.distance(pg)<4];bu=unary_union([p.buffer(.35) for p in near]) if near else Point(1e6,1e6).buffer(1)
    # darvaza: yola ən yaxın kənar nöqtə (yol yoxdursa ən uzun kənarın ortası)
    E=[(pts[j],pts[j+1]) for j in range(len(pts)-1)]
    cand=[]
    for a,b in E:
        L=math.dist(a,b)
        if L<9:continue
        for s in range(3,int(L-3)):
            u=s/L;w=Point(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u);d=min((l.distance(w) for e,l in roads),default=99)
            if w.distance(bu)>3:cand.append((round(min(d,200)+abs(u-.5)*4,2),w.x,w.y,(b[0]-a[0])/L,(b[1]-a[1])/L))
    gt=min(cand);G=Point(gt[1],gt[2]);GW=1.9
    path=LineString([G,pg.representative_point() if not pg.contains(pg.centroid) else pg.centroid])
    free=pg.buffer(-2.6).difference(unary_union([p.buffer(1.3) for p in near]+[path.buffer(1.7)]))
    tr=[t for t in T if free.distance(Point(t[0],t[1]))<2]
    cells={}
    def cell(x,z):
        if not drawn(x,z):return{'f':[],'g':[]}        # relyef orada çəkilmir
        x,z=anchor(x,z);k=(math.floor(x/CH),math.floor(z/CH))
        return cells.setdefault(k,{'f':[],'g':[]})
    for a,b in E:
        L=math.dist(a,b);dx,dz=(b[0]-a[0])/L,(b[1]-a[1])/L;cut=[0,L]
        if abs((gt[1]-a[0])*dz-(gt[2]-a[1])*dx)<.01 and abs(dx*gt[3]+dz*gt[4])>.999:s=(gt[1]-a[0])*dx+(gt[2]-a[1])*dz;cut=[0,s-GW,s+GW,L]
        for n in range(0,len(cut),2):
            u0,u1=cut[n],cut[n+1];N=max(1,math.ceil((u1-u0)/2.8))
            for s in range(N):
                p0,p1=[(a[0]+dx*u,a[1]+dz*u) for u in(u0+(u1-u0)*s/N,u0+(u1-u0)*(s+1)/N)]
                if LineString([p0,p1]).intersects(bu) or any(l.distance(Point((p0[0]+p1[0])/2,(p0[1]+p1[1])/2))<e['w']/2+.5 for e,l in roads):continue
                cell((p0[0]+p1[0])/2,(p0[1]+p1[1])/2)['f']+=[r2(p0[0]),r2(p0[1]),r2(p1[0]),r2(p1[1])]
    cell(gt[1],gt[2])['gate']=[r2(gt[1]),r2(gt[2]),r2(math.atan2(gt[4],gt[3])),GW]
    # cərgələr: cərgə boyu 2.4 m, cərgələr arası 4.2 m, 12 m-lik ləkələrlə seyrək
    sx,sz=-hz,hx;cx,cz=pg.centroid.x,pg.centroid.y;n=0
    for a in range(-70,71):
        for s in range(-120,121):
            id=int(i)%100003
            if h2(math.floor(s/5)+id,math.floor(a/3)+77)<.34 or h2(a*997+s,id)<.22:continue
            x=cx+hx*a*4.2+sx*(s*2.4+(h2(a,id)-.5)*1.6);z=cz+hz*a*4.2+sz*(s*2.4+(h2(a,id)-.5)*1.6)
            if not free.contains(Point(x,z)) or any(math.hypot(t[0]-x,t[1]-z)<1.3 for t in tr):continue
            if not drawn(x,z):continue
            cell(x,z)['g']+=[r1(x),r1(z)];n+=1
    for (ci,cj),c in sorted(cells.items()):
        o={'t':'cemetery','id':f'way/{i}#{ci}_{cj}','x':ci*CH+CH/2,'z':cj*CH+CH/2,'a':r2(math.atan2(hz,hx)),'src':f'OSM way/{i} landuse=cemetery (ODbL)','conf':'approx',**c}
        if rel:o['rel']=rel
        ob.append(o)
    log['way/'+i]=dict(area=round(pg.area),rel=rel,tag=tg.get('religion'),graves=n,inside=[(b[0],b[1]['k'],b[1]['sr'],round(b[2].area)) for b in ins],gate=[r1(v) for v in gt],cells=len(cells))
# qəbiristanlıq poliqonunun içinə düşən, peykdən təxmin edilmiş istixana izi (102209686): yanlış siqnal sayılır
drop=['1516.5_-169']
out={'objects':ob,'buildings':bl,'drop':drop};os.makedirs(MP+'/features',exist_ok=True)
json.dump(out,open(MP+'/features/09-worship.json','w'),ensure_ascii=False,separators=(',',':'))
for k,v in log.items():print(k,v)
import collections;print(collections.Counter(o['t'] for o in ob),'buildings',len(bl),'bytes',os.path.getsize(MP+'/features/09-worship.json'))
