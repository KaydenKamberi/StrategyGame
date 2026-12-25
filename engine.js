// Fault Lines: rules and AI. No drawing code here, so it can be tested on its own (tools/simulate.js).
let G=null,rnd=Math.random,SV=0; // SV changes whenever supply lines might have moved
const P=MAP.p,N=P.length;
const R=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(rnd()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const name=c=>NATIONS[c]?NATIONS[c][0]:c,alive=()=>Object.keys(G.c).filter(c=>G.c[c].on);
const owned=c=>{const o=[];for(let i=0;i<N;i++)if(G.p[i].o===c)o.push(i);return o};
const U0=()=>({inf:0,arm:0,drn:0}),sum=u=>u.inf+u.arm+u.drn,cnt=p=>sum(p.u);
const dateOf=t=>new Date(START_YEAR,t,1).toLocaleDateString('en-US',{month:'short',year:'numeric'});

function newGame(me,opts={}){
  G={v:2,t:0,me,mode:opts.mode||'real',log:[],wars:{},just:{},truce:{},cohesion:100,tension:5,over:null,p:[],c:{},cap:{}};
  for(const p of P)G.p.push({o:p.c,civ:0,mil:0,fort:0,u:U0(),m:U0(),q:[]});
  for(const c in NATIONS){
    const [,,pop,civ,mil,div,bloc,tr]=NATIONS[c],own=owned(c),cap=own.find(i=>P[i].cap);
    G.cap[c]=cap;
    G.c[c]={on:1,pp:30,ind:60,arms:40+mil*15,man:Math.round(pop/4+2),pop,tr,bloc:G.mode==='free'?'':bloc,tech:{inf:0,arm:0,drn:0,ind:0,log:0},res:null,foc:null,done:{},amb:0,stab:Math.round(R(56,72)),sup:Math.round(R(38,55))};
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
  fill();say(`${dateOf(0)}. You lead ${name(me)}.`,'info');return G;
}
function fill(){ // adds whatever a game or an older save is missing
  const d=(o,k,v)=>{if(o[k]===undefined)o[k]=v};
  d(G,'b',[]);d(G,'bn',1);d(G,'plans',[]);d(G,'ev',[]);d(G,'later',[]);d(G,'past',{});d(G,'lastEv',0);d(G,'op',{});d(G,'spy',{agents:2,net:{},on:{}});d(G,'sanc',{});d(G,'cd',{});
  for(const c in G.c){const n=G.c[c];d(n,'stab',62);d(n,'sup',45);d(n,'oil',20);d(n,'steel',12);d(n,'chips',8);d(n,'law',1);d(n,'wear',0);
    if(!n.mod){n.mod={};for(const f in n.done)if(FOCUS[f]&&FOCUS[f].x.mod)for(const k in FOCUS[f].x.mod)n.mod[k]=(n.mod[k]||0)+FOCUS[f].x.mod[k]}}
  for(const p of G.p){d(p,'dep',0);d(p,'k',U0())}
  G.v=2;SV++}
function say(text,kind='info',who=[]){G.log.push({t:G.t,text,kind,who});if(G.log.length>160)G.log.shift()}

// ---- Effects shared by focuses, events and decisions
const FXN={ind:'industry',arms:'arms',pp:'political power',man:'manpower (10k)',oil:'oil',steel:'steel',chips:'chips',stab:'stability',sup:'war support',civ:'civilian factories',mil:'arms factories',inf:'infantry',arm:'armor',drn:'drones',agents:'spies',tens:'world tension',opall:'opinion everywhere',opnear:'opinion with neighbours',fortall:'fort level on every border'};
const MODN={ind:'industry',arms:'arms output',man:'manpower',all:'combat strength',att:'attack',def:'defence',inf:'infantry strength',arm:'armor strength',drn:'drone strength',fuel:'oil saved',supply:'supply'};
function tell(x){const o=[],s=v=>(v>0?'+':'−')+Math.abs(v);for(const k in x)if(FXN[k])o.push(`${s(x[k])} ${FXN[k]}`);else if(k==='mod')for(const m in x.mod)o.push(`${s(Math.round(x.mod[m]*100))}% ${MODN[m]}`);else if(k==='tech')for(const m in x.tech)o.push(`${s(x.tech[m])} ${TECHS[m][0].toLowerCase()} tech`);else if(k==='op')for(const c in x.op)o.push(`${s(x.op[c])} opinion with ${name(c)}`);return o.join(', ')}
const opin=(c,v)=>{G.op[c]=clamp((G.op[c]||0)+v,-100,100)};
function lossesAtHome(c,k,u){ // take divisions from the biggest stacks
  while(k-->0){const i=owned(c).filter(i=>G.p[i].u[u]>0).sort((a,b)=>G.p[b].u[u]-G.p[a].u[u])[0];if(i===undefined)return;const p=G.p[i];p.u[u]--;p.m[u]=Math.min(p.m[u],p.u[u]);p.k[u]=Math.min(p.k[u],p.u[u])}}
function give(c,x){const n=G.c[c],cap=home(c);if(cap===undefined)return;const g=G.p[cap];
  for(const k in x){const v=x[k];
    if(k==='stab'||k==='sup')n[k]=clamp(n[k]+v,0,100);else if(k==='pp')n.pp=clamp(n.pp+v,0,250);else if(k in {ind:1,arms:1,man:1,oil:1,steel:1,chips:1})n[k]=Math.max(k==='arms'?-60:0,n[k]+v);
    else if(k==='civ'||k==='mil')for(let q=0;q<Math.abs(v);q++){const o=owned(c).filter(i=>v>0?G.p[i].civ+G.p[i].mil<11:G.p[i][k]>0);if(!o.length)break;G.p[v>0?(o.includes(cap)&&q%2===0?cap:pick(o)):pick(o)][k]+=Math.sign(v)}
    else if(UNITS[k]){if(v>0){g.u[k]+=v;g.m[k]+=v}else lossesAtHome(c,-v,k)}
    else if(k==='tens')G.tension=clamp(G.tension+v,0,100);else if(k==='mod')for(const m in v)n.mod[m]=(n.mod[m]||0)+v[m];
    else if(k==='tech')for(const m in v)n.tech[m]=clamp(n.tech[m]+v[m],0,5);
    else if(k==='fortall'){for(const i of owned(c))if(P[i].a.some(j=>G.p[j].o!==c))G.p[i].fort=Math.min(4,G.p[i].fort+v)}
    else if(c===G.me){if(k==='agents')G.spy.agents+=v;else if(k==='op')for(const o in v)opin(o,v[o]);else if(k==='opall')for(const o of alive())opin(o,v);else if(k==='opnear')for(const o of alive())if(touch(c,o))opin(o,v)}}}

// ---- Relations
const wk=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const atWar=(a,b)=>!!G.wars[wk(a,b)];
const allied=(a,b)=>a!==b&&!!G.c[a].bloc&&G.c[a].bloc===G.c[b].bloc;
const enemies=c=>alive().filter(o=>o!==c&&atWar(c,o));
const allies=c=>alive().filter(o=>allied(c,o));
const friendly=(c,i)=>G.p[i].o===c||allied(c,G.p[i].o);
function power(c){let s=0,m=0;for(let i=0;i<N;i++){const p=G.p[i];if(p.o!==c)continue;m+=p.mil;for(const u of UT)if(p.u[u])s+=p.u[u]*(UNITS[u].a+UNITS[u].d)*quality(c,u)/8}return s+m*1.5}
const sidePower=c=>power(c)+allies(c).reduce((a,o)=>a+power(o)*(touch(c,o)?.8:.4),0);
function touch(a,b){for(let i=0;i<N;i++)if(G.p[i].o===a&&P[i].a.some(j=>G.p[j].o===b))return true;return false}
function startWar(a,b){G.wars[wk(a,b)]={s:G.t,l:G.t,a};delete G.just[a+'>'+b];delete G.just[b+'>'+a]}
function canDeclare(a,b){
  if(a===b||!G.c[b].on)return 'gone';if(atWar(a,b))return 'You are already at war';if(allied(a,b))return 'Leave your alliance first';
  if((G.truce[wk(a,b)]||0)>G.t)return `Truce until ${dateOf(G.truce[wk(a,b)])}`;
  const j=G.just[a+'>'+b];if(j===undefined&&!G.c[a].done.d4)return 'Justify the war first';if(j>G.t)return `Ready in ${j-G.t} turn${j-G.t>1?'s':''}`;return ''}
function justify(a,b){const c=G.c[a];if(c.pp<25)return false;c.pp-=25;G.just[a+'>'+b]=G.t+3;G.tension=clamp(G.tension+2,0,100);if(a===G.me)opin(b,-30);if(b===G.me)say(`${name(a)} is building a case for war against you.`,'war',[a,b]);return true}
function declareWar(a,b){
  startWar(a,b);say(`${name(a)} declares war on ${name(b)}.`,'war',[a,b]);G.tension=clamp(G.tension+8,0,100);
  G.c[b].sup=clamp(G.c[b].sup+22,0,100);G.c[a].stab=clamp(G.c[a].stab-(G.c[a].sup<50?6:2),0,100);if(a===G.me)for(const o of alive())opin(o,-8);
  const j=[];for(const m of allies(b))if(!atWar(a,m)&&!allied(a,m)){startWar(a,m);j.push(m);G.c[m].sup=clamp(G.c[m].sup+10,0,100)}
  if(j.length)say(j.length>4?`${G.c[b].bloc} answers the call: ${j.length} countries join ${name(b)}.`:`${j.map(name).join(', ')} join${j.length>1?'':'s'} ${name(b)}.`,'war',[a,...j]);
}
function callAllies(c){ // ask allies into the caller's wars
  let j=[];for(const e of enemies(c))for(const m of allies(c))if(!atWar(m,e)&&!allied(m,e)&&m!==G.me&&rnd()<.45+(c===G.me?(G.op[m]||0)/300:0)){startWar(m,e);j.push(m)}
  if(j.length)say(`${[...new Set(j)].map(name).join(', ')} answer${j.length>1?'':'s'} ${name(c)}'s call.`,'war',[c,...j]);return j.length}
function makePeace(a,b){delete G.wars[wk(a,b)];G.truce[wk(a,b)]=G.t+12;say(`${name(a)} and ${name(b)} sign a peace.`,'peace',[a,b]);cleanBattles()}
function peaceOdds(a,b){ // would b accept peace offered by a?
  const w=G.wars[wk(a,b)];if(!w)return 0;const r=sidePower(b)/Math.max(1,sidePower(a)),stall=G.t-w.l;return clamp(.15+stall*.05-(r-1)*.35-(G.t-w.s<3?.4:0)+(45-G.c[b].sup)/110,0,.95)}
function offerPeace(a,b){if(rnd()<peaceOdds(a,b)){makePeace(a,b);return true}return false}
function leaveBloc(c){const b=G.c[c].bloc;if(!b)return;G.c[c].bloc='';SV++;say(`${name(c)} leaves ${b}.`,'dip',[c]);const left=alive().filter(o=>G.c[o].bloc===b);if(left.length===1)G.c[left[0]].bloc=''}
function inviteOdds(a,b){if(!G.c[b].on||G.c[b].bloc||atWar(a,b))return 0;if(enemies(b).some(e=>allied(a,e)))return 0;const r=power(a)/Math.max(1,power(b)),danger=enemies(b).length?.3:0;return clamp(.12+Math.log2(Math.max(r,.3))*.12+G.tension/250+danger+(touch(a,b)?.08:-.08)+(a===G.me?(G.op[b]||0)/160:0),0,.92)}
function invite(a,b){G.c[a].pp-=30;if(rnd()>=inviteOdds(a,b))return false;joinBloc(a,b);return true}
function joinBloc(a,b){if(!G.c[a].bloc)G.c[a].bloc=name(a)+' Pact';G.c[b].bloc=G.c[a].bloc;SV++;for(const m of allies(b))if(atWar(m,b))makePeace(m,b);say(`${name(b)} joins ${G.c[a].bloc}.`,'dip',[a,b])}

// ---- Economy
const eff=(c,i)=>P[i].c===c?1:clamp(.4+(G.t-(G.p[i].tk??G.t-10))*.025,.4,.9); // conquered regions start at 40% output and settle in over about 20 turns
const sancOn=c=>{let k=0;for(const s in G.sanc){const [a,b]=s.split('>');if(b===c&&G.c[a].on)k+=a===G.me?1.5:.5}return k};
function income(c){
  const n=G.c[c],t=n.tr,M=n.mod,law=LAWS[n.law],sc=Math.min(6,sancOn(c));let civ=0,mil=0,div=U0(),r={oil:0,steel:0,chips:0},land=0;
  for(let i=0;i<N;i++){const p=G.p[i];if(p.o!==c)continue;const e=eff(c,i);civ+=p.civ*e;mil+=p.mil*e;for(const u of UT)div[u]+=p.u[u];if(P[i].c!==c)land++;const z=RES[P[i].n];if(z)for(const k in z)r[k]+=z[k]*e}
  const out=(.7+.0046*n.stab)*(1-sc*.035);
  const ind=(4+civ*3)*(1+n.tech.ind*.1+(M.ind||0))*(t==='industry'?1.15:1)*(law.ind||1)*out;
  const arms=mil*4*(1+n.tech.ind*.05+(M.arms||0))*out*(n.steel<=0?.6:1);
  const up=UT.reduce((s,u)=>s+div[u]*UNITS[u].up,0)*(1-n.tech.log*.1);
  const man=(.12+n.pop/75+land*.04)*(t==='mass'?1.3:1)*(1+(M.man||0))*law.man;
  const base=(.5+civ*.07)*(1-sc*.13);
  const res={oil:r.oil+base-UT.reduce((s,u)=>s+div[u]*UNITS[u].oil,0)*(1-(M.fuel||0)),steel:r.steel+base-mil*.35,chips:r.chips+base*.6};
  return {ind,arms,up,net:arms-up,man,pp:3+(t===''?1:0)+(n.stab>75?1:n.stab<35?-1:0),civ,mil,div,out,res}}
const price=c=>Math.round((22+G.tension*.25)*(1+Math.min(6,sancOn(c))*.2));
function buy(c,k){const n=G.c[c],v=price(c);if(n.ind<v)return false;n.ind-=v;n[k]+=10;return true}
function build(c,i,k){const n=G.c[c],b=BUILDS[k],p=G.p[i];if(p.o!==c||n.ind<b.cost||p.q.length>=3)return false;if(k==='fort'&&p.fort+p.q.filter(q=>q.k==='fort').length>=4)return false;if(k==='dep'&&(p.dep||p.q.some(q=>q.k==='dep')))return false;
  if((k==='civ'||k==='mil')&&p.civ+p.mil+p.q.filter(q=>q.k==='civ'||q.k==='mil').length>=10)return false;n.ind-=b.cost;p.q.push({k,l:b.t});return true}
const canTrain=(c,u)=>{const n=G.c[c],x=UNITS[u];return n.arms>=x.arms&&n.man>=x.man&&n.steel>=(x.steel||0)&&n.chips>=(x.chips||0)};
function train(c,i,u){const n=G.c[c],x=UNITS[u],p=G.p[i];if(p.o!==c||!canTrain(c,u))return false;n.arms-=x.arms;n.man-=x.man;n.steel-=x.steel||0;n.chips-=x.chips||0;p.u[u]++;p.m[u]++;return true}
const techTime=l=>5+l;
function research(c,k){const n=G.c[c];if(n.res||n.tech[k]>=5)return false;n.res={k,l:techTime(n.tech[k])};return true}
const focusList=c=>Object.keys(FOCUS).filter(f=>!FOCUS[f].who||FOCUS[f].who===c);
const locked=(c,f)=>{const n=G.c[c],e=FOCUS[f].ex;if(e&&(n.done[e]||n.foc&&n.foc.f===e))return true;return !!FOCUS[f].r&&!n.done[FOCUS[f].r]&&locked(c,FOCUS[f].r)};
const focusOK=(c,f)=>{const n=G.c[c],x=FOCUS[f];return !n.done[f]&&(!x.who||x.who===c)&&!locked(c,f)&&(!x.r||n.done[x.r])};
function setFocus(c,f){const n=G.c[c];if(n.foc||!focusOK(c,f))return false;n.foc={f,l:FOCUS[f].t};return true}
function finishFocus(c,f){const n=G.c[c],x=FOCUS[f];n.done[f]=1;give(c,x.x);
  if(x.f==='navy')n.tr='navy';
  if(x.f==='nato'){const m=alive().find(o=>o!==c&&G.c[o].bloc==='NATO');if(m&&!enemies(c).some(e=>G.c[e].bloc==='NATO')){leaveBloc(c);joinBloc(m,c)}}
  if(x.f==='pact'&&!enemies(c).length){leaveBloc(c);const w=alive().filter(o=>o!==c&&touch(c,o)&&NATIONS[o][2]<45&&(c!==G.me||(G.op[o]||0)>0)&&!enemies(o).length).slice(0,4);for(const o of w)if(rnd()<.6){leaveBloc(o);joinBloc(c,o)}}
  if(c===G.me)say(`National focus done: ${x.n}.`,'good',[c])}
function home(c){if(G.p[G.cap[c]].o===c)return G.cap[c];const o=owned(c);return o.sort((a,b)=>(G.p[b].civ+cnt(G.p[b]))-(G.p[a].civ+cnt(G.p[a])))[0]}

// ---- Politics at home
function setLaw(c,l){const n=G.c[c];if(n.pp<30||n.sup<LAWS[l].need||n.law===l)return false;n.pp-=30;n.law=l;return true}
function unhappy(c){ // what is pulling stability down or up right now, for the Nation screen
  const n=G.c[c],o=[['Base',60]],l=owned(c).filter(i=>P[i].c!==c).length;const a=(t,v)=>{v=Math.round(v);if(v)o.push([t,v])};
  a('Draft law',LAWS[n.law].stab);a('War weariness',-n.wear);a('Occupied land',-Math.min(18,l*1.1));a('Sanctions',-Math.min(14,sancOn(c)*2.5));if(n.oil<=0)a('Fuel shortage',-6);if(G.p[G.cap[c]].o!==c)a('Capital lost',-15);return o}
function politicsTurn(c){const n=G.c[c],war=enemies(c),goal=unhappy(c).reduce((s,x)=>s+x[1],0);n.stab=clamp(n.stab+clamp((goal-n.stab)*.08,-3,2),0,100);
  const def=war.some(e=>(G.wars[wk(c,e)].a||e)!==c);n.sup=clamp(n.sup+((war.length?(def?66:46):42)-n.wear*1.1-n.sup)*.06,0,100);n.wear=Math.max(0,n.wear-(war.length?.25:1.4));
  if(c===G.me)return;
  if(n.stab<22&&rnd()<.07)coup(c);else if(n.stab<34&&rnd()<.08){give(c,{ind:-30,stab:3});if(touch(c,G.me))say(`Protests spread across ${name(c)}.`,'info',[c])}
  if(rnd()<.03)n.stab=clamp(n.stab+R(-9,7),0,100)}
function coup(c,by){const n=G.c[c];for(const e of enemies(c))if(by===e||rnd()<.6)makePeace(c,e);for(const u of UT)lossesAtHome(c,Math.floor(income(c).div[u]*.2),u);if(n.bloc)leaveBloc(c);
  n.stab=52;n.sup=38;n.wear=0;n.law=1;n.amb=rnd()<.3?R(.5,1):0;G.tension=clamp(G.tension+4,0,100);say(`Coup in ${name(c)}. A new government takes over.`,'dip',by?[c,by]:[c]);if(by===G.me){G.op[c]=60;if(rnd()<.6&&!enemies(c).some(e=>allied(by,e)))joinBloc(by,c)}}

// ---- Supply: runs out from your cities and depots, and fades with distance
const SUPC={};
function supplyMap(c){const s=SUPC[c];if(s&&s.v===SV&&s.g===G)return s.m;const m=new Array(N).fill(99),n=G.c[c],Q=[];
  for(let i=0;i<N;i++){const p=G.p[i];if(p.o===c&&(p.dep||P[i].c===c&&(P[i].cap||P[i].t==='u'))||allied(c,p.o)&&P[i].cap&&P[i].c===p.o){m[i]=0;Q.push(i)}}
  if(!Q.length){const h=home(c);if(h!==undefined){m[h]=0;Q.push(h)}}
  while(Q.length){const i=Q.shift();for(const j of P[i].a)if(friendly(c,j)){const w=m[i]+(isSea(i,j)&&n.tr!=='navy'?2:P[j].c===G.p[j].o?1:1.35);if(w<m[j]-.001){m[j]=w;Q.push(j)}}}
  const step=.13*(1-n.tech.log*.1);const v=m.map(x=>x===99?0:clamp(1.2-x*step+(n.mod.supply||0),.3,1));SUPC[c]={v:SV,g:G,m:v};return v}
const stackCap=c=>18+G.c[c].tech.log*2;
const supplyAt=(c,i)=>supplyMap(c)[i]*Math.min(1,stackCap(c)/Math.max(1,cnt(G.p[i])));

// ---- Fighting. Battles last several turns: each turn pushes the bar toward one side.
function quality(c,u){const n=G.c[c],M=n.mod;return (1+n.tech[u]*.12)*(1+(M.all||0)+(M[u]||0))*(n.tr==='elite'?1.08:1)*(n.tr==='drone'&&u==='drn'?1.2:1)*(n.arms<0?.75:1)*(.88+.0025*n.sup)*(u==='arm'&&n.oil<=0?.55:1)}
const width=c=>12+G.c[c].tech.log;
function strength(c,units,key){ // only the best divisions up to the combat width can fight at once
  let l=width(c),s=0;const o=UT.map(u=>[UNITS[u][key]*quality(c,u)*(key==='a'&&u==='arm'&&G.c[c].tr==='armor'?1.15:1),units[u]]).sort((a,b)=>b[0]-a[0]);
  for(const [v,k] of o){const t=Math.min(l,k);s+=v*t;l-=t;s+=v*(k-t)*.15}return s*(1+(G.c[c].mod[key==='a'?'att':'def']||0))}
const SEAS=new Set(MAP.sea.flatMap(([a,b])=>[a*1000+b,b*1000+a]));
const isSea=(i,j)=>SEAS.has(i*1000+j);
const planOf=id=>G.plans.find(p=>p.id===id);
function battleOdds(b){
  const p=G.p[b.to],d=p.o;let A=0,n=0,dr=0,types=new Set();
  for(const t of b.parts){const k=sum(t.u);if(!k)continue;n+=k;dr+=t.u.drn;for(const u of UT)if(t.u[u])types.add(u);
    A+=strength(t.c,t.u,'a')*(.45+.55*supplyAt(t.c,t.from))*(isSea(t.from,b.to)&&G.c[t.c].tr!=='navy'?.7:1)}
  A*=(1+.08*(types.size-1))*(1+.12*(b.parts.length-1))*POST[b.post].a; // mixed forces and attacks from several sides hit harder
  const pl=b.plan&&planOf(b.plan);if(pl)A*=1+pl.prep*.05;
  const cover=(TERRAIN[P[b.to].t][1]-1)+p.fort*.18;
  let D=(strength(d,p.u,'d')*(.45+.55*supplyAt(d,b.to))+1.5)*(1+cover*(1-(n?dr/n:0)*.6));if(P[b.to].c===d&&G.c[d].tr==='home')D*=1.2;
  const r=A/D,push=r<=0?-60:clamp(Math.log2(r)*50,-60,cnt(p)?45:55);return {A,D,r,push,turns:push>2?Math.max(1,Math.ceil((100-(b.prog||0))/push)):0}}
const battleAt=i=>G.b.find(b=>b.to===i);
function rebusy(){for(const p of G.p)p.k=U0();for(const b of G.b)for(const t of b.parts)for(const u of UT)G.p[t.from].k[u]+=t.u[u]}
const ready=p=>({inf:Math.max(0,p.u.inf-p.m.inf-p.k.inf),arm:Math.max(0,p.u.arm-p.m.arm-p.k.arm),drn:Math.max(0,p.u.drn-p.m.drn-p.k.drn)});
const canJoin=(c,b)=>b.parts.every(t=>t.c===c||!atWar(c,t.c));
const trial=(c,from,to,units,post)=>{const b=battleAt(to);return battleOdds({to,post,prog:b?b.prog:0,plan:b&&b.plan,parts:[...(b?b.parts.filter(t=>t.from!==from):[]),{c,from,u:b&&b.parts.some(t=>t.from===from)?addU(b.parts.find(t=>t.from===from).u,units):units}]})};
const addU=(a,b)=>({inf:a.inf+b.inf,arm:a.arm+b.arm,drn:a.drn+b.drn});
function attack(c,from,to,units,post='care',plan=0){
  const d=G.p[to].o;if(!sum(units)||!atWar(c,d))return null;let b=battleAt(to);
  if(b){if(!canJoin(c,b))return null;const t=b.parts.find(t=>t.from===from);if(t)t.u=addU(t.u,units);else b.parts.push({c,from,u:{...units}});if(c===G.me||b.c===c)b.post=post}
  else{b={id:G.bn++,to,c,d,post,plan,prog:0,s:G.t,la:0,ld:0,parts:[{c,from,u:{...units}}]};G.b.push(b);if(d===G.me)say(`${name(c)} attacks ${P[to].n}.`,'bad',[c,d])}
  for(const u of UT)G.p[from].k[u]+=units[u];const w=G.wars[wk(c,d)];if(w)w.l=G.t;return b}
function breakOff(b){G.b=G.b.filter(x=>x!==b);rebusy()}
function lose(units,frac){const out=U0();for(const u of UT){let x=units[u]*frac,k=Math.floor(x);if(rnd()<x-k)k++;out[u]=Math.min(units[u],k)}return out}
function take(p,l){for(const u of UT){p.u[u]=Math.max(0,p.u[u]-l[u]);p.m[u]=Math.min(p.m[u],p.u[u])}}
function hurt(c,k){const n=G.c[c];n.wear=Math.min(45,n.wear+k*7/Math.sqrt(8+n.pop))}
function cleanBattles(){const left={};G.b=G.b.filter(b=>{const d=G.p[b.to].o;if(d!==b.d)return false;b.parts=b.parts.filter(t=>{if(G.p[t.from].o!==t.c||!G.c[t.c].on||!atWar(t.c,d))return false;const f=left[t.from]=left[t.from]||{...G.p[t.from].u};for(const u of UT){t.u[u]=Math.min(t.u[u],f[u]);f[u]-=t.u[u]}return sum(t.u)>0});if(b.parts.length&&!b.parts.some(t=>t.c===b.c))b.c=b.parts[0].c;return b.parts.length>0});rebusy()}
function resolveBattles(){cleanBattles();
  for(const b of [...G.b]){if(!G.b.includes(b)||G.p[b.to].o!==b.d||!b.parts.length)continue;
    const p=G.p[b.to],o=battleOdds(b),r=o.r*R(.85,1.15),ps=POST[b.post],mine=b.d===G.me||b.parts.some(t=>t.c===G.me);
    const had=cnt(p);b.prog=clamp(b.prog+clamp(Math.log2(Math.max(r,.05))*50,-60,had?45:55),-100,100);
    for(const t of b.parts){const l=lose(t.u,clamp(.085/Math.max(r,.4),.015,.2)*ps.l);for(const u of UT)t.u[u]-=l[u];take(G.p[t.from],l);b.la+=sum(l);hurt(t.c,sum(l));G.c[t.c].oil=Math.max(0,G.c[t.c].oil-t.u.arm*.2)}
    const l=lose(p.u,clamp(.085*r,.015,.2));take(p,l);b.ld+=sum(l);hurt(b.d,sum(l));
    if(b.prog>=100)winBattle(b,mine);
    else if(b.prog<=ps.q||!b.parts.some(t=>sum(t.u))||(b.c!==G.me&&b.prog<-20&&o.r<.9)){const x=U0();for(const t of b.parts){const l=lose(t.u,.08);take(G.p[t.from],l);b.la+=sum(l)}G.b=G.b.filter(q=>q!==b);
      G.c[b.d].sup=clamp(G.c[b.d].sup+2,0,100);if(mine)say(b.d===G.me?`${P[b.to].n} holds. ${name(b.c)} gives up the attack after losing ${b.la}. You lost ${b.ld}.`:`The attack on ${P[b.to].n} fails. You lost ${b.la}, they lost ${b.ld}.`,b.d===G.me?'good':'bad',[b.c,b.d])}
    cleanBattles()}}
function winBattle(b,mine){const d=b.d,p=G.p[b.to],c=b.c;
  const back=P[b.to].a.filter(j=>G.p[j].o===d&&!b.parts.some(t=>t.from===j)).sort((x,y)=>cnt(G.p[y])-cnt(G.p[x]))[0]??P[b.to].a.find(j=>allied(d,G.p[j].o));let trapped=0;
  if(back!==undefined)for(const u of UT){G.p[back].u[u]+=p.u[u];G.p[back].m[u]+=p.u[u]}else{trapped=cnt(p);b.ld+=trapped;hurt(d,trapped)}
  capture(b.to,c);G.b=G.b.filter(x=>x!==b);
  for(const t of b.parts){if(t.c!==c)continue;const f=G.p[t.from];for(const u of UT){const k=Math.min(f.u[u],Math.ceil(t.u[u]*(P[t.from].a.some(j=>j!==b.to&&atWar(c,G.p[j].o)&&cnt(G.p[j]))?.45:.7)));f.u[u]-=k;f.m[u]=Math.min(f.m[u],f.u[u]);p.u[u]+=k;p.m[u]+=k}}
  const w=G.wars[wk(c,d)];if(w)w.l=G.t;const pl=b.plan&&planOf(b.plan);if(pl&&!pl.line.includes(b.to))pl.line.push(b.to);
  if(c===G.me)G.c[c].sup=clamp(G.c[c].sup+(P[b.to].cap?8:1.5),0,100);
  const tr=trapped?` ${trapped} division${trapped>1?'s were':' was'} surrounded and destroyed.`:'';
  if(mine)say(d===G.me?`${name(c)} takes ${P[b.to].n}. You lost ${b.ld}, they lost ${b.la}.${tr}`:c===G.me?`You take ${P[b.to].n}. You lost ${b.la}, they lost ${b.ld}.${tr}`:`${name(c)} takes ${P[b.to].n} with your help.`,d===G.me?'bad':'good',[c,d]);
  else if(P[b.to].cap&&P[b.to].c===d)say(`${name(c)} takes ${P[b.to].n}.`,'war',[c,d]);
  checkFall(d,c)}
function capture(i,c){const p=G.p[i];p.tk=G.t;p.o=c;p.u=U0();p.m=U0();p.k=U0();p.q=[];p.fort=Math.max(0,p.fort-1);if(rnd()<.6)p.dep=0;if(p.civ&&rnd()<.35)p.civ--;SV++}
const vp=i=>P[i].cap?4:P[i].t==='u'?2:1;
function checkFall(d,by){
  const own=owned(d);if(!G.c[d].on)return;
  let total=0;for(let i=0;i<N;i++)if(P[i].c===d)total+=vp(i);const have=own.reduce((s,i)=>s+vp(i),0);
  if(own.length&&have>=total*.35)return;
  const foes=enemies(d);for(const i of own){const near=P[i].a.map(j=>G.p[j].o).find(o=>foes.includes(o))||by;const p=G.p[i];p.o=near;p.tk=G.t;p.u=U0();p.m=U0();p.k=U0();p.q=[]}
  G.c[d].on=0;SV++;for(const k in G.wars)if(k.split('|').includes(d))delete G.wars[k];for(const o of ['just','sanc'])for(const k in G[o])if(k.split('>').includes(d))delete G[o][k];
  G.tension=clamp(G.tension+6,0,100);say(`${name(d)} has fallen to ${name(by)}.`,'fall',[d,by]);cleanBattles();
  if(d===G.me)G.over={win:false,text:`${name(d)} has fallen.`}}
function reach(c,from,steps=4){ // friendly land you can redeploy across in one turn, plus enemy regions next door
  const move={},atk=[];let f=[from];const seen={[from]:1};
  for(let s=0;s<steps;s++){const nx=[];for(const i of f)for(const j of P[i].a)if(!seen[j]&&friendly(c,j)){seen[j]=1;move[j]=s+1;nx.push(j)}f=nx}
  for(const j of P[from].a)if(atWar(c,G.p[j].o))atk.push(j);
  return {move,atk}}
function redeploy(from,to,units){const a=G.p[from],b=G.p[to];for(const u of UT){a.u[u]-=units[u];b.u[u]+=units[u];b.m[u]+=units[u]}}
function sendReserves(i){ // everything free next door goes into the battle at region i, on your side
  const b=battleAt(i),me=G.me;if(!b)return 0;let k=0;for(const j of P[i].a)if(G.p[j].o===me){const r=ready(G.p[j]);if(!sum(r))continue;k+=sum(r);if(b.d===me)redeploy(j,i,r);else attack(me,j,i,r,b.post,b.plan)}return k}
function fallBack(i){const p=G.p[i],b=battleAt(i);if(!b||p.o!==G.me)return false;const to=P[i].a.filter(j=>G.p[j].o===G.me).sort((x,y)=>supplyAt(G.me,y)-supplyAt(G.me,x))[0];if(to===undefined)return false;const u={...p.u};redeploy(i,to,u);const by=b.c;b.prog=100;winBattle(b,true);return by}

// ---- Battle plans: a line of regions, a target and a stance. They run themselves each turn.
function newPlan(line,goal){const p={id:G.bn++,line,goal,post:'care',hold:goal<0,want:Math.max(4,Math.round(sum(income(G.me).div)*.6)),prep:0};G.plans.push(p);return p}
function planPath(p){if(p.goal<0)return null;const me=G.me,from={},Q=[];for(const i of p.line)if(G.p[i].o===me){from[i]=-1;Q.push(i)}
  while(Q.length){const i=Q.shift();if(i===p.goal){const o=[];let k=i;while(k!==-1){o.push(k);k=from[k]}return o.reverse()}for(const j of P[i].a)if(from[j]===undefined&&(j===p.goal||G.p[j].o!==me&&!allied(me,G.p[j].o)&&(atWar(me,G.p[j].o)||G.p[j].o===G.p[p.goal].o))){from[j]=i;Q.push(j)}}return null}
function runPlans(){const me=G.me;for(const p of G.plans){
  p.line=p.line.filter(i=>G.p[i].o===me);if(!p.line.length)continue;
  if(p.goal>=0&&friendly(me,p.goal)){say(`Battle plan reached ${P[p.goal].n}. The army is holding there and waiting for a new target.`,'good',[me]);p.goal=-1;p.hold=true}
  const foreign=i=>P[i].a.some(j=>!friendly(me,j)),f=p.line.filter(foreign);if(f.length)p.line=f;
  const path=planPath(p),others=new Set(G.plans.filter(q=>q!==p).flatMap(q=>q.line)),weight={};
  for(const i of p.line)weight[i]=1+P[i].a.reduce((s,j)=>s+(atWar(me,G.p[j].o)?3+cnt(G.p[j]):friendly(me,j)?0:.6),0)*.5+(battleAt(i)?8:0)+(path&&path[0]===i?8:0);
  // attack first with what is already in place, so fresh arrivals wait a turn
  let busy=G.b.some(b=>b.plan===p.id);
  if(!p.hold&&path&&path.length>1){const goals=new Set([path[1]]);if(p.post==='all')for(const i of p.line)for(const j of P[i].a)if(atWar(me,G.p[j].o))goals.add(j);
    for(const g of goals){if(!atWar(me,G.p[g].o))continue;const src=P[g].a.filter(i=>G.p[i].o===me&&p.line.includes(i)).map(i=>{const r=ready(G.p[i]);if(battleAt(i)&&battleAt(i).d===me)return [i,U0()];if(P[i].a.some(j=>j!==g&&atWar(me,G.p[j].o)&&cnt(G.p[j])))for(const u of UT)r[u]=Math.floor(r[u]*.65);return [i,r]}).filter(x=>sum(x[1]));if(!src.length)continue;
      const ex=battleAt(g);if(ex&&!canJoin(me,ex))continue;
      const o=battleOdds({to:g,post:p.post,prog:0,plan:p.id,parts:[...(ex?ex.parts.filter(t=>!src.some(s=>s[0]===t.from)):[]),...src.map(([i,u])=>{const t=ex&&ex.parts.find(t=>t.from===i);return {c:me,from:i,u:t?addU(t.u,u):u}})]});
      if(ex||o.r>=POST[p.post].go){for(const [i,u] of src)attack(me,i,g,u,p.post,p.id);busy=true}}}
  p.prep=busy?Math.max(0,p.prep-.5):Math.min(4,p.prep+1);
  // bring divisions in from the rest of the country, then even out the line
  let have=p.line.reduce((s,i)=>s+cnt(G.p[i]),0),guard=80;const total=Object.values(weight).reduce((a,b)=>a+b,0);const thin=()=>p.line.reduce((a,b)=>cnt(G.p[a])/weight[a]<=cnt(G.p[b])/weight[b]?a:b);
  for(const i of owned(me).filter(i=>!p.line.includes(i)&&!others.has(i))){let r=ready(G.p[i]);const keep=battleAt(i)?99:P[i].a.some(j=>atWar(me,G.p[j].o))?Math.ceil(cnt(G.p[i])*.6):i===G.cap[me]?1:0,m=reach(me,i,5).move;
    while(have<p.want&&sum(r)&&cnt(G.p[i])>keep&&guard--){let t=thin();if(!m[t]){t=p.line.find(j=>m[j]);if(t===undefined){const near=Object.keys(m).filter(j=>G.p[j].o===me).sort((a,b)=>dist(a,p.line[0])-dist(b,p.line[0]))[0];if(near===undefined||dist(+near,p.line[0])>=dist(i,p.line[0]))break;t=+near}}
      const u=UT.reduce((a,b)=>r[a]>=r[b]?a:b),x=U0();x[u]=1;redeploy(i,t,x);have++;r=ready(G.p[i])}}
  guard=40;while(guard--){const t=thin(),want=have*weight[t]/total;const s=p.line.filter(i=>sum(ready(G.p[i]))&&!(battleAt(i)&&battleAt(i).d===me)&&cnt(G.p[i])>(P[i].a.some(j=>atWar(me,G.p[j].o)&&cnt(G.p[j]))?2:0)&&cnt(G.p[i])>have*weight[i]/total+.8).sort((a,b)=>cnt(G.p[b])/weight[b]-cnt(G.p[a])/weight[a])[0];if(s===undefined||s===t||cnt(G.p[t])>=want||!reach(me,s).move[t])break;const r=ready(G.p[s]),u=UT.reduce((a,b)=>r[a]>=r[b]?a:b),x=U0();x[u]=1;redeploy(s,t,x)}}
  G.plans=G.plans.filter(p=>p.line.length)}
const dist=(a,b)=>Math.hypot(P[a].x-P[b].x,P[a].y-P[b].y);

// ---- The AI
function ai(c){
  const n=G.c[c],inc=income(c),own=owned(c),foes=enemies(c);if(!own.length)return;
  if(!n.res){const ks=Object.keys(TECHS).filter(k=>n.tech[k]<5);if(ks.length)research(c,pick(ks))}
  if(!n.foc){const fs=focusList(c).filter(f=>focusOK(c,f)&&!(FOCUS[f].f==='pact'&&rnd()<.6));if(fs.length)setFocus(c,pick(fs))}
  const law=foes.length?(n.man<3&&n.stab>45?2:1):n.stab<40?0:1;if(law!==n.law&&n.pp>40&&rnd()<.3)setLaw(c,law);
  if(n.stab<45&&n.ind>80&&rnd()<.35){n.ind-=60;n.stab+=6}
  for(const k of RT)if(n[k]<4&&n.ind>60)buy(c,k);
  // money
  let guard=6;while(n.ind>=90&&guard--){const wantMil=foes.length||G.tension>35||n.amb;const room=own.filter(i=>G.p[i].civ+G.p[i].mil<9&&G.p[i].q.length<2);
    const edge=own.filter(i=>P[i].a.some(j=>{const o=G.p[j].o;return o!==c&&!allied(c,o)}));
    if(foes.length&&rnd()<.2){const far=own.filter(i=>!G.p[i].dep&&supplyMap(c)[i]<.7);if(far.length&&build(c,pick(far),'dep'))continue}
    if(edge.length&&rnd()<.25&&build(c,pick(edge),'fort'))continue;if(!room.length)break;if(!build(c,pick(room),wantMil&&inc.net<inc.civ*1.2||rnd()<.3?'mil':'civ'))break}
  // threat map: distance to the nearest place that matters
  const front={};let hot=[];
  for(const i of own){let v=0;for(const j of P[i].a){const o=G.p[j].o;if(o===c)continue;if(atWar(c,o))v+=6+cnt(G.p[j])*1.2;else if(G.just[o+'>'+c]!==undefined||G.just[c+'>'+o]!==undefined)v+=4+cnt(G.p[j])*.8;else if(!allied(c,o))v+=1+Math.min(3,cnt(G.p[j])*.15)}
    if(P[i].cap)v+=1.5;if(battleAt(i))v+=9;front[i]=v;if(v>1.5)hot.push(i)}
  // recruits
  const cap=(foes.length?1:.75)*(inc.arms/.62)+3;let k=sum(inc.div);guard=14;
  const base=hot.length?hot.sort((a,b)=>front[b]/(1+cnt(G.p[b]))-front[a]/(1+cnt(G.p[a]))):own;
  while(k<cap&&guard--){let u=rnd()<.52?'inf':rnd()<(n.done.m3?.8:n.done.m2?.3:.55)?'arm':'drn';if(!canTrain(c,u))u='inf';if(!train(c,base[guard%Math.min(3,base.length)],u))break;k++}
  if(foes.length){
    // attacks, best chance first
    const targets=()=>{const o=new Set();for(const i of owned(c))for(const j of P[i].a)if(atWar(c,G.p[j].o))o.add(j);return o};
    for(let round=0;round<8;round++){let best=null;
      for(const j of targets()){const ex=battleAt(j);if(ex&&(!canJoin(c,ex)||battleOdds(ex).r>2.2))continue;const src=[];
        for(const i of P[j].a)if(G.p[i].o===c){const r=ready(G.p[i]);if(P[i].a.some(q=>q!==j&&atWar(c,G.p[q].o)&&cnt(G.p[q])>2))r.inf=Math.floor(r.inf*.65);if(sum(r))src.push([i,r])}
        if(!src.length)continue;const o=battleOdds({to:j,post:ex?ex.post:'care',prog:0,parts:[...(ex?ex.parts:[]),...src.map(([i,u])=>({c,from:i,u}))]});
        const v=o.r*(1+vp(j)*.06+(P[j].c===c?.3:0));if(o.r>1.12&&(!best||v>best.v))best={v,j,src,r:o.r}}
      if(!best)break;const ps=best.r>1.6&&n.amb>.6||best.r>2.5?'all':'care';for(const [i,u] of best.src)attack(c,i,best.j,u,ps)}
  }
  shuffle(c,front);politics(c)}
function shuffle(c,front){ // send idle divisions where the need per defender is highest
  for(const i of owned(c)){const p=G.p[i];let guard=30,m=null;
    while(guard--){const r=ready(p);if(!sum(r))break;const u=UT.reduce((a,b)=>r[a]>=r[b]?a:b);const need=q=>((q===i?front[i]:front[q])||0)/(1+cnt(G.p[q])-(q===i?1:0));
      m=m||reach(c,i).move;let b=i,bv=need(i)*1.15+.01;for(const j in m)if(G.p[j].o===c&&need(+j)>bv&&cnt(G.p[j])<stackCap(c)){b=+j;bv=need(b)}
      if(b===i){ // nothing at home: help an ally under attack
        if(!enemies(c).length||(front[i]||0)>4||cnt(p)<3)break;const h=Object.keys(m).find(j=>G.p[j].o!==c&&P[j].a.some(q=>atWar(c,G.p[q].o)));if(h===undefined||rnd()<.6)break;b=+h}
      const un=U0();un[u]=1;redeploy(i,b,un)}}}
function politics(c){
  const n=G.c[c],foes=enemies(c);
  for(const e of foes)if(e!==G.me&&rnd()<.25&&peaceOdds(c,e)>.3&&peaceOdds(e,c)>.25&&rnd()<peaceOdds(c,e)){makePeace(c,e)}
  if(foes.includes(G.me)&&rnd()<.3&&peaceOdds(G.me,c)>.45&&!G.offer&&atWar(c,G.me))G.offer=c;
  if(foes.length>1&&n.pp>45&&n.bloc&&rnd()<.15){n.pp-=20;callAllies(c)}
  if(!n.bloc&&n.pp>60&&(G.tension>25||foes.length)&&rnd()<.12){const t=alive().filter(o=>o!==c&&o!==G.me&&touch(c,o)&&inviteOdds(c,o)>.2);if(t.length)invite(c,pick(t))}
  if(foes.length)return;
  const rd=alive().filter(o=>G.just[c+'>'+o]!==undefined);
  for(const o of rd){if(!canDeclare(c,o)){if(sidePower(o)<power(c)*1.1||rnd()<.1)declareWar(c,o);else if(rnd()<.3)delete G.just[c+'>'+o];return}}
  if(rd.length||G.t<4||n.pp<25||n.stab<38)return;
  if(rnd()>(n.amb*.16+(G.tension>40?.02:0)))return;
  const mine=power(c),t=alive().filter(o=>o!==c&&!allied(c,o)&&touch(c,o)&&(G.truce[wk(c,o)]||0)<=G.t&&!(o===G.me&&(G.op[c]||0)>35)&&sidePower(o)<mine*.8).sort((a,b)=>sidePower(a)-sidePower(b));
  if(t.length)justify(c,rnd()<.6?t[0]:pick(t))}

// ---- Spies, sanctions and aid (the player's side of it)
const OPS={steal:{n:'Steal technology',net:25,pp:15,d:'Copy a tech they are ahead in'},sab:{n:'Sabotage a factory',net:35,pp:15,d:'Destroys an arms or civilian factory'},reb:{n:'Fund rebels',net:50,ind:60,d:'−16 stability and some of their army deserts'},coup:{n:'Stage a coup',net:80,pp:60,d:'Easier when they are unstable. May join your side'}};
const opChance=(k,c)=>k==='coup'?clamp(.85-G.c[c].stab/90,.05,.8):k==='steal'?.75:.7;
function spyOn(c){if(G.spy.on[c]){delete G.spy.on[c];return true}if(Object.keys(G.spy.on).length>=G.spy.agents)return false;G.spy.on[c]=1;return true}
function runOp(k,c){const o=OPS[k],n=G.c[G.me],x=G.c[c];if((G.spy.net[c]||0)<o.net||n.pp<(o.pp||0)||n.ind<(o.ind||0))return null;n.pp-=o.pp||0;n.ind-=o.ind||0;G.spy.net[c]-=o.net*.6;
  const ok=rnd()<opChance(k,c);let msg='';
  if(ok){if(k==='steal'){const t=Object.keys(TECHS).filter(t=>n.tech[t]<5).sort((a,b)=>(x.tech[b]-n.tech[b])-(x.tech[a]-n.tech[a]))[0];if(t&&x.tech[t]>n.tech[t]){n.tech[t]++;msg=`Your spies stole ${TECHS[t][0].toLowerCase()} plans from ${name(c)}.`}else{n.pp+=25;msg=`Your spies found nothing new in ${name(c)}, but the secrets were worth 25 political power.`}}
    if(k==='sab'){give(c,{[rnd()<.6?'mil':'civ']:-1,stab:-3});msg=`A factory in ${name(c)} burns down.`}
    if(k==='reb'){give(c,{stab:-16});for(const u of UT)lossesAtHome(c,Math.floor(income(c).div[u]*.12),u);msg=`Rebels you paid for rise up in ${name(c)}.`}
    if(k==='coup'){coup(c,G.me);msg=`Your people now run ${name(c)}.`}}
  else msg=`The operation in ${name(c)} failed.`;
  if(rnd()<(ok?.25:.6)){opin(c,-35);G.tension=clamp(G.tension+3,0,100);n.stab=clamp(n.stab-2,0,100);msg+=' They know it was you.';if(x.on&&!allied(c,G.me)&&!atWar(c,G.me)&&sidePower(G.me)<power(c)*1.3&&rnd()<.4)G.just[c+'>'+G.me]=G.t+3}
  say(msg,ok?'good':'bad',[G.me,c]);return ok}
function sanction(c){const k=G.me+'>'+c,n=G.c[G.me];if(G.sanc[k]){delete G.sanc[k];return 0}if(n.pp<15)return -1;n.pp-=15;G.sanc[k]=1;opin(c,-25);let j=0;for(const a of allies(G.me))if(rnd()<.35+(G.op[a]||0)/250){G.sanc[a+'>'+c]=1;j++}say(`You sanction ${name(c)}.${j?` ${j} ${j>1?'allies join':'ally joins'} in.`:''}`,'dip',[G.me,c]);return j+1}
function aid(c,k){const n=G.c[G.me],x=G.c[c];if(k==='arms'){if(n.arms<40)return false;n.arms-=40;x.arms+=40;const h=home(c);G.p[h].u.inf+=2}else{if(n.ind<50)return false;n.ind-=50;x.ind+=50;x.stab=clamp(x.stab+4,0,100)}
  opin(c,18);x.sup=clamp(x.sup+5,0,100);for(const e of enemies(c))opin(e,-12);say(k==='arms'?`Your weapons reach ${name(c)}, enough for 2 new divisions.`:`Your money reaches ${name(c)}.`,'dip',[G.me,c]);return true}
function spyTurn(){for(const c in G.spy.on){if(!G.c[c].on||allied(c,G.me)&&0){delete G.spy.on[c];continue}G.spy.net[c]=Math.min(100,(G.spy.net[c]||0)+7);if(rnd()<.03){G.spy.net[c]=Math.max(0,G.spy.net[c]-25);opin(c,-10);say(`${name(c)} catches one of your spies.`,'bad',[G.me,c])}}
  for(const c in G.op)G.op[c]*=.985}
// Decisions with a cooldown
const DEC={rally:{n:'Rally the nation',pp:25,x:{sup:12}},spend:{n:'Public spending',ind:80,x:{stab:8}},crack:{n:'Crack down',pp:15,x:{stab:6,sup:-6}},drive:{n:'Recruiting drive',ind:60,x:{man:4,stab:-3}}};
function decide(k){const d=DEC[k],n=G.c[G.me];if((G.cd[k]||0)>G.t||n.pp<(d.pp||0)||n.ind<(d.ind||0))return false;n.pp-=d.pp||0;n.ind-=d.ind||0;give(G.me,d.x);G.cd[k]=G.t+6;return true}

// ---- One turn = one month. Your plans run first, then everyone else, then battles, then the bills are paid.
function endTurn(){
  if(G.over&&!G.c[G.me].on)return;G.offer=null;const at=G.log[G.log.length-1];
  rebusy();runPlans();
  const order=alive().filter(c=>c!==G.me).sort(()=>rnd()-.5);for(const c of order)if(G.c[c].on)ai(c);
  resolveBattles();G.t++;
  for(const c of alive()){const n=G.c[c],x=income(c);
    n.ind=Math.min(n.ind+x.ind,900);n.arms=clamp(n.arms+x.net,-60,900);n.man=Math.min(n.man+x.man,n.pop/1.5*LAWS[n.law].man+4);n.pp=Math.min(250,n.pp+x.pp);
    for(const k of RT)n[k]=clamp(n[k]+x.res[k],0,250);politicsTurn(c);
    if(n.res&&--n.res.l<=0){n.tech[n.res.k]++;if(c===G.me)say(`Research done: ${TECHS[n.res.k][0]} level ${n.tech[n.res.k]}.`,'good',[c]);n.res=null}
    if(n.foc&&--n.foc.l<=0){const f=n.foc.f;n.foc=null;finishFocus(c,f)}
    const s=supplyMap(c);for(let i=0;i<N;i++){const p=G.p[i];if(p.o===c&&s[i]<.05&&cnt(p)){const l=lose(p.u,.14);take(p,l);if(c===G.me&&sum(l))say(`${P[i].n} is cut off from supply. You lost ${sum(l)} there.`,'bad',[c])}}}
  for(let i=0;i<N;i++){const p=G.p[i];p.m=U0();p.q=p.q.filter(q=>{if(--q.l>0)return true;if(q.k==='fort')p.fort=Math.min(4,p.fort+1);else if(q.k==='dep'){p.dep=1;SV++}else p[q.k]++;if(p.o===G.me)say(`${BUILDS[q.k].n} finished in ${P[i].n}.`,'built',[p.o]);return false})}
  cleanBattles();world();spyTurn();if(G.c[G.me].on)eventTurn();
  if(!G.over){const m=owned(G.me).length;if(m>=WIN)G.over={win:true,text:`${name(G.me)} dominates Europe with ${m} regions.`}}
  return G.log.slice(G.log.lastIndexOf(at)+1)}
function world(){
  G.tension=clamp(G.tension-(Object.keys(G.wars).length?0:.4),0,100);
  if(G.t>=6)for(const b of ['NATO','CSTO']){const m=alive().filter(c=>G.c[c].bloc===b);if(m.length<2)continue;
    const key=b==='NATO'?'cohesion':'coh2';G[key]=clamp((G[key]??100)-R(.5,2.6)+(m.some(c=>enemies(c).length>0)?1.2:0),0,100);
    if(G[key]<70&&rnd()<(70-G[key])/90){const x=pick(m.filter(c=>c!==G.me));if(x&&!enemies(x).length)leaveBloc(x)}
    if(b==='NATO'&&G.t===6)say('Allies argue over money and command. Alliances are no longer a sure thing.','dip')}
}
// Runs turns until something needs you. Returns everything that was logged.
function skipAhead(max=12){let all=[],why='';for(let k=0;k<max;k++){const f=endTurn()||[],n=G.c[G.me];all.push(...f);
  if(G.over){why='over';break}if(G.ev.length){why='event';break}if(G.offer){why='offer';break}
  if(f.some(l=>l.who.includes(G.me)&&['war','bad','peace','good','fall'].includes(l.kind))){why='news';break}
  if(!n.foc&&focusList(G.me).some(f=>focusOK(G.me,f))||!n.res&&Object.values(n.tech).some(v=>v<5)){why='idle';break}}return {all,why}}
const save=()=>JSON.stringify(G),load=s=>{const g=JSON.parse(s);if(!g||![1,2].includes(g.v)||!g.p||g.p.length!==N||!g.c||!NATIONS[g.me])throw Error('bad save');G=g;fill();return G};
if(typeof module!=='undefined')module.exports={newGame,endTurn,skipAhead,owned,alive,name,save,load,enemies,get G(){return G},dateOf,cnt,income,power,setRnd:f=>rnd=f};
