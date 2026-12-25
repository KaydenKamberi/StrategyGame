// Fault Lines: rules and AI. No drawing code here, so it can be tested on its own (tools/simulate.js).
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
const UNITS={inf:{n:'Infantry',a:3,d:5,arms:12,man:1,up:.3},arm:{n:'Armor',a:8,d:4,arms:32,man:1,up:.7},drn:{n:'Drones',a:6,d:3,arms:20,man:.5,up:.4}};
const UT=['inf','arm','drn'];
const BUILDS={civ:{n:'Civilian factory',cost:90,t:3},mil:{n:'Arms factory',cost:70,t:3},fort:{n:'Fort',cost:45,t:2}};
const TERRAIN={p:['Plains',1],f:['Forest',1.2],h:['Hills',1.3],m:['Mountains',1.6],u:['Urban',1.35]};
const TECHS={inf:['Infantry gear','Infantry fight 12% better per level'],arm:['Armor','Armor fights 12% better per level'],drn:['Drones','Drones fight 12% better per level'],ind:['Industry','+10% industry per level'],log:['Logistics','-10% upkeep and +1 combat width per level']};
const FOCUS={
i1:['Rebuild industry','Two civilian factories',null,4],i2:['Green power grid','+15% industry','i1',5],i3:['War economy','Two arms factories','i1',5],i4:['Total mobilisation','+25% arms output','i3',6],
m1:['Army reform','+5 infantry divisions',null,4],m2:['Drone command','+4 drone divisions, +1 drone tech','m1',5],m3:['Heavy brigades','+4 armor divisions, +1 armor tech','m1',5],m4:['Combined arms','All divisions fight 10% better','m3',6],
d1:['National unity','+60 political power',null,4],d2:['Border fortresses','A fort level in every border region','d1',5],d3:['Expand conscription','+50% manpower growth','d1',5],d4:['Grand strategy','Justifying war is free and instant','d3',6]};
const WIN=40,START_YEAR=2027;
let G=null,rnd=Math.random;
const P=MAP.p,N=P.length;
const R=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(rnd()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const name=c=>NATIONS[c]?NATIONS[c][0]:c,alive=()=>Object.keys(G.c).filter(c=>G.c[c].on);
const owned=c=>{const o=[];for(let i=0;i<N;i++)if(G.p[i].o===c)o.push(i);return o};
const cnt=(p)=>p.u.inf+p.u.arm+p.u.drn;
const dateOf=t=>new Date(START_YEAR,t,1).toLocaleDateString('en-US',{month:'short',year:'numeric'});

function newGame(me,opts={}){
  G={v:1,t:0,me,mode:opts.mode||'real',log:[],wars:{},just:{},truce:{},cohesion:100,tension:5,over:null,p:[],c:{},cap:{}};
  for(const p of P)G.p.push({o:p.c,civ:0,mil:0,fort:0,u:{inf:0,arm:0,drn:0},m:{inf:0,arm:0,drn:0},q:[]});
  for(const c in NATIONS){
    const [,,pop,civ,mil,div,bloc,tr]=NATIONS[c],own=owned(c),cap=own.find(i=>P[i].cap);
    G.cap[c]=cap;
    G.c[c]={on:1,pp:30,ind:60,arms:40+mil*15,man:Math.round(pop/4+2),pop,tr,bloc:G.mode==='free'?'':bloc,tech:{inf:0,arm:0,drn:0,ind:0,log:0},res:null,foc:null,done:{},amb:0,mob:1};
    const order=[cap,...own.filter(i=>i!==cap)];
    for(let k=0;k<civ;k++)G.p[order[k%order.length]].civ++;
    for(let k=0;k<mil;k++)G.p[order[k%order.length]].mil++;
    const edge=own.filter(i=>P[i].a.some(j=>P[j].c!==c)),spots=[cap,...(edge.length?edge:own)];
    for(let k=0;k<div;k++){const u=k%6===2?'arm':k%6===4?'drn':'inf';G.p[spots[k%spots.length]].u[u]++}
    if(own.length>1||c==='CHE')G.p[cap].fort=1;
  }
  // A different handful of countries turns ambitious every game, so no two games go the same way.
  const pool=Object.keys(NATIONS).filter(c=>c!==me&&NATIONS[c][2]>5);
  for(let k=0;k<8;k++)G.c[pick(pool)].amb=R(.5,1);
  say(`${dateOf(0)}. You lead ${name(me)}.`,'info');
  return G;
}
function say(text,kind='info',who=[]){G.log.push({t:G.t,text,kind,who});if(G.log.length>160)G.log.shift()}

// ---- Relations
const wk=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const atWar=(a,b)=>!!G.wars[wk(a,b)];
const allied=(a,b)=>a!==b&&!!G.c[a].bloc&&G.c[a].bloc===G.c[b].bloc;
const enemies=c=>alive().filter(o=>o!==c&&atWar(c,o));
const allies=c=>alive().filter(o=>allied(c,o));
const friendly=(c,i)=>G.p[i].o===c||allied(c,G.p[i].o);
function power(c){let s=0;for(const i of owned(c))for(const u of UT)s+=G.p[i].u[u]*(UNITS[u].a+UNITS[u].d)*quality(c,u)/8;return s+owned(c).reduce((a,i)=>a+G.p[i].mil,0)*1.5}
const sidePower=c=>power(c)+allies(c).reduce((a,o)=>a+power(o)*(touch(c,o)?.8:.4),0);
function touch(a,b){return owned(a).some(i=>P[i].a.some(j=>G.p[j].o===b))}
function startWar(a,b){G.wars[wk(a,b)]={s:G.t,l:G.t};delete G.just[a+'>'+b];delete G.just[b+'>'+a]}
function canDeclare(a,b){
  if(a===b||!G.c[b].on)return 'gone';if(atWar(a,b))return 'You are already at war';if(allied(a,b))return 'Leave your alliance first';
  if((G.truce[wk(a,b)]||0)>G.t)return `Truce until ${dateOf(G.truce[wk(a,b)])}`;
  const j=G.just[a+'>'+b];if(j===undefined&&!G.c[a].done.d4)return 'Justify the war first';if(j>G.t)return `Ready in ${j-G.t} turn${j-G.t>1?'s':''}`;return ''}
function justify(a,b){const c=G.c[a];if(c.pp<25)return false;c.pp-=25;G.just[a+'>'+b]=G.t+3;G.tension=clamp(G.tension+2,0,100);if(b===G.me)say(`${name(a)} is building a case for war against you.`,'war',[a,b]);return true}
function declareWar(a,b){
  startWar(a,b);say(`${name(a)} declares war on ${name(b)}.`,'war',[a,b]);G.tension=clamp(G.tension+8,0,100);
  const j=[];for(const m of allies(b))if(!atWar(a,m)&&!allied(a,m)){startWar(a,m);j.push(m)}
  if(j.length)say(j.length>4?`${G.c[b].bloc} answers the call: ${j.length} countries join ${name(b)}.`:`${j.map(name).join(', ')} join${j.length>1?'':'s'} ${name(b)}.`,'war',[a,...j]);
}
function callAllies(c){ // ask allies into the caller's wars
  let j=[];for(const e of enemies(c))for(const m of allies(c))if(!atWar(m,e)&&!allied(m,e)&&m!==G.me&&rnd()<.45){startWar(m,e);j.push(m)}
  if(j.length)say(`${[...new Set(j)].map(name).join(', ')} answer${j.length>1?'':'s'} ${name(c)}'s call.`,'war',[c,...j]);return j.length}
function makePeace(a,b){delete G.wars[wk(a,b)];G.truce[wk(a,b)]=G.t+12;say(`${name(a)} and ${name(b)} sign a peace.`,'peace',[a,b])}
function peaceOdds(a,b){ // would b accept peace offered by a?
  const w=G.wars[wk(a,b)];if(!w)return 0;const r=sidePower(b)/Math.max(1,sidePower(a)),stall=G.t-w.l;return clamp(.15+stall*.06-(r-1)*.35-(G.t-w.s<3?.4:0),0,.95)}
function offerPeace(a,b){if(rnd()<peaceOdds(a,b)){makePeace(a,b);return true}return false}
function leaveBloc(c){const b=G.c[c].bloc;G.c[c].bloc='';say(`${name(c)} leaves ${b}.`,'dip',[c]);if(!G.c[G.me].on)return;const left=alive().filter(o=>G.c[o].bloc===b);if(left.length===1)G.c[left[0]].bloc=''}
function inviteOdds(a,b){if(!G.c[b].on||G.c[b].bloc||atWar(a,b))return 0;if(enemies(b).some(e=>allied(a,e)))return 0;const r=power(a)/Math.max(1,power(b)),danger=enemies(b).length?.3:0;return clamp(.12+Math.log2(Math.max(r,.3))*.12+G.tension/250+danger+(touch(a,b)?.08:-.08),0,.9)}
function invite(a,b){G.c[a].pp-=30;if(rnd()>=inviteOdds(a,b))return false;joinBloc(a,b);return true}
function joinBloc(a,b){if(!G.c[a].bloc)G.c[a].bloc=name(a)+' Pact';G.c[b].bloc=G.c[a].bloc;say(`${name(b)} joins ${G.c[a].bloc.replace(/^(\w+ ?\w* Pact)$/,'the $1')}.`,'dip',[a,b])}

// ---- Economy
const eff=(c,i)=>P[i].c===c?1:.5; // conquered regions work at half speed
function income(c){
  const n=G.c[c],t=n.tr;let civ=0,mil=0,div={inf:0,arm:0,drn:0},cores=0;
  for(const i of owned(c)){const p=G.p[i];civ+=p.civ*eff(c,i);mil+=p.mil*eff(c,i);for(const u of UT)div[u]+=p.u[u]}
  const ind=(4+civ*3)*(1+n.tech.ind*.1)*(t==='industry'?1.15:1)*(n.done.i2?1.15:1);
  const arms=mil*4*(1+n.tech.ind*.05)*(n.done.i4?1.25:1);
  const up=UT.reduce((s,u)=>s+div[u]*UNITS[u].up,0)*(1-n.tech.log*.1);
  let man=.12+n.pop/75;for(const i of owned(c))if(P[i].c!==c)man+=.04;
  man*=(t==='mass'?1.3:1)*(n.done.d3?1.5:1);
  return {ind,arms,up,net:arms-up,man,pp:3+(t===''?1:0),civ,mil,div}}
function build(c,i,k){const n=G.c[c],b=BUILDS[k],p=G.p[i];if(p.o!==c||n.ind<b.cost||p.q.length>=3)return false;if(k==='fort'&&p.fort+p.q.filter(q=>q.k==='fort').length>=4)return false;
  if(k!=='fort'&&p.civ+p.mil+p.q.filter(q=>q.k!=='fort').length>=10)return false;n.ind-=b.cost;p.q.push({k,l:b.t});return true}
function train(c,i,u,k=1){const n=G.c[c],x=UNITS[u],p=G.p[i];if(p.o!==c||n.arms<x.arms*k||n.man<x.man*k)return false;n.arms-=x.arms*k;n.man-=x.man*k;p.u[u]+=k;p.m[u]+=k;return true}
const techTime=l=>5+l;
function research(c,k){const n=G.c[c];if(n.res||n.tech[k]>=5)return false;n.res={k,l:techTime(n.tech[k])};return true}
const focusOK=(c,f)=>!G.c[c].done[f]&&(!FOCUS[f][2]||G.c[c].done[FOCUS[f][2]]);
function setFocus(c,f){const n=G.c[c];if(n.foc||!focusOK(c,f))return false;n.foc={f,l:FOCUS[f][3]};return true}
function finishFocus(c,f){
  const n=G.c[c],cap=home(c);n.done[f]=1;const g=G.p[cap];
  ({i1(){g.civ+=2},i3(){g.mil+=2},m1(){g.u.inf+=5},m2(){g.u.drn+=4;n.tech.drn=Math.min(5,n.tech.drn+1)},m3(){g.u.arm+=4;n.tech.arm=Math.min(5,n.tech.arm+1)},d1(){n.pp+=60},
    d2(){for(const i of owned(c))if(P[i].a.some(j=>G.p[j].o!==c))G.p[i].fort=Math.min(4,G.p[i].fort+1)}}[f]||(()=>{}))();
  if(c===G.me)say(`National focus done: ${FOCUS[f][0]}.`,'good',[c])}
function home(c){if(G.p[G.cap[c]].o===c)return G.cap[c];const o=owned(c);return o.sort((a,b)=>(G.p[b].civ+cnt(G.p[b]))-(G.p[a].civ+cnt(G.p[a])))[0]}

// ---- Fighting
function quality(c,u){const n=G.c[c];return (1+n.tech[u]*.12)*(n.done.m4?1.1:1)*(n.tr==='elite'?1.08:1)*(n.tr==='drone'&&u==='drn'?1.2:1)*(n.arms<0?.75:1)}
const width=c=>12+G.c[c].tech.log;
function strength(c,units,key){ // only the best divisions up to the combat width can fight at once
  let l=width(c),s=0;const o=UT.map(u=>[UNITS[u][key]*quality(c,u)*(key==='a'&&u==='arm'&&G.c[c].tr==='armor'?1.15:1),units[u]]).sort((a,b)=>b[0]-a[0]);
  for(const [v,k] of o){const t=Math.min(l,k);s+=v*t;l-=t;s+=v*(k-t)*.15}return s}
const isSea=(i,j)=>MAP.sea.some(([a,b])=>a===i&&b===j||a===j&&b===i);
function odds(c,from,to,units){
  const p=G.p[to],d=p.o,n=units.inf+units.arm+units.drn;let A=strength(c,units,'a');
  const drone=n?units.drn/n:0,cover=(TERRAIN[P[to].t][1]-1)+p.fort*.18;
  if(isSea(from,to)&&G.c[c].tr!=='navy')A*=.7;
  // mixed armies hit harder than one type alone
  A*=1+.08*(UT.filter(u=>units[u]>0).length-1);
  let D=strength(d,p.u,'d')+1.5;D*=1+cover*(1-drone*.6);if(P[to].c===d&&G.c[d].tr==='home')D*=1.2;
  return {A,D,r:A/D}}
const winChance=r=>r>0?clamp((r*1.18-1)/(.36*r),0,1):0; // exact odds for the ±18% luck roll in attack()
function lose(units,frac){const out={inf:0,arm:0,drn:0};for(const u of UT){let x=units[u]*frac;let k=Math.floor(x);if(rnd()<x-k)k++;out[u]=Math.min(units[u],k)}return out}
const sum=u=>u.inf+u.arm+u.drn;
function attack(c,from,to,units){
  const a=G.p[from],b=G.p[to],d=b.o,w=G.wars[wk(c,d)],o=odds(c,from,to,units),r=o.r*R(.82,1.18),win=r>1;
  for(const u of UT){a.u[u]-=units[u];a.m[u]=Math.min(a.m[u],a.u[u])}
  const la=lose(units,win?clamp(.3/(r*r),.02,.3):clamp(.3+.15/r,.3,.6)),ld=win?lose(b.u,clamp(.3*r,.35,.8)):lose(b.u,clamp(.28*r*r,.02,.28));
  const res={win,la:sum(la),ld:sum(ld),from,to,c,d,had:sum(units),def:cnt(b)};
  for(const u of UT){units[u]-=la[u];b.u[u]-=ld[u];b.m[u]=Math.min(b.m[u],b.u[u])}
  if(win){
    const back=P[to].a.filter(j=>G.p[j].o===d&&j!==from).sort((x,y)=>cnt(G.p[y])-cnt(G.p[x]))[0];
    if(back!==undefined)for(const u of UT){G.p[back].u[u]+=b.u[u];G.p[back].m[u]+=b.u[u]}else res.ld+=cnt(b);
    capture(to,c);for(const u of UT){b.u[u]=units[u];b.m[u]=units[u]}
    if(w)w.l=G.t;
  }else for(const u of UT){a.u[u]+=units[u];a.m[u]=Math.min(a.u[u],a.m[u]+units[u])}
  if(win)checkFall(d,c);
  return res}
function capture(i,c){const p=G.p[i];const core=P[i].c;
  let to=c;if(core!==c&&G.c[core].on&&allied(c,core))to=c; // regions are kept by whoever takes them; gifts go through the World screen
  p.o=to;p.u={inf:0,arm:0,drn:0};p.m={inf:0,arm:0,drn:0};p.q=[];p.fort=Math.max(0,p.fort-1);if(p.civ&&rnd()<.35)p.civ--;}
const vp=i=>P[i].cap?4:P[i].t==='u'?2:1;
function checkFall(d,by){
  const own=owned(d);if(!G.c[d].on)return;
  const total=P.reduce((s,p,i)=>s+(p.c===d?vp(i):0),0),have=own.reduce((s,i)=>s+vp(i),0);
  if(own.length&&have>=total*.35)return;
  const foes=enemies(d);for(const i of own){const near=P[i].a.map(j=>G.p[j].o).find(o=>foes.includes(o))||by;const p=G.p[i];p.o=near;p.u={inf:0,arm:0,drn:0};p.m={inf:0,arm:0,drn:0};p.q=[]}
  G.c[d].on=0;for(const k in G.wars)if(k.split('|').includes(d))delete G.wars[k];for(const k in G.just)if(k.split('>').includes(d))delete G.just[k];
  G.tension=clamp(G.tension+6,0,100);say(`${name(d)} has fallen to ${name(by)}.`,'fall',[d,by]);
  if(d===G.me)G.over={win:false,text:`${name(d)} has fallen.`}}
function reach(c,from,steps=4){ // friendly land you can redeploy across in one turn, plus enemy regions next door
  const move={},atk=[];let f=[from];const seen={[from]:1};
  for(let s=0;s<steps;s++){const nx=[];for(const i of f)for(const j of P[i].a)if(!seen[j]&&friendly(c,j)){seen[j]=1;move[j]=s+1;nx.push(j)}f=nx}
  for(const j of P[from].a)if(atWar(c,G.p[j].o))atk.push(j);
  return {move,atk}}
const ready=(p)=>({inf:p.u.inf-p.m.inf,arm:p.u.arm-p.m.arm,drn:p.u.drn-p.m.drn});
function redeploy(from,to,units){const a=G.p[from],b=G.p[to];for(const u of UT){a.u[u]-=units[u];b.u[u]+=units[u];b.m[u]+=units[u]}}

// ---- The AI
function ai(c){
  const n=G.c[c],inc=income(c),own=owned(c),foes=enemies(c);if(!own.length)return;
  if(!n.res){const ks=Object.keys(TECHS).filter(k=>n.tech[k]<5);if(ks.length)research(c,pick(ks))}
  if(!n.foc){const fs=Object.keys(FOCUS).filter(f=>focusOK(c,f));if(fs.length)setFocus(c,pick(fs))}
  // money
  let guard=6;while(n.ind>=90&&guard--){const wantMil=foes.length||G.tension>35||n.amb;const room=own.filter(i=>G.p[i].civ+G.p[i].mil<9&&G.p[i].q.length<2);
    const edge=own.filter(i=>P[i].a.some(j=>{const o=G.p[j].o;return o!==c&&!allied(c,o)}));
    if(edge.length&&rnd()<.25&&build(c,pick(edge),'fort'))continue;if(!room.length)break;if(!build(c,pick(room),wantMil&&inc.net<inc.civ*1.2||rnd()<.3?'mil':'civ'))break}
  // threat map: distance to the nearest place that matters
  const front={};let hot=[];
  for(const i of own){let v=0;for(const j of P[i].a){const o=G.p[j].o;if(o===c)continue;if(atWar(c,o))v+=6+cnt(G.p[j])*1.2;else if(G.just[o+'>'+c]!==undefined||G.just[c+'>'+o]!==undefined)v+=4+cnt(G.p[j])*.8;else if(!allied(c,o))v+=1+Math.min(3,cnt(G.p[j])*.15)}
    if(P[i].cap)v+=1.5;front[i]=v;if(v>1.5)hot.push(i)}
  // recruits
  const cap=(foes.length?1:.75)*(inc.arms/.42)+3;let k=sum(inc.div);guard=14;
  const base=hot.length?hot.sort((a,b)=>front[b]/(1+cnt(G.p[b]))-front[a]/(1+cnt(G.p[a]))):own;
  while(k<cap&&guard--){const u=rnd()<.52?'inf':rnd()<.55?'arm':'drn';if(!train(c,base[guard%Math.min(3,base.length)],u))break;k++}
  if(foes.length){
    // attacks, best chance first
    for(let round=0;round<own.length+4;round++){
      let best=null;for(const i of owned(c)){const r=ready(G.p[i]);if(!sum(r))continue;
        const danger=P[i].a.reduce((s,j)=>s+(atWar(c,G.p[j].o)?cnt(G.p[j]):0),0);const keep=danger>0?Math.min(r.inf,Math.ceil(r.inf*.25)):0;const un={...r,inf:r.inf-keep};if(!sum(un))continue;
        for(const j of P[i].a)if(atWar(c,G.p[j].o)){const o=odds(c,i,j,un);const v=o.r*(1+vp(j)*.05+(P[j].c===c?.25:0));if(o.r>1.2&&(!best||v>best.v))best={v,i,j,un}}}
      if(!best)break;const d=G.p[best.j].o;const res=attack(c,best.i,best.j,best.un);note(res);if(!G.c[c].on)return;if(!G.c[d].on&&!enemies(c).length)break}
  }
  shuffle(c,front);
  politics(c)}
function note(r){if(r.d===G.me||r.c===G.me){say(r.d===G.me?(r.win?`${name(r.c)} takes ${P[r.to].n}. You lost ${r.ld}, they lost ${r.la}.`:`${P[r.to].n} holds against ${name(r.c)}. You lost ${r.ld}, they lost ${r.la}.`):(r.win?`You take ${P[r.to].n}. You lost ${r.la}, they lost ${r.ld}.`:`The attack on ${P[r.to].n} fails. You lost ${r.la}, they lost ${r.ld}.`),r.win===(r.c===G.me)?'good':'bad',[r.c,r.d])}
  else if(r.win&&P[r.to].cap&&P[r.to].c===r.d&&G.c[r.d].on)say(`${name(r.c)} takes ${P[r.to].n}.`,'war',[r.c,r.d])}
function shuffle(c,front){ // send idle divisions where the need per defender is highest
  for(const i of owned(c)){const p=G.p[i];let guard=30;
    while(guard--){const r=ready(p);if(!sum(r))break;const u=UT.reduce((a,b)=>r[a]>=r[b]?a:b);const need=q=>((q===i?front[i]:front[q])||0)/(1+cnt(G.p[q])-(q===i?1:0));
      const m=reach(c,i).move;let b=i,bv=need(i)*1.15+.01;for(const j in m)if(G.p[j].o===c&&need(+j)>bv){b=+j;bv=need(b)}
      if(b===i){ // nothing at home: help an ally under attack
        if(!enemies(c).length||(front[i]||0)>4||cnt(p)<3)break;const h=Object.keys(m).find(j=>G.p[j].o!==c&&P[j].a.some(q=>atWar(c,G.p[q].o)));if(h===undefined||rnd()<.6)break;b=+h}
      const un={inf:0,arm:0,drn:0};un[u]=1;redeploy(i,b,un)}}}
function politics(c){
  const n=G.c[c],foes=enemies(c);
  for(const e of foes)if(e!==G.me&&rnd()<.25&&peaceOdds(c,e)>.3&&peaceOdds(e,c)>.25&&rnd()<peaceOdds(c,e)){makePeace(c,e)}
  if(foes.includes(G.me)&&rnd()<.3&&peaceOdds(G.me,c)>.45&&!G.offer)G.offer=c;
  if(foes.length>1&&n.pp>45&&n.bloc&&rnd()<.15){n.pp-=20;callAllies(c)}
  if(!n.bloc&&n.pp>60&&(G.tension>25||foes.length)&&rnd()<.12){const t=alive().filter(o=>o!==c&&o!==G.me&&touch(c,o)&&inviteOdds(c,o)>.2);if(t.length)invite(c,pick(t))}
  // a power that has swallowed a lot of land scares its neighbours into acting
  if(foes.length)return;
  const ready=alive().filter(o=>G.just[c+'>'+o]!==undefined);
  for(const o of ready){if(!canDeclare(c,o)){if(sidePower(o)<power(c)*1.1||rnd()<.1)declareWar(c,o);else if(rnd()<.3)delete G.just[c+'>'+o];return}}
  if(ready.length||G.t<4||n.pp<25)return;
  if(rnd()>(n.amb*.16+(G.tension>40?.02:0)))return;
  const mine=power(c),t=alive().filter(o=>o!==c&&!allied(c,o)&&touch(c,o)&&(G.truce[wk(c,o)]||0)<=G.t&&sidePower(o)<mine*.8).sort((a,b)=>sidePower(a)-sidePower(b));
  if(t.length)justify(c,rnd()<.6?t[0]:pick(t))}

// ---- One turn = one month. The player acts first, then everyone else, then the bills are paid.
function endTurn(){
  if(G.over&&!G.c[G.me].on)return;G.offer=null;
  const order=alive().filter(c=>c!==G.me).sort(()=>rnd()-.5);for(const c of order)if(G.c[c].on)ai(c);
  G.t++;
  for(const c of alive()){const n=G.c[c],x=income(c);
    n.ind+=x.ind;n.arms+=x.net;n.man+=x.man;n.pp=Math.min(200,n.pp+x.pp);n.ind=Math.min(n.ind,900);n.arms=clamp(n.arms,-60,900);n.man=Math.min(n.man,n.pop/1.5+4);
    if(n.res&&--n.res.l<=0){n.tech[n.res.k]++;if(c===G.me)say(`Research done: ${TECHS[n.res.k][0]} level ${n.tech[n.res.k]}.`,'good',[c]);n.res=null}
    if(n.foc&&--n.foc.l<=0){const f=n.foc.f;n.foc=null;finishFocus(c,f)}}
  for(let i=0;i<N;i++){const p=G.p[i];p.m={inf:0,arm:0,drn:0};p.q=p.q.filter(q=>{if(--q.l>0)return true;if(q.k==='fort')p.fort=Math.min(4,p.fort+1);else p[q.k]++;if(p.o===G.me)say(`${BUILDS[q.k].n} finished in ${P[i].n}.`,'good',[p.o]);return false})}
  world();
  const mine=owned(G.me).length;
  if(!G.over){if(mine>=WIN)G.over={win:true,text:`${name(G.me)} dominates Europe with ${mine} regions.`};}
}
function world(){
  G.tension=clamp(G.tension-(Object.keys(G.wars).length?0:.4),0,100);
  if(G.t>=6)for(const b of ['NATO','CSTO']){const m=alive().filter(c=>G.c[c].bloc===b);if(m.length<2)continue;
    const key=b==='NATO'?'cohesion':'coh2';G[key]=clamp((G[key]??100)-R(.5,2.6)+(m.some(c=>enemies(c).length>0)?1.2:0),0,100);
    if(G[key]<70&&rnd()<(70-G[key])/90){const x=pick(m.filter(c=>c!==G.me));if(x&&!enemies(x).length)leaveBloc(x)}
    if(b==='NATO'&&G.t===6)say('Allies argue over money and command. Alliances are no longer a sure thing.','dip')}
}
const save=()=>JSON.stringify(G),load=s=>{const g=JSON.parse(s);if(!g||g.v!==1||!g.p||g.p.length!==N||!g.c||!NATIONS[g.me])throw Error('bad save');G=g;return G};
if(typeof module!=='undefined')module.exports={newGame,endTurn,owned,alive,name,save,load,enemies,get G(){return G},dateOf,cnt,income,power,setRnd:f=>rnd=f};
