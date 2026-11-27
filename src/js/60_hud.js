// ================= HUD（画面座標） =================
// キャラ名：キャラごとの書体・色。独はグリッチ（色ずれ）させる
function drawCharName(C,x,y,size,align,maxW,opt={}){
  ctx.save();ctx.textAlign=align;ctx.textBaseline='middle';
  const f=s=>`${s}px ${C.vis.font},"M PLUS 1p",sans-serif`;ctx.font=f(size);
  const w=ctx.measureText(C.name).width;if(w>maxW){size=Math.max(10,size*maxW/w);ctx.font=f(size);}
  ctx.lineJoin='round';
  if(C.vis.glitch){const j=Math.sin(vt*7.3)>.86?rand(-4,4):0;ctx.globalCompositeOperation='lighter';
    ctx.fillStyle='rgba(0,255,240,.75)';ctx.fillText(C.name,x-2-j,y);ctx.fillStyle='rgba(255,0,200,.75)';ctx.fillText(C.name,x+2+j,y);ctx.globalCompositeOperation='source-over';}
  ctx.lineWidth=Math.max(3,size*.18);ctx.strokeStyle=C.vis.edge;ctx.strokeText(C.name,x,y);ctx.fillStyle=opt.ink||C.vis.ink;ctx.fillText(C.name,x,y);
  if(opt.en){ctx.font=`${Math.max(9,size*.36)}px "Bebas Neue",sans-serif`;ctx.letterSpacing='2px';ctx.globalAlpha=.75;ctx.fillStyle='#ffffff';
    ctx.fillText(C.en,x,y+size*.62);}
  ctx.restore();}
// 斜めに切った帯（平行四辺形）
function slant(x,y,w,h,k){ctx.beginPath();ctx.moveTo(x+k,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-k,y+h);ctx.lineTo(x,y+h);ctx.closePath();}
function hpBar(s,x,y,w,h,dir){   // dir: 1=左から減る（赤）/ -1=右から減る（青）
  s.shownHp+= (s.hp-s.shownHp)*Math.min(1,.06+ (s.shownHp>s.hp?.0:.5));
  const p=clamp(s.hp/s.maxHp,0,1),q=clamp(s.shownHp/s.maxHp,0,1),k=h*.8;
  ctx.save();slant(x,y,w,h,k);ctx.fillStyle='rgba(4,6,14,.85)';ctx.fill();ctx.clip();
  const fx=dir>0?x:x+w*(1-q),fw=w*q;ctx.fillStyle='rgba(255,255,255,.75)';ctx.fillRect(fx,y,fw,h);
  const gx=dir>0?x:x+w*(1-p),gw=w*p;const gr=ctx.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,TEAM[s.team].c2);gr.addColorStop(.5,s.color);gr.addColorStop(1,TEAM[s.team].dark);
  ctx.fillStyle=gr;if(p<.3&&Math.sin(vt*14)>0)ctx.fillStyle='#ffffff';ctx.fillRect(gx,y,gw,h);
  ctx.restore();slant(x,y,w,h,k);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;ctx.stroke();}
function skillIcon(s,k,x,y,sz){const d=k.def;const wait=d.once&&!k.used&&G&&!G.over&&!d.cond(s,s.foe,G);const rdy=k.cd<=0&&!k.used&&!wait;
  const pop=1+k.flash*.35;ctx.save();ctx.translate(x+sz/2,y+sz/2);ctx.scale(pop,pop);
  rrect(-sz/2,-sz/2,sz,sz,6);ctx.fillStyle=rdy?'rgba(18,22,44,.95)':'rgba(8,10,20,.9)';ctx.fill();
  ctx.font=`${sz*.62}px ${EMOJI_FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=k.used?.35:1;ctx.fillText(d.icon,0,1);ctx.globalAlpha=1;
  if(!rdy&&!k.used){const p=wait?1:clamp(k.cd/cdFull(k),0,1);ctx.fillStyle='rgba(0,0,0,.62)';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,sz*.72,-Math.PI/2,-Math.PI/2+Math.PI*2*p);ctx.closePath();
    ctx.save();rrect(-sz/2,-sz/2,sz,sz,6);ctx.clip();ctx.fill();ctx.restore();}
  rrect(-sz/2,-sz/2,sz,sz,6);ctx.strokeStyle=rdy?s.color:'rgba(255,255,255,.18)';ctx.lineWidth=rdy?2:1;ctx.stroke();
  if(k.flash>0){ctx.globalAlpha=k.flash;ctx.fillStyle='#fff';rrect(-sz/2,-sz/2,sz,sz,6);ctx.fill();ctx.globalAlpha=1;}
  ctx.restore();}

const cdFull=k=>Math.max(k.cdMax||k.def.cd||1,k.cd,.01);
// ---- 横長：四隅のネームプレート ----
function plateWide(s,side){
  const C=s.char,W2=344,x=side<0?16:LAY.VW-16-W2,y=14,ph=64;
  const fx=side<0?x:x+W2-ph,px=side<0?x+ph+6:x,pw=W2-ph-6;
  // 顔
  const face=faceCanvas(C,poseOf(s),128);ctx.save();rrect(fx,y,ph,ph,8);ctx.clip();ctx.drawImage(face,fx,y,ph,ph);
  if(s.flash>0){ctx.globalAlpha=s.flash/.12*.6;ctx.fillStyle='#ff2a3a';ctx.fillRect(fx,y,ph,ph);ctx.globalAlpha=1;}ctx.restore();
  rrect(fx,y,ph,ph,8);ctx.strokeStyle=s.color;ctx.lineWidth=3;ctx.stroke();
  // 名前の帯
  const nh=40;ctx.save();slant(px,y,pw,nh,side<0?0:0);const gr=ctx.createLinearGradient(px,0,px+pw,0);
  if(side<0){gr.addColorStop(0,C.vis.plate[1]);gr.addColorStop(1,C.vis.plate[0]);}else{gr.addColorStop(0,C.vis.plate[0]);gr.addColorStop(1,C.vis.plate[1]);}
  ctx.fillStyle=gr;ctx.fill();ctx.clip();
  ctx.globalAlpha=.16;ctx.fillStyle='#fff';for(let i=0;i<pw;i+=7)ctx.fillRect(px+i,y,1,nh);ctx.globalAlpha=1;   // 細い縦線の質感
  ctx.fillStyle=s.color;ctx.fillRect(side<0?px:px+pw-5,y,5,nh);ctx.restore();
  drawCharName(C,side<0?px+14:px+pw-14,y+nh/2-3,27,side<0?'left':'right',pw-90);
  ctx.save();ctx.font='13px "Bebas Neue",sans-serif';ctx.letterSpacing='2px';ctx.fillStyle='rgba(255,255,255,.7)';ctx.textAlign=side<0?'right':'left';ctx.textBaseline='middle';
  ctx.fillText(C.en,side<0?px+pw-10:px+10,y+nh-9);ctx.restore();
  // HP
  hpBar(s,px,y+nh+4,pw,11,side<0?1:-1);
  ctx.save();ctx.font='14px "DotGothic16",monospace';ctx.textBaseline='middle';ctx.textAlign=side<0?'left':'right';ctx.lineWidth=3;ctx.strokeStyle='#000';
  const hpT=`${Math.ceil(s.hp)}`;const hx=side<0?px+4:px+pw-4;ctx.strokeText(hpT,hx,y+nh+24);ctx.fillStyle='#fff';ctx.fillText(hpT,hx,y+nh+24);ctx.restore();
  // 技アイコン
  const sz=24;let ix=side<0?px+52:px+pw-52-sz;for(const k of s.skills){skillIcon(s,k,ix,y+nh+19,sz);ix+=side<0?sz+5:-(sz+5);}
}
// ---- 横長：左右の技カード ----
function drawCard(s,k,x,y,w,h,side){const d=k.def;const wait=d.once&&!k.used&&!G.over&&!d.cond(s,s.foe,G);const rdy=k.cd<=0&&!k.used&&!wait;
  const off=-side*k.flash*12;ctx.save();ctx.translate(off,0);
  rrect(x,y,w,h,10);ctx.fillStyle=rdy?'rgba(14,18,40,.9)':'rgba(7,9,20,.86)';ctx.fill();
  ctx.save();rrect(x,y,w,h,10);ctx.clip();ctx.fillStyle=hexA(s.color,rdy?.9:.35);ctx.fillRect(side<0?x:x+w-4,y,4,h);
  if(rdy){const g=ctx.createLinearGradient(x,0,x+w,0);const c=hexA(s.color,.16);if(side<0){g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');}else{g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,c);}ctx.fillStyle=g;ctx.fillRect(x,y,w,h);}
  ctx.restore();
  rrect(x,y,w,h,10);ctx.strokeStyle=hexA(s.color,rdy?.95:.35);ctx.lineWidth=rdy?2:1.2;ctx.stroke();
  // アイコン＋CTの輪
  const bx=x+32,by=y+30;ctx.beginPath();ctx.arc(bx,by,20,0,7);ctx.fillStyle='#151a36';ctx.fill();
  ctx.font=`22px ${EMOJI_FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=k.used?.35:1;ctx.fillText(d.icon,bx,by+1);ctx.globalAlpha=1;
  const p=k.used?0:wait?0:rdy?1:1-clamp(k.cd/cdFull(k),0,1);
  ctx.lineWidth=3.5;ctx.strokeStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(bx,by,23,0,7);ctx.stroke();
  ctx.strokeStyle=rdy?s.color:TEAM[s.team].c2;ctx.beginPath();ctx.arc(bx,by,23,-Math.PI/2,-Math.PI/2+Math.PI*2*p);ctx.stroke();
  // 名前・種別
  const kd=KIND[d.kind]||KIND.atk;ctx.font='800 11px "M PLUS 1p",sans-serif';const tw=ctx.measureText(kd.t).width+12;
  pill(x+w-12-tw,y+9,tw,18);ctx.fillStyle=kd.c;ctx.fill();ctx.fillStyle='#0b0d18';ctx.textAlign='center';ctx.fillText(kd.t,x+w-12-tw/2,y+18.5);
  ctx.font='800 15px "M PLUS 1p",sans-serif';ctx.textAlign='left';ctx.fillStyle='#ffffff';
  let nm=d.name;const nmax=w-66-tw-10;while(ctx.measureText(nm).width>nmax&&nm.length>1)nm=nm.slice(0,-1);if(nm!==d.name)nm+='…';ctx.fillText(nm,x+60,y+19);
  // 説明
  const font='500 11px "M PLUS 1p",sans-serif';const lines=wrapText(ctx,d.desc,w-72,font,3);ctx.font=font;ctx.fillStyle='rgba(205,212,240,.86)';
  lines.forEach((l,i)=>ctx.fillText(l,x+60,y+39+i*14));
  // 下段：CT と状態
  ctx.font='12px "DotGothic16",monospace';ctx.fillStyle='rgba(205,212,240,.7)';ctx.fillText(d.once?'1回のみ':`CT ${d.cd}s`,x+12,y+h-11);
  ctx.textAlign='right';let st,sc;
  if(k.used){st='使用済';sc='rgba(205,212,240,.6)';}else if(wait){st='待機中';sc='rgba(205,212,240,.75)';}else if(rdy){st='READY';sc=TEAM[s.team].c2;}else{st=k.cd.toFixed(1)+'s';sc='#ffffff';}
  ctx.fillStyle=sc;ctx.fillText(st,x+w-12,y+h-11);
  if(k.flash>0){ctx.globalAlpha=k.flash*.55;rrect(x,y,w,h,10);ctx.fillStyle='#ffffff';ctx.fill();ctx.globalAlpha=1;}
  ctx.restore();}
function cardsWide(s,side){const w=300,h=100,x=side<0?16:LAY.VW-16-w;let y=124;for(const k of s.skills){drawCard(s,k,x,y,w,h,side);y+=h+8;}return y;}
// ---- 戦況ログ（最近使われた技） ----
function drawFeed(team,x,y,w,align,max=3,dy=26){if(!G)return;const list=G.feedList.filter(e=>e.team===team).slice(0,max);
  ctx.textBaseline='middle';
  list.forEach((e,i)=>{const a=clamp((4.5-e.t)*1.2,0,1)*(1-i*.22);if(a<=0)return;ctx.globalAlpha=a;ctx.font='800 13px "M PLUS 1p",sans-serif';
    const txt=e.text;const tw=Math.min(w-34,ctx.measureText(txt).width);const bw=tw+40;const bx=align==='left'?x:x+w-bw,by=y+i*dy;
    pill(bx,by-11,bw,22);ctx.fillStyle='rgba(6,8,18,.78)';ctx.fill();ctx.strokeStyle=hexA(TEAM[team].c,.7);ctx.lineWidth=1.2;ctx.stroke();
    ctx.font=`13px ${EMOJI_FONT}`;ctx.textAlign='center';ctx.fillText(e.icon,bx+14,by+1);
    ctx.font='800 13px "M PLUS 1p",sans-serif';ctx.textAlign='left';ctx.fillStyle='#fff';ctx.fillText(txt,bx+26,by+1,w-34);});
  ctx.globalAlpha=1;}
// ---- スコア・時間 ----
function scoreText(){return [M.score.red,M.score.blue];}
function drawScore(cx,cy,big){const[a,b]=scoreText();ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  const fs=big?34:22;ctx.font=`${fs}px "DotGothic16",monospace`;ctx.lineWidth=5;ctx.strokeStyle='#000';
  const gap=fs*.95;ctx.strokeText('-',cx,cy);ctx.fillStyle='#fff';ctx.fillText('-',cx,cy);
  ctx.strokeText(a,cx-gap,cy);ctx.fillStyle=TEAM.red.c2;ctx.fillText(a,cx-gap,cy);ctx.strokeText(b,cx+gap,cy);ctx.fillStyle=TEAM.blue.c2;ctx.fillText(b,cx+gap,cy);
  ctx.restore();}
function drawTimer(cx,y,w){const t=G.time;ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  const sdOn=G.sd&&!G.over;ctx.font='13px "DotGothic16",monospace';ctx.fillStyle=sdOn?'#ff7b7b':'rgba(220,226,255,.85)';
  const label=G.over?(G.over.how==='KO'?'決着':'時間切れ'):sdOn?`SUDDEN DEATH ×${G.sdMul().toFixed(1)}`:`${t.toFixed(1)}s`;
  ctx.fillText(label,cx,y);
  const bw=w,bx=cx-bw/2,by=y+11;ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(bx,by,bw,3);
  ctx.fillStyle=sdOn?'#ff4d4d':'#ffd34d';ctx.fillRect(bx,by,bw*Math.min(1,t/BAL.sdStart),3);
  if(M.bo>1){ctx.font='800 11px "M PLUS 1p",sans-serif';ctx.fillStyle='rgba(220,226,255,.6)';ctx.fillText(`ROUND ${M.round} ・ ${M.need}本先取`,cx,by+14);}
  ctx.restore();}

// ---- 縦長：上部のVSバナー ----
function bannerTall(){const[a,b]=G.f;const y=8,bh=118;
  for(const[s,side]of[[a,-1],[b,1]]){const C=s.char;const x0=side<0?8:272,w=260;
    ctx.save();ctx.beginPath();if(side<0){ctx.moveTo(x0,y);ctx.lineTo(x0+w+6,y);ctx.lineTo(x0+w-14,y+bh);ctx.lineTo(x0,y+bh);}else{ctx.moveTo(x0+14,y);ctx.lineTo(x0+w,y);ctx.lineTo(x0+w,y+bh);ctx.lineTo(x0-6,y+bh);}
    ctx.closePath();const gr=ctx.createLinearGradient(x0,0,x0+w,0);gr.addColorStop(side<0?0:1,C.vis.plate[1]);gr.addColorStop(side<0?1:0,C.vis.plate[0]);ctx.fillStyle=gr;ctx.fill();ctx.clip();
    const bust=bustCanvas(C,240,240);const bw=104;ctx.drawImage(bust,side<0?x0:x0+w-bw,y,bw,bh);
    if(s.flash>0){ctx.globalAlpha=s.flash/.12*.45;ctx.fillStyle='#ff2a3a';ctx.fillRect(side<0?x0:x0+w-bw,y,bw,bh);ctx.globalAlpha=1;}
    const fade=ctx.createLinearGradient(side<0?x0+bw-40:x0+w-bw+40,0,side<0?x0+bw:x0+w-bw,0);fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,hexA(C.vis.plate[0],.9));
    ctx.fillStyle=fade;ctx.fillRect(side<0?x0+bw-40:x0+w-bw,y,40,bh);
    ctx.restore();
    const nL=side<0?x0+bw+8:316,nR=side<0?224:x0+w-bw-8;drawCharName(C,(nL+nR)/2,y+44,25,'center',nR-nL,{en:true});
    // HP
    hpBar(s,side<0?10:278,y+bh+8,252,13,side<0?1:-1);
    ctx.save();ctx.font='13px "DotGothic16",monospace';ctx.textBaseline='middle';ctx.textAlign=side<0?'left':'right';ctx.lineWidth=3;ctx.strokeStyle='#000';
    const hx=side<0?14:526;ctx.strokeText(String(Math.ceil(s.hp)),hx,y+bh+30);ctx.fillStyle='#fff';ctx.fillText(String(Math.ceil(s.hp)),hx,y+bh+30);ctx.restore();
    const sz=28;let ix=side<0?60:480-sz;for(const k of s.skills){skillIcon(s,k,ix,y+bh+24,sz);ix+=side<0?sz+6:-(sz+6);}
  }
  // VS エンブレム
  ctx.save();ctx.translate(270,y+50);ctx.rotate(-.08);ctx.font='38px "Dela Gothic One",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=7;ctx.strokeStyle='#120a02';ctx.strokeText('VS',0,0);const vg=ctx.createLinearGradient(0,-18,0,18);vg.addColorStop(0,'#fff6c9');vg.addColorStop(.5,'#ffd34d');vg.addColorStop(1,'#ff7a2b');ctx.fillStyle=vg;ctx.fillText('VS',0,0);ctx.restore();
  drawScore(270,y+92,false);}

// ---- まとめて描く ----
function drawHUD(){if(!G)return;const[a,b]=G.f;
  if(LAY.name==='wide'){plateWide(a,-1);plateWide(b,1);const ya=cardsWide(a,-1),yb=cardsWide(b,1);
    drawScore(LAY.VW/2,30,true);drawTimer(LAY.VW/2,62,150);
    drawFeed('red',16,Math.max(ya,560)+12,300,'left',3);drawFeed('blue',LAY.VW-316,Math.max(yb,560)+12,300,'right',3);}
  else{bannerTall();drawTimer(270,198,170);drawFeed('red',10,LAY.VH-62,256,'left',2);drawFeed('blue',274,LAY.VH-62,256,'right',2);}
}
