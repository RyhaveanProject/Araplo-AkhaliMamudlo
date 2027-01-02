import sys,pickle,json,io,os,numpy as np
from PIL import Image
from conv import Tex,CFG,lin
from collections import defaultdict
LUT={'satin':(.55,.05),'gloss':(.18,.05),'matte':(.9,0),'tire':(.88,0),'metal':(.24,.9),'screen':(.4,0)}
LK=list(LUT)
def run(k):
    d=pickle.load(open(f'q_{k}.pkl','rb'));P=d['P'];tx=Tex(CFG[k]['tex']);G=defaultdict(list);tw=defaultdict(lambda:defaultdict(int))
    for q in P:
        c=q['cls'];nd=q['nd']
        if q['lt']:key=(nd,c,q['tex'],q['lt'])
        elif c in('paint','glass'):key=(nd,c,None,None)
        elif c=='texglass':key=(nd,'texglass',q['tex'],None)
        elif c=='cut':key=(nd,'cut',q['tex'],None)
        elif q['tex'] and c in('screen','screenA'):key=(nd,c,q['tex'],None)
        elif q['tex']:key=(nd,'tex',q['tex'],None);tw[key][c]+=len(q['f'])
        else:
            key=(nd,'flat',None,None);i=LK.index(c);q['uv']=np.tile([[(i+.5)/len(LK),.5]],(len(q['p']),1)).astype(np.float32)
        G[key].append(q)
    out=[];bin_=io.BytesIO()
    def w(a):
        o=bin_.tell();b=a.tobytes();bin_.write(b);return[o,len(b)]
    os.makedirs(f'pk/{k}',exist_ok=True);texs={}
    for key,L in G.items():
        off=0;f=[];
        for q in L:f.append(q['f']+off);off+=len(q['p'])
        cat=lambda a:np.concatenate([q[a] for q in L]).astype(np.float32)
        uv=cat('uv');
        e=dict(node=key[0],mat=key[1],tex=key[2],light=key[3],n=off,p=w(cat('p')),nn=w(cat('n')),uv=w(uv),c=w(cat('c')),f=w(np.concatenate(f).astype(np.uint32)),vis=w(np.concatenate([q['vis'] for q in L]).astype(np.uint8)),cls=max(tw[key],key=tw[key].get) if key in tw else None)
        # orta rəng (uzaq model üçün)
        if key[2]:
            s=np.concatenate([tx.sample(key[2],q['uv']) for q in L]);e['lowc']=w(np.c_[lin(s[:,:3]),s[:,3]/255].astype(np.float32))
            if key[2] not in texs:
                a=Image.fromarray(tx.get(key[2]));lim=1024 if key[0]!='steer' else 512
                r=min(1,lim/max(a.size));a=a.resize((max(1,round(a.size[0]*r)),max(1,round(a.size[1]*r))),Image.LANCZOS) if r<1 else a
                al=np.asarray(a)[:,:,3];fn=f'pk/{k}/t{len(texs)}.webp'
                keepA=key[1] in('texglass','cut','lightadd','screenA') and al.min()<250
                (a if keepA and key[1]!='lightadd' else a.convert('RGB')).save(fn,quality=88,method=6);texs[key[2]]=fn
            e['img']=texs[key[2]]
            nm=next((q['nrmtex'] for q in L if q['nrmtex']),None)
            if nm and nm.lower() in tx.f and key[1]=='tex':
                a=tx.get(nm)
                if min(a.shape[:2])>=128 and a[:,:,:2].std()>8 and a[:,:,2].mean()>150:
                    b=a[:,:,:3].copy();b[:,:,1]=255-b[:,:,1] # DirectX → OpenGL
                    fn=f'pk/{k}/n{len(out)}.webp';im=Image.fromarray(b);im.thumbnail((512,512));im.save(fn,quality=85);e['nimg']=fn
        out.append(e)
    l=Image.new('RGB',(len(LK),1));[l.putpixel((i,0),(255,round(LUT[c][0]*255),round(LUT[c][1]*255))) for i,c in enumerate(LK)];l=l.resize((len(LK)*4,4),0);l.save(f'pk/{k}/lut.png')
    open(f'pk/{k}/g.bin','wb').write(bin_.getvalue());json.dump(dict(meta=d['meta'],prims=out,lut=LUT),open(f'pk/{k}/g.json','w'));print(k,len(out),'prims',len(texs),'tex',sum(os.path.getsize(f'pk/{k}/{x}') for x in os.listdir(f'pk/{k}') if x.endswith('webp'))//1024,'KB tex')
if __name__=='__main__':
    for k in sys.argv[1:] or CFG:run(k)
