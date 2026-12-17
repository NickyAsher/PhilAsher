import gsap from 'gsap';
import { srcset, bestSrc, CATEGORY_LABEL } from './images.js';

/**
 * Full-screen photo viewer on a native <dialog>.
 * open(index, order) shows projects[index], stepping through `order` (a list of indices).
 */
export function createLightbox(dialog, projects, { onOpen, onClose } = {}) {
  const img = dialog.querySelector('.lightbox__img');
  const title = dialog.querySelector('.lightbox__title');
  const note = dialog.querySelector('.lightbox__note');
  const count = dialog.querySelector('.lightbox__count');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let order = [];
  let pos = 0;
  let returnFocus = null;

  function render(dir = 0) {
    const p = projects[order[pos]];
    const swap = () => {
      img.srcset = srcset(p);
      img.sizes = '100vw';
      img.src = bestSrc(p, 1920);
      img.alt = p.title;
      img.width = p.width;
      img.height = p.height;
      title.textContent = p.title;
      note.textContent = p.note;
      count.textContent = `${String(pos + 1).padStart(2, '0')} / ${String(order.length).padStart(2, '0')} · ${p.jobTitle ?? CATEGORY_LABEL[p.category]}`;
    };
    if (reduced || dir === 0) return swap();
    gsap.to(img, {
      opacity: 0,
      x: -40 * dir,
      duration: 0.2,
      ease: 'power2.in',
      onComplete: () => {
        swap();
        gsap.fromTo(img, { opacity: 0, x: 40 * dir }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out' });
      },
    });
  }

  const step = (dir) => {
    pos = (pos + dir + order.length) % order.length;
    render(dir);
  };

  function open(index, list) {
    order = list?.length ? list : projects.map((_, i) => i);
    pos = Math.max(0, order.indexOf(index));
    returnFocus = document.activeElement;
    render();
    dialog.showModal();
    onOpen?.();
    if (!reduced) {
      gsap.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: 0.35 });
      gsap.fromTo(img, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'power3.out' });
    }
  }

  function close() {
    if (!dialog.open) return;
    const done = () => {
      dialog.close();
    };
    if (reduced) return done();
    gsap.to(dialog, { opacity: 0, duration: 0.25, onComplete: done });
  }

  dialog.addEventListener('close', () => {
    onClose?.();
    returnFocus?.focus?.({ preventScroll: true });
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.querySelector('.lightbox__close').addEventListener('click', close);
  dialog.querySelector('.lightbox__nav--prev').addEventListener('click', () => step(-1));
  dialog.querySelector('.lightbox__nav--next').addEventListener('click', () => step(1));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.classList.contains('lightbox__figure')) close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });

  // Swipe on touch screens
  let startX = null;
  dialog.addEventListener('pointerdown', (e) => (startX = e.pointerType === 'touch' ? e.clientX : null));
  dialog.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    startX = null;
  });

  return { open, close };
}
