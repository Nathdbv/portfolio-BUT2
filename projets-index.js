(() => {
  const projects = document.querySelectorAll('.ledger li');
  const filters = document.querySelectorAll('[data-filter]');
  const count = document.querySelector('.count');
  const en = document.documentElement.lang === 'en';

  function filterProjects(category) {
    for (const button of filters) {
      button.setAttribute('aria-pressed', button.dataset.filter === category);
    }

    let shown = 0;
    for (const project of projects) {
      const hide = category !== 'all' && !project.dataset.category.split(' ').includes(category);
      project.hidden = hide;
      if (!hide) {
        project.classList.remove('filtering');
        void project.offsetWidth;
        project.classList.add('filtering');
        shown++;
      }
    }

    const label = en ? 'project' : 'projet';
    count.textContent = String(shown).padStart(2, '0') + ' ' + label + (shown === 1 ? '' : 's');
  }

  for (const button of filters) {
    button.addEventListener('click', () => filterProjects(button.dataset.filter));
  }
})();
