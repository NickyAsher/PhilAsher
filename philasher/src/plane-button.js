/**
 * "Plane it" button: the face starts as rough-sawn timber. On hover a hand
 * plane rides along the top edge, the rough layer is shaved away behind its
 * blade, and curly shavings peel off and drop. A little while after the pointer
 * leaves, the board roughens up again so it can be planed once more.
 * On touch screens (no hover) it plays once when the button scrolls into view.
 */
import gsap from 'gsap';

const PLANE_SVG = `
<svg viewBox="0 0 64 30" aria-hidden="true">
  <path d="M8 27 L13 16 H51 L57 27 Z" fill="#aeb6bf"/>
  <path d="M13 16 H51 L53 20 H11 Z" fill="#d7dde3"/>
  <path d="M8 27 H57" stroke="#5d656e" stroke-width="2"/>
  <path d="M27 5 L36 16 H30.5 L22.5 7.5 Z" fill="#eef2f5" stroke="#5d656e" stroke-width="0.8"/>
  <path d="M40 16 C40 7 46 3.5 51.5 5.5 C55 7 55 11 52 12.5 L48 16 Z" fill="#c98d52" stroke="#7a4f2f" stroke-width="1"/>
  <circle cx="17.5" cy="11.5" r="4.2" fill="#c98d52" stroke="#7a4f2f" stroke-width="1"/>
</svg>`;

const SHAVING_SVG = `
<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M3 13 C3 6 12 3 16 8 C20 13 13 19 9 15 C6 12 10 8 12.5 10.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
</svg>`;

export function initPlaneButtons(root = document) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  root.querySelectorAll('.btn--plane').forEach((btn) => {
    const rough = Object.assign(document.createElement('span'), { className: 'plane__rough' });
    const tool = Object.assign(document.createElement('span'), { className: 'plane__tool', innerHTML: PLANE_SVG });
    rough.setAttribute('aria-hidden', 'true');
    btn.prepend(rough);
    btn.append(tool);

    if (reduce) {
      rough.style.display = 'none';
      return;
    }

    let busy = false;
    let planed = false;
    let lastShaving = 0;
    let roughen;

    const shaving = (x) => {
      const s = Object.assign(document.createElement('span'), { className: 'plane__shaving', innerHTML: SHAVING_SVG });
      btn.append(s);
      const size = gsap.utils.random(12, 20);
      gsap.set(s, { x: x - size / 2, y: -10, width: size, height: size, rotation: gsap.utils.random(0, 360) });
      gsap
        .timeline({ onComplete: () => s.remove() })
        .to(s, { y: gsap.utils.random(-34, -20), x: `-=${gsap.utils.random(4, 18)}`, duration: 0.28, ease: 'power2.out' })
        .to(s, {
          y: gsap.utils.random(60, 110),
          x: `+=${gsap.utils.random(-30, 20)}`,
          rotation: `+=${gsap.utils.random(200, 520)}`,
          duration: gsap.utils.random(0.8, 1.2),
          ease: 'power1.in',
        })
        .to(s, { opacity: 0, duration: 0.35 }, '-=0.35');
    };

    const plane = () => {
      if (busy || planed) return;
      busy = true;
      roughen?.kill();
      const w = btn.offsetWidth;
      const tw = tool.offsetWidth;
      const pos = { blade: 0 };
      gsap
        .timeline({
          onComplete: () => {
            busy = false;
            planed = true;
            if (!btn.matches(':hover')) scheduleRoughen();
          },
        })
        .set(tool, { opacity: 1, x: -tw / 2, rotation: -8 })
        .set(rough, { opacity: 1, clipPath: 'inset(-1px -1px -1px 0%)' })
        .to(tool, { rotation: 0, duration: 0.15, ease: 'power2.out' })
        .to(pos, {
          blade: 1,
          duration: 0.9,
          ease: 'power1.inOut',
          onUpdate() {
            const x = pos.blade * w;
            gsap.set(tool, { x: x - tw / 2 });
            rough.style.clipPath = `inset(-1px -1px -1px ${(pos.blade * 100).toFixed(2)}%)`;
            const now = performance.now();
            if (now - lastShaving > 75 && pos.blade > 0.03 && pos.blade < 0.97) {
              lastShaving = now;
              shaving(x);
            }
          },
        })
        .to(tool, { x: `+=${tw * 0.6}`, rotation: 10, opacity: 0, duration: 0.25, ease: 'power2.in' });
    };

    // the board roughens up again a little after the pointer leaves
    const scheduleRoughen = () => {
      roughen = gsap.delayedCall(1.4, () => {
        gsap.fromTo(rough, { opacity: 0, clipPath: 'inset(-1px -1px -1px 0%)' }, { opacity: 1, duration: 0.6, onComplete: () => (planed = false) });
      });
    };

    if (canHover) {
      btn.addEventListener('pointerenter', plane);
      btn.addEventListener('focus', plane);
      btn.addEventListener('pointerleave', () => planed && !busy && scheduleRoughen());
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io.disconnect();
            setTimeout(plane, 350);
          }
        },
        { threshold: 0.9 }
      );
      io.observe(btn);
    }
  });
}
