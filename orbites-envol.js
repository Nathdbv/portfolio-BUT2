// Envol : les transitions entre les pages.
// Chargé dans <head>, avant tout affichage, pour que chaque changement de page soit animé à coup sûr.
// Sans prise en charge (Firefox, Safari anciens), la navigation reste normale.
(() => {
  const doc = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const root = new URL('.', document.currentScript.src).pathname;

  // 1. Au survol d'un lien, le navigateur télécharge la page suivante sans l'exécuter ;
  //    dès l'appui, il la prépare entièrement. Au clic, elle est prête et la transition part aussitôt,
  //    sans faire travailler la page courante pour des liens simplement frôlés.
  if (window.HTMLScriptElement?.supports?.('speculationrules')) {
    const where = {and: [
      {href_matches: root + '*'},
      {not: {href_matches: '*.pdf'}},
      {not: {selector_matches: '[download], [target="_blank"]'}}
    ]};
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({
      prefetch: [{source: 'document', where, eagerness: 'moderate'}],
      prerender: [{source: 'document', where, eagerness: 'conservative'}]
    });
    document.head.append(rules);
  }

  // 2. Une page préparée en coulisses garde ses animations d'entrée pour le moment où on l'affiche.
  if (document.prerendering) {
    doc.classList.add('en-attente');
    document.addEventListener('prerenderingchange', () => doc.classList.remove('en-attente'), {once: true});
  }

  // Les décors WebGL compilent leur shader en arrière-plan : sous Windows, une compilation bloquante
  // gèle la page de 50 à 250 ms à l'arrivée. On lance tout, puis on attend la fin sans rien bloquer.
  window.orbitesShader = (gl, vertex, fragment) => new Promise(done => {
    const program = gl.createProgram();
    const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const finish = () => {
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) return done(program);
      for (const shader of shaders) {
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(shader));
      }
      done(null);
    };
    // Sans l'extension, la vérification bloquante attend au moins que la page soit affichée.
    const later = cb => requestAnimationFrame(() => setTimeout(cb, 0));
    const poll = () => (gl.isContextLost() || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) ? finish() : later(poll);
    later(parallel ? poll : finish);
  });

  // 3. L'image voyage : de la carte au projet, d'un projet au suivant, et retour.
  if (!('onpagereveal' in window)) return;
  const NAME = 'projet';
  const path = url => new URL(url, location.href).pathname.replace(/\/index\.html$/, '/');
  const isProject = p => /\/project-[\w-]+\.html$/.test(p);
  const onScreen = el => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  };
  const hero = () => document.querySelector('.opening .shot img');
  const cardFor = target => {
    for (const a of document.querySelectorAll('a[href]')) {
      if (path(a.href) !== target) continue;
      const img = a.querySelector('img') || a.closest('.feature')?.querySelector('.scenes .shown');
      if (img && onScreen(img)) return img;
    }
    return null;
  };
  const tag = (el, transition, name = NAME) => {
    if (!el || !onScreen(el)) return false;
    el.style.viewTransitionName = name;
    transition.finished.finally(() => { el.style.viewTransitionName = ''; });
    return true;
  };
  // Le titre voyage aussi : du lien « Projet suivant » au titre de la page, ou d'une langue à l'autre.
  const title = () => document.querySelector('main h1');
  const tagTitle = transition => {
    const h = title();
    if (!h) return;
    // Un titre aligné à gauche est réduit à son texte, pour que l'image capturée ne soit pas étirée.
    if (!/center|end|right/.test(getComputedStyle(h).textAlign)) {
      h.style.width = 'fit-content';
      transition.finished.finally(() => { h.style.width = ''; });
    }
    tag(h, transition, 'titre');
  };
  const nextLabel = target => {
    const a = document.querySelector('a.next');
    if (!a || path(a.href) !== target) return null;
    let label = a.querySelector('.next-nom');
    if (!label) {
      const text = [...a.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (!text) return null;
      label = document.createElement('span');
      label.className = 'next-nom';
      text.replaceWith(label);
      label.append(text);
    }
    return label;
  };
  // Même page dans l'autre langue (racine ou en/).
  const twin = (a, b) => a.replace(/\/en\//, '/') === b.replace(/\/en\//, '/');
  const pairTitles = (other, transition) => {
    if (!tag(nextLabel(other), transition, 'titre')) tagTitle(transition);
  };
  const store = (key, value) => { try { sessionStorage.setItem(key, value); } catch {} };

  // Page de départ : on désigne l'image qui part, et on retient où l'on était.
  addEventListener('pageswap', e => {
    if (!e.viewTransition || !e.activation?.entry) return;
    if (calm.matches) { e.viewTransition.skipTransition(); return; }
    const to = path(e.activation.entry.url), here = path(location.href);
    store('envol:' + here, String(Math.round(scrollY)));
    if (isProject(to)) tag(isProject(here) ? hero() : cardFor(to), e.viewTransition);
    else if (isProject(here)) tag(hero(), e.viewTransition);
    if ((isProject(here) && isProject(to)) || twin(here, to)) pairTitles(to, e.viewTransition);
  });

  // Page d'arrivée : on désigne l'image qui la reçoit.
  addEventListener('pagereveal', e => {
    if (!e.viewTransition) return;
    e.viewTransition.ready.catch(() => {}); // une transition interrompue n'est pas une erreur
    if (calm.matches) { e.viewTransition.skipTransition(); return; }
    const activation = window.navigation?.activation;
    const from = activation?.from?.url;
    if (!from) return;
    const origin = path(from), here = path(location.href);
    if (activation.navigationType === 'traverse') {
      // Au retour arrière, le navigateur n'a pas encore remis la page à sa place : on le fait tout de suite,
      // et ce qui est déjà à l'écran ne rejoue pas son entrée.
      const saved = Number(sessionStorage.getItem('envol:' + here));
      if (saved) scrollTo({top: saved, behavior: 'instant'});
      for (const el of document.querySelectorAll('.will-reveal, .monte')) {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) el.classList.remove('will-reveal', 'monte');
      }
    }
    if (isProject(here)) tag(hero(), e.viewTransition);
    else if (isProject(origin)) tag(cardFor(origin), e.viewTransition);
    if ((isProject(here) && isProject(origin)) || twin(here, origin)) pairTitles(origin, e.viewTransition);
  });
})();
