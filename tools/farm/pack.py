# Zmenší a ořízne vykreslené obrázky, poskládá je do několika velkých a vypíše tabulku výřezů.
import glob,json,os,sys
from PIL import Image
out=sys.argv[1]; os.makedirs(out,exist_ok=True); Z=.75; SIZE=2048; meta={}
for f in sorted(glob.glob('meta_*.json'),key=os.path.getmtime): meta.update(json.load(open(f,encoding='utf8')))
solid=lambda im:im.getchannel('A').point(lambda v:255 if v>150 else 0).getbbox() or (0,0,im.width,im.height)
L=[]; icons=[]
for n,m in meta.items():
    for t in range(m['t']):
        for f in range(m['f']):
            im=Image.open(f'img/{n}_{t}_{f}.webp').convert('RGBA')
            if n=='mill' and t==0: # ikona i s lopatkami
                i2=im.copy(); b=Image.open('img/blades_0_0.webp').convert('RGBA'); bm=meta['blades']; hx,hy=m['hw']*4+64,m['top']*4-141
                b=b.rotate(20,center=(bm['hw']*4,bm['top']*4),resample=Image.BICUBIC); i2.alpha_composite(b.transform(im.size,Image.AFFINE,(1/.866,0,bm['hw']*4-hx/.866,.5/.866,1,bm['top']*4-hy-.5*hx/.866),Image.BICUBIC)); icons.append((n,i2))
            elif t==0 and f==0 and not n[5:].isdigit() and n not in('blades',) or n in('house2','house3','house4') and t==0: icons.append((n,im))
            if n=='fence': continue
            s=im.resize((round(im.width*Z),round(im.height*Z)),Image.LANCZOS); b=s.getchannel('A').point(lambda v:255 if v>4 else 0).getbbox()
            c=s.crop(b); L.append((f'{n}_{t}_{f}',c,round(b[0]/3-m['hw'],1),round(b[1]/3-m['top'],1),round((solid(im)[1]/4)-m['top'])))
L.sort(key=lambda q:-q[1].height); tab={}; pages=[]; shelves=[]
for n,c,ox,oy,top in L:
    w,h=c.width+2,c.height+2
    for s in shelves:
        if s[3]+w<=SIZE and h<=s[2]: break
    else:
        for p,pg in enumerate(pages):
            if pg[1]+h<=SIZE: break
        else: pages.append([Image.new('RGBA',(SIZE,SIZE)),0]); p=len(pages)-1; pg=pages[p]
        s=[p,pg[1],h,0]; pg[1]+=h; shelves.append(s)
    pages[s[0]][0].paste(c,(s[3],s[1])); tab[n]=[s[0],s[3],s[1],c.width,c.height,ox,oy,top]; s[3]+=w
for i,(im,h) in enumerate(pages): im.crop((0,0,SIZE,h)).save(f'{out}/farm{i}.webp',quality=86,method=6)
C=128; cols=12; sheet=Image.new('RGBA',(C*cols,C*-(-len(icons)//cols))); names=[]
for i,(n,im) in enumerate(icons):
    b=solid(im); b=(max(0,b[0]-10),max(0,b[1]-6),min(im.width,b[2]+26),min(im.height,b[3]+16)); c=im.crop(b); k=min((C-4)/c.width,(C-4)/c.height,1.2); c=c.resize((max(1,int(c.width*k)),max(1,int(c.height*k))),Image.LANCZOS)
    A=c.getchannel('A'); px=A.load()
    for x in range(8):
        for y in range(c.height): px[c.width-1-x,y]=px[c.width-1-x,y]*x//8
    for y in range(6):
        for x in range(c.width): px[x,c.height-1-y]=px[x,c.height-1-y]*y//6
    c.putalpha(A); sheet.paste(c,(i%cols*C+(C-c.width)//2,i//cols*C+(C-c.height)//2)); names.append(n)
sheet.save(f'{out}/icons.webp',quality=88,method=6)
json.dump({'tab':tab,'icons':names,'cols':cols,'pages':len(pages),'dim':[[p[0].width,p[1]] for p in pages]},open('atlas.json','w'),separators=(',',':'))
print(len(tab),'výřezů',len(pages),'stran',[p[1] for p in pages],len(names),'ikon')
import re
p=sys.argv[2]; s=open(p,encoding='utf8').read(); d=open('atlas.json').read()
open(p,'w',encoding='utf8',newline='\n').write(re.sub(r'const SHEET = .*;',lambda m:'const SHEET = '+d+';',s,count=1))
