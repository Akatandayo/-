// ================= 効果音・BGM（「音 ON」を押したときだけ鳴る） =================
const SND={on:false,ac:null,out:null,bus:null,last:{},
  toggle(){this.on=!this.on;
    if(this.on&&!this.ac){try{const AC=window.AudioContext||window.webkitAudioContext;this.ac=new AC();
      this.out=this.ac.createGain();this.out.gain.value=.3;this.out.connect(this.ac.destination);
      this.bus=this.ac.createGain();this.bus.gain.value=.0;this.bus.connect(this.out);}catch(e){this.on=false;}}
    if(this.on&&this.ac&&this.ac.state==='suspended')this.ac.resume();
    BGM.set(this.on?BGM.want:null);return this.on;},
  play(n){if(!this.on||!this.ac||!SFX[n])return;const t=this.ac.currentTime;if(this.last[n]&&t-this.last[n]<.06)return;this.last[n]=t;try{SFX[n](this.ac,t,this.out)}catch(e){}}};
function tone(ac,out,t,{type='sine',f0=440,f1=f0,dur=.15,vol=.3,at=.005}){const o=ac.createOscillator(),g=ac.createGain();o.type=type;
  o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+at);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.02);}
let NOISE=null;
function noise(ac,out,t,{dur=.2,vol=.3,f0=1200,f1=f0,q=1,type='bandpass'}){
  if(!NOISE){NOISE=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=NOISE;fl.type=type;fl.Q.value=q;
  fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl);fl.connect(g);g.connect(out);s.start(t);s.stop(t+dur+.02);}
const SFX={
  hit:(a,t,o)=>{noise(a,o,t,{dur:.09,vol:.35,f0:1800,q:.8});tone(a,o,t,{type:'square',f0:220,f1:80,dur:.08,vol:.08});},
  big:(a,t,o)=>{noise(a,o,t,{dur:.3,vol:.6,f0:900,f1:120,type:'lowpass'});tone(a,o,t,{type:'triangle',f0:140,f1:40,dur:.3,vol:.35});},
  slash:(a,t,o)=>noise(a,o,t,{dur:.14,vol:.35,f0:6000,f1:1500,type:'highpass'}),
  dash:(a,t,o)=>noise(a,o,t,{dur:.3,vol:.3,f0:300,f1:2500,q:2}),
  shoot:(a,t,o)=>tone(a,o,t,{type:'triangle',f0:700,f1:260,dur:.14,vol:.18}),
  rifle:(a,t,o)=>{noise(a,o,t,{dur:.22,vol:.7,f0:2500,f1:200,type:'lowpass'});tone(a,o,t,{type:'square',f0:180,f1:60,dur:.12,vol:.12});},
  zap:(a,t,o)=>{for(let i=0;i<5;i++)tone(a,o,t+i*.03,{type:'sawtooth',f0:rand(900,1600),f1:rand(200,500),dur:.05,vol:.08});},
  mebius:(a,t,o)=>{noise(a,o,t,{dur:.25,vol:.35,f0:500,f1:4000,q:3});tone(a,o,t,{type:'sawtooth',f0:180,f1:520,dur:.22,vol:.08});},
  charge:(a,t,o)=>tone(a,o,t,{type:'sine',f0:300,f1:1400,dur:.45,vol:.1}),
  thunder:(a,t,o)=>{noise(a,o,t,{dur:.6,vol:.7,f0:3000,f1:200,type:'lowpass'});},
  nova:(a,t,o)=>{noise(a,o,t,{dur:.4,vol:.3,f0:5000,f1:800,q:4});tone(a,o,t,{f0:1200,f1:900,dur:.3,vol:.08});},
  blink:(a,t,o)=>tone(a,o,t,{f0:400,f1:1800,dur:.18,vol:.12}),
  guard:(a,t,o)=>tone(a,o,t,{type:'triangle',f0:900,f1:900,dur:.25,vol:.12}),
  heal:(a,t,o)=>{tone(a,o,t,{f0:520,f1:780,dur:.25,vol:.12});tone(a,o,t+.1,{f0:780,f1:1040,dur:.3,vol:.1});},
  glitch:(a,t,o)=>{for(let i=0;i<7;i++)tone(a,o,t+i*.035,{type:'square',f0:rand(80,1600),f1:rand(80,1600),dur:.04,vol:.1});},
  aurora:(a,t,o)=>{for(const f of[392,494,587,740])tone(a,o,t,{f0:f,f1:f*1.01,dur:1.8,vol:.06,at:.5});},
  timestop:(a,t,o)=>{tone(a,o,t,{type:'triangle',f0:1600,f1:200,dur:.9,vol:.12});},
  cutin:(a,t,o)=>{noise(a,o,t,{dur:.28,vol:.3,f0:300,f1:5000,q:1.5});tone(a,o,t+.05,{type:'square',f0:880,f1:880,dur:.08,vol:.06});},
  ko:(a,t,o)=>{tone(a,o,t,{type:'sawtooth',f0:160,f1:30,dur:1.1,vol:.25});noise(a,o,t,{dur:.9,vol:.6,f0:1500,f1:60,type:'lowpass'});},
  ready:(a,t,o)=>tone(a,o,t,{type:'square',f0:440,dur:.12,vol:.08}),
  fight:(a,t,o)=>{tone(a,o,t,{type:'square',f0:660,dur:.1,vol:.09});tone(a,o,t+.1,{type:'square',f0:990,dur:.25,vol:.09});},
  vs:(a,t,o)=>{noise(a,o,t,{dur:.5,vol:.4,f0:200,f1:4000,q:1});tone(a,o,t+.12,{type:'sawtooth',f0:110,f1:55,dur:.6,vol:.18});},
  bell:(a,t,o)=>{for(const[f,v]of[[880,.12],[1320,.06],[1760,.04]])tone(a,o,t,{f0:f,f1:f,dur:1.2,vol:v,at:.002});},
  whoosh:(a,t,o)=>noise(a,o,t,{dur:.45,vol:.25,f0:400,f1:3000,q:.7}),
  win:(a,t,o)=>{[523,659,784,1047].forEach((f,i)=>tone(a,o,t+i*.11,{type:'square',f0:f,dur:.22,vol:.07}));},
  champion:(a,t,o)=>{[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(a,o,t+i*.13,{type:'square',f0:f,dur:.28,vol:.08}));},
};
// BGM：短いループを先読みで鳴らす（battle=戦闘、web=トーナメント表）
const BGM={want:null,cur:null,timer:null,next:0,step:0,
  set(kind){this.want=kind;const ac=SND.ac;if(!ac)return;
    if(!SND.on||!kind){this.stop();return;}
    if(this.cur===kind)return;this.stop();this.cur=kind;this.step=0;this.next=ac.currentTime+.05;
    SND.bus.gain.setTargetAtTime(kind==='battle'?.55:.4,ac.currentTime,.3);
    this.timer=setInterval(()=>this.tick(),25);},
  stop(){if(this.timer)clearInterval(this.timer);this.timer=null;this.cur=null;if(SND.bus&&SND.ac)SND.bus.gain.setTargetAtTime(0,SND.ac.currentTime,.1);},
  tick(){const ac=SND.ac;if(!ac)return;const bpm=this.cur==='battle'?138:92,sp=60/bpm/4;
    while(this.next<ac.currentTime+.12){const i=this.step%32,t=this.next,o=SND.bus;
      if(this.cur==='battle'){
        const root=[55,55,65.4,49][Math.floor(this.step/32)%4];
        if(i%4===0)tone(ac,o,t,{type:'triangle',f0:120,f1:40,dur:.14,vol:.35});
        if(i%8===4)noise(ac,o,t,{dur:.12,vol:.18,f0:1800,q:.6});
        if(i%2===1)noise(ac,o,t,{dur:.03,vol:.05,f0:9000,type:'highpass'});
        if([0,3,6,10,12,14].includes(i%16))tone(ac,o,t,{type:'sawtooth',f0:root,f1:root,dur:sp*1.6,vol:.07});
        if(i%4===2)tone(ac,o,t,{type:'square',f0:root*[4,6,8,6][(i/4|0)%4],dur:sp*.9,vol:.025});
      }else{
        if(i%8===0)tone(ac,o,t,{type:'sine',f0:[220,196,174.6,196][(this.step/32|0)%4],dur:sp*7,vol:.05,at:.2});
        if(i%4===2)tone(ac,o,t,{type:'triangle',f0:[880,988,1175,1319][(i/4|0)%4],dur:sp*2,vol:.018});
      }
      this.step++;this.next+=sp;}}
};
