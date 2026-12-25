// Every sound is made by the browser from noise and tones, so there are no audio files and it works offline.
const SND=(()=>{
  let ac=null,out=null,on=true,noise=null;
  try{on=localStorage.getItem('faultlines.sound')!=='off'}catch(e){}
  function setup(ctx){ac=ctx;const c=ac.createDynamicsCompressor();out=ac.createGain();out.gain.value=1.5;out.connect(c);c.connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  function env(t,v,a,d){const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(out);return g}
  // tone: start, pitch, length, volume, wave, pitch at the end, attack
  function tone(at,f,d,v,w='sine',f2=f,a=.005){const t=ac.currentTime+at,o=ac.createOscillator();o.type=w;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+a+d);o.connect(env(t,v,a,d));o.start(t);o.stop(t+a+d+.05)}
  // hiss: filtered noise for thumps, shots and explosions
  function hiss(at,f,d,v,type='lowpass',f2=f,q=.8,a=.003){const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=noise;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+a+d);s.connect(b);b.connect(env(t,v,a,d));s.start(t,Math.random());s.stop(t+a+d+.05)}
  const boom=(at,v)=>{hiss(at,900,.9,v,'lowpass',70);tone(at,110,.5,v*.9,'sine',34)};
  const brass=(at,f,d,v)=>{for(const k of [1,1.005,2])tone(at,f*k,d,v/(k*2),'sawtooth',f*k,.03)};
  const FX={
    tap(){tone(0,620,.06,.4,'triangle',420);hiss(0,2600,.03,.3,'bandpass')},
    select(){tone(0,330,.09,.5,'triangle',250);hiss(0,900,.05,.35)},
    no(){tone(0,170,.16,.3,'square',120)},
    move(){for(let i=0;i<5;i++)hiss(i*.13,i%2?420:320,.07,.5)},
    train(){for(let i=0;i<9;i++)hiss(i*.045,2200,.05,.1+i*.025,'bandpass',1500,.6);hiss(.42,2600,.16,.42,'bandpass',1200,.6)},
    build(){for(const t of [0,.17,.34]){tone(t,1180,.12,.13,'triangle',1090);tone(t,1770,.07,.07,'triangle');hiss(t,1900,.04,.26,'bandpass')}},
    set(){tone(0,392,.12,.2,'triangle');tone(.09,523,.2,.2,'triangle')},
    done(){[523,659,784].forEach((f,i)=>tone(i*.09,f,.35,.17,'triangle'))},
    turn(){hiss(0,3200,.16,.13,'bandpass',900,.7,.05);tone(.13,120,.2,.42,'sine',62)},
    battle(){for(let i=0;i<11;i++)hiss(i*.06+Math.random()*.02,2400,.05,.3,'bandpass',900,.9);boom(.28,.75);boom(.72,.9)},
    win(){brass(1.15,294,.16,.16);brass(1.34,392,.16,.16);brass(1.53,494,.5,.18)},
    lose(){brass(1.15,233,.28,.16);brass(1.48,175,.65,.17)},
    alert(){tone(0,880,.12,.25,'triangle');tone(.14,660,.12,.25,'triangle');tone(.28,880,.3,.25,'triangle')},
    spy(){[196,233,277,349].forEach((f,i)=>tone(i*.11,f,.22,.24,'triangle'))},
    far(){boom(.25,.26);boom(.75,.17);boom(1.05,.24)},
    war(){for(const t of [0,1.1]){tone(t,240,.75,.13,'sawtooth',520,.25);tone(t+.55,520,.5,.1,'sawtooth',250,.05)}tone(0,55,1.8,.3,'sine',48,.2)},
    peace(){[262,330,392,523].forEach((f,i)=>tone(i*.12,f,1,.13,'sine',f,.05))},
    fall(){boom(0,.7);brass(.35,196,.4,.15);brass(.8,147,.9,.17)},
    victory(){[[0,392],[.18,392],[.36,392],[.54,523],[.95,494],[1.15,523],[1.35,659]].forEach(([t,f],i)=>brass(t,f,i===6?1.1:.16,.17))}};
  // phones only allow sound after a touch, and pause it again when the app is left
  const wake=()=>{if(!on)return;try{if(!ac)setup(new (window.AudioContext||window.webkitAudioContext)());if(ac.state!=='running')ac.resume().catch(()=>{})}catch(e){}};
  if(typeof document!=='undefined')for(const e of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(e,wake,true);
  return {FX,setup,get on(){return on},play(k){if(!on||!FX[k])return;wake();if(ac)try{FX[k]()}catch(e){}},
    toggle(){on=!on;try{localStorage.setItem('faultlines.sound',on?'on':'off')}catch(e){}if(on)wake();else if(ac)ac.suspend();return on}}
})();
