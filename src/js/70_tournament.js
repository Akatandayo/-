// ================= トーナメント =================
// 同じ成績どうしで当たり、need 勝で決勝トーナメントへ（緑）、need 敗で脱落（赤）。最後は決勝（2本先取）
let T=null;
function shuffled(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function newTournament(entries,need,bo){
  T={ent:shuffled(entries).map((e,i)=>({i,char:e.char,skills:[...e.skills],w:0,l:0,st:'alive',opp:[],bye:0})),
    need,bo,finalBo:3,matches:[],queue:[],stage:'swiss',round:0,champ:null,bracket:[],nextBracket:[],last:null};
  return T;}
function tourCheck(e){if(e.w>=T.need)e.st='adv';else if(e.l>=T.need)e.st='out';}
function tourPlanSwiss(){
  const alive=T.ent.filter(e=>e.st==='alive');
  if(alive.length<=1){for(const e of alive)e.st='adv';tourPlayoffs();return;}
  T.round++;
  const pool=shuffled(alive).sort((a,b)=>(b.w-b.l)-(a.w-a.l)||b.w-a.w);const pairs=[];
  while(pool.length>1){const a=pool.shift();
    let j=pool.findIndex(b=>!a.opp.includes(b.i)&&b.w===a.w&&b.l===a.l);if(j<0)j=pool.findIndex(b=>b.w===a.w&&b.l===a.l);if(j<0)j=pool.findIndex(b=>!a.opp.includes(b.i));if(j<0)j=0;
    pairs.push([a,pool.splice(j,1)[0]]);}
  if(pool.length===1){const e=pool[0];e.w++;e.bye++;tourCheck(e);}   // 余った1人は不戦勝
  T.queue=pairs.map(([a,b])=>({a:a.i,b:b.i,stage:'swiss',round:T.round,bo:T.bo}));}
function tourPlayoffs(){T.stage='playoff';
  const adv=T.ent.filter(e=>e.st==='adv').sort((a,b)=>(b.w-b.l)-(a.w-a.l)||b.w-a.w);
  if(!adv.length){const best=[...T.ent].sort((a,b)=>(b.w-b.l)-(a.w-a.l))[0];tourChampion(best);return;}
  T.bracket=adv.map(e=>e.i);tourPlanBracket();}
function tourPlanBracket(){const list=[...T.bracket];
  if(list.length<=1){tourChampion(T.ent[list[0]]);return;}
  T.nextBracket=list.length%2?[list.shift()]:[];   // 奇数なら上位シードは不戦勝
  const fin=list.length===2&&!T.nextBracket.length;const pairs=[];while(list.length)pairs.push([list.shift(),list.pop()]);
  T.queue=pairs.map(([a,b])=>({a,b,stage:fin?'final':'semi',bo:fin?T.finalBo:T.bo}));}
function tourChampion(e){T.champ=e?e.i:null;T.stage='done';if(e)e.st='champ';T.queue=[];}
function tourNext(){for(let i=0;i<20&&!T.queue.length&&T.champ==null;i++){if(T.stage==='swiss')tourPlanSwiss();else{T.bracket=T.nextBracket;tourPlanBracket();}}
  return T.champ==null?T.queue.shift()||null:null;}
function tourResult(m,winTeam){const A=T.ent[m.a],B=T.ent[m.b],Wn=winTeam==='red'?A:B,Ls=winTeam==='red'?B:A;
  T.matches.push({a:m.a,b:m.b,w:Wn.i,stage:m.stage});A.opp.push(B.i);B.opp.push(A.i);T.last=T.matches.length-1;
  if(m.stage==='swiss'){Wn.w++;Ls.l++;tourCheck(Wn);tourCheck(Ls);}
  else{Ls.st='out';Ls.po=true;T.nextBracket.push(Wn.i);}}
const stageLabel=m=>!m?'':m.stage==='swiss'?`予選 第${m.round}ラウンド`:m.stage==='semi'?'準決勝':'決勝';

// ---- トーナメント表（網の目の画面） ----
function webGeom(){const n=T.ent.length,wide=LAY.name==='wide';const cx=LAY.VW/2,cy=wide?LAY.VH*.53:LAY.VH*.5;
  const rx=wide?Math.min(500,180+n*40):Math.min(222,150+n*10),ry=wide?Math.min(258,150+n*18):Math.min(340,220+n*16);
  return {cx,cy,rx,ry,size:wide?74:62,pos:T.ent.map((e,i)=>{const a=-Math.PI/2+(i+.5)/n*Math.PI*2;return {x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry,a};})};}
function curve(pa,pb,c,j,prog){const off=(hash('m'+j)-.5)*90;const nx=-(pb.y-pa.y),ny=pb.x-pa.x,l=Math.hypot(nx,ny)||1;
  const c1x=lerp(pa.x,c.x,.78)+nx/l*off,c1y=lerp(pa.y,c.y,.78)+ny/l*off,c2x=lerp(pb.x,c.x,.78)+nx/l*off,c2y=lerp(pb.y,c.y,.78)+ny/l*off;
  ctx.beginPath();ctx.moveTo(pa.x,pa.y);
  if(prog>=1)ctx.bezierCurveTo(c1x,c1y,c2x,c2y,pb.x,pb.y);
  else{const N=28;for(let i=1;i<=N*prog;i++){const t=i/N,u=1-t;ctx.lineTo(u*u*u*pa.x+3*u*u*t*c1x+3*u*t*t*c2x+t*t*t*pb.x,u*u*u*pa.y+3*u*u*t*c1y+3*u*t*t*c2y+t*t*t*pb.y);}}
  ctx.stroke();}
function drawWeb(st){
  drawBg();const g=webGeom(),wide=LAY.name==='wide',c={x:g.cx,y:g.cy};const champ=T.champ!=null?T.ent[T.champ]:null;
  // 対戦済みの線（最新の1本は描き足していく）
  ctx.save();ctx.lineCap='round';
  T.matches.forEach((m,j)=>{const isLast=j===T.last&&st.t<1.2;const prog=isLast?ease(st.t/1.0):1;
    const pa=g.pos[m.a],pb=g.pos[m.b];ctx.strokeStyle=champ&&(m.a===champ.i||m.b===champ.i)?'rgba(255,211,77,.8)':'rgba(255,255,255,.62)';ctx.lineWidth=2;ctx.shadowColor='rgba(200,220,255,.9)';ctx.shadowBlur=6;
    curve(pa,pb,c,j,prog);});
  ctx.restore();
  // 次の試合：2人から中央へ光る線
  const cur=st.cur;
  if(cur&&!champ){const p=ease((st.t-.4)/.8);ctx.save();ctx.lineCap='round';ctx.setLineDash([10,8]);ctx.lineDashOffset=-vt*40;ctx.lineWidth=3;
    for(const[i,col]of[[cur.a,TEAM.red.c],[cur.b,TEAM.blue.c]]){const pa=g.pos[i];ctx.strokeStyle=col;ctx.shadowColor=col;ctx.shadowBlur=10;ctx.globalAlpha=p;
      ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.quadraticCurveTo(lerp(pa.x,c.x,.5),c.y+(pa.y<c.y?-60:60),c.x+(i===cur.a?-60:60),c.y);ctx.stroke();}
    ctx.restore();}
  // 中央：次の対戦（シルエット）または優勝者
  if(champ)drawChampion(st,g,champ);else if(cur)drawVsCenter(st,g,cur);
  // 出場者アイコン
  T.ent.forEach((e,i)=>drawEntrantIcon(e,g.pos[i],g.size,cur&&(cur.a===i||cur.b===i),st));
  // 見出し・凡例
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${wide?26:22}px "Bebas Neue",sans-serif`;ctx.letterSpacing='6px';ctx.fillStyle='rgba(255,255,255,.9)';
  ctx.fillText('TOURNAMENT',LAY.VW/2,wide?30:34);ctx.letterSpacing='0px';ctx.font='800 14px "M PLUS 1p",sans-serif';ctx.fillStyle='#ffd34d';
  ctx.fillText(champ?'優勝決定！':stageLabel(cur),LAY.VW/2,wide?56:60);ctx.restore();
  ctx.save();ctx.font='800 12px "M PLUS 1p",sans-serif';ctx.textBaseline='middle';ctx.textAlign='right';const lx=wide?LAY.VW-18:LAY.VW/2+92,ly=wide?LAY.VH-40:88;
  ctx.fillStyle='rgba(230,235,255,.8)';ctx.fillText(`${T.need}敗 = 脱落`,lx-40,ly);ctx.fillText(`${T.need}勝 = 決勝トーナメントへ`,lx-40,ly+20);
  ctx.fillStyle=TEAM.red.c;ctx.fillRect(lx-32,ly-1.5,30,3);ctx.fillStyle='#3fe08a';ctx.fillRect(lx-32,ly+18.5,30,3);ctx.restore();}
function drawEntrantIcon(e,p,size,hot,st){const C=CHARS[e.char];const rot=(hash('e'+e.i+e.char)-.5)*.55;
  const col=e.st==='adv'?'#3fe08a':e.st==='out'?'#ff4655':e.st==='champ'?'#ffd34d':'#ffffff';
  ctx.save();ctx.translate(p.x,p.y);const sc=hot?1+.06*Math.sin(vt*5):1;ctx.scale(sc,sc);ctx.rotate(rot);
  ctx.shadowColor=hot?'#ffffff':'rgba(0,0,0,.8)';ctx.shadowBlur=hot?18:10;ctx.fillStyle='#05060d';ctx.fillRect(-size/2-5,-size/2-5,size+10,size+10);ctx.shadowBlur=0;
  const face=faceCanvas(C,'normal',128);ctx.drawImage(face,-size/2,-size/2,size,size);
  if(e.st==='out'){ctx.fillStyle='rgba(60,0,8,.6)';ctx.fillRect(-size/2,-size/2,size,size);ctx.strokeStyle='#ff4655';ctx.lineWidth=5;ctx.lineCap='round';
    for(const dx of[-size*.16,size*.16]){ctx.beginPath();ctx.moveTo(dx-size*.16,-size*.2);ctx.lineTo(dx+size*.16,size*.2);ctx.moveTo(dx+size*.16,-size*.2);ctx.lineTo(dx-size*.16,size*.2);ctx.stroke();}}
  ctx.strokeStyle=col;ctx.lineWidth=e.st==='alive'?2:3.5;ctx.strokeRect(-size/2-5,-size/2-5,size+10,size+10);
  // 勝ち（緑）・負け（赤）の印
  const mk=(n,c,y)=>{for(let k=0;k<n;k++){ctx.fillStyle=c;ctx.fillRect(-size/2+k*13,y,10,4);}};
  mk(e.w,'#3fe08a',size/2+10);mk(e.l,'#ff4655',size/2+17);
  ctx.restore();
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 12px "M PLUS 1p",sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#000';
  const ny=p.y+(p.y>LAY.VH/2?-(size/2+20):size/2+32);ctx.strokeText(C.name,p.x,ny);ctx.fillStyle='#fff';ctx.fillText(C.name,p.x,ny);ctx.restore();}
function drawVsCenter(st,g,cur){const wide=LAY.name==='wide';const a=ease((st.t-.5)/.5);if(a<=0)return;
  const bw=wide?150:118,bh=wide?190:158;ctx.save();ctx.globalAlpha=a;
  for(const[i,dx,team]of[[cur.a,-1,'red'],[cur.b,1,'blue']]){const C=CHARS[T.ent[i].char];const x=g.cx+dx*(bw/2+18),y=g.cy;
    ctx.fillStyle='rgba(255,255,255,.06)';ctx.fillRect(x-bw/2,y-bh/2,bw,bh);ctx.strokeStyle=hexA(TEAM[team].c,.5);ctx.lineWidth=1.5;ctx.strokeRect(x-bw/2,y-bh/2,bw,bh);
    const sp=getSprite(C,'normal');if(sp){const k=(bh*.82)/(sp.h*sp.scale);const flip=(dx>0?-1:1)*sp.nat<0?-1:1;
      drawSpriteAt(sp,x,y+bh*.06,flip,{k,img:sp.black,glow:sp.glow[team],glowA:.5});}
    ctx.font='11px "Bebas Neue",sans-serif';ctx.letterSpacing='2px';ctx.fillStyle='rgba(255,255,255,.85)';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(C.en,x,y-bh/2-10);ctx.letterSpacing='0px';}
  ctx.font=`${wide?34:28}px "Dela Gothic One",sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=6;ctx.strokeStyle='#000';ctx.strokeText('VS',g.cx,g.cy);ctx.fillStyle='#fff';ctx.fillText('VS',g.cx,g.cy);
  ctx.restore();}
function drawChampion(st,g,e){const C=CHARS[e.char];const a=ease(st.t/.8);const wide=LAY.name==='wide';
  ctx.save();ctx.globalAlpha=a;const sp=getSprite(C,'normal');
  const R=ctx.createRadialGradient(g.cx,g.cy,10,g.cx,g.cy,wide?230:200);R.addColorStop(0,'rgba(255,211,77,.35)');R.addColorStop(1,'rgba(255,211,77,0)');ctx.fillStyle=R;ctx.fillRect(g.cx-260,g.cy-260,520,520);
  for(let i=0;i<14;i++){const an=vt*.4+i/14*Math.PI*2;ctx.strokeStyle='rgba(255,220,120,.18)';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(g.cx,g.cy);ctx.lineTo(g.cx+Math.cos(an)*300,g.cy+Math.sin(an)*300);ctx.stroke();}
  if(sp){const k=(wide?250:200)/(sp.h*sp.scale);drawSpriteAt(sp,g.cx,g.cy+(wide?10:-34),1,{k,glow:sp.glow.gold,glowA:.9});}
  ctx.font=`${wide?40:34}px ${EMOJI_FONT}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('👑',g.cx,g.cy-(wide?150:150)+Math.sin(vt*3)*4);
  ctx.font=`${wide?44:34}px "Dela Gothic One",sans-serif`;ctx.lineWidth=8;ctx.strokeStyle='#2a1500';const tg=ctx.createLinearGradient(0,g.cy+100,0,g.cy+150);tg.addColorStop(0,'#fff6c9');tg.addColorStop(1,'#ff9d3d');
  ctx.strokeText('CHAMPION',g.cx,g.cy+(wide?150:84));ctx.fillStyle=tg;ctx.fillText('CHAMPION',g.cx,g.cy+(wide?150:84));
  ctx.restore();drawCharName(C,g.cx,g.cy+(wide?196:124),wide?30:26,'center',wide?300:200,{en:true});
  // 紙吹雪
  for(const p of CONF){p.y+=p.v*.016;p.x+=Math.sin(vt*2+p.ph)*.0006;if(p.y>LAY.VH+10){p.y=-10;p.x=Math.random();}ctx.save();ctx.translate(p.x*LAY.VW,p.y);ctx.rotate(vt*p.r);ctx.fillStyle=p.c;ctx.fillRect(-4,-2,8,4);ctx.restore();}}
const CONF=[...Array(70)].map(()=>({x:Math.random(),y:rand(-900,0),v:rand(60,160),ph:rand(0,6),r:rand(-6,6),c:pick(['#ffd34d','#ff4655','#3aa0ff','#3fe08a','#ffffff','#c9a6ff'])}));
