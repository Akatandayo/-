// ================= 画像・スプライト =================
const mkCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};
const IMGS={};
function img(src){if(!IMGS[src]){const i=new Image();i.decoding='async';i.src=src;IMGS[src]=i;}return IMGS[src];}
const ready=i=>!!i&&(i instanceof HTMLCanvasElement||(i.complete&&i.naturalWidth>0));
for(const C of Object.values(CHARS))if(C.art)for(const k in C.art)img(C.art[k].src);
const EMOJI_FONT='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

// 画像の一部を切り抜いて描く（はみ出した範囲は描かない＝ブラウザ差を出さない）
function drawCrop(x,im,sx,sy,sw,sh,dx,dy,dw,dh){
  const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;const kx=dw/sw,ky=dh/sh;
  let x0=Math.max(0,sx),y0=Math.max(0,sy),x1=Math.min(iw,sx+sw),y1=Math.min(ih,sy+sh);if(x1<=x0||y1<=y0)return;
  x.drawImage(im,x0,y0,x1-x0,y1-y0,dx+(x0-sx)*kx,dy+(y0-sy)*ky,(x1-x0)*kx,(y1-y0)*ky);}
function trimCanvas(c){const x=c.getContext('2d');const d=x.getImageData(0,0,c.width,c.height).data;
  let x0=c.width,y0=c.height,x1=0,y1=0;
  for(let y=0;y<c.height;y++)for(let i=0;i<c.width;i++)if(d[(y*c.width+i)*4+3]>8){if(i<x0)x0=i;if(i>x1)x1=i;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x1<x0)return c;const o=mkCanvas(x1-x0+1,y1-y0+1);o.getContext('2d').drawImage(c,-x0,-y0);return o;}
function tint(src,w,h,color){const c=mkCanvas(w,h),x=c.getContext('2d');x.drawImage(src,0,0,w,h);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,w,h);return c;}
// 影だけを描く小技で、ぼかした光（チームカラーのオーラ）を作る
function glowOf(sil,w,h,color,blur){const P=blur*2,c=mkCanvas(w+P*2,h+P*2),x=c.getContext('2d');
  x.shadowColor=color;x.shadowBlur=blur;x.shadowOffsetX=20000;x.drawImage(sil,P-20000,P,w,h);x.drawImage(sil,P-20000,P,w,h);return {c,P};}
// 絵文字を、白フチのステッカー風スプライトにする
function emojiSprite(glyph){const S=380,c=mkCanvas(S*1.3,S*1.3),x=c.getContext('2d');
  x.font=`${S}px ${EMOJI_FONT}`;x.textAlign='center';x.textBaseline='middle';x.fillText(glyph,c.width/2,c.height/2+S*.05);
  const t=trimCanvas(c),ow=14,sil=tint(t,t.width,t.height,'#ffffff'),o=mkCanvas(t.width+ow*2,t.height+ow*2),y=o.getContext('2d');
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2;y.drawImage(sil,ow+Math.cos(a)*ow,ow+Math.sin(a)*ow);}
  y.globalCompositeOperation='source-in';y.fillStyle='#ffffff';y.fillRect(0,0,o.width,o.height);y.globalCompositeOperation='source-over';
  y.drawImage(t,ow,ow);return o;}

// スプライト：キャラ×ポーズごとに、本体・白シルエット（被弾フラッシュ）・黒シルエット・チーム色の光を用意
const SPRITES={};
function getSprite(C,pose){
  if(pose==='attack'&&!(C.art&&C.art.attack))pose='normal';
  const key=C.id+':'+pose;if(SPRITES[key])return SPRITES[key];
  let src,w,h,scale,nat;
  if(C.art){const a=C.art[pose]||C.art.normal,im=img(a.src);if(!ready(im))return null;
    src=im;w=im.naturalWidth;h=im.naturalHeight;scale=C.vis.h/(C.art.normal.h);nat=a.nat??C.vis.nat;
    if(pose!=='normal'){const n=img(C.art.normal.src);if(ready(n))scale=C.vis.h/n.naturalHeight;}}
  else{src=emojiSprite(C.vis.glyph);w=src.width;h=src.height;scale=C.vis.h/h;nat=C.vis.nat;}
  const white=tint(src,w,h,'#ffffff');
  const rec={src,w,h,scale,nat,white,black:tint(src,w,h,'#05060c'),tc:{red:tint(src,w,h,TEAM.red.c),blue:tint(src,w,h,TEAM.blue.c)},glow:{red:glowOf(white,w,h,TEAM.red.c,16),blue:glowOf(white,w,h,TEAM.blue.c,16),gold:glowOf(white,w,h,'#ffd34d',18)}};
  return SPRITES[key]=rec;}

// 顔（HUD・編成画面のアイコン）：頭部を少し広めに切り抜いた正方形
const FACES={};
function faceCanvas(C,pose,size,zoom=1.32){
  if(pose==='attack'&&!(C.art&&C.art.attack))pose='normal';
  const key=C.id+':'+pose+':'+size+':'+zoom;if(FACES[key])return FACES[key];
  const c=mkCanvas(size,size),x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,size,size);g.addColorStop(0,C.vis.plate[1]);g.addColorStop(1,C.vis.plate[0]);x.fillStyle=g;x.fillRect(0,0,size,size);
  if(C.art){const a=(pose==='attack'?C.art.attack:(C.art.portrait||C.art.normal)),im=img(a.src);if(!ready(im))return c;
    const s2=a.head.s*zoom,sx=a.head.x+a.head.s/2-s2/2,sy=a.head.y-a.head.s*.1;drawCrop(x,im,sx,sy,s2,s2,0,0,size,size);}
  else{x.font=`${size*.74}px ${EMOJI_FONT}`;x.textAlign='center';x.textBaseline='middle';x.fillText(C.vis.glyph,size/2,size/2+size*.05);}
  return FACES[key]=c;}
// 上半身（縦長バナー用）
function bustCanvas(C,w,h){
  const key=C.id+':bust:'+w+'x'+h;if(FACES[key])return FACES[key];
  const c=mkCanvas(w,h),x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,C.vis.plate[1]);g.addColorStop(1,C.vis.plate[0]);x.fillStyle=g;x.fillRect(0,0,w,h);
  if(C.art){const a=C.art.portrait||C.art.normal,im=img(a.src);if(!ready(im))return c;
    const sh=a.head.s*2.0,sw=sh*w/h,sx=a.head.x+a.head.s/2-sw/2,sy=a.head.y-a.head.s*.18;drawCrop(x,im,sx,sy,sw,sh,0,0,w,h);}
  else{x.font=`${h*.8}px ${EMOJI_FONT}`;x.textAlign='center';x.textBaseline='middle';x.fillText(C.vis.glyph,w/2,h*.56);}
  return FACES[key]=c;}
const artsReady=()=>Object.values(CHARS).every(C=>!C.art||Object.values(C.art).every(a=>ready(img(a.src))));
