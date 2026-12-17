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
function toggleMenu(open){
 nav.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',open);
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
 canvas.width=320;
 canvas.height=640;
 const ctx=canvas.getContext('2d');
 if(!ctx) return 'none';
 const range=(min,max)=>min+Math.random()*(max-min);
 const phase=range(-1.3,1.3), turn=range(3.2,6.3);
 const sweep=range(80,144), tilt=range(-190,190);
 const focus=range(.36,.64), width=diffuse?88:range(24,56);
 const bend=range(-46,46);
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
 return 'url('+canvas.toDataURL()+')';
}
document.querySelectorAll('.hero,.projects,.journey,#savoir-faire,.contact').forEach(section=>{
 const dawn=section.classList.contains('dawn');
 section.style.setProperty('--plume',makePlume(dawn,dawn));
 if(section===contact) section.style.setProperty('--mist',makePlume(true,true));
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
});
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
