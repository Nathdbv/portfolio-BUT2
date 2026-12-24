(() => {
  const projects = [...document.querySelectorAll('.ledger li')];
  const filters = document.querySelectorAll('[data-filter]');
  const count = document.querySelector('.count');
  const en = document.documentElement.lang === 'en';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function filterProjects(category, animated) {
    for (const button of filters) {
      button.setAttribute('aria-pressed', button.dataset.filter === category);
    }

    let shown = 0;
    for (const project of projects) {
      const hide = category !== 'all' && !project.dataset.category.split(' ').includes(category);
      project.hidden = hide;
      if (!hide) {
        // Sans animation de déplacement, les cartes gardent leur petite entrée en fondu.
        project.classList.remove('filtering');
        if (!animated) {
          void project.offsetWidth;
          project.classList.add('filtering');
        }
        shown++;
      }
    }

    const label = en ? 'project' : 'projet';
    count.textContent = String(shown).padStart(2, '0') + ' ' + label + (shown === 1 ? '' : 's');
  }

  // Les cartes écartées s'effacent, puis les autres glissent vers leur nouvelle place au lieu de sauter.
  const ease = 'cubic-bezier(.22,1,.36,1)';
  let turn = 0, running = [];
  async function run(category) {
    if (calm.matches || !projects[0]?.animate) return filterProjects(category, false);
    const mine = ++turn;
    const visible = projects.filter(p => !p.hidden);
    const before = new Map(visible.map(p => [p, p.getBoundingClientRect()]));
    running.forEach(a => a.cancel());
    const leaving = visible.filter(p => category !== 'all' && !p.dataset.category.split(' ').includes(category));
    running = leaving.map(p => p.animate({opacity: 0}, {duration: 150, easing: 'ease-out', fill: 'forwards'}));
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === category);
    if (running.length) await Promise.allSettled(running.map(a => a.finished));
    if (mine !== turn) return; // un autre filtre a été choisi entre-temps
    running.forEach(a => a.cancel());
    filterProjects(category, true);
    running = projects.filter(p => !p.hidden).map(p => {
      const old = before.get(p);
      if (!old) return p.animate([{opacity: 0, transform: 'translateY(16px)'}, {opacity: 1, transform: 'none'}], {duration: 500, easing: ease});
      const now = p.getBoundingClientRect();
      return p.animate([{transform: `translate(${old.left - now.left}px,${old.top - now.top}px)`}, {transform: 'none'}], {duration: 550, easing: ease});
    });
    running.forEach(a => a.finished.catch(() => {}));
  }

  for (const button of filters) {
    button.addEventListener('click', () => run(button.dataset.filter));
  }
})();
