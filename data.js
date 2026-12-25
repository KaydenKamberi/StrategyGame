// Fault Lines: all the numbers you might want to change live here.
// ---- Countries: [name, colour, population in millions, civilian factories, military factories, divisions, bloc, trait]
const NATIONS={
GBR:['United Kingdom','#c8616a',68,11,4,13,'NATO','navy'],IRL:['Ireland','#7fb069',5,2,0,1,'',''],ISL:['Iceland','#a9c7d8',.4,1,0,1,'NATO',''],
FRA:['France','#5b86c9',68,11,5,16,'NATO','elite'],ESP:['Spain','#e0b84c',48,7,2,10,'NATO',''],PRT:['Portugal','#4f9e78',10,2,1,3,'NATO',''],
BEL:['Belgium','#c9a24b',12,3,1,3,'NATO',''],NLD:['Netherlands','#e58a4e',18,4,1,4,'NATO','industry'],DEU:['Germany','#8d9299',84,15,5,14,'NATO','industry'],
CHE:['Switzerland','#d98383',9,3,1,5,'','home'],AUT:['Austria','#d6d0c4',9,3,1,3,'',''],ITA:['Italy','#6fae7e',59,9,3,13,'NATO',''],
DNK:['Denmark','#cf7d72',6,2,1,2,'NATO',''],NOR:['Norway','#8c6fae',5.5,3,1,3,'NATO','home'],SWE:['Sweden','#6c9fd1',10.5,4,2,5,'NATO','elite'],
FIN:['Finland','#c3d5e4',5.6,2,1,7,'NATO','home'],EST:['Estonia','#6fa8b5',1.4,1,0,1,'NATO',''],LVA:['Latvia','#a86d6d',1.9,1,0,1,'NATO',''],
LTU:['Lithuania','#c7b75a',2.8,1,1,2,'NATO',''],POL:['Poland','#d88ba0',38,7,4,16,'NATO','armor'],CZE:['Czechia','#8ea6cf',10.5,3,1,3,'NATO',''],
SVK:['Slovakia','#7893b8',5.4,2,1,2,'NATO',''],HUN:['Hungary','#9bb370',9.6,3,1,4,'NATO',''],SVN:['Slovenia','#7fb7a4',2.1,1,0,1,'NATO',''],
HRV:['Croatia','#7a7fc0',3.9,1,1,2,'NATO',''],BIH:['Bosnia','#c2ae7a',3.2,1,0,1,'','home'],SRB:['Serbia','#b57f5c',6.6,2,1,4,'',''],
MNE:['Montenegro','#9c8a6c',.6,1,0,1,'NATO',''],XKX:['Kosovo','#6d8fc4',1.6,1,0,1,'',''],ALB:['Albania','#b85c5c',2.4,1,0,1,'NATO',''],
MKD:['North Macedonia','#d9a066',1.8,1,0,1,'NATO',''],GRC:['Greece','#77b7d9',10.4,3,2,8,'NATO','home'],BGR:['Bulgaria','#91a86b',6.4,2,1,4,'NATO',''],
ROU:['Romania','#d9c25e',19,4,2,8,'NATO',''],MDA:['Moldova','#b78fb5',2.5,1,0,1,'',''],UKR:['Ukraine','#e6cf5a',37,5,5,24,'','drone'],
BLR:['Belarus','#7d9b6a',9.1,3,1,6,'CSTO',''],RUS:['Russia','#5f9a76',110,14,11,40,'CSTO','mass'],TUR:['Turkey','#cc7a4f',85,8,4,20,'NATO','drone']};
const TRAITS={navy:['Island power','Attacks across water take no penalty'],elite:['Professional army','All divisions fight 8% better'],industry:['Industrial heart','+15% industry'],
home:['Total defence','+20% when defending home soil'],armor:['Armored fist','Armor attacks 15% harder'],drone:['Drone pioneers','Drones fight 20% better'],mass:['Vast reserves','+30% manpower'],'':['Steady hand','+1 political power a turn']};
// a = attack, d = defence, up = arms used per turn, oil = oil used per turn
const UNITS={inf:{n:'Infantry',a:3,d:5,arms:12,man:1,up:.45,oil:0},arm:{n:'Armor',a:8,d:4,arms:32,man:1,up:1.05,oil:.32,steel:3},drn:{n:'Drones',a:6,d:3,arms:20,man:.5,up:.6,oil:.08,chips:2}};
const UT=['inf','arm','drn'];
const BUILDS={civ:{n:'Civilian factory',cost:90,t:3},mil:{n:'Arms factory',cost:70,t:3},fort:{n:'Fort',cost:45,t:2},dep:{n:'Supply depot',cost:50,t:2}};
const TERRAIN={p:['Plains',1],f:['Forest',1.2],h:['Hills',1.3],m:['Mountains',1.6],u:['Urban',1.35]};
const TECHS={inf:['Infantry gear','Infantry fight 12% better per level'],arm:['Armor','Armor fights 12% better per level'],drn:['Drones','Drones fight 12% better per level'],ind:['Industry','+10% industry per level'],log:['Logistics','-10% upkeep, +1 combat width and longer supply lines per level']};
const RN={oil:'Oil',steel:'Steel',chips:'Chips'},RT=['oil','steel','chips'];
// Which regions hold what, per turn
const RES={Bergen:{oil:5},Trondheim:{oil:3},Edinburgh:{oil:3},Bucharest:{oil:2},Volgograd:{oil:4},Samara:{oil:5},Kazan:{oil:5},Krasnodar:{oil:3},Arkhangelsk:{oil:2},Erzurum:{oil:2},Copenhagen:{oil:1},Lviv:{oil:1},Kharkiv:{oil:1},Tirana:{oil:1},Hamburg:{oil:1},
Cologne:{steel:4},Krakow:{steel:3},Lille:{steel:2},Strasbourg:{steel:2},Bilbao:{steel:2},Lulea:{steel:4},Dnipro:{steel:4},Donetsk:{steel:4},Voronezh:{steel:4},Vologda:{steel:3},Milan:{steel:2,chips:1},Cluj:{steel:1},Manchester:{steel:2},Samsun:{steel:2},Vienna:{steel:2},Prague:{steel:2},Sarajevo:{steel:1},Belgrade:{steel:1},Bratislava:{steel:2},Oulu:{steel:1},
Amsterdam:{chips:5},Leipzig:{chips:3},Munich:{chips:2},Lyon:{chips:3},Dublin:{chips:3},London:{chips:2},Stockholm:{chips:2},Helsinki:{chips:1},Tallinn:{chips:1},Moscow:{chips:2},Istanbul:{chips:1},Minsk:{chips:1},Kyiv:{chips:1},Budapest:{chips:1}};
const LAWS=[{n:'Volunteers only',man:.7,stab:6,need:0,d:'Few recruits, happy public'},{n:'Limited draft',man:1,stab:0,need:0,d:'Normal recruitment'},{n:'Wide draft',man:1.9,stab:-10,need:45,d:'+90% manpower, less stable'},{n:'Total draft',man:3.2,stab:-24,need:65,ind:.85,d:'+220% manpower, -15% industry, unrest likely'}];
// ---- National focuses. x = effects (see give() in engine.js), r = needs, ex = locks out, who = one country only, f = special action
const FOCUS={
i1:{n:'Rebuild industry',t:4,x:{civ:2}},
i2:{n:'Civilian economy',t:5,r:'i1',ex:'i3',x:{civ:2,stab:8,mod:{ind:.15}}},
i3:{n:'War economy',t:5,r:'i1',ex:'i2',x:{mil:3,stab:-5,mod:{arms:.15}}},
i5:{n:'Green power grid',t:6,r:'i2',x:{oil:40,mod:{ind:.1,fuel:.35}}},
i4:{n:'Total mobilisation',t:6,r:'i3',x:{mil:2,sup:5,mod:{arms:.25}}},
m1:{n:'Army reform',t:4,x:{inf:5}},
m2:{n:'Drone army',t:5,r:'m1',ex:'m3',x:{drn:5,tech:{drn:1},mod:{drn:.12}}},
m3:{n:'Tank army',t:5,r:'m1',ex:'m2',x:{arm:4,tech:{arm:1},mod:{arm:.12}}},
m5:{n:'Swarm doctrine',t:6,r:'m2',x:{chips:20,mod:{drn:.2,def:.08}}},
m4:{n:'Breakthrough doctrine',t:6,r:'m3',x:{oil:30,mod:{arm:.12,att:.1}}},
d1:{n:'National unity',t:4,x:{pp:40,stab:6}},
d2:{n:'Open society',t:5,r:'d1',ex:'d3',x:{stab:12,opall:12}},
d3:{n:'Strong state',t:5,r:'d1',ex:'d2',x:{sup:15,stab:-4,mod:{man:.5}}},
d5:{n:'Broker of Europe',t:6,r:'d2',x:{pp:60,opall:15,agents:1}},
d4:{n:'Iron resolve',t:6,r:'d3',x:{sup:10},f:'nojust',d:'Declare war without justifying it first'},
pol1:{who:'POL',n:'Eastern shield',t:4,x:{fortall:1,mod:{def:.08}}},pol2:{who:'POL',n:'Heavy metal order',t:5,r:'pol1',x:{arm:4,steel:15}},pol3:{who:'POL',n:'Vistula factory belt',t:5,x:{civ:3}},
pol4:{who:'POL',n:'Three Seas Pact',t:6,r:'pol3',ex:'pol5',x:{pp:30,opnear:30},f:'pact',d:'Leaves your bloc and founds a new one with willing neighbours'},pol5:{who:'POL',n:'Stand alone',t:6,r:'pol3',ex:'pol4',x:{sup:15,mod:{all:.1}}},
ukr1:{who:'UKR',n:'Garage drone makers',t:4,x:{drn:4,chips:10,mod:{drn:.1}}},ukr2:{who:'UKR',n:'Fortress belt',t:5,x:{fortall:1,mod:{def:.1}}},ukr3:{who:'UKR',n:'Grain and steel',t:5,x:{civ:2,steel:20,mod:{ind:.08}}},
ukr4:{who:'UKR',n:'Road to the West',t:6,r:'ukr3',ex:'ukr5',x:{stab:5,opall:10},f:'nato',d:'Joins NATO if it still exists'},ukr5:{who:'UKR',n:'Armed neutrality',t:6,r:'ukr3',ex:'ukr4',x:{inf:6,mod:{def:.15}}},
fra1:{who:'FRA',n:'Reactor fleet',t:5,x:{stab:4,mod:{ind:.12,fuel:.2}}},fra2:{who:'FRA',n:'Rapid reaction force',t:4,x:{arm:2,drn:2,mod:{att:.05}}},fra3:{who:'FRA',n:'Defence champions',t:5,r:'fra2',x:{mil:3}},
fra4:{who:'FRA',n:'European army',t:6,r:'fra3',ex:'fra5',x:{pp:40,opall:20,inf:4}},fra5:{who:'FRA',n:'Strategic independence',t:6,r:'fra3',ex:'fra4',x:{sup:12,agents:1,mod:{all:.1}}},
deu1:{who:'DEU',n:'Turning point',t:4,x:{mil:3,sup:8}},deu2:{who:'DEU',n:'Export engine',t:5,x:{civ:3,opall:5}},deu3:{who:'DEU',n:'Engineer corps',t:5,r:'deu1',x:{steel:20,mod:{arm:.1,supply:.1}}},
deu4:{who:'DEU',n:'European pillar',t:6,r:'deu2',ex:'deu5',x:{opall:20,stab:10,pp:40}},deu5:{who:'DEU',n:'Own path',t:6,r:'deu2',ex:'deu4',x:{sup:15,mil:2,mod:{att:.1}}},
gbr1:{who:'GBR',n:'Island fortress',t:4,x:{fortall:1,mod:{def:.1}}},gbr2:{who:'GBR',n:'Finance capital',t:5,x:{ind:150,mod:{ind:.1}}},gbr3:{who:'GBR',n:'Spy network',t:4,x:{agents:2}},
gbr4:{who:'GBR',n:'Continental commitment',t:6,r:'gbr2',ex:'gbr5',x:{opall:15,arm:3,inf:3}},gbr5:{who:'GBR',n:'Splendid isolation',t:6,r:'gbr2',ex:'gbr4',x:{stab:12,civ:3}},
tur1:{who:'TUR',n:'Drone exports',t:4,x:{ind:80,drn:3,mod:{drn:.1}}},tur2:{who:'TUR',n:'Anatolian industry',t:5,x:{civ:3}},tur3:{who:'TUR',n:'Straits control',t:5,x:{pp:30,oil:40,mod:{def:.05}}},
tur4:{who:'TUR',n:'Western anchor',t:6,r:'tur3',ex:'tur5',x:{opall:18,stab:8}},tur5:{who:'TUR',n:'Regional power',t:6,r:'tur3',ex:'tur4',x:{sup:15,inf:5,mod:{att:.1}}},
ita1:{who:'ITA',n:'Mediterranean hub',t:4,x:{oil:50,civ:1}},ita2:{who:'ITA',n:'Northern workshops',t:5,x:{civ:2,steel:15}},ita3:{who:'ITA',n:'Alpine brigades',t:4,x:{inf:5,mod:{inf:.08}}},
ita4:{who:'ITA',n:'Southern partnership',t:6,r:'ita1',ex:'ita5',x:{opall:18,pp:40}},ita5:{who:'ITA',n:'Masters of the sea',t:6,r:'ita1',ex:'ita4',x:{sup:12},f:'navy',d:'Attacks across water take no penalty'},
rus1:{who:'RUS',n:'Energy leverage',t:4,x:{oil:60,pp:30}},rus2:{who:'RUS',n:'Deep reserves',t:5,x:{inf:8,mod:{man:.3}}},rus3:{who:'RUS',n:'Factory towns',t:5,x:{mil:2,civ:2}},
rus4:{who:'RUS',n:'Open the economy',t:6,r:'rus3',ex:'rus5',x:{opall:20,stab:10,mod:{ind:.12}}},rus5:{who:'RUS',n:'Fortress state',t:6,r:'rus3',ex:'rus4',x:{sup:15,fortall:1,mod:{def:.12}}}};
const POST={care:{n:'Cautious',a:.9,l:.65,q:-30,go:1.2,d:'Fewer losses, gives up early'},all:{n:'All-out',a:1.2,l:1.5,q:-80,go:.95,d:'+20% attack, heavy losses'}};
const WIN=30,START_YEAR=2027;
