// Fault Lines: map drawing, touch controls and screens. The rules live in engine.js.
{
const $=i=>document.getElementById(i),cv=$('map'),cx=cv.getContext('2d'),KEY='faultlines.save';
const paths=P.map(p=>new Path2D(p.d)),land=new Path2D(MAP.n);
let W=0,H=0,D=1,cam={x:0,y:0,s:1},sel=-1,view=null,order=null,blocs=false,all=false,choice='POL',mode='real',dirty=false,seen=0;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),f0=n=>Math.floor(n+1e-6),sg=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(Math.abs(n)<9.95?1:0);
const col=c=>NATIONS[c]?NATIONS[c][1]:'#888',sw=c=>`<i class="sw" style="background:${col(c)}"></i>`;
const cond="'Barlow Condensed','Avenir Next Condensed','Arial Narrow',sans-serif";
const plural=n=>n===1?'1 ally':n+' allies';
const playing=()=>G&&!$('game').hidden;

// ---- Camera and drawing
function size(){W=innerWidth;H=innerHeight;D=Math.min(2.5,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;fix();draw()}
function minS(){return Math.max(W/MAP.w,H/MAP.h*.62)}
function fix(){cam.s=clamp(cam.s,minS(),7);const mx=W/2/cam.s,my=H/2/cam.s;cam.x=clamp(cam.x,Math.min(mx*.7,MAP.w/2),Math.max(MAP.w-mx*.7,MAP.w/2));cam.y=clamp(cam.y,Math.min(my*.55,MAP.h/2),Math.max(MAP.h-my*.55,MAP.h/2))}
function draw(){if(!dirty){dirty=true;requestAnimationFrame(paint)}}
const sx=x=>(x-cam.x)*cam.s+W/2,sy=y=>(y-cam.y)*cam.s+H/2;
function look(i,s){cam.x=P[i].x;cam.y=P[i].y;if(s)cam.s=s;if(playing())cam.y+=H*.12/cam.s;fix();draw()}
function blocCol(c){const b=G.c[c].bloc;if(c===G.me)return '#f4efe2';if(atWar(G.me,c))return '#ff6a45';if(allied(G.me,c))return '#8fd694';if(!b)return '#6f878a';if(b==='NATO')return '#6b9bd6';if(b==='CSTO')return '#c98a5a';return '#b48ad0'}
function paint(){dirty=false;const s=cam.s;cx.setTransform(D,0,0,D,0,0);cx.fillStyle='#1b454b';cx.fillRect(0,0,W,H);
  cx.setTransform(D*s,0,0,D*s,D*(W/2-cam.x*s),D*(H/2-cam.y*s));cx.lineJoin='round';
  cx.strokeStyle='#285d63';cx.lineWidth=9/Math.sqrt(s);for(const p of paths)cx.stroke(p);
  cx.fillStyle='#2c4f50';cx.fill(land);
  const g=G&&playing()?G:null,own=i=>g?g.p[i].o:P[i].c;
  for(let i=0;i<N;i++){cx.fillStyle=g&&blocs?blocCol(own(i)):col(own(i));cx.fill(paths[i])}
  cx.strokeStyle='#0003';cx.lineWidth=.7/Math.sqrt(s);for(const p of paths)cx.stroke(p);
  if(g){ // conquered land is hatched
    cx.save();cx.lineWidth=1.1;cx.strokeStyle='#0000002e';for(let i=0;i<N;i++)if(P[i].c!==own(i)&&onScreen(i,120)){cx.save();cx.clip(paths[i]);cx.beginPath();for(let k=-130;k<130;k+=7){cx.moveTo(P[i].x+k-70,P[i].y+70);cx.lineTo(P[i].x+k+70,P[i].y-70)}cx.stroke();cx.restore()}cx.restore()}
  // national borders: outline each country, clipped inside so both colours meet at a dark line
  cx.strokeStyle='#0c2226';cx.lineWidth=2.4/Math.sqrt(s);for(let i=0;i<N;i++)if(P[i].a.some(j=>own(j)!==own(i))){cx.save();cx.clip(paths[i]);cx.stroke(borders(i,own));cx.restore()}
  if(!g&&choice){cx.strokeStyle='#fff';cx.lineWidth=2/Math.sqrt(s);for(let i=0;i<N;i++)if(P[i].c===choice)cx.stroke(paths[i])}
  if(g&&sel>=0){const r=mineReady(sel)?reach(g.me,sel):null;
    if(r){cx.fillStyle='#ffffff3d';for(const j in r.move)cx.fill(paths[j]);cx.lineWidth=2.6/Math.sqrt(s);cx.strokeStyle='#ff3d14';cx.fillStyle='#ff3d1455';for(const j of r.atk){cx.fill(paths[j]);cx.stroke(paths[j])}
      cx.setLineDash([5,4]);cx.strokeStyle='#ffffffb0';cx.lineWidth=1.3;for(const [a,b] of MAP.sea)if(a===sel||b===sel){cx.beginPath();cx.moveTo(P[a].x,P[a].y);cx.lineTo(P[b].x,P[b].y);cx.stroke()}cx.setLineDash([])}
    cx.strokeStyle='#fff';cx.lineWidth=3/Math.sqrt(s);cx.stroke(paths[sel]);if(order){cx.strokeStyle='#ffe9a8';cx.stroke(paths[order.to])}}
  cx.setTransform(D,0,0,D,0,0);cx.textAlign='center';cx.textBaseline='middle';
  if(!g){labels(own);return}
  if(s<1.25)labels(own);
  for(let i=0;i<N;i++)if(onScreen(i,40))counter(i,g,s)}
const onScreen=(i,m)=>{const x=sx(P[i].x),y=sy(P[i].y);m*=Math.max(1,cam.s);return x>-m&&y>-m&&x<W+m&&y<H+m};
const edge={};function borders(i){return edge[i]||(edge[i]=paths[i])}
function text(t,x,y,px,c='#fff',w=600){cx.font=`${w} ${px}px ${cond}`;cx.lineWidth=px/5;cx.strokeStyle='#0c2226b0';cx.strokeText(t,x,y);cx.fillStyle=c;cx.fillText(t,x,y)}
function labels(own){const m={};for(let i=0;i<N;i++){const c=own(i);(m[c]||(m[c]=[])).push(i)}
  for(const c in m){const l=m[c],px=clamp((7+Math.sqrt(l.length)*3.4)*cam.s,0,34);if(px<9)continue;let x=0,y=0;for(const i of l){x+=P[i].x;y+=P[i].y}x/=l.length;y/=l.length;
    const n=l.reduce((a,b)=>(P[a].x-x)**2+(P[a].y-y)**2<(P[b].x-x)**2+(P[b].y-y)**2?a:b);if(!G||!playing())y=y*1;else{x=P[n].x;y=P[n].y-13/cam.s}
    text(name(c),sx(x),sy(y),px,'#fff',700)}}
function counter(i,g,s){const p=g.p[i],n=cnt(p),x=sx(P[i].x),y=sy(P[i].y),k=clamp(.62+s*.2,.72,1.25);
  if(s>=1.7)text(P[i].n,x,y-17*k,13*k,'#fff',600);
  if(!n||s<.75&&p.o!==g.me&&!atWar(g.me,p.o)&&n<4)return;
  const w=36*k,h=19*k,mine=p.o===g.me,foe=atWar(g.me,p.o),idle=mine&&sum(ready(p))>0;
  cx.fillStyle='#0008';cx.fillRect(x-w/2+1.5,y-h/2+2,w,h);cx.fillStyle=mine?'#f4efe2':foe?'#ff6a45':allied(g.me,p.o)?'#bfe6bd':'#10292d';cx.fillRect(x-w/2,y-h/2,w,h);
  const ink=mine||foe||allied(g.me,p.o)?'#10292d':'#d5e2df';cx.strokeStyle=ink;cx.lineWidth=1.1*k;
  const bx=x-w/2+3*k,by=y-h/2+4*k,bw=14*k,bh=h-8*k,u=UT.reduce((a,b)=>p.u[a]>=p.u[b]?a:b);cx.strokeRect(bx,by,bw,bh);cx.beginPath();
  if(u==='inf'){cx.moveTo(bx,by);cx.lineTo(bx+bw,by+bh);cx.moveTo(bx+bw,by);cx.lineTo(bx,by+bh)}else if(u==='arm')cx.ellipse(bx+bw/2,by+bh/2,bw*.32,bh*.27,0,0,7);else{cx.moveTo(bx+2*k,by+bh*.3);cx.lineTo(bx+bw/2,by+bh*.75);cx.lineTo(bx+bw-2*k,by+bh*.3)}cx.stroke();
  cx.font=`700 ${15*k}px ${cond}`;cx.fillStyle=ink;cx.fillText(n,x+w/2-9*k,y+.8);
  if(idle){cx.fillStyle='#2f9e57';cx.fillRect(x-w/2,y+h/2,w,2.6*k)}
  if(p.fort&&s>1.1){cx.fillStyle='#0c2226';for(let q=0;q<p.fort;q++)cx.fillRect(x-w/2+q*6*k,y+h/2+5*k,4*k,4*k)}}
const mineReady=i=>G.p[i].o===G.me&&sum(ready(G.p[i]))>0;

// ---- Touch: drag, pinch, tap
const pts=new Map();let moved=0,pin=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);if(!pts.size)moved=0;pts.set(e.pointerId,[e.clientX,e.clientY]);pin=0});
cv.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o)return;const q=[e.clientX,e.clientY];
  if(pts.size===1){const dx=q[0]-o[0],dy=q[1]-o[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved>7){cam.x-=dx/cam.s;cam.y-=dy/cam.s}}
  pts.set(e.pointerId,q);
  if(pts.size===2){moved=99;const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(pin)zoom(d/pin.d,mx,my,pin);pin={d,mx,my}}
  fix();draw()});
const up=e=>{if(!pts.delete(e.pointerId))return;pin=0;if(e.type==='pointerup'&&!pts.size&&moved<=7)tap(e.clientX,e.clientY)};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function zoom(k,mx,my,from){const wx=(from.mx-W/2)/cam.s+cam.x,wy=(from.my-H/2)/cam.s+cam.y;cam.s=clamp(cam.s*k,minS(),7);cam.x=wx-(mx-W/2)/cam.s;cam.y=wy-(my-H/2)/cam.s}
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY,{mx:e.clientX,my:e.clientY});fix();draw()},{passive:false});
function hit(x,y){const wx=(x-W/2)/cam.s+cam.x,wy=(y-H/2)/cam.s+cam.y;cx.setTransform(1,0,0,1,0,0);let i=paths.findIndex(p=>cx.isPointInPath(p,wx,wy));
  if(i<0){let b=18/cam.s;P.forEach((p,k)=>{const d=Math.hypot(p.x-wx,p.y-wy);if(d<b){b=d;i=k}})}return i}
function tap(x,y){const i=hit(x,y);
  if(!playing()){if(i>=0){choice=P[i].c;SND.play('select');starts()}return}
  if(i<0){close();return}
  if(sel>=0&&i!==sel&&mineReady(sel)){const r=reach(G.me,sel);if(r.atk.includes(i)||r.move[i]){const u=ready(G.p[sel]);order={from:sel,to:i,atk:r.atk.includes(i),u};view='order';SND.play('select');show();return}}
  sel=i;order=null;view='prov';SND.play('select');show()}

// ---- Screens
function close(){view=null;order=null;sel=-1;show()}
const head=(t,s='')=>`<div class="head"><div><h2>${t}</h2>${s?`<small>${s}</small>`:''}</div><button class="x" data-a="close" aria-label="Close">×</button></div>`;
const btn=(a,t,s='',ok=true,c='')=>`<button data-a="${a}" class="${c}" ${ok?'':'disabled'}>${t}${s?`<small>${s}</small>`:''}</button>`;
const comp=u=>UT.filter(k=>u[k]).map(k=>`${u[k]} ${k==='drn'&&u[k]===1?'drone':UNITS[k].n.toLowerCase()}`).join(', ')||'no divisions';
const rel=c=>c===G.me?'You':atWar(G.me,c)?'<span class="bad">At war with you</span>':allied(G.me,c)?'<span class="good">Your ally</span>':G.just[G.me+'>'+c]!==undefined?'You are building a case for war':G.just[c+'>'+G.me]!==undefined?'<span class="bad">Building a case against you</span>':'Neutral to you';
const SC={
prov(){const p=G.p[sel],q=P[sel],n=G.c[G.me],c=p.o,mine=c===G.me,t=TERRAIN[q.t];
  let h=head(esc(q.n),`${sw(c)}${name(c)}${q.c!==c?`, taken from ${name(q.c)}`:''} · ${t[0]}${t[1]>1?` +${Math.round((t[1]-1)*100)}% defence`:''}`);
  h+=`<div class="st"><div><b>${p.civ}</b><span>civilian</span></div><div><b>${p.mil}</b><span>arms</span></div><div><b>${p.fort}/4</b><span>fort</span></div><div><b>${cnt(p)}</b><span>divisions</span></div></div>`;
  if(cnt(p))h+=`<small>${comp(p.u)}${mine?` · ${sum(ready(p))} ready to move`:''}</small>`;
  if(p.q.length)h+=`<small>Building: ${p.q.map(b=>`${BUILDS[b.k].n.toLowerCase()} (${b.l} turn${b.l>1?'s':''})`).join(', ')}</small>`;
  if(mine){if(mineReady(sel))h+='<p>Tap a lit region to move there, or a red one to attack.</p>';
    const full=p.civ+p.mil+p.q.filter(b=>b.k!=='fort').length>=10,nf=p.fort+p.q.filter(b=>b.k==='fort').length>=4;
    h+='<h3>Train here</h3><div class="g3">'+UT.map(u=>btn('t-'+u,UNITS[u].n,`${UNITS[u].arms} arms, ${UNITS[u].man*10}k men`,n.arms>=UNITS[u].arms&&n.man>=UNITS[u].man)).join('')+'</div>';
    h+='<h3>Build here</h3><div class="g3">'+['civ','mil','fort'].map(k=>btn('b-'+k,{civ:'Civilian',mil:'Arms plant',fort:'Fort'}[k],(k==='fort'?nf:full)?'Full':`${BUILDS[k].cost} industry`,n.ind>=BUILDS[k].cost&&p.q.length<3&&!(k==='fort'?nf:full))).join('')+'</div>'}
  else h+=dip(c);return h},
order(){const o=order,q=P[o.to],r=ready(G.p[o.from]),n=sum(o.u);let h=head(o.atk?`Attack ${esc(q.n)}`:`Move to ${esc(q.n)}`,o.atk?`${sw(G.p[o.to].o)}${name(G.p[o.to].o)} has ${comp(G.p[o.to].u)}`:G.p[o.to].o!==G.me?`These divisions will serve under ${name(G.p[o.to].o)}`:`From ${esc(P[o.from].n)}`);
  if(o.atk){const d=odds(G.me,o.from,o.to,o.u),w=n?winChance(d.r):0;h+=`<div><div class="bar"><i class="${w<.5?'bad':''}" style="width:${w*100}%"></i></div><p>${n?`${Math.round(w*100)}% chance to win`:'Pick some divisions'} <small>· your strength ${d.A.toFixed(0)}, theirs ${d.D.toFixed(0)}${isSea(o.from,o.to)&&G.c[G.me].tr!=='navy'?' · sea crossing −30%':''}</small></p></div>`}
  for(const u of UT)if(r[u])h+=`<div class="step"><span>${UNITS[u].n}</span>${btn('o-'+u,'−')}<b>${o.u[u]} of ${r[u]}</b>${btn('p-'+u,'+')}</div>`;
  return h+`<div class="g2">${btn('half','Half')}${btn('whole','All')}</div>${btn('send',o.atk?`Attack with ${n}`:`Move ${n}`,'',n>0,'go')}`},
nation(){const n=G.c[G.me],x=income(G.me),e=enemies(G.me),a=allies(G.me),t=TRAITS[n.tr];
  return head(name(G.me),`${t[0]}: ${t[1].toLowerCase()}`)+`<div><p>${owned(G.me).length} of ${WIN} regions needed</p><div class="bar"><i style="width:${Math.min(100,owned(G.me).length/WIN*100)}%"></i></div></div>
  <div class="st"><div><b>${x.civ}</b><span>civilian factories</span></div><div><b>${x.mil}</b><span>arms factories</span></div><div><b>${sum(x.div)}</b><span>divisions</span></div><div><b>${width(G.me)}</b><span>combat width</span></div></div>
  <small>Your army uses ${x.up.toFixed(1)} arms a turn and your plants make ${x.arms.toFixed(1)}. ${n.arms<0?'<span class="bad">You are out of arms, so divisions fight 25% worse.</span>':'If the stock runs out, divisions fight 25% worse.'}</small>
  <p>${e.length?`<span class="bad">At war with</span> ${e.map(name).join(', ')}`:'At peace'}</p><p>${n.bloc?`${esc(n.bloc)} with ${a.length} other${a.length===1?'':'s'}`:'No alliance'}</p>
  <div class="g2">${e.length&&a.length?btn('call','Call allies in','20 political power',n.pp>=20):''}${n.bloc?btn('leave','Leave alliance','30 political power',n.pp>=30&&!e.length):''}${btn('saves','Save and load')}${btn('help','How to play')}</div>`},
focus(){const n=G.c[G.me];return head('National focus',n.foc?`Working on ${FOCUS[n.foc.f][0]}, ${n.foc.l} turn${n.foc.l>1?'s':''} left`:'Pick one. It costs nothing but time.')+
  [['i','Industry'],['m','Military'],['d','State']].map(([k,t])=>`<div><h3>${t}</h3>${Object.keys(FOCUS).filter(f=>f[0]===k).map(f=>{const x=FOCUS[f],now=n.foc&&n.foc.f===f;return `<div class="li"><div><b>${x[0]}</b><small>${x[1]}${!n.done[f]&&x[2]&&!n.done[x[2]]?`. Needs ${FOCUS[x[2]][0]}`:''}</small></div>${n.done[f]?'<span class="good">Done</span>':now?`<span>${n.foc.l} left</span>`:btn('f-'+f,`${x[3]} turns`,'',!n.foc&&focusOK(G.me,f))}</div>`}).join('')}</div>`).join('')},
tech(){const n=G.c[G.me];return head('Research',n.res?`Working on ${TECHS[n.res.k][0]}, ${n.res.l} turn${n.res.l>1?'s':''} left`:'Pick a field to study')+Object.keys(TECHS).map(k=>{const l=n.tech[k];return `<div class="li"><div><b>${TECHS[k][0]} ${l}/5</b><small>${TECHS[k][1]}</small></div>${l>=5?'<span class="good">Maxed</span>':n.res&&n.res.k===k?`<span>${n.res.l} left</span>`:btn('r-'+k,`${techTime(l)} turns`,'',!n.res)}</div>`}).join('')},
world(){const l=alive().filter(c=>c!==G.me).map(c=>[c,power(c),atWar(G.me,c)?2:allied(G.me,c)?1:0]).sort((a,b)=>(b[2]===2)-(a[2]===2)||b[1]-a[1]),me=power(G.me);
  const wars=Object.keys(G.wars).map(k=>k.split('|')).filter(w=>!w.includes(G.me));
  return head('World',`Tension ${Math.round(G.tension)}% · your army strength ${Math.round(me)}`)+(wars.length?`<small>Wars elsewhere: ${wars.slice(0,8).map(w=>w.map(name).join(' and ')).join('; ')}${wars.length>8?` and ${wars.length-8} more`:''}</small>`:'')+
  l.map(([c,p])=>`<div class="li"><div><b>${sw(c)}${name(c)}</b><small>${rel(c)}${G.c[c].bloc?' · '+esc(G.c[c].bloc):''} · strength ${Math.round(p)}</small></div>${btn('go-'+c,'View')}</div>`).join('')},
log(){return head('News')+(G.offer&&G.c[G.offer].on?offer():'')+G.log.slice(-45).reverse().map(l=>`<div class="li"><div><p class="${l.kind==='bad'||l.kind==='war'&&l.who.includes(G.me)?'bad':l.kind==='good'?'good':''}">${esc(l.text)}</p><small>${dateOf(l.t)}</small></div></div>`).join('')},
over(){return head(G.over.win?'Europe is yours':'Your country has fallen',G.over.text)+`<p>${G.over.win?'You can keep playing for the rest of the map, or start again as someone smaller.':`You lasted until ${dateOf(G.t)}.`}</p><div class="g2">${G.over.win?btn('close','Keep playing'):btn('log','Read the news')}${btn('menu','New game','',true,'go')}</div>`},
help(){return head('How to play','Each turn is one month')+['Tap your region, then a lit region to move or a red one to attack. Divisions with a green line can still move.','Civilian factories earn industry, which pays for building. Arms factories make arms, which pay for divisions and keep them supplied.','Mix infantry, armor and drones. Infantry holds ground, armor breaks through, drones ignore much of the terrain and forts.','To start a war, tap a country and justify it. That takes 3 turns, and its allies will join in.','Keep one focus and one research running at all times.','Hold 40 regions to win. Losing most of your cities ends the game.'].map(t=>`<div class="li"><p>${t}</p></div>`).join('')+btn('close','Got it','',true,'go')},
saves(){return head('Save and load','The game saves itself on this device every turn. Copy the code to back it up or move it.')+`<textarea id="code" aria-label="Save code" placeholder="Paste a save code here"></textarea><p id="msg"></p><div class="g3">${btn('copy','Copy my save')}${btn('load','Load code')}${btn('menu','Main menu')}</div>`},
sure(){return head('Declare war?',`${sw(view2)}${name(view2)}`)+`<p>${allies(view2).filter(a=>!allied(G.me,a)).length?`${plural(allies(view2).filter(a=>!allied(G.me,a)).length)} will join them. Their side's strength is about ${Math.round(sidePower(view2))}, and your army is ${Math.round(power(G.me))}.`:`They stand alone with strength ${Math.round(power(view2))} against your ${Math.round(power(G.me))}.`}</p><div class="g2">${btn('go-'+view2,'Not yet')}${btn('dw-'+view2,'Declare war','',true,'go')}</div>`}};
let view2='';
const offer=()=>`<div class="li"><div><b>${name(G.offer)} offers peace</b><small>Everyone keeps the land they hold</small></div>${btn('yes-peace','Accept')}</div>`;
function dip(c){const n=G.c[G.me],x=G.c[c];let h=`<div><p>${rel(c)}</p><small>${x.bloc?`${esc(x.bloc)}, ${plural(allies(c).length)}`:'No alliance'} · army strength ${Math.round(power(c))} against your ${Math.round(power(G.me))}${enemies(c).length?` · at war with ${enemies(c).slice(0,4).map(name).join(', ')}`:''}</small></div><div class="g2">`;
  if(atWar(G.me,c))h+=btn('pe-'+c,'Offer peace',`${Math.round(peaceOdds(G.me,c)*100)}% likely, once a turn`,x.asked!==G.t);
  else if(!allied(G.me,c)){const no=canDeclare(G.me,c);h+=no==='Justify the war first'?btn('ju-'+c,'Justify war','25 political power, 3 turns',n.pp>=25):btn('su-'+c,'Declare war',no||'Ready',!no,no?'':'go');
    h+=btn('in-'+c,'Invite to alliance',x.bloc?'Already in a bloc':`30 political power, ${Math.round(inviteOdds(G.me,c)*100)}% likely`,!x.bloc&&n.pp>=30)}
  else {const lost=owned(G.me).filter(i=>P[i].c===c);if(lost.length)h+=btn('gb-'+c,`Return ${lost.length} region${lost.length>1?'s':''}`,'Earns 15 political power each')}
  return h+'</div>'}
function show(keep){const s=$('sheet');s.hidden=!view;if(view){const y=s.scrollTop;s.innerHTML=SC[view]();s.scrollTop=keep?y:0}hud();draw()}
function hud(){if(!G)return;const n=G.c[G.me],x=income(G.me);$('who').innerHTML=sw(G.me)+name(G.me);$('date').textContent=dateOf(G.t);
  $('res').innerHTML=[['Industry',n.ind,x.ind],['Arms',n.arms,x.net],['Men (10k)',n.man,x.man],['Politics',n.pp,x.pp]].map(([l,v,d])=>`<div><span>${l}</span>${f0(v)}<i class="${d<0?'neg':''}">${sg(d)}</i></div>`).join('');
  const last=G.log[G.log.length-1];$('tick').textContent=G.offer?`${name(G.offer)} offers peace. Tap to answer.`:last?last.text:'';
  const t=$('top').offsetHeight,b=$('bot').offsetHeight;$('tick').style.top=$('mode').style.top=t+8+'px';$('snd').style.top=t+60+'px';$('sheet').style.bottom=b+'px';
  const q=$('bot').children;q[1].classList.toggle('todo',!n.foc);q[2].classList.toggle('todo',!n.res)}
function store(){try{localStorage.setItem(KEY,save())}catch(e){}}
function kept(){try{return localStorage.getItem(KEY)}catch(e){return null}}
function enter(first){$('start').hidden=true;$('game').hidden=false;view=first?'help':null;sel=-1;order=null;look(home(G.me)??G.cap[G.me],Math.max(minS()*1.5,1.15));show()}
function menu(){$('game').hidden=true;$('start').hidden=false;$('start').scrollTop=0;starts()}
const MAJ=['POL','UKR','FRA','DEU','GBR','TUR','ITA','RUS'];
function starts(){const s=kept(),b=$('cont');b.hidden=true;if(s)try{const g=JSON.parse(s);if(g.c[g.me].on){b.hidden=false;b.textContent=`Continue as ${name(g.me)}, ${dateOf(g.t)}`}}catch(e){}
  const l=all?Object.keys(NATIONS).sort((a,b)=>NATIONS[a][0]<NATIONS[b][0]?-1:1):MAJ.includes(choice)?MAJ:[...MAJ,choice];
  $('pick').innerHTML=l.map(c=>`<button data-a="c-${c}" aria-pressed="${c===choice}">${sw(c)}${name(c)}<small>${NATIONS[c][5]} divisions · ${TRAITS[NATIONS[c][7]][0]}</small></button>`).join('');
  $('m-real').setAttribute('aria-pressed',mode==='real');$('m-free').setAttribute('aria-pressed',mode==='free');$('begin').textContent=`Start as ${name(choice)}`;
  cam.s=minS();cam.x=MAP.w/2;cam.y=MAP.h/2+H*.3/cam.s;fixMenu()}
function fixMenu(){cam.s=Math.max(W/MAP.w,.36*H/MAP.h);cam.x=MAP.w/2;cam.y=H/2/cam.s;draw()}

const ACT={close,log(){view='log';show()},nation(){view='nation';show()},focus(){view='focus';show()},tech(){view='tech';show()},world(){view='world';show()},help(){view='help';show()},saves(){view='saves';show()},menu,
sound(e){const v=SND.toggle();soundLabel();if(v)SND.play('done')},
mode(){blocs=!blocs;$('mode').textContent=blocs?'Countries':'Alliances';draw()},
end(){if(G.over&&!G.over.win){view='over';show();return}const at=G.log.length?G.log[G.log.length-1]:null;order=null;const was=G.over;endTurn();const fresh=G.log.slice(G.log.lastIndexOf(at)+1);store();turnSound(fresh,was);
  if(G.over&&!was)view='over';else if(G.offer||fresh.some(l=>l.who.includes(G.me)&&(l.kind==='war'||l.kind==='bad'||l.kind==='peace')))view='log';else if(view!=='prov')view=null;
  if(view!=='prov')sel=-1;show()},
half(){const r=ready(G.p[order.from]);for(const u of UT)order.u[u]=Math.floor(r[u]/2);show(1)},whole(){order.u=ready(G.p[order.from]);show(1)},
send(){const o=order,u={...o.u};order=null;if(o.atk){const before=G.log.length;const r=attack(G.me,o.from,o.to,u);note(r);SND.play('battle');SND.play(r.win?'win':'lose');if(r.win&&!G.over&&owned(G.me).length>=WIN)G.over={win:true,text:`${name(G.me)} dominates Europe with ${owned(G.me).length} regions.`};
    sel=mineReady(o.from)?o.from:r.win?o.to:o.from;view=G.over?'over':'prov'}else{SND.play('move');redeploy(o.from,o.to,u);sel=mineReady(o.from)?o.from:o.to;view='prov'}store();show()},
call(){G.c[G.me].pp-=20;if(!callAllies(G.me))say('No ally answered your call.','bad',[G.me]);view='log';show()},leave(){G.c[G.me].pp-=30;leaveBloc(G.me);show()},
'yes-peace'(){SND.play('peace');makePeace(G.offer,G.me);G.offer=null;store();show()},
copy(){const t=save();$('code').value=t;const m=$('msg');const ok=()=>m.textContent='Copied. Paste it somewhere safe, like Notes.',no=()=>{$('code').select();m.textContent='Select the text above and copy it.'};try{navigator.clipboard.writeText(t).then(ok,no)}catch(e){no()}},
load(){try{load($('code').value.trim());store();enter()}catch(e){$('msg').textContent='That is not a working save code.'}},
cont(){try{load(kept());enter()}catch(e){$('cont').hidden=true}},more(e){all=!all;e.textContent=all?'Show fewer':'Show every country';starts()},'m-real'(){mode='real';starts()},'m-free'(){mode='free';starts()},
begin(){newGame(choice,{mode});store();enter(true)}};
const PRE={t:u=>{SND.play(train(G.me,sel,u)?'train':'no');show(1)},b:k=>{SND.play(build(G.me,sel,k)?'build':'no');show(1)},o:u=>{order.u[u]=Math.max(0,order.u[u]-1);show(1)},p:u=>{order.u[u]=Math.min(ready(G.p[order.from])[u],order.u[u]+1);show(1)},
f:f=>{SND.play('set');setFocus(G.me,f);show(1)},r:k=>{SND.play('set');research(G.me,k);show(1)},go:c=>{sel=home(c);view='prov';look(sel);show()},c:c=>{choice=c;starts()},
pe:c=>{G.c[c].asked=G.t;if(offerPeace(G.me,c))SND.play('peace');else SND.play('no'),say(`${name(c)} refuses peace.`,'bad',[G.me,c]);view='log';show()},ju:c=>{justify(G.me,c);show()},su:c=>{view2=c;view='sure';show()},dw:c=>{if(!canDeclare(G.me,c))declareWar(G.me,c),SND.play('war');view='log';show()},
in:c=>{if(invite(G.me,c))SND.play('done');else SND.play('no'),say(`${name(c)} turns down your alliance.`,'dip',[G.me,c]);view='log';show()},gb:c=>{for(const i of owned(G.me))if(P[i].c===c){const p=G.p[i];p.o=c;p.m={...p.u};G.c[G.me].pp=Math.min(200,G.c[G.me].pp+15)}say(`${name(G.me)} returns land to ${name(c)}.`,'dip',[G.me,c]);show()}};
const soundLabel=()=>$('snd').textContent=SND.on?'Sound on':'Sound off';soundLabel();
// The turn's biggest event picks the sound, so ten things at once do not become noise
function turnSound(fresh,was){SND.play('turn');const mine=k=>fresh.some(l=>l.who.includes(G.me)&&l.kind===k);
  if(G.over&&!was)SND.play(G.over.win?'victory':'fall');else if(mine('war'))SND.play('war');else if(mine('bad')){SND.play('battle');SND.play('lose')}else if(mine('peace'))SND.play('peace');else if(mine('good'))SND.play('done');else if(enemies(G.me).length)SND.play('far')}
const OWN=/^(end|send|sound|yes-peace|[tbfr]-(inf|arm|drn|civ|mil|fort|ind|log|[imd]\d)|(pe|dw|in)-)/;
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,k=a.indexOf('-');if(!OWN.test(a))SND.play('tap');if(ACT[a])ACT[a](b);else if(k>0&&PRE[a.slice(0,k)])PRE[a.slice(0,k)](a.slice(k+1));if(G&&playing()&&a!=='end')store()});
addEventListener('resize',()=>{size();playing()?hud():fixMenu()});document.fonts&&document.fonts.ready.then(draw);
function boot(d){size();if(d&&d.save)try{load(d.save);enter();return}catch(e){}starts()}
const hot=window.claude?.hot;hot?.snapshot?.(()=>playing()?{save:save()}:{});hot?.ready?hot.ready(boot):boot(hot?.data||{});
if('serviceWorker' in navigator&&/github\.io$|^localhost$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
