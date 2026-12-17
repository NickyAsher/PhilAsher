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
import jobs from './jobs.json';
import { createLightbox } from './lightbox.js';
import { createHeroWipe } from './hero.js';
import { initPlaneButtons } from './plane-button.js';

let heroWipe = null; // the hero's drawing/build wipe, shared by intro, scroll and drag
import { srcset, bestSrc, CATEGORY_LABEL } from './images.js';

gsap.registerPlugin(ScrollTrigger, Flip);

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// The intro is built to play from the top of the page: on a refresh, don't let
// the browser restore the old scroll position (unless a #section was linked).
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) window.scrollTo(0, 0);

$('.year').textContent = new Date().getFullYear();

/* ==========================================================================
   Build DOM from the project list
   ========================================================================== */
const pad = (n) => String(n).padStart(3, '0');
const bySlug = Object.fromEntries(projects.map((p, i) => [p.slug, { ...p, index: i }]));

const jobBySlug = Object.fromEntries(jobs.map((j) => [j.slug, j]));
const jobIndices = (slug) => projects.flatMap((p, i) => (p.job === slug ? [i] : []));
const inGallery = projects.flatMap((p, i) => (p.gallery === false ? [] : [{ ...p, index: i }]));

// Featured horizontal cards: a single photo, or "job:<slug>" for a whole job
const track = $('.work__track');
const featured = track.dataset.featured.split(',').map((key) => {
  if (!key.startsWith('job:')) return { ...bySlug[key], open: [bySlug[key].index] };
  const job = jobBySlug[key.slice(4)];
  const open = jobIndices(job.slug);
  return { ...projects[open[0]], index: open[0], title: job.title, note: job.note, open, count: open.length };
});
const featuredOrder = featured.map((f) => f.index);
track.innerHTML =
  featured
    .map((p, i) => {
      const portrait = p.height > p.width;
      return `
      <button class="card ${portrait ? 'card--portrait' : 'card--landscape'}" type="button" data-card="${i}" data-cursor="View" aria-label="View ${p.title}${p.count ? `, ${p.count} photos` : ''}">
        <span class="card__media">
          <img src="${bestSrc(p, 1280)}" srcset="${srcset(p)}" sizes="(max-width: 900px) 82vw, 60vw"
               alt="${p.title}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async" />
        </span>
        ${p.count ? `<span class="card__count mono" aria-hidden="true"><i></i>${p.count} photos</span>` : ''}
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
     <span class="mono" style="color:var(--pencil)">${inGallery.length} photos on file</span>
     <strong>See the full<br/>job file →</strong>
   </a>`;

// Repairs: each job as a before/after pair, equal heights
$('.repairs__list').innerHTML = jobs
  .filter((j) => projects.some((p) => p.job === j.slug && p.stage))
  .map((j, n) => {
    const pair = ['before', 'after'].map((stage) => {
      const i = projects.findIndex((p) => p.job === j.slug && p.stage === stage);
      return { ...projects[i], index: i };
    });
    const cols = pair.map((p) => `${(p.width / p.height).toFixed(3)}fr`).join(' ');
    const ratios = pair.map((p) => p.width / p.height);
    const split = ((ratios[0] / (ratios[0] + ratios[1])) * 100).toFixed(2);
    return `
    <article class="fix">
      <div class="fix__text">
        <span class="fix__num mono">Repair ${pad(n + 1)}</span>
        <h3 class="fix__title">${j.title}</h3>
        <p class="fix__note">${j.note}</p>
      </div>
      <div class="fix__pair" style="grid-template-columns:${cols};--split:${split}%">
        ${pair
          .map(
            (p) => `
        <button class="fix__photo fix__photo--${p.stage}" type="button" data-index="${p.index}" data-pair="${pair.map((q) => q.index).join(',')}" data-cursor="View" aria-label="View ${p.title}">
          <img src="${bestSrc(p, 1280)}" srcset="${srcset(p)}" sizes="(max-width: 800px) 50vw, 35vw" alt="${p.title}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async" style="background-image:url(${p.placeholder})" />
          <span class="fix__stamp mono">${p.stage}</span>
        </button>`
          )
          .join('')}
        <span class="fix__arrow" aria-hidden="true">→</span>
      </div>
    </article>`;
  })
  .join('');

// Gallery tiles
const masonry = $('.masonry');
masonry.innerHTML = inGallery
  .map(
    (p) => `
    <li class="tile" data-category="${p.category}">
      <button class="tile__btn" type="button" data-index="${p.index}" data-cursor="View" aria-label="View ${p.title}">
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
  btn.querySelector('sup').textContent = f === 'all' ? inGallery.length : inGallery.filter((p) => p.category === f).length;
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
    // which slice of the photo this brick carries
    b.style.setProperty('--bx', (left / 100).toFixed(4));
    b.style.setProperty('--by', (r / COURSES).toFixed(4));
    bricksEl.appendChild(b);
    row.push(b);
  }
  courses.push(row);
}
// Each brick shows its piece of the photo, so laying the wall builds the picture.
bricksEl.style.setProperty('--photo', `url(${$('.building__reveal').getAttribute('src')})`);
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  bricksEl.style.setProperty('--ww', `${width}px`);
  bricksEl.style.setProperty('--wh', `${height}px`);
}).observe(bricksEl);

/* ==========================================================================
   Lightbox
   ========================================================================== */
let lenis = null;
const lightbox = createLightbox($('.lightbox'), projects, {
  onOpen: () => lenis?.stop(),
  onClose: () => lenis?.start(),
});

track.addEventListener('click', (e) => {
  const card = e.target.closest('.card[data-card]');
  if (!card) return;
  const f = featured[Number(card.dataset.card)];
  // a job card steps through that job's photos; a single photo through the featured row
  lightbox.open(f.index, f.count ? f.open : featuredOrder);
});
$('.repairs__list').addEventListener('click', (e) => {
  const btn = e.target.closest('.fix__photo');
  if (btn) lightbox.open(Number(btn.dataset.index), btn.dataset.pair.split(',').map(Number));
});
$('.award__frame').addEventListener('click', () => lightbox.open(bySlug['award-certificate'].index, [bySlug['award-certificate'].index]));
masonry.addEventListener('click', (e) => {
  const btn = e.target.closest('.tile__btn');
  if (!btn) return;
  const visible = $$('.tile:not([hidden]) .tile__btn').map((b) => Number(b.dataset.index));
  lightbox.open(Number(btn.dataset.index), visible);
});

/* ==========================================================================
   Enquiry form → mailto. No server: it opens the visitor's own email app
   with the subject and body already written.
   ========================================================================== */
initPlaneButtons();
const PHIL = 'phil-asher@hotmail.co.uk';
const enquiry = $('.enquiry');
enquiry.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(enquiry);
  const v = (k) => String(f.get(k) || '').trim();

  let ok = true;
  for (const el of enquiry.querySelectorAll('[required]')) {
    const bad = !el.value.trim();
    el.closest('.field').classList.toggle('is-invalid', bad);
    if (bad && ok) { el.focus(); ok = false; }
  }
  if (!ok) return;

  const subject = `${v('job')} enquiry from ${v('name')}${v('where') ? ` (${v('where')})` : ''}`;
  const body = [
    'Hi Phil,',
    '',
    v('message').replace(/\r?\n/g, '\r\n'),
    '',
    v('name'),
    v('phone') ? `Phone: ${v('phone')}` : null,
    v('where') ? `Job location: ${v('where')}` : null,
    '',
    '(Sent via philasher.co.uk)',
  ]
    .filter((line) => line !== null)
    .join('\r\n');

  const url = `mailto:${PHIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  if (import.meta.env.DEV) enquiry.dataset.mailto = url; // lets the link be checked in dev
  window.location.href = url;
  showToast('Opening your email app…');
});
enquiry.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-invalid'));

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
   Work carousel: native horizontal scroll, plus drag, arrows and progress
   ========================================================================== */
initCarousel();
function initCarousel() {
  const bar = $('.work__progress span');
  const prev = $('.work__arrow[data-dir="-1"]');
  const next = $('.work__arrow[data-dir="1"]');
  const imgs = $$('.card__media img', track);

  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    const p = max > 0 ? track.scrollLeft / max : 0;
    bar.style.transform = `scaleX(${Math.max(0.04, p)})`;
    prev.disabled = track.scrollLeft < 4;
    next.disabled = track.scrollLeft > max - 4;
    if (reduced) return;
    // subtle parallax: each photo drifts against the direction of travel
    const mid = window.innerWidth / 2;
    imgs.forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      const offset = (r.left + r.width / 2 - mid) / window.innerWidth;
      img.style.transform = `translateX(${(-offset * 8).toFixed(2)}%)`;
    });
  };
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();

  const step = (dir) => {
    const card = track.querySelector('.card');
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: dir * (card.getBoundingClientRect().width + gap), behavior: reduced ? 'auto' : 'smooth' });
  };
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));

  // Click-and-drag with a mouse (touch already swipes natively)
  let drag = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: track.scrollLeft, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true;
      track.classList.add('is-dragging');
    }
    if (drag.moved) track.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    track.classList.remove('is-dragging');
    // a drag shouldn't also count as a click on the card
    if (moved) track.addEventListener('click', (e) => e.stopPropagation(), { capture: true, once: true });
  });
}

/* ==========================================================================
   Reduced motion: stop here, with everything visible and native scrolling.
   ========================================================================== */
if (reduced) {
  document.body.classList.remove('is-loading');
  $('.loader')?.remove();
  bricksEl.remove();
  $('.dt__pins-block').style.opacity = 0;
  createHeroWipe({ rest: 0.5 }).jump(0.5);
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
  if (import.meta.env.DEV) Object.assign(window, { __lenis: lenis, __gsap: gsap });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  // Start at the top on a refresh. Lenis keeps its own idea of the scroll
  // position, so reset it too, or it would glide back to the old spot later.
  const toTop = () => !location.hash && lenis.scrollTo(0, { immediate: true, force: true });
  toTop();
  window.addEventListener('load', toTop, { once: true });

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

  // Prepare the hero: the drawing plots in, dimension lines draw themselves
  const dimPaths = $$('.hero__dims .dim path:not(.dim__cons)');
  dimPaths.forEach((p) => {
    const len = p.getTotalLength();
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
  });
  gsap.set('.hero__drawing', { clipPath: 'inset(0% 100% 0% 0%)' });
  gsap.set('.hero__dims text, .hero__dims .dim__cons', { opacity: 0 });
  gsap.set('.hero__title .word', { yPercent: 110 });
  gsap.set('.hero__lede, .hero__scroll, .hero__caption, .nav', { opacity: 0 });

  const wipe = createHeroWipe({ rest: 0.32 });
  heroWipe = wipe;

  // ── Loader → intro
  const num = $('.loader__num');
  const counter = { v: 0 };
  const intro = gsap.timeline({ paused: true });
  intro
    .add(toTop, 0)
    .to('.loader__tape', { scaleX: 1, duration: 1.4, ease: 'power3.inOut' }, 0)
    .add(toTop, 1.4) // again just before the loader lifts, in case the browser restored late
    .to(counter, { v: 1000, duration: 1.4, ease: 'power3.inOut', onUpdate: () => (num.textContent = Math.round(counter.v)) }, 0)
    .to('.loader__inner', { opacity: 0, y: -20, duration: 0.4 }, '+=0.15')
    .to('.loader', { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, '<0.1')
    .add(() => {
      $('.loader').remove();
      document.body.classList.remove('is-loading');
    })
    .to('.hero__title .word', { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.06 }, '-=0.45')
    .to('.hero__drawing', { clipPath: 'inset(0% 0% 0% 0%)', duration: 2, ease: 'power2.inOut' }, '<-0.2')
    .to('.hero__dims .dim__cons', { opacity: 1, duration: 0.8 }, '<0.4')
    .to(dimPaths, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.1 }, '<0.3')
    .to('.hero__dims text', { opacity: 1, duration: 0.5, stagger: 0.08 }, '<0.4')
    .to('.hero__lede, .hero__scroll, .hero__caption, .nav', { opacity: 1, duration: 0.8, stagger: 0.1 }, '<')
    // the pencil line glides in from the left and settles
    .add(() => wipe.to(wipe.rest), '-=0.2')
    .add(() => {
      toTop();
      lenis.start();
      initScroll();
      initNudge(wipe);
    }, '-=1.2');

  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => intro.play());
}

function initScroll() {
  const mm = gsap.matchMedia();

  /* ── 00 Hero: scrolling pushes the pencil line across; dragging works too ── */
  gsap
    .timeline({
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: '+=140%',
        scrub: 0.7,
        pin: true,
        onUpdate: (self) => heroWipe.fromScroll(self.progress),
      },
      defaults: { ease: 'none' },
    })
    .to('.hero__scroll', { opacity: 0, duration: 0.1 }, 0)
    .fromTo('.hero__photo, .hero__drawing, .hero__dims', { scale: 1.12 }, { scale: 1, duration: 1 }, 0)
    .to('.hero__content', { y: -30, duration: 1 }, 0);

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
  // the screws turn as the batten slides
  gsap.fromTo(
    '.batten .screw',
    { rotation: 0 },
    { rotation: 540, ease: 'none', scrollTrigger: { trigger: '.batten', start: 'top bottom', end: 'bottom top', scrub: 0.5 } }
  );

  /* ── 02 Building: lay the wall course by course; the bricks build the photo ── */
  const reveal = $('.building__reveal');
  gsap.set(reveal, { opacity: 0 });
  // Plays once, as soon as the wall comes into view; no scrubbing, no pinning.
  const build = gsap.timeline({
    defaults: { ease: 'power2.out' },
    scrollTrigger: { trigger: '.building__wall', start: 'top 70%', once: true },
  });
  [...courses].reverse().forEach((row, i) => {
    build.from(row, { yPercent: -160, opacity: 0, duration: 0.3, stagger: 0.04 }, i * 0.08);
  });
  build
    .from('.building .services li', { opacity: 0, x: -24, stagger: 0.07, duration: 0.5 }, 0.2)
    // pointing: mortar and brick tint fade away, leaving the clean photo
    .to(bricksEl, { '--tint': 0, duration: 0.7, ease: 'power1.inOut' }, '+=0.25')
    .to(reveal, { opacity: 1, duration: 0.6, ease: 'none' }, '<0.15')
    .to(bricksEl, { opacity: 0, duration: 0.2, ease: 'none' })
    .fromTo(reveal, { scale: 1 }, { scale: 1.06, duration: 1.6, ease: 'power2.out' }, '<')
    .to('.building__caption', { opacity: 1, duration: 0.4 }, '<');

  /* ── 03 Joinery: mark out, cut, slide home ── */
  const layout = $('.dt__layout');
  // Plays once when the joint comes into view: mark out, cut the sockets, slide home.
  gsap
    .timeline({ scrollTrigger: { trigger: '.dovetail', start: 'top 70%', once: true } })
    .from('.joinery .services li', { opacity: 0, y: 16, stagger: 0.07, duration: 0.5, ease: 'power2.out' }, 0)
    .fromTo(layout, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.1)
    .fromTo(layout, { strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.8, ease: 'none' }, 0.1)
    .to('.dt__pins-block', { opacity: 0, duration: 0.45, ease: 'power1.inOut' }, 0.9)
    .to(layout, { opacity: 0, duration: 0.3 }, 1.25)
    .fromTo('.dt__tails', { x: -90 }, { x: 0, duration: 1.1, ease: 'power3.inOut' }, 1.45)
    .fromTo('.dt__pins', { x: 190 }, { x: 0, duration: 1.1, ease: 'power3.inOut' }, 1.45)
    // a little settle as the joint seats
    .to('.dt__tails, .dt__pins', { y: 2, duration: 0.08, yoyo: true, repeat: 1, ease: 'power1.inOut' })
    .from('.dt__notes', { opacity: 0, duration: 0.5 }, '-=0.05');

  $$('.display').forEach((h) =>
    gsap.from(h, { y: 60, opacity: 0, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } })
  );

  /* ── 04 Work: cards rise in; the carousel itself is driven by initCarousel() ── */
  // Repairs: the before lands, then the after wipes in from the seam
  $$('.fix').forEach((fix) => {
    gsap
      .timeline({ scrollTrigger: { trigger: fix, start: 'top 75%', once: true } })
      .from($('.fix__text', fix), { opacity: 0, y: 30, duration: 0.7, ease: 'power3.out' })
      .from($('.fix__photo--before', fix), { opacity: 0, y: 40, duration: 0.8, ease: 'power3.out' }, 0.1)
      .from($('.fix__arrow', fix), { scale: 0, rotation: -90, duration: 0.5, ease: 'back.out(2)' }, 0.55)
      .from($('.fix__photo--after', fix), { clipPath: 'inset(0% 100% 0% 0%)', duration: 1, ease: 'power3.inOut' }, 0.7)
      .from($$('.fix__stamp', fix), { scale: 1.8, opacity: 0, duration: 0.35, stagger: 0.5, ease: 'back.out(3)' }, 0.5);
  });
  gsap.from('.award', { opacity: 0, y: 40, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.award', start: 'top 80%', once: true } });

  gsap.from('.work .card', {
    opacity: 0,
    y: 60,
    duration: 1,
    ease: 'power3.out',
    stagger: 0.08,
    scrollTrigger: { trigger: '.work__track', start: 'top 85%', once: true },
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
   Scroll nudge: if nobody has scrolled or dragged a few seconds after the
   intro, a pill pops up from the bottom. It goes for good on first scroll.
   ========================================================================== */
function initNudge(wipe) {
  const nudge = $('.nudge');
  let done = false;
  const dismiss = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    nudge.classList.remove('is-on');
    window.removeEventListener('scroll', onScroll);
  };
  const onScroll = () => window.scrollY > 30 && dismiss();
  window.addEventListener('scroll', onScroll, { passive: true });
  const show = () => {
    if (!done && window.scrollY < 30) nudge.classList.add('is-on');
  };
  // Playing with the slider doesn't tell people the page scrolls, so a drag
  // brings the arrow up sooner rather than hiding it. Only scrolling dismisses it.
  let timer = setTimeout(show, 3000);
  wipe.onFirstTouch(() => {
    clearTimeout(timer);
    timer = setTimeout(show, 1200);
  });
}

/* ==========================================================================
   Nav: solid once scrolled, dark over dark sections, hides on scroll down
   ========================================================================== */
function initNavState() {
  const nav = $('.nav');
  const ruler = $('.ruler');
  const darkSections = $$('.hero, .building, .work, .contact');
  const links = $$('.nav__links a');
  const toTopBtn = $('.to-top');
  toTopBtn.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });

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
    // back-to-top arrow once the hero is behind us
    toTopBtn.classList.toggle('is-on', $('.about').getBoundingClientRect().top < window.innerHeight * 0.5);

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
