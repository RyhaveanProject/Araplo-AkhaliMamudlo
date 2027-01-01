# data/*.parquet -> sadə JSON (müstəqil yoxlama üçün):  python3 tools/qc-export.py DATA OUT.json
import duckdb,json,sys
D,O=sys.argv[1:3];c=duckdb.connect();c.execute('load spatial;set geometry_always_xy=true')
q=lambda s:c.execute(s).fetchall();G=lambda g:json.loads(g)
o={}
o['buildings']=[dict(id=i,ds=d,cls=k,g=G(g)) for i,d,k,g in q(f"select id,sources[1].dataset,class,st_asgeojson(geometry) from '{D}/building.parquet' order by id")]
o['segments']=[dict(id=i,st=s,cls=k,ds=d,g=G(g)) for i,s,k,d,g in q(f"select id,subtype,class,sources[1].dataset,st_asgeojson(geometry) from '{D}/segment.parquet' order by id")]
o['places']=[dict(id=i,name=n,cat=k,conf=f,g=G(g)) for i,n,k,f,g in q(f"select id,names.primary,basic_category,confidence,st_asgeojson(geometry) from '{D}/place.parquet' order by id")]
o['infra']=[dict(id=i,cls=k,g=G(g)) for i,k,g in q(f"select id,class,st_asgeojson(geometry) from '{D}/infrastructure.parquet' order by id")]
json.dump(o,open(O,'w'));print({k:len(v) for k,v in o.items()})
