// Plays the game with nobody at the wheel, to check balance and catch crashes:  node tools/simulate.js
const fs=require('fs'),path=require('path'),d=path.join(__dirname,'..');
const m={exports:{}};new Function('module',fs.readFileSync(d+'/map.js','utf8')+fs.readFileSync(d+'/engine.js','utf8'))(m);const E=m.exports;
for(const mode of ['real','free'])for(let s=1;s<=4;s++){let x=s*7919;E.setRnd(()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296});
  E.newGame('ISL',{mode});let t0=Date.now(),line=[];
  for(let t=1;t<=150;t++){if(E.G.over){E.G.me=E.alive()[0];E.G.over=null}E.endTurn();const G=E.G;
    for(const p of G.p)for(const u of ['inf','arm','drn'])if(!(p.u[u]>=0)||p.m[u]>p.u[u])throw Error('bad units '+JSON.stringify(p));
    if(t%30==0){const top=E.alive().map(c=>[c,E.owned(c).length]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(v=>v.join(':')).join(' ');line.push(`${t}: ${E.alive().length} alive, ${Object.keys(G.wars).length} wars, ${G.p.reduce((a,p)=>a+E.cnt(p),0)} div, ${top}`)}}
  console.log(mode,s,(Date.now()-t0)+'ms');console.log('  '+line.join('\n  '));if(s==1)console.log(E.G.log.filter(l=>/declares|fallen/.test(l.text)).slice(-12).map(l=>'    '+E.dateOf(l.t)+' '+l.text).join('\n'))}
