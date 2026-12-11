'use strict';
const portable = window.noelPortable || null;
const $ = (selector, root = document) => root.querySelector(selector);
const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(pointer: fine)');
const prefs = {
  get(key) { try { return localStorage.getItem('nuit26.' + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('nuit26.' + key, value); return true; } catch { return false; } }
};
let noticeTimer;
function notify(message) {
  const box = $('.toast');
  box.textContent = message;
  box.classList.add('visible');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => box.classList.remove('visible'), 3500);
}
const hero = $('.hero');
let opened = true, opening = false; // intro supprimée : le site s'ouvre toujours directement
function showHero() {
  hero.classList.toggle('entered', opened);
  document.body.classList.toggle('intro-active',!opened);
  $('#subtitle').textContent = opened ? 'Quelques idées pour remplir mon sapin de bonheur' : "Un petit aperçu de ce que j'aimerais trouver sous le sapin...";
  $('#hero-cta span').textContent = opened ? 'Découvrir mes cadeaux' : 'Ouvrir mon cadeau';
  $('#skip-intro').hidden = opened;
}
function enter(animate) {
  if (opened || opening) return;
  opening = true;
  if (animate && !reduce.matches) {
    hero.classList.add('opening');
    const r = $('.package').getBoundingClientRect();
    burst(r.x + r.width / 2, r.y + r.height / 3, 83);
  }
  setTimeout(() => {
    opened = true; opening = false; prefs.set('ouvert','1');
    hero.classList.remove('opening'); showHero();
  }, animate && !reduce.matches ? 900 : 0);
}
showHero();
$('.skip').addEventListener('click',()=>{enter(false);setTimeout(()=>$('#collection').scrollIntoView(),40);});
$('#hero-cta').onclick = () => opened ? $('#collection').scrollIntoView() : enter(true);
$('#skip-intro').onclick = () => enter(false);
const navLinks = [...document.querySelectorAll('nav a')];
const menu=$('#menu');
function toggleMenu(show){menu.setAttribute('aria-expanded',String(show));$('header').classList.toggle('menu-open',show);}
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!e.target.closest('header'))toggleMenu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus();}});

navLinks.forEach(link => link.addEventListener('click', () => { toggleMenu(false);if(link.hash !== '#accueil'){enter(false);setTimeout(()=>$(link.hash).scrollIntoView(),40);} }));
const sectionObserver = new IntersectionObserver(entries => {
  for (const entry of entries) if(entry.isIntersecting) {
    navLinks.forEach(a => a.hash.slice(1) === entry.target.id ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  }
}, {rootMargin:'-10% 0px -55% 0px'});
['accueil','collection'].forEach(id => sectionObserver.observe(document.getElementById(id)));

const target = Date.parse('2026-12-25T00:00:00+01:00');
let christmas = false;
function tick() {
  const now = Date.now(), left = Math.max(0, Math.floor((target - now) / 1000));
  const values = [Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60];
  ['days','hours','minutes','seconds'].forEach((id,i) => { document.getElementById(id).textContent = String(values[i]).padStart(2,'0'); });
  const holiday = now >= target && now < target + 86400000;
  if (holiday && !christmas) {
    christmas = true; $('.count-label').textContent = 'Joyeux Noël !';
    setTimeout(() => {burst(innerWidth*.52,innerHeight*.28,100); notify('Les douze coups ont sonné. Joyeux Noël !');},1000);
  } else if (now >= target + 86400000) $('.count-label').textContent = 'Noël 2026';
}
const canvas = $('#sky'), ctx = canvas.getContext('2d');
const snowStored = prefs.get('neige');
let snowy = snowStored === null ? !reduce.matches : snowStored === '1';
let particles = [], flakes = [], frame = 0, last = 0, wind = 0, scrollYLast = -1;
function sizeSky() {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(innerWidth*dpr); canvas.height = Math.round(innerHeight*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  flakes = Array.from({length:Math.min(85,Math.round(innerWidth/15))}, () => {
    const z = .2 + Math.random()*.8;
    return {x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:z*1.65,v:8+z*28,a:.12+z*.55};
  });
}
function wake() { if (!frame && !document.hidden && !reduce.matches) frame = requestAnimationFrame(draw); }
function draw(time) {
  frame = 0; const dt = Math.min((time-last)/1000,.04); last = time;
  ctx.clearRect(0,0,innerWidth,innerHeight);wind += dt*.35;
  if (snowy) for(const f of flakes) {
    f.y=(f.y+dt*f.v)%(innerHeight+3); f.x=(f.x+dt*(6+5*Math.sin(wind+f.r))+innerWidth)%innerWidth;
    ctx.fillStyle='rgba(236,242,255,'+f.a+')';ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,2*Math.PI);ctx.fill();
  }
  for(const p of particles){
    p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=65*dt;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.life*2);
    ctx.globalAlpha=Math.min(1,Math.max(0,p.life*1.7));ctx.fillStyle=p.color;
    ctx.beginPath();ctx.moveTo(0,-p.r);ctx.quadraticCurveTo(0,0,p.r*.7,0);ctx.quadraticCurveTo(0,0,0,p.r);ctx.quadraticCurveTo(0,0,-p.r*.7,0);ctx.quadraticCurveTo(0,0,0,-p.r);ctx.fill();ctx.restore();
  }
  particles=particles.filter(p=>p.life>0);
  if(snowy || particles.length) wake();
}
function burst(x,y,n=34,soft=false){
  if(reduce.matches) return;
  const colors=['#fffdf2','#f3c75f','#e84541','#70bf91'];
  for(let i=0;i<n;i++){
    const angle=Math.random()*Math.PI*2,v=(soft?10:48)+Math.random()*(soft?20:170);
    particles.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v-(soft?5:38),life:(soft?.28:.65)+Math.random()*.65,r:1.6+Math.random()*(soft?2.2:4.7),color:colors[i%4]});
  }
  if(particles.length>220) particles.splice(0,particles.length-220);wake();
}
function setSnow() {
  $('#snow').setAttribute('aria-pressed',String(snowy && !reduce.matches));
  $('#snow').title=reduce.matches?'Neige suspendue selon votre préférence de mouvement':snowy?'Désactiver la neige':'Activer la neige';
  ctx.clearRect(0,0,innerWidth,innerHeight);if(snowy) wake();
}
$('#snow').onclick=()=>{if(reduce.matches){notify('La réduction des animations est activée sur cet appareil.');return;}snowy=!snowy;prefs.set('neige',snowy?'1':'0');setSnow();};
function scrollArt(){if(scrollYLast!==scrollY){scrollYLast=scrollY;hero.style.setProperty('--parallax',reduce.matches?'0px':Math.min(22,scrollY*.065)+'px');}}
addEventListener('scroll',scrollArt,{passive:true});addEventListener('resize',sizeSky);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else wake();});
reduce.addEventListener('change',()=>{if(reduce.matches){cancelAnimationFrame(frame);frame=0;particles=[];}setSnow();scrollArt();});
sizeSky();setSnow();tick();setInterval(tick,1000);
let audioContext=null,musicTimer=0,playing=false,melodyIndex=0;
const melody=[[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[76,1],[74,1],[74,1],[76,1],[74,2],[79,2]];
function chime(){
  if(!playing)return;const [midi,beats]=melody[melodyIndex++%melody.length],t=audioContext.currentTime;
  const freq=440*2**((midi-69)/12);
  for(const [ratio,level] of [[1,.047],[2,.014],[3,.005]]) {
    const tone=audioContext.createOscillator(),gain=audioContext.createGain();
    tone.frequency.value=freq*ratio;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level,t+.018);gain.gain.exponentialRampToValueAtTime(.0001,t+1.15);
    tone.connect(gain);gain.connect(audioContext.destination);tone.start();tone.stop(t+1.18);tone.onended=()=>{tone.disconnect();gain.disconnect();};
  }
  musicTimer=setTimeout(chime,beats*360);
}
$('#music').onclick=async()=>{
  const btn=$('#music');btn.disabled=true;
  try {
    if(playing){playing=false;clearTimeout(musicTimer);await audioContext.suspend();}
    else{audioContext??=new AudioContext();await audioContext.resume();playing=true;chime();}
    btn.setAttribute('aria-pressed',String(playing));btn.title=playing?'Couper la musique':'Activer la musique de Noël';notify(playing?'Musique de Noël activée':'Musique coupée');
  }catch{notify('La lecture audio est indisponible sur cet appareil.');}finally{btn.disabled=false;}
};
const dialog=$('#detail'), panel=$('#dialog-body');
let modalTrigger=null;
function openDialog(html, trigger) {
  modalTrigger=trigger||document.activeElement;panel.innerHTML=html;
  const heading = $('h2',panel);if(heading)heading.id='detail-title';
  if(!dialog.open)dialog.showModal();
  $('.close',dialog).focus();dialog.scrollTop=0;
}
function closeDialog(){dialog.close();}
$('.close',dialog).onclick=closeDialog;
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});
dialog.addEventListener('close',()=>{modalTrigger?.focus({preventScroll:true});});
$('#share').onclick=async()=>{
  if(portable){
    const file = new File([portable.document], 'Nuit-de-Noel-2026.html', {type:'text/html'});
    if(navigator.canShare?.({files:[file]})){
      try{await navigator.share({title:'Ma liste de Noël 2026',files:[file]});return;}catch(err){if(err.name==='AbortError')return;}
    }
    openDialog('<div class="message-box"><h2>Partager la liste</h2><p>Envoie ce fichier HTML à tes proches. Les images et la musique voyagent avec lui.</p><a class="outline" id="download" download="Nuit-de-Noel-2026.html">Enregistrer une copie à envoyer</a></div>',$('#share'));
    const objectUrl=URL.createObjectURL(file);$('#download').href=objectUrl;dialog.addEventListener('close',()=>URL.revokeObjectURL(objectUrl),{once:true});return;
  }
  const url=new URL(location.href);url.hash='';url.search='';
  try{if(navigator.share){await navigator.share({title:'Ma liste de Noël 2026',url:url.href});return;}await navigator.clipboard.writeText(url.href);notify('Le lien de la liste a été copié.');}
  catch(err){if(err.name==='AbortError')return;openDialog('<div class="message-box"><h2>Partager la liste</h2><p>Copie ce lien pour envoyer la liste à tes proches.</p><input aria-label="Lien de la liste" readonly value="'+esc(url.href)+'"></div>',$('#share'));$('input',panel).select();}
};
let gifts=[],category='Tout',renderObserver;
const formCategories=['Tout', ...new Set((portable?.gifts ?? window.noelGifts).map(g => g.category))];
const normalize=str=>str.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function renderFilters(){
  $('#filters').innerHTML=formCategories.map(x=>'<button type="button" aria-pressed="'+(x===category)+'" data-filter="'+esc(x)+'">'+esc(x)+'</button>').join('');
}
$('#filters').onclick=e=>{const b=e.target.closest('button');if(!b)return;category=b.dataset.filter;for(const f of $('#filters').children)f.setAttribute('aria-pressed',String(f===b));renderCards();};
const euros = new Intl.NumberFormat('fr-FR', {style:'currency', currency:'EUR'});
function priceText(g) {
  if (!Number.isFinite(g.price)) return '';
  const amount = (g.estimated ? '≈ ' : '') + euros.format(g.price);
  return g.unit ? amount + ' · ' + esc(g.unit) : amount;
}
function renderCards(){
  const q=normalize($('#query').value.trim()),sort=$('#sort').value;
  const list=gifts.filter(g=>(category==='Tout'||category===g.category)&&normalize([g.name,g.note,g.category].join(' ')).includes(q));
  if(sort==='az')list.sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  if(sort==='low'||sort==='high')list.sort((a,b)=>{if(a.price==null)return b.price==null?0:1;if(b.price==null)return -1;return sort==='low'?a.price-b.price:b.price-a.price;});
  $('#result-count').textContent=list.length+' cadeau'+(list.length>1?'x':'');$('#empty').hidden=!!list.length;
  const card = g => '<article class="card" data-id="'+g.id+'"><button class="photo" data-detail aria-label="Découvrir '+esc(g.name)+'" style="--back:url('+g.image+')"><img loading="lazy" decoding="async" src="'+g.image+'" alt="'+esc(g.name)+'">'+(g.rare?'<span class="rare">✧ Pièce rare</span>':'')+'</button><div class="card-body"><span class="category">'+esc(g.category)+'</span><h3>'+esc(g.name)+'</h3><p class="note">'+esc(g.note)+(priceText(g)?' · '+priceText(g):'')+'</p><div class="card-links"><button data-detail>Voir le cadeau</button>'+(g.url?'<a href="'+esc(g.url)+'" target="_blank" rel="noopener noreferrer">'+esc(g.shop || 'AliExpress')+'</a>':'')+'</div></div></article>';
  const grid = $('#grid');
  if (category === 'Tout' && sort === 'source') {
    grid.innerHTML = formCategories.slice(1).map(label => {
      const items = list.filter(g => g.category === label);
      if (!items.length) return '';
      return '<h3 class="group-title">' + esc(label) + '</h3>' + items.map(card).join('');
    }).join('');
  } else {
    grid.innerHTML = list.map(card).join('');
  }
  renderObserver?.disconnect();
  renderObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('reveal');renderObserver.unobserve(entry.target);}}));
  for (const c of grid.querySelectorAll('.card'))renderObserver.observe(c);
}
function reset(){category='Tout';$('#query').value='';$('#sort').value='source';renderFilters();renderCards();}
$('#reset').onclick=reset;$('#query').oninput=renderCards;$('#sort').onchange=renderCards;
$('#grid').onclick=e=>{const card=e.target.closest('.card');if(card&&!e.target.closest('a'))openGift(gifts.find(g=>g.id===card.dataset.id),e.target.closest('button')||$('[data-detail]',card));};
$('#grid').addEventListener('pointermove',e=>{
  if(!fine.matches||reduce.matches)return;const c=e.target.closest('.card');if(!c)return;
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  c.style.setProperty('--rx',(0.5-y)*4+'deg');c.style.setProperty('--ry',(x-.5)*5+'deg');
  c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%');
});
$('#grid').addEventListener('pointerout',e=>{const c=e.target.closest('.card');if(c&&!c.contains(e.relatedTarget)){c.style.removeProperty('--rx');c.style.removeProperty('--ry');}});
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement){const el=document.createElement('span');el.className='fallback';el.textContent='✧  Visuel à venir';e.target.replaceWith(el);}},true);
function openGift(g,trigger){
  const description=g.rare?'Cet artbook est difficile à trouver. Il est à rechercher sur Vinted.':g.volumes?'Les tomes 7, 8, 9 et 10 sont sur ma liste.':g.note;
  openDialog('<div class="detail-layout"><div class="detail-photo" style="--back:url('+g.image+')"><img src="'+g.image+'" alt="'+esc(g.name)+'"></div><div class="detail-info"><span class="category">'+esc(g.category)+(g.rare?' · Pièce rare':'')+'</span><h2 id="detail-title">'+esc(g.name)+'</h2><p>'+esc(description)+'</p>'+(priceText(g)?'<p>'+priceText(g)+'</p>':'')+(g.url?'<a class="outline" href="'+esc(g.url)+'" target="_blank" rel="noopener noreferrer">Voir sur '+esc(g.shop || 'AliExpress')+'</a>':'')+(g.rare?'<button class="outline" id="copy-title">Copier le titre pour Vinted</button>':'')+'</div></div>',trigger);
  if(g.rare)$('#copy-title').onclick=async()=>{try{await navigator.clipboard.writeText('Pandora Hearts There is');$('#copy-title').textContent='Titre copié';}catch{$('#copy-title').outerHTML='<input aria-label="Titre à copier" readonly value="Pandora Hearts There is">';$('.detail-info input').select();}};
}
async function loadGifts(){
  try{gifts=portable ? portable.gifts : window.noelGifts;
    const noPrices=!gifts.some(g=>Number.isFinite(g.price));
    for (const opt of $('#sort').options) if(['low','high'].includes(opt.value)) {opt.disabled=noPrices;if(noPrices)opt.textContent+=' · aucun prix confirmé';}
    renderFilters();renderCards();
  }catch{$('#grid').innerHTML='<p>Le catalogue n’a pas pu être chargé. <button class="quiet" id="retry">Réessayer</button></p>';$('#retry').onclick=loadGifts;}
  finally{$('#grid').setAttribute('aria-busy','false');}
}
loadGifts();

