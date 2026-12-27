/**
 * KocKnit - Garment Mockup Renderer
 * Supports:
 * - Atkı (Scarf with fringes)
 * - Yıldız Tulum / Çocuk Tulumu (Star Baby Romper)
 * - Çocuk Beresi (Baby/Child Beanie with Pompom)
 * - Çocuk Çorabı (Baby/Child Socks)
 * - Kazak (Sweater) & Eldiven (Mittens)
 */

class MockupRenderer {
  constructor(knitRenderer) {
    this.knitRenderer = knitRenderer;
    this.products = [
      {
        id: 'child_beanie',
        label: 'Çocuk Beresi',
        icon: '👶',
        type: 'procedural',
        aspectRatio: 1.05
      },
      {
        id: 'scarf',
        label: 'Atkı',
        icon: '🧣',
        type: 'procedural',
        aspectRatio: 1.2
      },
      {
        id: 'star_romper',
        label: 'Yıldız Tulum',
        icon: '⭐',
        type: 'procedural',
        aspectRatio: 1.0
      },
      {
        id: 'child_socks',
        label: 'Çocuk Çorabı',
        icon: '🧦',
        type: 'procedural',
        aspectRatio: 1.1
      },
      {
        id: 'sweater',
        label: 'Kazak',
        icon: '👕',
        assetPath: 'mockups/sweater',
        type: 'asset',
        outputWidth: 2226,
        outputHeight: 1782,
        targetColumns: 100,
        targetRows: 100,
        chartOffsetX: 0,
        chartOffsetY: 0,
        patternMasks: [
          { file: 'chest-mask.png' },
          { file: 'leftarm-mask.png', rotation: 18 },
          { file: 'rightarm-mask.png', rotation: -18 }
        ],
        coverMasks: ['brim-mask.png'],
        padding: 160
      },
      {
        id: 'mitten',
        label: 'Eldiven',
        icon: '🧤',
        assetPath: 'mockups/mitten',
        type: 'asset',
        outputWidth: 2100,
        outputHeight: 1762,
        targetColumns: 100,
        targetRows: 40,
        chartOffsetX: 0,
        chartOffsetY: 0,
        patternMasks: [{ file: 'left-mask.png' }, { file: 'right-mask.png' }],
        coverMasks: ['brim-mask.png'],
        padding: 120
      }
    ];

    this.imageCache = new Map();
    this.currentProductId = 'child_beanie';
  }

  loadImage(src) {
    if (this.imageCache.has(src)) {
      return Promise.resolve(this.imageCache.get(src));
    }
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.imageCache.set(src, img);
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  getProduct(productId) {
    return this.products.find(p => p.id === productId) || this.products[0];
  }

  async renderMockup(targetCanvas, grid, productId = 'child_beanie', bgColor = '#FFFFFF') {
    const product = this.getProduct(productId);
    this.currentProductId = product.id;

    if (!grid || grid.length === 0 || grid[0].length === 0) return;

    try {
      if (product.type === 'procedural') {
        this._renderProceduralMockup(targetCanvas, grid, product.id, bgColor);
      } else {
        await this._renderAssetMockup(targetCanvas, grid, product, bgColor);
      }
    } catch (e) {
      console.error('Error rendering mockup:', e);
    }
  }

  /**
   * Helper to draw safe rounded rectangle on any 2D canvas context or Path2D
   */
  _drawSafeRoundRect(ctx, x, y, w, h, r0, r1, r2, r3) {
    ctx.beginPath();
    ctx.moveTo(x + r0, y);
    ctx.lineTo(x + w - r1, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r1);
    ctx.lineTo(x + w, y + h - r2);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r2, y + h);
    ctx.lineTo(x + r3, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r3);
    ctx.lineTo(x, y + r0);
    ctx.quadraticCurveTo(x, y, x + r0, y);
    ctx.closePath();
  }

  /**
   * High-Quality Procedural Garments:
   * Atkı (Scarf), Yıldız Tulum (Star Romper), Çocuk Beresi, Çocuk Çorabı
   */
  _renderProceduralMockup(targetCanvas, grid, productId, bgColor) {
    const dpr = window.devicePixelRatio || 1;
    const vW = targetCanvas.clientWidth || 400;
    const vH = targetCanvas.clientHeight || 400;

    targetCanvas.width = Math.round(vW * dpr);
    targetCanvas.height = Math.round(vH * dpr);
    const ctx = targetCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = !document.body || !document.body.classList.contains('light-theme');
    ctx.fillStyle = isDark ? '#18181b' : '#e2e8f0';
    ctx.fillRect(0, 0, vW, vH);

    const gW = 1200;
    const gH = 1200;
    const gCanvas = document.createElement('canvas');
    gCanvas.width = gW;
    gCanvas.height = gH;
    const gCtx = gCanvas.getContext('2d');

    // 1. Prepare tiled knit texture
    const gridCols = grid[0].length;
    const gridRows = grid.length;
    let targetCols = 60;
    if (productId === 'scarf') targetCols = 40;
    if (productId === 'star_romper') targetCols = 80;

    const stitchW = Math.max(4, Math.floor(gW / targetCols));
    const stitchH = Math.max(3, Math.round(stitchW * this.knitRenderer.stitchRatio));
    const tileW = stitchW * gridCols;
    const tileH = stitchH * gridRows;
    const knitPattern = this.knitRenderer.renderTiledPattern(grid, tileW, tileH, 'soft');

    // 2. Draw Specific Garment Shape & Shading
    if (productId === 'child_beanie') {
      this._drawChildBeanie(gCtx, knitPattern, tileW, tileH, bgColor, gW, gH);
    } else if (productId === 'scarf') {
      this._drawScarf(gCtx, knitPattern, tileW, tileH, bgColor, gW, gH);
    } else if (productId === 'star_romper') {
      this._drawStarRomper(gCtx, knitPattern, tileW, tileH, bgColor, gW, gH);
    } else if (productId === 'child_socks') {
      this._drawChildSocks(gCtx, knitPattern, tileW, tileH, bgColor, gW, gH);
    }

    // 3. Draw onto target canvas with soft shadow
    const scale = Math.min((vW * 0.92) / gW, (vH * 0.92) / gH);
    const drawW = gW * scale;
    const drawH = gH * scale;
    const drawX = (vW - drawW) / 2;
    const drawY = (vH - drawH) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(gCanvas, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  // --- 1. ÇOCUK BERESİ (Çocuk / Bebek Beresi + Ponpon) ---
  _drawChildBeanie(ctx, knitPattern, tileW, tileH, bgColor, W, H) {
    const cx = W / 2;
    const cy = H / 2 + 30;
    const w = 460;
    const h = 420;

    // Pattern path for beanie crown
    const beaniePath = new Path2D();
    beaniePath.moveTo(cx - w / 2, cy + h / 2 - 80);
    beaniePath.bezierCurveTo(cx - w / 2 - 20, cy - h / 4, cx - w / 3, cy - h / 2, cx, cy - h / 2 - 30);
    beaniePath.bezierCurveTo(cx + w / 3, cy - h / 2, cx + w / 2 + 20, cy - h / 4, cx + w / 2, cy + h / 2 - 80);
    beaniePath.lineTo(cx - w / 2, cy + h / 2 - 80);
    beaniePath.closePath();

    // Fill with pattern
    ctx.save();
    ctx.clip(beaniePath);
    for (let y = cy - h / 2 - 60; y < cy + h / 2; y += tileH) {
      for (let x = cx - w / 2 - 60; x < cx + w / 2 + 60; x += tileW) {
        ctx.drawImage(knitPattern, x, y);
      }
    }
    // 3D Shading for beanie crown
    const crownGrad = ctx.createRadialGradient(cx - 60, cy - 80, 50, cx, cy, 320);
    crownGrad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    crownGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    crownGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0.3)');
    crownGrad.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
    ctx.fillStyle = crownGrad;
    ctx.fill(beaniePath);
    ctx.restore();

    // Brim (Kıvrılmış Lastik Kenar)
    ctx.save();
    this._drawSafeRoundRect(ctx, cx - w / 2 - 12, cy + h / 2 - 95, w + 24, 105, 18, 18, 24, 24);
    ctx.fillStyle = bgColor;
    ctx.fill();

    // Ribbing texture lines on brim
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.lineWidth = 4;
    for (let bx = cx - w / 2 + 10; bx < cx + w / 2; bx += 14) {
      ctx.beginPath();
      ctx.moveTo(bx, cy + h / 2 - 90);
      ctx.lineTo(bx, cy + h / 2 + 5);
      ctx.stroke();
    }

    // Brim shading
    const brimGrad = ctx.createLinearGradient(0, cy + h / 2 - 95, 0, cy + h / 2 + 10);
    brimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
    brimGrad.addColorStop(0.4, 'rgba(0, 0, 0, 0)');
    brimGrad.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
    ctx.fillStyle = brimGrad;
    this._drawSafeRoundRect(ctx, cx - w / 2 - 12, cy + h / 2 - 95, w + 24, 105, 18, 18, 24, 24);
    ctx.fill();
    ctx.restore();

    // Fluffy Pompom on top!
    const pomX = cx;
    const pomY = cy - h / 2 - 40;
    const pomR = 75;

    ctx.save();
    const pomGrad = ctx.createRadialGradient(pomX - 20, pomY - 20, 10, pomX, pomY, pomR);
    pomGrad.addColorStop(0, '#ffffff');
    pomGrad.addColorStop(0.4, bgColor);
    pomGrad.addColorStop(0.9, '#a1a1aa');
    pomGrad.addColorStop(1, '#52525b');
    ctx.fillStyle = pomGrad;
    ctx.beginPath();
    ctx.arc(pomX, pomY, pomR, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy fibers sticking out
    ctx.strokeStyle = bgColor;
    ctx.lineWidth = 3;
    for (let a = 0; a < Math.PI * 2; a += 0.15) {
      const reach = pomR + 10 + Math.sin(a * 15) * 12;
      ctx.beginPath();
      ctx.moveTo(pomX + Math.cos(a) * (pomR - 10), pomY + Math.sin(a) * (pomR - 10));
      ctx.lineTo(pomX + Math.cos(a) * reach, pomY + Math.sin(a) * reach);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- 2. ATKI (Örgü Kışlık Atkı + Püsküller) ---
  _drawScarf(ctx, knitPattern, tileW, tileH, bgColor, W, H) {
    const cx = W / 2;
    const cy = H / 2;

    ctx.save();

    // Left strand hanging down
    const leftStrand = new Path2D();
    leftStrand.moveTo(cx - 180, cy - 180);
    leftStrand.bezierCurveTo(cx - 200, cy, cx - 210, cy + 240, cx - 170, cy + 380);
    leftStrand.lineTo(cx - 50, cy + 380);
    leftStrand.bezierCurveTo(cx - 70, cy + 240, cx - 75, cy, cx - 60, cy - 180);
    leftStrand.closePath();

    // Right strand hanging down (overlapping)
    const rightStrand = new Path2D();
    rightStrand.moveTo(cx - 30, cy - 140);
    rightStrand.bezierCurveTo(cx + 20, cy + 40, cx + 50, cy + 260, cx + 80, cy + 420);
    rightStrand.lineTo(cx + 190, cy + 420);
    rightStrand.bezierCurveTo(cx + 170, cy + 260, cx + 130, cy + 40, cx + 90, cy - 140);
    rightStrand.closePath();

    // Neck loop
    const neckLoop = new Path2D();
    neckLoop.moveTo(cx - 260, cy - 180);
    neckLoop.bezierCurveTo(cx - 280, cy - 360, cx + 280, cy - 360, cx + 260, cy - 180);
    neckLoop.bezierCurveTo(cx + 200, cy - 80, cx - 200, cy - 80, cx - 260, cy - 180);
    neckLoop.closePath();

    // Render Neck loop first
    ctx.save();
    ctx.clip(neckLoop);
    for (let y = cy - 380; y < cy - 60; y += tileH) {
      for (let x = cx - 300; x < cx + 300; x += tileW) {
        ctx.drawImage(knitPattern, x, y);
      }
    }
    const nGrad = ctx.createRadialGradient(cx, cy - 240, 60, cx, cy - 240, 260);
    nGrad.addColorStop(0, 'rgba(255,255,255,0.15)');
    nGrad.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = nGrad;
    ctx.fill(neckLoop);
    ctx.restore();

    // Render Left Strand
    ctx.save();
    ctx.clip(leftStrand);
    for (let y = cy - 200; y < cy + 400; y += tileH) {
      for (let x = cx - 240; x < cx; x += tileW) {
        ctx.drawImage(knitPattern, x, y);
      }
    }
    const lGrad = ctx.createLinearGradient(cx - 200, 0, cx - 60, 0);
    lGrad.addColorStop(0, 'rgba(0,0,0,0.3)');
    lGrad.addColorStop(0.3, 'rgba(255,255,255,0.15)');
    lGrad.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = lGrad;
    ctx.fill(leftStrand);
    ctx.restore();

    // Render Right Strand (Front)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = -8;
    ctx.clip(rightStrand);
    for (let y = cy - 160; y < cy + 440; y += tileH) {
      for (let x = cx - 40; x < cx + 200; x += tileW) {
        ctx.drawImage(knitPattern, x, y);
      }
    }
    const rGrad = ctx.createLinearGradient(cx - 30, 0, cx + 190, 0);
    rGrad.addColorStop(0, 'rgba(0,0,0,0.35)');
    rGrad.addColorStop(0.35, 'rgba(255,255,255,0.2)');
    rGrad.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = rGrad;
    ctx.fill(rightStrand);
    ctx.restore();

    // Fringes (Püsküller)
    const drawFringes = (startX, endX, y) => {
      ctx.save();
      ctx.strokeStyle = bgColor;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      for (let x = startX; x <= endX; x += 7) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        const wave = Math.sin(x * 0.2) * 6;
        ctx.quadraticCurveTo(x + wave, y + 25, x + wave * 1.5, y + 55);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawFringes(cx - 170, cx - 50, cy + 380);
    drawFringes(cx + 80, cx + 190, cy + 420);

    ctx.restore();
  }

  // --- 3. YILDIZ TULUM (Yıldız Şeklinde Bebek Tulumu / Star Romper) ---
  _drawStarRomper(ctx, knitPattern, tileW, tileH, bgColor, W, H) {
    const cx = W / 2;
    const cy = H / 2 + 10;

    const starPath = new Path2D();
    starPath.moveTo(cx, cy - 380);
    starPath.bezierCurveTo(cx + 90, cy - 380, cx + 140, cy - 300, cx + 130, cy - 220);
    starPath.bezierCurveTo(cx + 260, cy - 260, cx + 360, cy - 180, cx + 420, cy - 120);
    starPath.bezierCurveTo(cx + 440, cy - 80, cx + 410, cy - 40, cx + 360, cy - 40);
    starPath.bezierCurveTo(cx + 260, cy - 60, cx + 190, cy - 20, cx + 160, cy + 40);
    starPath.bezierCurveTo(cx + 210, cy + 180, cx + 270, cy + 300, cx + 290, cy + 380);
    starPath.bezierCurveTo(cx + 270, cy + 420, cx + 210, cy + 420, cx + 180, cy + 390);
    starPath.bezierCurveTo(cx + 120, cy + 280, cx + 60, cy + 180, cx, cy + 160);
    starPath.bezierCurveTo(cx - 60, cy + 180, cx - 120, cy + 280, cx - 180, cy + 390);
    starPath.bezierCurveTo(cx - 210, cy + 420, cx - 270, cy + 420, cx - 290, cy + 380);
    starPath.bezierCurveTo(cx - 270, cy + 300, cx - 210, cy + 180, cx - 160, cy + 40);
    starPath.bezierCurveTo(cx - 190, cy - 20, cx - 260, cy - 60, cx - 360, cy - 40);
    starPath.bezierCurveTo(cx - 410, cy - 40, cx - 440, cy - 80, cx - 420, cy - 120);
    starPath.bezierCurveTo(cx - 360, cy - 180, cx - 260, cy - 260, cx - 130, cy - 220);
    starPath.bezierCurveTo(cx - 140, cy - 300, cx - 90, cy - 380, cx, cy - 380);
    starPath.closePath();

    ctx.save();
    ctx.clip(starPath);

    for (let y = cy - 400; y < cy + 440; y += tileH) {
      for (let x = cx - 440; x < cx + 440; x += tileW) {
        ctx.drawImage(knitPattern, x, y);
      }
    }

    const romperGrad = ctx.createRadialGradient(cx, cy + 40, 80, cx, cy, 420);
    romperGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    romperGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    romperGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0.25)');
    romperGrad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = romperGrad;
    ctx.fill(starPath);

    // Front center zipper / button placket
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 180);
    ctx.lineTo(cx, cy + 150);
    ctx.stroke();

    for (let by = cy - 140; by <= cy + 110; by += 60) {
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(cx, by, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(cx - 2, by - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Hood face opening (Safe ellipse without Path2D.ellipse requirement)
    ctx.save();
    ctx.beginPath();
    ctx.save();
    ctx.translate(cx, cy - 240);
    ctx.scale(1, 80 / 65);
    ctx.arc(0, 0, 65, 0, Math.PI * 2);
    ctx.restore();
    ctx.fillStyle = '#fce7f3';
    ctx.fill();

    const hoodShadow = ctx.createRadialGradient(cx, cy - 240, 40, cx, cy - 240, 75);
    hoodShadow.addColorStop(0, 'rgba(0,0,0,0)');
    hoodShadow.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = hoodShadow;
    ctx.beginPath();
    ctx.save();
    ctx.translate(cx, cy - 240);
    ctx.scale(1, 80 / 65);
    ctx.arc(0, 0, 65, 0, Math.PI * 2);
    ctx.restore();
    ctx.fill();
    ctx.restore();
  }

  // --- 4. ÇOCUK ÇORABI (Sevimli Çocuk/Bebek Çorabı / Patiği) ---
  _drawChildSocks(ctx, knitPattern, tileW, tileH, bgColor, W, H) {
    const cx = W / 2;
    const cy = H / 2;

    const drawSock = (originX, flip) => {
      ctx.save();
      ctx.translate(originX, cy);
      if (flip) ctx.scale(-1, 1);

      const babySock = new Path2D();
      babySock.moveTo(-50, -160);
      babySock.lineTo(50, -160);
      babySock.bezierCurveTo(55, -40, 50, 40, 80, 100);
      babySock.bezierCurveTo(110, 150, 180, 170, 210, 150);
      babySock.bezierCurveTo(230, 130, 220, 80, 170, 60);
      babySock.bezierCurveTo(120, 40, 80, 20, 50, -20);
      babySock.lineTo(-20, -160);
      babySock.closePath();

      ctx.save();
      ctx.clip(babySock);
      for (let y = -200; y < 220; y += tileH) {
        for (let x = -100; x < 260; x += tileW) {
          ctx.drawImage(knitPattern, x, y);
        }
      }

      const sGrad = ctx.createRadialGradient(80, 60, 40, 80, 60, 180);
      sGrad.addColorStop(0, 'rgba(255,255,255,0.25)');
      sGrad.addColorStop(0.6, 'rgba(0,0,0,0.05)');
      sGrad.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = sGrad;
      ctx.fill(babySock);
      ctx.restore();

      // Ribbed Sock Cuff
      ctx.save();
      this._drawSafeRoundRect(ctx, -56, -180, 112, 45, 8, 8, 4, 4);
      ctx.fillStyle = bgColor;
      ctx.fill();

      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 3;
      for (let bx = -48; bx <= 48; bx += 8) {
        ctx.beginPath();
        ctx.moveTo(bx, -178);
        ctx.lineTo(bx, -138);
        ctx.stroke();
      }
      ctx.restore();

      // Toe cap in background color
      ctx.save();
      const toeCap = new Path2D();
      toeCap.arc(190, 130, 42, -0.6, Math.PI * 0.7);
      toeCap.closePath();
      ctx.fillStyle = bgColor;
      ctx.globalAlpha = 0.9;
      ctx.fill(toeCap);
      ctx.restore();

      ctx.restore();
    };

    drawSock(cx - 140, false);
    drawSock(cx + 80, true);
  }

  /**
   * Existing Asset-based mockups (Sweater, Mittens)
   */
  async _renderAssetMockup(targetCanvas, grid, product, bgColor) {
    try {
      const basePath = product.assetPath;
      const baseImg = await this.loadImage(`${basePath}/base.webp`);
      const shadingImg = await this.loadImage(`${basePath}/shading.webp`);
      const patternMasks = await Promise.all(product.patternMasks.map(m => this.loadImage(`${basePath}/${m.file}`)));
      const coverMasks = await Promise.all((product.coverMasks || []).map(f => this.loadImage(`${basePath}/${f}`)));

      const gW = product.outputWidth;
      const gH = product.outputHeight;

      const gridCols = grid[0].length;
      const gridRows = grid.length;
      const stitchW = Math.max(1, Math.min(
        Math.floor(gW / product.targetColumns),
        Math.floor(gH / product.targetRows)
      ));
      const tileW = stitchW * gridCols;
      const tileH = stitchW * gridRows;

      const patternTile = this.knitRenderer.renderTiledPattern(grid, tileW, tileH, 'soft');

      const mainCanvas = document.createElement('canvas');
      mainCanvas.width = gW;
      mainCanvas.height = gH;
      const mCtx = mainCanvas.getContext('2d');
      mCtx.drawImage(baseImg, 0, 0);

      const tiledCanvas = document.createElement('canvas');
      tiledCanvas.width = gW;
      tiledCanvas.height = gH;
      const tCtx = tiledCanvas.getContext('2d');

      const offX = -((product.chartOffsetX % tileW) + tileW) % tileW;
      const offY = -(((tileH - (gH % tileH)) % tileH) + ((product.chartOffsetY % tileH) + tileH) % tileH);
      const colsNeeded = Math.ceil((gW - offX) / tileW) + 1;
      const rowsNeeded = Math.ceil((gH - offY) / tileH) + 1;

      for (let r = 0; r < rowsNeeded; r++) {
        for (let c = 0; c < colsNeeded; c++) {
          tCtx.drawImage(patternTile, offX + c * tileW, offY + r * tileH);
        }
      }

      const patternPixels = tCtx.getImageData(0, 0, gW, gH);
      const basePixels = mCtx.getImageData(0, 0, gW, gH);

      for (let i = 0; i < patternMasks.length; i++) {
        const maskImg = patternMasks[i];
        const maskDef = product.patternMasks[i];
        const rot = maskDef.rotation || 0;

        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = gW;
        maskCanvas.height = gH;
        const maskCtx = maskCanvas.getContext('2d');
        maskCtx.drawImage(maskImg, 0, 0);
        const maskPixels = maskCtx.getImageData(0, 0, gW, gH);

        if (rot === 0) {
          for (let p = 0; p < maskPixels.data.length; p += 4) {
            if (maskPixels.data[p] > 128) {
              basePixels.data[p] = patternPixels.data[p];
              basePixels.data[p + 1] = patternPixels.data[p + 1];
              basePixels.data[p + 2] = patternPixels.data[p + 2];
              basePixels.data[p + 3] = patternPixels.data[p + 3];
            }
          }
        } else {
          const angle = (-rot * Math.PI) / 180;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const midX = gW / 2;
          const midY = gH / 2;

          for (let y = 0; y < gH; y++) {
            for (let x = 0; x < gW; x++) {
              const idx = (y * gW + x) * 4;
              if (maskPixels.data[idx] > 128) {
                const dx = x - midX;
                const dy = y - midY;
                let srcX = Math.round(cosA * dx - sinA * dy + midX);
                let srcY = Math.round(sinA * dx + cosA * dy + midY);
                srcX = ((srcX % gW) + gW) % gW;
                srcY = ((srcY % gH) + gH) % gH;
                const srcIdx = (srcY * gW + srcX) * 4;

                basePixels.data[idx] = patternPixels.data[srcIdx];
                basePixels.data[idx + 1] = patternPixels.data[srcIdx + 1];
                basePixels.data[idx + 2] = patternPixels.data[srcIdx + 2];
                basePixels.data[idx + 3] = patternPixels.data[srcIdx + 3];
              }
            }
          }
        }
      }

      if (coverMasks.length > 0) {
        const hex = bgColor.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16) || 255;
        const g = parseInt(hex.substring(2, 4), 16) || 255;
        const b = parseInt(hex.substring(4, 6), 16) || 255;

        for (const cMask of coverMasks) {
          const cCanvas = document.createElement('canvas');
          cCanvas.width = gW;
          cCanvas.height = gH;
          const cCtx = cCanvas.getContext('2d');
          cCtx.drawImage(cMask, 0, 0);
          const cPixels = cCtx.getImageData(0, 0, gW, gH);

          for (let p = 0; p < cPixels.data.length; p += 4) {
            if (cPixels.data[p] > 128) {
              basePixels.data[p] = r;
              basePixels.data[p + 1] = g;
              basePixels.data[p + 2] = b;
              basePixels.data[p + 3] = 255;
            }
          }
        }
      }

      mCtx.putImageData(basePixels, 0, 0);
      mCtx.globalCompositeOperation = 'multiply';
      mCtx.drawImage(shadingImg, 0, 0);
      mCtx.globalCompositeOperation = 'source-over';

      const dispCtx = targetCanvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const vW = targetCanvas.clientWidth || 400;
      const vH = targetCanvas.clientHeight || 400;

      targetCanvas.width = Math.round(vW * dpr);
      targetCanvas.height = Math.round(vH * dpr);
      dispCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isDark = !document.body || !document.body.classList.contains('light-theme');
      dispCtx.fillStyle = isDark ? '#18181b' : '#e2e8f0';
      dispCtx.fillRect(0, 0, vW, vH);

      const scale = Math.min((vW * 0.9) / gW, (vH * 0.9) / gH);
      const drawW = gW * scale;
      const drawH = gH * scale;
      const drawX = (vW - drawW) / 2;
      const drawY = (vH - drawH) / 2;

      dispCtx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      dispCtx.shadowBlur = 20;
      dispCtx.shadowOffsetY = 10;
      dispCtx.drawImage(mainCanvas, drawX, drawY, drawW, drawH);
      dispCtx.shadowColor = 'transparent';

    } catch (err) {
      console.error('Error rendering asset mockup:', err);
    }
  }
}

window.MockupRenderer = MockupRenderer;
