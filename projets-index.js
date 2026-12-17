// Index des projets : filtres, et lentille qui montre le projet survolé.
(() => {
  const rows = [...document.querySelectorAll('.ledger li')];
  const filters = document.querySelectorAll('[data-filter]');
  const count = document.querySelector('.count');
  const ledger = document.querySelector('.ledger');

  function filterProjects(category) {
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === category);
    let shown = 0;
    for (const row of rows) {
      const match = category === 'all' || row.dataset.category.split(' ').includes(category);
      row.hidden = !match;
      if (match) row.style.setProperty('--order', shown++);
    }
    const en = document.documentElement.lang === 'en';
    count.textContent = String(shown).padStart(2, '0') + (shown > 1 ? (en ? ' projects' : ' projets') : (en ? ' project' : ' projet'));
    ledger.classList.remove('sorted');
    void ledger.offsetWidth;
    ledger.classList.add('sorted');
  }
  for (const button of filters) button.onclick = () => filterProjects(button.dataset.filter);

  // La lentille ne sert qu’avec une souris : au toucher, chaque ligne a sa vignette.
  const lens = document.querySelector('.lens');
  const frame = lens.querySelector('.lens-img');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pictures = new Map();
  for (const row of rows) {
    const link = row.querySelector('a');
    const img = document.createElement('img');
    img.src = link.dataset.image;
    img.alt = '';
    img.decoding = 'async';
    frame.append(img);
    pictures.set(link, img);
  }
  let x = innerWidth * .7, y = innerHeight * .5, tx = x, ty = y, raf = 0, active = null;

  function follow() {
    const ease = still.matches ? 1 : .16;
    x += (tx - x) * ease;
    y += (ty - y) * ease;
    lens.style.transform = `translate(${x}px,${y}px)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(follow) : 0;
  }
  // La lentille se tient à droite du curseur pour laisser le nom lisible.
  const offset = () => lens.offsetWidth * .8;
  function move(px, py) {
    tx = px + offset(); ty = py;
    if (!raf) raf = requestAnimationFrame(follow);
  }
  function show(link) {
    if (active === link) return;
    active = link;
    for (const [key, img] of pictures) img.classList.toggle('shown', key === link);
    lens.style.setProperty('--glow', getComputedStyle(link.parentElement).getPropertyValue('--glow'));
    lens.classList.add('open');
    ledger.classList.add('focusing');
    for (const row of rows) row.classList.toggle('current', row.contains(link));
  }
  function hide() {
    active = null;
    lens.classList.remove('open');
    ledger.classList.remove('focusing');
    for (const row of rows) row.classList.remove('current');
  }

  for (const [link] of pictures) {
    link.addEventListener('pointerenter', event => {
      if (!fine.matches || event.pointerType === 'touch') return;
      if (!lens.classList.contains('open')) { x = tx = event.clientX + offset(); y = ty = event.clientY; follow(); }
      show(link);
    });
    // Au clavier, la lentille se place au bout de la ligne sélectionnée.
    link.addEventListener('focus', () => {
      if (!fine.matches) return;
      const rect = link.getBoundingClientRect();
      x = tx = rect.right - Math.min(260, rect.width * .22);
      y = ty = rect.top + rect.height / 2;
      follow();
      show(link);
    });
    link.addEventListener('blur', hide);
  }
  ledger.addEventListener('pointermove', event => {
    if (fine.matches && event.pointerType !== 'touch') move(event.clientX, event.clientY);
  });
  ledger.addEventListener('pointerleave', hide);
})();
