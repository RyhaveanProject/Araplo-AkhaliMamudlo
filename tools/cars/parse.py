import sys,pickle,numpy as np;from lxml import etree;from sh import nm
SIZE={'Position':3,'BlendWeights':4,'BlendIndices':4,'Normal':3,'Colour0':4,'Colour1':4,'Tangent':4,'TexCoord0':2,'TexCoord1':2,'TexCoord2':2,'TexCoord3':2,'TexCoord4':2,'TexCoord5':2,'Binormal':3}
def geos(models,defbone=None):
    o=[]
    for m in models:
        bi=int(m.find('BoneIndex').get('value'))
        for g in m.find('Geometries'):
            lay=[e.tag for e in g.find('VertexBuffer/Layout')];n=sum(SIZE[t] for t in lay)
            a=np.array(g.findtext('VertexBuffer/Data').split(),dtype=np.float32).reshape(-1,n);d={};k=0
            for t in lay:d[t]=a[:,k:k+SIZE[t]];k+=SIZE[t]
            f=np.array(g.findtext('IndexBuffer/Data').split(),dtype=np.int32).reshape(-1,3)
            if 'BlendIndices' in d:b=d['BlendIndices'][np.arange(len(a)),d['BlendWeights'].argmax(1)].astype(int)
            else:b=np.full(len(a),bi if defbone is None else defbone)
            o.append(dict(sh=int(g.find('ShaderIndex').get('value')),p=d['Position'],n=d.get('Normal'),uv=d.get('TexCoord0'),uv1=d.get('TexCoord1'),c=d.get('Colour0'),b=b,f=f))
    return o
def quat(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def load(f):
    r=etree.parse(f,etree.XMLParser(huge_tree=True,recover=True)).getroot();D=r.find('Drawable');S=[]
    for s in D.find('ShaderGroup/Shaders'):
        P={};
        for p in s.find('Parameters'):
            if p.get('type')=='Texture':P[p.get('name')]=p.findtext('Name')
            elif p.get('x') is not None:P[p.get('name')]=[float(p.get(k)) for k in 'xyzw']
        S.append((nm(s.findtext('Name')).replace('vehicle_',''),P))
    B=[];
    for b in D.find('Skeleton/Bones'):
        v=lambda t,ks:[float(b.find(t).get(k)) for k in ks];pi=int(b.find('ParentIndex').get('value'))
        R=quat(v('Rotation','xyzw'));T=np.array(v('Translation','xyz'))
        if pi>=0:R,T=B[pi]['R']@R,B[pi]['T']+B[pi]['R']@T
        B.append(dict(name=b.findtext('Name'),tag=int(b.find('Tag').get('value')),par=pi,R=R,T=T))
    G=geos(D.find('DrawableModelsHigh')) if D.find('DrawableModelsHigh') is not None else []
    W={}
    for c in r.findall('Physics/LOD1/Children/Item'):
        d=c.find('Drawable');m=d.find('DrawableModelsHigh') if d is not None else None
        if m is not None:
            t=int(c.find('BoneTag').get('value'));nmb=[i for i,b in enumerate(B) if b['tag']==t]
            g=geos(m)
            if g:W[B[nmb[0]]['name']]=g
    return dict(S=S,B=B,G=G,W=W)
if __name__=='__main__':
    for k,f in dict(vaz011='vaz/washington_hi',prius='prius/prius_hi',velar='velar/evcvelar_hi',tesla='tesla/models_hi',rrst='rrst/rrst_hi').items():
        d=load(f'o/{f}.yft.xml');pickle.dump(d,open(f'p_{k}.pkl','wb'))
        print('==',k,'tris',sum(len(g['f']) for g in d['G']),{w:sum(len(g['f']) for g in x) for w,x in d['W'].items()})
        # winding and lights
        g=d['G'][0];a,b,c=[g['p'][g['f'][:,i]] for i in range(3)];fn=np.cross(b-a,c-a);print('wind',np.mean((fn*g['n'][g['f'][:,0]]).sum(1)>0))
        for g in d['G']:
            n=d['S'][g['sh']][0]
            if 'lights' in n:
                from collections import defaultdict
                for al in np.unique(g['c'][:,3]):
                    q=g['c'][:,3]==al;bs={d['B'][i]['name'] for i in np.unique(g['b'][q])};m=g['p'][q].mean(0)
                    print('  ',g['sh'],d['S'][g['sh']][1].get('DiffuseSampler'),'a=',al,q.sum(),'c',np.round(m,2),sorted(bs)[:5])
