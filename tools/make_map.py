import json,math,numpy as np,shapely
from shapely.geometry import shape,box,Point,MultiPoint,Polygon,MultiPolygon
from shapely.ops import unary_union,transform
from pyproj import Transformer
T=json.load(open('package/countries-50m.json'))  # first: npm pack world-atlas && tar xzf world-atlas-*.tgz
def dec(t):
    s,tr=t['transform']['scale'],t['transform']['translate'];A=[]
    for a in t['arcs']:
        x=y=0;o=[]
        for p in a:
            x+=p[0];y+=p[1];o.append((x*s[0]+tr[0],y*s[1]+tr[1]))
        A.append(o)
    return A
A=dec(T)
def ring(r):
    o=[]
    for i in r:
        a=A[i] if i>=0 else A[~i][::-1]
        o+=a if not o else a[1:]
    return o
clip=box(-26,33,51,72)
C={}
for g in T['objects']['countries']['geometries']:
    ps=[g['arcs']] if g['type']=='Polygon' else g.get('arcs',[])
    P=[]
    for p in ps:
        R=ring(p[0]);xs=[v[0] for v in R]
        if max(xs)-min(xs)>200:
            R=[(x+360 if x<0 else x,y) for x,y in R];q=Polygon(R).buffer(0).intersection(clip)
            if not q.is_empty:P.append(q)
            continue
        q=Polygon(ring(p[0]),[ring(h) for h in p[1:]])
        if not q.is_valid:q=q.buffer(0)
        if q.bounds[2]-q.bounds[0]>200:continue
        q=q.intersection(clip)
        if not q.is_empty:P.append(q)
    if P:C[g['properties']['name']]=unary_union(P)
# Russia straddles 180deg; keep polygons left after clip. Crimea -> Ukraine (recognised borders)
cr=C['Russia'].intersection(box(32.3,44.2,36.65,46.25))
C['Ukraine']=unary_union([C['Ukraine'],cr.buffer(.001)]);C['Russia']=C['Russia'].difference(C['Ukraine'])
S={ # code:(name in atlas,[ (city,lon,lat,terrain) ]) first = capital
'GBR':('United Kingdom',[('London',-.1,51.5,'u'),('Manchester',-2.2,53.6,'u'),('Edinburgh',-3.5,56.6,'h'),('Belfast',-6,54.6,'p')]),
'IRL':('Ireland',[('Dublin',-6.6,53.3,'p')]),'ISL':('Iceland',[('Reykjavik',-19,64.7,'h')]),
'FRA':('France',[('Paris',2.3,48.8,'u'),('Lyon',4.8,45.7,'h'),('Marseille',5.6,43.7,'p'),('Bordeaux',-.3,44.6,'p'),('Nantes',-1.6,47.6,'p'),('Lille',2.8,50.4,'p'),('Strasbourg',6.8,48.4,'f')]),
'ESP':('Spain',[('Madrid',-3.7,40.4,'u'),('Barcelona',1.4,41.7,'h'),('Seville',-5.4,37.5,'p'),('Bilbao',-3.2,42.9,'h'),('Valencia',-.9,39.2,'p'),('Vigo',-7.6,42.6,'h')]),
'PRT':('Portugal',[('Lisbon',-8.5,39,'p')]),'BEL':('Belgium',[('Brussels',4.5,50.7,'u')]),'NLD':('Netherlands',[('Amsterdam',5.3,52.3,'p')]),
'DEU':('Germany',[('Berlin',13.3,52.6,'u'),('Hamburg',9.7,53.6,'p'),('Munich',11.7,48.6,'h'),('Cologne',7.3,51.2,'u'),('Frankfurt',9,49.8,'f'),('Leipzig',12,51.1,'p')]),
'CHE':('Switzerland',[('Bern',7.9,46.8,'m')]),'AUT':('Austria',[('Vienna',15.8,48,'h'),('Innsbruck',12,47.2,'m')]),
'ITA':('Italy',[('Rome',12.6,42.2,'u'),('Milan',9.2,45.3,'p'),('Venice',12,45.8,'p'),('Naples',15.5,40.8,'h'),('Palermo',14,37.6,'h'),('Cagliari',9,40,'h')]),
'DNK':('Denmark',[('Copenhagen',10.5,55.8,'p')]),'NOR':('Norway',[('Oslo',10.5,60.3,'h'),('Bergen',6.5,60.6,'m'),('Trondheim',11.5,64,'m'),('Tromso',21,69,'m')]),
'SWE':('Sweden',[('Stockholm',17,59.6,'u'),('Gothenburg',13.5,57.5,'p'),('Lulea',19,65.5,'f')]),'FIN':('Finland',[('Helsinki',25,61.2,'f'),('Oulu',27,66,'f')]),
'EST':('Estonia',[('Tallinn',25.5,58.8,'f')]),'LVA':('Latvia',[('Riga',25,56.9,'f')]),'LTU':('Lithuania',[('Vilnius',24,55.3,'f')]),
'POL':('Poland',[('Warsaw',21.2,52.3,'u'),('Gdansk',18.6,54,'p'),('Krakow',20.3,50.2,'h'),('Poznan',16.6,52.2,'p')]),
'CZE':('Czechia',[('Prague',15.2,49.8,'h')]),'SVK':('Slovakia',[('Bratislava',19.3,48.7,'h')]),'HUN':('Hungary',[('Budapest',19.3,47.2,'p')]),
'SVN':('Slovenia',[('Ljubljana',14.7,46.1,'m')]),'HRV':('Croatia',[('Zagreb',16.3,45.3,'h')]),'BIH':('Bosnia and Herz.',[('Sarajevo',17.8,44.2,'m')]),
'SRB':('Serbia',[('Belgrade',20.8,44.3,'h')]),'MNE':('Montenegro',[('Podgorica',19.2,42.8,'m')]),'XKX':('Kosovo',[('Pristina',20.9,42.6,'h')]),
'ALB':('Albania',[('Tirana',20,41.1,'m')]),'MKD':('Macedonia',[('Skopje',21.7,41.6,'m')]),
'GRC':('Greece',[('Athens',22.8,38.4,'h'),('Thessaloniki',22.8,40.6,'h')]),'BGR':('Bulgaria',[('Sofia',23.8,42.6,'h'),('Varna',27,43.2,'p')]),
'ROU':('Romania',[('Bucharest',26.2,44.6,'p'),('Cluj',23.6,46.5,'m'),('Iasi',27,46.7,'p')]),'MDA':('Moldova',[('Chisinau',28.6,47.1,'p')]),
'UKR':('Ukraine',[('Kyiv',30.6,50.3,'u'),('Lviv',24.7,49.5,'f'),('Odesa',31,47.2,'p'),('Kharkiv',35.6,49.9,'p'),('Dnipro',34.6,48,'p'),('Donetsk',38,48.2,'u'),('Simferopol',34.2,45.2,'h')]),
'BLR':('Belarus',[('Minsk',28,54,'f'),('Brest',25.2,52.6,'f'),('Gomel',30,52.6,'f')]),
'RUS':('Russia',[('Moscow',37.6,55.7,'u'),('Kaliningrad',21,54.7,'p'),('St Petersburg',31,59.6,'u'),('Murmansk',34,67.5,'f'),('Arkhangelsk',43,63.5,'f'),('Smolensk',33,55.2,'f'),('Voronezh',39.5,51.8,'p'),('Rostov',40.5,47.6,'p'),('Volgograd',45,49.3,'p'),('Kazan',48,55.6,'f'),('Samara',48.5,52.6,'p'),('Krasnodar',41,44.6,'h'),('Vologda',40,59.3,'f')]),
'TUR':('Turkey',[('Ankara',32.8,39.8,'u'),('Istanbul',28.5,41,'u'),('Izmir',28.4,38.4,'h'),('Adana',35.5,37.2,'p'),('Erzurum',41,39.8,'m'),('Samsun',36.5,41,'h')]),
}
tr=Transformer.from_crs('EPSG:4326','+proj=laea +lat_0=52 +lon_0=15 +ellps=WGS84',always_xy=True)
def pj(g):return transform(lambda x,y:tuple(v/4000 for v in tr.transform(x,y)),g.segmentize(1))
geoms=[];meta=[]
for code,(nm,cs) in S.items():
    g=pj(C.pop(nm)).buffer(0)
    pts=[Point(*[v/4000 for v in tr.transform(c[1],c[2])]) for c in cs]
    if len(cs)==1:cells=[box(-9e3,-9e3,9e3,9e3)]
    else:
        v=list(shapely.voronoi_polygons(MultiPoint(pts),extend_to=box(-3000,-3000,3000,3000)).geoms)
        cells=[next(q for q in v if q.contains(p)) for p in pts]
    for i,(c,cell,p) in enumerate(zip(cs,cells,pts)):
        q=g.intersection(cell);geoms.append(q);meta.append((code,c,i==0,p))
# borders between voronoi cells wiggle a bit so they look natural is skipped; neutral land
rest=[]
for nm,g in C.items():
    p=pj(g).buffer(0)
    geoms.append(p);meta.append(None)
# prune islets, simplify as a coverage so shared borders stay shared
def prune(g,a):
    P=[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon'];m=max(p.area for p in P)
    return MultiPolygon([p for p in P if p.area>a or p.area==m])
geoms=[prune(g,45) for g in geoms]
geoms=[shapely.set_precision(g,.05) for g in geoms]
for m,g in zip(meta,geoms):
    if m and g.is_empty: print('EMPTY pre',m[:2])
s=shapely.coverage_simplify(geoms,1.7)
for m,g in zip(meta,s):
    if m and g.is_empty: print('EMPTY post',m[:2])
prov=[(m,g) for m,g in zip(meta,s) if m];neu=[g for m,g in zip(meta,s) if not m]
allp=unary_union([g for _,g in prov]);x0,y0,x1,y1=allp.bounds
x0-=20;y1+=20;W=x1-x0+10;H=y1-y0+30
frame=box(x0,y0-30,x1+10,y1)
def path(g):
    d=''
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.geom_type!='Polygon':continue
        for r in [p.exterior,*p.interiors]:
            c=[(round(x-x0,1),round(y1-y,1)) for x,y in r.coords[:-1]]
            d+='M'+'L'.join(f'{x:g} {y:g}' for x,y in c)+'Z'
    return d
adj=[[] for _ in prov]
big=[max(g.geoms,key=lambda p:p.area) if hasattr(g,'geoms') else g for _,g in prov]
for i in range(len(prov)):
    for j in range(i):
        a,b=prov[i][1],prov[j][1]
        if a.distance(b)<.3 and a.buffer(.4).intersection(b.buffer(.4)).area>5: adj[i].append(j);adj[j].append(i)
ix={m[1][0]:i for i,(m,_) in enumerate(prov)}
sea=[('London','Lille'),('Belfast','Manchester'),('Belfast','Edinburgh'),('Dublin','Manchester'),('Copenhagen','Gothenburg'),('Palermo','Naples'),('Cagliari','Rome'),('Cagliari','Marseille'),('Helsinki','Tallinn'),('Stockholm','Helsinki'),('Reykjavik','Edinburgh'),('Reykjavik','Bergen'),('Edinburgh','Bergen'),('Athens','Izmir'),('Tirana','Naples'),('Barcelona','Cagliari'),('Oslo','Copenhagen'),('London','Amsterdam'),('Simferopol','Krasnodar'),('Simferopol','Samsun'),('Istanbul','Varna'),('Gdansk','Stockholm'),('Dublin','Nantes'),('Bilbao','Nantes'),('Istanbul','Izmir')]
seaL=[]
for a,b in sea:
    i,j=ix[a],ix[b]
    if j not in adj[i]:adj[i].append(j);adj[j].append(i);seaL.append([i,j])
out=[]
for i,(m,g) in enumerate(prov):
    code,c,cap,pt=m;b=big[i]
    q=pt if b.contains(pt.buffer(5)) else shapely.maximum_inscribed_circle(b).interpolate(0)
    out.append(dict(n=c[0],c=code,t=c[3],cap=int(cap),x=round(q.x-x0,1),y=round(y1-q.y,1),d=path(g),a=sorted(adj[i])))
data=dict(w=round(W),h=round(H),p=out,sea=seaL,n=''.join(path(g.intersection(frame)) for g in neu if not g.intersection(frame).is_empty))
open('map.js','w').write('// Province map. Country outlines: Natural Earth (public domain), split into city regions.\nconst MAP='+json.dumps(data,separators=(',',':'),ensure_ascii=False)+';\n')
print(len(out),W,H,len(json.dumps(data)));[print(o['n'],[out[j]['n'] for j in o['a']]) for o in out if len(o['a'])<2 or o['n'] in('Copenhagen','Istanbul','Kaliningrad','Simferopol','Donetsk')]
