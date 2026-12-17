const filters = document.querySelectorAll('[data-filter]');
function filterProjects(category) {
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === category);
  for (const item of document.querySelectorAll('[data-category]')) {
    item.hidden = category !== 'all' && !item.dataset.category.split(' ').includes(category);
  }
}
for (const button of filters) button.onclick = () => filterProjects(button.dataset.filter);
filterProjects('all');

const pictures = document.querySelectorAll('.opening img, .reading img');
if (pictures.length) {
  const en = document.documentElement.lang === 'en';
  const viewer = document.createElement('dialog');
  viewer.innerHTML = '<div class="zoom-area"><img alt="" tabindex="0" role="button" aria-label="Zoom" aria-pressed="false"></div><button class="pill">' + (en ? 'Close ×' : 'Fermer ×') + '</button>';
  document.body.append(viewer);
  const preview = viewer.querySelector('img');
  const area = viewer.querySelector('.zoom-area');
  preview.onclick = event => {
    const rect = preview.getBoundingClientRect();
    const x = event.detail ? (event.clientX - rect.left) / rect.width : .5;
    const y = event.detail ? (event.clientY - rect.top) / rect.height : .5;
    if (!preview.classList.contains('expanded')) {
      preview.style.setProperty('--zoom-width', rect.width * 2 + 'px');
    }
    const expanded = preview.classList.toggle('expanded');
    preview.setAttribute('aria-pressed',expanded);
    area.scrollTo(x * preview.width - area.clientWidth / 2, y * preview.height - area.clientHeight / 2);
  };
  preview.onkeydown = event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      preview.click();
    }
  };
  viewer.onclick = event => {
    if (event.target !== preview) viewer.close();
  };
  for (const picture of pictures) {
    if (!picture.alt) picture.alt = document.querySelector('h1').textContent;
    picture.tabIndex = 0;
    picture.setAttribute('role','button');
    picture.setAttribute('aria-label',(en ? 'Enlarge — ' : 'Agrandir — ') + picture.alt);
    picture.onclick = () => {
      preview.classList.remove('expanded');
      preview.setAttribute('aria-pressed','false');
      preview.src = picture.src;
      preview.alt = picture.alt;
      viewer.setAttribute('aria-label',picture.alt);
      viewer.showModal();
    };
    picture.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        picture.click();
      }
    };
  }
}
