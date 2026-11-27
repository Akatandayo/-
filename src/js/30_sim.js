// ================= 試合とラウンド =================
// M: 試合（何本先取かの勝負）/ G: いま戦っているラウンド
let M=null, G=null;

function makeFighter(team,spec,x,y){
  const C=CHARS[spec.char];const a=rand(0,Math.PI*2);
  const ids=[...new Set([...spec.skills.filter(id=>C.skills.includes(id)),...(C.passives||[])])];
  return {team,color:TEAM[team].c,char:C,name:C.name,x,y,vx:Math.cos(a)*C.speed,vy:Math.sin(a)*C.speed,
    r:C.r,speed:C.speed,hp:C.hp,maxHp:C.hp,shownHp:C.hp,contact:C.contact,
    skills:ids.map(id=>({id,def:SKILLS[id],cd:SKILLS[id].openCd!=null?SKILLS[id].openCd:SKILLS[id].cd*rand(.3,.7),used:false,fired:0,flash:0})),
    castLock:0,rushT:0,rushTick:0,dashT:0,lungeT:0,glitchT:0,boundT:0,guardT:0,slowT:0,frozenT:0,flash:0,trail:[],calls:[],hitBy:0,
    poseT:0,poseFlash:0,upsetT:0,counterT:0,bigHitT:0,sealT:0,evadeT:0,flowerT:0,beastT:0,aimT:0,tuskT:0,ammo:BAL.ammo,boundLabel:'拘束',
    // 見た目用
    face:team==='red'?1:-1,squash:0,bob:rand(0,6),hurtT:0};
}

// 試合を作る（spec = {char, skills}）
function newMatch(red,blue,opt={}){
  M={red:{char:red.char,skills:[...red.skills]},blue:{char:blue.char,skills:[...blue.skills]},
    bo:opt.bo||1,need:Math.ceil((opt.bo||1)/2),score:{red:0,blue:0},round:0,draws:0,winner:null,
    stats:{red:{},blue:{}},theme:opt.theme??Math.floor(Math.random()*THEMES.length),label:opt.label||'',tour:opt.tour||null};
  return M;
}

function newRound(){
  M.round++;
  const a=makeFighter('red',M.red,ARENA.cx-150,ARENA.cy+150),b=makeFighter('blue',M.blue,ARENA.cx+150,ARENA.cy-150);
  a.foe=b;b.foe=a;
  G={f:[a,b],proj:[],strikes:[],rings:[],parts:[],pops:[],auroras:[],auroraBg:0,slashes:[],cutins:[],glitchFx:[],
    sparks:[],flurry:[],ghosts:[],glyphs:[],strokes:[],zaps:[],shardsL:[],feedList:[],
    time:0,shake:0,timeStop:null,over:null,overT:0,tick:0,
    // 以下は演出用（実時間で消化。BB.step によるシミュレーションには影響しない）
    hitstop:0,slowmo:0,slowF:1,flash:0,glitchScreen:0,
    stats:{red:{},blue:{}},sd:false,sdBanner:0,
    sdMul(){return G.time<BAL.sdStart?1:1+(G.time-BAL.sdStart)/12;},
    sfx(n){SND.play(n);},
    damage(t,d,src,o={}){
      if(G.over)return;
      if(src!==t&&t.evadeT>0&&!o.raw2){G.popup(t,'回避','#ffffff',false);G.burst(t.x,t.y,'#ffffff',6);return 'evade';}   // 鳥：必ず回避
      if(src!==t&&src.flowerT>0)d*=BAL.flower;   // 花：与ダメージ増
      if(src!==t){if(o.tag!=='aurora')d*=BAL.dmg;d*=G.sdMul();if(t.frozenT>0)d*=BAL.tsDmg;}   // 全体倍率（ユーザー指定値のオーロラ100・Glitch自傷150は対象外）／時間停止中の敵は被ダメージ増
      if(t.guardT>0&&!o.pierce){d*=1-BAL.guardCut;G.burst(t.x,t.y,'#ffffff',6);
        if(src!==t&&t.counterT<=0&&t.hp>0&&dist(t,src)<t.r+src.r+70){t.counterT=BAL.counterCd;G.slashFx(t,src,1);const dd=Math.round(BAL.counter*BAL.dmg*G.sdMul());   // 見切り：斬り返し（CTあり）
          src.hp=Math.max(0,src.hp-dd);src.flash=.12;src.hurtT=.25;G.stats[t.team].guard=(G.stats[t.team].guard||0)+dd;G.popup(src,'-'+dd,TEAM[src.team].c2,false);
          G.sfx('slash');if(src.hp<=0){G.finish(t,'KO');return;}}}
      d=Math.round(d);t.hp=Math.max(0,t.hp-d);t.flash=.12;t.hurtT=.25;
      const tag=src===t?'self':(o.tag||'contact');const st=G.stats[src===t?t.team:src.team];st[tag]=(st[tag]||0)+d;
      const big=d>=120;
      // 大技の直後0.3秒は体当たりの小さな数字を出さない（ダメージは入る）。MISS の自傷は呼び出し側で1つにまとめて表示
      if(o.tag!=='contact'&&d>=60)t.bigHitT=.3;
      if(!o.noPop&&!(o.tag==='contact'&&t.bigHitT>0))G.popup(t,'-'+d,big?'#ffd34d':TEAM[t.team].c2,big,d);
      G.shake=Math.min(14,G.shake+d*.05);G.burst(t.x,t.y,src===t?'#ff5a4e':(src.char.vis.accent||src.color),Math.min(22,4+d/9));
      if(src!==t&&o.tag!=='contact')G.spark(t.x,t.y,d);
      if(d>=35)G.splat(t.x+rand(-10,10),t.y+rand(-10,10),Math.min(46,10+d/6),src===t?'#7a1020':(src.char.vis.accent||src.color));
      if(d>=60){G.hitstop=Math.max(G.hitstop,Math.min(.13,.03+d/2600));G.rings.push({x:t.x,y:t.y,r:t.r,max:t.r+30+d/5,t:0,color:'#ffffffcc',speed:520});}
      G.sfx(big?'big':'hit');
      if(o.kb&&!stuck(t)){const[nx,ny]=norm(t.x-src.x,t.y-src.y);t.vx=nx*o.kb;t.vy=ny*o.kb;}
      if(t.hp<=0)G.finish(t.foe,'KO');   // 自傷で倒れた場合も相手の勝ち
    },
    heal(s,n,c){s.hp=Math.min(s.maxHp,s.hp+n);G.popup(s,'+'+n,'#5be3a1',true);G.burst(s.x,s.y,c,18);
      G.rings.push({x:s.x,y:s.y,r:s.r,max:s.r+40,t:0,color:c,speed:160});
      for(let i=0;i<10;i++)G.parts.push({x:s.x+rand(-26,26),y:s.y+rand(-10,30),vx:rand(-10,10),vy:-rand(60,140),t:0,max:rand(.5,.9),c,s:rand(2,4),up:true});},
    shoot(s,f,o){let tx=f.x,ty=f.y;if(o.lead){const tt=dist(s,f)/o.speed,k=o.lead===true?.6:o.lead;tx+=f.vx*tt*k;ty+=f.vy*tt*k;}   // lead: 偏差射撃の強さ
      const[nx,ny]=norm(tx-s.x,ty-s.y);G.proj.push({owner:s,x:s.x+nx*s.r,y:s.y+ny*s.r,vx:nx*o.speed,vy:ny*o.speed,r:o.r,dmg:o.dmg,kind:o.kind,color:o.color,tag:o.tag,onHit:o.onHit,a:Math.atan2(ny,nx),life:3,t:0});},
    threatened(s,f){if(f.dashT>0||f.rushT>0)return dist(s,f)<200;
      return G.proj.some(p=>p.owner===f&&dist(p,s)<150)||G.strikes.some(k=>k.owner===f&&!k.done&&dist(k,s)<k.r+s.r);},
    slashFx(s,f,big){const a=Math.atan2(f.y-s.y,f.x-s.x);G.slashes.push({o:s,a,t:0,max:.24,big,color:s.char.vis.accent||'#fff'});},
    burst(x,y,c,n,sp=1){for(let i=0;i<n;i++){const a=rand(0,Math.PI*2),v=rand(60,320)*sp;G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,max:rand(.25,.6)*(sp>1?1.6:1),c,s:rand(2,4.5)*(sp>1?1.4:1)});}},
    // ダメージ数字：被弾した側のチーム色で「-120」。連撃の小さな数字は直前のものに合算
    popup(t,txt,c,big,v){
      if(v&&!big){const m=G.pops.find(p=>p.tg===t&&p.num&&!p.big&&p.t<.2&&p.c===c);if(m){m.num+=v;m.txt='-'+m.num;m.t=Math.min(m.t,.05);return;}}
      G.pops.push({x:t.x+rand(-24,24),y:t.y-rand(12,46),vx:rand(-22,22),vy:-rand(36,64),txt,c,big,t:0,tg:t,num:v||0});},
    spark(x,y,d){G.sparks.push({x,y,t:0,max:.2,n:d>=60?9:6,len:d>=60?46:28,rot:rand(0,6)});},
    splat(x,y,r,c){stampSplat(x,y,r,c);},
    shards(x,y,c,n){for(let i=0;i<n;i++){const a=i/n*Math.PI*2+rand(-.1,.1),v=rand(260,420);G.shardsL.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,a,t:0,max:.45,c});}},
    ghost(s){G.ghosts.push({c:s.char,pose:s.poseT>0,face:s.face,x:s.x,y:s.y,t:0,max:.45,color:s.color});},
    codeRain(s){for(let i=0;i<16;i++)G.glyphs.push({x:s.x+rand(-40,40),y:s.y+rand(-20,40),vx:0,vy:-rand(50,110),ch:Math.random()<.5?'0':'1',t:-rand(0,.3),max:.9,c:'#7dffd0',sz:rand(12,18)});},
    petals(s,ch,n){for(let i=0;i<n;i++){const a=rand(0,Math.PI*2);G.glyphs.push({x:s.x+Math.cos(a)*30,y:s.y+Math.sin(a)*30,vx:Math.cos(a)*rand(30,90),vy:Math.sin(a)*rand(30,90)-30,ch,t:-rand(0,.2),max:1.1,sz:rand(13,19),spin:rand(-4,4)});}},
    brush(s){G.strokes.push({x:s.x,y:s.y,r:s.r+26,a:rand(0,6),t:0,max:.6});},
    zap(s,f){G.zaps.push({a:s,b:f,t:0,max:.35});for(let i=0;i<10;i++)G.parts.push({x:f.x+rand(-f.r,f.r),y:f.y+rand(-f.r,f.r),vx:rand(-80,80),vy:rand(-80,80),t:0,max:.3,c:'#bfe8ff',s:rand(2,3.5)});},
    flurryFx(s,f){const a0=Math.atan2(f.y-s.y,f.x-s.x);for(let i=0;i<3;i++)G.flurry.push({x:f.x+rand(-34,34),y:f.y+rand(-44,30),a:a0+rand(-.7,.7),t:-i*.03,max:.26,len:rand(46,76),c:s.char.vis.accent});},
    feed(s,icon,text){G.feedList.unshift({team:s.team,icon,text,t:0});if(G.feedList.length>4)G.feedList.length=4;},
    // カットイン：大技だけ（チーム側の帯が画面を横切る）
    cutin(s,info,full){
      if(!full)return;
      G.cutins=G.cutins.filter(c=>c.s!==s);
      G.cutins.push({s,...info,t:0,dur:1.0});
      if(s.char.art&&s.char.art.attack){if(s.poseT<=0)s.poseFlash=.18;s.poseT=Math.max(s.poseT,1.4);}   // カットイン中は必ず攻撃時の絵
      G.slowmo=Math.max(G.slowmo,.4);G.slowF=.3;G.sfx('cutin');
    },
    finish(w,how){if(G.over)return;G.over={winner:w,how};G.timeStop=null;G.cutins=[];
      for(const f of G.f){f.frozenT=0;f.poseT=0;f.boundT=0;f.tuskT=0;f.aimT=0;}
      const L=w&&w.foe;
      if(how==='KO'&&L){G.flash=.35;G.slowmo=1.1;G.slowF=.2;G.hitstop=.14;G.shake=18;
        const[nx,ny]=norm(L.x-w.x,L.y-w.y);L.vx=nx*620;L.vy=ny*620;L.koSpin=rand(-9,9);
        G.burst(L.x,L.y,L.color,40,1.8);G.burst(L.x,L.y,'#ffffff',24,1.5);G.splat(L.x,L.y,60,w.char.vis.accent||w.color);
        for(let i=0;i<3;i++)G.rings.push({x:L.x,y:L.y,r:L.r+i*24,max:420+i*120,t:0,color:i?L.color:'#ffffff',speed:900-i*200});
        G.sfx('ko');}
    }
  };
  resetDecals();
  return G;
}

// 技の発動（立ち絵の切替・カットイン・効果音・カードの点滅もここで一括処理）
function cast(s,k,g,viaUpset){
  const d=k.def;g.cutinQuote=null;d.use(s,s.foe,g);k.fired=(k.fired||0)+1;k.flash=1;
  if(d.sfx)g.sfx(d.sfx);
  if(d.atk&&s.char.art&&s.char.art.attack){if(s.poseT<=0)s.poseFlash=.18;s.poseT=Math.max(s.poseT,d.big||viaUpset?1.7:1.1);}
  if(!/^(kachou|choujuu)$/.test(d.id))g.feed(s,d.icon,d.name);   // 花鳥風月・鳥獣戯画は選んだ能力のほうを流す
  const info={name:d.name,icon:d.icon,quote:d.big?(g.cutinQuote||d.quote):null,label:viaUpset?'{番狂わせ}発動！':null};   // 台詞は全面カットインの技だけ
  if(d.big||viaUpset)g.cutin(s,info,true);
}
function useSkills(s,g){
  if(s.frozenT>0||s.boundT>0||s.sealT>0||s.castLock>0||s.rushT>0||s.glitchT>0||s.aimT>0)return;
  for(const k of s.skills){
    if(k.cd>0||k.used)continue;
    if(k.def.can(s,s.foe,g)){
      s.calls.push({txt:k.def.icon+' '+k.def.name,t:0});
      if(k.def.id==='upset'){k.fired++;k.flash=1;g.feed(s,k.def.icon,k.def.name);k.def.use(s,s.foe,g);}else cast(s,k,g,false);
      k.cd=k.def.cdAfter?k.def.cdAfter(s):k.def.cd;k.cdMax=k.cd;if(k.def.once)k.used=true;s.castLock=.25;
      if(s.tuskT>0)s.tuskTick=0;   // 牙：技を使うたびに穴が回り、持続ダメージが即座に進む
      break;}
  }
}

// Glitch の判定距離・オーロラの漂う強さは BAL.reach / BAL.pull
const stuck=s=>s.frozenT>0||s.boundT>0;
function resolveGlitch(s,f,g){
  g.glitchFx.push({x:(s.x+f.x)/2,y:(s.y+f.y)/2,t:0});g.glitchScreen=.3;
  if(dist(s,f)<s.r+f.r+BAL.reach&&f.hp>0){g.damage(f,BAL.glitch,s,{tag:'glitch'});if(!g.over){f.boundT=BAL.bind;f.boundLabel='拘束';f.rushT=0;f.dashT=0;f.vx=f.vy=0;}}
  else{g.popup(s,'MISS -'+BAL.glitchSelf,'#ff5a4e',true);g.damage(s,BAL.glitchSelf,s,{noPop:true});}
}
function step(dt){
  const g=G;
  if(g.over)g.overT+=dt; else g.time+=dt;
  if(g.timeStop){g.timeStop.t-=dt;if(g.timeStop.t<=0)g.timeStop=null;}
  if(!g.over&&!g.sd&&g.time>=BAL.sdStart){g.sd=true;g.sdBanner=1.8;g.shake+=8;g.sfx('cutin');}
  g.sdBanner=Math.max(0,g.sdBanner-dt);
  if(!g.over&&g.time>=TIME_LIMIT){const[a,b]=g.f;const pa=a.hp/a.maxHp,pb=b.hp/b.maxHp;
    g.finish(pa===pb?null:pa>pb?a:b,'TIME');}

  g.tick++;   // 処理順を毎tick入れ替えて、赤→青の固定順による有利不利をなくす
  for(const s of (g.tick&1?[g.f[1],g.f[0]]:g.f)){
    s.flash=Math.max(0,s.flash-dt);s.poseFlash=Math.max(0,s.poseFlash-dt);s.hurtT=Math.max(0,s.hurtT-dt);s.squash=Math.max(0,s.squash-dt);
    for(const k of s.skills)k.flash=Math.max(0,k.flash-dt*1.6);
    if(s.frozenT>0){s.frozenT-=dt;continue;}       // 時間停止中：何も進まない
    if(s.poseT>0){s.poseT-=dt;if(s.poseT<=0)s.poseFlash=.12;}
    if(g.over&&s.hp<=0){s.vx*=.97;s.vy*=.97;s.x+=s.vx*dt;s.y+=s.vy*dt;continue;}   // やられた側は吹き飛ぶ
    const ts=g.timeStop&&g.timeStop.by===s?2:1;   // 自分の時間停止中は（時間停止以外の）CTが2倍速
    for(const k of s.skills)k.cd=Math.max(0,k.cd-dt*(k.id==='timestop'||k.id==='heal'?1:ts));   // 時間停止・ヒール自身は加速しない
    s.sealT-=dt;s.evadeT-=dt;s.flowerT-=dt;s.beastT-=dt;
    if(s.beastT>0)for(const k of s.skills)k.cd=Math.max(0,k.cd-dt*.8);   // 獣：CT1.8倍速
    // ライフル：狙いを付け終えたら超高速弾を撃つ
    if(s.aimT>0){s.aimT-=dt;if(s.aimT<=0&&!g.over&&s.boundT<=0){g.shoot(s,s.foe,{speed:1500,r:7,dmg:BAL.rifle,kind:'bullet',color:'#ff4d6d',lead:.6,tag:'rifle'});g.sfx('rifle');
      g.rings.push({x:s.x,y:s.y,r:6,max:40,t:0,color:'#ffb3c0',speed:260});s.muzzle=.08;}}
    // 牙(タスク) ACT4：持続ダメージが倍々に増える（貫通）
    if(s.tuskT>0&&!g.over){s.tuskTick-=dt;if(s.tuskTick<=0){s.tuskTick=BAL.tuskTick;const by=s.tuskBy;
      g.damage(s,BAL.tusk*Math.pow(2,s.tuskN),by,{tag:'tuskDot',pierce:true,raw2:true});s.tuskN++;
      g.rings.push({x:s.x,y:s.y,r:4,max:s.r+8+s.tuskN*3,t:0,color:'#ffcf4a',speed:120});
      if(s.tuskN>=BAL.tuskN)s.tuskT=0;}}
    s.castLock-=dt;s.bigHitT-=dt;s.guardT-=dt;s.upsetT-=dt;s.counterT-=dt;s.slowT-=dt;s.dashT-=dt;s.lungeT-=dt;s.hitBy-=dt;if(s.muzzle>0)s.muzzle-=dt;
    if(s.glitchT>0){s.glitchT-=dt;if(s.glitchT<=0&&!g.over)resolveGlitch(s,s.foe,g);}
    if(s.boundT>0){s.boundT-=dt;if(s.boundT<=0)s.boundLabel='拘束';s.vx=s.vy=0;s.trail.push({x:s.x,y:s.y});if(s.trail.length>10)s.trail.shift();continue;}  // 拘束中：動けない
    if(!g.over)useSkills(s,g);
    const f=s.foe;
    // 連続斬り：敵を追いかけながら高速連撃
    if(s.rushT>0){s.rushT-=dt;s.rushTick-=dt;
      const[nx,ny]=norm(f.x-s.x,f.y-s.y);const sp=s.speed*1.5;
      s.vx+=(nx*sp-s.vx)*Math.min(1,dt*10);s.vy+=(ny*sp-s.vy)*Math.min(1,dt*10);
      if(s.rushTick<=0){s.rushTick=.1;if(dist(s,f)<s.r+f.r+40&&!g.over){g.slashFx(s,f,0);g.flurryFx(s,f);g.damage(f,BAL.rush,s,{tag:'rush'});}}}
    // 速さを基準値へ戻す
    const target=s.speed*(s.slowT>0?.5:1)*(s.beastT>0?1.5:1);const cur=Math.hypot(s.vx,s.vy);
    if(s.dashT<=0&&s.rushT<=0&&s.lungeT<=0){
      if(cur<5){const a=rand(0,6.28);s.vx=Math.cos(a)*target;s.vy=Math.sin(a)*target;}
      else{const ns=cur+(target-cur)*Math.min(1,dt*2.2);s.vx*=ns/cur;s.vy*=ns/cur;}}
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    // 八角形の壁で跳ね返る
    if(arenaBounce(s,s.r))wallHit(s);
    s.trail.push({x:s.x,y:s.y});if(s.trail.length>10)s.trail.shift();
    if(Math.abs(f.x-s.x)>24)s.face=f.x>s.x?1:-1;   // 相手のほうを向く
  }
  collide(g.f[0],g.f[1]);

  // 弾
  for(const p of g.proj){
    if(p.owner.frozenT>0)continue;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;p.t+=dt;
    if((p.kind==='crescent'||p.kind==='fire')&&Math.random()<.5)g.parts.push({x:p.x+rand(-8,8),y:p.y+rand(-8,8),vx:-p.vx*.1,vy:-p.vy*.1,t:0,max:.35,c:p.kind==='fire'?pick(['#ffb347','#ff6a2b','#ffe08a']):'#c99bff',s:rand(2,4)});
    const t=p.owner.foe;
    if(!g.over&&dist(p,t)<p.r+t.r){const r=g.damage(t,p.dmg,p.owner,{kb:p.kind==='bullet'?t.speed*.6:t.speed*1.2,tag:p.tag});p.life=0;if(r!=='evade'&&p.onHit&&!g.over)p.onHit(t,p.owner);}
    if(!inArena(p.x,p.y,-4)){p.life=0;g.burst(p.x,p.y,p.color,5,.6);}
  }
  g.proj=g.proj.filter(p=>p.life>0);
  // 雷
  for(const k of g.strikes){
    if(k.done){k.fade+=dt;continue;}
    if(k.owner.frozenT>0)continue;
    k.t-=dt;if(k.t<=0){k.done=true;const t=k.owner.foe;g.shake+=6;g.burst(k.x,k.y,'#fff27a',20);g.sfx('thunder');g.flash=Math.max(g.flash,.12);
      g.splat(k.x,k.y,26,'#3d3610');
      if(!g.over&&dist(k,t)<k.r+t.r*.6)g.damage(t,k.dmg,k.owner,{tag:'thunder'});}
  }
  g.strikes=g.strikes.filter(k=>k.fade<.35);
  // オーロラ
  if(!g.auroras.some(a=>a.owner.frozenT>0))g.auroraBg=Math.max(0,g.auroraBg-dt);
  for(const a of g.auroras){
    if(a.owner.frozenT>0)continue;
    const t=a.owner.foe;
    a.t+=dt;   // オーロラは敵の方へゆっくり漂う
    if(a.t>.45){a.vx+=clamp(t.x-a.x,-1,1)*BAL.pull*dt;a.vy=(a.vy||0)+clamp(t.y-a.y,-1,1)*BAL.pull*.6*dt;a.vx=clamp(a.vx,-70,70);a.vy=clamp(a.vy,-45,45);}
    a.x+=a.vx*dt;a.y+=(a.vy||0)*dt;
    const ox=a.x;arenaClamp(a,62);if(a.x!==ox)a.vx*=-1;
    if(!a.hit&&a.t>.45&&a.t<a.life&&!g.over&&Math.abs(t.x-a.x)<a.w/2+t.r&&Math.abs(t.y-a.y)<a.h/2+t.r){
      a.hit=true;a.life=a.t+.35;g.damage(t,BAL.aurora,a.owner,{tag:'aurora'});g.burst(t.x,t.y,`hsl(${a.hue} 90% 70%)`,14);}
  }
  g.auroras=g.auroras.filter(a=>a.t<a.life);
  // 見た目だけの要素
  for(const x of g.glitchFx)x.t+=dt; g.glitchFx=g.glitchFx.filter(x=>x.t<.35);
  g.glitchScreen=Math.max(0,g.glitchScreen-dt);g.flash=Math.max(0,g.flash-dt);
  for(const r of g.rings){r.t+=dt;r.r+=(r.speed||700)*dt;} g.rings=g.rings.filter(r=>r.r<r.max);
  for(const p of g.parts){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.up){p.vx*=.92;p.vy*=.92;}} g.parts=g.parts.filter(p=>p.t<p.max);
  for(const p of g.pops){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy*=.94;p.vx*=.94;} g.pops=g.pops.filter(p=>p.t<.95);
  for(const s of g.slashes)s.t+=dt; g.slashes=g.slashes.filter(s=>s.t<s.max);
  for(const s of g.sparks)s.t+=dt; g.sparks=g.sparks.filter(s=>s.t<s.max);
  for(const s of g.flurry)s.t+=dt; g.flurry=g.flurry.filter(s=>s.t<s.max);
  for(const s of g.ghosts)s.t+=dt; g.ghosts=g.ghosts.filter(s=>s.t<s.max);
  for(const s of g.glyphs){s.t+=dt;if(s.t>0){s.x+=s.vx*dt;s.y+=s.vy*dt;}} g.glyphs=g.glyphs.filter(s=>s.t<s.max);
  for(const s of g.strokes)s.t+=dt; g.strokes=g.strokes.filter(s=>s.t<s.max);
  for(const s of g.zaps)s.t+=dt; g.zaps=g.zaps.filter(s=>s.t<s.max);
  for(const s of g.shardsL){s.t+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=.9;s.vy*=.9;} g.shardsL=g.shardsL.filter(s=>s.t<s.max);
  for(const c of g.cutins)c.t+=dt; g.cutins=g.cutins.filter(c=>c.t<c.dur);
  for(const e of g.feedList)e.t+=dt;
  for(const s of g.f){for(const c of s.calls)c.t+=dt;s.calls=s.calls.filter(c=>c.t<1.0);}
  g.shake*=.88;
}
function wallHit(s){if(s.dashT>0)s.dashT=0;if(s.lungeT>0)s.lungeT=0;s.squash=.14;G.burst(s.x,s.y,'#ffffff55',3);}

function collide(a,b){
  const d=dist(a,b),min=a.r+b.r;if(d>=min||d===0)return;
  const[nx,ny]=norm(b.x-a.x,b.y-a.y);const ov=min-d;
  const af=stuck(a),bf=stuck(b);
  // 位置補正（止まっている側は動かない）
  if(af&&!bf){b.x+=nx*ov;b.y+=ny*ov;} else if(bf&&!af){a.x-=nx*ov;a.y-=ny*ov;} else {a.x-=nx*ov/2;a.y-=ny*ov/2;b.x+=nx*ov/2;b.y+=ny*ov/2;}
  const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
  if(rv<0){
    if(af&&!bf){b.vx-=2*rv*nx;b.vy-=2*rv*ny;}
    else if(bf&&!af){a.vx+=2*rv*nx;a.vy+=2*rv*ny;}
    else if(!af&&!bf){a.vx+=rv*nx;a.vy+=rv*ny;b.vx-=rv*nx;b.vy-=rv*ny;}
  }
  if(G.over)return;
  // 体当たりダメージ
  for(const[s,t]of[[a,b],[b,a]]){
    if(s.frozenT>0)continue;
    if(s.dashT>0){s.dashT=0;G.slashFx(s,t,1);G.damage(t,BAL.dash,s,{kb:560,tag:'dash'});t.hitBy=.4;continue;}
    if(t.hitBy<=0){G.damage(t,s.contact,s,{tag:'contact'});}
  }
  if(a.hitBy<=0)a.hitBy=.4; if(b.hitBy<=0)b.hitBy=.4;
  a.squash=b.squash=.12;
}
