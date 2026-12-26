(() => {
  const root = document.documentElement;
  const body = document.body;
  const themeToggle = document.querySelector('.theme-toggle');
  const pdfBtn = document.querySelector('.pdf-btn');
  const presentBtn = document.querySelector('.present-btn');
  const exitPresentBtn = document.querySelector('.exit-present');
  const progress = document.querySelector('.reading-progress span');
  const topButton = document.querySelector('.back-top');
  const yearEl = document.querySelector('[data-year]');

  // Footer copyright year
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Contact email obfuscation decoder
  document.querySelectorAll('[data-email-code]').forEach((el) => {
    const address = el.dataset.emailCode.split(',').map((code) => String.fromCharCode(Number(code) ^ 13)).join('');
    el.href = 'mailto:' + address;
    el.setAttribute('aria-label', 'Email Muhsin at ' + address);
  });

  // ── Theme management ──
  function setTheme(theme, persist = false) {
    root.dataset.theme = theme;
    themeToggle?.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme');
    if (persist) localStorage.setItem('notebook-theme', theme);
  }
  setTheme(root.dataset.theme || 'light');
  themeToggle?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    if (!localStorage.getItem('notebook-theme')) setTheme(event.matches ? 'dark' : 'light');
  });

  // ── Native PDF Export & Presentation Mode ──
  pdfBtn?.addEventListener('click', () => window.print());

  function togglePresent(force) {
    const isNow = body.classList.toggle('is-presenting', force);
    presentBtn?.setAttribute('aria-pressed', String(isNow));
  }

  presentBtn?.addEventListener('click', () => togglePresent());
  exitPresentBtn?.addEventListener('click', () => togglePresent(false));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && body.classList.contains('is-presenting')) {
      togglePresent(false);
    } else if (e.shiftKey && (e.key === 'P' || e.key === 'p') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) {
      e.preventDefault();
      togglePresent();
    }
  });

  // ── Reading progress & back-to-top ──
  let scrollTicking = false;
  function updateScrollUI() {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    topButton?.classList.toggle('is-visible', scrollY > 600);
    scrollTicking = false;
  }

  addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(updateScrollUI);
      scrollTicking = true;
    }
  }, { passive: true });
  updateScrollUI();

  topButton?.addEventListener('click', () => scrollTo({
    top: 0,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  }));

  // ── Code block copy buttons ──
  document.querySelectorAll('pre').forEach((pre) => {
    const code = pre.querySelector('code');
    if (!code) return;
    const button = document.createElement('button');
    button.className = 'copy-code';
    button.type = 'button';
    button.textContent = 'Copy';
    button.setAttribute('aria-label', 'Copy code to clipboard');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.innerText);
        button.textContent = 'Copied';
        setTimeout(() => { button.textContent = 'Copy'; }, 1400);
      } catch {
        button.textContent = 'Select code to copy';
      }
    });
    pre.append(button);
  });

  // ── Prose image lightbox ──
  document.querySelectorAll('.prose img').forEach((img) => {
    if (img.closest('a')) return;
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Open image: ' + (img.alt || 'image'));
    const open = () => {
      const dialog = document.createElement('dialog');
      dialog.className = 'image-lightbox';
      const enlarged = new Image();
      enlarged.src = img.currentSrc || img.src;
      enlarged.alt = img.alt;
      const caption = document.createElement('p');
      caption.textContent = img.alt || '';
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = 'Close';
      close.setAttribute('aria-label', 'Close image preview');
      close.addEventListener('click', () => dialog.close());
      dialog.append(close, enlarged, caption);
      dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
      dialog.addEventListener('close', () => { dialog.remove(); img.focus(); });
      document.body.append(dialog);
      dialog.showModal();
      close.focus();
    };
    img.addEventListener('click', open);
    img.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
  });

  // ── Link prefetching ──
  const lowData = navigator.connection?.saveData || matchMedia('(prefers-reduced-data: reduce)').matches;
  if (!lowData && 'IntersectionObserver' in window) {
    const seen = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const link = entry.target;
        observer.unobserve(link);
        if (!seen.has(link.href)) {
          seen.add(link.href);
          const prefetch = document.createElement('link');
          prefetch.rel = 'prefetch';
          prefetch.href = link.href;
          document.head.append(prefetch);
        }
      }
    }, { rootMargin: '0px' });
    document.querySelectorAll('a[href]').forEach((link) => {
      if (link.origin === location.origin && !link.hash && !link.hasAttribute('download')) {
        link.addEventListener('pointerenter', () => observer.observe(link), { once: true, passive: true });
        link.addEventListener('focus', () => observer.observe(link), { once: true });
      }
    });
  }

  // ── Neuron interactivity: ambient drift + action potential ──
  const neuronFig = document.getElementById('neuron-figure');
  const apImpulse = document.getElementById('ap-impulse');
  const mvLabel   = document.getElementById('neuron-mv');
  const driftGroups = neuronFig ? [...neuronFig.querySelectorAll('.neuron-drift')] : [];
  const noMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (neuronFig && !noMotion && driftGroups.length) {
    let tx = [0, 0, 0], ty = [0, 0, 0], cx = [0, 0, 0], cy = [0, 0, 0];
    let rafId = null, idle = false, apCooldown = false;
    const DRIFT = [1, .6, 1.4]; // per-group drift multipliers

    function lerp(a, b, t) { return a + (b - a) * t; }

    function tick() {
      let settled = true;
      driftGroups.forEach((g, i) => {
        cx[i] = lerp(cx[i], tx[i], .08);
        cy[i] = lerp(cy[i], ty[i], .08);
        if (Math.abs(cx[i] - tx[i]) > .05 || Math.abs(cy[i] - ty[i]) > .05) settled = false;
        g.style.transform = `translate(${cx[i].toFixed(2)}px,${cy[i].toFixed(2)}px)`;
      });
      rafId = settled && idle ? null : requestAnimationFrame(tick);
    }

    function fireAP() {
      if (apCooldown || !apImpulse) return;
      apCooldown = true;
      apImpulse.classList.remove('is-active');
      void apImpulse.offsetWidth; // reflow to restart animation
      apImpulse.classList.add('is-active');
      if (mvLabel) { mvLabel.textContent = '+30 mV'; mvLabel.classList.add('is-firing'); }
      setTimeout(() => {
        apImpulse.classList.remove('is-active');
        if (mvLabel) { mvLabel.textContent = '−70 mV'; mvLabel.classList.remove('is-firing'); }
        setTimeout(() => { apCooldown = false; }, 600);
      }, 950);
    }

    neuronFig.addEventListener('pointermove', (e) => {
      const r = neuronFig.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width  - .5) * 2;
      const ny = ((e.clientY - r.top)  / r.height - .5) * 2;
      DRIFT.forEach((d, i) => { tx[i] = nx * 3 * d; ty[i] = ny * 2 * d; });
      idle = false;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }, { passive: true });

    neuronFig.addEventListener('pointerleave', () => {
      DRIFT.forEach((_, i) => { tx[i] = 0; ty[i] = 0; });
      idle = true;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }, { passive: true });

    neuronFig.addEventListener('pointerenter', fireAP, { passive: true });
    neuronFig.addEventListener('click', fireAP);
  }
})();

// ── Gallery media lightbox ──
(() => {
  function openGalleryLightbox(items, startIndex) {
    let index = startIndex;
    const dialog = document.createElement('dialog');
    dialog.className = 'gallery-lightbox';

    const stage = document.createElement('div');
    stage.className = 'gallery-lightbox-stage';

    const bar = document.createElement('div');
    bar.className = 'gallery-lightbox-bar';
    const caption = document.createElement('p');
    caption.className = 'gallery-lightbox-caption';

    const actions = document.createElement('div');
    actions.className = 'gallery-lightbox-actions';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.textContent = '← Prev';
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.textContent = 'Next →';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close';
    actions.append(prevBtn, nextBtn, closeBtn);
    bar.append(caption, actions);
    dialog.append(stage, bar);

    function show(i) {
      index = (i + items.length) % items.length;
      const item = items[index];
      stage.innerHTML = '';
      if (item.dataset.mediaType === 'video') {
        const video = document.createElement('video');
        video.src = item.dataset.mediaSrc;
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        stage.append(video);
      } else {
        const img = document.createElement('img');
        img.src = item.dataset.mediaSrc;
        img.alt = item.dataset.mediaLabel || '';
        stage.append(img);
      }
      caption.textContent = `${item.dataset.mediaLabel || ''} (${index + 1} / ${items.length})`;
      prevBtn.disabled = items.length < 2;
      nextBtn.disabled = items.length < 2;
    }

    function onKey(e) {
      if (e.key === 'ArrowLeft') show(index - 1);
      else if (e.key === 'ArrowRight') show(index + 1);
    }

    prevBtn.addEventListener('click', () => show(index - 1));
    nextBtn.addEventListener('click', () => show(index + 1));
    closeBtn.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', onKey);
    dialog.addEventListener('close', () => dialog.remove());

    document.body.append(dialog);
    show(index);
    dialog.showModal();
    closeBtn.focus();
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.gallery-image-trigger, .gallery-expand-btn');
    if (!trigger) return;
    const item = trigger.closest('.gallery-media-item');
    const grid = trigger.closest('[data-gallery-grid]');
    if (!item || !grid) return;
    const items = [...grid.querySelectorAll('.gallery-media-item')];
    const index = items.indexOf(item);
    if (index >= 0) openGalleryLightbox(items, index);
  });
})();

// ── Resource type filter ──
(() => {
  const buttons = [...document.querySelectorAll('.resource-filter')];
  const items = [...document.querySelectorAll('.resource-item')];
  const empty = document.getElementById('resource-empty-filter');
  if (!buttons.length || !items.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      buttons.forEach((b) => b.classList.toggle('is-active', b === btn));
      let visibleCount = 0;
      items.forEach((item) => {
        const show = filter === 'all' || item.dataset.resourceGroup === filter;
        item.hidden = !show;
        if (show) visibleCount++;
      });
      if (empty) empty.hidden = visibleCount > 0;
    });
  });
})();

// ── EN / DE language toggle ──
(() => {
  const toggle = document.querySelector('.lang-toggle');
  const label = toggle?.querySelector('.lang-label');
  if (!toggle) return;

  const STORAGE_KEY = 'notebook-lang';
  const originalTexts = new WeakMap();

  // Exact text translations (English → German)
  const DE = {
    // Nav
    'Projects': 'Projekte',
    'Writing': 'Texte',
    'Gallery': 'Galerie',
    'Resources': 'Ressourcen',
    'About': 'Über mich',
    'Skip to content': 'Zum Inhalt springen',

    // Header controls
    'Present': 'Präsentieren',
    'Theme': 'Design',
    'Exit': 'Beenden',

    // Footer
    "Muhsin's notebook": 'Muhsins Notizbuch',
    'Contact': 'Kontakt',

    // Homepage
    'FIELD NOTES': 'FELDNOTIZEN',
    'A notebook for': 'Ein Notizbuch zum',
    'figuring things out.': 'Dinge-Verstehen.',
    'I’m Muhsin, an Artificial Intelligence student in Austria. I learn by building things and following questions into neuroscience, mathematics, and the ways minds and machines learn.':
      'Ich bin Muhsin, Student der Künstlichen Intelligenz in Österreich. Ich lerne durch Bauen und durch Fragen in Neurowissenschaften, Mathematik und dazu, wie Geist und Maschine lernen.',
    'still a lot to learn ↗': 'noch viel zu lernen ↗',
    'MARGINALIA — INTELLECTUAL FIELD INDEX': 'MARGINALIEN — GEISTIGES REGISTER',
    'IN PROGRESS': 'IN ARBEIT',
    'Currently working on': 'Aktuell in Arbeit',
    'ON MY MIND': 'IM KOPF',
    'Currently reading / hyperfixating': 'Aktuell am Lesen / Hyperfokus',
    'HYPERFIXATION': 'HYPERFOKUS',
    'Neural and custom libraries': 'Neuronale & eigene Bibliotheken',
    'Building neural network and custom libraries in C and Fortran.':
      'Aufbau neuronaler Netze und eigener Bibliotheken in C und Fortran.',
    'READING': 'LEKTÜRE',
    'LATEST PAGES': 'NEUESTE SEITEN',
    'Recent writing': 'Neueste Texte',
    'All writing': 'Alle Texte',
    'PROJECT': 'PROJEKT',
    'ESSAY': 'ESSAY',
    'JOURNAL': 'TAGEBUCH',
    'NOTE': 'NOTIZ',
    'CONTACT': 'KONTAKT',
    'Want to get in touch?': 'Möchtest du Kontakt aufnehmen?',
    'Email me': 'Schreib mir',

    // Projects page
    'BUILT, TESTED, STILL LEARNING': 'GEBAUT, GETESTET, NOCH AM LERNEN',
    'COMPLETED': 'ABGESCHLOSSEN',
    'Finished projects': 'Abgeschlossene Projekte',
    'ONGOING & EXPERIMENTAL': 'LAUFEND & EXPERIMENTELL',
    'Work in progress': 'In Arbeit',
    'VIBECODED': 'VIBECODED',
    'Vibecoded web apps': 'Vibecoded Web-Apps',
    'ARCHIVED': 'ARCHIVIERT',
    'Older work': 'Ältere Arbeiten',
    'COMPLETE': 'FERTIG',
    'ONGOING': 'LAUFEND',

    // Writing page & shelves
    'Everything written lives here in four clear shelves—no overlapping folders.':
      'Alles Geschriebene liegt hier in vier klaren Regalen – ohne überschneidende Ordner.',
    'Essays': 'Essays',
    'Long-form reflections, guides, and finished pieces.':
      'Längere Reflexionen, Anleitungen und abgeschlossene Texte.',
    'Reading': 'Lektüre',
    'Notes tied to books, papers, and articles.':
      'Notizen zu Büchern, Papern und Artikeln.',
    'Notes': 'Notizen',
    'Short thoughts, poems, and loose scribbles.':
      'Kurze Gedanken, Gedichte und lose Skizzen.',
    'Journal': 'Tagebuch',
    'Dated daily logs from the notebook.':
      'Datierte Tageseinträge aus dem Notizbuch.',
    'CHRONOLOGICAL': 'CHRONOLOGISCH',
    'Browse the archive': 'Archiv durchsuchen',
    'LATEST': 'AKTUELL',
    'EMPTY': 'LEER',
    'Nothing here yet.': 'Hier ist noch nichts.',
    'Archive': 'Archiv',
    'Older essays, reading notes, notes, and journal entries kept for reference.':
      'Ältere Essays, Lektürenotizen, Notizen und Tagebucheinträge zum Nachlesen.',
    'Dated daily logs, one page per day.': 'Datierte Tageseinträge, eine Seite pro Tag.',
    'No published journal entries yet.': 'Noch keine veröffentlichten Tagebucheinträge.',
    '← Writing': '← Texte',
    '← Projects': '← Projekte',
    '← Essays': '← Essays',
    '← Reading': '← Lektüre',
    '← Notes': '← Notizen',
    '← Journal': '← Tagebuch',
    '← Gallery': '← Galerie',

    // Gallery
    'Photos and videos, organized into folders.': 'Fotos und Videos, geordnet in Ordnern.',
    'Nothing in the gallery yet.': 'Noch nichts in der Galerie.',
    'Folders of photos and videos will appear here once added.':
      'Ordner mit Fotos und Videos erscheinen hier, sobald sie hinzugefügt wurden.',
    'EMPTY FOLDER': 'LEERER ORDNER',
    'No photos or videos in this folder yet.': 'In diesem Ordner sind noch keine Fotos oder Videos.',
    'Empty folder': 'Leerer Ordner',

    // Resources
    'YouTube videos, books, papers, and other links worth sharing.':
      'YouTube-Videos, Bücher, Paper und andere Links zum Teilen.',
    'All': 'Alle',
    'Videos': 'Videos',
    'Books': 'Bücher',
    'Papers': 'Paper',
    'Articles': 'Artikel',
    'Other': 'Sonstiges',
    'Nothing in this category yet.': 'In dieser Kategorie gibt es noch nichts.',
    'No resources shared yet.': 'Noch keine Ressourcen geteilt.',
    'Videos, books, papers, and other links will appear here once added.':
      'Videos, Bücher, Paper und andere Links erscheinen hier, sobald sie hinzugefügt wurden.',
    'Read my notes →': 'Meine Notizen lesen →',

    // About page paragraphs
    "My interests lie at the intersection of Artificial Intelligence, cognitive science, neuroscience, psychiatry, and philosophy. I'm fascinated by intelligence in both artificial and biological systems: how information is represented, how learning takes place, how decisions emerge, and how complex behaviour develops from seemingly simple mechanisms.":
      'Meine Interessen liegen an der Schnittstelle von Künstlicher Intelligenz, Kognitionswissenschaft, Neurowissenschaften, Psychiatrie und Philosophie. Mich fasziniert Intelligenz sowohl in künstlichen als auch in biologischen Systemen: wie Informationen repräsentiert werden, wie Lernen stattfindet, wie Entscheidungen entstehen und wie komplexes Verhalten aus scheinbar einfachen Mechanismen hervorgeht.',
    "Artificial Intelligence is more than just a technical field to me. I'm interested in understanding the principles behind intelligent systems, from neural networks and representation learning to large language models, reinforcement learning, and computational approaches to cognition. I enjoy building and experimenting with these systems, but I'm equally interested in the theoretical questions they raise: What does it mean for a system to learn, reason, understand, or possess intelligence? And how far can computational models take us in explaining these processes?":
      'Künstliche Intelligenz ist für mich mehr als ein technisches Fachgebiet. Ich möchte die Prinzipien hinter intelligenten Systemen verstehen – von neuronalen Netzen und Representation Learning über Large Language Models und Reinforcement Learning bis hin zu rechnergestützten Ansätzen der Kognition. Ich baue und experimentiere gerne mit diesen Systemen, interessiere mich aber genauso für die theoretischen Fragen, die sie aufwerfen: Was bedeutet es für ein System zu lernen, zu schließen, zu verstehen oder Intelligenz zu besitzen? Und wie weit tragen uns rechnerische Modelle bei der Erklärung dieser Prozesse?',
    "This naturally extends into my interest in computational psychiatry and neuroscience. I'm particularly interested in how mathematical and computational models can help us investigate cognition, perception, learning, decision-making, and behaviour. I want to understand how these models relate to the underlying mechanisms of the brain, what they can reveal about mental processes, and where their explanatory power reaches its limits.":
      'Das führt mich direkt zu meinem Interesse an Computational Psychiatry und Neurowissenschaften. Besonders interessiert mich, wie mathematische und rechnergestützte Modelle helfen können, Kognition, Wahrnehmung, Lernen, Entscheidungsfindung und Verhalten zu untersuchen. Ich möchte verstehen, wie diese Modelle mit den zugrunde liegenden Mechanismen des Gehirns zusammenhängen, was sie über mentale Prozesse zeigen können und wo ihre Erklärungskraft an Grenzen stößt.',
    "Philosophy provides another dimension to these interests. I'm drawn to questions about consciousness, subjective experience, suffering, free will, and the limits of scientific knowledge. I enjoy exploring the space between what we can observe, what we can model, what we can explain, and what remains uncertain. I'm still developing my understanding of these subjects, and I'd rather engage with difficult questions than settle for explanations that sound convincing but leave the underlying problems untouched.":
      'Die Philosophie eröffnet eine weitere Dimension dieser Interessen. Mich ziehen Fragen zu Bewusstsein, subjektiver Erfahrung, Leid, freiem Willen und den Grenzen wissenschaftlicher Erkenntnis an. Ich erkunde gerne den Raum zwischen dem, was wir beobachten, modellieren und erklären können, und dem, was ungewiss bleibt. Mein Verständnis dieser Themen entwickelt sich noch, und ich setze mich lieber mit schwierigen Fragen auseinander, als mich mit Erklärungen zufriedenzugeben, die zwar überzeugend klingen, die eigentlichen Probleme aber ungelöst lassen.',
    "I study Artificial Intelligence at FH Hagenberg, where I develop the mathematical, computational, and engineering foundations to explore these questions. Most of my technical learning extends beyond the classroom. I work on AI projects, implement neural networks from scratch, experiment with language models, explore machine learning architectures, and investigate how different computational methods work in practice. Much of my knowledge is self-taught, shaped by curiosity, experimentation, reading, and building things.":
      'Ich studiere Künstliche Intelligenz an der FH Hagenberg und erarbeite mir dort die mathematischen, rechnerischen und ingenieurwissenschaftlichen Grundlagen für diese Fragen. Der Großteil meines technischen Lernens geht über den Unterricht hinaus: Ich arbeite an KI-Projekten, implementiere neuronale Netze von Grund auf, experimentiere mit Sprachmodellen, erforsche Machine-Learning-Architekturen und untersuche, wie verschiedene Methoden in der Praxis funktionieren. Vieles habe ich mir selbst beigebracht – durch Neugier, Ausprobieren, Lesen und Bauen.',
    "This notebook is where I bring these interests together: my AI projects, technical experiments, research interests, philosophical reflections, reading, and the questions I'm still trying to make sense of. It's an evolving record of my attempt to understand intelligence, both artificial and human.":
      'In diesem Notizbuch bringe ich diese Interessen zusammen: meine KI-Projekte, technischen Experimente, Forschungsinteressen, philosophischen Überlegungen, meine Lektüre und die Fragen, die ich noch zu ordnen versuche. Es ist eine fortlaufende Aufzeichnung meines Versuchs, Intelligenz – künstliche wie menschliche – zu verstehen.',
    'Movies, series & games': 'Filme, Serien & Spiele',
    'Series': 'Serien',
    'Games': 'Spiele',
    'Watching:': 'Schaue gerade:',

    // Common empty fallback
    'Musi is too lazy to fix/update this section.':
      'Musi war zu faul, diesen Bereich zu aktualisieren.'
  };

  function collectTextTargets() {
    const targets = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest('script, style, code, pre, .lang-toggle, .katex')) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) targets.push(node);
    return targets;
  }

  function applyLanguage(lang, persist = false) {
    document.documentElement.lang = lang;
    if (label) label.textContent = lang === 'de' ? 'EN' : 'DE';
    toggle.setAttribute('aria-label', lang === 'de' ? 'Switch language to English' : 'Sprache auf Deutsch wechseln');
    toggle.setAttribute('aria-pressed', String(lang === 'de'));

    // Translate plain text nodes with exact matches
    for (const node of collectTextTargets()) {
      if (!originalTexts.has(node)) originalTexts.set(node, node.nodeValue);
      const raw = originalTexts.get(node);
      const trimmed = raw.trim();
      if (lang === 'de' && DE[trimmed]) {
        const leading = raw.match(/^\s*/)[0];
        const trailing = raw.match(/\s*$/)[0];
        node.nodeValue = leading + DE[trimmed] + trailing;
      } else {
        node.nodeValue = raw;
      }
    }

    // Also translate paragraphs containing inline <strong> tags on the About page
    document.querySelectorAll('.prose p').forEach((p) => {
      if (!originalTexts.has(p)) originalTexts.set(p, p.innerHTML);
      const normalized = p.textContent.replace(/\s+/g, ' ').trim();
      if (lang === 'de' && DE[normalized]) {
        p.textContent = DE[normalized];
      } else if (lang === 'en') {
        p.innerHTML = originalTexts.get(p);
      }
    });

    if (persist) localStorage.setItem(STORAGE_KEY, lang);
  }

  toggle.addEventListener('click', () => {
    const next = (localStorage.getItem(STORAGE_KEY) || 'en') === 'de' ? 'en' : 'de';
    applyLanguage(next, true);
  });

  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'de') applyLanguage('de');
})();
