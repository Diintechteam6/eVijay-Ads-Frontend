import Tesseract from 'tesseract.js';

const VALID_INDIAN_STATES = new Set([
  'AN', 'AP', 'AR', 'AS', 'BR', 'CG', 'CH', 'DD', 'DL', 'DN',
  'GA', 'GJ', 'HP', 'HR', 'JH', 'JK', 'KA', 'KL', 'LA', 'LD',
  'MH', 'ML', 'MN', 'MP', 'MZ', 'NL', 'OD', 'OR', 'PB', 'PY',
  'RJ', 'SK', 'TN', 'TR', 'TS', 'UK', 'UA', 'UP', 'WB'
]);

const LETTER_FIX = { '0': 'O', '1': 'I', '2': 'Z', '4': 'A', '5': 'S', '6': 'G', '8': 'B' };
const DIGIT_FIX = { O: '0', Q: '0', D: '0', I: '1', L: '1', J: '1', Z: '2', S: '5', B: '8', G: '6', A: '4', T: '7' };

function fixLetters(str) {
  return str.replace(/[0124568]/g, (c) => LETTER_FIX[c] || c);
}

function fixDigits(str) {
  return str.replace(/[OQDIJLZSBGAT]/g, (c) => DIGIT_FIX[c] || c);
}

function collectCandidatesFromText(raw) {
  const candidates = [];
  const normalized = String(raw || '')
    .toUpperCase()
    .replace(/^IND\b/gm, ' ')
    .replace(/\bIND\b/g, ' ')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return candidates;
  const compact = normalized.replace(/\s+/g, '');

  // Direct regex matches (e.g. UP32ER9999, BR06AB1234, DL1CAB4321)
  const directMatches = compact.matchAll(/([A-Z]{2}\d{1,2}[A-Z]{1,3}\d{4})/g);
  for (const m of directMatches) {
    const plate = m[1];
    const score = VALID_INDIAN_STATES.has(plate.slice(0, 2)) ? 100 : 40;
    candidates.push({ plate, score });
  }

  // BH series
  const bhMatches = compact.matchAll(/(\d{2}BH\d{4}[A-Z]{1,2})/g);
  for (const m of bhMatches) {
    candidates.push({ plate: m[1], score: 95 });
  }

  // Fuzzy sliding window with OCR digit/letter correction
  for (let i = 0; i <= compact.length - 8; i++) {
    for (const rtoLen of [2, 1]) {
      for (const seriesLen of [1, 2, 3]) {
        const totalLen = 2 + rtoLen + seriesLen + 4;
        if (i + totalLen > compact.length) continue;
        const slice = compact.slice(i, i + totalLen);
        const state = fixLetters(slice.slice(0, 2));
        if (!VALID_INDIAN_STATES.has(state)) continue;

        const rto = fixDigits(slice.slice(2, 2 + rtoLen));
        const series = fixLetters(slice.slice(2 + rtoLen, 2 + rtoLen + seriesLen));
        const num = fixDigits(slice.slice(2 + rtoLen + seriesLen));
        const candidate = `${state}${rto}${series}${num}`;

        if (/^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{4}$/.test(candidate)) {
          candidates.push({ plate: candidate, score: 85 });
        }
      }
    }
  }

  return candidates;
}

export function extractIndianPlateFromText(raw) {
  const candidates = collectCandidatesFromText(raw);
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].plate;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not load image for plate scan'));
    };
    img.src = url;
  });
}

function buildProcessedCanvas(img, { crop = null, contrast = 155, threshold = false, targetMax = 1400 } = {}) {
  const sx = crop ? Math.round(img.width * crop.x) : 0;
  const sy = crop ? Math.round(img.height * crop.y) : 0;
  const sw = crop ? Math.round(img.width * crop.w) : img.width;
  const sh = crop ? Math.round(img.height * crop.h) : img.height;

  const scale = Math.min(3, Math.max(1, targetMax / Math.max(sw, sh)));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.filter = `grayscale(100%) contrast(${contrast}%)`;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

  if (threshold) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = d[i];
      const val = lum > 132 ? 255 : 0;
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas;
}

async function recognizeCanvas(canvas, psm = '11') {
  const { data } = await Tesseract.recognize(canvas, 'eng', {
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ',
    tessedit_pageseg_mode: psm
  });
  return data?.text || '';
}

export async function detectVehiclePlateFromFile(file) {
  if (!file) return { plate: null, rawText: '' };

  try {
    const img = await loadImageElement(file);
    const allCandidates = [];
    const texts = [];

    // Pass 1: Lower-center crop (where front/rear number plates sit on E-Rickshaws & Cabs)
    const lowerCrop = buildProcessedCanvas(img, {
      crop: { x: 0.12, y: 0.38, w: 0.76, h: 0.56 },
      contrast: 175,
      threshold: false,
      targetMax: 1500
    });
    const text1 = await recognizeCanvas(lowerCrop, '11');
    texts.push(text1);
    allCandidates.push(...collectCandidatesFromText(text1));

    // Pass 2: High-contrast binary threshold on lower-center crop if needed
    if (!allCandidates.some((c) => c.score >= 95)) {
      const lowerBinary = buildProcessedCanvas(img, {
        crop: { x: 0.12, y: 0.38, w: 0.76, h: 0.56 },
        contrast: 190,
        threshold: true,
        targetMax: 1500
      });
      const text2 = await recognizeCanvas(lowerBinary, '6');
      texts.push(text2);
      allCandidates.push(...collectCandidatesFromText(text2));
    }

    // Pass 3: Full image fallback
    if (!allCandidates.some((c) => c.score >= 85)) {
      const fullCanvas = buildProcessedCanvas(img, { contrast: 155, threshold: false, targetMax: 1400 });
      const text3 = await recognizeCanvas(fullCanvas, '11');
      texts.push(text3);
      allCandidates.push(...collectCandidatesFromText(text3));
    }

    allCandidates.sort((a, b) => b.score - a.score);
    const best = allCandidates[0]?.plate || extractIndianPlateFromText(file.name);
    return { plate: best, rawText: texts.join('\n') };
  } catch {
    const fallbackPlate = extractIndianPlateFromText(file.name);
    return { plate: fallbackPlate, rawText: '' };
  }
}
