// Envol : les transitions entre les pages.
// Chargé dans <head>, avant tout affichage, pour que chaque changement de page soit animé à coup sûr.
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
  //    On n'utilise pas les transitions de page du navigateur : elles figeaient toute la page
  //    (décor, titre, traînée) un instant après l'arrivée. La page de départ note où se trouvait l'image,
  //    la page d'arrivée la fait glisser de là jusqu'à sa place. Le reste s'affiche normalement.
  const KEY = 'envol';
  const DURATION = 620, EASE = 'cubic-bezier(.22,1,.36,1)';
  const path = url => new URL(url, location.href).pathname.replace(/\/index\.html$/, '/');
  const here = path(location.href);
  const isProject = p => /\/project-[\w-]+\.html$/.test(p);
  // Même page dans l'autre langue (racine ou en/).
  const twin = (a, b) => a !== b && a.replace(/\/en\//, '/') === b.replace(/\/en\//, '/');
  const write = (key, value) => { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const read = key => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } };

  // Partie visible d'une image : les affiches de l'accueil dépassent de leur cadre.
  const frame = el => {
    const r = el.getBoundingClientRect();
    const box = el.closest('.feature,.poster')?.getBoundingClientRect() || r;
    const left = Math.max(r.left, box.left), top = Math.max(r.top, box.top);
    return {left, top, width: Math.min(r.right, box.right) - left, height: Math.min(r.bottom, box.bottom) - top};
  };
  const onScreen = r => r.width > 0 && r.height > 0 && r.top + r.height > 0 && r.top < innerHeight;
  const hero = () => document.querySelector('.opening .shot img');
  const cardFor = target => {
    for (const a of document.querySelectorAll('a[href]')) {
      if (path(a.href) !== target) continue;
      const img = a.querySelector('img') || a.closest('.feature')?.querySelector('.scenes .shown');
      if (img && onScreen(frame(img))) return img;
    }
    return null;
  };

  // Départ : l'image qui part, et le nom du projet suivant s'il devient le titre de la page.
  const depart = (to, link) => {
    const note = {from: here, to, at: Date.now()};
    const img = isProject(here) ? hero() : isProject(to || '') ? cardFor(to) : null;
    const rect = img && frame(img);
    if (rect && onScreen(rect)) note.image = {rect, src: img.currentSrc || img.src, fit: getComputedStyle(img).objectFit};
    if (link?.matches('a.next')) {
      const text = [...link.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (text) {
        const range = document.createRange();
        range.selectNodeContents(text);
        const {left, top} = range.getBoundingClientRect();
        note.title = {left, top, size: parseFloat(getComputedStyle(link).fontSize)};
      }
    }
    write(KEY, note);
    return note;
  };
  let clicked = 0;
  addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download') || a.origin !== location.origin || path(a.href) === here) return;
    depart(path(a.href), a);
    clicked = Date.now();
  });
  addEventListener('pagehide', () => {
    write(KEY + ':' + here, Math.round(scrollY));
    // Bouton retour du navigateur : la destination est inconnue, l'image de la page suffit.
    if (Date.now() - clicked > 5000) depart(null);
  });

  const finishEntrance = (el = document) => el.getAnimations().forEach(a => {
    if (/^hero-/.test(a.animationName || '')) a.finish();
  });

  // L'image vole dans un calque à part, au-dessus de la page ; la vraie réapparaît à l'atterrissage.
  const fly = (from, el) => {
    const to = frame(el);
    if (!onScreen(to)) return;
    const layer = document.createElement('div');
    layer.className = 'envol';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
    // Une seule échelle, pour ne jamais déformer l'image ; le cadre rogne ce qui dépasse au départ.
    const {rect} = from, scale = Math.max(rect.width / to.width, rect.height / to.height);
    const add = (src, fit, width, height) => {
      const img = new Image();
      img.src = src;
      img.alt = '';
      img.style.cssText = `object-fit:${fit};width:${width}px;height:${height}px;left:${(to.width - width) / 2}px;top:${(to.height - height) / 2}px`;
      layer.append(img);
      return img;
    };
    // Dessous, l'image de départ telle qu'on vient de la quitter ; dessus, celle d'arrivée en fondu.
    add(from.src, from.fit, rect.width / scale, rect.height / scale);
    const arriving = add(el.currentSrc || el.src, 'cover', to.width, to.height);
    document.body.append(layer);
    el.style.visibility = 'hidden';
    const dx = rect.left + rect.width / 2 - to.left - to.width / 2, dy = rect.top + rect.height / 2 - to.top - to.height / 2;
    const cropX = Math.max(0, (1 - rect.width / (to.width * scale)) * 50), cropY = Math.max(0, (1 - rect.height / (to.height * scale)) * 50);
    const start = {transform: `translate(${dx}px,${dy}px) scale(${scale})`}, end = {transform: 'none'};
    if (cropX > .5 || cropY > .5) {
      start.clipPath = `inset(${cropY}% ${cropX}%)`;
      end.clipPath = 'inset(0% 0%)';
    }
    const flight = layer.animate([start, end], {duration: DURATION, easing: EASE, fill: 'both'});
    arriving.animate([{opacity: 0}, {opacity: 1}], {duration: DURATION * .4, easing: 'ease-out', fill: 'both'});
    let landed = false;
    const land = () => {
      if (landed) return;
      landed = true;
      el.style.visibility = '';
      layer.remove();
      removeEventListener('scroll', land);
    };
    flight.finished.then(land, land);
    // Le calque ne suit pas le défilement : si l'on défile, l'image se pose tout de suite.
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!landed) addEventListener('scroll', land, {passive: true}); }));
  };

  const arrive = restored => {
    const note = read(KEY);
    try { sessionStorage.removeItem(KEY); } catch {}
    if (calm.matches) return;
    const type = window.navigation?.activation?.navigationType
      || (performance.getEntriesByType('navigation')[0]?.type === 'back_forward' ? 'traverse' : '');
    if (type === 'traverse' && !restored) {
      // Au retour arrière, le navigateur n'a pas encore remis la page à sa place : on le fait tout de suite,
      // et ce qui est déjà à l'écran ne rejoue pas son entrée.
      const saved = read(KEY + ':' + here);
      if (saved) scrollTo({top: saved, behavior: 'instant'});
      for (const el of document.querySelectorAll('.will-reveal, .monte')) {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) el.classList.remove('will-reveal', 'monte');
      }
    }
    if (!note || Date.now() - note.at > 10000 || (note.to && note.to !== here) || note.from === here) return;
    // Changement de langue : la page reste en place, seul le texte change.
    if (twin(here, note.from)) return finishEntrance();
    const target = isProject(here) ? hero() : isProject(note.from) ? cardFor(note.from) : null;
    if (note.image && target) {
      const shot = target.closest('.shot');
      if (shot) finishEntrance(shot);
      fly(note.image, target);
    }
    const h = note.title && document.querySelector('main h1');
    if (h) {
      finishEntrance(h);
      const r = h.getBoundingClientRect();
      h.animate([
        {transformOrigin: '0 0', transform: `translate(${note.title.left - r.left}px,${note.title.top - r.top}px) scale(${note.title.size / parseFloat(getComputedStyle(h).fontSize)})`},
        {transformOrigin: '0 0', transform: 'none'}
      ], {duration: DURATION - 60, easing: EASE});
    }
  };
  // Juste avant la première image affichée, y compris pour une page préparée à l'avance ou restaurée.
  let restored = false;
  if ('onpagereveal' in window) addEventListener('pagereveal', () => { arrive(restored); restored = true; });
  else {
    addEventListener('DOMContentLoaded', () => arrive(false));
    addEventListener('pageshow', e => { if (e.persisted) arrive(true); });
  }
})();
