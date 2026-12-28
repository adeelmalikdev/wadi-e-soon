import re,io,os,sys,time,requests,urllib.parse
import pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor
B="https://overturemaps-us-west-2.s3.amazonaws.com/"
S=requests.Session();S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=40,max_retries=5))
X0,X1,Y0,Y1=71.85,72.5,32.38,32.76
def ls(p):
    o=[];t=''
    while 1:
        x=S.get(B,params={'list-type':2,'prefix':f'release/2026-12-16.0/{p}/',**({'continuation-token':t} if t else {})}).text
        o+=re.findall('<Key>(.*?)</Key><LastModified>.*?<Size>(\\d+)</Size>',x);m=re.search('<NextContinuationToken>(.*?)<',x)
        if not m:break
        t=m[1]
    return [(k,int(s)) for k,s in o if k.endswith('.parquet')]
class F(io.RawIOBase):
    def __init__(s,k,n): s.k,s.n,s.p=k,n,0;s.c=None
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def get(s,a,b): r=S.get(B+s.k,headers={'Range':f'bytes={a}-{b-1}'},timeout=120);r.raise_for_status();return r.content
    def read(s,n=-1):
        if n<0:n=s.n-s.p
        n=min(n,s.n-s.p)
        if n<=0:return b''
        a=s.p;s.p+=n
        if a>=s.n-3000000 and s.c is None: s.c=s.get(max(0,s.n-3000000),s.n)
        o=s.n-3000000 if s.n>3000000 else 0
        if a>=o and s.c: return s.c[a-o:a-o+n]
        return s.get(a,a+n)
    def readinto(s,b): d=s.read(len(b));b[:len(d)]=d;return len(d)
def one(kn):
    f=pq.ParquetFile(F(*kn));m=f.metadata;out=[]
    ix={m.schema.column(i).path:i for i in range(m.num_columns)}
    for g in range(m.num_row_groups):
        r=m.row_group(g);st=lambda c:r.column(ix['bbox.'+c]).statistics
        if st('xmin').min<X1 and st('xmax').max>X0 and st('ymin').min<Y1 and st('ymax').max>Y0:
            t=f.read_row_group(g);b=t['bbox'].combine_chunks();q=lambda c:pc.struct_field(b,c)
            k=pc.and_(pc.and_(pc.less(q('xmin'),X1),pc.greater(q('xmax'),X0)),pc.and_(pc.less(q('ymin'),Y1),pc.greater(q('ymax'),Y0)))
            t=t.filter(k)
            if len(t):out.append(t)
    return out
for n,p in dict(segment='theme=transportation/type=segment',water='theme=base/type=water',land_use='theme=base/type=land_use',land='theme=base/type=land',infra='theme=base/type=infrastructure',place='theme=places/type=place',division='theme=divisions/type=division',building='theme=buildings/type=building').items():
    if os.path.exists(n+'.parquet'):continue
    t0=time.time()
    try:
        fs=ls(p)
        with ThreadPoolExecutor(12) as e: r=[t for o in e.map(one,fs) for t in o]
        t=pa.concat_tables(r,promote_options='default');pq.write_table(t,n+'.parquet');print(n,len(fs),len(t),round(time.time()-t0),flush=True)
    except Exception as e:print(n,repr(e)[:400],flush=True)
