import sys
from PIL import Image, ImageDraw
src = Image.open(sys.argv[1]).convert('RGBA').crop((0,0,1200,560))
out = sys.argv[2]
# Recolour: dark golfer -> white, keep blue; drop near-white background.
px = src.load()
w,h = src.size
for y in range(h):
    for x in range(w):
        r,g,b,a = px[x,y]
        if a < 20: px[x,y]=(0,0,0,0); continue
        lum = (r+g+b)/3
        if b > r+40: px[x,y]=(0x5a,0xa2,0xd0,a)          # blue swoosh/plane
        elif lum < 120: px[x,y]=(255,255,255,a)          # golfer
        elif lum > 225: px[x,y]=(0,0,0,0)                # background
        else: px[x,y]=(255,255,255,int(a*(255-lum)/135))  # anti-aliased edge
src = src.crop(src.getchannel('A').point(lambda v: 255 if v>60 else 0).getbbox())
def tile(size, pad=0.10, radius=0.22):
    S = size*4
    t = Image.new('RGBA',(S,S),(0,0,0,0))
    ImageDraw.Draw(t).rounded_rectangle([0,0,S-1,S-1], radius=int(S*radius), fill=(0x1c,0x18,0x26,255))
    inner = int(S*(1-2*pad))
    k = inner/max(src.size); m = src.resize((round(src.width*k), round(src.height*k)), Image.LANCZOS)
    t.alpha_composite(m, ((S-m.width)//2, (S-m.height)//2))
    return t.resize((size,size), Image.LANCZOS)
tile(512).save(f'{out}/favicon-512.png')
tile(192).save(f'{out}/favicon-192.png')
# apple-touch: full square, no transparency (iOS rounds corners itself)
a = Image.new('RGBA',(180,180),(0x1c,0x18,0x26,255)); a.alpha_composite(tile(180, radius=0)); a.convert('RGB').save(f'{out}/apple-touch-icon.png')
tile(48, pad=0.06).save(f'{out}/favicon.ico', sizes=[(16,16),(32,32),(48,48)])
tile(96, pad=0.06).save(f'{out}/favicon-96.png')
