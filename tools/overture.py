import duckdb,sys,time,urllib.request,re
rel=sys.argv[1]; only=sys.argv[2:]
c=duckdb.connect(config={'custom_user_agent':'x'})
c.execute("install httpfs;load httpfs;install spatial;load spatial;set enable_progress_bar=false;set threads=16")
B='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
W,S,E,N=44.836,41.338,44.916,41.380
def ls(p):
    out=[];tok=''
    while 1:
        x=urllib.request.urlopen(B+'?list-type=2&prefix='+p+(('&continuation-token='+urllib.parse.quote(tok,safe='')) if tok else '')).read().decode()
        out+=re.findall(r'<Key>([^<]+parquet)</Key>',x)
        m=re.search(r'<NextContinuationToken>([^<]+)',x)
        if not m: return out
        tok=m[1]
for th,ty in [('base','land_use'),('base','water'),('base','land'),('base','infrastructure'),('transportation','segment'),('divisions','division'),('places','place'),('buildings','building')]:
    if only and ty not in only: continue
    t=time.time()
    try:
        f=[B+k for k in ls(f'release/{rel}/theme={th}/type={ty}/')]
        c.execute(f"""copy (select * from read_parquet({f!r}) where bbox.xmin<{E} and bbox.xmax>{W} and bbox.ymin<{N} and bbox.ymax>{S}) to 'data/{ty}.parquet' (format parquet)""")
        print(ty,len(f),c.execute(f"select count(*) from 'data/{ty}.parquet'").fetchone(),round(time.time()-t),flush=True)
    except Exception as e: print(ty,'ERR',str(e)[:400],flush=True)
