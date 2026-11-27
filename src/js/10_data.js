// ================= 技の定義 =================
// can(self,foe,g): 発動条件 / use(self,foe,g): 効果
// kind: カード表示の種別 / atk: 攻撃技（攻撃時立ち絵に切り替わる） / big: 大技（全面カットイン） / sfx: 効果音
// 数値はすべて BAL にまとめる（説明文も BAL から生成するので、調整しても表記がずれない）
const BAL={
  sdStart:45,   // この秒数を過ぎるとサドンデス
  dmg:1.8,   // 与ダメージ全体倍率（試合時間の調整用。ユーザー指定値のオーロラ100・Glitch自傷150には掛けない）
  slash:53,rush:12,dash:82,wave:98,guardCut:.65,guardT:2,counter:55,counterCd:1,
  fire:46,thunder:106,nova:75,novaR:210,novaSlow:2.2,blink:60,blinkShot:56,tsDmg:2.2,ts:2.5,heal:280,healAt:.7,
  mebius:95,mebiusSpd:550,mebiusLead:.1,glitch:120,bind:1.5,glitchSelf:150,reach:44,setup:160,aurora:100,pull:40,
  // 月島 風花
  flower:1.6,flowerT:4,birdT:1.4,moonT:2.5,wind:1.6,beastT:3.5,tusk:3.6,tuskN:6,tuskTick:.9,rifle:60,rifleAim:.42,ammo:5,reload:6,stun:80,stunT:1.2,
};
// 説明文に出すダメージ＝実際に入るダメージ（全体倍率込み。サドンデス前の値）
const D=v=>Math.round(v*BAL.dmg);
const KIND={atk:{t:'攻撃',c:'#ff9a6b'},sup:{t:'補助',c:'#7fd1ff'},heal:{t:'回復',c:'#5be3a1'},ult:{t:'必殺',c:'#ffd34d'},passive:{t:'特性',c:'#e2b8ff'}};
const SKILLS={
  // ---- 剣士 ----
  slash:{name:'斬撃',icon:'⚔️',kind:'atk',cd:1.2,sfx:'slash',get desc(){return `近くの敵を斬りつける。${D(BAL.slash)}ダメージ＋ノックバック`},
    can:(s,f)=>dist(s,f)<s.r+f.r+55,
    use(s,f,g){g.slashFx(s,f,1);g.damage(f,BAL.slash,s,{kb:520,tag:'slash'});}},
  rush:{name:'連続斬り',icon:'🌀',kind:'atk',cd:1.2,sfx:'slash',get desc(){return `密着時に高速の連撃（${D(BAL.rush)}×7ヒット）。連続技なのでほぼCTなし`},
    can:(s,f)=>dist(s,f)<s.r+f.r+45,
    use(s,f,g){s.rushT=0.7;s.rushTick=0;}},
  dash:{name:'突進',icon:'💨',kind:'atk',cd:4,sfx:'dash',get desc(){return `敵めがけて猛加速。当たると${D(BAL.dash)}ダメージ`},
    can:(s,f)=>dist(s,f)>160,
    use(s,f,g){const[nx,ny]=norm(f.x-s.x,f.y-s.y);s.vx=nx*s.speed*3.2;s.vy=ny*s.speed*3.2;s.dashT=0.55;}},
  wave:{name:'剣気',icon:'🌙',kind:'atk',cd:2.6,sfx:'shoot',get desc(){return `三日月の斬撃を飛ばす。${D(BAL.wave)}ダメージ`},
    can:(s,f)=>dist(s,f)>130,
    use(s,f,g){g.shoot(s,f,{speed:540,r:16,dmg:BAL.wave,kind:'wave',color:'#cfefff',tag:'wave'});}},
  guard:{name:'見切り',icon:'🛡️',kind:'sup',cd:6,sfx:'guard',get desc(){return `危険を察知して${BAL.guardT}秒間 被ダメージ${Math.round(BAL.guardCut*100)}%カット。近くの相手から被弾すると${D(BAL.counter)}ダメージで斬り返す（${BAL.counterCd}秒に1回）`},
    can:(s,f,g)=>g.threatened(s,f),
    use(s,f,g){s.guardT=BAL.guardT;}},
  // ---- 魔法使い ----
  fire:{name:'ファイアボール',icon:'🔥',kind:'atk',cd:1.9,sfx:'shoot',get desc(){return `火球を放つ。${D(BAL.fire)}ダメージ`},
    can:(s,f)=>dist(s,f)>90,
    use(s,f,g){g.shoot(s,f,{speed:400,r:14,dmg:BAL.fire,kind:'fire',color:'#ff8a3d',lead:true,tag:'fire'});}},
  thunder:{name:'サンダー',icon:'⚡',kind:'atk',cd:4.5,sfx:'charge',get desc(){return `敵の移動先に雷を落とす（0.55秒後）。${D(BAL.thunder)}ダメージ`},
    can:()=>true,
    use(s,f,g){const p=arenaClamp({x:f.x+f.vx*.45,y:f.y+f.vy*.45},30);g.strikes.push({owner:s,x:p.x,y:p.y,t:.55,r:60,dmg:BAL.thunder,done:false,fade:0});}},
  nova:{name:'アイスノヴァ',icon:'❄️',kind:'atk',cd:6,sfx:'nova',get desc(){return `周囲（広範囲）に冷気を放つ。${D(BAL.nova)}ダメージ＋${BAL.novaSlow}秒間スロー`},
    can:(s,f)=>dist(s,f)<BAL.novaR,
    use(s,f,g){g.rings.push({x:s.x,y:s.y,r:s.r,max:BAL.novaR+5,t:0,color:'#9be7ff',w:9});g.shards(s.x,s.y,'#bff1ff',18);
      g.damage(f,BAL.nova,s,{kb:300,tag:'nova'});f.slowT=BAL.novaSlow;}},
  blink:{name:'テレポート',icon:'✨',kind:'sup',cd:3,sfx:'blink',get desc(){return `接近されたら離れた場所へ瞬間移動。元の場所に魔力の爆発（${D(BAL.blink)}ダメージ）を残し、移動先から魔弾で追撃（${D(BAL.blinkShot)}ダメージ）`},
    can:(s,f)=>dist(s,f)<s.r+f.r+40||f.dashT>0&&dist(s,f)<220,
    use(s,f,g){g.burst(s.x,s.y,'#d6b4ff',18);g.rings.push({x:s.x,y:s.y,r:s.r,max:s.r+80,t:0,color:'#d6b4ff',speed:500});
      g.ghost(s);if(dist(s,f)<s.r+f.r+70)g.damage(f,BAL.blink,s,{kb:420,tag:'blink'});let best=null,bd=-1;
      for(let i=0;i<14;i++){const p=arenaRandom(60);const d=dist(p,f);if(d>bd){bd=d;best=p;}}
      s.x=best.x;s.y=best.y;s.trail.length=0;g.burst(s.x,s.y,'#d6b4ff',18);
      g.shoot(s,f,{speed:520,r:13,dmg:BAL.blinkShot,kind:'star',color:'#d6b4ff',lead:true,tag:'blink'});}},
  timestop:{name:'時間停止',icon:'⏳',kind:'ult',cd:12.5,big:true,sfx:'timestop',get desc(){return `${BAL.ts}秒間 敵の時を止める。止まった敵は動けず技も使えず、受けるダメージが${Math.round(BAL.tsDmg*100-100)}%増える。止めている間は他の攻撃技のCTが2倍速で回復`},
    quote:'時よ、止まれ',
    can:(s,f,g)=>g.time>2&&!g.timeStop,
    use(s,f,g){f.frozenT=BAL.ts;g.timeStop={by:s,t:BAL.ts,max:BAL.ts};g.rings.push({x:s.x,y:s.y,r:s.r,max:900,t:0,color:'#c9a6ff',speed:2200,w:10});}},
  heal:{name:'ヒール',icon:'💚',kind:'heal',cd:10,sfx:'heal',get desc(){return `HPが${Math.round(BAL.healAt*100)}%以下のとき${BAL.heal}回復`},
    can:s=>s.hp<s.maxHp*BAL.healAt,
    use(s,f,g){g.heal(s,BAL.heal,'#5be3a1');}},
  // ---- 電子 独 ----
  mebius:{name:'Mebius',icon:'🟣',kind:'atk',cd:2.8,atk:true,sfx:'mebius',get desc(){return `敵へ一瞬踏み込み、敵の動きを読んで紫のオーラ斬撃を飛ばす。${D(BAL.mebius)}ダメージ（中〜遠距離）`},
    can:(s,f)=>dist(s,f)>140,
    use(s,f,g){const[nx,ny]=norm(f.x-s.x,f.y-s.y);s.vx=nx*s.speed*2.4;s.vy=ny*s.speed*2.4;s.lungeT=.18;
      g.rings.push({x:s.x,y:s.y,r:s.r,max:s.r+50,t:0,color:'#b46bff',speed:300});
      g.shoot(s,f,{speed:BAL.mebiusSpd,r:24,dmg:BAL.mebius,kind:'crescent',color:'#b46bff',lead:BAL.mebiusLead,tag:'mebius'});}},
  glitch:{name:'Glitch',icon:'👾',kind:'atk',cd:6.5,atk:true,sfx:'glitch',get desc(){return `至近距離でバグを起こし、0.12秒後に${D(BAL.glitch)}ダメージ＋${BAL.bind}秒間拘束（移動・スキル不可）。その瞬間に離れられていると外れ、自分が${BAL.glitchSelf}ダメージ`},
    quote:'ゲームのバグを具現化した諸刃の剣',   // 技の説明（編成画面に表示）。カットインでは叫ばない
    can:(s,f)=>dist(s,f)<s.r+f.r+30,
    use(s,f,g){s.glitchT=.12;}},   // 0.12秒後に判定（resolveGlitch）
  setup:{name:'setup',icon:'💾',kind:'heal',cd:7.0,sfx:'heal',get desc(){return `HPが75%以下のとき自身のHPを${BAL.setup}回復`},
    can:s=>s.hp<s.maxHp*.75,
    use(s,f,g){g.heal(s,BAL.setup,'#7dffd0');g.codeRain(s);}},
  aurora:{name:'Northern Lights',icon:'🌌',kind:'ult',cd:10.0,atk:true,big:true,sfx:'aurora',get desc(){return `盤面と背景をオーロラで支配し、オーロラを2〜4体召喚。オーロラは敵の方へ漂い、触れると${BAL.aurora}ダメージ（1体につき1回）`},
    quote:'オーロラは僕を見てくれている。見守ってくれている…！！',
    can:(s,f,g)=>g.time>1,
    use(s,f,g){const n=2+Math.floor(Math.random()*3);g.auroraBg=Math.max(g.auroraBg,7);
      for(let i=0;i<n;i++){const p=arenaRandom(80);g.auroras.push({owner:s,x:p.x,y:p.y,w:56,h:150,vx:rand(-25,25),
        t:0,life:7,hit:false,hue:rand(130,290),ph:rand(0,6)});}}},
  // ---- 月島 風花 ----
  kachou:{name:'花鳥風月',icon:'🌸',kind:'sup',cd:5,atk:true,sfx:'guard',get desc(){return `状況に合わせて4つの力から1つを使う。花：${BAL.flowerT}秒間 与ダメージ${Math.round(BAL.flower*100-100)}%増／鳥：${BAL.birdT}秒間 攻撃を必ず回避／風：敵の技のCTを${BAL.wind}秒遅らせる／月：${BAL.moonT}秒間 敵の技を封じる`},
    can:(s,f,g)=>g.time>1,
    use(s,f,g){let k;
      if(g.threatened(s,f))k='bird';
      else if(dist(s,f)<260&&f.skills.some(q=>q.cd<=0&&!q.def.once))k='moon';
      else k=Math.random()<.55?'flower':'wind';
      applyKF(s,f,g,k,'花鳥風月');}},
  choujuu:{name:'鳥獣戯画',icon:'🎴',kind:'ult',cd:9,openCd:0,atk:true,big:true,sfx:'cutin',get desc(){return `開幕からすぐ使える。鳥：${BAL.birdT}秒間 攻撃を必ず回避／獣：${BAL.beastT}秒間 速さ1.5倍＆CT1.8倍速／戯：敵の技を1つ盗んで自分が使う（敵のその技はCTに入る）／画：自分の他の技のCTを0にする`},
    can:(s,f,g)=>g.time>.2,
    use(s,f,g){
      const steal=f.skills.filter(q=>!q.def.once&&q.def.id!=='choujuu'&&q.def.can(s,f,g));
      const mine=s.skills.filter(q=>q.def.id!=='choujuu'&&q.cd>1.5).length;
      let k;
      if(g.time<1)k=Math.random()<.5?'beast':'paint';
      else if(g.threatened(s,f))k='bird';
      else if(steal.length&&Math.random()<.5)k='play';
      else k=mine>=2?'paint':'beast';
      if(k==='play'){const q=steal[Math.floor(Math.random()*steal.length)];
        q.cd=Math.max(q.cd,q.def.cd);   // 盗まれた技は相手側でクールタイムに入る
        s.calls.push({txt:'戯：'+q.def.icon+' '+q.def.name+' を盗んだ',t:-.3,sub:true});
        g.cutinQuote='怪盗である月島 風花にとっては戯れ';g.feed(s,'🎭',`${q.def.name} を盗んだ`);
        q.def.use(s,f,g);g.burst(f.x,f.y,'#ffcf4a',16);return;}
      applyKF(s,f,g,k,'鳥獣戯画');}},
  tusk:{name:'牙(タスク) ACT4',icon:'🌀',kind:'atk',cd:11,atk:true,sfx:'shoot',get desc(){return `回転する爪弾を撃つ（必中ではない）。当たると相手に穴が開き、${BAL.tuskTick}秒ごと＆相手が技を使うたびに持続ダメージ ${D(BAL.tusk)}→${D(BAL.tusk*2)}→${D(BAL.tusk*4)}…と倍々に増える（最大${BAL.tuskN}回、防御・軽減を貫通）`},
    can:(s,f,g)=>g.time>1.5&&!(f.tuskT>0)&&dist(s,f)>90,
    use(s,f,g){g.shoot(s,f,{speed:470,r:15,dmg:1,kind:'tusk',color:'#ffcf4a',lead:.5,tag:'tusk',onHit:(t,src)=>{t.tuskT=1;t.tuskN=0;t.tuskTick=BAL.tuskTick;t.tuskBy=src;}});}},
  rifle:{name:'ライフル',icon:'🎯',kind:'atk',cd:3.5,atk:true,sfx:'charge',get desc(){return `愛銃アウトロー・レッドノートで狙撃。${BAL.rifleAim}秒狙ってから超高速弾、${D(BAL.rifle)}ダメージ（中〜遠距離）。装弾数${BAL.ammo}発、撃ち切ると${BAL.reload}秒リロード`},
    can:(s,f)=>dist(s,f)>170,
    cdAfter(s){s.ammo=(s.ammo??BAL.ammo)-1;if(s.ammo<=0){s.ammo=BAL.ammo;s.calls.push({txt:'🔄 リロード',t:-.5,sub:true});return BAL.reload;}return this.cd;},
    use(s,f,g){s.aimT=BAL.rifleAim;}},
  stungun:{name:'スタンガン',icon:'⚡',kind:'atk',cd:4,sfx:'zap',get desc(){return `触れた相手に${D(BAL.stun)}ダメージ＋${BAL.stunT}秒間スタン（移動・スキル不可）`},
    can:(s,f)=>dist(s,f)<s.r+f.r+16,
    use(s,f,g){g.damage(f,BAL.stun,s,{tag:'stungun'});if(!g.over){f.boundT=Math.max(f.boundT,BAL.stunT);f.boundLabel='スタン';f.rushT=0;f.dashT=0;f.vx=f.vy=0;}
      g.zap(s,f);}},
  // 仕様：HPが半分以下かつ相手HPが上のとき、他の技を1つランダムにCT無視で使う（試合中1回）。
  // 「CT無視」に意味がある＝CT中で、かつ今その技の発動条件を満たすものだけを抽選。候補が無ければ発動を保留する
  upset:{name:'{番狂わせ}',icon:'🎲',kind:'passive',cd:0,once:true,get desc(){return 'HPが半分以下かつ相手のHPが自分より多いときだけ発動。クールタイム中の他の技を1つ、CTを無視してランダムに使う（今使える技が無ければ機会を待つ／試合中1回）'},
    pool:(s,f,g)=>s.skills.filter(k=>k.id!=='upset'&&k.cd>0&&k.def.can(s,f,g)),
    cond:(s,f)=>s.hp<=s.maxHp*.5&&f.hp>s.hp,
    can(s,f,g){return this.cond(s,f)&&this.pool(s,f,g).length>0},
    use(s,f,g){const pool=this.pool(s,f,g);const k=pool[Math.floor(Math.random()*pool.length)];
      s.upsetT=1.2;g.burst(s.x,s.y,'#ffcf4a',24);s.calls.push({txt:'→ '+k.def.icon+' '+k.def.name,t:-.35,sub:true});
      cast(s,k,g,true);}},
};
for(const[id,s]of Object.entries(SKILLS))s.id=id;
// 花鳥風月・鳥獣戯画の各能力
const KF={
  flower:{t:'🌸 花',q:'花のように周りを和ませ',f(s,f,g){s.flowerT=BAL.flowerT;g.petals(s,'🌸',10);}},
  bird:{t:'🕊️ 鳥',q:'鳥のように軽やかに動き',f(s,f,g){s.evadeT=BAL.birdT;g.petals(s,'🪶',8);}},
  wind:{t:'🍃 風',q:'風のように爽やかに吹き荒び',f(s,f,g){for(const q of f.skills)if(!q.def.once)q.cd+=BAL.wind;g.rings.push({x:s.x,y:s.y,r:s.r,max:260,t:0,color:'#9fffc8',speed:700});g.petals(f,'🍃',8);}},
  moon:{t:'🌕 月',q:'月のように静かに佇む',f(s,f,g){f.sealT=BAL.moonT;g.burst(f.x,f.y,'#fff3b0',14);}},
  beast:{t:'🐾 獣',q:'獣のように速く疾く',f(s,f,g){s.beastT=BAL.beastT;g.burst(s.x,s.y,'#ffb070',18);}},
  paint:{t:'🖌️ 画',q:'速く動くほど画になる',f(s,f,g){for(const q of s.skills)if(q.def.id!=='choujuu'&&!q.def.once)q.cd=0;g.brush(s);}},
};
function applyKF(s,f,g,k,from){const e=KF[k];e.f(s,f,g);s.calls.push({txt:from+'・'+e.t,t:-.3,sub:true});g.cutinQuote=e.q;g.feed(s,e.t.split(' ')[0],from+'・'+e.t.split(' ')[1]);}
// 被ダメージ集計のラベル（技以外の要因）
const TAGS={contact:{icon:'💥',name:'体当たり'},self:{icon:'💢',name:'自傷（Glitch MISS）'},tuskDot:{icon:'🕳️',name:'牙(タスク) 持続ダメージ'}};
const tagInfo=t=>SKILLS[t]||TAGS[t]||{icon:'・',name:t};

// ================= キャラ定義 =================
// vis: 見た目（sprite=全身の立ち絵 or 絵文字、h=ワールド上の高さ、nat=絵の向き 1:右向き -1:左向き、
//      font/plate/ink/edge=名前プレートの書体と配色、accent=技エフェクトの色）
// art.normal/attack: 立ち絵（attack は攻撃技の発動中だけ「差し替え」る。通常絵と同時には描かない）
// art.portrait: HUD の顔に使う絵（無ければ normal）。head=顔の切り抜き範囲（画像座標）
const CHARS={
  swordsman:{name:'剣士',en:'SWORDSMAN',hp:2750,speed:250,r:28,contact:18,
    vis:{glyph:'🤺',h:126,nat:1,font:'"Yuji Syuku"',plate:['#121d31','#3d5f8c'],ink:'#ffffff',edge:'#07101f',accent:'#cfe9ff'},
    skills:['slash','rush','dash','wave','guard'],def:['slash','rush','dash']},
  mage:{name:'魔法使い',en:'MAGE',hp:1900,speed:215,r:28,contact:14,
    vis:{glyph:'🧙',h:126,nat:1,font:'"Yusei Magic"',plate:['#1c0a36','#6a3bb0'],ink:'#f3e8ff',edge:'#12031f',accent:'#c9a6ff'},
    skills:['fire','thunder','nova','blink','timestop','heal'],def:['fire','thunder','timestop']},
  hitori:{name:'電子 独',en:'DENSHI HITORI',hp:2600,speed:220,r:30,contact:14,
    art:{normal:{src:ART.hitori,w:266,h:508,head:{x:55,y:-5,s:170},nat:1},
         attack:{src:ART.hitoriAttack,w:487,h:441,head:{x:141,y:-5,s:170},nat:-1}},
    vis:{h:162,nat:1,font:'"DotGothic16"',plate:['#050509','#2a1a4a'],ink:'#ffffff',edge:'#000000',accent:'#b46bff',glitch:true},
    skills:['mebius','glitch','setup','aurora'],def:['mebius','glitch','setup'],
    // 特性（パッシブ）：技枠を使わず常に有効。{番狂わせ} は試合中1回だけの逆転の一手なので、3枠の1つを潰さない扱いにする
    passives:['upset']},
  fuuka:{name:'月島 風花',en:'TSUKISHIMA FUUKA',hp:2400,speed:285,r:28,contact:12,
    art:{normal:{src:ART.fuukaCut,w:351,h:594,head:{x:112,y:26,s:140},nat:-1},
         portrait:{src:ART.fuuka,w:351,h:623,head:{x:112,y:55,s:140}}},
    vis:{h:168,nat:-1,font:'"Zen Antique"',plate:['#22030a','#9e1530'],ink:'#fff4e8',edge:'#2c040c',accent:'#ff4d6d'},
    skills:['kachou','choujuu','tusk','rifle','stungun'],def:['kachou','tusk','rifle']},
};
for(const[id,c]of Object.entries(CHARS))c.id=id;
