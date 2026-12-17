export const CATEGORY_LABEL = {
  kitchens: 'Kitchens',
  joinery: 'Joinery',
  building: 'Building',
  outdoor: 'Outdoor',
  repairs: 'Repairs',
  award: 'Award',
};

const url = (p, w) => `/img/${p.slug}-${w}.webp`;

export const srcset = (p) => p.widths.map((w) => `${url(p, w)} ${w}w`).join(', ');

/** The smallest generated width that is at least `target`, or the largest one. */
export const bestSrc = (p, target) => url(p, p.widths.find((w) => w >= target) ?? p.widths.at(-1));
