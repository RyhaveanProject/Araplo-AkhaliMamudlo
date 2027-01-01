# Overture/OSM parquet -> assets/map/area.geojson
import duckdb,json
from PIL import Image
c=duckdb.connect();c.execute("load spatial;set geometry_always_xy=true")
F=[]
def rnd(g):
    def r(a): return [round(a[0],7),round(a[1],7)] if isinstance(a[0],(int,float)) else [r(b) for b in a]
    g['coordinates']=r(g['coordinates']);return g
def add(q,props):
    for row in c.execute(q).fetchall():
        g=rnd(json.loads(row[0])); p={k:v for k,v in zip(props,row[1:]) if v not in(None,'')}
        if g['type'].startswith('Multi') :
            for cc in g['coordinates']: F.append(dict(type='Feature',properties=p,geometry=dict(type=g['type'][5:],coordinates=cc)))
        else: F.append(dict(type='Feature',properties=p,geometry=g))
from shapely.geometry import shape,mapping,box as Bx
from shapely.ops import substring
W,S,E,N=44.839,41.341,44.912,41.377
WX=44.8368
box=f"st_makeenvelope({W},{S},{E},{N})"
boxw=f"st_makeenvelope({WX},{S},{E},{N})"
add(f"""select st_asgeojson(geometry),class,names.primary,
 case when road_surface is not null then to_json(road_surface) end,
 list_filter(road_flags,lambda f: list_contains(f.values,'is_bridge'))[1],
 case when len(list_filter(access_restrictions,lambda a: a.access_type='denied' and a."when".heading='backward'))>0 then 'yes' end
 from 'data/segment.parquet' where subtype='road' and st_intersects(geometry,{boxw})""",['highway','name','surface','bridge','oneway'])
# qərbdə 180 m əlavə zolaq: magistralın dəmir yolunu keçən hissəsi orada birləşir, onsuz Şüləverin yarısı qrafdan qopur
R=F[:];F.clear();clip=Bx(WX,S,E,N)
def put(line,p):
    g=line.intersection(clip)
    for l in getattr(g,'geoms',[g]):
        if l.geom_type=='LineString' and l.length>1e-6: F.append(dict(type='Feature',properties=p,geometry=rnd(json.loads(json.dumps(mapping(l))))))
for f in R:
    # örtük və körpü xəttin yalnız bir hissəsinə aid ola bilər ("between"), xətt həmin yerlərdən bölünür
    p=f['properties'];b=p.pop('bridge',None);l=shape(f['geometry']);s=json.loads(p.pop('surface','[]'))
    cut={0,1}|set((b or {}).get('between') or ())|{v for r in s for v in(r['between'] or ())};cut=sorted(cut)
    cut=[c for i,c in enumerate(cut) if c==1 or i==0 or (c-cut[i-1]>.002 and 1-c>.002)]
    for a,z in zip(cut,cut[1:]):
        q=dict(p);k=(a+z)/2;inn=lambda e:e is None or e[0]<=k<=e[1]
        for r in s:
            if inn(r['between']): q['surface']=r['value']
        if b and inn(b.get('between')): q['bridge']='yes'
        put(l if len(cut)==2 else substring(l,a,z,True),q)
add(f"select st_asgeojson(st_intersection(geometry,{boxw})),'rail' from 'data/segment.parquet' where subtype='rail' and st_intersects(geometry,{boxw})",['railway'])
add(f"select st_asgeojson(geometry),'yes',class,num_floors,names.primary,sources[1].dataset from 'data/building.parquet' where st_within(st_centroid(geometry),{boxw})",['building','class','levels','name','source'])
add(f"select st_asgeojson(st_intersection(geometry,{box})),class from 'data/land_use.parquet' where st_intersects(geometry,{box}) and st_geometrytype(geometry) in('POLYGON','MULTIPOLYGON')",['landuse'])
add(f"select st_asgeojson(st_intersection(geometry,{box})),class,names.primary from 'data/water.parquet' where st_intersects(geometry,{box})",['water','name'])
add(f"select st_asgeojson(st_intersection(geometry,{box})),class from 'data/infrastructure.parquet' where class in('power_line','power_tower','communication_tower','platform','substation') and st_intersects(geometry,{box})",['infra'])
add("select st_asgeojson(geometry),class,names.primary,names.common['en'],names.common['az'] from 'data/division.parquet' where subtype='locality'",['place','name','name:en','name:az'])
json.dump(dict(type='FeatureCollection',attribution='© OpenStreetMap contributors (ODbL); Microsoft ML Buildings (ODbL) via Overture Maps 2026-12-16',bbox=[W,S,E,N],features=F),open('game/assets/map/area.geojson','w'),separators=(',',':'),ensure_ascii=False)
from collections import Counter
print(len(F),Counter((next(iter(f['properties'])),f['geometry']['type']) for f in F))
print(Counter((f['properties'].get('bridge'),f['properties'].get('oneway')) for f in F if 'highway' in f['properties']))
