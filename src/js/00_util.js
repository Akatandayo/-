// ================= 基本ユーティリティ =================
// ワールド座標：アリーナは WORLD×WORLD の正方形に内接する正八角形（辺が上下左右）
const WORLD=660, W=WORLD, H=WORLD;
const DT=1/120, TIME_LIMIT=120;   // サドンデスの開始は BAL.sdStart 秒（与ダメージが時間とともに増加）
const rand=(a,b)=>a+Math.random()*(b-a);
const randi=(a,b)=>Math.floor(rand(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const norm=(x,y)=>{const l=Math.hypot(x,y)||1;return [x/l,y/l]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>1-Math.pow(1-clamp(t,0,1),3);
const easeIn=t=>Math.pow(clamp(t,0,1),3);
const easeOutBack=t=>{t=clamp(t,0,1);const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const hexA=(h,a)=>{const n=parseInt(h.slice(1,7),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)/4294967295;};
const TEAM={red:{c:'#ff4655',c2:'#ff9a8f',dark:'#4a0b14',name:'赤',en:'RED'},blue:{c:'#3aa0ff',c2:'#9fd4ff',dark:'#0a2a52',name:'青',en:'BLUE'}};
const REDUCED=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---- 八角形アリーナ ----
const ARENA={cx:W/2,cy:H/2,a:W/2-6};   // a = 中心から各辺までの距離（アポセム）
ARENA.N=[...Array(8)].map((_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]);   // 各辺の外向き法線
ARENA.R=ARENA.a/Math.cos(Math.PI/8);
ARENA.V=[...Array(8)].map((_,k)=>{const t=(k+.5)*Math.PI/4;return [ARENA.cx+Math.cos(t)*ARENA.R,ARENA.cy+Math.sin(t)*ARENA.R];});   // 頂点
// 点が辺からどれだけ内側か（負なら外）
function arenaDepth(x,y){let m=1e9;for(const[nx,ny]of ARENA.N){const d=ARENA.a-((x-ARENA.cx)*nx+(y-ARENA.cy)*ny);if(d<m)m=d;}return m;}
const inArena=(x,y,margin=0)=>arenaDepth(x,y)>=margin;
function arenaClamp(p,margin){for(const[nx,ny]of ARENA.N){const d=(p.x-ARENA.cx)*nx+(p.y-ARENA.cy)*ny-(ARENA.a-margin);if(d>0){p.x-=nx*d;p.y-=ny*d;}}return p;}
function arenaRandom(margin=40){for(let i=0;i<60;i++){const p={x:rand(0,W),y:rand(0,H)};if(inArena(p.x,p.y,margin))return p;}return {x:ARENA.cx,y:ARENA.cy};}
// 円（半径 r）を壁で跳ね返す。当たった辺があれば true
function arenaBounce(s,r){let hit=false;
  for(const[nx,ny]of ARENA.N){const d=(s.x-ARENA.cx)*nx+(s.y-ARENA.cy)*ny-(ARENA.a-r);
    if(d>0){s.x-=nx*d;s.y-=ny*d;const vn=s.vx*nx+s.vy*ny;if(vn>0){s.vx-=2*vn*nx;s.vy-=2*vn*ny;hit=true;}}}
  return hit;}
function arenaPath(c,inset=0){const R=(ARENA.a-inset)/Math.cos(Math.PI/8);c.beginPath();
  for(let k=0;k<8;k++){const t=(k+.5)*Math.PI/4;const x=ARENA.cx+Math.cos(t)*R,y=ARENA.cy+Math.sin(t)*R;k?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();}

// 文字の折り返し（キャンバス用。結果はキャッシュ）
const WRAP={};
function wrapText(c,txt,maxW,font,maxLines=3){const key=font+'|'+maxW+'|'+maxLines+'|'+txt;if(WRAP[key])return WRAP[key];
  c.save();c.font=font;const lines=[];let cur='';
  for(const ch of [...txt]){const t=cur+ch;if(c.measureText(t).width>maxW&&cur){lines.push(cur);cur=ch;if(lines.length===maxLines)break;}else cur=t;}
  if(lines.length<maxLines&&cur)lines.push(cur);
  else if(lines.length===maxLines){let l=lines[maxLines-1];while(l.length&&c.measureText(l+'…').width>maxW)l=l.slice(0,-1);lines[maxLines-1]=l+'…';}
  c.restore();return WRAP[key]=lines;}
