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
        // Sans transition de vue, les cartes gardent leur petite entrée en fondu.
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

  // Avec les transitions de vue, chaque carte glisse vers sa nouvelle place au lieu de sauter.
  function run(category) {
    if (!document.startViewTransition || calm.matches) return filterProjects(category, false);
    const root = document.documentElement;
    projects.forEach((project, i) => {
      project.style.viewTransitionName = 'carte-' + i;
      project.style.viewTransitionClass = 'carte';
    });
    root.classList.add('vt-filtre');
    const transition = document.startViewTransition(() => filterProjects(category, true));
    transition.ready.catch(() => {}); // interrompue (fenêtre redimensionnée…) : le filtre est quand même appliqué
    transition.finished.finally(() => {
      root.classList.remove('vt-filtre');
      projects.forEach(project => {
        project.style.viewTransitionName = '';
        project.style.viewTransitionClass = '';
      });
    });
  }

  for (const button of filters) {
    button.addEventListener('click', () => run(button.dataset.filter));
  }
})();
