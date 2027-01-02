# Xəritə hüdudları artıq simmetrik deyil (meta: x0,x1,z0,z1). İstifadə: python3 apply-bounds.py OYUN_QOVLUĞU  (main.js, world.js; təkrar icra zərərsizdir)
import sys
D=sys.argv[1].rstrip('/')+'/js/'
def ed(f,rs):
    s=open(D+f).read()
    for a,b in rs:
        if b in s: continue
        assert s.count(a)>=1,(f,a[:90]);s=s.replace(a,b)
    open(D+f,'w').write(s)
ed('world.js',[("this.cni=Math.floor(-H.ox/C)-this.ci0;this.cnj=Math.floor(-H.oz/C)-this.cj0;","this.cni=Math.floor((H.ox+(H.nx-1)*H.res)/C)-this.ci0;this.cnj=Math.floor((H.oz+(H.nz-1)*H.res)/C)-this.cj0;")])
ed('main.js',[
("const inMap=p=>Math.abs(p.x)<M.map.halfX+200&&Math.abs(p.z)<M.map.halfZ   /* Metsamulanın nöqtəsi sərhəddən 170 m qərbdədir, küçələri içəridə */,towns","const inMap=p=>p.v===1   /* yeddi kənd: build-chunks SEVEN */,towns"),
("d<900&&Math.abs(X)<M.map.halfX+40&&","d<900&&X>M.map.x0&&X<M.map.x1+40&&"),
("function buildMapCanvas(){const X=M.map.halfX,Z=M.map.halfZ;MS=touch?.3:.42;","function buildMapCanvas(){const{x0,x1,z0,z1}=M.map;MS=touch?.3:.42;"),
("mapCv.width=X*2*MS;mapCv.height=Z*2*MS;","mapCv.width=(x1-x0)*MS;mapCv.height=(z1-z0)*MS;"),
("g.setTransform(MS,0,0,MS,X*MS,Z*MS)","g.setTransform(MS,0,0,MS,-x0*MS,-z0*MS)"),
("g.drawImage(mapCv,-M.map.halfX,-M.map.halfZ,M.map.halfX*2,M.map.halfZ*2)","g.drawImage(mapCv,M.map.x0,M.map.z0,M.map.x1-M.map.x0,M.map.z1-M.map.z0)"),
("const bmFit=()=>Math.min(VW/(2*M.map.halfX),VH/(2*M.map.halfZ))","const bmFit=()=>Math.min(VW/(M.map.x1-M.map.x0),VH/(M.map.z1-M.map.z0))"),
("const mx=Math.max(0,-H.ox-VW/2/bm.k),mz=Math.max(0,-H.oz-VH/2/bm.k);bm.x=clamp(bm.x,-mx,mx);bm.z=clamp(bm.z,-mz,mz)","const w=(H.nx-1)*H.res/2,h=(H.nz-1)*H.res/2,mx=Math.max(0,w-VW/2/bm.k),mz=Math.max(0,h-VH/2/bm.k);bm.x=clamp(bm.x,H.ox+w-mx,H.ox+w+mx);bm.z=clamp(bm.z,H.oz+h-mz,H.oz+h+mz)"),
("g.drawImage(bm.img,H.ox,H.oz,-2*H.ox,-2*H.oz)","g.drawImage(bm.img,H.ox,H.oz,(H.nx-1)*H.res,(H.nz-1)*H.res)"),
("g.fillRect(H.ox,H.oz,-2*H.ox,-2*H.oz)","g.fillRect(H.ox,H.oz,(H.nx-1)*H.res,(H.nz-1)*H.res)"),
("const X=M.map.halfX+120,Z=M.map.halfZ+120;if(Math.abs(v.p[0])>X||Math.abs(v.p[2])>Z){v.p[0]=clamp(v.p[0],-X,X);v.p[2]=clamp(v.p[2],-Z,Z);","const B=M.map,X=clamp(v.p[0],B.x0-120,B.x1+120),Z=clamp(v.p[2],B.z0-120,B.z1+120);if(X!==v.p[0]||Z!==v.p[2]){v.p[0]=X;v.p[2]=Z;")])
print('ok')
