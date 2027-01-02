import sys,os,pickle,glob,json,struct,io,numpy as np
from PIL import Image
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
T2=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1)
CFG={
 'vaz011':dict(tex='vaz/washington',wb=2.424,skip=[],chrome={'vehicle_generic_alloy_silver_spec'}),
 'prius':dict(tex='prius/prius',wb=2.70,skip=['extra_ten']),
 'velar':dict(tex='velar/evcvelar',wb=2.874,skip=['eng666','gouzi']),
 'tesla':dict(tex='tesla/models',wb=2.96,skip=[]),
 'rrst':dict(tex='rrst/rrst',wb=2.922,skip=[]),
}
GEN={'blackroof':(7,7,8,255),'vehicle_generic_smallspecmap':(230,230,230,255),'vehicle_generic_tyrewallblack':(20,20,21,255),'vehicle_generic_detail2':(34,34,35,255),'vehicle_generic_carbon':(16,16,17,255),'vehicle_generic_doorshut':(225,225,225,255),'vehicle_generic_alloy_silver_spec':(190,190,192,255),'vehicle_generic_int_objects':(38,38,38,255),'vehicle_generic_glasswindows2':(12,16,14,110),'script_rt_dials_race':(14,15,17,255),'script_rt_dials_supergt':(14,15,17,255),'script_rt_dials_gen_taxi':(14,15,17,255)}
LID={1:'head_l',2:'head_r',3:'tail_l',4:'tail_r',5:'ind_lf',6:'ind_rf',7:'ind_lr',8:'ind_rr',9:'brake_l',10:'brake_r',11:'brake_m',12:'rev_l',13:'rev_r',14:'fog_l',15:'fog_r',16:'tail_l',17:'tail_r'}
def lin(c):c=np.asarray(c,float)/255;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
class Tex:
    def __init__(s,d):
        s.f={os.path.basename(f)[:-4].lower():f for f in glob.glob(f'o/{d}_tex/*.dds')};s.c={}
    def get(s,n):
        if not n:return None
        n=n.lower()
        if n not in s.c:
            if n in s.f:s.c[n]=np.asarray(Image.open(s.f[n]).convert('RGBA'))
            else:s.c[n]=np.array(GEN.get(n,(60,60,60,255)),np.uint8).reshape(1,1,4)
        return s.c[n]
    def sample(s,n,uv):
        a=s.get(n);h,w=a.shape[:2];u=np.nan_to_num(uv);x=((u[:,0]%1)*w).astype(int)%w;y=((u[:,1]%1)*h).astype(int)%h;return a[y,x].astype(float)
def run(k):
    C=CFG[k];d=pickle.load(open(f'p_{k}.pkl','rb'));B=d['B'];N={b['name']:i for i,b in enumerate(B)};tx=Tex(C['tex'])
    wp={w:B[N['wheel_'+w]]['T'] for w in('lf','rf','lr','rr')}
    sc=C['wb']/abs(wp['lf'][1]-wp['lr'][1])
    # düyün təyini
    def root(i,names):
        while i>=0:
            if B[i]['name'] in names:return B[i]['name']
            i=B[i]['par']
        return None
    node=[]
    for i,b in enumerate(B):
        n=b['name'];q=None
        if n in C['skip']:node.append(None);continue
        s=root(i,{'steeringwheel'});
        if s or (b['par']>=0 and B[b['par']]['name']=='steeringwheel'):q='steer'
        elif n.startswith('hub_'):q=n
        else:q='body'
        node.append(q)
    PL=[];P=[] # node, matkey, pos,nrm,uv,col,tri,light
    def add(g,nd_of,origin_of,tag=None):
        sh,S=d['S'][g['sh']];dif=S.get('DiffuseSampler');sp=S.get('SpecSampler');ci=S.get('matDiffuseColor',[2,5,5,0]);ci=int(ci[1]) if ci[0]==2 and sh not in('vehglass','lightsemissive','vehglass_inner') else 5
        p=g['p'];n=g['n'];uv=g['uv'] if g['uv'] is not None else np.zeros((len(p),2),np.float32);f=g['f']
        if sh=='licenseplate' or (k=='velar' and dif=='evc666'):
            PL.append(p[np.unique(f)]);return
        cen=uv[f].mean(1);smp=np.concatenate([tx.sample(dif,uv),tx.sample(dif,cen)]);m,s=smp.mean(0),smp.std(0)
        alpha=sh in('vehglass','vehglass_inner','badges','decal','decal2','lightsemissive','cutout','dash_emissive')
        flat=s[:3].max()<7 and (not alpha or s[3]<14)
        spc=tx.get(sp);sm=spc.reshape(-1,4)[:,:3].max(1).mean() if spc is not None else 60
        lum=m[:3].mean()
        paint=ci==1 and sh.startswith(('paint','shuts'))
        if ci==4 and flat:m[:3]=185;lum=185
        cls='matte'
        if paint:cls='paint'
        elif k=='vaz011' and dif=='blackfull' and sh=='mesh' or k=='tesla' and dif=='black' and sh=='vehglass':cls='metal';m[:3]=196;m[3]=255;flat=True
        elif k=='tesla' and sh=='badges' and dif=='vehicle_generic_glasswindows2':cls='glass';m=np.array([22,24,26,80.]);flat=True
        elif sh in('vehglass','vehglass_inner'):
            cls='glass' if m[3]<235 and flat else 'gloss'
        elif sh=='tire':cls='tire' if lum<40 and ci!=4 else 'metal'
        elif sh in('interior2','detail2','detail'):cls='matte'
        elif sh in('mesh','badges','shuts','paint2','paint3','paint4'):
            cls='metal' if (lum>115 and sm>60 and m[:3].std()<14 and flat) else ('gloss' if sm>120 else 'satin')
        elif sh in('dash_emissive','dash_emissive_opaque'):cls='screen'
        fb=g['b'][f[:,0]]
        lid=None
        if sh=='lightsemissive':lid=g['c'][:,3].round().astype(int)[f[:,0]]
        for b in np.unique(fb):
            nd=nd_of(b)
            if nd is None:continue
            sel0=fb==b
            for L in (np.unique(lid[sel0]) if lid is not None else [None]):
                sel=sel0&(lid==L) if L is not None else sel0;ff=f[sel];u,inv=np.unique(ff,return_inverse=True);pp=p[u];nn=n[u]
                lt=None;c2=cls;n2=nd
                if L is not None:
                    c=pp.mean(0);ext=abs(c[1])>1.55 or abs(c[0])>.8 or L>=3
                    nb=B[b]['name']
                    if L in LID and ext:lt=LID[L]
                    elif L==0 and c[1]>1.5:lt='drl'
                    elif L==0 and c[1]<-1.9:lt='tail_m'
                    if lt is None:c2='screen'
                    else:c2='light'
                    if m[3]<235:c2={'light':'lightadd','screen':'screenA'}[c2]
                    if lt=='fog_l' and abs(c[2])<9 and k=='prius' and c[2]>.2:lt='drl'
                    if lt=='fog_r' and k=='prius' and c[2]>.2:lt='drl'
                    if lt=='fog_l' and k=='velar':lt='drl'
                o=origin_of(nd)
                col=np.ones((len(u),4))
                key=None
                if c2=='paint':pass
                elif c2 in('light','lightadd','screenA'):key=dif
                elif flat:col[:,:3]=lin(m[:3]);col[:,3]=m[3]/255 if c2=='glass' else 1
                else:key=dif
                if sh in('badges','decal') and s[3]>=14 and c2!='glass':c2='cut'
                elif key is not None and sh in('vehglass','vehglass_inner') and (m[3]<235 or s[3]>=14):c2='texglass'
                P.append(dict(nd=n2,cls=c2,tex=key,nrmtex=(S.get('BumpSampler') if key and c2 in('satin','gloss','matte','metal','tire') else None),p=pp-o,n=nn,uv=uv[u],c=col,f=inv.reshape(-1,3),lt=lt,src=dif,sh=sh,glass=c2 in('glass','texglass','lightadd','screenA'),o=o))
    sw=N.get('steeringwheel');orig=lambda nd:(np.zeros(3) if nd in('body',) else B[sw]['T'] if nd=='steer' else B[N[nd]]['T'] if nd.startswith('hub_') else np.zeros(3))
    for g in d['G']:
        sh,S=d['S'][g['sh']]
        if k=='tesla' and sh=='vehglass' and S.get('DiffuseSampler')=='black':
            f=g['f'];c=g['p'][f].mean(1);nz=g['n'][f].mean(1)[:,2];m=((nz>.55)&(c[:,2]>.42))|((c[:,1]>2.15)&(abs(c[:,0])<.52)&(c[:,2]>-.35))
            d['S'].append((sh,{**S,'DiffuseSampler':'blackroof'}))
            add({**g,'f':f[~m]},lambda b:node[b],orig);add({**g,'f':f[m],'sh':len(d['S'])-1},lambda b:node[b],orig)
        else:add(g,lambda b:node[b],orig)
    for g in d['W']['wheel_lf']:add(g,lambda b:'wheel',lambda nd:np.zeros(3))
    # ---- görünməyən üçbucaqlar
    V=[];F=[];own=[];off=0;occ=[]
    for i,q in enumerate(P):
        insts=[(q['o'],1)] if q['nd']!='wheel' else [(wp[w],1 if w[0]=='l' else -1) for w in('lf','rf','lr','rr')]
        for j,(o,sg) in enumerate(insts):
            v=q['p']*np.array([sg,sg,1])+o;V.append(v);F.append(q['f']+off);off+=len(v);own+= [(i,j)]
            occ.append(np.full(len(q['f']),not q['glass']))
    V=np.concatenate(V);nt=[len(f) for f in F];FF=np.concatenate(F);occ=np.concatenate(occ)
    mesh=trimesh.Trimesh(V,FF[occ],process=False);ri=RayMeshIntersector(mesh)
    lo,hi=V.min(0),V.max(0);cen=(lo+hi)/2;rad=np.linalg.norm(hi-lo)*.9;rng=np.random.default_rng(1)
    ca=V[FF].mean(1);fn=np.cross(V[FF[:,1]]-V[FF[:,0]],V[FF[:,2]]-V[FF[:,0]]);fl=np.linalg.norm(fn,axis=1)+1e-12;fn/=fl[:,None]
    views=[]
    for e in(-3,4,14,30,55,80):
        for a in np.arange(0,360,18 if e<50 else 45):
            er,ar=np.radians(e+rng.uniform(-3,3)),np.radians(a+rng.uniform(-6,6));views.append((cen+rad*np.array([np.cos(er)*np.cos(ar),np.cos(er)*np.sin(ar),np.sin(er)]),1))
    for a in np.arange(0,360,30):views.append((cen+np.array([np.cos(np.radians(a))*3.2,np.sin(np.radians(a))*4,(1.1-cen[2])*.6]),1))
    eye=[B[N[s]]['T']+np.array([0,.0,.62]) for s in('seat_dside_f','seat_pside_f') if s in N]
    ins=[(e+rng.uniform(-.12,.12,3),2) for e in eye for _ in range(5)]
    vis=np.zeros(len(FF),np.int8);import time;t0=time.time()
    for o,w in views+ins:
        todo=np.where((vis&w)==0)[0];dv=ca[todo]-o;L=np.linalg.norm(dv,axis=1);dv/=L[:,None]
        fac=(fn[todo]*dv).sum(1);ok=np.abs(fac)>.02;todo=todo[ok];dv=dv[ok];L=L[ok]
        h=ri.intersects_first(np.repeat(o[None],len(dv),0),dv)
        # məsafə: ilk kəsişmə öz üçbucağıdırsa görünür
        idx=np.full(len(FF),-1);idx[np.where(occ)[0]]=np.arange(occ.sum());mine=idx[todo]==h
        g=~occ[todo] # şüşə: qarşısında nəsə varmı
        if g.any():
            loc=ri.intersects_any(ca[todo[g]]-dv[g]*.004,-dv[g]);mine[g]=~loc
        # eyni yerdə üst-üstə düşən səthlər üçün dözümlülük
        bad=~mine&~g
        if bad.any():
            hb=h[bad];oi=np.where(occ)[0][np.maximum(hb,0)];n2=fn[oi];den=(n2*dv[bad]).sum(1);t=((ca[oi]-o)*n2).sum(1)/np.where(np.abs(den)<1e-6,1e-6,den);mm=mine[bad];mm|=(hb<0)|(np.abs(t-L[bad])<.006);mine[bad]=mm
        vis[todo[mine]]|=w
    # trafik modeli: pəncərələr qapalı sayılır
    zg=B[N['seat_dside_f']]['T'][2]+.3;occ0=occ;win=occ|(ca[:,2]>zg);ri2=RayMeshIntersector(trimesh.Trimesh(V,FF[win],process=False));iw=np.full(len(FF),-1);iw[np.where(win)[0]]=np.arange(win.sum());wi=np.where(win)[0]
    for o,w in views:
        todo=np.where((vis&4)==0)[0];dv=ca[todo]-o;L=np.linalg.norm(dv,axis=1);dv/=L[:,None];ok=np.abs((fn[todo]*dv).sum(1))>.03;todo=todo[ok];dv=dv[ok];L=L[ok]
        h=ri2.intersects_first(np.repeat(o[None],len(dv),0),dv);oi=wi[np.maximum(h,0)];n2=fn[oi];den=(n2*dv).sum(1);t=((ca[oi]-o)*n2).sum(1)/np.where(np.abs(den)<1e-6,1e-6,den);vis[todo[(h<0)|(iw[todo]==h)|(np.abs(t-L)<.006)]]|=4
    st=0;acc={}
    for (i,j),n_ in zip(own,nt):acc[i]=acc.get(i,0)|vis[st:st+n_];st+=n_
    tot=0;kept=0
    for i,q in enumerate(P):
        v=acc[i];f=q['f'];nv=len(q['p']);
        # qonşu halqa
        _,wid=np.unique(np.round(q['p'],4),axis=0,return_inverse=True);wid=wid.ravel()
        vv=np.zeros(wid.max()+1,np.int8)
        for bit in(1,2,4):
            a=np.zeros(wid.max()+1,bool);a[wid[f[(v&bit)>0]].ravel()]=True;cnt=a[wid[f]].sum(1);v=v|np.where(cnt>=2,bit,0).astype(np.int8)
        q['vis']=v;tot+=len(f);keep=(v&3)>0;kept+=keep.sum();f=f[keep];u,inv=np.unique(f,return_inverse=True);q['f']=inv.reshape(-1,3);q['vis']=v[keep]
        for a in('p','n','uv','c'):q[a]=q[a][u]
    P=[q for q in P if len(q['f'])]
    print(k,'scale',round(sc,4),'tris',tot,'->',kept,'parts',len(P),round(time.time()-t0),'s')
    # sükan oxu
    R=B[sw]['R'];sp=np.concatenate([q['p'] for q in P if q['nd']=='steer'] or [np.zeros((1,3))]);w_,v_=np.linalg.eigh(np.cov((sp-sp.mean(0)).T)) if len(sp)>9 else (0,np.eye(3));ax=v_[:,0];ax=ax*(1 if ax[1]<0 else -1)
    meta=dict(id=k,scale=sc,wheels={w:(T2(np.array([wp[w]]))[0]*sc).tolist() for w in wp},steer=(T2(B[sw]['T'][None])[0]*sc).tolist(),steerAxis=T2(ax[None])[0].tolist(),eye=(T2((B[N['seat_dside_f']]['T'])[None])[0]*sc).tolist(),bones={b['name']:(T2(b['T'][None])[0]*sc).round(3).tolist() for b in B if b['name'].startswith(('head','tail','brake','indi','rever','exhaust','seat','plate','window'))and all(ord(c)<128 for c in b['name'])})
    for w in wp:meta.setdefault('hub',{})[w]=(T2(orig('hub_'+w)[None])[0]*sc).tolist() if 'hub_'+w in N else None
    plates={}
    if PL:
        a=np.concatenate(PL)
        for nm_,sl in(('f',a[:,1]>0),('r',a[:,1]<0)):
            if sl.sum()>3:
                b=T2(a[sl])*sc;plates[nm_]=dict(c=((b.min(0)+b.max(0))/2).tolist(),s=(b.max(0)-b.min(0)).tolist())
    meta['plates']=plates
    for q in P:
        q['p']=T2(q['p'])*sc;q['n']=T2(q['n']);ln=np.linalg.norm(q['n'],axis=1);q['n']/=np.where(ln<1e-6,1,ln)[:,None];del q['o']
    pickle.dump(dict(P=P,meta=meta),open(f'q_{k}.pkl','wb'))
    from collections import Counter;c=Counter()
    for q in P:c[(q['nd'] if not q['nd'].startswith('hub') else 'hub',q['cls'],q['tex'],q['lt'])]+=len(q['f'])
    for a,b in sorted(c.items(),key=lambda t:-t[1]):print('   ',a,b)
    print(json.dumps({x:meta[x] for x in('plates','steer','steerAxis')}))
if __name__=="__main__":
    for k in sys.argv[1:] or CFG:run(k)
