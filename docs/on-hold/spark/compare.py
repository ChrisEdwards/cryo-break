# Pastes SP4 and its paint variants, turned and at true size, into the views capture.js took. See ../spark-look.md.
import math, numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont
D='playtest-out/spark-look/'; OX,OY=225,70
src=Image.open('reference-images/spark/SP4.jpeg').convert('RGB').crop((OX,OY,915,815)); w,h=src.size
A=np.asarray(src).astype(float)/255; lum=A@[.2126,.7152,.0722]; sat=(A.max(2)-A.min(2))/np.maximum(A.max(2),.01); yy,xx=np.mgrid[:h,:w]
def poly(p,blur=0):
    i=Image.new('L',(w,h)); ImageDraw.Draw(i).polygon([(x-OX,y-OY) for x,y in p],fill=255)
    if blur: i=i.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(i)/255.
def blur(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
def box(x0,y0,x1,y1): return (xx>x0-OX)&(xx<x1-OX)&(yy>y0-OY)&(yy<y1-OY)
outer=[(385,158),(388,118),(415,92),(455,82),(655,82),(700,90),(735,112),(745,142),(800,165),(872,188),(896,232),(892,320),(884,400),(884,560),(874,650),(822,684),(795,700),(765,718),(702,722),(690,762),(660,800),(555,800),(528,768),(494,752),(492,722),(400,728),(330,695),(270,655),(240,600),(246,480),(240,400),(244,310),(236,262),(238,205),(262,172),(300,142),(380,142)]
inner=[(300,155),(420,160),(745,155),(800,180),(862,200),(880,240),(872,400),(868,560),(858,635),(800,672),(700,690),(660,780),(560,780),(520,700),(400,705),(335,675),(282,640),(262,580),(262,480),(258,400),(262,310),(255,260),(258,210)]
bg=src.copy()
for seed in [(2,2),(w-3,2),(2,h-3),(w-3,h-3),(560-OX,134-OY)]: ImageDraw.floodfill(bg,seed,(255,0,255),thresh=26)
b=np.asarray(bg).astype(int); isbg=(b[...,0]==255)&(b[...,1]==0)&(b[...,2]==255)
hole=box(440,124,690,142)&(np.abs(A-np.array([.47,.46,.46])).max(2)<.09)
al=blur(((poly(outer)>.5)&~isbg&~hole)|(poly(inner)>.5),1.0)
glass=blur(poly([(425,268),(808,268),(822,300),(822,600),(806,628),(440,614),(422,590),(422,300)]),7)>.5
line=np.clip((A[...,1]-.5)/.3,0,1)*glass*(sat>.25)
green=blur((A[...,1]>A[...,0]*1.03)&(A[...,1]>A[...,2]*1.03)&(sat>.06)&~glass,1.5)[...,None]
reg=box(338,184,458,316)|box(806,180,900,302)|box(336,562,456,700)|box(790,562,884,684)|box(238,172,292,262)|box(240,560,312,668)
rub=blur(reg&(lum<.33)&(sat<.30)&~glass&(green[...,0]<.4),2.0)[...,None]
def make(gr=0,sc=0,cr=0):
    c=A.copy(); L=lum[...,None]
    if gr: c=c*(1-green)+np.clip(np.array([.42,1.18,.74])*L*1.45,0,1)*green
    if cr: c=c*(1-rub)+np.clip(np.array([.93,.88,.74])*(.40+L*1.9),0,1)*rub
    if sc:
        t=np.asarray(Image.fromarray((line*255).astype('uint8')).filter(ImageFilter.MaxFilter(9))).astype(float)[...,None]/255
        d=1-.22*(((xx-398)/200.)**2+((yy-378)/180.)**2)
        g=np.array([.05,.27,.15])*np.clip(d,.3,1)[...,None]+A*.5+(blur(line,8)+blur(line,30)*1.6)[...,None]*np.array([.15,.5,.28])
        g=g*(1-t)+np.array([.8,1,.86])*t; s=blur(glass,1.5)[...,None]; c=c*(1-s)+np.clip(g,0,1)*s
    return Image.fromarray((np.concatenate([np.clip(c,0,1),al[...,None]],2)*255).astype('uint8'))
V=[('turned, as painted',make()),('fresher green',make(1)),('+ lit screen',make(1,1)),('+ cream corners',make(1,1,1))]
big=Image.new('RGB',(w*4,h),(60,62,66))
for i,(n,v) in enumerate(V): big.paste(v,(i*w,0),v)
big.resize((w*2,h//2),Image.LANCZOS).save(D+'angled-variants.jpg',quality=90)
F=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',20)
fo=D+'foundry-refit/foundry-refit-'; wc=D+'wake-cycle/wake-cycle-'; hy=D+'hydroponics/hydroponics-'
views=[('Pod atrium',wc+'at1',.67,.11,1.58),('Med-Deck',wc+'md1',.58,.47,1.59),('Pump Hall',hy+'pump-hall-entry',.70,.40,1.5),('Garden',hy+'heart-balcony',.70,.40,1.5),('Casting Floor',fo+'cf1',.67,.26,1.55),('Ingot Gallery',fo+'ig1',.70,.48,1.5)]
CW,CH=350,260; cols=[('today',None,0)]+[(n,v,None) for n,v in V]
sheet=Image.new('RGB',(len(cols)*CW,len(views)*CH+28),(17,17,17)); dr=ImageDraw.Draw(sheet)
for i,(n,_,_) in enumerate(cols): dr.text((i*CW+8,3),n,font=F,fill='white')
for r,(nm,f,nx,ny,z) in enumerate(views):
    e=Image.open(f+'-empty.jpg').convert('RGB'); cx,cy=960+960*nx,540-540*ny; ppm=540/math.tan(math.radians(33.835))/z
    x0=int(min(max(cx-CW/2,0),1920-CW)); y0=int(min(max(cy-CH/2,0),1080-CH))
    for i,(n,v,px) in enumerate(cols):
        p=Image.open(f+'.jpg').convert('RGB') if v is None else e.copy()
        if v:  # the case is 206/270 as tall as it is wide from the front, and about 520 px tall in the turned view
            s=.22*ppm/270 if px else .22*206/270*ppm/520
            t=v.resize((round(v.width*s),round(v.height*s)),Image.LANCZOS); p.paste(t,(round(cx-t.width/2),round(cy-t.height/2)),t)
            if r==0: print(n,t.size)
        sheet.paste(p.crop((x0,y0,x0+CW,y0+CH)),(i*CW,28+r*CH))
    dr.text((8,32+r*CH),nm,font=F,fill='white')
sheet.save(D+'angled-sheet.jpg',quality=90)
