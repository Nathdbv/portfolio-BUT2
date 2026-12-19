const EN=document.documentElement.lang==='en';
const copy=document.querySelector('.copy');
let resetCopy;
copy.onclick=async()=>{
 const address=document.querySelector('.contact .primary').href.slice(7);
 const label=copy.querySelector('span');
 clearTimeout(resetCopy);
 try{
  await navigator.clipboard.writeText(address);
  label.textContent=EN?'Address copied!':'Adresse copiée !';
  resetCopy=setTimeout(()=>label.textContent=EN?'Copy address':'Copier l’adresse',2200);
 }catch{
  label.textContent=address;
  const range=document.createRange();
  range.selectNodeContents(label);
  window.getSelection().removeAllRanges();
  window.getSelection().addRange(range);
 }
};
const menu=document.querySelector('.menu'), nav=document.querySelector('nav');
const menuPath=menu?.querySelector('path');
function toggleMenu(open){
 nav.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',open);
 menu.setAttribute('aria-label',open?(EN?'Close menu':'Fermer le menu'):'Menu');
 if(menuPath) menuPath.setAttribute('d',open?'M5 5L19 19M19 5L5 19':'M3 9H21M3 15H21');
}
// Laisser assez de place pour aligner la dernière ancre, même si le pied de page change de hauteur.
const footer=document.querySelector('footer');
const contact=document.querySelector('.contact');
function measureFooter(){
 contact.style.setProperty('--footer-height',Math.floor(footer.getBoundingClientRect().height)+'px');
}
measureFooter();
new ResizeObserver(measureFooter).observe(footer);

// Au rechargement mobile, repartir de la section demandée. Conserver le retour arrière natif.
window.addEventListener('pageshow',event=>{
 if(event.persisted || !matchMedia('(max-width:850px)').matches) return;
 if(performance.getEntriesByType('navigation')[0]?.type==='back_forward') return;
 document.fonts.ready.then(()=>{
  const hash=location.hash;
  const section=document.getElementById(hash.slice(1) || 'accueil');
  if(section) section.scrollIntoView({block:'start',behavior:'instant'});
 });
});
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));

// Une coupe par ligne, du cœur rouge sombre aux bords orange et au halo pétrole.
// Tirage unique par section pour éviter tout changement pendant le défilement.
function makePlume(right, diffuse=false){
 const canvas=document.createElement('canvas');
 canvas.width=160;
 canvas.height=320;
 const ctx=canvas.getContext('2d');
 if(!ctx) return 'none';
 const range=(min,max)=>min+Math.random()*(max-min);
 const phase=range(-1.3,1.3), turn=range(3.2,6.3);
 const sweep=range(40,72), tilt=range(-95,95);
 const focus=range(.36,.64), width=diffuse?44:range(12,28);
 const bend=range(-23,23);
 if(right){ctx.translate(canvas.width,0);ctx.scale(-1,1)}
 for(let y=0;y<canvas.height;y++){
  const u=y/canvas.height, t=u-.5;
  const x=sweep*Math.cos(t*turn+phase)+tilt*t+bend*Math.sin(8*t);
  const heat=Math.exp(-((u-focus)**2)*14);
  const w=width*(.32+.92*heat+.18*Math.sin(t*9+phase));
  const g=ctx.createLinearGradient(x-w*3,0,x+w*3,0);
  const hot=(color,alpha)=>'rgba('+color+','+alpha*heat+')';
  g.addColorStop(0,'#00657000');
  g.addColorStop(.28,'#057d8b');
  g.addColorStop(.42,hot('255,134,61',.96));
  g.addColorStop(.48,hot('255,56,16',1));
  g.addColorStop(.53,hot('81,10,26',diffuse?.25:1));
  g.addColorStop(.59,hot('255,106,38',1));
  g.addColorStop(.66,'#09616c');
  g.addColorStop(1,'#00535e00');
  ctx.globalAlpha=Math.min(1,Math.sin(Math.PI*u)*1.6);
  ctx.fillStyle=g;
  ctx.fillRect(0,y,canvas.width,1);
 }
 // Côté texte, le voile s'éteint avant le bord de l'image pour ne jamais laisser de coupure nette.
 const fade=ctx.createLinearGradient(0,0,canvas.width,0);
 fade.addColorStop(.55,'#000');
 fade.addColorStop(1,'#0000');
 ctx.globalAlpha=1;
 ctx.globalCompositeOperation='destination-in';
 ctx.fillStyle=fade;
 ctx.fillRect(0,0,canvas.width,canvas.height);
 return canvas;
}
// Le haut de page reçoit son voile tout de suite ; les autres sont encodés hors du fil principal,
// sous forme de lien court plutôt que d'une longue image en texte dans le CSS.
const applyPlume=(section,name,canvas,now)=>{
 if(!canvas.getContext) return section.style.setProperty(name,canvas);
 if(now) return section.style.setProperty(name,'url('+canvas.toDataURL()+')');
 canvas.toBlob(blob=>{if(blob) section.style.setProperty(name,'url('+URL.createObjectURL(blob)+')')});
};
const decorateSection=(section,now)=>{
 const dawn=section.classList.contains('dawn');
 applyPlume(section,'--plume',makePlume(dawn,dawn),now);
 if(section===contact) applyPlume(section,'--mist',makePlume(true,true),now);
 // Quelques grains éclairés sur un seul calque, en périphérie du texte.
 const dust=document.createElement('span');
 dust.className='motes';
 dust.setAttribute('aria-hidden','true');
 dust.style.background=Array.from({length:12},(_,i)=>{
  const edge=2+Math.random()*19;
  const light=i%3?'#ffc093aa':'#a2e8eb99';
  return `radial-gradient(circle at ${i%2?edge:100-edge}% ${Math.random()*100}%,${light},transparent ${1+Math.random()*1.5}px)`;
 }).join(',');
 section.prepend(dust);
};
const sections=[...document.querySelectorAll('.hero,.projects,.journey,#savoir-faire,.contact')];
const idle=window.requestIdleCallback||(cb=>setTimeout(cb,1));
// Une section par moment libre, pour ne jamais gêner l'arrivée de la page.
const queue=sections.slice(1);
if(sections[0]) decorateSection(sections[0],true);
const next=()=>{const section=queue.shift(); if(!section) return; decorateSection(section); idle(next,{timeout:2000})};
if(queue.length) setTimeout(()=>idle(next,{timeout:2000}),700);
const magnetic=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
document.querySelectorAll('.pill,.cv,.copy').forEach(button=>{
 button.addEventListener('pointermove',event=>{
  if(!magnetic.matches || event.pointerType==='touch') return;
  const rect=button.getBoundingClientRect();
  button.style.setProperty('--pull-x',((event.clientX-rect.left)/rect.width-.5)*8+'px');
  button.style.setProperty('--pull-y',((event.clientY-rect.top)/rect.height-.5)*6+'px');
 });
 button.addEventListener('pointerleave',()=>{
  button.style.removeProperty('--pull-x');
  button.style.removeProperty('--pull-y');
 });
});
document.addEventListener('click',event=>{
 if(!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape' && nav.classList.contains('open')){toggleMenu(false);menu.focus()}
});

// Sélecteur de langue : menu déroulant ouvert par le bouton globe.
const langButton=document.querySelector('.lang-btn'), langList=document.getElementById('langues');
if(langButton){
 const setLang=open=>{langList.hidden=!open;langButton.setAttribute('aria-expanded',open);};
 langButton.onclick=()=>{setLang(langList.hidden);if(!langList.hidden)langList.querySelector('a:not([aria-current])').focus();};
 document.addEventListener('click',event=>{if(!event.target.closest('.lang'))setLang(false);});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!langList.hidden){setLang(false);langButton.focus();}});
 langList.addEventListener('focusout',event=>{if(!event.relatedTarget?.closest('.lang'))setLang(false);});
}

// Liens sociaux externes dans un nouvel onglet.
document.querySelectorAll('.social a[href^="http"]').forEach(link=>{
 link.target='_blank';
 link.rel='noopener noreferrer';
});

// Galerie Memory Layer : clavier et balayage tactile sur mobile.
const feature=document.querySelector('.feature');
const galleryButtons=feature?.querySelectorAll('.gallery button');
if(feature && galleryButtons?.length===2){
 let touchX=null;
 feature.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX},{passive:true});
 feature.addEventListener('touchend',e=>{
  if(touchX===null) return;
  const dx=e.changedTouches[0].clientX-touchX;
  touchX=null;
  if(Math.abs(dx)>45) galleryButtons[dx<0?1:0].click();
 },{passive:true});
 feature.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft') galleryButtons[0].click();
  else if(e.key==='ArrowRight') galleryButtons[1].click();
 });
}

// Révélations douces au défilement (uniquement sous la ligne de flottaison, jamais bloquées).
if(matchMedia('(prefers-reduced-motion:no-preference)').matches && 'IntersectionObserver' in window){
 const targets=[...document.querySelectorAll('.feature,.pair>a,.ledger li,.journey li,.plans p,.interests>div,#savoir-faire details,.project-detail-card,.reading figure,.ac-card')];
 const pending=[];
 const reveal=el=>{el.classList.add('revealed');observer.unobserve(el)};
 const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting) reveal(entry.target)});
 },{rootMargin:'0px 0px -6% 0px',threshold:.01});
 targets.forEach(el=>{
  const rect=el.getBoundingClientRect();
  if(rect.top>=window.innerHeight*.98){
   el.classList.add('will-reveal');
   observer.observe(el);
   pending.push(el);
  }
 });
 const revealVisible=()=>pending.forEach(el=>{
  if(!el.classList.contains('revealed') && el.getBoundingClientRect().top<window.innerHeight*1.05) reveal(el);
 });
 window.addEventListener('hashchange',()=>requestAnimationFrame(revealVisible));
}
