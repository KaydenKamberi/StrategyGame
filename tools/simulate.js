// Plays the game with nobody at the wheel, to check balance and catch crashes:  node tools/simulate.js
const fs=require('fs'),path=require('path'),d=path.join(__dirname,'..');
const src=['map','data','engine','events'].map(f=>fs.readFileSync(`${d}/${f}.js`,'utf8')).join('\n');
const m={exports:{}};new Function('module',src+`;Object.assign(module.exports,{ai,giveAll:give,newPlan,touch,atWar,justify,canDeclare,declareWar,FOCUS,finishFocus,runOp,OPS,sanction,aid,spyOn,income,reach,fallBack,sendReserves,setLaw,decide,DEC,P})`)(m);const E=m.exports;
const seen={};let bl=[];
for(const mode of ['real','free'])for(let s=1;s<=5;s++){let x=s*7919;E.setRnd(()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296});
  const me=['POL','UKR','DEU','ISL','TUR'][s-1];E.newGame(me,{mode});let t0=Date.now(),line=[],fell=0;
  for(let t=1;t<=150;t++){if(E.G.over&&!E.G.over.win){fell=fell||t;E.G.me=E.alive()[0];E.G.over=null;E.G.plans=[]}
    let q,g=9;while((q=E.eventNow())&&g--){seen[q.v.id]=1;const ok=q.opts.map((o,i)=>i).filter(i=>E.canPick(q.opts[i]));const i=(ok.length?ok:[0])[Math.floor(Math.random()*Math.max(1,ok.length))];const w=E.choose(i);if(w===false)throw Error('stuck event '+q.v.id)}
    E.ai(E.G.me); // let the computer run the player's side, plus a plan and some spying
    const me=E.G.me,foe=E.enemies(me)[0];if(foe&&!E.G.plans.length&&E.touch(me,foe)){const l=E.owned(me).filter(i=>E.P[i].a.some(j=>E.G.p[j].o===foe));if(l.length){E.newPlan(l,E.owned(foe)[0]).post=t%2?'all':'care'}}
    const o=E.alive().filter(c=>c!==me)[t%5];E.spyOn(o);for(const k in E.OPS)E.runOp(k,o);if(t%9==0)E.sanction(o);if(t%11==0)E.aid(o,'arms');for(const k in E.DEC)E.decide(k);
    E.endTurn();const G=E.G;
    for(const p of G.p)for(const u of ['inf','arm','drn'])if(!(p.u[u]>=0)||p.m[u]>p.u[u]||p.k[u]>p.u[u]||p.u[u]%1)throw Error('bad units '+JSON.stringify(p));
    for(const c in G.c)for(const k of ['ind','arms','man','pp','stab','sup','oil','steel','chips'])if(!isFinite(G.c[c][k]))throw Error(c+' '+k);
    if(t%50==0){const a=E.alive(),avg=k=>Math.round(a.reduce((s,c)=>s+G.c[c][k],0)/a.length);const top=a.map(c=>[c,E.owned(c).length]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(v=>v.join(':')).join(' ');line.push(`${t}: ${a.length} alive, ${Object.keys(G.wars).length} wars, ${G.b.length} battles, ${G.p.reduce((a,p)=>a+E.cnt(p),0)} div, stab ${avg('stab')} sup ${avg('sup')} oil ${avg('oil')} steel ${avg('steel')} chips ${avg('chips')}, ${top}`)}}
  E.load(E.save());console.log(mode,s,me,(Date.now()-t0)+'ms',fell?`player fell turn ${fell}`:`player has ${E.owned(me).length}`);console.log('  '+line.join('\n  '))}
for(const f in E.FOCUS){E.newGame(E.FOCUS[f].who||'DEU');E.finishFocus(E.G.me,f)}
for(const id in E.EV)for(let k=0;k<3;k++){E.newGame('POL');for(const c of ['CZE'])E.declareWar('RUS','LTU');E.queueEvent(id);const q=E.eventNow();if(!q)throw Error('no event '+id);if(q.opts[k]){E.giveAll('POL',{pp:200,ind:500,arms:300,man:50});if(E.choose(k)===false)throw Error('unpickable '+id+k)}}
console.log('events seen in play:',Object.keys(seen).length,'of',Object.keys(E.EV).length);
