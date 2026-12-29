# Draws docs/img/station-schematic.svg. Facts and sizes: docs/station.md. Run from the repo's root:
#   python3 scripts/station/schematic.py && rsvg-convert -w 1600 docs/img/station-schematic.svg -o docs/img/station-schematic.png
import math
# Each built level's zones as (x0, y0, z0, x1, y1, z1). Levels 1 and 2 are in the coordinates they share;
# Level 3 is turned a quarter and raised to meet the top of Level 2's climb. Refresh them if a level's rooms move.
rooms = [
    [(-31, -4, -24, 31, 16, 1), (-4, -4, -60, 4, 7, -25), (-20, -3, -101, 20, 14, -61), (-46, 0, -93, -21, 8, -69), (21, 0, -94, 47, 10, -68), (-3, 1, -108, 3, 23, -102)],
    [(-4, 1, -109, 6, 23, -101), (6, 19, -105, 10, 23, -102), (-3, 15, -105, 17, 24, -89), (17, 15, -98, 28, 21, -89), (28, 15, -92, 33, 19, -89), (29, 12, -119, 58, 22, -84), (98, 19, -83, 106, 28, -76), (98, 32, -58, 102, 44, -54), (98, 47, -58, 102, 62, -54), (82, 40, -74, 118, 52, -38), (106, 19, -80, 114, 23, -73), (64, 13, -83, 136, 40, -29), (56, 19, -90, 74, 25, -35), (31, 19, -74, 56, 27, -49), (53, 15, -101, 60, 18, -85), (60, 6, -153, 145, 49, -82), (145, 19, -113, 173, 24, -100), (146, 11, -100, 197, 33, -34), (82, 11, -49, 146, 16, -8), (42, 7, -35, 82, 32, 8)],
    [(95, 52, -64, 160, 71, -46), (147, 63, -56, 177, 67, -18), (177, 58, -46, 197, 75, 30), (167, 61, 14, 180, 67, 30), (106, 58, -34, 172, 89, 40), (92, 61, 0, 108, 71, 14), (88, 61, -28, 111, 87, -8), (54, 58, 22, 144, 74, 72), (43, 58, 4, 65, 68, 26), (60, 55, -10, 114, 65, 28)],
]
V,H,F='#5fe3f2','#9ad6b0','#f0a04b'; o=[]; S=1.85; CX=470; X=lambda x:CX+x*S; Y=lambda y:985-y*S
def e(s): o.append(s)
def poly(p,f,s,w=2): e(f'<polygon points="{" ".join(f"{X(a):.1f},{Y(b):.1f}" for a,b in p)}" fill="{f}" stroke="{s}" stroke-width="{w}" stroke-linejoin="round"/>')
def sym(p,f,s,w=2.5): poly(p+[(-a,b) for a,b in reversed(p)],f,s,w)
def T(x,y,t,z=15,c='#dfe7ee',w=400,a='start'): e(f'<text x="{x:.0f}" y="{y:.0f}" font-size="{z}" fill="{c}" font-weight="{w}" text-anchor="{a}">{t}</text>')
def L(a,b,c,d,s='#8b98a5',w=1.5,x=''): e(f'<line x1="{X(a):.1f}" y1="{Y(b):.1f}" x2="{X(c):.1f}" y2="{Y(d):.1f}" stroke="{s}" stroke-width="{w}" {x}/>')
e('<circle cx="470" cy="3660" r="2350" fill="#4a463e"/><path d="M470 1310 A2350 2350 0 0 1 1500 1548 L1500 1560 L470 1560Z" fill="#06070a"/>')
T(40,1450,'EARTH · grey day side',17,'#d8d0c0',700); T(700,1450,'black night side: no lights',17,'#aab2c0',700)
for x,y in ((90,1275),(230,1262),(330,1285),(620,1270),(745,1290),(880,1272)): e(f'<circle cx="{x}" cy="{y}" r="3.5" fill="#ff5a4a"/>')
T(40,1240,'AEGIS satellites, in a lower orbit, looking up',15,'#ff9a8a')
# boom, reactor, radiators
for y in range(154,334,15): L(-11,y,11,y+15); L(11,y,-11,y+15)
for x in (-11,11): L(x,154,x,340,'#aab4be',2.5)
poly([(-5,154),(5,154),(5,338),(-5,338)],'#39424c','#aab4be',1.2)
for s in (-1,1):
    L(s*30,349,s*84,349,'#aab4be',3.5)
    for k in range(9): a=s*(42+k*4.6); poly([(a-.6,302),(a+.6,302),(a+.6,348),(a-.6,348)],'#2a313a','#7d8a97',.8)
sym([(22,336),(31,344),(33,352),(33,372),(27,384),(14,391)],'#33261a','#ffb347')
sym([(48,107),(56,113),(57,118),(57,142),(53,149),(34,156)],'#1f2a37','#9fc0e8')
for y in (119,127,135):
    for i in range(13): e(f'<rect x="{X(-50+i*8):.1f}" y="{Y(y+1.5):.1f}" width="7" height="5" fill="#0b0f14" stroke="#7f9dc0" stroke-width=".7"/>')
for s in (-1,1): poly([(s*92,75),(s*119,75),(s*119,99),(s*92,99)],'#241c16',F,2); L(s*117,100,s*151,100,'#f2cf3f',4); L(s*143,99,s*143,91,'#aab4be',4)
sym([(56,67),(60,40),(62,34)],'#1c2b28',H,1.5)
sym([(78,68),(90,74),(93,80),(93,95),(88,102),(62,107)],'#2a1f16',F,3)
for s in (-1,1): e(f'<ellipse cx="{X(s*66*.866):.1f}" cy="{Y(45):.1f}" rx="{33*S:.1f}" ry="{18*S:.1f}" fill="#7f9aa6" fill-opacity=".55" stroke="{H}" stroke-width="2"/>')
e(f'<circle cx="{X(0)}" cy="{Y(45):.1f}" r="{19*S:.1f}" fill="#7f9aa6" stroke="{H}" stroke-width="2"/>')
for k in range(6): a=k*math.pi/6; L(-19*math.cos(a),45-19*math.sin(a),19*math.cos(a),45+19*math.sin(a),'#24332f',1.3)
sym([(118,-12),(140,-8),(153,2),(155,8),(155,18),(151,25),(138,30),(70,34)],'#12242a',V,3)
for x in (-104,-52,52,104): e(f'<path d="M{X(x-19):.1f} {Y(31):.1f} Q{X(x):.1f} {Y(72):.1f} {X(x+19):.1f} {Y(31):.1f}Z" fill="#1b353d" stroke="{V}" stroke-width="2"/><rect x="{X(x-6.6):.1f}" y="{Y(53):.1f}" width="{13.2*S:.1f}" height="4" fill="#e6fbff"/>')
for b in rooms[0]: e(f'<rect x="{X(b[0]-100):.1f}" y="{Y(b[4]):.1f}" width="{(b[3]-b[0])*S:.1f}" height="{(b[4]-b[1])*S:.1f}" fill="{V}" fill-opacity=".12" stroke="{V}" stroke-width="1"/>')
for i in range(7): x=-27+i*9; poly([(x-2.4,-12),(x+2.4,-12),(x+2.4,-20),(x-2.4,-20)],'#f2cf3f','#f2cf3f',1)
sym([(42,-20),(50,-26),(51,-32),(51,-50),(44,-62),(20,-70)],'#050608','#c3ccd6')
L(0,-70,0,-83,'#c3ccd6',6); e(f'<path d="M{X(-38):.1f} {Y(-102):.1f} Q{X(0)} {Y(-62):.1f} {X(38):.1f} {Y(-102):.1f}Z" fill="#c3ccd6"/>'); L(0,-84,0,-117,'#c3ccd6',2)
# labels inside the hulls
T(CX,Y(366),'REACTOR',13,'#ffd8a0',700,'middle'); T(CX,Y(357),'Level 5',12,'#ffd8a0',400,'middle')
T(CX,Y(145),'HABITATION · Level 4',13,'#cfe2f3',700,'middle'); T(CX,Y(86),'FOUNDRY · Level 3',15,'#ffd2a0',700,'middle')
T(X(40),Y(9),'CRYO VAULT · Level 1',15,'#c9f7fd',700,'middle'); T(X(40),Y(-1),'six wings, 1,472 residents',12.5,'#c9f7fd',400,'middle')
T(CX,Y(-41),'COMMAND MODULE',13,'#fff',700,'middle'); T(CX,Y(-51),'Level 7',12,'#dfe7ee',400,'middle')
# labels outside, right
def lab(y,h,*t):
    T(785,Y(y),h,16,'#fff',700)
    for i,q in enumerate(t): T(785,Y(y)+19*(i+1),q,14,'#b9c4cf')
lab(343,'Radiators, folded shut','They open in Level 5 and glow on infrared')
lab(245,'Boom','The reactor tram runs in the tube inside it')
lab(132,'Windows','Rows on Habitation; none shows Earth')
lab(92,'Two docks','Satellites and freight come in here')
lab(52,'Hydroponics · Level 2','Six glasshouses, all frozen.','The living garden is hidden in the middle')
lab(-1,'Six domes, one to a wing','A round window on top of each. Yours is one')
lab(-36,'Seven clamps','HALCYON lets go of them one by one;','the gap opens here (Level 8)')
lab(-95,'Transmitter dish','Always faces Earth. SPARK aims it by hand')
# hull walk
w=[(-36,372),(-40,340),(-15,300),(-15,165),(-36,160),(-61,146),(-61,112),(-90,106),(-98,96),(-98,78),(-84,64),(-118,42),(-141,34),(-158,26),(-161,8),(-146,-10),(-118,-17),(-58,-19),(-56,-34)]
e(f'<path d="M{" L".join(f"{X(a):.1f} {Y(b):.1f}" for a,b in w)}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" stroke-linejoin="round"/>')
e(f'<circle cx="{X(-158):.1f}" cy="{Y(26):.1f}" r="9" fill="#fff"/>')
T(40,Y(62),'THE RIM',16,'#fff',700); T(40,Y(62)+20,'Climb over it and Earth',14,'#e4eaf0'); T(40,Y(62)+38,'comes into view all at once',14,'#e4eaf0'); L(-190,40,-164,29,'#fff',1.5)
T(40,Y(255),'Level 6: the hull walk',16,'#fff',700); T(40,Y(255)+20,'down the outside, from the',14,'#e4eaf0'); T(40,Y(255)+38,'reactor to the command module',14,'#e4eaf0')
# height scale
for y in (0,100,200,300): L(-236,y,-229,y,'#6b7686',1.5); T(X(-226),Y(y)+4,f'{y} m',12,'#8a97a8')
# plans
def plan(px,py,k,sets,R,c,name,sub):
    T(px,py-R*k-36,name,18,'#fff',700,'middle'); T(px,py-R*k-15,sub,13.5,'#9aa7b4',400,'middle')
    e(f'<circle cx="{px}" cy="{py}" r="{R*k:.1f}" fill="#12181f" stroke="{c}" stroke-width="2.5"/>')
    if R>150:
        for i in range(6):
            a=(i+.5)*math.pi/3+.207; e(f'<line x1="{px+56*k*math.cos(a):.1f}" y1="{py+56*k*math.sin(a):.1f}" x2="{px+155*k*math.cos(a):.1f}" y2="{py+155*k*math.sin(a):.1f}" stroke="{V}" stroke-width="1" opacity=".5"/>')
            e(f'<rect x="{46*k:.1f}" y="{-20*k:.1f}" width="{59*k:.1f}" height="{40*k:.1f}" rx="{20*k:.1f}" transform="translate({px} {py}) rotate({i*60+41.9:.1f})" fill="#7f9aa6" fill-opacity=".18" stroke="{H}" stroke-width="1.2"/>')
            a=i*math.pi/3+.207; e(f'<circle cx="{px+104*k*math.cos(a):.1f}" cy="{py+104*k*math.sin(a):.1f}" r="{19*k:.1f}" fill="none" stroke="{V}" stroke-width="1.6"/>')
    for r,col,(cx,cz) in sets:
        for b in r: e(f'<rect x="{px+(b[0]-cx)*k:.1f}" y="{py+(b[2]-cz)*k:.1f}" width="{(b[3]-b[0])*k:.1f}" height="{(b[5]-b[2])*k:.1f}" fill="{col}" fill-opacity=".2" stroke="{col}" stroke-width="1.1"/>')
plan(1360,350,1.3,[(rooms[1],H,(100,-60)),(rooms[0],V,(100,-60))],155,V,'Levels 1 and 2 from above','The rooms as built, in the coordinates they share')
plan(1360,800,1.3,[(rooms[2],F,(128,16))],93,F,'Level 3 from above','Turned a quarter and centred')
# route
T(1180,985,'THE ROUTE',18,'#fff',700)
R=[('1','Wake Cycle','the cryo vault; the Spire Lift up'),('2','Hydroponics','up the water riser'),('3','Foundry','the freight lift up'),('4','Habitation','the tram out along the boom'),('5','Reactor','roof torn off; climb out'),('6','Hull','down the outside; over the vault’s rim'),('7','Command Core','the scan, the order'),('8','The Run','jump the gap back to the station')]
for i,(n,a,b) in enumerate(R):
    y=1018+i*31; e(f'<circle cx="1192" cy="{y-5}" r="11" fill="#ffb347"/>'); T(1192,y,n,13,'#111',700,'middle'); T(1212,y,a,15,'#fff',700); T(1335,y,b,13.5,'#b9c4cf')
T(40,50,'Aegis-9 from outside',30,'#fff',700); T(40,78,'Reference for Levels 4, 6 and 8, to scale. The bottom end always faces Earth. Facts and sizes: docs/station.md',15,'#9aa7b4'); T(40,99,'Rooms drawn in thin lines are built. Level numbers are chapters in play order, not decks.',15,'#9aa7b4')
open('docs/img/station-schematic.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1500" width="1600" height="1500" font-family="Helvetica, Arial, sans-serif">\n<rect width="1600" height="1500" fill="#0a0e14"/>\n'+'\n'.join(o)+'\n</svg>\n')
