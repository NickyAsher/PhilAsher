import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import './styles.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';
import projects from './projects.json';
import { createLightbox } from './lightbox.js';
import { srcset, bestSrc, CATEGORY_LABEL } from './images.js';

gsap.registerPlugin(ScrollTrigger, Flip);

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

$('.year').textContent = new Date().getFullYear();

/* ==========================================================================
   Build DOM from the project list
   ========================================================================== */
const pad = (n) => String(n).padStart(3, '0');
const bySlug = Object.fromEntries(projects.map((p, i) => [p.slug, { ...p, index: i }]));

// Featured horizontal cards
const track = $('.work__track');
const featured = track.dataset.featured.split(',').map((s) => bySlug[s]);
track.innerHTML =
  featured
    .map((p, i) => {
      const portrait = p.height > p.width;
      return `
      <button class="card ${portrait ? 'card--portrait' : 'card--landscape'}" type="button" data-index="${p.index}" data-cursor="View" aria-label="View ${p.title}">
        <span class="card__media">
          <img src="${bestSrc(p, 1280)}" srcset="${srcset(p)}" sizes="(max-width: 900px) 82vw, 60vw"
               alt="${p.title}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async" />
        </span>
        <span class="card__corner" aria-hidden="true"></span>
        <span class="card__meta">
          <span class="card__num mono">Proj. ${pad(i + 1)} · ${CATEGORY_LABEL[p.category]}</span>
          <span class="card__title">${p.title}</span>
          <span class="card__note">${p.note}</span>
        </span>
      </button>`;
    })
    .join('') +
  `<a class="card card--end" href="#gallery" data-cursor="Open">
     <span class="mono" style="color:var(--pencil)">${projects.length} jobs on file</span>
     <strong>See the full<br/>job file →</strong>
   </a>`;

// Gallery tiles
const masonry = $('.masonry');
masonry.innerHTML = projects
  .map(
    (p, i) => `
    <li class="tile" data-category="${p.category}">
      <button class="tile__btn" type="button" data-index="${i}" data-cursor="View" aria-label="View ${p.title}">
        <img src="${bestSrc(p, 640)}" srcset="${srcset(p)}" sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
             alt="${p.title}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async"
             style="background-image:url(${p.placeholder})" />
        <span class="tile__info">
          <span class="tile__title">${p.title}</span>
          <span class="tile__cat mono">${CATEGORY_LABEL[p.category]}</span>
        </span>
      </button>
    </li>`
  )
  .join('');

// Filter counts
$$('.filter').forEach((btn) => {
  const f = btn.dataset.filter;
  btn.querySelector('sup').textContent = f === 'all' ? projects.length : projects.filter((p) => p.category === f).length;
});

// Marquee: duplicate content so it can travel
const batten = $('.batten__track');
batten.innerHTML = batten.innerHTML.repeat(4);

// Brick wall
const bricksEl = $('.bricks');
const COURSES = window.innerWidth < 600 ? 14 : 18;
const PER_ROW = 4;
const BRICK_COLOURS = ['#9c4a32', '#a8573b', '#8d4030', '#b0603f', '#7f3a2b', '#a24f36', '#94503a', '#b46a4a'];
const courses = [];
for (let r = 0; r < COURSES; r++) {
  const row = [];
  const offset = r % 2 ? -0.5 : 0;
  const count = r % 2 ? PER_ROW + 1 : PER_ROW;
  for (let c = 0; c < count; c++) {
    const b = document.createElement('span');
    b.className = 'brick';
    const left = Math.max(0, (c + offset) / PER_ROW) * 100;
    const right = Math.min(1, (c + offset + 1) / PER_ROW) * 100;
    Object.assign(b.style, {
      left: `calc(${left}% + 2px)`,
      width: `calc(${right - left}% - 4px)`,
      top: `calc(${(r / COURSES) * 100}% + 2px)`,
      height: `calc(${100 / COURSES}% - 4px)`,
    });
    b.style.setProperty('--c', BRICK_COLOURS[(r * 7 + c * 3 + (r * c) % 5) % BRICK_COLOURS.length]);
    bricksEl.appendChild(b);
    row.push(b);
  }
  courses.push(row);
}
bricksEl.style.background = '#cdbca3'; // mortar while the wall is up

/* ==========================================================================
   Lightbox
   ========================================================================== */
let lenis = null;
const lightbox = createLightbox($('.lightbox'), projects, {
  onOpen: () => lenis?.stop(),
  onClose: () => lenis?.start(),
});

track.addEventListener('click', (e) => {
  const card = e.target.closest('.card[data-index]');
  if (card) lightbox.open(Number(card.dataset.index), featured.map((p) => p.index));
});
masonry.addEventListener('click', (e) => {
  const btn = e.target.closest('.tile__btn');
  if (!btn) return;
  const visible = $$('.tile:not([hidden]) .tile__btn').map((b) => Number(b.dataset.index));
  lightbox.open(Number(btn.dataset.index), visible);
});

/* ==========================================================================
   Copy email + toast
   ========================================================================== */
const toast = Object.assign(document.createElement('div'), { className: 'toast', role: 'status' });
document.body.appendChild(toast);
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
}
$('.copy-email').addEventListener('click', async (e) => {
  try {
    await navigator.clipboard.writeText(e.currentTarget.dataset.email);
    showToast('Email copied');
  } catch {
    showToast(e.currentTarget.dataset.email);
  }
});

/* ==========================================================================
   Gallery filters (GSAP Flip)
   ========================================================================== */
const tiles = $$('.tile');
$$('.filter').forEach((btn) =>
  btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    $$('.filter').forEach((b) => {
      b.classList.toggle('is-active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
    const state = Flip.getState(tiles);
    tiles.forEach((t) => (t.hidden = !(f === 'all' || t.dataset.category === f)));
    if (reduced) return ScrollTrigger.refresh();
    Flip.from(state, {
      duration: 0.7,
      ease: 'power3.inOut',
      stagger: 0.015,
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.9, duration: 0.4 }),
      onComplete: () => ScrollTrigger.refresh(),
    });
  })
);

/* ==========================================================================
   Reduced motion: stop here, with everything visible and native scrolling.
   ========================================================================== */
if (reduced) {
  document.body.classList.remove('is-loading');
  $('.loader')?.remove();
  bricksEl.remove();
  $('.dt__pins-block').style.opacity = 0;
  initNavState();
} else {
  initMotion();
}

/* ==========================================================================
   Motion
   ========================================================================== */
function initMotion() {
  // Smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
  if (import.meta.env.DEV) window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();

  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    })
  );

  initNavState();
  initCursor();
  initMagnetic();
  initRuler();

  // Prepare the hero drawing for its "ink" intro
  const inkPaths = $$('.drawing .ink > *, .drawing .dims > :not(.dims__cons)');
  inkPaths.forEach((p) => {
    const len = p.getTotalLength();
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
  });
  gsap.set('.drawing .dims__cons, .drawing .dims__text', { opacity: 0 });
  gsap.set('.hero__title .word', { yPercent: 110 });
  gsap.set('.hero__lede, .hero__scroll, .hero__meta, .nav', { opacity: 0 });

  // ── Loader → intro
  const num = $('.loader__num');
  const counter = { v: 0 };
  const intro = gsap.timeline({ paused: true });
  intro
    .to('.loader__tape', { scaleX: 1, duration: 1.4, ease: 'power3.inOut' }, 0)
    .to(counter, { v: 1000, duration: 1.4, ease: 'power3.inOut', onUpdate: () => (num.textContent = Math.round(counter.v)) }, 0)
    .to('.loader__inner', { opacity: 0, y: -20, duration: 0.4 }, '+=0.15')
    .to('.loader', { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, '<0.1')
    .add(() => {
      $('.loader').remove();
      document.body.classList.remove('is-loading');
    })
    .to('.hero__title .word', { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.06 }, '-=0.45')
    .to(inkPaths, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: 0.07 }, '<0.1')
    .to('.drawing .dims__cons, .drawing .dims__text', { opacity: 1, duration: 0.8, stagger: 0.1 }, '-=0.8')
    .to('.hero__lede, .hero__scroll, .hero__meta, .nav', { opacity: 1, duration: 0.8, stagger: 0.1 }, '<')
    .add(() => {
      lenis.start();
      initScroll();
    }, '-=1.2');

  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => intro.play());
}

function initScroll() {
  const mm = gsap.matchMedia();

  /* ── 00 Hero: the drawing becomes a building ── */
  gsap
    .timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=110%', scrub: 0.6, pin: true },
      defaults: { ease: 'none' },
    })
    .to('.drawing .fill__ground', { opacity: 1, duration: 0.2 })
    .to('.drawing .fill__wall', { opacity: 1, duration: 0.5 })
    .to('.drawing .fill__roof, .drawing .fill__chimney', { opacity: 1, duration: 0.4 }, '-=0.15')
    .to('.drawing .fill__glass', { opacity: 0.85, duration: 0.3, stagger: 0.05 }, '-=0.1')
    .to('.drawing .fill__door', { opacity: 1, duration: 0.3 }, '-=0.1')
    .to('.drawing .ink', { opacity: 0.35, duration: 0.5 }, 0.4)
    .to('.drawing .dims, .drawing .dims__text', { opacity: 0, duration: 0.4 }, 0.6)
    .to('.hero__grid', { opacity: 0.35, duration: 1 }, 0)
    .to('.hero__title', { yPercent: -12, duration: 1 }, 0)
    .to('.hero__scroll', { opacity: 0, duration: 0.2 }, 0);

  /* ── 01 About ── */
  const statement = $('.about__statement');
  statement.innerHTML = statement.textContent
    .trim()
    .split(/\s+/)
    .map((w) => `<span class="w">${w}</span>`)
    .join(' ');
  gsap.to('.about__statement .w', {
    opacity: 1,
    stagger: 0.1,
    ease: 'none',
    scrollTrigger: { trigger: statement, start: 'top 80%', end: 'bottom 45%', scrub: true },
  });

  $$('.chapter__rule').forEach((rule) =>
    gsap.from(rule, { scaleX: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: rule, start: 'top 90%' } })
  );

  $$('.spec__row').forEach((row, i) =>
    gsap.from(row, { opacity: 0, y: 24, duration: 0.8, delay: i * 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.spec', start: 'top 85%' } })
  );

  $$('.reveal-clip').forEach((fig) => {
    const img = $('img', fig);
    gsap
      .timeline({ scrollTrigger: { trigger: fig, start: 'top 85%' } })
      .fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power4.inOut' })
      .from(img, { scale: 1.3, duration: 1.8, ease: 'power3.out' }, 0);
  });

  /* ── Batten marquee: travels with scroll ── */
  gsap.fromTo(
    '.batten__track',
    { xPercent: 0 },
    { xPercent: -30, ease: 'none', scrollTrigger: { trigger: '.batten', start: 'top bottom', end: 'bottom top', scrub: 0.5 } }
  );

  /* ── 02 Building: lay the wall, then knock it through ── */
  const allBricks = courses.flat();
  const buildTl = (st) => {
    const tl = gsap.timeline({ scrollTrigger: st, defaults: { ease: 'power2.out' } });
    [...courses].reverse().forEach((row, i) => {
      tl.from(row, { yPercent: -160, opacity: 0, duration: 0.35, stagger: 0.05 }, i * 0.14);
    });
    tl.from('.building .services li', { opacity: 0, x: -24, stagger: 0.08, duration: 0.4 }, 0.6)
      .to({}, { duration: 0.6 }) // hold the finished wall
      .to(allBricks, {
        opacity: 0,
        scale: 0.4,
        rotation: () => gsap.utils.random(-25, 25),
        yPercent: () => gsap.utils.random(40, 160),
        duration: 0.5,
        ease: 'power2.in',
        stagger: { each: 0.012, from: 'random' },
      })
      .to(bricksEl, { backgroundColor: 'rgba(205,188,163,0)', duration: 0.6 }, '<0.2')
      .from('.building__reveal', { scale: 1.2, duration: 1.4, ease: 'power2.out' }, '<')
      .to('.building__caption', { opacity: 1, duration: 0.3 }, '-=0.4');
    return tl;
  };

  mm.add('(min-width: 901px)', () => {
    buildTl({ trigger: '.building', start: 'top top', end: '+=230%', scrub: 0.8, pin: true });
  });
  mm.add('(max-width: 900px)', () => {
    buildTl({ trigger: '.building__wall', start: 'top 85%', end: 'bottom 10%', scrub: 0.8 });
  });

  /* ── 03 Joinery: mark out, cut, slide home ── */
  const layout = $('.dt__layout');
  const joinTl = (st) =>
    gsap
      .timeline({ scrollTrigger: st, defaults: { ease: 'none' } })
      .fromTo(layout, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.05)
      .fromTo(layout, { strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.25 }, 0.05)
      .to('.dt__pins-block', { opacity: 0, duration: 0.15 }, 0.3)
      .to(layout, { opacity: 0, duration: 0.1 }, 0.4)
      .fromTo('.dt__tails', { x: -90 }, { x: 0, duration: 0.4, ease: 'power2.inOut' }, 0.45)
      .fromTo('.dt__pins', { x: 190 }, { x: 0, duration: 0.4, ease: 'power2.inOut' }, 0.45)
      .from('.dt__notes', { opacity: 0, duration: 0.15 }, 0.85)
      .from('.joinery .services li', { opacity: 0, y: 16, stagger: 0.03, duration: 0.15 }, 0.2);

  mm.add('(min-width: 901px)', () => {
    joinTl({ trigger: '.joinery', start: 'top top', end: '+=160%', scrub: 0.8, pin: true });
  });
  mm.add('(max-width: 900px)', () => {
    joinTl({ trigger: '.dovetail', start: 'top 85%', end: 'bottom 35%', scrub: 0.8 });
  });

  $$('.display').forEach((h) =>
    gsap.from(h, { y: 60, opacity: 0, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } })
  );

  /* ── 04 Work: horizontal track ── */
  mm.add('(min-width: 901px)', () => {
    const distance = () => track.scrollWidth - window.innerWidth;
    const scroller = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.work',
        start: 'top top',
        end: () => `+=${distance()}`,
        scrub: 0.8,
        pin: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set('.work__progress span', { scaleX: self.progress }),
      },
    });
    $$('.card__media img', track).forEach((img) =>
      gsap.fromTo(
        img,
        { xPercent: -7 },
        {
          xPercent: 7,
          ease: 'none',
          scrollTrigger: { trigger: img.closest('.card'), containerAnimation: scroller, start: 'left right', end: 'right left', scrub: true },
        }
      )
    );
  });

  /* ── 05 Gallery: tiles wipe in ── */
  gsap.set('.tile__btn', { clipPath: 'inset(100% 0% 0% 0%)' });
  ScrollTrigger.batch('.tile__btn', {
    start: 'top 92%',
    once: true,
    onEnter: (els) => {
      gsap.to(els, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power4.out', stagger: 0.08, clearProps: 'clipPath' });
      gsap.from(els.map((el) => $('img', el)), { scale: 1.25, duration: 1.6, ease: 'power3.out', stagger: 0.08, clearProps: 'transform' });
    },
  });

  /* ── 06 Contact ── */
  gsap.set('.contact__title .word', { yPercent: 110 });
  gsap.to('.contact__title .word', {
    yPercent: 0,
    duration: 1.1,
    ease: 'power4.out',
    stagger: 0.07,
    scrollTrigger: { trigger: '.contact__title', start: 'top 80%' },
  });
  gsap.from('.contact__lede, .contact__actions, .contact__facts', {
    opacity: 0,
    y: 30,
    duration: 1,
    stagger: 0.12,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.contact__lede', start: 'top 90%' },
  });

  ScrollTrigger.refresh();
}

/* ==========================================================================
   Nav: solid once scrolled, dark over dark sections, hides on scroll down
   ========================================================================== */
function initNavState() {
  const nav = $('.nav');
  const ruler = $('.ruler');
  const darkSections = $$('.hero, .building, .work, .contact');
  const links = $$('.nav__links a');
  let lastY = window.scrollY;

  const update = () => {
    const y = window.scrollY;
    const probe = 40;
    nav.classList.toggle('is-scrolled', y > window.innerHeight * 0.6);
    const overDark = darkSections.some((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= probe && r.bottom > probe;
    });
    nav.classList.toggle('is-dark', overDark);
    const heroBottom = $('.hero').getBoundingClientRect().bottom;
    ruler?.classList.toggle('is-dark', overDark || heroBottom > window.innerHeight / 2);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (goingDown && y > window.innerHeight) nav.classList.add('is-hidden');
    if (goingUp) nav.classList.remove('is-hidden');
    lastY = y;

    let current = null;
    links.forEach((a) => {
      const s = $(a.getAttribute('href'));
      if (s && s.getBoundingClientRect().top < window.innerHeight * 0.4) current = a;
    });
    links.forEach((a) => a.classList.toggle('is-active', a === current));
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ==========================================================================
   Tape-measure progress ruler
   ========================================================================== */
function initRuler() {
  const marker = $('.ruler__marker');
  const readout = $('.ruler__readout');
  if (!marker) return;
  const setY = gsap.quickSetter(marker, 'y', 'px');
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? window.scrollY / max : 0;
    setY(p * (window.innerHeight - 2));
    // 1 CSS px ≈ 0.2646 mm
    readout.textContent = `${Math.round(window.scrollY * 0.2646).toLocaleString('en-GB')} mm`;
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ==========================================================================
   Crosshair cursor with a coordinate readout
   ========================================================================== */
function initCursor() {
  if (!finePointer) return;
  document.documentElement.classList.add('has-cursor');
  const cursor = $('.cursor');
  const label = $('.cursor__label');
  const xTo = gsap.quickTo(cursor, 'x', { duration: 0.25, ease: 'power3.out' });
  const yTo = gsap.quickTo(cursor, 'y', { duration: 0.25, ease: 'power3.out' });
  let custom = null;

  window.addEventListener('pointermove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
    if (!custom) label.textContent = `x ${String(Math.round(e.clientX)).padStart(4, '0')}  y ${String(Math.round(e.clientY)).padStart(4, '0')}`;
  });
  document.addEventListener('pointerover', (e) => {
    const view = e.target.closest('[data-cursor]');
    const link = e.target.closest('a, button');
    custom = view ? view.dataset.cursor : null;
    if (custom) label.textContent = custom;
    cursor.classList.toggle('is-view', !!view);
    cursor.classList.toggle('is-hover', !!link && !view);
  });
  document.addEventListener('pointerleave', () => gsap.to(cursor, { opacity: 0, duration: 0.2 }));
  document.addEventListener('pointerenter', () => gsap.to(cursor, { opacity: 1, duration: 0.2 }));
}

/* ==========================================================================
   Magnetic buttons
   ========================================================================== */
function initMagnetic() {
  if (!finePointer) return;
  $$('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
    });
    el.addEventListener('pointerleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}
