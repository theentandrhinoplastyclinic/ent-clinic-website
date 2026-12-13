// Webpage hero & primary surface color: #142A1E -> rgb(20, 42, 30)
const PAGE_BG_R = 20;
const PAGE_BG_G = 42;
const PAGE_BG_B = 30;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Empty file data'));
      }
    };
    reader.readAsDataURL(file);
  });
}

function perceptualDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const lumDiff = Math.sqrt(0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
  // Chroma difference helps protect warm skin tones against neutral studio walls
  const c1x = r1 - g1;
  const c1y = b1 - g1;
  const c2x = r2 - g2;
  const c2y = b2 - g2;
  const chromaDiff = Math.hypot(c1x - c2x, c1y - c2y) * 0.55;
  return lumDiff + chromaDiff;
}

function isWarmSkinTone(r: number, g: number, b: number): boolean {
  return r > 95 && g > 55 && r > g + 12 && g > b + 6 && r - b > 24;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx];
}

function exportCanvasTransparent(canvas: HTMLCanvasElement): string {
  const webp = canvas.toDataURL('image/webp', 0.92);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/png');
}

function runFloodRemoval(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  grad: Float32Array,
  anchorColors: [number, number, number][],
  bgR: number,
  bgG: number,
  bgB: number,
  maxGlobalDist: number,
  stepLimit: number,
  edgeStop: number
): {mask: Uint8Array; removedCount: number} {
  const total = w * h;
  const mask = new Uint8Array(total);
  const seedAnchorIdx = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const bgIsNeutral = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB) < 28;

  const getNearestAnchorIdx = (x: number, y: number): number => {
    if (y < h * 0.35) {
      if (x < w * 0.33) return 0; // top-left
      if (x > w * 0.67) return 2; // top-right
      return 1; // top-center
    }
    return x < w * 0.5 ? 3 : 4; // mid-left / mid-right
  };

  const trySeed = (x: number, y: number) => {
    const idx = y * w + x;
    if (mask[idx]) return;
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    if (bgIsNeutral && isWarmSkinTone(r, g, b)) return;
    const aIdx = getNearestAnchorIdx(x, y);
    const [ar, ag, ab] = anchorColors[aIdx];
    const dAnchor = perceptualDist(r, g, b, ar, ag, ab);
    const dMedian = perceptualDist(r, g, b, bgR, bgG, bgB);
    if (Math.min(dAnchor, dMedian) <= maxGlobalDist * 1.05) {
      mask[idx] = 1;
      seedAnchorIdx[idx] = dAnchor <= dMedian ? aIdx : 5;
      queue[tail++] = idx;
    }
  };

  // Seed along top border, left upper 88%, right upper 88%
  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    if (h > 2) trySeed(x, 1);
  }
  const sideMaxY = Math.floor(h * 0.88);
  for (let y = 0; y < sideMaxY; y++) {
    trySeed(0, y);
    if (w > 2) trySeed(w - 1, y);
  }

  const dx = [-1, 1, 0, 0];
  const dy = [0, 0, -1, 1];

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % w;
    const cy = (curr - cx) / w;
    const co = curr * 4;
    const cr = data[co];
    const cg = data[co + 1];
    const cb = data[co + 2];
    const aIdx = seedAnchorIdx[curr];
    const [ar, ag, ab] = aIdx < 5 ? anchorColors[aIdx] : [bgR, bgG, bgB];

    for (let k = 0; k < 4; k++) {
      const nx = cx + dx[k];
      const ny = cy + dy[k];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (mask[nIdx]) continue;

      const no = nIdx * 4;
      const nr = data[no];
      const ng = data[no + 1];
      const nb = data[no + 2];

      if (bgIsNeutral && isWarmSkinTone(nr, ng, nb)) continue;

      const dStep = perceptualDist(cr, cg, cb, nr, ng, nb);
      if (dStep > stepLimit) continue;

      const dAnchor = perceptualDist(nr, ng, nb, ar, ag, ab);
      const dMedian = perceptualDist(nr, ng, nb, bgR, bgG, bgB);
      const bestDist = Math.min(dAnchor, dMedian);
      if (bestDist > maxGlobalDist) continue;

      if (grad[nIdx] > edgeStop && bestDist > 16) continue;

      mask[nIdx] = 1;
      seedAnchorIdx[nIdx] = aIdx;
      queue[tail++] = nIdx;
    }
  }

  return {mask, removedCount: tail};
}

/**
 * Automatically matches the portrait photo background to the webpage background
 * (#142A1E matte forest green) by removing uniform/studio backgrounds cleanly
 * with edge feathering and halo decontamination so the page surface shows through.
 */
export async function matchPhotoBackgroundToPage(
  source: File | string
): Promise<string> {
  const rawUrl = typeof source === 'string' ? source : await readFileAsDataUrl(source);
  const img = await loadImage(rawUrl);

  const maxDim = 1040;
  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const w = Math.max(1, Math.round((img.width || 600) * scale));
  const h = Math.max(1, Math.round((img.height || 800) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  if (!ctx) return rawUrl;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // 1. Check if image already has transparent cutout perimeter
  let perimeterChecks = 0;
  let transparentChecks = 0;
  for (let x = 0; x < w; x += 2) {
    perimeterChecks++;
    if (data[x * 4 + 3] < 245) transparentChecks++;
  }
  for (let y = 0; y < Math.floor(h * 0.85); y += 2) {
    perimeterChecks += 2;
    if (data[y * w * 4 + 3] < 245) transparentChecks++;
    if (data[(y * w + (w - 1)) * 4 + 3] < 245) transparentChecks++;
  }

  if (perimeterChecks > 0 && transparentChecks / perimeterChecks >= 0.12) {
    // Already transparent cutout: gently blend semi-transparent outer edges toward page background
    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      const a = data[o + 3];
      if (a > 0 && a < 220) {
        const t = a / 255;
        data[o] = Math.round(data[o] * t + PAGE_BG_R * (1 - t));
        data[o + 1] = Math.round(data[o + 1] * t + PAGE_BG_G * (1 - t));
        data[o + 2] = Math.round(data[o + 2] * t + PAGE_BG_B * (1 - t));
      }
    }
    ctx.putImageData(imageData, 0, 0);
    return exportCanvasTransparent(canvas);
  }

  // 2. Sample perimeter regions to model studio / wall background
  const allR: number[] = [];
  const allG: number[] = [];
  const allB: number[] = [];
  const sectorSamples: {r: number[]; g: number[]; b: number[]}[] = Array.from(
    {length: 5},
    () => ({r: [], g: [], b: []})
  );

  const pushSample = (x: number, y: number, sector: number) => {
    const o = (y * w + x) * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    allR.push(r);
    allG.push(g);
    allB.push(b);
    sectorSamples[sector].r.push(r);
    sectorSamples[sector].g.push(g);
    sectorSamples[sector].b.push(b);
  };

  for (let y = 0; y < Math.min(4, h); y++) {
    for (let x = 0; x < w; x += 2) {
      const sec = x < w * 0.33 ? 0 : x > w * 0.67 ? 2 : 1;
      pushSample(x, y, sec);
    }
  }
  const sideEnd = Math.floor(h * 0.72);
  for (let y = 0; y < sideEnd; y += 2) {
    for (let dx = 0; dx < Math.min(4, w); dx++) {
      pushSample(dx, y, 3);
      pushSample(w - 1 - dx, y, 4);
    }
  }

  const bgR = Math.round(median(allR));
  const bgG = Math.round(median(allG));
  const bgB = Math.round(median(allB));

  const anchorColors: [number, number, number][] = sectorSamples.map((sec) => [
    sec.r.length ? Math.round(median(sec.r)) : bgR,
    sec.g.length ? Math.round(median(sec.g)) : bgG,
    sec.b.length ? Math.round(median(sec.b)) : bgB,
  ]);

  const borderDists = allR.map((r, idx) =>
    perceptualDist(r, allG[idx], allB[idx], bgR, bgG, bgB)
  );
  const spread = Math.max(8, Math.min(30, percentile(borderDists, 0.75)));

  // 3. Compute pixel gradient map to stop neatly at hair, skin, and coat edges
  const total = w * h;
  const grad = new Float32Array(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const o = i * 4;
      const lo = (i - 1) * 4;
      const ro = (i + 1) * 4;
      const uo = (i - w) * 4;
      const doff = (i + w) * 4;
      const gx =
        Math.abs(data[ro] - data[lo]) +
        Math.abs(data[ro + 1] - data[lo + 1]) +
        Math.abs(data[ro + 2] - data[lo + 2]);
      const gy =
        Math.abs(data[doff] - data[uo]) +
        Math.abs(data[doff + 1] - data[uo + 1]) +
        Math.abs(data[doff + 2] - data[uo + 2]);
      grad[i] = Math.max(gx, gy) / 3;
    }
  }

  const maxGlobalDist = Math.max(38, Math.min(68, spread * 2.5 + 24));
  let result = runFloodRemoval(
    data,
    w,
    h,
    grad,
    anchorColors,
    bgR,
    bgG,
    bgB,
    maxGlobalDist,
    20,
    38
  );

  // Guard against over-erasure if foreground shares very similar brightness
  if (result.removedCount > total * 0.84) {
    result = runFloodRemoval(
      data,
      w,
      h,
      grad,
      anchorColors,
      bgR,
      bgG,
      bgB,
      Math.max(22, maxGlobalDist * 0.55),
      12,
      26
    );
  }

  const {mask, removedCount} = result;

  if (removedCount >= total * 0.03) {
    // 4. Feather 1-2px transition ring & decontaminate light halos against #142A1E
    const alphaMap = new Uint8Array(total);
    alphaMap.fill(255);

    for (let i = 0; i < total; i++) {
      if (mask[i]) {
        alphaMap[i] = 0;
      }
    }

    const dirs = [-1, 1, -w, w];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (mask[i]) continue;
        let touchesBg = false;
        for (const d of dirs) {
          if (mask[i + d]) {
            touchesBg = true;
            break;
          }
        }
        if (!touchesBg) continue;

        const o = i * 4;
        const dBg = perceptualDist(data[o], data[o + 1], data[o + 2], bgR, bgG, bgB);
        const featherFactor = Math.max(
          0.25,
          Math.min(0.88, (dBg - 10) / (maxGlobalDist * 1.15))
        );
        alphaMap[i] = Math.round(featherFactor * 255);

        // Decontaminate fringe pixel so bright wall halos blend cleanly into #142A1E
        const keep = featherFactor;
        const mix = 1 - keep;
        data[o] = Math.round(data[o] * keep + PAGE_BG_R * mix);
        data[o + 1] = Math.round(data[o + 1] * keep + PAGE_BG_G * mix);
        data[o + 2] = Math.round(data[o + 2] * keep + PAGE_BG_B * mix);
      }
    }

    for (let i = 0; i < total; i++) {
      const o = i * 4;
      const a = alphaMap[i];
      if (a === 0) {
        data[o] = PAGE_BG_R;
        data[o + 1] = PAGE_BG_G;
        data[o + 2] = PAGE_BG_B;
        data[o + 3] = 0;
      } else {
        data[o + 3] = a;
      }
    }
  } else {
    // Fallback for complex multi-toned indoor backgrounds: keep portrait crisp and softly feather outer 3% border
    const edgeX = Math.max(8, Math.round(w * 0.035));
    const edgeY = Math.max(8, Math.round(h * 0.035));
    for (let y = 0; y < h; y++) {
      const topFade = y < edgeY ? y / edgeY : 1;
      const bottomFade = y > h - edgeY ? (h - y) / edgeY : 1;
      for (let x = 0; x < w; x++) {
        const leftFade = x < edgeX ? x / edgeX : 1;
        const rightFade = x > w - edgeX ? (w - x) / edgeX : 1;
        const f = Math.min(topFade, bottomFade, leftFade, rightFade);
        if (f < 1) {
          const o = (y * w + x) * 4;
          data[o + 3] = Math.round(Math.max(0, Math.min(1, f)) * 255);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return exportCanvasTransparent(canvas);
}
