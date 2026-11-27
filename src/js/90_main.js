// ================= 進行（画面の切り替え）と描画ループ =================
// web: トーナメント表 / vs: 対戦カード紹介 / round: ROUND n → FIGHT! / fight: 戦闘 / ko: 決着演出 / result: 勝者画面
const PH={name:'idle',t:0,scored:false};
let speedMul=1,paused=false,last=0,acc=0,autoNext=true,WEB=null;
function enter(name){PH.name=name;PH.t=0;PH.scored=false;
  if(name==='vs'){SND.play('vs');}
  if(name==='round'){SND.play('bell');}
  if(name==='web'){SND.play('whoosh');}
  BGM.want=(name==='web'||name==='result')?'web':'battle';if(SND.on)BGM.set(BGM.want);
  updateOverlay();}
function pickStage(a,b){const arts=[a,b].filter(id=>CHARS[id].art);return arts.length?pick(arts):null;}
function startMatch(red,blue,opt){newMatch(red,blue,opt);M.stage=pickStage(red.char,blue.char);newRound();camReset();enter('vs');}
function startDuel(){T=null;WEB=null;startMatch(P.duel.red,P.duel.blue,{bo:P.bo,label:P.bo===1?'1本勝負':`${Math.ceil(P.bo/2)}本先取`});}
function startTour(){newTournament(P.tour.on.map(id=>({char:id,skills:lastSk(id)})),P.tour.need,P.tour.bo);G=null;M=null;WEB={cur:tourNext()};enter('web');}
function startTourMatch(){const m=WEB.cur;if(!m)return;const A=T.ent[m.a],B=T.ent[m.b];
  startMatch({char:A.char,skills:A.skills},{char:B.char,skills:B.skills},{bo:m.bo,tour:m,label:stageLabel(m)+(m.bo>1?`（${Math.ceil(m.bo/2)}本先取）`:'')});}
function afterResult(){if(!T){return;}WEB={cur:tourNext()};enter('web');}

// ---- 毎フレームの更新 ----
function update(rdt){const sp=speedMul,k=Math.sqrt(sp);
  const live=PH.name==='fight'||PH.name==='ko';
  PH.t+=rdt*(live?1:k);
  if(live&&G){
    if(G.hitstop>0)G.hitstop-=rdt*k;
    else{let m=sp;if(G.slowmo>0){G.slowmo-=rdt*k;m*=G.slowF;}acc+=rdt*m;let n=0;while(acc>=DT&&n<600){step(DT);acc-=DT;n++;}}
    if(PH.name==='fight'&&G.over)enter('ko');}
  switch(PH.name){
    case 'vs':if(PH.t>2.3)enter('round');break;
    case 'round':if(PH.t>1.35){enter('fight');SND.play('fight');}break;
    case 'ko':{const w=G.over.winner;
      if(!PH.scored&&PH.t>1.1*Math.max(1,k*.6)){PH.scored=true;if(w){M.score[w.team]++;SND.play('win');}else M.draws++;
        for(const t of['red','blue'])for(const[kk,v]of Object.entries(G.stats[t]))M.stats[t][kk]=(M.stats[t][kk]||0)+v;}
      if(PH.t>2.9){const done=M.score.red>=M.need||M.score.blue>=M.need||M.draws>=3;
        if(done){M.winner=M.score.red===M.score.blue?pick(['red','blue']):(M.score.red>M.score.blue?'red':'blue');if(T&&M.tour)tourResult(M.tour,M.winner);enter('result');}
        else{newRound();enter('round');}}
      break;}
    case 'result':if(T&&autoNext&&PH.t>4.2)afterResult();break;
    case 'web':if(T&&T.champ==null&&autoNext&&WEB&&WEB.cur&&PH.t>3.8)startTourMatch();
      if(T&&T.champ!=null&&!PH.champSnd){PH.champSnd=true;SND.play('champion');}break;
  }}

// ---- オーバーレイ（ボタン） ----
function updateOverlay(){const ov=$('#overlay');let h='';
  if(PH.name==='result'){h=T?`<button class="ctl go" data-act="next">トーナメント表へ ▶</button>${autoBox()}`:`<button class="ctl go" data-act="again">もう一度</button><button class="ctl" data-act="back">編成に戻る</button>`;}
  else if(PH.name==='web'&&T){h=T.champ!=null?`<button class="ctl go" data-act="tour">もう一度トーナメント</button><button class="ctl" data-act="back">編成に戻る</button>`:`<button class="ctl go" data-act="play">次の試合へ ▶</button>${autoBox()}`;}
  ov.innerHTML=h;ov.hidden=!h;}
const autoBox=()=>`<label><input type="checkbox" id="autoChk" ${autoNext?'checked':''}> 自動で進む</label>`;
$('#overlay').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='again')startDuel();else if(a==='back')goSetup();else if(a==='next')afterResult();else if(a==='play')startTourMatch();else if(a==='tour')startTour();});
$('#overlay').addEventListener('change',e=>{if(e.target.id==='autoChk')autoNext=e.target.checked;});

// ---- 演出：VS紹介・ROUND・K.O.・勝者 ----
function centerText(txt,x,y,size,fill,opt={}){ctx.save();ctx.translate(x,y);if(opt.rot)ctx.rotate(opt.rot);if(opt.sc)ctx.scale(opt.sc,opt.sc);
  ctx.font=`${size}px ${opt.font||'"Dela Gothic One"'},sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.lineWidth=opt.lw||size*.16;ctx.strokeStyle=opt.stroke||'#000';ctx.globalAlpha=opt.a??1;ctx.strokeText(txt,0,0,opt.maxW);ctx.fillStyle=fill;ctx.fillText(txt,0,0,opt.maxW);ctx.restore();}
function goldGrad(y0,y1){const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#fff6c9');g.addColorStop(.5,'#ffd34d');g.addColorStop(1,'#ff7a2b');return g;}
function drawVsIntro(t){const L=LAY,wide=L.name==='wide';const out=clamp((t-1.95)/.35,0,1);
  ctx.save();ctx.globalAlpha=1-out;ctx.fillStyle='rgba(3,4,10,.82)';ctx.fillRect(0,0,L.VW,L.VH);
  for(const[s,side]of[[G.f[0],-1],[G.f[1],1]]){const C=s.char,team=s.team;const p=ease((t-.05)/.4);
    // 斜めのチーム帯
    ctx.save();const off=(1-p)*L.VW*.6*side;ctx.translate(off,0);ctx.beginPath();
    if(wide){if(side<0){ctx.moveTo(0,0);ctx.lineTo(L.VW*.56,0);ctx.lineTo(L.VW*.44,L.VH);ctx.lineTo(0,L.VH);}else{ctx.moveTo(L.VW*.56,0);ctx.lineTo(L.VW,0);ctx.lineTo(L.VW,L.VH);ctx.lineTo(L.VW*.44,L.VH);}}
    else{if(side<0){ctx.moveTo(0,0);ctx.lineTo(L.VW,0);ctx.lineTo(L.VW,L.VH*.42);ctx.lineTo(0,L.VH*.52);}else{ctx.moveTo(0,L.VH*.52);ctx.lineTo(L.VW,L.VH*.42);ctx.lineTo(L.VW,L.VH);ctx.lineTo(0,L.VH);}}
    ctx.closePath();const gr=wide?ctx.createLinearGradient(side<0?0:L.VW,0,L.VW/2,0):ctx.createLinearGradient(0,side<0?0:L.VH,0,L.VH/2);
    gr.addColorStop(0,TEAM[team].dark);gr.addColorStop(.6,hexA(C.vis.plate[1],.85));gr.addColorStop(1,hexA(TEAM[team].c,.9));ctx.fillStyle=gr;ctx.fill();ctx.clip();
    ctx.globalAlpha=.12;ctx.fillStyle='#fff';for(let i=-L.VH;i<L.VW;i+=22){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+L.VH*.4,L.VH);ctx.lineTo(i+L.VH*.4+6,L.VH);ctx.lineTo(i+6,0);ctx.fill();}
    ctx.globalAlpha=1;
    const sp=getSprite(C,'normal');if(sp){const H=wide?L.VH*.88:L.VH*.44;const k=H/(sp.h*sp.scale);const sx=wide?(side<0?L.VW*.24:L.VW*.76):(side<0?L.VW*.3:L.VW*.7);
      const sy=wide?L.VH*.56:(side<0?L.VH*.26:L.VH*.74);const fl=((side<0?1:-1)*sp.nat)<0?-1:1;const drift=(t*10)*-side;
      drawSpriteAt(sp,sx+drift,sy,fl,{k,glow:sp.glow[team],glowA:.8});}
    ctx.restore();
    // 名前
    const q=ease((t-.3)/.35);const nx=wide?(side<0?L.VW*.24:L.VW*.76):(side<0?L.VW*.66:L.VW*.34),ny=wide?L.VH*.86:(side<0?L.VH*.36:L.VH*.62);
    ctx.save();ctx.globalAlpha=q*(1-out);ctx.translate((1-q)*-side*-80,0);drawCharName(C,nx,ny,wide?54:40,'center',wide?440:300,{en:true});ctx.restore();}
  // VS
  const v=t-.45;if(v>0){const sc=1+2.4*(1-ease(v/.18));ctx.save();ctx.globalAlpha=(1-out)*clamp(v*8,0,1);
    const cx=L.VW/2,cy=wide?L.VH*.46:L.VH*.47;
    ctx.strokeStyle='rgba(255,240,180,.9)';ctx.lineWidth=4;ctx.shadowColor='#ffd34d';ctx.shadowBlur=20;ctx.beginPath();ctx.moveTo(cx+40,cy-170);ctx.lineTo(cx-10,cy-30);ctx.lineTo(cx+20,cy-10);ctx.lineTo(cx-40,cy+170);ctx.stroke();ctx.shadowBlur=0;
    centerText('VS',cx,cy,wide?110:96,goldGrad(cy-50,cy+50),{sc,rot:-.1,lw:14,stroke:'#1a0c02'});ctx.restore();}
  if(M.label){ctx.save();ctx.globalAlpha=clamp((t-.6)*4,0,1)*(1-out);ctx.font='800 18px "M PLUS 1p",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const w=ctx.measureText(M.label).width+36;pill(L.VW/2-w/2,(wide?34:28)-16,w,32);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fill();ctx.fillStyle='#ffd34d';ctx.fillText(M.label,L.VW/2,wide?34:28);ctx.restore();}
  ctx.restore();}
function drawRoundIntro(t){const L=LAY;const cy=LAY.acy;const fight=t>.75;const lt=fight?t-.75:t;const sc=1+1.4*(1-ease(lt/.18));const a=fight?clamp((1.35-t)*5,0,1):clamp(t*6,0,1);
  ctx.fillStyle=`rgba(3,4,10,${fight?.15:.35})`;ctx.fillRect(0,0,L.VW,L.VH);
  if(fight)centerText('FIGHT!',L.VW/2,cy,L.name==='wide'?84:68,goldGrad(cy-40,cy+40),{sc,a,lw:12,stroke:'#1a0c02'});
  else centerText(M.bo>1?`ROUND ${M.round}`:'READY',L.VW/2,cy,L.name==='wide'?84:62,'#ffffff',{sc,a,lw:11});}
function drawKO(t){const L=LAY,cy=LAY.acy,w=G.over.winner;const ko=G.over.how==='KO';
  const a=clamp(t*6,0,1)*(1-clamp((t-2.5)*3,0,1));const sc=1+2.2*(1-ease(t/.2));
  ctx.fillStyle=`rgba(3,4,10,${.35*clamp(t*3,0,1)})`;ctx.fillRect(0,0,L.VW,L.VH);
  centerText(ko?'K.O.':'TIME UP',L.VW/2,cy-20,L.name==='wide'?120:84,ko?'#ff3b4e':'#ffffff',{sc,a,rot:-.06,lw:14,stroke:'#120002'});
  if(t>1.1){const p=ease((t-1.1)/.3);ctx.save();ctx.globalAlpha=a*p;
    const txt=w?`${w.name} がラウンドを取った`:'引き分け';ctx.font='800 20px "M PLUS 1p",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=5;ctx.strokeStyle='#000';ctx.strokeText(txt,L.VW/2,cy+52);ctx.fillStyle=w?TEAM[w.team].c2:'#fff';ctx.fillText(txt,L.VW/2,cy+52);
    ctx.translate(L.VW/2,cy+100);const pop=1+.5*(1-ease((t-1.1)/.25));ctx.scale(pop,pop);drawScore(0,0,true);ctx.restore();}}
function drawResult(t){const L=LAY,wide=L.name==='wide';const team=M.winner,s=G.f.find(f=>f.team===team)||G.f[0],C=s.char;const a=ease(t/.4);
  ctx.save();ctx.globalAlpha=a;ctx.fillStyle='rgba(3,4,10,.84)';ctx.fillRect(0,0,L.VW,L.VH);
  const cx=wide?L.VW*.3:L.VW/2,cy=wide?L.VH*.5:L.VH*.3;
  const R=ctx.createRadialGradient(cx,cy,10,cx,cy,wide?320:240);R.addColorStop(0,hexA(TEAM[team].c,.45));R.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=R;ctx.fillRect(0,0,L.VW,L.VH);
  for(let i=0;i<16;i++){const an=vt*.3+i/16*Math.PI*2;ctx.strokeStyle='rgba(255,230,150,.08)';ctx.lineWidth=16;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(an)*600,cy+Math.sin(an)*600);ctx.stroke();}
  const sp=getSprite(C,'normal');if(sp){const k=(wide?L.VH*.78:L.VH*.36)/(sp.h*sp.scale);drawSpriteAt(sp,cx+(1-ease(t/.5))*-200,cy+(wide?10:0),1,{k,glow:sp.glow.gold,glowA:.8});}
  ctx.restore();
  const tx=wide?L.VW*.66:L.VW/2;let ty=wide?L.VH*.2:L.VH*.56;
  centerText('WINNER',tx,ty,wide?30:24,'#ffd34d',{font:'"Bebas Neue"',lw:5,a});
  ctx.save();ctx.globalAlpha=a;drawCharName(C,tx,ty+(wide?52:44),wide?52:40,'center',wide?520:440,{en:true});ctx.restore();
  ctx.save();ctx.globalAlpha=a;ctx.translate(tx,ty+(wide?122:104));drawScore(0,0,true);ctx.restore();
  // ダメージ内訳（試合全体）
  ty+=wide?160:136;const colW=wide?240:230,gap=16,x0=tx-colW-gap/2;
  G.f.forEach((f,i)=>{const st=M.stats[f.team];const rows=Object.entries(st).filter(([k])=>k!=='self').sort((p,q)=>q[1]-p[1]).slice(0,4);const tot=rows.reduce((p,[,v])=>p+v,0)||0;
    const x=x0+i*(colW+gap);ctx.save();ctx.globalAlpha=a;rrect(x,ty,colW,30+rows.length*22+8,10);ctx.fillStyle='rgba(10,13,28,.9)';ctx.fill();ctx.strokeStyle=hexA(f.color,.8);ctx.lineWidth=1.5;ctx.stroke();
    ctx.font='800 13px "M PLUS 1p",sans-serif';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle=TEAM[f.team].c2;ctx.fillText(f.name,x+10,ty+16,colW-80);
    ctx.textAlign='right';ctx.fillStyle='#fff';ctx.font='15px "DotGothic16",monospace';ctx.fillText(String(tot),x+colW-10,ty+16);
    rows.forEach(([k,v],j)=>{const ti=tagInfo(k);const y=ty+40+j*22;ctx.fillStyle=hexA(f.color,.35);ctx.fillRect(x+10,y+7,(colW-20)*v/(tot||1),3);
      ctx.textAlign='left';ctx.font='500 12px "M PLUS 1p",sans-serif';ctx.fillStyle='rgba(220,226,255,.9)';ctx.fillText(`${ti.icon} ${ti.name}`,x+10,y,colW-70);
      ctx.textAlign='right';ctx.font='13px "DotGothic16",monospace';ctx.fillStyle='#fff';ctx.fillText(String(v),x+colW-10,y);});
    ctx.restore();});}
// 大技のカットイン（画面を横切る帯）
function drawCutin(c){const s=c.s,red=s.team==='red',dir=red?1:-1,L=LAY,wide=L.name==='wide';
  const inP=ease(c.t/.16),outP=c.t>c.dur-.18?ease((c.t-(c.dur-.18))/.18):0;const cy=wide?L.acy:L.acy;const bh=(wide?150:124)*inP*(1-outP);if(bh<1)return;
  ctx.save();ctx.fillStyle=`rgba(0,0,0,${.3*inP*(1-outP)})`;ctx.fillRect(0,0,L.VW,L.VH);
  const sk=22;ctx.beginPath();ctx.moveTo(0,cy-bh/2+sk);ctx.lineTo(L.VW,cy-bh/2-sk);ctx.lineTo(L.VW,cy+bh/2-sk);ctx.lineTo(0,cy+bh/2+sk);ctx.closePath();
  const gr=ctx.createLinearGradient(red?0:L.VW,0,red?L.VW:0,0);gr.addColorStop(0,s.color);gr.addColorStop(.4,s.char.vis.plate[1]);gr.addColorStop(1,'#06050d');ctx.fillStyle=gr;ctx.fill();ctx.save();ctx.clip();
  ctx.strokeStyle='rgba(255,255,255,.2)';ctx.lineWidth=2;for(let i=0;i<18;i++){const ly=cy-bh/2+((i*37)%bh);const lx=((i*97+c.t*1900*dir)%(L.VW+200)+L.VW+200)%(L.VW+200)-100;ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(lx+110*dir,ly);ctx.stroke();}
  const sp=getSprite(s.char,s.char.art&&s.char.art.attack?'attack':'normal');
  if(sp){const ax=(red?L.VW*.2:L.VW*.8)+(1-ease(c.t/.22))*-400*dir+c.t*16*dir;const k=(wide?230:190)/(sp.h*sp.scale);const fl=(dir*sp.nat)<0?-1:1;
    drawSpriteAt(sp,ax,cy+20,fl,{k});}
  ctx.restore();
  ctx.strokeStyle='#ffffffcc';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,cy-bh/2+sk);ctx.lineTo(L.VW,cy-bh/2-sk);ctx.moveTo(0,cy+bh/2+sk);ctx.lineTo(L.VW,cy+bh/2-sk);ctx.stroke();
  const tx=(red?L.VW-28:28)+(1-ease((c.t-.06)/.22))*240*dir;ctx.textAlign=red?'right':'left';ctx.textBaseline='middle';ctx.globalAlpha=(1-outP)*clamp((c.t-.04)*8,0,1);
  let y=cy-(c.quote?20:2)+(c.label?12:0);
  if(c.label){ctx.font='800 20px "M PLUS 1p",sans-serif';ctx.fillStyle='#ffd34d';ctx.lineWidth=4;ctx.strokeStyle='#000';ctx.strokeText(c.label,tx,y-42);ctx.fillText(c.label,tx,y-42);}
  ctx.font=`${wide?52:38}px "Dela Gothic One",sans-serif`;ctx.lineWidth=8;ctx.strokeStyle='#000';ctx.strokeText(c.name,tx,y,wide?560:330);ctx.fillStyle='#fff';ctx.fillText(c.name,tx,y,wide?560:330);
  if(c.quote){ctx.font=`800 ${wide?19:15}px "M PLUS 1p",sans-serif`;ctx.fillStyle='#f0e6ff';ctx.lineWidth=4;
    const lines=c.quote.split(/(?<=。|！！)/);lines.forEach((ln,i)=>{const ly=y+34+i*22;ctx.strokeText(ln,tx,ly,wide?600:360);ctx.fillText(ln,tx,ly,wide?600:360);});}
  ctx.restore();}
function drawScreenFx(){const g=G,L=LAY;
  if(g.glitchScreen>0&&!REDUCED){const a=g.glitchScreen/.3,v=L.view;
    for(let i=0;i<7;i++){const y=rand(v[1],v[1]+v[3]-30),h=rand(4,28),dx=rand(-26,26)*a;ctx.drawImage(cv,0,y*PX,cv.width,h*PX,dx,y,L.VW,h);}
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.18*a;ctx.fillStyle='#ff00e6';ctx.fillRect(0,rand(v[1],v[1]+v[3]),L.VW,rand(10,40));
    ctx.fillStyle='#00fff0';ctx.fillRect(0,rand(v[1],v[1]+v[3]),L.VW,rand(10,40));ctx.restore();}
  if(g.flash>0){ctx.fillStyle=`rgba(255,255,255,${Math.min(1,g.flash/.35)*.7})`;ctx.fillRect(0,0,L.VW,L.VH);}
  if(g.timeStop){ctx.save();ctx.font='800 20px "M PLUS 1p",sans-serif';ctx.textAlign='center';ctx.fillStyle='#e9dcff';ctx.lineWidth=4;ctx.strokeStyle='#000';
    const y=L.view[1]+28;ctx.strokeText('⏳ '+g.timeStop.t.toFixed(1),L.VW/2,y);ctx.fillText('⏳ '+g.timeStop.t.toFixed(1),L.VW/2,y);ctx.restore();}
  if(g.sdBanner>0&&!g.over){const e=1.8-g.sdBanner;const a=clamp(e*6,0,1)*clamp(g.sdBanner*4,0,1);const sc=1+1.5*(1-ease(e/.2));const cy=L.acy;
    ctx.save();ctx.globalAlpha=a;ctx.fillStyle='rgba(60,0,0,.55)';ctx.fillRect(0,cy-64,L.VW,128);ctx.restore();
    centerText('SUDDEN DEATH',L.VW/2,cy-8,L.name==='wide'?64:44,'#ff5a4e',{sc,a,lw:9,maxW:L.VW-40});
    ctx.save();ctx.globalAlpha=a;ctx.font='800 18px "M PLUS 1p",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffd9d5';ctx.fillText('ここから与ダメージがどんどん上がる！',L.VW/2,cy+44);ctx.restore();}}

function render(rdt){ctx.setTransform(PX,0,0,PX,0,0);ctx.imageSmoothingQuality='high';
  if(PH.name==='web'){drawWeb({t:PH.t,cur:WEB&&WEB.cur});return;}
  if(!G){drawBg();return;}
  if(PH.name==='fight'||PH.name==='ko'||PH.name==='round')camUpdate(rdt);
  drawBg();worldBegin();drawWorld();ctx.restore();
  if(PH.name!=='result'){drawCalls();drawPops();}
  for(const c of G.cutins)drawCutin(c);
  drawScreenFx();
  if(PH.name!=='vs')drawHUD();
  if(PH.name==='vs')drawVsIntro(PH.t);else if(PH.name==='round')drawRoundIntro(PH.t);else if(PH.name==='ko')drawKO(PH.t);else if(PH.name==='result')drawResult(PH.t);}

// ---- ループ・操作 ----
function frame(t){const rdt=Math.min(.05,(t-last)/1000||0);last=t;
  if(!$('#battle').hidden){if(!paused){vt+=rdt;update(rdt);}render(paused?0:rdt);}
  requestAnimationFrame(frame);}
function showBattle(on){$('#setup').hidden=on;$('#battle').hidden=!on;document.body.classList.toggle('watching',on);if(on){resizeStage();window.scrollTo(0,0);}}
function goSetup(){G=null;M=null;T=null;WEB=null;PH.name='idle';BGM.stop();$('#overlay').hidden=true;showBattle(false);renderSetup();}
$('#startBtn').onclick=()=>{showBattle(true);paused=false;$('#pauseBtn').textContent='一時停止';if(P.mode==='tour')startTour();else startDuel();};
$('#backBtn').onclick=goSetup;
$('#pauseBtn').onclick=e=>{paused=!paused;e.currentTarget.textContent=paused?'再開':'一時停止';};
$('#sndBtn').onclick=e=>{const on=SND.toggle();e.currentTarget.textContent=on?'音 ON':'音 OFF';e.currentTarget.setAttribute('aria-pressed',on);};
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{speedMul=+b.dataset.speed;document.querySelectorAll('[data-speed]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
window.addEventListener('resize',()=>{if(!$('#battle').hidden)resizeStage();});
// 書体の読み込み（キャンバスの文字は読み込み後に描き直す）
if(document.fonts){for(const C of Object.values(CHARS))document.fonts.load(`30px ${C.vis.font}`,C.name).catch(()=>{});
  for(const f of['30px "Dela Gothic One"','20px "DotGothic16"','20px "Bebas Neue"','800 14px "M PLUS 1p"','500 11px "M PLUS 1p"'])document.fonts.load(f,'VS0123456789ABCあ').catch(()=>{});
  document.fonts.ready.then(()=>{for(const k in WRAP)delete WRAP[k];});}
// 画像が読み込めたら編成画面のサムネイルを作り直す
Promise.all(Object.values(IMGS).map(i=>i.decode?i.decode().catch(()=>{}):Promise.resolve())).then(()=>{for(const k in THUMB)delete THUMB[k];for(const k in FACES)delete FACES[k];if(!$('#setup').hidden)renderSetup();});
renderSetup();showBattle(false);requestAnimationFrame(frame);

// ---- 動作確認用 ----
window.BB={get G(){return G},get M(){return M},get T(){return T},get PH(){return PH},loadout:{red:{char:'swordsman',skills:['slash','rush','dash']},blue:{char:'mage',skills:['fire','thunder','timestop']}},
  newGame(){newMatch(this.loadout.red,this.loadout.blue,{bo:1});newRound();return G;},step,SKILLS,CHARS,BAL,
  render:()=>render(0),newTournament,tourNext,tourResult,enter,startTourMatch,startDuel,startTour,P,
  setSpeed:v=>{speedMul=v;},setAuto:v=>{autoNext=v;}};
