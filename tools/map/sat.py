import os
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIPLEX='NO',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif')
import rasterio,numpy as np
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
from PIL import Image
# world: metres, x east z south, linear scale about centre
import json
LO0,LO1,LA0,LA1=71.88,72.50,32.42,32.73
W,H=3872,2288
def grab(urls,nb,res,dt):
    out=np.zeros((nb,H,W),dt)
    for u in urls:
        with rasterio.open('/vsicurl/'+u) as s:
            print(u[-60:],s.shape,s.count,s.dtypes[0],s.nodata,flush=True)
            for b in range(nb):
                d=np.zeros((H,W),dt)
                reproject(rasterio.band(s,b+1),d,dst_transform=from_bounds(LO0,LA0,LO1,LA1,W,H),dst_crs='EPSG:4326',resampling=res)
                out[b]=np.where(d>0,d,out[b])
    return out
wc=grab([f'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{t}_Map.tif' for t in('N30E069','N30E072')],1,Resampling.mode,'uint8')[0]
print(dict(zip(*np.unique(wc,return_counts=True))));np.save('wc.npy',wc)
s=grab([f'https://esa-worldcover-s2.s3.eu-central-1.amazonaws.com/rgbnir/2021/N32/ESA_WorldCover_10m_2021_v200_N32E07{t}_S2RGBNIR.tif' for t in(1,2)],4,Resampling.average,'uint16')
np.save('s2.npy',s);print([np.percentile(b,[1,50,99]) for b in s])
rgb=np.clip(s[:3].transpose(1,2,0)/3000.,0,1)**(1/2.2)
Image.fromarray((rgb*255).astype('uint8')).save('sat_prev.jpg',quality=88)
Image.fromarray((rgb*255).astype('uint8')).resize((1500,886)).save('sat_small.jpg')
