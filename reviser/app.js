{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COL={'Gestion et finance':'#e0702f','Management':'#2f80d0','Droit':'#2a9d68','Économie':'#d6457a','Mathématiques':'#c99400','Sciences de gestion et numérique':'#0f8f97'};
const col=m=>COL[m]||'#8a63d2';
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem('sam-'+k));return v==null?d:v}catch(e){return d}};
const set=(k,v)=>{try{localStorage.setItem('sam-'+k,JSON.stringify(v))}catch(e){}};
const dk=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function streak(){const s=new Set(get('jours',[]));let n=0,d=new Date();if(!s.has(dk(d)))d.setDate(d.getDate()-1);while(s.has(dk(d))){n++;d.setDate(d.getDate()-1)}return n}
function myErrs(){return get('erreurs',[]).filter(k=>IDX.some(c=>c.id===k.split(':')[0]))}
function markDay(){const a=get('jours',[]),k=dk(Date.now());if(!a.includes(k)){a.push(k);set('jours',a.slice(-400))}}

const NIV=document.body.dataset.niveau,BASE='../reviser/',OTHER=NIV==='Première'?'../terminale/':'../premiere/',NOM=NIV==='Première'?'la première':'la terminale';
let ALL=[],IDX=[],cache={},filt='',tab='cours',xf=0,ft='all',deckL=[],mmq=false,nextTab='',fi=0,flip=false,order=[],Q=null;
const app=$('app'),top=$('top');
async function chap(id){if(!cache[id]){const r=await fetch(BASE+'cours/'+encodeURIComponent(id)+'.json');if(!r.ok)throw new Error('introuvable');cache[id]=await r.json()}return cache[id]}

function home(){
  document.title='Réviser '+NOM+' STMG : cours, fiches et QCM gratuits';
  const best=get('best',{}),errs=myErrs(),nq=IDX.reduce((s,c)=>s+c.questions,0),st=streak();
  top.innerHTML=`<h1>Réviser ${NOM} STMG</h1><p>Des cours clairs, des fiches, des flashcards et des QCM corrigés, chapitre par chapitre, pour ${NOM}. Gratuit, sans inscription.</p>
  <div class="stats"><div class="stat"><b>${IDX.length}</b><span>chapitres</span></div><div class="stat"><b>${nq}</b><span>questions corrigées</span></div><div class="stat"><b>${st}</b><span>${st>1?'jours de révision d’affilée':'jour de révision d’affilée'}</span></div></div>`;
  const lv=IDX,mats=[...new Set(lv.map(c=>c.matiere))];
  if(filt&&!mats.includes(filt))filt='';
  const list=lv.filter(c=>!filt||c.matiere===filt);
  app.innerHTML=(errs.length?`<div class="errbox"><span>Tu as <b>${errs.length} question${errs.length>1?'s':''}</b> ratée${errs.length>1?'s':''} à retravailler.</span><button class="btn pr" id="goerr">Revoir mes erreurs</button></div>`:'')+
  `<h2>Les chapitres</h2><div class="chips">${['',...mats].map(m=>`<button class="chip" data-m="${esc(m)}" aria-pressed="${filt===m}">${esc(m||'Toutes les matières')}</button>`).join('')}</div>
  <div class="grid">${list.map(c=>{const b=best[c.id];return `<a class="chap" href="#${esc(c.id)}" style="--c:${col(c.matiere)}"><span class="m">${esc(c.matiere)}</span><h3>${esc(c.titre)}</h3><span class="meta"><span>${c.cartes?c.cartes+' flashcards · ':''}${c.exos?c.exos+' exercices · ':''}${c.questions} questions</span>${b!=null?`<span class="pill ${b>=.8?'ok':''}">Meilleur score ${Math.round(b*100)} %</span>`:''}</span></a>`}).join('')}</div>
  <h2 style="margin-top:34px">Les cartes mentales</h2><p class="note">Une carte par matière pour voir tout le programme d'un coup d'œil, et une carte détaillée dans chaque chapitre.</p>
  <div class="mmlinks">${mats.map(m=>`<a class="mml" href="#carte-${encodeURIComponent(m)}" style="--c:${col(m)}"><b>${esc(m)}</b><span>${lv.filter(c=>c.matiere===m).length} chapitres</span></a>`).join('')}</div>
  <p class="soon">De nouveaux chapitres arrivent régulièrement. Les contenus sont rédigés avec l'aide de Claude à partir du programme officiel : compare-les avec le cours de ton prof.</p>`;
}
app.addEventListener('click',e=>{
  const fmo=e.target.closest('.fmode');if(fmo){ft=fmo.dataset.m;fi=0;flip=false;buildOrder();drawFlash();return}
  if(e.target.closest('#fok')){know(true);return}
  if(e.target.closest('#fko')){know(false);return}
  if(e.target.closest('#fz')){set('fl-'+cur.id,[]);ft='all';buildOrder();fi=0;flip=false;drawFlash();return}
  const mq=e.target.closest('.mmq');if(mq){mmq=!mmq;document.querySelectorAll('.mmb').forEach(b=>b.classList.remove('open'));const m=$('mm');if(m)m.classList.toggle('quiz',mmq);mq.setAttribute('aria-pressed',mmq);mmLines();return}
  const mh=e.target.closest('button.mmh');if(mh){mh.parentNode.classList.toggle('open');mmLines();return}
  const ml=e.target.closest('[data-goto]');if(ml){nextTab=ml.dataset.goto;return}
  const x=e.target.closest('.xchip');if(x){xf=+x.dataset.n;drawExos();return}
  if(e.target.closest('#xgo')){tab='exos';render();scrollTo({top:0});return}
  const c=e.target.closest('.chip');if(c){filt=c.dataset.m;home();return}
  if(e.target.closest('#goerr')){startErrors();return}
  const t=e.target.closest('.tabs button');if(t){tab=t.dataset.t;fi=0;flip=false;render();return}
  if(e.target.closest('.flash')){flip=!flip;drawFlash();return}
  if(e.target.closest('#fp')){fi=(fi-1+order.length)%order.length;flip=false;drawFlash();return}
  if(e.target.closest('#fn')){fi=(fi+1)%order.length;flip=false;drawFlash();return}
  if(e.target.closest('#fm')){order=shuf(order);fi=0;flip=false;drawFlash();return}
  if(e.target.closest('#mmgo')){tab='carte';render();scrollTo({top:0});return}
  if(e.target.closest('#qgo')){tab='qcm';render();return}
  if(e.target.closest('#again')){Q.err?startErrors():startQcm(cur);return}
  if(e.target.closest('#next')){Q.k++;drawQ();scrollTo({top:0});return}
  const o=e.target.closest('.opt');if(o)answer(+o.dataset.i);
});

let cur=null;
async function open(id){
  try{cur=await chap(id)}catch(e){location.hash='';return}
  if(tab!=='cours'&&tab!=='fiche'&&tab!=='flash'&&tab!=='qcm'&&!(tab==='exos'&&cur.exos&&cur.exos.length)&&!(tab==='carte'&&cur.carte))tab='cours';
  deckL=deck(cur);ft='all';buildOrder();fi=0;flip=false;
  render();scrollTo({top:0});
}
function render(){
  const c=cur;document.title=c.titre+' · '+c.matiere+' '+(c.niveau||'Terminale').toLowerCase()+' STMG';
  top.innerHTML=`<a class="back" href="#">← Tous les chapitres</a><div style="color:${col(c.matiere)};font-weight:700;filter:brightness(1.5)">${esc(c.niveau||'Terminale')} · ${esc(c.matiere)}</div><h1>${esc(c.titre)}</h1>`;
  const T=[['cours','Cours'],['fiche','Fiche'],['flash','Flashcards']];if(c.carte)T.push(['carte','Carte mentale']);if(c.exos&&c.exos.length)T.push(['exos','Exercices']);T.push(['qcm','QCM']);
  let h=`<div class="tabs" role="tablist">${T.map(t=>`<button role="tab" data-t="${t[0]}" aria-selected="${tab===t[0]}">${t[1]}</button>`).join('')}</div><div id="pane"></div>`;
  app.innerHTML=h;const p=$('pane');
  if(tab==='cours'){p.innerHTML=c.cours.map(s=>`<div class="card"><h3>${esc(s.h)}</h3>${s.p.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`).join('')+`<div class="row"><button class="btn pr" id="qgo">Me tester sur ce chapitre</button>${c.carte?'<button class="btn" id="mmgo">Voir la carte mentale</button>':''}${c.exos&&c.exos.length?'<button class="btn" id="xgo">Faire les exercices</button>':''}</div><p class="note" style="text-align:center">Mis à jour le ${new Date(c.maj+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}</p>`}
  if(tab==='fiche'){const f=c.fiche;p.innerHTML=`<div class="card"><h3>L'essentiel</h3><ul class="pts">${f.essentiel.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="card"><h3>Notions clés</h3><div class="defs">${f.notions.map(n=>`<div><b>${esc(n.t)}</b><span>${esc(n.d)}</span></div>`).join('')}</div></div>
    <div class="card"><h3>Pièges à éviter</h3><ul class="pts warn">${f.pieges.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="card"><h3>Exemple</h3><p>${esc(f.exemple)}</p></div><div class="row"><button class="btn pr" id="qgo">Me tester sur ce chapitre</button></div>`}
  if(tab==='flash'){p.innerHTML=`<div class="fhead"><div class="fprog"><i id="fpb"></i></div><span id="fpr"></span></div>
    <div class="chips" role="group" aria-label="Cartes à afficher"><button class="chip fmode" data-m="all"></button><button class="chip fmode" data-m="todo"></button></div>
    <div id="fbox"></div>`;drawFlash()}
  if(tab==='carte'){p.innerHTML=mapHTML(c.carte,false)+`<div class="row"><button class="btn pr" id="qgo">Me tester sur ce chapitre</button></div>`;mmLines()}
  if(tab==='exos'){p.innerHTML='<div id="xs"></div>';drawExos()}
  if(tab==='qcm')startQcm(c);
}
const NV=['','Facile','Moyen','Difficile'];
function drawExos(){
  const b=$('xs');if(!b)return;const L=cur.exos,list=L.filter(x=>!xf||x.n===xf);
  b.innerHTML=`<p class="note">${L.length} exercices corrigés, du plus simple au type bac. Cherche d'abord sur ta feuille, puis ouvre la correction.</p>
  <div class="chips" role="group" aria-label="Difficulté">${[0,1,2,3].map(n=>`<button class="chip xchip" data-n="${n}" aria-pressed="${xf===n}">${n?NV[n]+' ('+L.filter(x=>x.n===n).length+')':'Tous'}</button>`).join('')}</div>`+
  list.map(x=>{const k=L.indexOf(x)+1;return `<article class="card exo"><div class="xh"><span class="xlv l${x.n}">${NV[x.n]}</span><span class="xn">Exercice ${k}</span></div><h3>${esc(x.t)}</h3>
  <div class="xe">${x.e.map(t=>`<p>${esc(t)}</p>`).join('')}</div>
  <ol class="xq">${x.q.map(q=>`<li>${esc(q)}</li>`).join('')}</ol>
  <details class="xc"><summary>Voir la correction</summary><ol>${x.c.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></details></article>`}).join('')+
  `<div class="row"><button class="btn pr" id="qgo">Faire le QCM du chapitre</button></div>`;
}
function deck(c){return c.fiche.notions.map((n,i)=>({k:'n'+i,f:n.t,b:n.d,t:1})).concat((c.flash||[]).map((x,i)=>({k:'f'+i,f:x[0],b:x[1]})))}
function known(){return new Set(get('fl-'+cur.id,[]))}
function buildOrder(){const k=known();order=deckL.map((_,i)=>i).filter(i=>ft==='all'||!k.has(deckL[i].k));if(fi>=order.length)fi=0}
function know(ok){
  const c=deckL[order[fi]];if(!c)return;const k=known();ok?k.add(c.k):k.delete(c.k);set('fl-'+cur.id,[...k]);markDay();
  if(ft==='todo'&&ok){order.splice(fi,1);if(fi>=order.length)fi=0}else fi=(fi+1)%order.length;
  flip=false;drawFlash();
}
function drawFlash(){
  const box=$('fbox');if(!box)return;const k=known(),nk=deckL.filter(c=>k.has(c.k)).length,N=deckL.length;
  $('fpb').style.width=(nk/N*100)+'%';$('fpr').textContent=nk+' / '+N+' cartes sues';
  document.querySelectorAll('.fmode').forEach(b=>{const m=b.dataset.m;b.textContent=m==='all'?'Toutes ('+N+')':'À revoir ('+(N-nk)+')';b.setAttribute('aria-pressed',ft===m)});
  if(!order.length){box.innerHTML=`<div class="card fdone"><div class="st">★★★</div><h3>Toutes les cartes sont sues !</h3><p>Bravo. Tu peux tout revoir ou passer au QCM.</p><div class="row"><button class="btn" id="fz">Recommencer à zéro</button><button class="btn pr" id="qgo">Faire le QCM</button></div></div>`;return}
  const c=deckL[order[fi]],kn=k.has(c.k);
  box.innerHTML=`<button class="flash${flip?' b':''}" id="fc" aria-live="polite">${flip
    ?`<div><div class="fk">${esc(c.t?c.f:'Réponse')}</div><div class="fa">${esc(c.b)}</div></div>`
    :`<div>${c.t?`<div class="fk">Définition</div><div class="t">${esc(c.f)}</div>`:`<div class="fk">Question</div><div class="q">${esc(c.f)}</div>`}<small>Touche la carte pour voir ${c.t?'la définition':'la réponse'}</small></div>`}${kn?'<span class="fsu">Sue</span>':''}</button>
  <div class="fkn"><button class="btn ko" id="fko">À revoir</button><button class="btn ok" id="fok">Je sais</button></div>
  <div class="fnav"><button class="btn" id="fp" aria-label="Carte précédente">←</button><span id="fi">${fi+1} / ${order.length}</span><button class="btn" id="fn" aria-label="Carte suivante">→</button></div>
  <div class="row"><button class="btn" id="fm">Mélanger</button>${nk?'<button class="btn" id="fz">Remettre à zéro</button>':''}</div>`;
}
addEventListener('keydown',e=>{
  if(tab!=='flash'||!$('fc')||e.target.closest('input,textarea'))return;
  if(e.key==='ArrowRight'){fi=(fi+1)%order.length;flip=false;drawFlash()}
  else if(e.key==='ArrowLeft'){fi=(fi-1+order.length)%order.length;flip=false;drawFlash()}
  else if(e.key===' '&&e.target===document.body){e.preventDefault();flip=!flip;drawFlash()}
});
const MMC=['#e0702f','#2f80d0','#2a9d68','#d6457a','#8a63d2','#c99400','#0f8f97'];
function mapHTML(m,ov){
  const B=m.b,h=Math.ceil(B.length/2);
  const br=(b,i)=>`<div class="mmb${ov?' ov':''}" style="--b:${MMC[i%MMC.length]}">${ov?`<a class="mmh" href="#${esc(b[2])}" data-goto="carte">${esc(b[0])}</a>`:`<button class="mmh" type="button">${esc(b[0])}</button>`}<ul>${b[1].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`;
  return `<div class="mmtools"><p class="note">${ov?'Touche un chapitre pour ouvrir sa carte mentale.':'Lis la carte, puis passe en mode quiz : les détails se cachent, essaie de les retrouver avant de toucher une branche.'}</p>${ov?'':`<button class="chip mmq" aria-pressed="${mmq}">Mode quiz</button>`}</div>
  <div class="mm${mmq&&!ov?' quiz':''}" id="mm"><svg class="mmsvg" aria-hidden="true"></svg>
  <div class="mmC"><span>${esc(m.c)}</span></div>
  <div class="mmR">${B.slice(0,h).map((b,i)=>br(b,i)).join('')}</div>
  <div class="mmL">${B.slice(h).map((b,i)=>br(b,i+h)).join('')}</div></div>`;
}
function mmLines(){
  const m=$('mm');if(!m)return;const sv=m.querySelector('svg');
  if(getComputedStyle(m).display!=='grid'||innerWidth<760){sv.innerHTML='';return}
  const R=m.getBoundingClientRect(),c=m.querySelector('.mmC span').getBoundingClientRect();
  sv.setAttribute('width',R.width);sv.setAttribute('height',R.height);
  const cy=c.top+c.height/2-R.top;
  sv.innerHTML=[...m.querySelectorAll('.mmb')].map(b=>{
    const r=b.getBoundingClientRect(),right=b.parentNode.classList.contains('mmR');
    const x1=right?c.right-R.left:c.left-R.left,x2=right?r.left-R.left:r.right-R.left,y2=r.top+24-R.top,mx=(x1+x2)/2;
    return `<path d="M${x1} ${cy} C${mx} ${cy} ${mx} ${y2} ${x2} ${y2}" stroke="${b.style.getPropertyValue('--b')}"/>`}).join('');
}
addEventListener('resize',()=>{clearTimeout(mmLines.t);mmLines.t=setTimeout(mmLines,120)});
async function openOverview(mat){
  const list=IDX.filter(c=>c.matiere===mat);if(!list.length){location.hash='';return}
  document.title='Carte mentale · '+mat+' '+NOM+' STMG';
  top.innerHTML=`<a class="back" href="#">← Tous les chapitres</a><div style="color:${col(mat)};font-weight:700;filter:brightness(1.5)">${esc(NIV)} · Carte mentale</div><h1>${esc(mat)}</h1>`;
  app.innerHTML='<p class="note">Chargement…</p>';
  const cs=await Promise.all(list.map(c=>chap(c.id).catch(()=>null)));
  const m={c:mat+' · '+NIV,b:cs.filter(Boolean).map(c=>[c.titre,c.carte?c.carte.b.map(b=>b[0]):[c.cours.map(s=>s.h)].flat(),c.id])};
  app.innerHTML=mapHTML(m,true);mmLines();scrollTo({top:0});
}
function prep(c,q,i){const good=q.o[q.a],o=shuf(q.o);return {cid:c.id,i,q:q.q,o,a:o.indexOf(good),e:q.e,m:c.matiere}}
function startQcm(c){Q={qs:shuf(c.qcm.map((q,i)=>prep(c,q,i))),k:0,score:0,miss:[],done:false,err:false,c};if(!$('pane')){tab='qcm';render();return}drawQ()}
async function startErrors(){
  const errs=myErrs();if(!errs.length){location.hash='';return}
  const qs=[];
  for(const e of errs){const [id,i]=e.split(':');try{const c=await chap(id);const q=c.qcm[+i];if(q)qs.push(prep(c,q,+i))}catch(x){}}
  if(!qs.length){home();return}
  Q={qs:shuf(qs),k:0,score:0,miss:[],done:false,err:true};
  if(location.hash!=='#erreurs')history.replaceState(null,'','#erreurs');
  top.innerHTML=`<a class="back" href="#">← Tous les chapitres</a><h1>Mes erreurs</h1><p>Les questions réussies disparaissent de la liste.</p>`;
  app.innerHTML='<div id="pane"></div>';drawQ();
}
function drawQ(){
  const p=$('pane');if(Q.k>=Q.qs.length)return end(p);
  const q=Q.qs[Q.k];Q.done=false;
  p.innerHTML=`<div class="card"><div class="qh"><span>Question ${Q.k+1} sur ${Q.qs.length}</span><span style="color:${col(q.m)};font-weight:600">${esc(q.m)}</span></div>
  <div class="qbar"><i style="width:${Q.k/Q.qs.length*100}%"></i></div><div class="qt">${esc(q.q)}</div>
  <div class="opts">${q.o.map((o,i)=>`<button class="opt" data-i="${i}"><b>${'ABCD'[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>
  <div id="ex"></div><div class="qf"><span id="sc">Score : ${Q.score}</span><span id="nx"></span></div></div>`;
}
function answer(i){
  if(Q.done)return;Q.done=true;const q=Q.qs[Q.k],ok=i===q.a,key=q.cid+':'+q.i;
  let errs=get('erreurs',[]);
  if(ok){Q.score++;errs=errs.filter(x=>x!==key)}else{Q.miss.push([q,i]);if(!errs.includes(key))errs.push(key)}
  set('erreurs',errs);
  document.querySelectorAll('.opt').forEach((o,j)=>{o.disabled=true;o.classList.add(j===q.a?'ok':j===i?'ko':'dim')});
  $('ex').innerHTML=`<div class="exp ${ok?'ok':'ko'}"><strong>${ok?'Bonne réponse':'Pas tout à fait'}</strong>${esc(q.e)}</div>`;
  $('sc').textContent='Score : '+Q.score;
  $('nx').innerHTML=`<button class="btn pr" id="next">${Q.k===Q.qs.length-1?'Voir mon score':'Suivant'}</button>`;
  $('next').focus({preventScroll:true});
}
function end(p){
  markDay();const n=Q.qs.length,r=Q.score/n,s=Math.round(r*3);
  if(!Q.err){const b=get('best',{});if(b[Q.c.id]==null||r>b[Q.c.id]){b[Q.c.id]=r;set('best',b)}}
  const left=myErrs().length;
  p.innerHTML=`<div class="card res"><div class="st">${'★'.repeat(s)}${'☆'.repeat(3-s)}</div><div class="sc">${Q.score} / ${n}</div>
  <h3 style="margin-top:12px;color:var(--ink)">${r>=.8?'Excellent, ce chapitre est maîtrisé.':r>=.5?'Pas mal ! Relis les points ratés.':'Relis le cours et la fiche, puis recommence.'}</h3>
  <div class="row"><button class="btn pr" id="again">${Q.err?(left?'Reprendre mes erreurs':'Encore une fois'):'Refaire le QCM'}</button><a class="btn" href="#">Autres chapitres</a></div>
  ${Q.miss.length?`<div class="miss"><h3 style="color:var(--ink)">À retenir</h3>${Q.miss.map(([q,i])=>`<div><b>${esc(q.q)}</b><br><span class="no">Ta réponse : ${esc(q.o[i])}</span><br><span class="yes">Bonne réponse : ${esc(q.o[q.a])}</span><br>${esc(q.e)}</div>`).join('')}</div>`:''}</div>`;
  if(r>=.8)confetti();
}
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const box=document.createElement('div');box.className='cf';const cs=['#ff7a2f','#ffc93c','#0f6b73','#2f80d0','#d6457a','#2a9d68'];
  box.innerHTML=Array.from({length:44},(_,i)=>`<span style="left:${Math.random()*100}%;background:${cs[i%6]};animation-delay:${Math.random()*.6}s;animation-duration:${1.8+Math.random()*1.4}s"></span>`).join('');
  document.body.appendChild(box);setTimeout(()=>box.remove(),3800);
}
function route(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(h==='erreurs')return startErrors();
  if(h.startsWith('carte-'))return openOverview(h.slice(6));
  if(h&&IDX.some(c=>c.id===h)){tab=nextTab||'cours';nextTab='';return open(h)}
  if(h&&ALL.some(c=>c.id===h)){location.replace(OTHER+'#'+encodeURIComponent(h));return}
  home();scrollTo({top:0});
}
addEventListener('hashchange',route);
fetch(BASE+'cours/index.json').then(r=>r.json()).then(d=>{ALL=d;IDX=d.filter(c=>(c.niveau||'Terminale')===NIV);route()}).catch(()=>{top.innerHTML='<h1>Réviser '+NOM+' STMG</h1><p>Impossible de charger les chapitres. Recharge la page.</p>'});
}
