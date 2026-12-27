import { ICON_PRESETS, SPLASH_PRESETS } from '../constants/presets';
import type { ApkProjectConfig } from '../types/apk';

export interface MipmapIconSet {
  mdpi: Uint8Array;
  hdpi: Uint8Array;
  xhdpi: Uint8Array;
  xxhdpi: Uint8Array;
  xxxhdpi: Uint8Array;
  playstore512: Uint8Array;
  roundXxxhdpi: Uint8Array;
  adaptiveForeground: Uint8Array;
}

export function resolveSplashSource(config: ApkProjectConfig): string {
  if (config.splashCustomDataUrl) return config.splashCustomDataUrl;
  const idx = config.splashPresetIndex;
  if (typeof idx === 'number' && idx >= 0 && idx < SPLASH_PRESETS.length) {
    return SPLASH_PRESETS[idx].src;
  }
  return '';
}

function getSafeIconPreset(index: number) {
  const safeIdx =
    typeof index === 'number' && index >= 0 && index < ICON_PRESETS.length
      ? index
      : 0;
  return ICON_PRESETS[safeIdx];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderIconCanvas(
  config: ApkProjectConfig,
  size: number,
  shape: 'squircle' | 'circle' | 'full' | 'adaptive-foreground' = 'squircle'
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  if (shape === 'adaptive-foreground') {
    // 108dp adaptive canvas with 66dp inner safe zone (~18% inset each side)
    const innerPad = size * 0.175;
    const drawBox = size - innerPad * 2;
    if (config.iconMode === 'preset') {
      const preset = getSafeIconPreset(config.iconPresetIndex);
      try {
        const img = await loadImage(preset.src);
        ctx.save();
        drawRoundedRect(ctx, innerPad, innerPad, drawBox, drawBox, drawBox * 0.22);
        ctx.clip();
        ctx.drawImage(img, innerPad, innerPad, drawBox, drawBox);
        ctx.restore();
      } catch {
        drawMonogramFallback(ctx, config, size);
      }
    } else if (config.iconMode === 'custom' && config.iconCustomDataUrl) {
      try {
        const img = await loadImage(config.iconCustomDataUrl);
        const scale = Math.min(drawBox / img.width, drawBox / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(
          img,
          innerPad + (drawBox - w) / 2,
          innerPad + (drawBox - h) / 2,
          w,
          h
        );
      } catch {
        drawMonogramFallback(ctx, config, size);
      }
    } else {
      drawMonogramFallback(ctx, config, size);
    }
    return canvas;
  }

  ctx.save();
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
  } else if (shape === 'squircle') {
    drawRoundedRect(ctx, 0, 0, size, size, size * 0.225);
    ctx.clip();
  }

  const preset = getSafeIconPreset(config.iconPresetIndex);
  const bg =
    config.iconMode === 'preset'
      ? preset?.bg || config.iconBgColor
      : config.iconBgColor || '#2563EB';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const pad = Math.max(0, Math.min(35, config.iconPaddingPct)) / 100;
  const drawBox = size * (1 - pad * 2);
  const offset = size * pad;

  if (config.iconMode === 'preset') {
    try {
      const img = await loadImage(preset.src);
      ctx.drawImage(img, 0, 0, size, size);
    } catch {
      drawMonogramFallback(ctx, config, size);
    }
  } else if (config.iconMode === 'custom' && config.iconCustomDataUrl) {
    try {
      const img = await loadImage(config.iconCustomDataUrl);
      const scale = Math.min(drawBox / img.width, drawBox / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, offset + (drawBox - w) / 2, offset + (drawBox - h) / 2, w, h);
    } catch {
      drawMonogramFallback(ctx, config, size);
    }
  } else {
    drawMonogramFallback(ctx, config, size);
  }

  ctx.restore();
  return canvas;
}

function drawMonogramFallback(
  ctx: CanvasRenderingContext2D,
  config: ApkProjectConfig,
  size: number
) {
  const letters =
    (config.iconMonogram || config.appName.slice(0, 2) || 'AK').toUpperCase().slice(0, 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${Math.round(size * 0.38)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letters, size / 2, size / 2 + size * 0.02);
}

async function canvasToUint8Array(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Gagal mengekspor PNG dari Canvas'));
        return;
      }
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf))).catch(reject);
    }, 'image/png');
  });
}

export async function generateSplashPngBytes(dataUrl: string): Promise<Uint8Array | null> {
  if (!dataUrl) return null;
  try {
    const img = await loadImage(dataUrl);
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, w, h);
    return await canvasToUint8Array(canvas);
  } catch {
    return null;
  }
}

export async function generateAllMipmapIcons(config: ApkProjectConfig): Promise<MipmapIconSet> {
  const [mdpiC, hdpiC, xhdpiC, xxhdpiC, xxxhdpiC, play512C, roundC, adaptiveFgC] =
    await Promise.all([
      renderIconCanvas(config, 48, 'squircle'),
      renderIconCanvas(config, 72, 'squircle'),
      renderIconCanvas(config, 96, 'squircle'),
      renderIconCanvas(config, 144, 'squircle'),
      renderIconCanvas(config, 192, 'squircle'),
      renderIconCanvas(config, 512, 'full'),
      renderIconCanvas(config, 192, 'circle'),
      renderIconCanvas(config, 432, 'adaptive-foreground'),
    ]);

  const [
    mdpi,
    hdpi,
    xhdpi,
    xxhdpi,
    xxxhdpi,
    playstore512,
    roundXxxhdpi,
    adaptiveForeground,
  ] = await Promise.all([
    canvasToUint8Array(mdpiC),
    canvasToUint8Array(hdpiC),
    canvasToUint8Array(xhdpiC),
    canvasToUint8Array(xxhdpiC),
    canvasToUint8Array(xxxhdpiC),
    canvasToUint8Array(play512C),
    canvasToUint8Array(roundC),
    canvasToUint8Array(adaptiveFgC),
  ]);

  return {
    mdpi,
    hdpi,
    xhdpi,
    xxhdpi,
    xxxhdpi,
    playstore512,
    roundXxxhdpi,
    adaptiveForeground,
  };
}
