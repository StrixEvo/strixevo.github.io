(() => {
  'use strict';
  // Menu on phones
  const menu = document.querySelector('.menu');
  const nav = document.getElementById('nav');
  const viewer = document.querySelector('.viewer');
  const bar = document.querySelector('.bar');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('.bar')) setMenu(false); });
  bar.addEventListener('focusout', e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  // Swap the car in the garage
  const hero = document.querySelector('.hero');
  hero.querySelector('.picker').addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    hero.querySelector('.cars').classList.add('swap');
    hero.querySelectorAll('.cars > *, .infos > *').forEach(el => el.classList.toggle('on', el.dataset.kit === button.dataset.kit));
    hero.querySelectorAll('.picker button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  });

  // Strip light colour, remembered for next time
  const lights = [...document.querySelectorAll('.lights button')];
  const setLights = name => {
    if (!lights.some(b => b.dataset.lights === name)) return;
    document.documentElement.dataset.lights = name;
    lights.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lights === name)));
  };
  lights.forEach(b => b.addEventListener('click', () => {
    setLights(b.dataset.lights);
    try { localStorage.setItem('lights', b.dataset.lights); } catch { /* private mode */ }
  }));
  try { setLights(localStorage.getItem('lights')); } catch { /* private mode */ }

  // Dash wall: swap the big screen
  const screen = document.querySelector('.screen img');
  const chips = [...document.querySelectorAll('.chips a')];
  chips.forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    screen.src = a.href;
    screen.alt = a.dataset.alt;
    chips.forEach(c => { if (c === a) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
  }));

  // Pages. Each category is a page of its own with its own link, such as #mud-fest
  const main = document.getElementById('main');
  const shutter = document.querySelector('.shutter');
  const views = [...document.querySelectorAll('.view')];
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const homeTitle = document.title;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const viewFor = hash => views.find(v => '#' + v.id === hash) || null;
  let current = null;   // the open page, or null for the garage
  const kept = new Map(); // where the garage and the games wall were scrolled to
  const games = new Set([...document.querySelectorAll('.hub a')].map(a => a.hash.slice(1)));
  let turn = 0;         // the newest change wins if someone taps quickly
  history.scrollRestoration = 'manual';

  function show(view, hash) {
    const from = current;
    kept.set(from, scrollY);
    current = view || null;
    document.querySelector('.cars').classList.remove('swap'); // no fade when coming back
    const opening = view && view.querySelector('.scene > img');
    if (opening) { opening.fetchPriority = 'high'; opening.loading = 'eager'; } // the first thing seen, so don't wait
    main.classList.toggle('in', !!view);
    views.forEach(v => v.classList.toggle('on', v === view));
    document.title = view ? view.querySelector('h2').textContent + ' | Strix' : homeTitle;
    const area = !view ? '' : games.has(view.id) ? 'games' : view.id === 'games' || view.id === 'setup' ? view.id : 'projects';
    links.forEach(a => {
      if (a.hash === '#' + area) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    document.documentElement.style.scrollBehavior = 'auto';
    // Going back to a wall of tiles returns to the tile you came from
    const wall = !view ? document.querySelector('main > .bays') : view.id === 'games' && from && games.has(from.id) ? view : null;
    if (from !== view && wall && hash !== '#top') {
      const tile = wall.querySelector(`a[href="#${from.id}"]`) || (!view && wall.querySelector('a[href="#games"]'));
      const y = kept.get(view || null);
      if (y) scrollTo(0, y); else tile.scrollIntoView({ block: 'center' });
      tile.focus({ preventScroll: true });
    } else if (view || from) {
      scrollTo(0, 0);
      if (view && from !== view) view.querySelector('h2').focus({ preventScroll: true });
    }
    document.documentElement.style.scrollBehavior = '';
    progress();
  }

  // The tapped tile's picture grows until it fills the screen
  async function grow(tile, view) {
    const picture = tile.querySelector('img');
    const box = picture.getBoundingClientRect();
    const copy = picture.cloneNode();
    copy.removeAttribute('loading');
    copy.className = 'grow';
    const top = bar.getBoundingClientRect().bottom;
    const place = (x, y, w, h) => Object.assign(copy.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    place(box.left, box.top, box.width, box.height);
    document.body.append(copy);
    const next = view.querySelector('.scene > img');
    if (next) { next.loading = 'eager'; copy.style.objectPosition = next.style.objectPosition; }
    copy.getBoundingClientRect();
    place(0, top, document.documentElement.clientWidth, innerHeight - top);
    copy.style.borderRadius = '0';
    await wait(660);
    return copy;
  }

  async function go(hash, tile) {
    const view = viewFor(hash);
    if (!view && !['', '#top', '#projects'].includes(hash)) return;
    if (!view && !current) return;       // moving about in the garage itself
    if (view === current) return;
    const mine = ++turn;
    if (still.matches) return show(view, hash);
    if (tile) {
      const copy = await grow(tile, view);
      if (mine === turn) show(view, hash);
      copy.style.transition = 'opacity 0.35s';
      copy.style.opacity = '0';
      await wait(360);
      copy.remove();
      return;
    }
    shutter.classList.add('shut');
    await wait(400);
    if (mine !== turn) return;
    show(view, hash);
    await wait(60);
    shutter.classList.remove('shut');
  }

  let tapped = null;
  main.addEventListener('click', e => {
    const a = e.target.closest('a.led');
    if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) tapped = a;
  });
  addEventListener('hashchange', () => {
    if (viewer.open) viewer.close();
    const tile = tapped && tapped.hash === location.hash ? tapped : null;
    tapped = null;
    go(location.hash, tile);
  });

  // The strip under the header shows how far down the page you are
  let queued = false;
  function progress() {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    bar.style.setProperty('--far', Math.max(0.04, p).toFixed(3));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(progress); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);

  show(viewFor(location.hash), location.hash); // a shared link opens straight on its page

  // Picture viewer. Without it, pictures open as plain links.
  if (typeof viewer.showModal !== 'function') return;
  const all = [...document.querySelectorAll('.zoom')];
  let shots = all;
  const big = viewer.querySelector('img');
  const words = viewer.querySelector('p');
  let at = 0;
  big.onload = big.onerror = () => { big.style.visibility = ''; };
  function showPicture(i) {
    at = (i + shots.length) % shots.length;
    const a = shots[at];
    if (big.src !== a.href) big.style.visibility = 'hidden'; // no old picture under a new caption
    big.src = a.href;
    big.alt = a.querySelector('img').alt;
    words.textContent = `${a.parentElement.querySelector('figcaption').textContent}: ${big.alt}`;
  }
  all.forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    shots = [...a.closest('.view').querySelectorAll('.zoom')];
    showPicture(shots.indexOf(a));
    viewer.showModal();
  }));
  viewer.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (step) showPicture(at + Number(step.dataset.step));
    else if (e.target.closest('[data-close]') || e.target === viewer) viewer.close();
    else if (e.target === big && big.naturalWidth) {
      // The dark space around a picture closes the viewer, the picture itself doesn't
      const r = big.getBoundingClientRect();
      const s = Math.min(r.width / big.naturalWidth, r.height / big.naturalHeight);
      if (Math.abs(e.clientX - r.left - r.width / 2) > big.naturalWidth * s / 2 ||
          Math.abs(e.clientY - r.top - r.height / 2) > big.naturalHeight * s / 2) viewer.close();
    }
  });
  addEventListener('keydown', e => {
    if (!viewer.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') showPicture(at - 1);
    if (e.key === 'ArrowRight') showPicture(at + 1);
  });
  viewer.addEventListener('close', () => {
    big.removeAttribute('src');
    shots[at].focus({ preventScroll: false });
  });
})();
