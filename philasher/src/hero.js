/**
 * The hero's drawing → build wipe.
 *
 * One number, `p` (0 = all drawing, 1 = all photo), drives the wipe. Scrolling
 * and dragging both just set a target for it; a small easing loop on GSAP's
 * ticker glides `p` towards that target, so handing over between scroll and
 * drag never jumps.
 */
import gsap from 'gsap';

export function createHeroWipe({ rest = 0.32 } = {}) {
  const $ = (s) => document.querySelector(s);
  const pin = $('.hero__pin');
  const sheet = $('.hero__sheet');
  const scan = $('.hero__scan');
  const knob = $('.hero__knob');
  const dims = $('.hero__dims');
  const capA = $('.hero__caption-a');
  const capB = $('.hero__caption-b');

  const state = { p: 0, target: 0, dragging: false, touched: false };
  const listeners = new Set();

  function render() {
    const p = state.p;
    sheet.style.clipPath = `inset(0% 0% 0% ${(p * 100).toFixed(3)}%)`;
    scan.style.left = `${(p * 100).toFixed(3)}%`;
    scan.classList.toggle('is-off', p < 0.004 || p > 0.996);
    // the dimension notes belong to the drawing: fade as the build takes over
    dims.style.opacity = String(gsap.utils.clamp(0, 1, 1 - (p - rest) / 0.3));
    const built = p > 0.6;
    capA.style.opacity = built ? 0 : 1;
    capB.style.opacity = built ? 1 : 0;
    knob.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    knob.setAttribute('aria-valuetext', `${Math.round(p * 100)}% built`);
  }

  gsap.ticker.add(() => {
    const d = state.target - state.p;
    if (Math.abs(d) < 0.0004) {
      if (state.p !== state.target) {
        state.p = state.target;
        render();
      }
      return;
    }
    // same feel at any frame rate: 0.35 / 0.12 of the gap per 60fps frame
    const k = state.dragging ? 0.35 : 0.12;
    state.p += d * (1 - Math.pow(1 - k, gsap.ticker.deltaRatio(60)));
    render();
  });

  const set = (v) => (state.target = gsap.utils.clamp(0, 1, v));
  const markTouched = () => {
    if (!state.touched) {
      state.touched = true;
      listeners.forEach((fn) => fn());
    }
  };

  /* ── Dragging: grab anywhere on the hero, mouse or touch ── */
  const fromPointer = (e) => {
    const r = pin.getBoundingClientRect();
    return (e.clientX - r.left) / r.width;
  };
  pin.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('a, button:not(.hero__knob)')) return;
    state.dragging = true;
    pin.classList.add('is-dragging');
    pin.setPointerCapture(e.pointerId);
    set(fromPointer(e));
    markTouched();
  });
  pin.addEventListener('pointermove', (e) => {
    if (state.dragging) set(fromPointer(e));
  });
  const end = () => {
    state.dragging = false;
    pin.classList.remove('is-dragging');
  };
  pin.addEventListener('pointerup', end);
  pin.addEventListener('pointercancel', end); // a vertical swipe on touch = scroll instead

  /* ── Keyboard: the knob is a slider ── */
  knob.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05 }[e.key];
    if (step !== undefined) set(state.target + step);
    else if (e.key === 'Home') set(0);
    else if (e.key === 'End') set(1);
    else return;
    e.preventDefault();
    markTouched();
  });

  return {
    /** Glide to a position without user input (intro, hint). */
    to: set,
    /** Jump immediately (reduced motion). */
    jump(v) {
      state.p = state.target = gsap.utils.clamp(0, 1, v);
      render();
    },
    /** Scroll progress 0..1 of the pinned hero → wipe position. */
    fromScroll(progress) {
      if (state.dragging) return;
      set(rest + (1 - rest) * gsap.utils.clamp(0, 1, progress / 0.85));
    },
    onFirstTouch(fn) {
      listeners.add(fn);
    },
    rest,
    state,
  };
}
