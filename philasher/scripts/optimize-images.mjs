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

// A job groups several photos of one project. Photos with `job` are shown
// together (Work cards open the whole set; repairs pair up as before/after).
const JOBS = [
  { slug: 'farmhouse-kitchen', title: 'Kitchen, larder & dining room', note: 'A painted in-frame kitchen with an oak-lined larder, dresser and drinks cabinet, all made to measure. Down at floor level there\'s a carved mouse in the plinth.' },
  { slug: 'orangery', title: 'Oak orangery', note: 'Oak frame and glazing on a reclaimed brick plinth, with vaulted oak trusses inside.' },
  { slug: 'cobbled-drive', title: 'Cobbled driveway & gates', note: 'Reclaimed setts laid from the lane to the garage, with reclaimed brick piers and a five-bar gate.' },
  { slug: 'gable-repair', title: 'Timber-framed gable', note: 'Rotten, peeling timbers and failed flashing next to the chimney, replaced, re-leaded and repainted.' },
  { slug: 'bay-repair', title: 'Bay window sill', note: 'A rotten sill and frame bottoms cut out and rebuilt in new timber, then sealed and painted.' },
];

// category: kitchens | joinery | outdoor | building | repairs | award
// gallery: false keeps a photo out of the gallery (the award certificate).
// stage: before | after pairs up a repair job.
// blur: boxes to blur (number plates, house names), as fractions of the
// image: [left, top, width, height]. The originals stay untouched.
const PHOTOS = [
  { file: 'kitchen-dining.jpg', slug: 'kitchen-dining', job: 'farmhouse-kitchen', title: 'Kitchen & dining room', category: 'kitchens', note: 'Painted in-frame units, an island and a dresser run under a new oak beam.' },
  { file: 'kitchen-island-oak.jpg', slug: 'kitchen-island-oak', job: 'farmhouse-kitchen', title: 'Island with oak block', category: 'kitchens', note: 'Freestanding island with a raised oak chopping block, slatted oak shelves and basket drawers.' },
  { file: 'kitchen-larder.jpg', slug: 'kitchen-larder', job: 'farmhouse-kitchen', title: 'Larder cupboards', category: 'joinery', note: 'Oak-lined larders with dovetailed, lettered drawers and spice racks in the doors.' },
  { file: 'kitchen-dresser.jpg', slug: 'kitchen-dresser', job: 'farmhouse-kitchen', title: 'Painted dresser', category: 'joinery', note: 'A built-in dresser set against the exposed brick, with a stone worktop.' },
  { file: 'kitchen-drinks-cabinet.jpg', slug: 'kitchen-drinks-cabinet', job: 'farmhouse-kitchen', title: 'Drinks cabinet', category: 'joinery', note: 'Bi-fold doors open onto lit glass shelves, a glass rack and a mirrored back.' },
  { file: 'kitchen-oak-beam.jpg', slug: 'kitchen-oak-beam', job: 'farmhouse-kitchen', title: 'Oak beam', category: 'joinery', note: 'A solid oak beam across the vaulted ceiling, doubling as a display shelf.' },
  { file: 'kitchen-mouse-plinth.jpg', slug: 'kitchen-mouse-plinth', job: 'farmhouse-kitchen', title: 'Mouse hole plinth', category: 'joinery', note: "A carved mouse peeking out of the kitchen plinth. There's another on the skirting." },
  { file: 'kitchen-mouse.jpg', slug: 'kitchen-mouse', job: 'farmhouse-kitchen', title: 'The mouse', category: 'joinery', note: 'A lettered plinth and a carved wooden mouse. The kind of detail that makes a kitchen.' },
  { file: 'orangery-outside.jpg', slug: 'orangery-outside', job: 'orangery', title: 'Oak orangery', category: 'building', note: 'Oak frame and glazing on a reclaimed brick plinth with stone sills, tied into the house.' },
  { file: 'orangery-inside.jpg', slug: 'orangery-inside', job: 'orangery', title: 'Orangery, inside', category: 'joinery', note: 'Vaulted oak trusses and a run of oak windows on three sides.' },
  { file: 'garden-wall.webp', slug: 'garden-wall', title: 'Reclaimed brick garden wall', category: 'outdoor', note: 'Reclaimed brick with blue-brick coping, piers and a sandstone step.' },
  { file: 'sage-kitchen.jpg', slug: 'sage-kitchen', title: 'Sage shaker kitchen', category: 'kitchens', note: 'Painted shaker units with a plinth and cornice, quartz worktops and a range cooker.' },
  { file: 'oak-porch.jpg', slug: 'oak-porch', title: 'Oak porch', category: 'joinery', note: 'An oak porch with curved braces and a slate roof, on a reclaimed brick cottage.' },
  { file: 'timber-gable-before.jpg', slug: 'timber-gable-before', job: 'gable-repair', stage: 'before', title: 'Timber gable: before', category: 'repairs', note: 'Peeling, rotten timbers and failed lead flashing where the gable meets the roof.' },
  { file: 'timber-gable.jpg', slug: 'timber-gable', job: 'gable-repair', stage: 'after', title: 'Timber gable: after', category: 'repairs', note: 'New timbers, new lead flashing and fresh black-and-white paint.' },
  { file: 'bay-sill-before.jpg', slug: 'bay-sill-before', job: 'bay-repair', stage: 'before', title: 'Bay window sill: before', category: 'repairs', note: 'Rotten sill and frame bottoms cut out, ready for new timber.' },
  { file: 'bay-sill-after.jpg', slug: 'bay-sill-after', job: 'bay-repair', stage: 'after', title: 'Bay window sill: after', category: 'repairs', note: 'A new sill and repaired sash frames, sealed and painted.' },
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
  { file: 'IMG-20220227-WA0021.jpg', slug: 'cobbled-drive', job: 'cobbled-drive', blur: [[0.389, 0.418, 0.047, 0.027], [0.641, 0.436, 0.066, 0.029]], title: 'Cobbled driveway & gate', category: 'building', note: 'Tumbled setts, reclaimed brick piers and a five-bar gate.' },
  { file: 'IMG-20220227-WA0018.jpg', slug: 'driveway-entrance', job: 'cobbled-drive', blur: [[0.280, 0.503, 0.05, 0.025], [0.664, 0.356, 0.047, 0.023]], title: 'Driveway entrance', category: 'building', note: 'Brick piers and a curved apron of setts out to the lane.' },
  { file: 'driveway-garage.jpg', slug: 'driveway-garage', job: 'cobbled-drive', blur: [[0, 0.44, 0.025, 0.06]], title: 'Driveway & garage', category: 'building', note: 'Reclaimed setts run up to the garage and round to the patio, with a sandstone apron.' },
  { file: 'IMG-20220227-WA0016.jpg', slug: 'extension', title: 'Single-storey extension', category: 'building', note: 'Brick extension tied into the existing roof line.' },
  { file: 'IMG-20220227-WA0015.jpg', slug: 'dormer', title: 'Clad dormer', category: 'building', note: 'Loft dormer finished in anthracite cladding with lead flashing.' },
  { file: 'IMG-20220227-WA0017.jpg', slug: 'log-store', title: 'Brick log store', category: 'outdoor', note: 'Reclaimed brick store with timber shelves and a slate roof.' },
  { file: 'IMG-20220227-WA0014.jpg', slug: 'fireplace', title: 'Brick fireplace', category: 'building', note: 'Brick-lined chamber with a slate hearth and a timber beam.' },
  { file: 'IMG-20220227-WA0005.jpg', slug: 'kitchen-tall-units', title: 'Handleless kitchen', category: 'kitchens', note: 'Oak-effect tall units and a waterfall island mid-install.' },
  { file: 'IMG-20220227-WA0004.jpg', slug: 'kitchen-island', title: 'Kitchen island', category: 'kitchens', note: 'Waterfall-end island built in place, ready for its worktop.' },
  { file: 'IMG-20220227-WA0003.jpg', slug: 'kitchen-extension', title: 'Kitchen extension', category: 'kitchens', note: 'Rear extension with roof lights and bi-fold doors, kitchen going in.' },
  { file: 'IMG-20220227-WA0010.jpg', slug: 'u-shaped-kitchen', title: 'U-shaped kitchen', category: 'kitchens', note: 'Shaker units and quartz worktops, ready for the floor.' },
  { file: 'award-certificate.jpg', slug: 'award-certificate', gallery: false, title: 'LABC Built in Quality Award 2009', category: 'award', note: 'Best Domestic Extension. Awarded by Warrington, Cheshire West and Chester, and Cheshire East councils.' },
];

/** Heavily blur each box (fractions of the image) and return the image as a buffer. */
async function blurBoxes(img, boxes) {
  const { data, info } = await img.toBuffer({ resolveWithObject: true });
  const patches = [];
  for (const [l, t, w, h] of boxes) {
    const box = {
      left: Math.round(l * info.width),
      top: Math.round(t * info.height),
      width: Math.max(4, Math.round(w * info.width)),
      height: Math.max(4, Math.round(h * info.height)),
    };
    box.width = Math.min(box.width, info.width - box.left);
    box.height = Math.min(box.height, info.height - box.top);
    // pixelate, then blur, so nothing can be sharpened back
    const small = await sharp(data).extract(box).resize(4, 2, { fit: 'fill' }).toBuffer();
    const input = await sharp(small).resize(box.width, box.height, { fit: 'fill', kernel: 'cubic' }).blur(6).toBuffer();
    patches.push({ input, left: box.left, top: box.top });
  }
  return sharp(data).composite(patches).jpeg({ quality: 95 }).toBuffer();
}

await mkdir(OUT, { recursive: true });
const manifest = [];

for (const p of PHOTOS) {
  let input = sharp(path.join(SRC, p.file)).rotate(); // honour EXIF orientation
  if (p.blur) input = sharp(await blurBoxes(input, p.blur));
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
    ...(p.job && { job: p.job, jobTitle: JOBS.find((j) => j.slug === p.job).title }),
    ...(p.stage && { stage: p.stage }),
    ...(p.gallery === false && { gallery: false }),
    width: w,
    height: h,
    widths,
    placeholder: `data:image/webp;base64,${tiny.toString('base64')}`,
  });
  console.log(`✓ ${p.slug} (${w}×${h}) → ${widths.join(', ')}`);
}

await writeFile(path.join(root, 'src', 'projects.json'), JSON.stringify(manifest, null, 2));
await writeFile(path.join(root, 'src', 'jobs.json'), JSON.stringify(JOBS, null, 2));
console.log(`\nWrote ${manifest.length} projects to src/projects.json`);
