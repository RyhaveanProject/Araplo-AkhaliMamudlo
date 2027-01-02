# Yol örtüyü və sürət maneələri: OSM etiketi + bələdiyyə/Dünya Bankı sənədləri. roads.json və map.json-u yerində düzəldir, db/evidence.json yazır.
# python3 tools/road-evidence.py <osm.xml ...>   (api.openstreetmap.org/api/0.6/map, ODbL)
import json,math,sys
import xml.etree.ElementTree as ET
D='assets/map/';m=json.load(open(D+'map.json'));R=json.load(open(D+'roads.json'))
def xz(lat,lon): return ((lon-m['lon0'])*m['kx'],-(lat-m['lat0'])*m['ky'])
N={};T={};W={}
for f in sys.argv[1:]:
    for e in ET.parse(f).getroot():
        t={k.get('k'):k.get('v') for k in e.findall('tag')}
        if e.tag=='node':
            N[e.get('id')]=xz(float(e.get('lat')),float(e.get('lon')))
            if t: T[e.get('id')]=(t,e.get('timestamp')[:10])
        elif e.tag=='way': W[e.get('id')]=([n.get('ref') for n in e.findall('nd')],t)
def seg(x,z,p):
    b=1e9
    for a,c in zip(p,p[1:]):
        dx,dz=c[0]-a[0],c[1]-a[1];l=dx*dx+dz*dz;t=0 if not l else max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/l));b=min(b,math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))
    return b
def edges(way):
    p=[N[i] for i in W[way][0] if i in N];o=[]
    for i,e in enumerate(R['edges']):
        q=list(zip(e['p'][::2],e['p'][1::2]))
        s=q+[((a[0]+b[0])/2,(a[1]+b[1])/2) for a,b in zip(q,q[1:])]
        if max(seg(x,z,p) for x,z in s)<2.5: o.append(i)
    return o
ev=[]
# 1) Araplı: 2021 büdcəsində daxili yolların asfaltlanması (600 000 GEL). 2021-dən sonra OSM-də "torpaq/örtüksüz" yazılan küçələrə toxunulmur.
A=['101879470','101879865','101879684','101880037','101880653','101881083','101881161'];ids=sorted({i for w in A for i in edges(w)});L=0
for i in ids:
    e=R['edges'][i];e['s']=0;e['sc']=0;p=e['p'];L+=sum(math.dist(p[k-2:k],p[k:k+2]) for k in range(2,len(p),2))
ev.append({'what':'Araplı daxili yolları asfalt','edges':ids,'metres':round(L),'status':'PARTIAL','why':'2021 büdcə planı; işin bitdiyini göstərən sənəd tapılmadı, küçələrin siyahısı yoxdur. OSM etiketləri bu küçələrdə 2011-dəndir','src':'https://marneulifm.ge/ka/politika/article/39289'})
# 2) Şüləvər–Qırmızı Körpü yolu: layihədə hərəkət hissəsi 6 m (km 7–12, xəritənin şərq kənarından sonra davam edir)
k=0
for e in R['edges']:
    if R['cls'][e['c']]=='primary' and e['w']==7.6: e['w']=6.0;k+=1
ev.append({'what':'Şüləvər–Qırmızı Körpü yolunun eni 7.6 → 6.0 m','edges':k,'status':'PARTIAL','why':'sənəd qonşu km 7–12 hissəsinə aiddir, xəritədəki km 0–7 üçün sənəd tapılmadı','src':'https://documents1.worldbank.org/curated/en/921751521121883297/pdf/SFG4143-V5-EA-P122204-PUBLIC-Disclosed-3-15-2018.pdf'})
# 3) sürət maneələri və avtobus dayanacağı
m['bumps']=[];m['stops']=[]
for i,(t,ts) in T.items():
    x,z=N[i]
    if not(m['x0']<x<m['x1'] and m['z0']<z<m['z1']): continue
    if t.get('traffic_calming') in('bump','hump','table'):
        m['bumps'].append([round(x,2),round(z,2)]);ev.append({'what':'sürət maneəsi','x':round(x,1),'z':round(z,1),'status':'PARTIAL','why':'yeri OSM-dən; hündürlük və rəng standart götürülüb, ölçülməyib','checked':t.get('check_date') or ts,'src':'https://www.openstreetmap.org/node/'+i})
    if t.get('highway')=='bus_stop': m['stops'].append([round(x,2),round(z,2),t.get('name',''),t.get('name:en','')]);ev.append({'what':'avtobus dayanacağı '+t.get('name',''),'x':round(x,1),'z':round(z,1),'status':'PARTIAL','why':'yeri OSM-dən, köşkü olub-olmadığı bilinmir, yalnız nişan qoyulub','checked':ts,'src':'https://www.openstreetmap.org/node/'+i})
# 4) yoxlanıb, xəritədə dəyişiklik tələb etməyən və ya yeri bilinməyən tapıntılar
ev+=[{'what':'Daştəpədə 2 446 m daxili yol asfaltlandı (iyun 2020)','status':'note','why':'oyunda Daştəpə küçələrinin 3.7 km-i onsuz da asfaltdır; hansı küçələr olduğu yazılmayıb','src':'https://www.youtube.com/watch?v=IgiNVxPUy2o'},
{'what':'Daştəpə daxili yolları (450 min GEL) və idman meydançası planda, 2024–2027','status':'note','why':'yeri göstərilməyib','src':'https://marneuli.gov.ge/uploads_script/public_library/tmp/phpROH8b8.pdf'},
{'what':'Metsamula giriş yolunun asfaltlanması, Şüləvər (keçmiş Naxalovka) yolunun təmiri, 2024–2027 planı','status':'note','why':'küçənin adı və uzunluğu yoxdur','src':'https://marneuli.gov.ge/uploads_script/public_library/tmp/phpROH8b8.pdf'},
{'what':'Seyidqocalı məktəbində mini futbol/basketbol meydançası (tender, iyun 2021)','status':'note','why':'həyətdə dəqiq yeri bilinmir, çəkilmədi','src':'https://droa.ge/?p=107102'},
{'what':'Alget–Sadaxlı 4 zolaqlı magistralı (Araplı yaxınlığında qovşaq) hələ tikilmir, tender iyun 2026-da yenidən elan olunub','status':'note','why':'xəritədə olmamalıdır','src':'https://report.az/en/region/georgia-reopens-tender-for-rustavi-red-bridge-highway-project'},
{'what':'Sentinel-2, 2022–2026 yay şəkilləri: küçələrin örtüyü','status':'note','why':'10 m piksel 4–5 m-lik küçənin örtüyünü etibarlı ayırmır, nəticə istifadə olunmadı','src':'https://registry.opendata.aws/sentinel-2-l2a-cogs/'}]
json.dump(R,open(D+'roads.json','w'),separators=(',',':'),ensure_ascii=False);json.dump(m,open(D+'map.json','w'),separators=(',',':'),ensure_ascii=False)
json.dump({'date':'2027-01-02','items':ev},open(D+'db/evidence.json','w'),ensure_ascii=False,indent=1)
for e in ev: print(e['status'],e['what'],e.get('metres',e.get('checked','')))
