// Sillage : la touche commune à toutes les pages.
// Titres qui s'allument, traînée d'étoiles sous la souris, orbite de retour en haut et deux secrets.
// Tout est décoratif : sans JavaScript, ou avec « réduire les animations », le site reste identique.
(() => {
  const doc = document.documentElement;
  const EN = doc.lang === 'en';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const raf = requestAnimationFrame;

  /* ---------- 1. Le titre s'allume à l'arrivée et suit la lumière ---------- */
  // Chaque lettre devient un petit astre : sa graisse monte quand la lumière passe.
  // Le texte reste strictement le même (textContent inchangé), seules des balises en ligne s'ajoutent.
  const title = document.querySelector('main h1, h1');
  if (title && !calm.matches) {
    const letters = [];
    const split = node => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const ch of child.textContent) {
            if (/\s/.test(ch)) { frag.append(ch); continue; }
            const span = document.createElement('span');
            span.className = 'astre';
            span.textContent = ch;
            frag.append(span);
            letters.push({el: span, level: 0, v: 0, x: 0, y: 0, dw: null});
          }
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') split(child);
      }
    };
    split(title);
    title.classList.add('allume');

    const base = parseFloat(getComputedStyle(title).fontWeight) || 500;
    const peak = Math.min(base + 340, 880);
    // La graisse avance par paliers de 20 : le navigateur réutilise les lettres déjà dessinées
    // au lieu d'en redessiner une nouvelle à chaque image, ce qui évitait des saccades.
    const STEP = 20;
    const levels = Math.round((peak - base) / STEP);
    let pointer = null, ripples = [], frame = 0, last = 0, size = 80, box = null;

    // Une lettre plus grasse est aussi plus large : sans correction, tout le texte qui suit glisse
    // pendant l'onde, et un titre juste assez court peut même changer de ligne. On mesure donc, une fois,
    // la largeur de chaque lettre à chaque palier, dans un bloc invisible ; la lettre rend ensuite
    // en marge négative ce qu'elle gagne, et gonfle sur place sans rien déplacer autour d'elle.
    const measureWidths = () => {
      const cs = getComputedStyle(title);
      const probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;contain:layout style';
      for (const prop of ['fontFamily', 'fontSize', 'fontStyle', 'fontStretch', 'letterSpacing',
        'textTransform', 'fontFeatureSettings', 'fontVariationSettings', 'fontKerning']) probe.style[prop] = cs[prop];
      const cells = [];
      for (const ch of new Set(letters.map(l => l.el.textContent))) {
        for (let k = 0; k <= levels; k++) {
          const cell = document.createElement('span');
          cell.textContent = ch;
          cell.style.fontWeight = base + k * STEP;
          probe.append(cell);
          cells.push([ch, k, cell]);
        }
      }
      document.body.append(probe);
      const widths = new Map();
      for (const [ch, k, cell] of cells) {
        if (!widths.has(ch)) widths.set(ch, []);
        widths.get(ch)[k] = cell.getBoundingClientRect().width;
      }
      probe.remove();
      for (const l of letters) {
        const w = widths.get(l.el.textContent);
        l.dw = w.map(x => x - w[0]);
      }
    };
    const paint = l => {
      const level = l.level;
      if (level) {
        const half = (-(l.dw?.[level] || 0) / 2).toFixed(2) + 'px';
        l.el.style.fontWeight = base + level * STEP;
        l.el.style.marginLeft = l.el.style.marginRight = half;
        l.el.style.setProperty('--lueur', (level / levels).toFixed(2));
      } else {
        l.el.style.fontWeight = l.el.style.marginLeft = l.el.style.marginRight = '';
        l.el.style.removeProperty('--lueur');
      }
    };

    // Positions mesurées une seule fois par animation, en coordonnées de la page
    // (elles restent justes quand on fait défiler). Aucune lecture de mise en page pendant l'onde.
    const measure = () => {
      size = parseFloat(getComputedStyle(title).fontSize) || 80;
      measureWidths();
      // Les lettres déjà allumées reprennent la bonne compensation (la taille a pu changer).
      for (const l of letters) if (l.level) paint(l);
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (const l of letters) {
        const r = l.el.getBoundingClientRect();
        l.x = r.left + r.width / 2 + scrollX;
        l.y = r.top + r.height / 2 + scrollY;
        left = Math.min(left, r.left); top = Math.min(top, r.top);
        right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
      }
      box = {left: left + scrollX, top: top + scrollY, right: right + scrollX, bottom: bottom + scrollY,
        width: right - left, height: bottom - top};
    };
    const wake = () => {
      if (frame) return;
      if (!box) measure();
      last = performance.now();
      frame = raf(tick);
    };

    const smooth = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };

    function tick(now) {
      frame = 0;
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      const reach = size * 1.25;
      ripples = ripples.filter(r => (now - r.t) / 1000 * r.speed < r.end + size * 1.4);
      let busy = ripples.length > 0;
      // Une lettre s'allume vite et s'éteint encore plus vite : la lumière ne traîne pas derrière l'onde.
      const rise = 1 - Math.exp(-dt * 16), fall = 1 - Math.exp(-dt * 26);
      for (const l of letters) {
        let v = 0;
        if (pointer) {
          const d = Math.hypot(l.x - pointer.x, (l.y - pointer.y) * 1.35);
          v = Math.exp(-((d / reach) ** 2));
        }
        for (const r of ripples) {
          const front = (now - r.t) / 1000 * r.speed;
          const d = Math.hypot(l.x - r.x, l.y - r.y);
          // L'onde s'éteint en quittant la dernière lettre, sans s'arrêter dessus :
          // sinon le point le plus lumineux restait figé en fin de titre et semblait bloquer.
          const fade = 1 - smooth(r.end - size * .6, r.end + size * .3, front);
          v = Math.max(v, r.gain * fade * Math.exp(-(((d - front) / (size * .9)) ** 2)));
        }
        l.v += (v - l.v) * (v > l.v ? rise : fall);
        if (Math.abs(v - l.v) > .01) busy = true;
        const level = Math.round(l.v * levels);
        if (level !== l.level) {
          l.level = level;
          paint(l);
        }
      }
      if (busy) frame = raf(tick);
    }

    const ripple = (x, y, gain = 1) => {
      if (!box) measure();
      const span = Math.max(box.width, box.height, 240) + size;
      // Jusqu'où l'onde a des lettres à allumer : au-delà, elle n'a plus qu'à disparaître.
      const end = Math.max(...letters.map(l => Math.hypot(l.x - x, l.y - y)));
      ripples.push({x, y, t: performance.now(), gain, speed: span / 1.1, end});
      wake();
    };

    // L'onde d'arrivée part de la gauche du titre, après son entrée en fondu.
    const arrive = () => {
      measure();
      if (box.bottom - scrollY < 0 || box.top - scrollY > innerHeight) return;
      ripple(box.left - size * .6, (box.top + box.bottom) / 2, .85);
    };
    // Une page préparée en coulisses attend d'être affichée pour lancer son onde.
    const shown = () => document.prerendering
      ? new Promise(ok => document.addEventListener('prerenderingchange', ok, {once: true}))
      : Promise.resolve();
    // Préchauffage : la première fois qu'une lettre de cette taille prend une graisse, la carte graphique
    // doit dessiner sa forme ; pendant l'onde d'arrivée, toutes arrivaient d'un coup et l'écran se figeait
    // un instant. On les fait dessiner à l'avance, une graisse toutes les deux images, en texte
    // presque transparent posé à l'écran (hors écran, rien ne serait dessiné). L'onde part ensuite.
    const prewarm = () => new Promise(done => {
      const cs = getComputedStyle(title);
      const veil = document.createElement('div');
      veil.setAttribute('aria-hidden', 'true');
      veil.style.cssText = 'position:fixed;left:0;top:0;width:100vw;pointer-events:none;z-index:2147482000;' +
        'line-height:1;white-space:pre-wrap;word-break:break-all;color:rgb(0 0 0 / .01);contain:layout style';
      for (const prop of ['fontFamily', 'fontSize', 'fontStyle', 'fontStretch', 'letterSpacing',
        'textTransform', 'fontFeatureSettings', 'fontVariationSettings', 'fontKerning']) veil.style[prop] = cs[prop];
      veil.textContent = [...new Set(letters.map(l => l.el.textContent))].join('');
      document.body.append(veil);
      let k = 1;
      const step = () => {
        if (k > levels) { veil.remove(); return done(); }
        veil.style.fontWeight = base + k++ * STEP;
        raf(() => raf(step));
      };
      step();
    });
    Promise.all([document.fonts.ready, shown()]).then(() => {
      const t = performance.now();
      prewarm().then(() => { box = null; setTimeout(arrive, Math.max(0, 620 - (performance.now() - t))); });
    });

    // Sur écran tactile comme à la souris, toucher le titre relance une onde.
    title.addEventListener('pointerdown', e => ripple(e.clientX + scrollX, e.clientY + scrollY, 1));

    // La mise en page change : on remesurera au prochain réveil.
    addEventListener('resize', () => { box = null; });
    if (fine.matches) {
      addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        pointer = {x: e.clientX + scrollX, y: e.clientY + scrollY};
        if (!box) measure();
        const reach = size * 1.4;
        if (pointer.x > box.left - reach && pointer.x < box.right + reach &&
            pointer.y > box.top - reach && pointer.y < box.bottom + reach) wake();
      }, {passive: true});
      doc.addEventListener('pointerleave', () => { pointer = null; wake(); });
    }
    calm.addEventListener('change', () => {
      if (!calm.matches) return;
      ripples = []; pointer = null;
      letters.forEach(l => { l.level = 0; l.v = 0; paint(l); });
    });
  }

  /* ---------- 2. Ciel commun : traînée d'étoiles, éclats au clic, pluie d'étoiles ---------- */
  let sky = null;
  const sparks = [];
  const flares = [];
  const meteors = [];
  const getSky = () => {
    if (sky) return sky;
    const canvas = document.createElement('canvas');
    canvas.className = 'sillage';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    let ratio = 1;
    const resize = () => {
      ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(innerWidth * ratio);
      canvas.height = Math.round(innerHeight * ratio);
    };
    resize();
    addEventListener('resize', resize);
    let frame = 0, last = 0;
    const draw = now => {
      frame = 0;
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) { sparks.splice(i, 1); continue; }
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.vx *= .96; s.vy = s.vy * .96 + 14 * dt;
        const k = 1 - s.age / s.life;
        const r = s.size * (.4 + .6 * k) * 4;
        ctx.globalAlpha = k;
        ctx.drawImage(glow(s.rgb), s.x - r, s.y - r, r * 2, r * 2);
      }

      ctx.globalAlpha = 1;
      for (let i = flares.length - 1; i >= 0; i--) {
        const f = flares[i];
        f.age += dt;
        if (f.age >= f.life) { flares.splice(i, 1); continue; }
        const k = f.age / f.life;
        const s = f.size * (.35 + Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * .65);
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(k * .5);
        ctx.globalAlpha = (1 - k) ** 1.4;
        ctx.fillStyle = '#ffe2c4';
        ctx.shadowColor = '#ff8248';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * .05, -s * .05, s, 0);
        ctx.quadraticCurveTo(s * .05, s * .05, 0, s);
        ctx.quadraticCurveTo(-s * .05, s * .05, -s, 0);
        ctx.quadraticCurveTo(-s * .05, -s * .05, 0, -s);
        ctx.fill();
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.age += dt;
        if (m.age < 0) continue;
        if (m.age >= m.life) { meteors.splice(i, 1); continue; }
        const k = m.age / m.life;
        const hx = m.x + m.vx * m.age, hy = m.y + m.vy * m.age;
        const tail = m.len * Math.min(1, k * 3);
        const n = Math.hypot(m.vx, m.vy);
        const tx = hx - m.vx / n * tail, ty = hy - m.vy / n * tail;
        const alpha = Math.sin(Math.PI * k);
        const g = ctx.createLinearGradient(tx, ty, hx, hy);
        g.addColorStop(0, 'rgba(21,114,123,0)');
        g.addColorStop(.55, `rgba(255,130,72,${.45 * alpha})`);
        g.addColorStop(1, `rgba(255,240,220,${alpha})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = m.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        const h = ctx.createRadialGradient(hx, hy, 0, hx, hy, m.width * 5);
        h.addColorStop(0, `rgba(255,236,210,${alpha})`);
        h.addColorStop(1, 'rgba(255,130,72,0)');
        ctx.fillStyle = h;
        ctx.fillRect(hx - m.width * 5, hy - m.width * 5, m.width * 10, m.width * 10);
      }

      if (sparks.length || flares.length || meteors.length) frame = raf(draw);
      else { ctx.clearRect(0, 0, innerWidth, innerHeight); canvas.hidden = true; }
    };
    // Vide, la toile est retirée de l'écran : rien à mélanger au reste de la page.
    sky = {wake: () => { if (!frame) { canvas.hidden = false; last = performance.now(); frame = raf(draw); } }};
    return sky;
  };

  // Une lueur par couleur, dessinée une fois puis réutilisée pour chaque poussière.
  const glows = {};
  function glow(rgb) {
    if (glows[rgb]) return glows[rgb];
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, `rgba(${rgb},.9)`);
    grad.addColorStop(.25, `rgba(${rgb},.35)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    return glows[rgb] = c;
  }
  const warm = ['255,178,127', '255,214,176', '255,140,80'];
  const cool = '159,227,230';
  const spark = (x, y, vx, vy, size, life) => {
    if (sparks.length > 160) sparks.shift();
    sparks.push({x, y, vx, vy, size, life, age: 0,
      rgb: Math.random() < .2 ? cool : warm[Math.random() * warm.length | 0]});
  };

  if (fine.matches && !calm.matches) {
    let lx = null, ly = null, carry = 0;
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || calm.matches) return;
      if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
      const dx = e.clientX - lx, dy = e.clientY - ly;
      const dist = Math.hypot(dx, dy);
      lx = e.clientX; ly = e.clientY;
      carry += dist;
      // Une poussière tous les 14 px environ : assez pour un sillage, jamais un nuage.
      let budget = 4;
      while (carry > 14 && budget--) {
        carry -= 14;
        const t = Math.random();
        spark(e.clientX - dx * t + (Math.random() - .5) * 4, e.clientY - dy * t + (Math.random() - .5) * 4,
          (Math.random() - .5) * 18 - dx * .6, (Math.random() - .5) * 18 - dy * .6,
          .7 + Math.random() * 1.1, .45 + Math.random() * .45);
      }
      if (carry > 14) carry = 0;
      getSky()?.wake();
    }, {passive: true});
    doc.addEventListener('pointerleave', () => { lx = ly = null; });

    // Un éclat en forme d'étoile, comme celles du décor, à chaque clic.
    addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button !== 0 || calm.matches) return;
      if (!getSky()) return;
      flares.push({x: e.clientX, y: e.clientY, size: 13, life: .55, age: 0});
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * 2 * i / 9 + Math.random() * .4;
        const v = 70 + Math.random() * 90;
        spark(e.clientX, e.clientY, Math.cos(a) * v, Math.sin(a) * v, .8 + Math.random(), .5 + Math.random() * .3);
      }
      sky.wake();
    }, {passive: true});
  }

  /* ---------- 3. L'orbite de retour en haut ---------- */
  const footer = document.querySelector('footer');
  const orbit = document.createElement('button');
  orbit.className = 'orbite-haut';
  orbit.type = 'button';
  orbit.setAttribute('aria-label', EN ? 'Back to top' : 'Retour en haut');
  orbit.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="piste" cx="24" cy="24" r="20"/>' +
    '<circle class="trace" cx="24" cy="24" r="20" pathLength="100"/>' +
    '<g class="lune"><circle cx="24" cy="4" r="2.6"/></g>' +
    '<path class="fleche" d="M24 31V17M18 22.5l6-6 6 6"/></svg>';
  document.body.append(orbit);
  let footerSeen = false, lastY = scrollY, rising = false, queued = false;
  const narrow = matchMedia('(max-width: 900px)');
  const place = () => {
    queued = false;
    const max = doc.scrollHeight - innerHeight;
    const y = scrollY;
    const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (Math.abs(y - lastY) > 4) { rising = y < lastY; lastY = y; }
    orbit.style.setProperty('--p', p.toFixed(4));
    const long = max > innerHeight * .6;
    // Sur téléphone, l'orbite n'apparaît qu'en remontant, pour ne jamais masquer un lien pendant la lecture.
    const show = long && y > innerHeight * .7 && !footerSeen && (!narrow.matches || rising);
    orbit.classList.toggle('visible', show);
    orbit.inert = !show;
  };
  const queue = () => { if (!queued) { queued = true; raf(place); } };
  addEventListener('scroll', queue, {passive: true});
  addEventListener('resize', queue);
  if (footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { footerSeen = entry.isIntersecting; queue(); }).observe(footer);
  }
  orbit.addEventListener('click', () => {
    const keyboard = orbit.matches(':focus-visible');
    scrollTo({top: 0, behavior: calm.matches ? 'auto' : 'smooth'});
    if (keyboard) document.querySelector('header a, header button')?.focus({preventScroll: true});
  });
  place();

  /* ---------- 4. Deux secrets pour les curieux ---------- */
  // Dans la console, un mot pour celles et ceux qui ouvrent le capot.
  try {
    console.log(
      '%c✦ %c' + (EN ? 'Looking under the hood?' : 'Vous regardez sous le capot ?'),
      'color:#ff8248;font-size:22px', 'color:#faf6ed;font:600 15px system-ui;padding:4px 0'
    );
    console.log(
      '%c' + (EN
        ? 'Handmade with HTML, CSS, JavaScript and a few WebGL shaders. No framework, no build step.\nLet’s talk: nathandabonneville.pro@gmail.com\n\nPS: try ↑ ↑ ↓ ↓ ← → ← → B A on the page.'
        : 'Fait main en HTML, CSS, JavaScript et quelques shaders WebGL. Sans framework ni compilation.\nOn en parle : nathandabonneville.pro@gmail.com\n\nPS : essayez ↑ ↑ ↓ ↓ ← → ← → B A sur la page.'),
      'color:#c0beba;font:13px/1.6 system-ui'
    );
  } catch {}

  // ↑ ↑ ↓ ↓ ← → ← → B A : une pluie d'étoiles filantes traverse l'écran.
  const code = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let step = 0;
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, [contenteditable]')) return;
    const key = e.key.toLowerCase();
    step = key === code[step] ? step + 1 : (key === code[0] ? 1 : 0);
    if (step < code.length) return;
    step = 0;
    shower();
  });
  let toastTimer;
  function shower() {
    const toast = document.querySelector('.sillage-toast') || Object.assign(document.createElement('p'), {className: 'sillage-toast'});
    toast.setAttribute('role', 'status');
    toast.textContent = EN ? '✦ You found the meteor shower. Make a wish.' : '✦ Vous avez trouvé la pluie d’étoiles. Faites un vœu.';
    document.body.append(toast);
    raf(() => toast.classList.add('visible'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3600);
    if (calm.matches || !getSky()) return;
    const W = innerWidth, H = innerHeight;
    for (let i = 0; i < 26; i++) {
      const speed = 700 + Math.random() * 600;
      const angle = Math.PI * (.72 + Math.random() * .08);
      meteors.push({
        x: W * (.25 + Math.random() * .95), y: -40 - Math.random() * H * .35,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        len: 120 + Math.random() * 200, width: 1 + Math.random() * 1.6,
        life: 1 + Math.random() * .7, age: -Math.random() * 2.4
      });
    }
    sky.wake();
  }

  /* ---------- 5. Une lampe dans le noir sur les cartes de projets ---------- */
  if (fine.matches && !calm.matches) {
    for (const el of document.querySelectorAll('.ledger a, .pair .poster')) {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
      }, {passive: true});
    }
  }

  /* ---------- 6. L'heure qu'il est à Montpellier ---------- */
  const where = document.querySelector('.hero .location');
  if (where && window.Intl) {
    const clock = document.createElement('time');
    clock.className = 'heure';
    where.append(clock);
    const format = new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
    const update = () => {
      const now = new Date();
      const part = type => format.formatToParts(now).find(p => p.type === type)?.value || '00';
      const h = part('hour'), m = part('minute');
      clock.dateTime = h + ':' + m;
      clock.title = EN ? 'Local time in Montpellier' : 'Heure locale à Montpellier';
      clock.innerHTML = h + '<span class="sep">:</span>' + m;
      setTimeout(update, 60000 - now.getSeconds() * 1000 - now.getMilliseconds() + 30);
    };
    update();
  }

  /* ---------- 7. Tout le contenu monte doucement en entrant à l'écran ---------- */
  // Complète les apparitions déjà prévues (cartes, parcours…) : chaque bloc de texte, image ou liste
  // situé sous la ligne de flottaison monte de quelques pixels en apparaissant, par petites vagues.
  // Seuls l'opacité et le déplacement bougent : rien ne recalcule la mise en page.
  if (!calm.matches && 'IntersectionObserver' in window) {
    const scrollLinked = CSS.supports?.('animation-timeline: view()');
    const pick = 'main :is(h2,h3,h4,p,li,figure,pre,blockquote,table,details,dl,img,video,iframe,.next)';
    const skip = '.hero, header, nav, footer, dialog, .will-reveal, .ledger, .pair, .feature, .contact, .monte, [hidden]';
    const all = [...document.querySelectorAll(pick)].filter(el =>
      !el.closest(skip) && !(scrollLinked && el.matches('section h2')));
    const chosen = new Set(all);
    // On ne garde que les blocs les plus extérieurs : un paragraphe dans une liste monte avec elle.
    const blocks = all.filter(el => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (chosen.has(p)) return false;
      return true;
    });
    const fold = innerHeight * .96;
    const pending = new Set();
    const show = (el, delay = 0) => {
      pending.delete(el);
      el.style.transitionDelay = delay ? delay + 'ms' : '';
      el.classList.add('vu');
      // À la fin, l'élément redevient exactement comme avant (les transitions des enfants sont ignorées).
      let timer;
      const done = e => {
        if (e && e.target !== el) return;
        el.removeEventListener('transitionend', done);
        clearTimeout(timer);
        el.classList.remove('monte', 'vu');
        el.style.transitionDelay = '';
      };
      el.addEventListener('transitionend', done);
      timer = setTimeout(done, 1300 + delay);
    };
    const io = new IntersectionObserver(entries => {
      const entering = entries.filter(e => e.isIntersecting).map(e => e.target);
      entering.sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return ra.top - rb.top || ra.left - rb.left;
      });
      entering.forEach((el, i) => { io.unobserve(el); show(el, Math.min(i, 6) * 70); });
    }, {rootMargin: '0px 0px -7% 0px'});
    for (const el of blocks) {
      const r = el.getBoundingClientRect();
      if (r.top < fold || r.height === 0) continue;
      el.classList.add('monte');
      pending.add(el);
      io.observe(el);
    }
    // Jamais de contenu bloqué invisible : saut d'ancre, impression ou recherche dans la page.
    const flush = () => pending.forEach(el => { io.unobserve(el); show(el); });
    addEventListener('beforeprint', flush);
    addEventListener('hashchange', () => raf(() => pending.forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) { io.unobserve(el); show(el); }
    })));
  }
})();
