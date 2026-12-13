# find inner mat window: the brightest flat region bounded by the bevel line; approximate via scanning center row/col for bevel edges
import sys
from PIL import Image, ImageFilter
import numpy as np
def window(path, cx=None, cy=None):
    im=np.asarray(Image.open(path).convert('L')).astype(int)
    h,w=im.shape
    cx=cx or w//2; cy=cy or h//2
    g=np.abs(np.diff(im,axis=1)); gv=np.abs(np.diff(im,axis=0))
    def scan(arr, start, step, lim):
        i=start
        while 0<i<lim-1:
            if arr[i]>=6: return i
            i+=step
        return i
    row=g[cy]; col=gv[:,cx]
    return scan(row,cx,-1,w), scan(row,cx,1,w), scan(col,cy,-1,h), scan(col,cy,1,h)
for a in sys.argv[1:]:
    p,cx,cy=a.split(':'); print(p, window(p,int(cx),int(cy)))
