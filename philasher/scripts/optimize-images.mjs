// Turns the original phone photos in /source-images into web-sized WebP files
// in /public/img, and writes src/projects.json with their dimensions.
//
// To add a new photo: drop it into /source-images, add an entry to the list
// below, then run `npm run images`.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(root, 'source-images');
const OUT = path.join(root, 'public', 'img');
const WIDTHS = [640, 1280, 1920];

// category: kitchens | joinery | outdoor | building
const PHOTOS = [
  { file: 'IMG-20220227-WA0019.jpg', slug: 'pizza-oven', title: 'Brick pizza oven & outdoor kitchen', category: 'outdoor', note: 'Reclaimed red brick dome with a tiled flue, log store below and a built-in grill run.' },
  { file: 'IMG-20220227-WA0006.jpg', slug: 'shepherds-hut', title: "Shepherd's hut", category: 'joinery', note: 'Hardwood doors, windows and steps on a corrugated body with cast wheels.' },
  { file: 'IMG-20220227-WA0008.jpg', slug: 'shaker-kitchen', title: 'Shaker kitchen', category: 'kitchens', note: 'Painted shaker units, tall larder wall and a herringbone oak floor.' },
  { file: 'IMG-20220227-WA0002.jpg', slug: 'herringbone-kitchen', title: 'Herringbone oak floor', category: 'kitchens', note: 'Herringbone blocks laid through the kitchen and into the dining room.' },
  { file: 'IMG-20220227-WA0012.jpg', slug: 'oak-staircase', title: 'Oak staircase', category: 'joinery', note: 'Oak newels and handrail with black metal spindles.' },
  { file: 'IMG-20220227-WA0011.jpg', slug: 'living-room', title: 'Open-plan living room', category: 'joinery', note: 'Staircase, wide-plank oak flooring and a new opening onto the garden.' },
  { file: 'IMG-20220227-WA0007.jpg', slug: 'walk-in-wardrobe', title: 'Bespoke walk-in wardrobe', category: 'joinery', note: 'Stepped built-in storage with tongue-and-groove panelling and fitted drawers.' },
  { file: 'IMG-20220227-WA0013.jpg', slug: 'garden-room', title: 'Garden room & pond', category: 'outdoor', note: 'Log-cabin garden room with a sandstone path and a stone-edged pond.' },
  { file: 'IMG-20220227-WA0001.jpg', slug: 'garden-path', title: 'Sandstone path', category: 'outdoor', note: 'Riven sandstone laid along the garden room with a sleeper edge.' },
  { file: 'IMG-20220227-WA0020.jpg', slug: 'sandstone-patio', title: 'Sandstone patio & raised lawn', category: 'outdoor', note: 'Multi-tone sandstone with curved brick retaining walls and coping.' },
  { file: 'IMG-20220227-WA0021.jpg', slug: 'cobbled-drive', title: 'Cobbled driveway & gate', category: 'building', note: 'Tumbled setts, reclaimed brick piers and a five-bar gate.' },
  { file: 'IMG-20220227-WA0018.jpg', slug: 'driveway-entrance', title: 'Driveway entrance', category: 'building', note: 'Brick piers and a curved apron of setts out to the lane.' },
  { file: 'IMG-20220227-WA0016.jpg', slug: 'extension', title: 'Single-storey extension', category: 'building', note: 'Brick extension tied into the existing roof line.' },
  { file: 'IMG-20220227-WA0015.jpg', slug: 'dormer', title: 'Clad dormer', category: 'building', note: 'Loft dormer finished in anthracite cladding with lead flashing.' },
  { file: 'IMG-20220227-WA0017.jpg', slug: 'log-store', title: 'Brick log store', category: 'outdoor', note: 'Reclaimed brick store with timber shelves and a slate roof.' },
  { file: 'IMG-20220227-WA0014.jpg', slug: 'fireplace', title: 'Brick fireplace', category: 'building', note: 'Brick-lined chamber with a slate hearth and a timber beam.' },
  { file: 'IMG-20220227-WA0005.jpg', slug: 'kitchen-tall-units', title: 'Handleless kitchen', category: 'kitchens', note: 'Oak-effect tall units and a waterfall island mid-install.' },
  { file: 'IMG-20220227-WA0004.jpg', slug: 'kitchen-island', title: 'Kitchen island', category: 'kitchens', note: 'Waterfall-end island built in place, ready for its worktop.' },
  { file: 'IMG-20220227-WA0003.jpg', slug: 'kitchen-extension', title: 'Kitchen extension', category: 'kitchens', note: 'Rear extension with roof lights and bi-fold doors, kitchen going in.' },
  { file: 'IMG-20220227-WA0010.jpg', slug: 'u-shaped-kitchen', title: 'U-shaped kitchen', category: 'kitchens', note: 'Shaker units and quartz worktops, ready for the floor.' },
];

await mkdir(OUT, { recursive: true });
const manifest = [];

for (const p of PHOTOS) {
  const input = sharp(path.join(SRC, p.file)).rotate(); // honour EXIF orientation
  const meta = await input.metadata();
  const portrait = (meta.orientation ?? 1) >= 5;
  const w = portrait ? meta.height : meta.width;
  const h = portrait ? meta.width : meta.height;
  const widths = WIDTHS.filter((x) => x < w).concat(w <= WIDTHS.at(-1) ? [w] : []);

  for (const width of widths) {
    await input
      .clone()
      .resize({ width })
      .webp({ quality: 78 })
      .toFile(path.join(OUT, `${p.slug}-${width}.webp`));
  }
  // A tiny blurred placeholder, inlined while the real image loads.
  const tiny = await input.clone().resize({ width: 24 }).webp({ quality: 40 }).toBuffer();

  manifest.push({
    slug: p.slug,
    title: p.title,
    category: p.category,
    note: p.note,
    width: w,
    height: h,
    widths,
    placeholder: `data:image/webp;base64,${tiny.toString('base64')}`,
  });
  console.log(`✓ ${p.slug} (${w}×${h}) → ${widths.join(', ')}`);
}

await writeFile(path.join(root, 'src', 'projects.json'), JSON.stringify(manifest, null, 2));
console.log(`\nWrote ${manifest.length} projects to src/projects.json`);
