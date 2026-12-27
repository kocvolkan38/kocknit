/**
 * KocKnit - Authentic Knithub Stitch & Swatch Engine
 * 1:1 Implementation of Knithub 1.4 Procedural Knitting & Fiber Renderer
 * Supports exact Knithub looks:
 * - Crisp (Pamuk)
 * - Soft (Yün)
 * - Fuzzy (Tiftik / Mohair)
 */

// Universal Polyfill for Mobile/Tablet Canvas
(function() {
  if (typeof Path2D !== 'undefined' && !Path2D.prototype.ellipse) {
    Path2D.prototype.ellipse = function(x, y, radiusX, radiusY, rotation, startAngle, endAngle) {
      const avg = (radiusX + radiusY) / 2;
      this.arc(x, y, avg, startAngle, endAngle);
    };
  }
})();

// Knithub Core Constants
const STITCH_RATIO = 21 / 28; // 0.75 stockinette aspect ratio
const KT = 0.35;
const IE = 0.25;
const LE = 0.3;
const BEZIER_SEGMENTS = 3;

// Knithub PRNG generator
function createKnithubRng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 1831565813) | 0;
    let n = Math.imul(s ^ (s >>> 15), 1 | s);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

class KnitRenderer {
  constructor() {
    this.stitchRatio = STITCH_RATIO;

    // Authentic Knithub Yarn Fiber Configurations
    this.fuzzConfigs = {
      crisp: {
        name: 'Pamuk',
        ply: 1.0,
        rimFibres: 50,
        rimReach: 3.5,
        surfaceFibres: 60,
        hairs: 0,
        hairReach: 0,
        hairOpacity: 0,
        innerHairs: 0,
        grain: 0.14
      },
      soft: {
        name: 'Yün',
        ply: 0.8,
        rimFibres: 90,
        rimReach: 4.5,
        surfaceFibres: 100,
        hairs: 200,
        hairReach: 0.2,
        hairOpacity: 0.2,
        innerHairs: 0.2,
        grain: 0.15
      },
      fuzzy: {
        name: 'Tiftik (Mohair)',
        ply: 0.6,
        rimFibres: 140,
        rimReach: 6.0,
        surfaceFibres: 140,
        hairs: 300,
        hairReach: 0.4,
        hairOpacity: 0.3,
        innerHairs: 0.3,
        grain: 0.15
      }
    };

    this.cache = new Map();
    this.hairCache = new Map();
    this.baseShapeCache = new Map();
  }

  // Calculate Knithub stitch leg geometry
  _calcLegGeom(w, h, offX, offY, side) {
    const legH = h * (1 + KT);
    const bottom = { x: offX + w / 2, y: offY + legH * 0.94 };
    const top = { x: offX + w / 2 + side * w * 0.44, y: offY - h * 0.12 };
    const legWidth = w * 0.46;
    const legLength = Math.hypot(top.x - bottom.x, bottom.y - top.y) + legWidth * 0.35;
    return {
      centreX: (bottom.x + top.x) / 2,
      centreY: (bottom.y + top.y) / 2,
      angle: Math.atan2(bottom.x - top.x, top.y - bottom.y),
      width: legWidth,
      length: legLength
    };
  }

  // Generate Mohair flying hair strands (Bezier curved)
  _createHairLayer(stitchData, w, h, look) {
    const canvas = document.createElement('canvas');
    canvas.width = stitchData.canvas.width;
    canvas.height = stitchData.canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    const rng = createKnithubRng(11);
    const lineWidth = Math.max(0.5, w / 110);
    ctx.lineCap = 'round';

    for (const side of [-1, 1]) {
      const leg = this._calcLegGeom(w, h, stitchData.offsetX, stitchData.offsetY, side);
      ctx.save();
      ctx.translate(leg.centreX, leg.centreY);
      ctx.rotate(leg.angle);

      for (let i = 0; i < look.hairs / 2; i++) {
        const angle = rng() * Math.PI * 2;
        const sx = (Math.cos(angle) * leg.width) / 2.4;
        const sy = (Math.sin(angle) * leg.length) / 2.4;
        const dir = Math.atan2(sy / leg.length, sx / leg.width) + (rng() - 0.5) * 1.6;
        const len = (0.4 + rng() * 0.6) * (w * look.hairReach);
        const curveOffset = (rng() - 0.5) * len * 0.8;
        const ex = sx + Math.cos(dir) * len;
        const ey = sy + Math.sin(dir) * len;
        const cx = (sx + ex) / 2 - Math.sin(dir) * curveOffset;
        const cy = (sy + ey) / 2 + Math.cos(dir) * curveOffset;
        const opacity = look.hairOpacity * (0.6 + rng() * 0.4);

        const pointAt = (p) => ({
          x: (1 - p) * (1 - p) * sx + 2 * (1 - p) * p * cx + p * p * ex,
          y: (1 - p) * (1 - p) * sy + 2 * (1 - p) * p * cy + p * p * ey
        });

        for (let p = 0; p < BEZIER_SEGMENTS; p++) {
          const p1 = pointAt(p / BEZIER_SEGMENTS);
          const p2 = pointAt((p + 1) / BEZIER_SEGMENTS);
          ctx.lineWidth = lineWidth * (1 - (p / BEZIER_SEGMENTS) * 0.7);
          ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * (1 - (p / BEZIER_SEGMENTS) * 0.5)})`;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    return canvas;
  }

  // Create Knithub Base Stitch Shape
  _createKnithubStitch(w, h, look) {
    const canvas = document.createElement('canvas');
    const hairMargin = Math.ceil(w * look.hairReach);
    const offX = Math.ceil(w * IE) + hairMargin;
    const offY = Math.ceil(h * LE) + hairMargin;
    const fullH = h * (1 + KT);

    canvas.width = Math.max(1, Math.ceil(w) + offX * 2);
    canvas.height = Math.max(1, Math.ceil(fullH) + offY + hairMargin);

    const ctx = canvas.getContext('2d');
    if (!ctx) return { canvas, hairs: null, offsetX: offX, offsetY: offY };

    const rng = createKnithubRng(7);
    const strokeWidth = Math.max(0.4, w / 90);

    for (const side of [-1, 1]) {
      const leg = this._calcLegGeom(w, h, offX, offY, side);
      ctx.save();
      ctx.translate(leg.centreX, leg.centreY);
      ctx.rotate(leg.angle);

      // Rim Fibers
      ctx.strokeStyle = 'rgba(250, 250, 250, 0.4)';
      ctx.lineWidth = strokeWidth;
      for (let i = 0; i < look.rimFibres; i++) {
        const a = rng() * Math.PI * 2;
        const rx = (Math.cos(a) * leg.width) / 2;
        const ry = (Math.sin(a) * leg.length) / 2;
        const reach = (0.6 + rng()) * strokeWidth * look.rimReach;
        ctx.beginPath();
        ctx.moveTo(rx * 0.92, ry * 0.92);
        ctx.quadraticCurveTo(rx + (rng() - 0.5) * reach, ry, rx + Math.cos(a) * reach, ry + Math.sin(a) * reach);
        ctx.stroke();
      }

      // Main stitch loop gradient
      const gradX = ctx.createLinearGradient(-leg.width / 2, 0, leg.width / 2, 0);
      gradX.addColorStop(0, '#a6a6a6');
      gradX.addColorStop(0.22, '#ececec');
      gradX.addColorStop(side < 0 ? 0.45 : 0.55, '#ffffff');
      gradX.addColorStop(0.8, '#ececec');
      gradX.addColorStop(1, '#adadad');
      ctx.fillStyle = gradX;

      ctx.beginPath();
      ctx.save();
      ctx.scale(1, (leg.length / 2) / (leg.width / 2));
      ctx.arc(0, 0, leg.width / 2, 0, Math.PI * 2);
      ctx.restore();
      ctx.fill();

      // Inner depth gradient
      ctx.save();
      ctx.beginPath();
      ctx.save();
      ctx.scale(1, (leg.length / 2) / (leg.width / 2));
      ctx.arc(0, 0, leg.width / 2, 0, Math.PI * 2);
      ctx.restore();
      ctx.clip();

      const gradY = ctx.createLinearGradient(0, -leg.length / 2, 0, leg.length / 2);
      gradY.addColorStop(0, 'rgba(60, 60, 60, 0.45)');
      gradY.addColorStop(0.35, 'rgba(60, 60, 60, 0)');
      gradY.addColorStop(0.85, 'rgba(60, 60, 60, 0)');
      gradY.addColorStop(1, 'rgba(60, 60, 60, 0.2)');
      ctx.fillStyle = gradY;
      ctx.fillRect(-leg.width, -leg.length, leg.width * 2, leg.length * 2);

      // Ply twist lines
      const step = leg.width * 0.62;
      ctx.lineCap = 'round';
      for (let y = -leg.length / 2 - leg.width * 2; y < leg.length / 2 + leg.width; y += step) {
        ctx.lineWidth = step * 0.42;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 * look.ply})`;
        ctx.beginPath();
        ctx.moveTo(-leg.width / 2, y + leg.width * side * 0.6);
        ctx.lineTo(leg.width / 2, y - leg.width * side * 0.6);
        ctx.stroke();

        ctx.lineWidth = Math.max(0.4, step * 0.09);
        ctx.strokeStyle = `rgba(70, 70, 70, ${0.18 * look.ply})`;
        ctx.beginPath();
        ctx.moveTo(-leg.width / 2, y + step * 0.5 + leg.width * side * 0.6);
        ctx.lineTo(leg.width / 2, y + step * 0.5 - leg.width * side * 0.6);
        ctx.stroke();
      }

      // Surface fibers
      ctx.lineWidth = strokeWidth;
      for (let i = 0; i < look.surfaceFibres; i++) {
        const fx = (rng() - 0.5) * leg.width;
        const fy = (rng() - 0.5) * leg.length;
        const fa = rng() * Math.PI;
        const fr = (0.3 + rng()) * leg.width * 0.3;
        ctx.strokeStyle = rng() < 0.6 ? 'rgba(255, 255, 255, 0.28)' : 'rgba(110, 110, 110, 0.12)';
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(fx + fr * 0.5, fy + (rng() - 0.5) * fr, fx + Math.cos(fa) * fr, fy + Math.sin(fa) * fr);
        ctx.stroke();
      }

      ctx.restore(); // end clip
      ctx.restore(); // end leg transform
    }

    // Apply Knithub Yarn Grain Noise
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const noise = 0.97 + (rng() - 0.5) * look.grain;
      data[i] = Math.min(255, data[i] * noise);
      data[i + 1] = Math.min(255, data[i + 1] * noise);
      data[i + 2] = Math.min(255, data[i + 2] * noise);
    }
    ctx.putImageData(imgData, 0, 0);

    const result = { canvas, hairs: null, offsetX: offX, offsetY: offY };
    if (look.hairs > 0) {
      result.hairs = this._createHairLayer(result, w, h, look);
    }

    return result;
  }

  _tint(baseCanvas, hexColor) {
    const tintCanvas = document.createElement('canvas');
    tintCanvas.width = baseCanvas.width;
    tintCanvas.height = baseCanvas.height;
    const ctx = tintCanvas.getContext('2d');
    if (!ctx) return baseCanvas;

    ctx.fillStyle = hexColor;
    ctx.fillRect(0, 0, tintCanvas.width, tintCanvas.height);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(baseCanvas, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(baseCanvas, 0, 0);

    return tintCanvas;
  }

  getStitch(color, width, height, fuzzMode = 'soft') {
    const look = this.fuzzConfigs[fuzzMode] || this.fuzzConfigs.soft;
    const shapeKey = `${width}|${height}|${fuzzMode}`;

    let shape = this.baseShapeCache.get(shapeKey);
    if (!shape) {
      shape = this._createKnithubStitch(width, height, look);
      this.baseShapeCache.set(shapeKey, shape);
    }

    const tintKey = `${color}|${shapeKey}`;
    let tinted = this.cache.get(tintKey);
    if (!tinted) {
      tinted = this._tint(shape.canvas, color);
      this.cache.set(tintKey, tinted);
    }

    let tintedHairs = null;
    if (shape.hairs) {
      const hairKey = `hairs|${tintKey}`;
      tintedHairs = this.hairCache.get(hairKey);
      if (!tintedHairs) {
        tintedHairs = this._tint(shape.hairs, color);
        this.hairCache.set(hairKey, tintedHairs);
      }
    }

    return {
      stitch: tinted,
      hairs: tintedHairs,
      offsetX: shape.offsetX,
      offsetY: shape.offsetY
    };
  }

  /**
   * Compute swatch viewport metrics for zoom & focal-point panning
   */
  getSwatchMetrics(targetCanvas, grid, options = {}) {
    const viewportW = targetCanvas.clientWidth || 400;
    const viewportH = targetCanvas.clientHeight || 400;
    const rows = grid.length;
    const cols = grid[0].length;
    const ratio = STITCH_RATIO;

    const availW = viewportW * 0.88;
    const availH = viewportH * 0.88;
    const baseW = Math.max(6, Math.min(36, Math.min(availW / cols, availH / (rows * ratio))));

    const zoom = options.zoom || 1.0;
    const panX = options.panX || 0;
    const panY = options.panY || 0;

    const cellW = Math.max(2, baseW * zoom);
    const cellH = Math.max(1.5, cellW * ratio);

    const totalGridW = cols * cellW;
    const totalGridH = rows * cellH;
    const centerX = viewportW / 2;
    const centerY = viewportH / 2;
    const originX = centerX - totalGridW / 2 + panX;
    const originY = centerY - totalGridH / 2 + panY;

    return { viewportW, viewportH, rows, cols, cellW, cellH, totalGridW, totalGridH, centerX, centerY, originX, originY };
  }

  /**
   * Knithub Real Swatch Renderer (Birebir Knithub Kumaş Görünümü)
   */
  renderSwatch(targetCanvas, grid, options = {}) {
    if (!grid || grid.length === 0 || grid[0].length === 0) return;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    const fuzzMode = options.fuzz || 'crisp';
    const dpr = window.devicePixelRatio || 1;
    const m = this.getSwatchMetrics(targetCanvas, grid, options);
    const { viewportW, viewportH, rows, cols, cellW, cellH, totalGridW, totalGridH, originX, originY } = m;

    targetCanvas.width = Math.round(viewportW * dpr);
    targetCanvas.height = Math.round(viewportH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Knithub background color
    const isDark = !document.body || !document.body.classList.contains('light-theme');
    ctx.fillStyle = isDark ? '#111827' : '#f3f4f6';
    ctx.fillRect(0, 0, viewportW, viewportH);

    // Soft drop shadow under the handmade piece
    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0.16)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(originX, originY, totalGridW, totalGridH);
    ctx.restore();

    // Pick quantized texture bucket for smooth 60fps zoom without cache thrashing
    const buckets = [10, 16, 24, 34, 48];
    let texW = buckets[buckets.length - 1];
    for (let i = 0; i < buckets.length; i++) {
      if (buckets[i] >= cellW) {
        texW = buckets[i];
        break;
      }
    }
    const texH = Math.max(8, Math.round(texW * STITCH_RATIO));
    const scaleX = cellW / texW;
    const scaleY = cellH / texH;

    // Draw stitches from bottom to top (Knithub order)
    for (let r = rows - 1; r >= 0; r--) {
      const y = originY + r * cellH;
      if (y + cellH * 1.6 < 0 || y - cellH * 0.6 > viewportH) continue;

      for (let c = 0; c < cols; c++) {
        const x = originX + c * cellW;
        if (x + cellW * 1.4 < 0 || x - cellW * 0.4 > viewportW) continue;

        const color = grid[r][c] || '#FFFFFF';
        const stitchData = this.getStitch(color, texW, texH, fuzzMode);
        const drawX = x - stitchData.offsetX * scaleX;
        const drawY = y - stitchData.offsetY * scaleY;
        const drawW = stitchData.stitch.width * scaleX;
        const drawH = stitchData.stitch.height * scaleY;
        ctx.drawImage(stitchData.stitch, drawX, drawY, drawW, drawH);
      }
    }

    // Draw outer fuzzy hair layer if enabled
    if (this.fuzzConfigs[fuzzMode] && this.fuzzConfigs[fuzzMode].hairs > 0) {
      for (let r = rows - 1; r >= 0; r--) {
        const y = originY + r * cellH;
        if (y + cellH * 1.6 < 0 || y - cellH * 0.6 > viewportH) continue;

        for (let c = 0; c < cols; c++) {
          const x = originX + c * cellW;
          if (x + cellW * 1.4 < 0 || x - cellW * 0.4 > viewportW) continue;

          const color = grid[r][c] || '#FFFFFF';
          const stitchData = this.getStitch(color, texW, texH, fuzzMode);
          if (stitchData.hairs) {
            const drawX = x - stitchData.offsetX * scaleX;
            const drawY = y - stitchData.offsetY * scaleY;
            const drawW = stitchData.hairs.width * scaleX;
            const drawH = stitchData.hairs.height * scaleY;
            ctx.drawImage(stitchData.hairs, drawX, drawY, drawW, drawH);
          }
        }
      }
    }
  }

  /**
   * Renders a seamless repeat pattern for procedural garments
   */
  renderTiledPattern(grid, targetW, targetH, fuzzMode = 'soft') {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(16, targetW);
    canvas.height = Math.max(16, targetH);
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    const rows = grid.length;
    const cols = grid[0].length;
    const cellW = Math.max(4, Math.floor(targetW / cols));
    const cellH = Math.max(3, Math.round(cellW * this.stitchRatio));

    const sample = this.getStitch('#FFFFFF', cellW, cellH, fuzzMode);
    const offX = sample.offsetX;
    const offY = sample.offsetY;

    for (let r = rows - 1; r >= 0; r--) {
      const y = r * cellH;
      for (let c = 0; c < cols; c++) {
        const x = c * cellW;
        const color = grid[r][c] || '#FFFFFF';
        const stitch = this.getStitch(color, cellW, cellH, fuzzMode);
        ctx.drawImage(stitch.stitch, x - offX, y - offY);
      }
    }

    return canvas;
  }
}

window.KnitRenderer = KnitRenderer;
