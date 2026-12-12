import type {
  ContrastMetrics,
  HslColor,
  LabColor,
  PaletteSwatch,
  RgbColor,
  RoleMapping,
  TailwindExportFormat,
} from '../types/palette';

const SEMANTIC_ROLE_NAMES = [
  'canvas',
  'surface',
  'primary',
  'secondary',
  'accent',
  'muted',
  'ink',
  'highlight',
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function rgbToHex({r, g, b}: RgbColor): string {
  const toHex = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHsl({r, g, b}: RgbColor): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function rgbToLab({r, g, b}: RgbColor): LabColor {
  const linearize = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };

  const rl = linearize(r);
  const gl = linearize(g);
  const bl = linearize(b);

  // sRGB to XYZ (D65)
  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175) / 1.0;
  const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

  const f = (t: number) =>
    t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;

  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

function labDistSq(c1: LabColor, c2: LabColor): number {
  const dl = c1.l - c2.l;
  const da = c1.a - c2.a;
  const db = c1.b - c2.b;
  return dl * dl + da * da + db * db;
}

export function getRelativeLuminance(hex: string): number {
  const {r, g, b} = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastMetrics(fgHex: string, bgHex: string): ContrastMetrics {
  const l1 = getRelativeLuminance(fgHex);
  const l2 = getRelativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = (lighter + 0.05) / (darker + 0.05);

  const aaaNormal = ratio >= 7;
  const aaNormal = ratio >= 4.5;
  const aaaLarge = ratio >= 4.5;
  const aaLarge = ratio >= 3;

  let grade: ContrastMetrics['grade'] = 'Fail';
  if (aaaNormal) {
    grade = 'AAA Pass';
  } else if (aaNormal) {
    grade = 'AA Pass';
  } else if (aaLarge) {
    grade = 'AA Large';
  }

  return {
    ratio,
    formattedRatio: `${ratio.toFixed(2)}:1`,
    aaNormal,
    aaaNormal,
    aaLarge,
    aaaLarge,
    grade,
  };
}

export function getReadableTextColor(bgHex: string): '#0F172A' | '#FFFFFF' {
  const whiteContrast = getContrastMetrics('#FFFFFF', bgHex).ratio;
  const darkContrast = getContrastMetrics('#0F172A', bgHex).ratio;
  return whiteContrast >= darkContrast ? '#FFFFFF' : '#0F172A';
}

interface SamplePoint {
  rgb: RgbColor;
  lab: LabColor;
  x: number;
  y: number;
}

/**
 * Samples a 3x3 region around a normalized (x, y) coordinate on the canvas
 * to avoid JPEG artifact noise when dragging sample pins.
 */
export function samplePixelHex(
  canvas: HTMLCanvasElement,
  normX: number,
  normY: number
): string {
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  if (!ctx || canvas.width === 0 || canvas.height === 0) {
    return '#64748B';
  }

  const cx = clamp(Math.round(normX * (canvas.width - 1)), 0, canvas.width - 1);
  const cy = clamp(Math.round(normY * (canvas.height - 1)), 0, canvas.height - 1);

  const startX = Math.max(0, cx - 1);
  const startY = Math.max(0, cy - 1);
  const endX = Math.min(canvas.width - 1, cx + 1);
  const endY = Math.min(canvas.height - 1, cy + 1);
  const width = endX - startX + 1;
  const height = endY - startY + 1;

  const data = ctx.getImageData(startX, startY, width, height).data;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 20) {
      rSum += data[i];
      gSum += data[i + 1];
      bSum += data[i + 2];
      count++;
    }
  }

  if (count === 0) {
    return '#64748B';
  }

  return rgbToHex({
    r: rSum / count,
    g: gSum / count,
    b: bSum / count,
  });
}

function assignSemanticNames(
  rawSwatches: Array<{
    hex: string;
    x: number;
    y: number;
    prominence: number;
    locked?: boolean;
    id?: string;
    name?: string;
  }>
): PaletteSwatch[] {
  const usedNames = new Set<string>();
  const result: Array<PaletteSwatch | null> = rawSwatches.map(() => null);

  // Preserve names on locked swatches first
  rawSwatches.forEach((s, idx) => {
    if (s.locked && s.name) {
      const clean = sanitizeTokenName(s.name) || `color-${idx + 1}`;
      usedNames.add(clean);
      result[idx] = {
        id: s.id ?? `swatch-${idx + 1}`,
        name: clean,
        hex: s.hex,
        x: s.x,
        y: s.y,
        prominence: s.prominence,
        locked: true,
      };
    }
  });

  // Analyze unlocked swatches by luminance & chroma to assign intuitive web roles
  const unlockedIndices = rawSwatches
    .map((_, idx) => idx)
    .filter((idx) => result[idx] === null);

  const stats = unlockedIndices.map((idx) => {
    const rgb = hexToRgb(rawSwatches[idx].hex);
    const hsl = rgbToHsl(rgb);
    const lum = getRelativeLuminance(rawSwatches[idx].hex);
    return {idx, hsl, lum, prominence: rawSwatches[idx].prominence};
  });

  const assignRole = (predicate: () => number | undefined, roleName: string) => {
    if (usedNames.has(roleName)) return;
    const pickedIdx = predicate();
    if (pickedIdx === undefined || result[pickedIdx] !== null) return;
    const item = rawSwatches[pickedIdx];
    usedNames.add(roleName);
    result[pickedIdx] = {
      id: item.id ?? `swatch-${pickedIdx + 1}`,
      name: roleName,
      hex: item.hex,
      x: item.x,
      y: item.y,
      prominence: item.prominence,
      locked: Boolean(item.locked),
    };
  };

  // Darkest for ink
  assignRole(() => {
    const available = stats.filter((s) => result[s.idx] === null);
    if (available.length === 0) return undefined;
    return [...available].sort((a, b) => a.lum - b.lum)[0].idx;
  }, 'ink');

  // Lightest for canvas
  assignRole(() => {
    const available = stats.filter((s) => result[s.idx] === null);
    if (available.length === 0) return undefined;
    return [...available].sort((a, b) => b.lum - a.lum)[0].idx;
  }, 'canvas');

  // Most chromatic prominent color for primary
  assignRole(() => {
    const available = stats.filter((s) => result[s.idx] === null);
    if (available.length === 0) return undefined;
    return [...available].sort(
      (a, b) =>
        b.hsl.s * 0.7 + b.prominence * 0.6 - (a.hsl.s * 0.7 + a.prominence * 0.6)
    )[0].idx;
  }, 'primary');

  // Second most chromatic for accent
  assignRole(() => {
    const available = stats.filter((s) => result[s.idx] === null);
    if (available.length === 0) return undefined;
    return [...available].sort((a, b) => b.hsl.s - a.hsl.s)[0].idx;
  }, 'accent');

  // Remaining slots get clean web token names
  const fallbackPool = SEMANTIC_ROLE_NAMES.filter((name) => !usedNames.has(name));
  let fallbackCursor = 0;

  unlockedIndices.forEach((idx) => {
    if (result[idx] !== null) return;
    const item = rawSwatches[idx];
    let name = fallbackPool[fallbackCursor++];
    if (!name) {
      let counter = 1;
      while (usedNames.has(`tone-${counter}`)) counter++;
      name = `tone-${counter}`;
    }
    usedNames.add(name);
    result[idx] = {
      id: item.id ?? `swatch-${idx + 1}`,
      name,
      hex: item.hex,
      x: item.x,
      y: item.y,
      prominence: item.prominence,
      locked: Boolean(item.locked),
    };
  });

  return result.filter((item): item is PaletteSwatch => item !== null);
}

/**
 * Extracts k (5-8) prominent perceptually distinct colors from a loaded image
 * using deterministic K-Means++ in CIELAB space and locates authentic pixel coordinates
 * for each draggable pin.
 */
export function extractDominantPalette(
  sourceCanvas: HTMLCanvasElement,
  count: number,
  lockedSwatches: PaletteSwatch[] = []
): PaletteSwatch[] {
  const targetCount = clamp(count, 5, 8);
  const preserved = lockedSwatches.slice(0, targetCount);
  const remainingCount = targetCount - preserved.length;

  if (remainingCount <= 0) {
    return preserved;
  }

  // Downscale for fast perceptual clustering (< 30ms)
  const maxDim = 140;
  const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(1, Math.round(sourceCanvas.width * scale));
  const h = Math.max(1, Math.round(sourceCanvas.height * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const ctx = workCanvas.getContext('2d', {willReadFrequently: true});
  if (!ctx) {
    return preserved;
  }

  ctx.drawImage(sourceCanvas, 0, 0, w, h);
  const {data} = ctx.getImageData(0, 0, w, h);

  const points: SamplePoint[] = [];
  const step = Math.max(1, Math.floor((w * h) / 4000));

  for (let i = 0; i < w * h; i += step) {
    const offset = i * 4;
    if (data[offset + 3] < 128) continue;
    const rgb: RgbColor = {
      r: data[offset],
      g: data[offset + 1],
      b: data[offset + 2],
    };
    const px = i % w;
    const py = Math.floor(i / w);
    points.push({
      rgb,
      lab: rgbToLab(rgb),
      x: (px + 0.5) / w,
      y: (py + 0.5) / h,
    });
  }

  if (points.length === 0) {
    return preserved;
  }

  // Deterministic K-Means++ seeding (furthest-point selection in Lab space)
  // Seed with locked swatch colors first so new clusters avoid duplicating them
  const lockedLabs = preserved.map((s) => rgbToLab(hexToRgb(s.hex)));
  const centroids: LabColor[] = [];

  if (lockedLabs.length === 0) {
    // Pick the pixel closest to image center-weighted chroma or median brightness
    let bestSeed = points[0];
    let bestScore = -1;
    for (let i = 0; i < points.length; i += 3) {
      const p = points[i];
      const chroma = Math.hypot(p.lab.a, p.lab.b);
      const centerBonus = 1 - Math.hypot(p.x - 0.5, p.y - 0.5);
      const score = chroma * 0.6 + centerBonus * 20;
      if (score > bestScore) {
        bestScore = score;
        bestSeed = p;
      }
    }
    centroids.push({...bestSeed.lab});
  }

  while (centroids.length < remainingCount) {
    const existingCenters = [...lockedLabs, ...centroids];
    let furthestPoint = points[0];
    let maxMinDist = -1;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let minDist = Infinity;
      for (let c = 0; c < existingCenters.length; c++) {
        const d = labDistSq(p.lab, existingCenters[c]);
        if (d < minDist) minDist = d;
      }
      if (minDist > maxMinDist) {
        maxMinDist = minDist;
        furthestPoint = p;
      }
    }
    centroids.push({...furthestPoint.lab});
  }

  // K-Means iterations (fixed 12 iterations is plenty for Lab convergence)
  const assignments = new Int32Array(points.length);
  const allCenters = [...lockedLabs, ...centroids];
  const lockedOffset = lockedLabs.length;

  for (let iter = 0; iter < 12; iter++) {
    const sumL = new Float64Array(centroids.length);
    const sumA = new Float64Array(centroids.length);
    const sumB = new Float64Array(centroids.length);
    const counts = new Int32Array(centroids.length);

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < allCenters.length; c++) {
        const d = labDistSq(p.lab, allCenters[c]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      assignments[i] = bestIdx;
      if (bestIdx >= lockedOffset) {
        const ci = bestIdx - lockedOffset;
        sumL[ci] += p.lab.l;
        sumA[ci] += p.lab.a;
        sumB[ci] += p.lab.b;
        counts[ci]++;
      }
    }

    for (let ci = 0; ci < centroids.length; ci++) {
      if (counts[ci] > 0) {
        centroids[ci].l = sumL[ci] / counts[ci];
        centroids[ci].a = sumA[ci] / counts[ci];
        centroids[ci].b = sumB[ci] / counts[ci];
        allCenters[lockedOffset + ci] = centroids[ci];
      }
    }
  }

  // Find authentic representative pin coordinates for each discovered cluster
  const clusterCounts = new Int32Array(allCenters.length);
  for (let i = 0; i < assignments.length; i++) {
    clusterCounts[assignments[i]]++;
  }

  const totalPoints = points.length || 1;
  const discoveredRaw: Array<{
    hex: string;
    x: number;
    y: number;
    prominence: number;
    locked: boolean;
  }> = [];

  for (let ci = 0; ci < centroids.length; ci++) {
    const globalIdx = lockedOffset + ci;
    const center = centroids[ci];
    let bestPoint: SamplePoint | null = null;
    let bestScore = Infinity;

    for (let i = 0; i < points.length; i++) {
      if (assignments[i] !== globalIdx) continue;
      const p = points[i];
      const colorDist = labDistSq(p.lab, center);
      // Gently penalize points right on the extreme border (<6% edge margin)
      const edgePenalty =
        p.x < 0.06 || p.x > 0.94 || p.y < 0.06 || p.y > 0.94 ? 35 : 0;
      const score = colorDist + edgePenalty;
      if (score < bestScore) {
        bestScore = score;
        bestPoint = p;
      }
    }

    if (!bestPoint) {
      bestPoint = points[Math.floor((ci / centroids.length) * points.length)];
    }

    const sampledHex = samplePixelHex(sourceCanvas, bestPoint.x, bestPoint.y);
    const prominence = Math.max(
      1,
      Math.round((clusterCounts[globalIdx] / totalPoints) * 100)
    );

    discoveredRaw.push({
      hex: sampledHex,
      x: clamp(bestPoint.x, 0.04, 0.96),
      y: clamp(bestPoint.y, 0.04, 0.96),
      prominence,
      locked: false,
    });
  }

  // Sort newly discovered swatches by prominence descending
  discoveredRaw.sort((a, b) => b.prominence - a.prominence);

  // Merge preserved locked swatches + discovered swatches
  const combined = [
    ...preserved.map((s) => ({...s})),
    ...discoveredRaw,
  ];

  // Normalize prominence sum cleanly toward 100
  const sumProm = combined.reduce((acc, s) => acc + s.prominence, 0) || 1;
  const normalized = combined.map((s) => ({
    ...s,
    prominence: Math.max(1, Math.round((s.prominence / sumProm) * 100)),
  }));

  return assignSemanticNames(normalized).map((swatch, index) => ({
    ...swatch,
    id: swatch.locked ? swatch.id : `swatch-${index + 1}-${swatch.hex.slice(1)}`,
  }));
}

export function sanitizeTokenName(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function getExportTokenKey(
  swatch: PaletteSwatch,
  index: number,
  prefix: string,
  usedKeys: Set<string>
): string {
  const baseName = sanitizeTokenName(swatch.name) || `color-${index + 1}`;
  const cleanPrefix = sanitizeTokenName(prefix);
  const candidate = cleanPrefix ? `${cleanPrefix}-${baseName}` : baseName;

  if (!usedKeys.has(candidate)) {
    usedKeys.add(candidate);
    return candidate;
  }

  let suffix = 2;
  while (usedKeys.has(`${candidate}-${suffix}`)) {
    suffix++;
  }
  const uniqueKey = `${candidate}-${suffix}`;
  usedKeys.add(uniqueKey);
  return uniqueKey;
}

export function generateTailwindExport(
  swatches: PaletteSwatch[],
  format: TailwindExportFormat,
  prefix: string
): string {
  const usedKeys = new Set<string>();
  const entries = swatches.map((swatch, idx) => ({
    key: getExportTokenKey(swatch, idx, prefix, usedKeys),
    hex: swatch.hex.toUpperCase(),
  }));

  if (format === 'v4') {
    const lines = entries.map((e) => `  --color-${e.key}: ${e.hex};`);
    return `@import "tailwindcss";\n\n@theme {\n${lines.join('\n')}\n}`;
  }

  const lines = entries.map((e) => `        "${e.key}": "${e.hex}",`);
  return `/** @type {import('tailwindcss').Config} */\nexport default {\n  theme: {\n    extend: {\n      colors: {\n${lines.join('\n')}\n      },\n    },\n  },\n};`;
}

/**
 * Picks balanced default UI preview roles from the extracted palette,
 * maximizing ink-to-background WCAG legibility and chroma for primary CTA.
 */
export function buildInitialRoleMapping(swatches: PaletteSwatch[]): RoleMapping {
  if (swatches.length === 0) {
    return {
      background: '',
      surface: '',
      ink: '',
      primary: '',
      accent: '',
    };
  }

  const enriched = swatches.map((s) => {
    const rgb = hexToRgb(s.hex);
    const hsl = rgbToHsl(rgb);
    const lum = getRelativeLuminance(s.hex);
    return {swatch: s, hsl, lum};
  });

  const sortedByLumDesc = [...enriched].sort((a, b) => b.lum - a.lum);
  const lightest = sortedByLumDesc[0].swatch;
  const darkest = sortedByLumDesc[sortedByLumDesc.length - 1].swatch;
  const secondLightest = sortedByLumDesc[1]?.swatch ?? lightest;

  // Prefer the most saturated mid-range color for primary CTA
  const remainingForBrand = enriched.filter(
    (e) => e.swatch.id !== lightest.id && e.swatch.id !== darkest.id
  );
  const byChroma = [...(remainingForBrand.length > 0 ? remainingForBrand : enriched)].sort(
    (a, b) => b.hsl.s - a.hsl.s
  );

  const primary = byChroma[0]?.swatch ?? darkest;
  const accent =
    byChroma.find((e) => e.swatch.id !== primary.id)?.swatch ??
    sortedByLumDesc[Math.min(2, sortedByLumDesc.length - 1)].swatch;

  const surface =
    secondLightest.id !== primary.id
      ? secondLightest
      : sortedByLumDesc.find((e) => e.swatch.id !== lightest.id)?.swatch ?? lightest;

  return {
    background: lightest.id,
    surface: surface.id,
    ink: darkest.id,
    primary: primary.id,
    accent: accent.id,
  };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
