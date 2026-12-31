import sys;sys.path.insert(0,'.')
from ov import *
import pyarrow.compute as pc
BB=(50.10,25.50,50.95,26.42)
def grab(theme,typ,cols=None):
    out=f'../data/{typ}.parquet'
    if os.path.exists(out):print(typ,'cached',pq.read_metadata(out).num_rows);return
    t0=time.time()
    keys=ls(REL+f'theme={theme}/type={typ}/')
    hits=[]
    def scan(k):
        f,n=footer(*k);p=pq.ParquetFile(f);m=p.metadata;r=[]
        names=[m.row_group(0).column(i).path_in_schema for i in range(m.row_group(0).num_columns)]
        ix={c:names.index('bbox.'+c) for c in('xmin','ymin','xmax','ymax')}
        for g in range(m.num_row_groups):
            rg=m.row_group(g);st={c:rg.column(i).statistics for c,i in ix.items()}
            if st['xmin'] is None:r.append(g);continue
            if st['xmin'].min<=BB[2] and st['xmax'].max>=BB[0] and st['ymin'].min<=BB[3] and st['ymax'].max>=BB[1]:r.append(g)
        return k,f,p,r
    with ThreadPoolExecutor(24) as ex:
        for k,f,p,r in ex.map(scan,keys):
            if r:hits.append((k,f,p,r))
    print(typ,len(keys),'files; hits',[(h[0][0][-60:-40],h[3]) for h in hits][:8],round(time.time()-t0,1),flush=True)
    tabs=[]
    def rd(a):
        p,g,f=a
        # prefetch whole row group range
        rg=p.metadata.row_group(g)
        lo=min((rg.column(i).dictionary_page_offset or rg.column(i).data_page_offset) for i in range(rg.num_columns))
        hi=max((rg.column(i).dictionary_page_offset or rg.column(i).data_page_offset)+rg.column(i).total_compressed_size for i in range(rg.num_columns))
        f2=RF(f.key,f.size);f2.cache=dict(f.cache);f2.pre(lo,hi)
        p2=pq.ParquetFile(f2);t=p2.read_row_group(g)
        b=t['bbox'].combine_chunks()
        x0=b.field('xmin');x1=b.field('xmax');y0=b.field('ymin');y1=b.field('ymax')
        mk=pc.and_(pc.and_(pc.less_equal(x0,BB[2]),pc.greater_equal(x1,BB[0])),pc.and_(pc.less_equal(y0,BB[3]),pc.greater_equal(y1,BB[1])))
        return t.filter(mk)
    jobs=[(p,g,f) for k,f,p,r in hits for g in r]
    with ThreadPoolExecutor(8) as ex:
        for t in ex.map(rd,jobs):
            if t.num_rows:tabs.append(t)
    if tabs:
        t=pa.concat_tables(tabs,promote_options='default');pq.write_table(t,out);print('  rows',t.num_rows,round(time.time()-t0,1),flush=True)
    else:print('  none')
for a in sys.argv[1:]:
    th,ty=a.split('/');grab(th,ty)
