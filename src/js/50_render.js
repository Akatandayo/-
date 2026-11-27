// ================= 画面（キャンバス）と描画 =================
const cv=document.getElementById('stage'),ctx=cv.getContext('2d');
// 横長（16:9）は四隅にネームプレート＋左右に技カード、縦長（9:16）は上部にVSバナー
const LAYOUTS={
  wide:{name:'wide',VW:1280,VH:720,acx:640,acy:386,ascale:.94,view:[0,0,1280,720]},
  tall:{name:'tall',VW:540,VH:960,acx:270,acy:598,ascale:.84,view:[0,226,540,734]},
};
let LAY=LAYOUTS.wide,PX=1,vt=0;
function chooseLayout(){const w=window.innerWidth,h=window.innerHeight;return (w>=720&&w>h*1.05)?LAYOUTS.wide:LAYOUTS.tall;}
function resizeStage(){
  LAY=chooseLayout();const wrap=document.getElementById('stageWrap');const ctr=document.getElementById('controls');
  const availW=wrap.parentElement.clientWidth||window.innerWidth-32;
  const availH=Math.max(240,window.innerHeight-(ctr.offsetHeight||44)-30);
  let w=Math.min(availW,availH*LAY.VW/LAY.VH);w=Math.floor(w);const h=Math.floor(w*LAY.VH/LAY.VW);
  wrap.style.width=w+'px';wrap.style.height=h+'px';
  const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);PX=cv.width/LAY.VW;BG=null;}

// ---- 乱数（シード付き：背景や床の模様を毎回同じにする） ----
function seeded(s){return ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

// ---- 宇宙の背景（画面座標・キャッシュ） ----
let BG=null;const TWINK=[...Array(40)].map((_,i)=>{const R=seeded(90+i);return {x:R(),y:R(),ph:R()*6,s:1+R()*1.6};});
function buildBg(){const L=LAY,c=mkCanvas(L.VW*PX,L.VH*PX),x=c.getContext('2d');x.scale(PX,PX);
  const g=x.createLinearGradient(0,0,0,L.VH);g.addColorStop(0,'#080a1c');g.addColorStop(1,'#020309');x.fillStyle=g;x.fillRect(0,0,L.VW,L.VH);
  const R=seeded(L.name==='wide'?11:23);const cols=['84,46,170','28,72,160','130,36,120','18,112,150','60,40,140'];
  for(let i=0;i<9;i++){const cx=R()*L.VW,cy=R()*L.VH,r=(.18+R()*.32)*Math.max(L.VW,L.VH);const col=cols[i%cols.length];
    const gg=x.createRadialGradient(cx,cy,0,cx,cy,r);gg.addColorStop(0,`rgba(${col},${.22+R()*.12})`);gg.addColorStop(.6,`rgba(${col},.06)`);gg.addColorStop(1,`rgba(${col},0)`);x.fillStyle=gg;x.fillRect(0,0,L.VW,L.VH);}
  const n=Math.round(L.VW*L.VH/1700);
  for(let i=0;i<n;i++){const sx=R()*L.VW,sy=R()*L.VH,big=R()>.94,s=big?1.2+R()*1.4:.4+R()*.9;x.globalAlpha=.25+R()*.75;x.fillStyle=R()<.75?'#ffffff':(R()<.5?'#bcd2ff':'#ffd9f2');x.fillRect(sx,sy,s,s);}
  x.globalAlpha=1;const v=x.createRadialGradient(L.VW/2,L.VH/2,Math.min(L.VW,L.VH)*.35,L.VW/2,L.VH/2,Math.max(L.VW,L.VH)*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=v;x.fillRect(0,0,L.VW,L.VH);
  return c;}
function drawBg(){if(!BG)BG=buildBg();ctx.drawImage(BG,0,0,LAY.VW,LAY.VH);
  for(const s of TWINK){const a=.25+.75*Math.max(0,Math.sin(vt*1.3+s.ph));const x=s.x*LAY.VW,y=s.y*LAY.VH;ctx.globalAlpha=a*.8;ctx.fillStyle='#fff';
    ctx.fillRect(x-s.s/2,y-s.s/2,s.s,s.s);if(s.s>2.2){ctx.globalAlpha=a*.35;ctx.fillRect(x-s.s*3,y-.4,s.s*6,.8);ctx.fillRect(x-.4,y-s.s*3,.8,s.s*6);}}
  ctx.globalAlpha=1;}

// ---- アリーナの床（ワールド座標・キャッシュ）：色テーマ＋うっすら立ち絵＋模様 ----
const THEMES=[{a:'#5d9ad6',b:'#1f4a80',ink:'#cfe6ff'},{a:'#7a63d6',b:'#2a1d6a',ink:'#e3d9ff'},{a:'#46b3a6',b:'#145257',ink:'#d2fff7'},{a:'#4a6fb8',b:'#1a2457',ink:'#dfe6ff'},{a:'#5f86cc',b:'#21356c',ink:'#dde8ff'}];
const FS=1.5;   // 床キャッシュの解像度（ワールド1単位あたりのピクセル）
let FLOOR=null,RIM=null,DECAL=null,DECALX=null,floorKey='';
function buildFloor(theme,stageChar){
  const c=mkCanvas(W*FS,H*FS),x=c.getContext('2d');x.scale(FS,FS);arenaPath(x);x.save();x.clip();
  const g=x.createRadialGradient(W/2,H*.42,40,W/2,H/2,W*.72);g.addColorStop(0,theme.a);g.addColorStop(1,theme.b);x.fillStyle=g;x.fillRect(0,0,W,H);
  // ステージ絵：出場キャラの立ち絵を大きく、床の色に溶け込ませて薄く敷く
  if(stageChar&&stageChar.art){const a=stageChar.art.normal,im=img(a.src);if(ready(im)){const hh=H*.92,ww=hh*im.naturalWidth/im.naturalHeight;
    x.globalAlpha=.17;x.globalCompositeOperation='luminosity';x.drawImage(im,W/2-ww/2,H/2-hh/2+20,ww,hh);x.globalCompositeOperation='source-over';x.globalAlpha=1;}}
  // 細かい模様（小さな十字の星）
  x.fillStyle=theme.ink;const R=seeded(5);
  for(let yy=18;yy<H;yy+=36)for(let xx=18+((yy/36)%2)*18;xx<W;xx+=36){x.globalAlpha=.05+R()*.05;const s=2+R()*2;x.fillRect(xx-s,yy-.6,s*2,1.2);x.fillRect(xx-.6,yy-s,1.2,s*2);}
  x.globalAlpha=1;
  const v=x.createRadialGradient(W/2,H/2,W*.3,W/2,H/2,W*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,10,30,.42)');x.fillStyle=v;x.fillRect(0,0,W,H);
  x.restore();return c;}
function buildRim(){const c=mkCanvas((W+80)*FS,(H+80)*FS),x=c.getContext('2d');x.scale(FS,FS);x.translate(40,40);
  arenaPath(x,-3);x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=14;x.stroke();
  arenaPath(x,-3);x.strokeStyle='rgba(10,14,30,.9)';x.lineWidth=5;x.stroke();
  // 白い数珠玉の縁
  const R=ARENA.a/Math.cos(Math.PI/8)+3;const V=[...Array(8)].map((_,k)=>{const t=(k+.5)*Math.PI/4;return [ARENA.cx+Math.cos(t)*R,ARENA.cy+Math.sin(t)*R];});
  x.fillStyle='#ffffff';x.shadowColor='rgba(180,220,255,.9)';x.shadowBlur=6;
  for(let k=0;k<8;k++){const[a0,b0]=V[k],[a1,b1]=V[(k+1)%8];const len=Math.hypot(a1-a0,b1-b0),n=Math.round(len/9.5);
    for(let i=0;i<n;i++){const t=i/n;x.beginPath();x.arc(a0+(a1-a0)*t,b0+(b1-b0)*t,2.5,0,7);x.fill();}}
  return c;}
function resetDecals(){if(!DECAL){DECAL=mkCanvas(W*FS,H*FS);DECALX=DECAL.getContext('2d');DECALX.scale(FS,FS);arenaPath(DECALX,2);DECALX.clip();}
  DECALX.save();DECALX.setTransform(1,0,0,1,0,0);DECALX.clearRect(0,0,DECAL.width,DECAL.height);DECALX.restore();}
// 床に残る「しぶき」（攻撃した側の色）
function stampSplat(x,y,r,c){if(!DECALX)resetDecals();const d=DECALX;d.fillStyle=c;d.globalAlpha=.36;r*=.85;
  d.beginPath();d.arc(x,y,r*.55,0,7);d.fill();
  const n=6+Math.floor(r/6);for(let i=0;i<n;i++){const a=rand(0,6.28),rr=r*rand(.45,1.1),s=r*rand(.08,.26);d.beginPath();d.arc(x+Math.cos(a)*rr,y+Math.sin(a)*rr,s,0,7);d.fill();}
  for(let i=0;i<3;i++){const a=rand(0,6.28),l=r*rand(.8,1.6);d.save();d.translate(x,y);d.rotate(a);d.beginPath();d.ellipse(l*.6,0,l*.5,r*.07,0,0,7);d.fill();d.restore();}
  d.globalAlpha=1;}
function ensureArena(){const key=M.theme+':'+(M.stage||'');if(key!==floorKey||!FLOOR){FLOOR=buildFloor(THEMES[M.theme%THEMES.length],M.stage?CHARS[M.stage]:null);floorKey=key;}if(!RIM)RIM=buildRim();if(!DECAL)resetDecals();}

// ---- カメラ ----
const CAM={x:W/2,y:H/2,z:1,sx:0,sy:0};
function camReset(){CAM.x=W/2;CAM.y=H/2;CAM.z=1;}
function camUpdate(rdt){if(!G)return;let tx=W/2,ty=H/2,tz=1;const[a,b]=G.f;
  if(!REDUCED){
    if(G.over&&G.over.how==='KO'&&G.over.winner){const L=G.over.winner.foe;const k=G.overT<1.0?1:Math.max(0,1-(G.overT-1)/1.2);tx=lerp(W/2,L.x,.8*k);ty=lerp(H/2,L.y,.8*k);tz=1+.55*k;}
    else if(G.cutins.length){const s=G.cutins[0].s;tx=lerp(W/2,s.x,.55);ty=lerp(H/2,s.y,.55);tz=1.22;}
    else{const d=dist(a,b);const zm=LAY.name==='wide'?.2:.26;tz=1+zm*clamp((400-d)/300,0,1);const k=.3+.4*(tz-1)/zm;tx=lerp(W/2,(a.x+b.x)/2,k);ty=lerp(H/2,(a.y+b.y)/2,k);}
    const m=(W/2)*(1-1/tz)+30;tx=clamp(tx,W/2-m,W/2+m);ty=clamp(ty,H/2-m,H/2+m);}
  const r=Math.min(1,rdt*2.6),rz=Math.min(1,rdt*2.0);CAM.x+=(tx-CAM.x)*r;CAM.y+=(ty-CAM.y)*r;CAM.z+=(tz-CAM.z)*rz;
  CAM.sx=G.shake>.3&&!REDUCED?rand(-G.shake,G.shake):0;CAM.sy=G.shake>.3&&!REDUCED?rand(-G.shake,G.shake):0;}
const camK=()=>LAY.ascale*CAM.z;
const toScreen=(x,y)=>[LAY.acx+CAM.sx+(x-CAM.x)*camK(),LAY.acy+CAM.sy+(y-CAM.y)*camK()];
function worldBegin(){const v=LAY.view;ctx.save();ctx.beginPath();ctx.rect(v[0],v[1],v[2],v[3]);ctx.clip();
  ctx.translate(LAY.acx+CAM.sx,LAY.acy+CAM.sy);ctx.scale(camK(),camK());ctx.translate(-CAM.x,-CAM.y);}

// ---- ファイター ----
const spriteH=s=>{const sp=getSprite(s.char,'normal');return sp?sp.h*sp.scale:s.char.vis.h;};
function poseOf(s){return s.poseT>0&&s.char.art&&s.char.art.attack?'attack':'normal';}
function ultSkill(s){let u=null;for(const k of s.skills)if(!k.def.once&&(!u||k.def.cd>u.def.cd))u=k;return u;}
function drawSpriteAt(sp,x,y,flip,opt={}){const w=sp.w*sp.scale*(opt.k||1),h=sp.h*sp.scale*(opt.k||1);
  ctx.save();ctx.translate(x,y);if(opt.rot)ctx.rotate(opt.rot);ctx.scale(flip*(opt.sx||1),opt.sy||1);
  if(opt.glow){const g=opt.glow;ctx.globalAlpha=(opt.alpha??1)*(opt.glowA??.6);ctx.drawImage(g.c,-w/2-g.P*sp.scale*(opt.k||1),-h/2-g.P*sp.scale*(opt.k||1),w+g.P*2*sp.scale*(opt.k||1),h+g.P*2*sp.scale*(opt.k||1));}
  ctx.globalAlpha=opt.alpha??1;ctx.drawImage(opt.img||sp.src,-w/2,-h/2,w,h);
  if(opt.white>0){ctx.globalAlpha=(opt.alpha??1)*opt.white;ctx.drawImage(sp.white,-w/2,-h/2,w,h);}
  ctx.restore();ctx.globalAlpha=1;}
function drawFighter(s){
  const C=s.char,pose=poseOf(s),sp=getSprite(C,pose);if(!sp)return;
  const dead=s.hp<=0&&G.over;const h=sp.h*sp.scale,w=sp.w*sp.scale;
  let alpha=1,rot=clamp(s.vx/900,-.18,.18);if(dead){alpha=clamp(1.15-G.overT*.9,0,1);rot+=(s.koSpin||0)*Math.min(G.overT,1.2);}
  if(alpha<=0)return;
  const flip=(s.face*sp.nat)<0?-1:1;const bob=Math.sin(vt*3.2+s.bob)*2.2;const q=s.squash/.14;
  const cx=s.x,cy=s.y-h*.12+bob;
  // 影
  ctx.globalAlpha=.32*alpha;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(s.x,s.y+s.r*.95,w*.32,7,0,0,7);ctx.fill();ctx.globalAlpha=1;
  // 残像（突進・連撃・踏み込み・獣・瞬間移動直後）
  const fast=s.dashT>0||s.rushT>0||s.lungeT>0||s.beastT>0||Math.hypot(s.vx,s.vy)>s.speed*1.35;
  if(fast&&!dead)for(let i=0;i<s.trail.length-1;i+=2){const t=s.trail[i];drawSpriteAt(sp,t.x,t.y-h*.12,flip,{alpha:.08+.22*i/s.trail.length,img:sp.tc[s.team]});}
  // チームカラーの光（必殺技が使えるときは強く脈打つ）
  const u=ultSkill(s);const ultReady=u&&u.cd<=0&&!dead;
  const glowA=(s.upsetT>0?.95:ultReady?.55+.3*Math.sin(vt*6):.42)*alpha;
  drawSpriteAt(sp,cx,cy,flip,{rot,sx:1+q*.1,sy:1-q*.1,alpha,glow:s.upsetT>0?sp.glow.gold:sp.glow[s.team],glowA,white:Math.max(s.flash/.12*.85,s.poseFlash/.18)});
  // 状態の表示
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(s.guardT>0){ctx.strokeStyle='rgba(223,230,255,.85)';ctx.lineWidth=3;ctx.setLineDash([7,5]);ctx.beginPath();ctx.ellipse(cx,cy,w*.62,h*.56,0,0,7);ctx.stroke();ctx.setLineDash([]);}
  if(s.slowT>0){ctx.fillStyle='rgba(155,231,255,.18)';ctx.beginPath();ctx.ellipse(cx,cy,w*.55,h*.5,0,0,7);ctx.fill();ctx.font=`16px ${EMOJI_FONT}`;ctx.fillText('❄️',cx+w*.4,cy-h*.38);}
  if(s.frozenT>0){ctx.font=`22px ${EMOJI_FONT}`;ctx.fillText('⏸️',cx,cy-h*.62);}
  if(s.sealT>0){ctx.strokeStyle='rgba(255,243,176,.85)';ctx.lineWidth=2;ctx.setLineDash([3,5]);ctx.beginPath();ctx.arc(cx,cy,Math.max(w,h)*.5,vt*2,vt*2+7);ctx.stroke();ctx.setLineDash([]);ctx.font=`18px ${EMOJI_FONT}`;ctx.fillText('🌕',cx-w*.45,cy-h*.42);}
  if(s.evadeT>0){ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2.5;for(let i=0;i<3;i++){const a=vt*6+i*2.1;ctx.beginPath();ctx.ellipse(cx,cy,w*.6,h*.5,0,a,a+.9);ctx.stroke();}}
  if(s.flowerT>0)for(let i=0;i<5;i++){const a=vt*1.5+i*1.256;ctx.font=`13px ${EMOJI_FONT}`;ctx.fillText('🌸',cx+Math.cos(a)*w*.6,cy+Math.sin(a)*h*.45);}
  if(s.beastT>0){ctx.strokeStyle='rgba(255,176,112,.65)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(cx,cy,w*.58,h*.52,0,0,7);ctx.stroke();}
  if(s.tuskT>0){ctx.save();ctx.translate(cx,cy);ctx.rotate(-vt*(8+s.tuskN*3));ctx.strokeStyle='#ffcf4a';ctx.lineWidth=3;
    const R=10+s.tuskN*3;ctx.beginPath();for(let a=0;a<12;a+=.2){const rr=R*(1-a/12);ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.stroke();ctx.restore();}
  if(s.boundT>0){ctx.strokeStyle=s.boundLabel==='スタン'?'#9fe4ff':'#ff00e6';ctx.lineWidth=3;for(let i=0;i<3;i++){const o=rand(-4,4);
    ctx.strokeRect(cx-w*.55+o,cy-h*.5-o,w*1.1,h);}
    ctx.font='800 18px "M PLUS 1p",sans-serif';ctx.lineWidth=5;ctx.strokeStyle='#000';ctx.strokeText(s.boundLabel,cx,cy);ctx.fillStyle=s.boundLabel==='スタン'?'#bfe8ff':'#ff9cf5';ctx.fillText(s.boundLabel,cx,cy);}
  if(s.muzzle>0){const f=s.foe;const a=Math.atan2(f.y-s.y,f.x-s.x);ctx.save();ctx.translate(s.x+Math.cos(a)*s.r*1.2,s.y+Math.sin(a)*s.r*1.2);ctx.rotate(a);ctx.fillStyle='#fff3b0';
    ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(34,0);ctx.lineTo(0,7);ctx.closePath();ctx.fill();ctx.restore();}
  // 必殺ゲージ（体の後ろ側に弧で表示）
  if(u&&!dead){const p=u.cd<=0?1:1-u.cd/cdFull(u);const R=h*.34;const side=-s.face;const base=side>0?0:Math.PI;const cxg=cx+side*w*.12;
    const st=base-.85,en=base+.85;ctx.lineCap='butt';ctx.lineWidth=6;ctx.strokeStyle='rgba(5,7,16,.75)';ctx.beginPath();ctx.arc(cxg,cy,R,st,en);ctx.stroke();
    ctx.strokeStyle=ultReady?(Math.sin(vt*10)>0?'#ffffff':s.color):s.color;ctx.beginPath();
    if(side>0)ctx.arc(cxg,cy,R,en-(en-st)*p,en);else ctx.arc(cxg,cy,R,st,st+(en-st)*p);ctx.stroke();}
}

// ---- 弾・エフェクト（ワールド座標） ----
function drawProj(p){ctx.save();ctx.translate(p.x,p.y);
  switch(p.kind){
    case 'crescent':case 'wave':{ctx.rotate(p.a);const c=p.kind==='wave'?['#ffffff','160,220,255']:['#f6ecff','200,140,255'];ctx.shadowColor=p.color;ctx.shadowBlur=22;
      for(let i=0;i<4;i++){ctx.strokeStyle=i?`rgba(${c[1]},${.55-i*.12})`:c[0];ctx.lineWidth=i?12-i*2:5;ctx.beginPath();ctx.arc(-p.r*.6-i*7,0,p.r+i*3,-1.2,1.2);ctx.stroke();}break;}
    case 'bullet':{ctx.rotate(p.a);ctx.shadowColor=p.color;ctx.shadowBlur=14;const gr=ctx.createLinearGradient(-90,0,6,0);gr.addColorStop(0,'rgba(255,214,220,0)');gr.addColorStop(1,'#ffe4e8');
      ctx.strokeStyle=gr;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-90,0);ctx.lineTo(6,0);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(4,0,4,0,7);ctx.fill();break;}
    case 'tusk':{ctx.rotate(vt*18);ctx.shadowColor=p.color;ctx.shadowBlur=16;
      for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.fillStyle=i%2?'#ffcf4a':'#fff3c4';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(p.r,-5);ctx.lineTo(p.r+5,0);ctx.lineTo(p.r,5);ctx.closePath();ctx.fill();}
      ctx.fillStyle='#3a2600';ctx.beginPath();ctx.arc(0,0,4,0,7);ctx.fill();break;}
    case 'fire':{const f=1+.15*Math.sin(vt*40+p.x);const gr=ctx.createRadialGradient(0,0,1,0,0,p.r*1.9*f);gr.addColorStop(0,'#fffbe0');gr.addColorStop(.35,'#ffb347');gr.addColorStop(.7,'rgba(255,90,30,.6)');gr.addColorStop(1,'rgba(255,60,20,0)');
      ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,p.r*1.9*f,0,7);ctx.fill();break;}
    case 'star':{ctx.rotate(vt*8);ctx.shadowColor=p.color;ctx.shadowBlur=14;ctx.fillStyle='#f3e8ff';ctx.beginPath();
      for(let i=0;i<8;i++){const r=i%2?p.r*.4:p.r*1.2,a=i*Math.PI/4;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();break;}
    default:{ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(0,0,p.r,0,7);ctx.fill();}
  }
  ctx.restore();}
function drawWorld(){
  const g=G;ensureArena();
  ctx.drawImage(FLOOR,0,0,W,H);ctx.globalAlpha=.85;ctx.drawImage(DECAL,0,0,W,H);ctx.globalAlpha=1;
  // サドンデス中は縁が赤く脈打つ
  if(g.sd&&!g.over){const p=.5+.5*Math.sin(vt*6);arenaPath(ctx,-3);ctx.strokeStyle=`rgba(255,60,60,${.35+.45*p})`;ctx.lineWidth=10+6*p;ctx.stroke();}
  ctx.drawImage(RIM,-40,-40,W+80,H+80);
  // オーロラが盤面を支配する
  if(g.auroraBg>0){const A=Math.min(1,g.auroraBg/1.5,(7-g.auroraBg)*2+.0001);const tm=g.time;
    arenaPath(ctx);ctx.save();ctx.clip();ctx.fillStyle=`rgba(2,6,16,${.45*A})`;ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='lighter';
    for(let band=0;band<4;band++){const hue=[140,175,280,200][band];
      const gr=ctx.createLinearGradient(0,0,0,H*.85);gr.addColorStop(0,`hsla(${hue},90%,60%,0)`);
      gr.addColorStop(.45,`hsla(${hue},90%,60%,${.22*A})`);gr.addColorStop(1,`hsla(${hue},90%,60%,0)`);
      ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,0);
      for(let x=0;x<=W;x+=20)ctx.lineTo(x,120+band*86+Math.sin(x/96+tm*(1+band*.4)+band)*60);
      ctx.lineTo(W,0);ctx.closePath();ctx.fill();}
    ctx.restore();}
  for(const a of g.auroras){const fin=Math.min(1,a.t/.45),fout=Math.min(1,(a.life-a.t)/.35);const al=(a.t<.45?.35:1)*fin*fout;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let i=0;i<6;i++){const xo=Math.sin(g.time*2+a.ph+i)*6+(i-2.5)*6;
      const gr=ctx.createLinearGradient(0,a.y-a.h/2,0,a.y+a.h/2);
      gr.addColorStop(0,`hsla(${a.hue+i*12},95%,65%,0)`);gr.addColorStop(.35,`hsla(${a.hue+i*12},95%,65%,${.36*al})`);
      gr.addColorStop(.8,`hsla(${a.hue+60},95%,70%,${.22*al})`);gr.addColorStop(1,`hsla(${a.hue},95%,65%,0)`);
      ctx.fillStyle=gr;ctx.fillRect(a.x+xo-5,a.y-a.h/2,10,a.h);}
    ctx.restore();}
  // 雷の予告と落雷
  for(const k of g.strikes){
    if(!k.done){const p=1-k.t/.55;ctx.strokeStyle=`rgba(255,240,120,${.4+.5*p})`;ctx.setLineDash([8,6]);ctx.lineWidth=2.5;
      ctx.beginPath();ctx.arc(k.x,k.y,k.r,0,7);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle=`rgba(255,240,120,${.08+.15*p})`;ctx.beginPath();ctx.arc(k.x,k.y,k.r*p,0,7);ctx.fill();}
    else{const a=1-k.fade/.35;ctx.strokeStyle=`rgba(255,250,200,${a})`;ctx.lineWidth=7;ctx.shadowColor='#fff6a8';ctx.shadowBlur=18;ctx.beginPath();
      let x=k.x,y=k.y-420;ctx.moveTo(x,y);while(y<k.y){y+=36;x=k.x+rand(-20,20);ctx.lineTo(y>=k.y?k.x:x,Math.min(y,k.y));}ctx.stroke();ctx.shadowBlur=0;
      ctx.fillStyle=`rgba(255,245,160,${a*.5})`;ctx.beginPath();ctx.arc(k.x,k.y,k.r,0,7);ctx.fill();}
  }
  for(const r of g.rings){ctx.strokeStyle=r.color;ctx.globalAlpha=clamp(1-r.r/r.max,0,1);ctx.lineWidth=r.w||5;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,7);ctx.stroke();ctx.globalAlpha=1;}
  for(const s of g.shardsL){ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.a);ctx.globalAlpha=1-s.t/s.max;ctx.fillStyle=s.c;ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-6,-4);ctx.lineTo(-6,4);ctx.closePath();ctx.fill();ctx.restore();}
  ctx.globalAlpha=1;
  // 瞬間移動の残像
  for(const gh of g.ghosts){const sp=getSprite(gh.c,gh.pose?'attack':'normal');if(sp){const h=sp.h*sp.scale;drawSpriteAt(sp,gh.x,gh.y-h*.12,(gh.face*sp.nat)<0?-1:1,{alpha:.5*(1-gh.t/gh.max),img:sp.white});}}
  // ファイター（奥＝上にいるほうから描く）
  const order=[...g.f].sort((a,b)=>a.y-b.y);for(const s of order)if(!(g.timeStop&&g.timeStop.by===s))drawFighter(s);
  if(!g.timeStop)drawEffects();
  // 時間停止：止めた本人以外の世界をモノクロに
  if(g.timeStop){ctx.save();ctx.globalCompositeOperation='saturation';ctx.fillStyle='#808080';ctx.fillRect(-400,-400,W+800,H+800);ctx.restore();
    ctx.fillStyle='rgba(70,30,120,.22)';ctx.fillRect(-400,-400,W+800,H+800);drawFighter(g.timeStop.by);drawEffects();}
}
function drawEffects(){const g=G;
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of g.proj)drawProj(p);
  // 連続斬りの刃の嵐
  for(const b of g.flurry){if(b.t<0)continue;const p=b.t/b.max;ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.a);ctx.globalAlpha=1-p;
    const L=b.len*(.6+p*.6);ctx.shadowColor=b.c;ctx.shadowBlur=10;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.moveTo(-L/2,0);ctx.lineTo(0,-3.5);ctx.lineTo(L/2,0);ctx.lineTo(0,3.5);ctx.closePath();ctx.fill();
    ctx.strokeStyle=hexA(b.c||'#cfe9ff',.6);ctx.lineWidth=1.5;for(let i=-1;i<=1;i+=2){ctx.beginPath();ctx.moveTo(-L*.8,i*9);ctx.lineTo(-L*.2,i*9);ctx.stroke();}ctx.restore();}
  ctx.globalAlpha=1;ctx.shadowBlur=0;
  // 斬撃の弧
  for(const sl of g.slashes){const s=sl.o,p=sl.t/sl.max;const h=spriteH(s);const R=s.r+(sl.big?44:30);const off=sl.big?1.15:.75;const st=sl.a-off+(sl.big?0:rand(-.5,.5));
    ctx.globalAlpha=1-p;ctx.lineCap='round';ctx.shadowColor=sl.color;ctx.shadowBlur=14;ctx.strokeStyle='#ffffff';ctx.lineWidth=sl.big?9:5;
    ctx.beginPath();ctx.arc(s.x,s.y-h*.1,R,st,st+off*2*Math.min(1,p*2.5));ctx.stroke();
    ctx.strokeStyle=hexA(sl.color,.7);ctx.lineWidth=sl.big?3:2;ctx.beginPath();ctx.arc(s.x,s.y-h*.1,R+9,st+.1,st+off*2*Math.min(1,p*2.5));ctx.stroke();}
  ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.lineCap='butt';
  // ヒットの火花
  for(const s of g.sparks){const p=s.t/s.max;ctx.strokeStyle=`rgba(255,255,255,${1-p})`;ctx.lineWidth=3*(1-p)+1;
    for(let i=0;i<s.n;i++){const a=s.rot+i/s.n*Math.PI*2,r0=s.len*p*.4,r1=s.len*(.3+p*.8)*(i%2?.6:1);ctx.beginPath();ctx.moveTo(s.x+Math.cos(a)*r0,s.y+Math.sin(a)*r0);ctx.lineTo(s.x+Math.cos(a)*r1,s.y+Math.sin(a)*r1);ctx.stroke();}}
  // スタンガンの電撃
  for(const z of g.zaps){const a=z.a,b=z.b;ctx.strokeStyle=`rgba(170,230,255,${1-z.t/z.max})`;ctx.lineWidth=3;ctx.shadowColor='#9fe4ff';ctx.shadowBlur=12;
    for(let k=0;k<2;k++){ctx.beginPath();ctx.moveTo(a.x,a.y);for(let i=1;i<8;i++){const t=i/8;ctx.lineTo(lerp(a.x,b.x,t)+rand(-12,12),lerp(a.y,b.y,t)+rand(-12,12));}ctx.lineTo(b.x,b.y);ctx.stroke();}}
  ctx.shadowBlur=0;
  // 画（筆の一閃）
  for(const s of g.strokes){const p=s.t/s.max;ctx.lineCap='round';ctx.globalAlpha=1-easeIn(p);ctx.strokeStyle='#120c08';ctx.lineWidth=14*(1-p*.5);
    ctx.beginPath();ctx.arc(s.x,s.y,s.r,s.a,s.a+Math.PI*1.7*ease(p*2));ctx.stroke();ctx.strokeStyle='#ffcf4a';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(s.x,s.y,s.r+8,s.a,s.a+Math.PI*1.7*ease(p*2));ctx.stroke();}
  ctx.globalAlpha=1;ctx.lineCap='butt';
  // Glitch のノイズ
  for(const x of g.glitchFx){const a=1-x.t/.35;for(let i=0;i<14;i++){ctx.fillStyle=['#ff00e6','#00fff0','#ffffff'][i%3];ctx.globalAlpha=a*.8;
    ctx.fillRect(x.x+rand(-80,80),x.y+rand(-55,55),rand(10,70),rand(3,11));}ctx.globalAlpha=1;}
  for(const p of g.parts){ctx.globalAlpha=Math.max(0,1-p.t/p.max);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,7);ctx.fill();}
  for(const s of g.glyphs){if(s.t<0)continue;ctx.globalAlpha=Math.max(0,1-s.t/s.max);ctx.save();ctx.translate(s.x,s.y);if(s.spin)ctx.rotate(s.spin*s.t);
    ctx.font=s.c?`700 ${s.sz}px "DotGothic16",monospace`:`${s.sz}px ${EMOJI_FONT}`;ctx.fillStyle=s.c||'#fff';ctx.fillText(s.ch,0,0);ctx.restore();}
  ctx.globalAlpha=1;}

// ---- 画面座標の要素：ダメージ数字・技名 ----
function drawPops(){const g=G;ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of g.pops){const[x,y]=toScreen(p.x,p.y);const sc=1+.8*(1-ease(p.t/.12));ctx.globalAlpha=clamp((.95-p.t)*3.2,0,1);
    const fs=Math.round((p.big?32:21)*sc*(LAY.name==='tall'?.9:1));ctx.font=`800 ${fs}px "M PLUS 1p",sans-serif`;ctx.lineJoin='round';
    ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(p.txt,x,y);ctx.fillStyle=p.c;ctx.fillText(p.txt,x,y);}
  ctx.globalAlpha=1;}
function drawCalls(){const g=G;if(g.over)return;ctx.textAlign='center';ctx.textBaseline='middle';
  for(const s of g.f){const vis=s.calls.filter(c=>c.t>=0).slice(-2);if(!vis.length)continue;
    const h=spriteH(s);const[x,y0]=toScreen(s.x,s.y-h*.66);let y=y0;
    for(const c of vis.reverse()){ctx.globalAlpha=Math.min(1,(1-c.t)*4);ctx.font=`800 ${c.sub?13:15}px "M PLUS 1p",sans-serif`;const w=ctx.measureText(c.txt).width+16;
      const xx=clamp(x,w/2+4,LAY.VW-w/2-4);pill(xx-w/2,y-12,w,24);ctx.fillStyle='rgba(6,8,18,.82)';ctx.fill();ctx.strokeStyle=s.color;ctx.lineWidth=1.5;ctx.stroke();
      ctx.fillStyle=c.sub?'#ffd34d':'#ffffff';ctx.fillText(c.txt,xx,y+1);y-=27;}}
  ctx.globalAlpha=1;}
function pill(x,y,w,h){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,h/2);else ctx.rect(x,y,w,h);}
function rrect(x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);}
