// ================= 編成画面 =================
const $=s=>document.querySelector(s);
const PREF_KEY='bb-prefs-v2';
function loadPrefs(){try{return JSON.parse(localStorage.getItem(PREF_KEY))||{}}catch(e){return {}}}
function savePrefs(){try{localStorage.setItem(PREF_KEY,JSON.stringify(P))}catch(e){}}
const P=loadPrefs();
P.mode=P.mode==='tour'?'tour':'duel';P.bo=[1,3,5].includes(P.bo)?P.bo:3;P.last=P.last||{};
const validSk=(id,list)=>{const C=CHARS[id];const l=(list||[]).filter(x=>C.skills.includes(x));return [...new Set(l)].slice(0,3);};
const lastSk=id=>{const l=validSk(id,P.last[id]);return l.length?l:[...CHARS[id].def];};
P.duel=P.duel||{};for(const[t,d]of[['red','swordsman'],['blue','mage']]){const s=P.duel[t];P.duel[t]=s&&CHARS[s.char]?{char:s.char,skills:validSk(s.char,s.skills)}:{char:d,skills:lastSk(d)};}
P.tour=P.tour||{};P.tour.need=[2,3].includes(P.tour.need)?P.tour.need:2;P.tour.bo=[1,3].includes(P.tour.bo)?P.tour.bo:1;
P.tour.on=(P.tour.on||Object.keys(CHARS)).filter(id=>CHARS[id]);if(P.tour.on.length<2)P.tour.on=Object.keys(CHARS);

const THUMB={};
function thumb(C){if(THUMB[C.id])return THUMB[C.id];const c=faceCanvas(C,'normal',160,1.5);const ok=!C.art||ready(img((C.art.portrait||C.art.normal).src));const u=c.toDataURL();if(ok)THUMB[C.id]=u;return u;}
function tagHTML(d){const k=KIND[d.kind]||KIND.atk;return `<span class="tag" style="--tagc:${k.c}">${k.t}</span>`;}
function skillCard(d,attrs,on,dis){
  return `<button class="skillBtn" ${attrs} aria-pressed="${on}" ${dis?'disabled':''}>
    <span class="ic">${d.icon}</span><span><span class="sn">${d.name}${tagHTML(d)}</span><span class="sd" style="display:block">${d.desc}</span>${d.quote?`<span class="sq" style="display:block">「${d.quote}」</span>`:''}</span>
    <span class="cd">${d.once?'1回のみ':`CT ${d.cd}s`}</span></button>`;}
function renderSetup(){
  document.querySelectorAll('.mode').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===P.mode));
  $('#duelPane').hidden=P.mode!=='duel';$('#tourPane').hidden=P.mode!=='tour';
  document.querySelectorAll('[data-bo]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.bo===P.bo));
  document.querySelectorAll('[data-fmt]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.fmt===P.tour.need));
  document.querySelectorAll('[data-tbo]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tbo===P.tour.bo));
  // 1対1
  const box=$('#sides');box.innerHTML='';
  for(const team of ['red','blue']){const L=P.duel[team],C=CHARS[L.char];
    const el=document.createElement('div');el.className='side '+team;
    el.innerHTML=`<div class="sideHead"><b>${TEAM[team].en} ${TEAM[team].name}チーム</b><span class="count">技 ${L.skills.length}/3</span></div>
      <div class="chars">${Object.values(CHARS).map(c=>`<button class="charBtn" data-team="${team}" data-char="${c.id}" aria-pressed="${c.id===L.char}">
        <img src="${thumb(c)}" alt=""><span class="nm">${c.name}</span><span class="st">HP ${c.hp}<br>速さ ${c.speed}</span></button>`).join('')}</div>
      <div class="skills">${(C.passives||[]).map(id=>{const d=SKILLS[id];
        return `<div class="skillBtn passive"><span class="ic">${d.icon}</span><span><span class="sn">${d.name}${tagHTML(d)}<small style="font-size:10.5px;color:var(--gold)">常に有効</small></span><span class="sd" style="display:block">${d.desc}</span></span><span class="cd">1回のみ</span></div>`}).join('')}
        ${C.skills.map(id=>{const d=SKILLS[id],on=L.skills.includes(id);return skillCard(d,`data-team="${team}" data-skill="${id}"`,on,!on&&L.skills.length>=3);}).join('')}</div>`;
    box.appendChild(el);}
  // トーナメント
  const ent=$('#entrants');ent.innerHTML='';
  for(const C of Object.values(CHARS)){const on=P.tour.on.includes(C.id);const sk=lastSk(C.id);
    const el=document.createElement('div');el.className='entrant'+(on?'':' off');
    el.innerHTML=`<img src="${thumb(C)}" alt=""><div class="entHead"><div><b>${C.name}</b><small>HP ${C.hp}・速さ ${C.speed}</small></div>
      <button class="join" data-ent="${C.id}" aria-pressed="${on}">${on?'出場する':'出場しない'}</button></div>
      <div class="chips">${C.skills.map(id=>{const d=SKILLS[id],sel=sk.includes(id);return `<button class="chip" data-tchar="${C.id}" data-skill="${id}" aria-pressed="${sel}" ${!sel&&sk.length>=3?'disabled':''}>${d.icon} ${d.name}</button>`;}).join('')}
      ${(C.passives||[]).map(id=>`<span class="chip" style="border-style:dashed;color:var(--gold)">${SKILLS[id].icon} ${SKILLS[id].name}（特性）</span>`).join('')}</div>`;
    ent.appendChild(el);}
  const okDuel=P.duel.red.skills.length&&P.duel.blue.skills.length;const okTour=P.tour.on.length>=2&&P.tour.on.every(id=>lastSk(id).length);
  $('#startBtn').disabled=P.mode==='duel'?!okDuel:!okTour;
  $('#note').textContent=`技はクールタイムが終わると自動で発動します。${BAL.sdStart}秒を過ぎるとサドンデス（与ダメージが時間とともに上昇）。`;
  $('#startBtn').textContent=P.mode==='duel'?'観戦スタート':`トーナメント開始（${P.tour.on.length}人）`;}
$('#setup').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.mode){P.mode=b.dataset.mode;}
  else if(b.dataset.bo){P.bo=+b.dataset.bo;}
  else if(b.dataset.fmt){P.tour.need=+b.dataset.fmt;}
  else if(b.dataset.tbo){P.tour.bo=+b.dataset.tbo;}
  else if(b.dataset.char&&b.dataset.team){const L=P.duel[b.dataset.team];if(L.char!==b.dataset.char){L.char=b.dataset.char;L.skills=lastSk(L.char);}}
  else if(b.dataset.skill&&b.dataset.team){const L=P.duel[b.dataset.team];const i=L.skills.indexOf(b.dataset.skill);if(i>=0)L.skills.splice(i,1);else if(L.skills.length<3)L.skills.push(b.dataset.skill);P.last[L.char]=[...L.skills];}
  else if(b.dataset.ent){const id=b.dataset.ent,i=P.tour.on.indexOf(id);if(i>=0)P.tour.on.splice(i,1);else P.tour.on.push(id);}
  else if(b.dataset.tchar){const id=b.dataset.tchar,sk=lastSk(id),i=sk.indexOf(b.dataset.skill);if(i>=0){if(sk.length>1)sk.splice(i,1);}else if(sk.length<3)sk.push(b.dataset.skill);P.last[id]=sk;}
  else return;
  savePrefs();renderSetup();});
