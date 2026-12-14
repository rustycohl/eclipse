import { EnemyArchetypeId } from '../game/types';

/**
 * Crisp pixel-art sprite matrices rendered to cached offscreen canvases
 * with imageSmoothingEnabled = false for authentic modern noir-futurist pixel art.
 */

const spriteCache = new Map<string, HTMLCanvasElement>();

function buildPixelCanvas(
  grid: string[],
  palette: Record<string, string>,
  scale = 1
): HTMLCanvasElement {
  const h = grid.length;
  const w = grid[0].length;
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

// 14x14 Operative Pixel Sprite (Trenchcoat / Noir Visor Tactical Agent)
const OPERATIVE_GRID = [
  '....OOOOOO....',
  '...OHHHHHHO...',
  '...OHVVVVHO...',
  '...OHSSSSH0...',
  '....OOOOOO....',
  '..OOCCCCCCOO..',
  '.OCCAAACCCCOO.',
  '.OCCAAACCGGGO.',
  '.OCCCCCCCCGGO.',
  '..OCCCCCCCOO..',
  '..OOCCOOCCOO..',
  '...OCC..CCO...',
  '...OBB..BBO...',
  '...OOO..OOO...',
];

// 14x14 Mind-Leech (Skittering pink/obsidian neural parasite)
const MIND_LEECH_GRID = [
  '..............',
  '....OOOOOO....',
  '..OOBBBBBBOO..',
  '.OBBEEEEEEBBO.',
  '.OBBPPPPPBBBO.',
  'OOBBBBBBBBBBOO',
  'O.OOBBBBBBOO.O',
  'O..OB.OO.BO..O',
  '..OO..OO..OO..',
  '.O...O..O...O.',
  '.....O..O.....',
  '..............',
  '..............',
  '..............',
];

// 14x14 Bile-Drifter (Hovering emerald acid bio-sac)
const BILE_DRIFTER_GRID = [
  '....OOOOOO....',
  '..OOGGGGGGOO..',
  '.OGGLLLLLLGGO.',
  '.OGGEEGGEEGGO.',
  'OOGGGGGGGGGGOO',
  'OGGGLLLLLLGGGO',
  '.OOGGGGGGGGOO.',
  '..OOGGGGGGOO..',
  '...O.O..O.O...',
  '..O..O..O..O..',
  '..O..O..O..O..',
  '.....O..O.....',
  '..............',
  '..............',
];

// 14x14 Rift Trooper (Armored teal extradimensional soldier)
const RIFT_TROOPER_GRID = [
  '....OOOOOO....',
  '...OTTTTTTO...',
  '..OTTEEEETTO..',
  '...OTTTTTTO...',
  '..OOTTTTTTOO..',
  '.OTTAAATTTTOO.',
  '.OTTAATTTGGGO.',
  '.OTTTTTTTTGGO.',
  '..OTTTTTTTOO..',
  '...OTTOOTTO...',
  '...OTT..TTO...',
  '...OBB..BBO...',
  '...OOO..OOO...',
  '..............',
];

// 14x14 Obsidian Hulk (Bulky amber/obsidian heavy juggernaut)
const OBSIDIAN_HULK_GRID = [
  '...OOOOOOOO...',
  '..OODDDDDDOO..',
  '.ODDEEEEEEDDO.',
  'OODDDDDDDDDDOO',
  'ODDAADDDDAADDO',
  'ODDDDDDDDDDGGO',
  'ODDDAAADDDGGGO',
  'ODDDDDDDDDDGGO',
  '.OODDDDDDDDOO.',
  '..ODDOOOODDO..',
  '..ODDO..ODDO..',
  '.OODDO..ODDOO.',
  '.OOOOO..OOOOO.',
  '..............',
];

// 14x14 Nexus Overseer (Crowned amber/teal hive commander)
const OVERSEER_GRID = [
  '..O..OOOO..O..',
  '..OOOGGGGOOO..',
  '...OGEEEEGO...',
  '..OOGGGGGGOO..',
  '.OGGTTTTTTGGO.',
  'OOGGTTTTTTGGOO',
  '.OGGAAATAAGGO.',
  '..OOGGGGGGOO..',
  '...OGGGGGGO...',
  '..OG.OGGO.GO..',
  '..O..OGGO..O..',
  '.....O..O.....',
  '..............',
  '..............',
];

export function getOperativeSprite(armorColor: string, visorColor: string, flashWhite = false): HTMLCanvasElement {
  const key = `op_${armorColor}_${visorColor}_${flashWhite ? '1' : '0'}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const pal: Record<string, string> = flashWhite
    ? { O: '#FFFFFF', H: '#FFFFFF', V: '#FFFFFF', S: '#FFFFFF', '0': '#FFFFFF', C: '#FFFFFF', A: '#FFFFFF', G: '#FFFFFF', B: '#FFFFFF' }
    : {
        O: '#07090E',
        H: '#2A3347',
        V: visorColor,
        S: '#D4A373',
        '0': '#07090E',
        C: '#1E2636',
        A: armorColor,
        G: '#CBD5E1',
        B: '#111520',
      };
  const canvas = buildPixelCanvas(OPERATIVE_GRID, pal, 2);
  spriteCache.set(key, canvas);
  return canvas;
}

export function getEnemySprite(arch: EnemyArchetypeId, flashWhite = false): HTMLCanvasElement {
  const key = `en_${arch}_${flashWhite ? '1' : '0'}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  let grid = RIFT_TROOPER_GRID;
  let pal: Record<string, string> = {};

  if (arch === 'mind_leech') {
    grid = MIND_LEECH_GRID;
    pal = { O: '#09070F', B: '#5B1A43', P: '#EC4899', E: '#FDE047' };
  } else if (arch === 'bile_drifter') {
    grid = BILE_DRIFTER_GRID;
    pal = { O: '#06120E', G: '#0F6A4F', L: '#34D399', E: '#FEF08A' };
  } else if (arch === 'rift_trooper') {
    grid = RIFT_TROOPER_GRID;
    pal = { O: '#070C14', T: '#1A3B52', A: '#38BDF8', E: '#5EEAD4', G: '#2DD4BF', B: '#0F1F2E' };
  } else if (arch === 'obsidian_hulk') {
    grid = OBSIDIAN_HULK_GRID;
    pal = { O: '#09070A', D: '#2D2129', A: '#F97316', E: '#FDE047', G: '#FB923C' };
  } else {
    grid = OVERSEER_GRID;
    pal = { O: '#080A10', G: '#B45309', T: '#2DD4BF', A: '#F59E0B', E: '#FEF9C3' };
  }

  if (flashWhite) {
    pal = Object.fromEntries(Object.keys(pal).map((k) => [k, '#FFFFFF']));
  }

  const canvas = buildPixelCanvas(grid, pal, 2);
  spriteCache.set(key, canvas);
  return canvas;
}

/**
 * Generates a deterministic 16x16 Noir Pixel-Art Portrait Data URL for operative cards.
 */
const portraitCache = new Map<number, string>();

export function getOperativePortraitUrl(seed: number): string {
  const cached = portraitCache.get(seed);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const bgColors = ['#131A29', '#191D2B', '#14212B', '#1F1B29'];
  const skinTones = ['#E2B49A', '#C68E6E', '#8D5B4C', '#F0C9B1', '#A67256'];
  const hairColors = ['#181B24', '#3D271E', '#78350F', '#CBD5E1', '#273043'];
  const coatColors = ['#1E293B', '#334155', '#2B2438', '#1C2E35'];
  const accentColors = ['#F59E0B', '#38BDF8', '#10B981', '#F97316'];

  const bg = bgColors[seed % bgColors.length];
  const skin = skinTones[(seed >> 1) % skinTones.length];
  const hair = hairColors[(seed >> 2) % hairColors.length];
  const coat = coatColors[(seed >> 3) % coatColors.length];
  const accent = accentColors[(seed * 3) % accentColors.length];
  const hasHat = seed % 3 === 0;
  const hasVisor = seed % 2 === 0;

  // Rain-lit noir backdrop
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 16, 16);
  // Subtle sodium amber backlight glow on one edge
  ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
  ctx.fillRect(12, 0, 4, 16);

  // Coat shoulders & collar
  ctx.fillStyle = coat;
  ctx.fillRect(2, 11, 12, 5);
  ctx.fillStyle = '#0B0F18';
  ctx.fillRect(6, 12, 4, 4);
  ctx.fillStyle = accent;
  ctx.fillRect(7, 13, 2, 3);

  // Neck & Head
  ctx.fillStyle = skin;
  ctx.fillRect(6, 10, 4, 2);
  ctx.fillRect(4, 4, 8, 7);
  // Jaw shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(4, 9, 8, 2);

  // Hair or Noir Fedora
  ctx.fillStyle = hair;
  if (hasHat) {
    ctx.fillStyle = '#141824';
    ctx.fillRect(2, 3, 12, 2);
    ctx.fillRect(4, 1, 8, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(4, 3, 8, 1);
  } else {
    ctx.fillRect(4, 2, 8, 3);
    ctx.fillRect(3, 4, 2, 4);
    ctx.fillRect(11, 4, 2, 3);
  }

  // Eyes / Tactical Noir Visor
  if (hasVisor) {
    ctx.fillStyle = '#090D16';
    ctx.fillRect(4, 6, 8, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(5, 6, 2, 1);
    ctx.fillRect(9, 6, 2, 1);
  } else {
    ctx.fillStyle = '#0B0E17';
    ctx.fillRect(5, 6, 2, 1);
    ctx.fillRect(9, 6, 2, 1);
  }

  const url = c.toDataURL();
  portraitCache.set(seed, url);
  return url;
}
