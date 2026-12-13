import sys
from PIL import Image, ImageFilter, ImageDraw, ImageChops
def comp(bg, art, box, out, pad=0.04):
    B=Image.open(bg).convert('RGB'); A=Image.open(art).convert('RGB')
    x0,x1,y0,y1=box; W=x1-x0; H=y1-y0
    p=int(min(W,H)*pad); W2=W-2*p; H2=H-2*p
    s=min(W2/A.width, H2/A.height); a=A.resize((int(A.width*s),int(A.height*s)), Image.LANCZOS)
    ox=x0+(W-a.width)//2; oy=y0+(H-a.height)//2
    # paper sits under glass: multiply with the mat's own light falloff
    mat=B.crop((ox,oy,ox+a.width,oy+a.height)).filter(ImageFilter.GaussianBlur(8))
    lit=ImageChops.multiply(a, Image.eval(mat, lambda v: min(255,int(v*1.08))))
    B.paste(lit,(ox,oy))
    # thin shadow at the top/left inner edge of the window
    sh=Image.new('L',B.size,0); d=ImageDraw.Draw(sh); d.rectangle((x0,y0,x1,y0+3),fill=60); d.rectangle((x0,y0,x0+3,y1),fill=40)
    sh=sh.filter(ImageFilter.GaussianBlur(3)); B=Image.composite(Image.new('RGB',B.size,(0,0,0)),B,sh)
    B.save(out, quality=88)
    print(out, 'art', a.size, 'window', (W,H), 'art ratio %.2f window ratio %.2f'%(A.width/A.height, W/H))
G='/Users/jatu/app/tjkim6/web-project/038/resources/generated/test/'; I='/Users/jatu/app/tjkim6/web-project/assets/img/'
comp(G+'P-01_a.png', I+'05-kingdom-of-korea.jpg', (279,839,334,1055), 'P-01_comp.jpg')
comp(G+'H-01_a.png', I+'01-coree-purple.jpg', (505,878,331,785), 'H-01_comp.jpg')
comp(G+'L-01_a.png', I+'06-orbis-terrarum.jpg', (479,1192,92,430), 'L-01_comp.jpg')
