/**
 * KocKnit - Chart Canvas Editor
 * Features:
 * - Multi-Layer System (Katmanlar: Arka plan, Desen, Çizim, Gizle/Göster, Kilitle)
 * - Photoshop-style Selection Tools (Dikdörtgen, Elips, Serbest Kement/Lasso)
 * - Selection Actions: Kopyala, Yapıştır & Taşı, Seçili Alanı Boya, Seçimi Sil, Marching Ants
 * - Tablet stylus & touch support with Palm Rejection toggle
 * - Bulletproof Undo/Redo history integration
 */

class CanvasEditor {
  constructor(canvasElement, options = {}) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');

    this.rows = options.rows || 32;
    this.cols = options.cols || 32;
    this.bgColor = options.bgColor || '#FFFFFF';
    this.activeColor = options.activeColor || '#1D3557';

    // Layer System: Stack of layers (bottom to top)
    this.layers = options.layers || [
      {
        id: 'layer_bg',
        name: 'Arka Plan',
        visible: true,
        locked: false,
        opacity: 1.0,
        grid: this._createGrid(this.rows, this.cols, this.bgColor)
      },
      {
        id: 'layer_motif',
        name: 'Desen Katmanı',
        visible: true,
        locked: false,
        opacity: 1.0,
        grid: this._createGrid(this.rows, this.cols, null)
      }
    ];

    // If options.grid provided, load it into layer_motif
    if (options.grid && options.grid.length > 0) {
      this.layers[0].grid = options.grid.map(row => [...row]);
    }

    this.activeLayerIndex = 1; // Start on top drawing layer

    // Composite 2D grid used for display, swatch and mockup export
    this.grid = this._createGrid(this.rows, this.cols, this.bgColor);
    this._recomposite();

    // Tools
    this.currentTool = 'pen'; // 'pen', 'eraser', 'bucket', 'line', 'rect', 'picker', 'select_rect', 'select_ellipse', 'select_lasso'
    this.stylusOnly = false;  // Touch draws by default
    this.showRowNumbers = true;
    this.highContrastGrid = false; // Default: classic grid (toggled via top-bar grid icon)
    this.stitchRatio = 21 / 28; // Knithub 4:3 stitch ratio
    this.useKnitRatio = true;

    // Viewport transform
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.minZoom = 0.25;
    this.maxZoom = 8.0;
    this.margin = { top: 24, left: 40, right: 20, bottom: 24 };

    // Row stepper (Satır Takipçisi)
    this.activeKnittingRow = 0;
    this.showRowStepper = true;
    this.isDraggingRowStepper = false;
    this.rowDragPointerId = null;
    this._darkColorCache = new Map();

    // Selection State (Photoshop-style)
    this.selectedCells = new Set(); // Set of "r,c" strings
    this.selectionBounds = null;    // { minR, maxR, minC, maxC }
    this.selectionDragStart = null;
    this.selectionCurrentCell = null;
    this.lassoPath = [];            // [{ r, c }] for freehand lasso
    this.clipboard = null;          // { w, h, data: 2D array, minR, minC }
    this.floatingPaste = null;      // Floating patch being moved: { r, c, w, h, data }
    this.transformState = null;     // Photoshop Free Transform state: { sourceGrid, origR, origC, origW, origH, r, c, w, h, activeHandle }
    this.marchingAntsPhase = 0;

    // Pointer & Gesture tracking
    this.isDrawing = false;
    this.isPanning = false;
    this.spacePressed = false;
    this.lastCell = null;
    this.dragStartCell = null;
    this.linePreviewEnd = null;
    this.activePointers = new Map();
    this.prevPinchDistance = 0;
    this.prevPinchCenter = { x: 0, y: 0 };
    this._ignoreUntilAllPointersUp = false;
    this.showRowStitchNumbers = false;
    this._rowBadgeDownPt = null;
    this._rowBadgeDragged = false;
    this._rowBadgeStartedOnBadge = false;

    // Callbacks
    this.onGridChange = options.onGridChange || (() => {});
    this.onColorPick = options.onColorPick || (() => {});
    this.onRowChange = options.onRowChange || (() => {});
    this.onSelectionChange = options.onSelectionChange || (() => {});
    this.onLayersChange = options.onLayersChange || (() => {});
    this.onBeforeStroke = options.onBeforeStroke || (() => {});
    this.onZoomChange = options.onZoomChange || (() => {});

    this._bindEvents();
    this.resize();

    if (typeof ResizeObserver !== 'undefined') {
      try {
        this._resizeObserver = new ResizeObserver(() => this.resize());
        this._resizeObserver.observe(this.canvas);
      } catch {}
    }

    // Marching ants animation loop for selections
    setInterval(() => {
      if (this.selectedCells.size > 0 || this.floatingPaste) {
        this.marchingAntsPhase = (this.marchingAntsPhase + 1) % 16;
        this.render();
      }
    }, 120);
  }

  _createGrid(rows, cols, fillVal = null) {
    const grid = [];
    for (let r = 0; r < rows; r++) {
      grid.push(new Array(cols).fill(fillVal));
    }
    return grid;
  }

  setTool(tool) {
    this.currentTool = tool;
    this._updateCursor();
    if (!tool.startsWith('select_') && this.selectedCells.size > 0 && !this.floatingPaste) {
      // Keep selection or deselect as needed
    }
    this.render();
  }

  _updateCursor() {
    if (this.isPanning) {
      this.canvas.style.cursor = 'grabbing';
    } else if (this.currentTool === 'pan' || this.spacePressed) {
      this.canvas.style.cursor = 'grab';
    } else if (this.currentTool === 'picker') {
      this.canvas.style.cursor = 'crosshair';
    } else {
      this.canvas.style.cursor = 'default';
    }
  }

  setSpacePan(active) {
    this.spacePressed = !!active;
    this._updateCursor();
  }

  get activeLayer() {
    return this.layers[this.activeLayerIndex] || this.layers[0];
  }

  // Combine visible layers from bottom to top into composite this.grid
  _recomposite() {
    if (
      !this.grid ||
      this.grid.length !== this.rows ||
      (this.rows > 0 && (!this.grid[0] || this.grid[0].length !== this.cols))
    ) {
      this.grid = this._createGrid(this.rows, this.cols, this.bgColor);
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        let cellColor = this.bgColor;
        for (let i = 0; i < this.layers.length; i++) {
          const l = this.layers[i];
          if (!l || !l.visible || !l.grid) continue;
          const val = l.grid[r] && l.grid[r][c];
          if (val && val !== 'transparent') {
            cellColor = val;
          }
        }
        this.grid[r][c] = cellColor;
      }
    }
  }

  // --- LAYER MANAGEMENT ---
  addLayer(name = null) {
    this.onBeforeStroke(); // Save undo state
    const newId = `layer_${Date.now()}`;
    const newName = name || `Katman ${this.layers.length + 1}`;
    const newLayer = {
      id: newId,
      name: newName,
      visible: true,
      locked: false,
      opacity: 1.0,
      grid: this._createGrid(this.rows, this.cols, null)
    };
    this.layers.push(newLayer);
    this.activeLayerIndex = this.layers.length - 1;
    this._recomposite();
    this.render();
    this.onLayersChange(this.layers);
    this.onGridChange();
  }

  deleteLayer(index) {
    if (this.layers.length <= 1) return; // Keep at least one layer
    this.onBeforeStroke();
    this.layers.splice(index, 1);
    this.activeLayerIndex = Math.max(0, Math.min(this.activeLayerIndex, this.layers.length - 1));
    this._recomposite();
    this.render();
    this.onLayersChange(this.layers);
    this.onGridChange();
  }

  toggleLayerVisibility(index) {
    if (this.layers[index]) {
      this.onBeforeStroke();
      this.layers[index].visible = !this.layers[index].visible;
      this._recomposite();
      this.render();
      this.onLayersChange(this.layers);
      this.onGridChange();
    }
  }

  toggleLayerLock(index) {
    if (this.layers[index]) {
      this.layers[index].locked = !this.layers[index].locked;
      this.onLayersChange(this.layers);
    }
  }

  setActiveLayer(index) {
    if (index >= 0 && index < this.layers.length) {
      this.activeLayerIndex = index;
      this.onLayersChange(this.layers);
    }
  }

  moveLayerUp(index) {
    if (index < this.layers.length - 1) {
      this.onBeforeStroke();
      const tmp = this.layers[index];
      this.layers[index] = this.layers[index + 1];
      this.layers[index + 1] = tmp;
      if (this.activeLayerIndex === index) this.activeLayerIndex = index + 1;
      this._recomposite();
      this.render();
      this.onLayersChange(this.layers);
      this.onGridChange();
    }
  }

  moveLayerDown(index) {
    if (index > 0) {
      this.onBeforeStroke();
      const tmp = this.layers[index];
      this.layers[index] = this.layers[index - 1];
      this.layers[index - 1] = tmp;
      if (this.activeLayerIndex === index) this.activeLayerIndex = index - 1;
      this._recomposite();
      this.render();
      this.onLayersChange(this.layers);
      this.onGridChange();
    }
  }

  setLayers(layers, rows, cols, bgColor = null) {
    this.rows = rows;
    this.cols = cols;
    if (bgColor) this.bgColor = bgColor;

    this.layers = layers.map((layer, idx) => {
      const normalizedGrid = this._createGrid(rows, cols, idx === 0 ? this.bgColor : null);
      if (layer && Array.isArray(layer.grid)) {
        for (let r = 0; r < Math.min(rows, layer.grid.length); r++) {
          const srcRow = layer.grid[r];
          if (!Array.isArray(srcRow)) continue;
          for (let c = 0; c < Math.min(cols, srcRow.length); c++) {
            normalizedGrid[r][c] = srcRow[c];
          }
        }
      }
      return {
        id: (layer && layer.id) || `layer_${idx}_${Date.now()}`,
        name: (layer && layer.name) || (idx === 0 ? 'Arka Plan' : `Katman ${idx + 1}`),
        visible: layer && typeof layer.visible === 'boolean' ? layer.visible : true,
        locked: layer && typeof layer.locked === 'boolean' ? layer.locked : false,
        opacity: layer && typeof layer.opacity === 'number' ? layer.opacity : 1.0,
        grid: normalizedGrid
      };
    });

    this.activeLayerIndex = Math.max(0, Math.min(this.activeLayerIndex, this.layers.length - 1));
    this.grid = this._createGrid(rows, cols, this.bgColor);
    this._recomposite();
    this.activeKnittingRow = Math.min(this.activeKnittingRow, Math.max(0, rows - 1));
    this.clearSelection();
    this.resetView();
    this.render();
    this.onRowChange(this.activeKnittingRow);
    this.onLayersChange(this.layers);
  }

  // Rotate entire project (all layers) 90° clockwise ('cw') or counter-clockwise ('ccw')
  rotateProject(direction = 'cw') {
    const oldRows = this.rows;
    const oldCols = this.cols;
    if (oldRows <= 0 || oldCols <= 0 || !Array.isArray(this.layers) || this.layers.length === 0) return false;

    this.onBeforeStroke(); // Save undo snapshot before mutating

    const isCW = direction !== 'ccw';
    const newRows = oldCols;
    const newCols = oldRows;
    const dimsChanged = newRows !== oldRows || newCols !== oldCols;

    this.layers = this.layers.map((layer, idx) => {
      const fallback = idx === 0 ? this.bgColor : null;
      const newGrid = this._createGrid(newRows, newCols, fallback);
      const srcGrid = layer && Array.isArray(layer.grid) ? layer.grid : null;
      if (srcGrid) {
        for (let r = 0; r < oldRows; r++) {
          const srcRow = srcGrid[r];
          if (!Array.isArray(srcRow)) continue;
          for (let c = 0; c < oldCols; c++) {
            const val = srcRow[c];
            if (isCW) {
              // (r, c) -> (c, oldRows - 1 - r)
              newGrid[c][oldRows - 1 - r] = val;
            } else {
              // (r, c) -> (oldCols - 1 - c, r)
              newGrid[oldCols - 1 - c][r] = val;
            }
          }
        }
      }
      return { ...layer, grid: newGrid };
    });

    this.rows = newRows;
    this.cols = newCols;
    this.grid = this._createGrid(newRows, newCols, this.bgColor);
    this._recomposite();
    this.clearSelection();

    if (dimsChanged) {
      this.activeKnittingRow = Math.min(this.activeKnittingRow, Math.max(0, newRows - 1));
      this.resetView();
      this.onRowChange(this.activeKnittingRow);
    } else {
      this.render();
    }

    this.onLayersChange(this.layers);
    this.onGridChange();
    return true;
  }

  // Mirror entire project (all layers) horizontally (left <-> right) or vertically (top <-> bottom)
  flipProject(axis = 'horizontal') {
    const rows = this.rows;
    const cols = this.cols;
    if (rows <= 0 || cols <= 0 || !Array.isArray(this.layers) || this.layers.length === 0) return false;

    this.onBeforeStroke(); // Save undo snapshot before mutating

    const isHorizontal = axis !== 'vertical';

    this.layers = this.layers.map((layer, idx) => {
      const fallback = idx === 0 ? this.bgColor : null;
      const newGrid = this._createGrid(rows, cols, fallback);
      const srcGrid = layer && Array.isArray(layer.grid) ? layer.grid : null;
      if (srcGrid) {
        for (let r = 0; r < rows; r++) {
          const srcR = isHorizontal ? r : (rows - 1 - r);
          const srcRow = srcGrid[srcR];
          if (!Array.isArray(srcRow)) continue;
          for (let c = 0; c < cols; c++) {
            const srcC = isHorizontal ? (cols - 1 - c) : c;
            newGrid[r][c] = srcRow[srcC];
          }
        }
      }
      return { ...layer, grid: newGrid };
    });

    this._recomposite();
    this.clearSelection();
    this.render();
    this.onLayersChange(this.layers);
    this.onGridChange();
    return true;
  }

  setGrid(grid, rows, cols) {
    this.rows = rows;
    this.cols = cols;
    this.layers = [
      {
        id: 'layer_bg',
        name: 'Arka Plan',
        visible: true,
        locked: false,
        opacity: 1.0,
        grid: this._createGrid(rows, cols, this.bgColor)
      },
      {
        id: 'layer_motif',
        name: 'Desen Katmanı',
        visible: true,
        locked: false,
        opacity: 1.0,
        grid: grid.map(r => [...r])
      }
    ];
    this.activeLayerIndex = 1;
    this.grid = this._createGrid(rows, cols, this.bgColor);
    this._recomposite();
    this.activeKnittingRow = Math.min(this.activeKnittingRow, Math.max(0, rows - 1));
    this.clearSelection();
    this.resetView();
    this.render();
    this.onRowChange(this.activeKnittingRow);
    this.onLayersChange(this.layers);
  }

  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.render();
    this.onZoomChange(this.zoom);
  }

  // Generates a clean 128x128 snapshot PNG of the current composite grid for AI Vision inspection
  getSnapshotDataUrl(size = 128) {
    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = size;
      offscreen.height = size;
      const ctx = offscreen.getContext('2d');
      const pr = this.rows;
      const pc = this.cols;
      const cw = size / pc;
      const ch = size / pr;
      for (let r = 0; r < pr; r++) {
        for (let c = 0; c < pc; c++) {
          ctx.fillStyle = this.grid[r][c] || this.bgColor || '#FFFFFF';
          ctx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
        }
      }
      return offscreen.toDataURL('image/png');
    } catch (e) {
      console.warn('Could not generate canvas snapshot:', e);
      return null;
    }
  }

  // Keeps canvas backing store exactly in sync with its displayed CSS size (prevents stretched bitmap / click offset)
  _syncBackingStore() {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.clientWidth || 600;
    const h = this.canvas.clientHeight || 600;
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    this.ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
  }

  resize() {
    this._syncBackingStore();
    this.render();
  }

  getCellDimensions() {
    const w = this.canvas.clientWidth || 600;
    const h = this.canvas.clientHeight || 600;
    const availW = Math.max(40, w - this.margin.left - this.margin.right);
    const availH = Math.max(40, h - this.margin.top - this.margin.bottom);

    const ratio = this.useKnitRatio ? 21 / 28 : 1.0;
    const baseW = Math.max(4, Math.min(48, Math.min(availW / this.cols, availH / (this.rows * ratio))));
    const cellW = Math.max(3, baseW * this.zoom);
    const cellH = Math.max(2.25, cellW * ratio);

    const totalW = this.cols * cellW;
    const totalH = this.rows * cellH;
    const centerX = this.margin.left + availW / 2;
    const centerY = this.margin.top + availH / 2;
    const originX = centerX - totalW / 2 + this.panX;
    const originY = centerY - totalH / 2 + this.panY;

    return { cellW, cellH, originX, originY, totalW, totalH, centerX, centerY, availW, availH };
  }

  _clampPan() {
    const { totalW, totalH, availW, availH } = this.getCellDimensions();
    const keepVisible = 48;
    const maxPanX = Math.max(availW * 0.5, (totalW + availW) / 2 - keepVisible);
    const maxPanY = Math.max(availH * 0.5, (totalH + availH) / 2 - keepVisible);
    this.panX = Math.max(-maxPanX, Math.min(maxPanX, this.panX));
    this.panY = Math.max(-maxPanY, Math.min(maxPanY, this.panY));
  }

  setZoom(targetZoom, focalX = null, focalY = null) {
    const oldDims = this.getCellDimensions();
    const fx = focalX !== null ? focalX : oldDims.centerX;
    const fy = focalY !== null ? focalY : oldDims.centerY;

    const gridC = (fx - oldDims.originX) / oldDims.cellW;
    const gridR = (fy - oldDims.originY) / oldDims.cellH;

    const clampedZoom = Math.max(this.minZoom, Math.min(this.maxZoom, targetZoom));
    if (Math.abs(clampedZoom - this.zoom) < 1e-6) {
      this.onZoomChange(this.zoom);
      return this.zoom;
    }

    this.zoom = clampedZoom;
    const newDims = this.getCellDimensions();
    const newOriginX = fx - gridC * newDims.cellW;
    const newOriginY = fy - gridR * newDims.cellH;

    this.panX = newOriginX - (newDims.centerX - newDims.totalW / 2);
    this.panY = newOriginY - (newDims.centerY - newDims.totalH / 2);

    this._clampPan();
    this.render();
    this.onZoomChange(this.zoom);
    return this.zoom;
  }

  zoomBy(factor, focalX = null, focalY = null) {
    return this.setZoom(this.zoom * factor, focalX, focalY);
  }

  zoomIn(focalX = null, focalY = null) {
    return this.zoomBy(1.25, focalX, focalY);
  }

  zoomOut(focalX = null, focalY = null) {
    return this.zoomBy(1 / 1.25, focalX, focalY);
  }

  screenToCell(screenX, screenY) {
    const { cellW, cellH, originX, originY } = this.getCellDimensions();
    const col = Math.floor((screenX - originX) / cellW);
    const row = Math.floor((screenY - originY) / cellH);

    if (col >= 0 && col < this.cols && row >= 0 && row < this.rows) {
      return { row, col };
    }
    return null;
  }

  // Checks whether the current canvas is blank (all background / white stitches)
  isCanvasBlank() {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const val = this.grid[r][c];
        if (val && val !== '#FFFFFF' && val !== this.bgColor && val !== 'transparent') {
          return false;
        }
      }
    }
    return true;
  }

  // --- SELECTION ACTIONS (Photoshop-style) ---
  clearSelection() {
    if (this.transformState) {
      this.cancelTransform();
    }
    this.selectedCells.clear();
    this.selectionBounds = null;
    this.selectionDragStart = null;
    this.selectionCurrentCell = null;
    this.lassoPath = [];
    this.floatingPaste = null;
    this.render();
    this.onSelectionChange(false);
  }

  selectAll() {
    this.selectedCells.clear();
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        this.selectedCells.add(`${r},${c}`);
      }
    }
    this.selectionBounds = { minR: 0, maxR: this.rows - 1, minC: 0, maxC: this.cols - 1 };
    this.render();
    this.onSelectionChange(true);
  }

  fillSelection(color = this.activeColor) {
    if (this.selectedCells.size === 0 || this.activeLayer.locked) return;
    this.onBeforeStroke();

    for (const key of this.selectedCells) {
      const [r, c] = key.split(',').map(Number);
      this.activeLayer.grid[r][c] = color;
    }

    this._recomposite();
    this.render();
    this.onGridChange();
  }

  deleteSelection() {
    if (this.selectedCells.size === 0 || this.activeLayer.locked) return;
    this.onBeforeStroke();

    const emptyVal = this.activeLayerIndex === 0 ? this.bgColor : null;
    for (const key of this.selectedCells) {
      const [r, c] = key.split(',').map(Number);
      this.activeLayer.grid[r][c] = emptyVal;
    }

    this._recomposite();
    this.render();
    this.onGridChange();
  }

  copySelection() {
    if (this.selectedCells.size === 0) return;

    let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
    for (const key of this.selectedCells) {
      const [r, c] = key.split(',').map(Number);
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
    }

    const w = maxC - minC + 1;
    const h = maxR - minR + 1;
    const data = this._createGrid(h, w, null);

    for (const key of this.selectedCells) {
      const [r, c] = key.split(',').map(Number);
      data[r - minR][c - minC] = this.grid[r][c];
    }

    this.clipboard = { w, h, data, minR, minC };
  }

  pasteSelection() {
    if (!this.clipboard) return;
    // Spawn floating paste patch centered or offset
    this.floatingPaste = {
      r: Math.max(0, Math.min(this.rows - this.clipboard.h, this.clipboard.minR + 2)),
      c: Math.max(0, Math.min(this.cols - this.clipboard.w, this.clipboard.minC + 2)),
      w: this.clipboard.w,
      h: this.clipboard.h,
      data: this.clipboard.data.map(row => [...row])
    };
    this.render();
    this.onSelectionChange(true);
  }

  commitPaste() {
    if (!this.floatingPaste || this.activeLayer.locked) return;
    this.onBeforeStroke();

    const { r: startR, c: startC, w, h, data } = this.floatingPaste;
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const tr = startR + r;
        const tc = startC + c;
        if (tr >= 0 && tr < this.rows && tc >= 0 && tc < this.cols) {
          if (data[r][c] !== null && data[r][c] !== 'transparent') {
            this.activeLayer.grid[tr][tc] = data[r][c];
          }
        }
      }
    }

    this.floatingPaste = null;
    this._recomposite();
    this.render();
    this.onGridChange();
    this.onSelectionChange(this.selectedCells.size > 0);
  }

  // --- FREE TRANSFORM (Photoshop-style Scaling & Resizing) ---
  enterTransform() {
    if (this.selectedCells.size === 0 || this.activeLayer.locked) return;
    this.onBeforeStroke();

    let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
    for (const key of this.selectedCells) {
      const [r, c] = key.split(',').map(Number);
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
    }

    const w = maxC - minC + 1;
    const h = maxR - minR + 1;
    const sourceGrid = this._createGrid(h, w, null);

    // Extract selected pixels and clear them from active layer
    const emptyVal = this.activeLayerIndex === 0 ? this.bgColor : null;
    for (const key of this.selectedCells) {
      const [r, c] = key.split(',').map(Number);
      sourceGrid[r - minR][c - minC] = this.activeLayer.grid[r][c];
      this.activeLayer.grid[r][c] = emptyVal;
    }

    this.transformState = {
      sourceGrid,
      origR: minR,
      origC: minC,
      origW: w,
      origH: h,
      r: minR,
      c: minC,
      w: w,
      h: h,
      activeHandle: null,
      dragStartPt: null,
      dragStartBox: null
    };

    this._recomposite();
    this.render();
    this.onSelectionChange(true);
  }

  applyTransform() {
    if (!this.transformState || this.activeLayer.locked) return;
    this.onBeforeStroke();
    const { r: trR, c: trC, w: trW, h: trH, sourceGrid, origW, origH } = this.transformState;

    for (let r = 0; r < trH; r++) {
      const srcR = Math.min(origH - 1, Math.floor(r * (origH / trH)));
      const tr = trR + r;
      if (tr < 0 || tr >= this.rows) continue;

      for (let c = 0; c < trW; c++) {
        const srcC = Math.min(origW - 1, Math.floor(c * (origW / trW)));
        const tc = trC + c;
        if (tc < 0 || tc >= this.cols) continue;

        const color = sourceGrid[srcR][srcC];
        if (color && color !== 'transparent') {
          this.activeLayer.grid[tr][tc] = color;
        }
      }
    }

    this.transformState = null;
    this.selectedCells.clear();
    this.selectionBounds = null;
    this._recomposite();
    this.render();
    this.onGridChange();
    this.onSelectionChange(false);
  }

  cancelTransform() {
    if (!this.transformState) return;
    const { origR, origC, origW, origH, sourceGrid } = this.transformState;
    // Restore original pixels
    for (let r = 0; r < origH; r++) {
      const tr = origR + r;
      if (tr < 0 || tr >= this.rows) continue;
      for (let c = 0; c < origW; c++) {
        const tc = origC + c;
        if (tc < 0 || tc >= this.cols) continue;
        const color = sourceGrid[r][c];
        if (color && color !== 'transparent') {
          this.activeLayer.grid[tr][tc] = color;
        }
      }
    }
    this.transformState = null;
    this._recomposite();
    this.render();
    this.onSelectionChange(this.selectedCells.size > 0);
  }

  _getHandlePositions(bx, by, bw, bh) {
    return {
      nw: { x: bx, y: by, cursor: 'nwse-resize' },
      n:  { x: bx + bw / 2, y: by, cursor: 'ns-resize' },
      ne: { x: bx + bw, y: by, cursor: 'nesw-resize' },
      e:  { x: bx + bw, y: by + bh / 2, cursor: 'ew-resize' },
      se: { x: bx + bw, y: by + bh, cursor: 'nwse-resize' },
      s:  { x: bx + bw / 2, y: by + bh, cursor: 'ns-resize' },
      sw: { x: bx, y: by + bh, cursor: 'nesw-resize' },
      w:  { x: bx, y: by + bh / 2, cursor: 'ew-resize' }
    };
  }

  _getTransformHandle(screenX, screenY) {
    if (!this.transformState) return null;
    const { cellW, cellH, originX, originY } = this.getCellDimensions();
    const bx = originX + this.transformState.c * cellW;
    const by = originY + this.transformState.r * cellH;
    const bw = this.transformState.w * cellW;
    const bh = this.transformState.h * cellH;

    const handles = this._getHandlePositions(bx, by, bw, bh);
    const hitRadius = 14;

    for (const [key, pos] of Object.entries(handles)) {
      if (Math.hypot(screenX - pos.x, screenY - pos.y) <= hitRadius) {
        return { handle: key, cursor: pos.cursor };
      }
    }

    if (screenX >= bx && screenX <= bx + bw && screenY >= by && screenY <= by + bh) {
      return { handle: 'move', cursor: 'move' };
    }

    return null;
  }

  // --- EVENTS ---
  _getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    const cw = this.canvas.clientWidth || rect.width || 1;
    const ch = this.canvas.clientHeight || rect.height || 1;
    const sx = rect.width > 0 ? cw / rect.width : 1;
    const sy = rect.height > 0 ? ch / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * sx,
      y: (e.clientY - rect.top) * sy
    };
  }

  _isDarkColor(hex) {
    if (!hex || typeof hex !== 'string') return false;
    const cached = this._darkColorCache.get(hex);
    if (cached !== undefined) return cached;

    let clean = hex.trim();
    if (!clean.startsWith('#')) {
      this._darkColorCache.set(hex, false);
      return false;
    }
    clean = clean.slice(1);
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    if (clean.length !== 6) {
      this._darkColorCache.set(hex, false);
      return false;
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const isDark = ((0.299 * r + 0.587 * g + 0.114 * b) / 255) < 0.38;
    this._darkColorCache.set(hex, isDark);
    return isDark;
  }

  _getRowBadgeRect() {
    if (!this.showRowStepper || this.activeKnittingRow < 0 || this.activeKnittingRow >= this.rows) {
      return null;
    }
    const { cellH, originX, originY } = this.getCellDimensions();
    const activeGridRow = this.rows - 1 - this.activeKnittingRow;
    const stepY = originY + activeGridRow * cellH;
    const label = `R${this.activeKnittingRow + 1}`;
    const badgeW = Math.max(30, label.length * 7 + 14);
    const badgeH = Math.max(22, Math.min(28, cellH));
    const badgeX = Math.max(4, originX - badgeW - 5);
    const badgeY = stepY + (cellH - badgeH) / 2;
    return { x: badgeX, y: badgeY, w: badgeW, h: badgeH, label, stepY, activeGridRow };
  }

  _hitTestRowBadge(screenX, screenY) {
    const rect = this._getRowBadgeRect();
    if (!rect) return false;
    const pad = 10;
    const { originX } = this.getCellDimensions();
    // Never let the badge grab area overlap the first stitch column
    const rightLimit = Math.min(rect.x + rect.w + pad, originX - 1);
    return (
      screenX >= rect.x - pad &&
      screenX <= rightLimit &&
      screenY >= rect.y - pad &&
      screenY <= rect.y + rect.h + pad
    );
  }

  _hitTestRowNumberMargin(screenX, screenY) {
    if (!this.showRowNumbers) return -1;
    const { cellH, originX, originY, totalW, totalH } = this.getCellDimensions();
    if (screenY < originY || screenY > originY + totalH) return -1;

    const inLeftMargin = screenX >= Math.max(0, originX - 42) && screenX < originX - 1;
    const inRightMargin = screenX > originX + totalW + 1 && screenX <= originX + totalW + 42;
    if (!inLeftMargin && !inRightMargin) return -1;

    const gridRow = Math.max(0, Math.min(this.rows - 1, Math.floor((screenY - originY) / cellH)));
    return this.rows - 1 - gridRow;
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => this._handlePointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this._handlePointerMove(e));
    this.canvas.addEventListener('pointerup', (e) => this._handlePointerUp(e));
    this.canvas.addEventListener('pointercancel', (e) => this._handlePointerUp(e));
    this.canvas.addEventListener('wheel', (e) => this._handleWheel(e), { passive: false });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.style.touchAction = 'none';
  }

  _handlePointerDown(e) {
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {}

    const pt = this._getCanvasPoint(e);
    this.activePointers.set(e.pointerId, { x: pt.x, y: pt.y, type: e.pointerType });

    if (this.activePointers.size === 2) {
      this.isDrawing = false;
      this.isSelecting = false;
      this.isPanning = false;
      this._ignoreUntilAllPointersUp = true;
      const pts = Array.from(this.activePointers.values());
      this.prevPinchDistance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.prevPinchCenter = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      return;
    }

    if (this._ignoreUntilAllPointersUp) return;

    // Tap (toggle inline stitch numbers) or Drag (move row) on the R{n} row stepper badge
    if (this.activePointers.size === 1 && e.button !== 1 && e.button !== 2 && this._hitTestRowBadge(pt.x, pt.y)) {
      this.isDraggingRowStepper = true;
      this.rowDragPointerId = e.pointerId;
      this._rowBadgeDownPt = { x: pt.x, y: pt.y };
      this._rowBadgeDragged = false;
      this._rowBadgeStartedOnBadge = true;
      this.canvas.style.cursor = 'grabbing';
      this.render();
      return;
    }

    // Click on left or right row numbers jumps the row selector directly to that row
    if (this.activePointers.size === 1 && e.button !== 1 && e.button !== 2) {
      const marginRow = this._hitTestRowNumberMargin(pt.x, pt.y);
      if (marginRow !== -1) {
        this.setActiveRow(marginRow);
        this.isDraggingRowStepper = true;
        this.rowDragPointerId = e.pointerId;
        this._rowBadgeDownPt = { x: pt.x, y: pt.y };
        this._rowBadgeDragged = true;
        this._rowBadgeStartedOnBadge = false;
        this.canvas.style.cursor = 'grabbing';
        this.render();
        return;
      }
    }

    const pointerType = e.pointerType;

    // Palm rejection: touch pans in stylus-only mode
    if (pointerType === 'touch' && this.stylusOnly) {
      this.isPanning = true;
      this.panStartX = pt.x - this.panX;
      this.panStartY = pt.y - this.panY;
      this._updateCursor();
      return;
    }

    if (e.button === 1 || e.button === 2 || e.altKey || this.spacePressed || this.currentTool === 'pan') {
      this.isPanning = true;
      this.panStartX = pt.x - this.panX;
      this.panStartY = pt.y - this.panY;
      this._updateCursor();
      return;
    }

    // Check if interacting with Free Transform handles or box
    if (this.transformState) {
      const hit = this._getTransformHandle(pt.x, pt.y);
      if (hit) {
        this.transformState.activeHandle = hit.handle;
        this.transformState.dragStartPt = { x: pt.x, y: pt.y };
        this.transformState.dragStartBox = {
          r: this.transformState.r,
          c: this.transformState.c,
          w: this.transformState.w,
          h: this.transformState.h
        };
        return;
      } else {
        // Clicking outside commits transform
        this.applyTransform();
      }
    }

    const cell = this.screenToCell(pt.x, pt.y);
    if (!cell) return;

    // Check if dragging floating paste patch
    if (this.floatingPaste) {
      const fp = this.floatingPaste;
      if (cell.row >= fp.r && cell.row < fp.r + fp.h && cell.col >= fp.c && cell.col < fp.c + fp.w) {
        this.isMovingPaste = true;
        this.pasteOffsetR = cell.row - fp.r;
        this.pasteOffsetC = cell.col - fp.c;
        return;
      } else {
        // Tap outside commits paste
        this.commitPaste();
      }
    }

    // Selection Tools Start
    if (['select_rect', 'select_ellipse', 'select_lasso'].includes(this.currentTool)) {
      this.isSelecting = true;
      this.selectionDragStart = cell;
      this.selectionCurrentCell = cell;
      if (this.currentTool === 'select_lasso') {
        this.lassoPath = [cell];
      }
      this.render();
      return;
    }

    // Drawing Tools: Check Layer lock
    if (this.activeLayer.locked) {
      return;
    }

    // Save undo state BEFORE stroke starts
    this.onBeforeStroke();

    this.isDrawing = true;
    this.dragStartCell = cell;
    this.lastCell = cell;

    if (this.currentTool === 'picker') {
      const picked = this.grid[cell.row][cell.col];
      this.onColorPick(picked);
      this.isDrawing = false;
      return;
    }

    if (this.currentTool === 'bucket') {
      this._floodFill(cell.row, cell.col, this.activeColor);
      this.isDrawing = false;
      this._recomposite();
      this.render();
      this.onGridChange();
      return;
    }

    if (this.currentTool === 'pen' || this.currentTool === 'eraser') {
      const drawColor = this.currentTool === 'eraser'
        ? (this.activeLayerIndex === 0 ? this.bgColor : null)
        : this.activeColor;

      this.activeLayer.grid[cell.row][cell.col] = drawColor;
      this._recomposite();
      this.render();
    }
  }

  _handlePointerMove(e) {
    const pt = this._getCanvasPoint(e);
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: pt.x, y: pt.y, type: e.pointerType });
    }

    // 2-Finger Pinch Zoom & Pan (focal-point locked)
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const currentCenter = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };

      // 1:1 two-finger pan
      this.panX += currentCenter.x - this.prevPinchCenter.x;
      this.panY += currentCenter.y - this.prevPinchCenter.y;

      if (this.prevPinchDistance > 5 && dist > 5) {
        const factor = dist / this.prevPinchDistance;
        this.zoomBy(factor, currentCenter.x, currentCenter.y);
      } else {
        this._clampPan();
        this.render();
      }

      this.prevPinchDistance = dist;
      this.prevPinchCenter = currentCenter;
      return;
    }

    if (this._ignoreUntilAllPointersUp) return;

    // Dragging the R{n} row stepper badge vertically (distinguish tap vs drag)
    if (this.isDraggingRowStepper) {
      if (this._rowBadgeStartedOnBadge && !this._rowBadgeDragged && this._rowBadgeDownPt) {
        if (Math.hypot(pt.x - this._rowBadgeDownPt.x, pt.y - this._rowBadgeDownPt.y) < 6) {
          return;
        }
        this._rowBadgeDragged = true;
      }

      const h = this.canvas.clientHeight || 600;
      const { cellH, originY } = this.getCellDimensions();
      const gridRow = Math.max(0, Math.min(this.rows - 1, Math.floor((pt.y - originY) / cellH)));
      const nextKnittingRow = this.rows - 1 - gridRow;

      // Gentle vertical edge auto-scroll while zoomed in
      const edgeZone = 28;
      if (pt.y < edgeZone) {
        this.panY += 8;
        this._clampPan();
      } else if (pt.y > h - edgeZone) {
        this.panY -= 8;
        this._clampPan();
      }

      if (nextKnittingRow !== this.activeKnittingRow) {
        this.activeKnittingRow = nextKnittingRow;
        this.onRowChange(this.activeKnittingRow);
      }
      this.render();
      return;
    }

    // Hover cursor feedback over R{n} badge or left/right row numbers on mouse
    if (!this.isDrawing && !this.isPanning && !this.isSelecting && !this.transformState && e.pointerType === 'mouse') {
      if (this._hitTestRowBadge(pt.x, pt.y)) {
        this.canvas.style.cursor = 'ns-resize';
      } else if (this._hitTestRowNumberMargin(pt.x, pt.y) !== -1) {
        this.canvas.style.cursor = 'pointer';
      } else {
        this._updateCursor();
      }
    }

    // Free Transform Dragging & Hover Cursor
    if (this.transformState) {
      if (this.transformState.activeHandle) {
        const { cellW, cellH } = this.getCellDimensions();
        const deltaX = pt.x - this.transformState.dragStartPt.x;
        const deltaY = pt.y - this.transformState.dragStartPt.y;
        const deltaC = Math.round(deltaX / cellW);
        const deltaR = Math.round(deltaY / cellH);
        const b = this.transformState.dragStartBox;
        const hnd = this.transformState.activeHandle;

        if (hnd === 'move') {
          this.transformState.c = Math.max(0, Math.min(this.cols - b.w, b.c + deltaC));
          this.transformState.r = Math.max(0, Math.min(this.rows - b.h, b.r + deltaR));
        } else if (hnd === 'se') {
          this.transformState.w = Math.max(1, Math.min(this.cols - b.c, b.w + deltaC));
          this.transformState.h = Math.max(1, Math.min(this.rows - b.r, b.h + deltaR));
        } else if (hnd === 'nw') {
          const newC = Math.max(0, Math.min(b.c + b.w - 1, b.c + deltaC));
          const newR = Math.max(0, Math.min(b.r + b.h - 1, b.r + deltaR));
          this.transformState.w = (b.c + b.w) - newC;
          this.transformState.h = (b.r + b.h) - newR;
          this.transformState.c = newC;
          this.transformState.r = newR;
        } else if (hnd === 'ne') {
          const newR = Math.max(0, Math.min(b.r + b.h - 1, b.r + deltaR));
          this.transformState.w = Math.max(1, Math.min(this.cols - b.c, b.w + deltaC));
          this.transformState.h = (b.r + b.h) - newR;
          this.transformState.r = newR;
        } else if (hnd === 'sw') {
          const newC = Math.max(0, Math.min(b.c + b.w - 1, b.c + deltaC));
          this.transformState.w = (b.c + b.w) - newC;
          this.transformState.h = Math.max(1, Math.min(this.rows - b.r, b.h + deltaR));
          this.transformState.c = newC;
        } else if (hnd === 'n') {
          const newR = Math.max(0, Math.min(b.r + b.h - 1, b.r + deltaR));
          this.transformState.h = (b.r + b.h) - newR;
          this.transformState.r = newR;
        } else if (hnd === 's') {
          this.transformState.h = Math.max(1, Math.min(this.rows - b.r, b.h + deltaR));
        } else if (hnd === 'w') {
          const newC = Math.max(0, Math.min(b.c + b.w - 1, b.c + deltaC));
          this.transformState.w = (b.c + b.w) - newC;
          this.transformState.c = newC;
        } else if (hnd === 'e') {
          this.transformState.w = Math.max(1, Math.min(this.cols - b.c, b.w + deltaC));
        }

        this.render();
        return;
      } else {
        const hit = this._getTransformHandle(pt.x, pt.y);
        this.canvas.style.cursor = hit ? hit.cursor : 'default';
      }
    }

    if (this.isPanning) {
      this.panX = pt.x - this.panStartX;
      this.panY = pt.y - this.panStartY;
      this._clampPan();
      this.render();
      return;
    }

    const cell = this.screenToCell(pt.x, pt.y);

    // Moving floating paste
    if (this.isMovingPaste && cell && this.floatingPaste) {
      this.floatingPaste.r = Math.max(0, Math.min(this.rows - this.floatingPaste.h, cell.row - this.pasteOffsetR));
      this.floatingPaste.c = Math.max(0, Math.min(this.cols - this.floatingPaste.w, cell.col - this.pasteOffsetC));
      this.render();
      return;
    }

    // Live selection drag
    if (this.isSelecting && cell) {
      this.selectionCurrentCell = cell;
      if (this.currentTool === 'select_lasso') {
        const last = this.lassoPath[this.lassoPath.length - 1];
        if (!last || last.row !== cell.row || last.col !== cell.col) {
          this.lassoPath.push(cell);
        }
      }
      this.render();
      return;
    }

    if (!this.isDrawing || !cell) return;

    if (this.currentTool === 'pen' || this.currentTool === 'eraser') {
      const drawColor = this.currentTool === 'eraser'
        ? (this.activeLayerIndex === 0 ? this.bgColor : null)
        : this.activeColor;

      if (this.lastCell) {
        this._drawLineOnActiveLayer(this.lastCell.col, this.lastCell.row, cell.col, cell.row, drawColor);
      } else {
        this.activeLayer.grid[cell.row][cell.col] = drawColor;
      }
      this.lastCell = cell;
      this._recomposite();
      this.render();
    } else if (this.currentTool === 'line' || this.currentTool === 'rect') {
      this.linePreviewEnd = cell;
      this.render();
    }
  }

  _handlePointerUp(e) {
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {}

    this.activePointers.delete(e.pointerId);

    if (this.activePointers.size < 2) {
      this.prevPinchDistance = 0;
    }
    if (this.activePointers.size === 0) {
      this._ignoreUntilAllPointersUp = false;
    }

    if (this.isDraggingRowStepper && (this.rowDragPointerId === null || e.pointerId === this.rowDragPointerId)) {
      const wasBadgeTap = this._rowBadgeStartedOnBadge && !this._rowBadgeDragged;
      this.isDraggingRowStepper = false;
      this.rowDragPointerId = null;
      this._rowBadgeStartedOnBadge = false;
      this._rowBadgeDragged = false;
      this._rowBadgeDownPt = null;
      if (wasBadgeTap) {
        this.showRowStitchNumbers = !this.showRowStitchNumbers;
      }
      this._updateCursor();
      this.render();
      return;
    }

    if (this.transformState && this.transformState.activeHandle) {
      this.transformState.activeHandle = null;
    }

    if (this.isPanning && this.activePointers.size === 0) {
      this.isPanning = false;
      this._updateCursor();
    }

    if (this.isMovingPaste) {
      this.isMovingPaste = false;
    }

    const pt = this._getCanvasPoint(e);

    // Finalize Selection
    if (this.isSelecting) {
      this.isSelecting = false;
      const start = this.selectionDragStart;
      const end = this.selectionCurrentCell || start;

      if (!e.shiftKey) {
        this.selectedCells.clear();
      }

      if (this.currentTool === 'select_rect' && start && end) {
        const minR = Math.min(start.row, end.row);
        const maxR = Math.max(start.row, end.row);
        const minC = Math.min(start.col, end.col);
        const maxC = Math.max(start.col, end.col);
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            this.selectedCells.add(`${r},${c}`);
          }
        }
      } else if (this.currentTool === 'select_ellipse' && start && end) {
        const minR = Math.min(start.row, end.row);
        const maxR = Math.max(start.row, end.row);
        const minC = Math.min(start.col, end.col);
        const maxC = Math.max(start.col, end.col);
        const centerR = (minR + maxR) / 2;
        const centerC = (minC + maxC) / 2;
        const radR = Math.max(0.5, (maxR - minR) / 2);
        const radC = Math.max(0.5, (maxC - minC) / 2);

        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            const dr = (r - centerR) / radR;
            const dc = (c - centerC) / radC;
            if (dr * dr + dc * dc <= 1.05) {
              this.selectedCells.add(`${r},${c}`);
            }
          }
        }
      } else if (this.currentTool === 'select_lasso' && this.lassoPath.length > 0) {
        for (const p of this.lassoPath) {
          this.selectedCells.add(`${p.row},${p.col}`);
        }
        if (this.lassoPath.length > 2) {
          this._rasterizeLassoPolygon(this.lassoPath);
        }
      }

      this.selectionDragStart = null;
      this.selectionCurrentCell = null;
      this.lassoPath = [];
      this.render();
      this.onSelectionChange(this.selectedCells.size > 0);
      return;
    }

    if (this.isDrawing) {
      const cell = this.screenToCell(pt.x, pt.y) || this.linePreviewEnd;

      if (this.currentTool === 'line' && cell && this.dragStartCell) {
        this._drawLineOnActiveLayer(
          this.dragStartCell.col,
          this.dragStartCell.row,
          cell.col,
          cell.row,
          this.activeColor
        );
        this._recomposite();
      } else if (this.currentTool === 'rect' && cell && this.dragStartCell) {
        const minR = Math.min(this.dragStartCell.row, cell.row);
        const maxR = Math.max(this.dragStartCell.row, cell.row);
        const minC = Math.min(this.dragStartCell.col, cell.col);
        const maxC = Math.max(this.dragStartCell.col, cell.col);

        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            this.activeLayer.grid[r][c] = this.activeColor;
          }
        }
        this._recomposite();
      }

      this.isDrawing = false;
      this.lastCell = null;
      this.dragStartCell = null;
      this.linePreviewEnd = null;
      this.render();
      this.onGridChange();
    }
  }

  _handleWheel(e) {
    e.preventDefault();
    const pt = this._getCanvasPoint(e);

    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 16;
    else if (e.deltaMode === 2) delta *= 300;

    // Trackpad pinch gestures emit ctrlKey=true with small continuous deltas
    const sensitivity = e.ctrlKey ? 0.01 : 0.0018;
    const rawFactor = Math.exp(-delta * sensitivity);
    const factor = Math.max(0.7, Math.min(1.45, rawFactor));

    this.zoomBy(factor, pt.x, pt.y);
  }

  _drawLineOnActiveLayer(x0, y0, x1, y1, color) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    let cx = x0;
    let cy = y0;

    while (true) {
      if (cx >= 0 && cx < this.cols && cy >= 0 && cy < this.rows) {
        this.activeLayer.grid[cy][cx] = color;
      }
      if (cx === x1 && cy === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }

  _floodFill(startRow, startCol, newColor) {
    const targetColor = this.activeLayer.grid[startRow][startCol];
    if (targetColor === newColor) return;

    const queue = [[startRow, startCol]];
    const visited = new Uint8Array(this.rows * this.cols);

    while (queue.length > 0) {
      const [r, c] = queue.pop();
      const idx = r * this.cols + c;
      if (visited[idx]) continue;
      visited[idx] = 1;

      if (this.activeLayer.grid[r][c] === targetColor) {
        this.activeLayer.grid[r][c] = newColor;

        if (r > 0 && !visited[(r - 1) * this.cols + c]) queue.push([r - 1, c]);
        if (r < this.rows - 1 && !visited[(r + 1) * this.cols + c]) queue.push([r + 1, c]);
        if (c > 0 && !visited[r * this.cols + (c - 1)]) queue.push([r, c - 1]);
        if (c < this.cols - 1 && !visited[r * this.cols + (c + 1)]) queue.push([r, c + 1]);
      }
    }
  }

  _rasterizeLassoPolygon(poly) {
    if (poly.length < 3) return;
    let minR = this.rows, maxR = 0, minC = this.cols, maxC = 0;
    for (const p of poly) {
      if (p.row < minR) minR = p.row;
      if (p.row > maxR) maxR = p.row;
      if (p.col < minC) minC = p.col;
      if (p.col > maxC) maxC = p.col;
    }

    const n = poly.length;
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        let inside = false;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = poly[i].col, yi = poly[i].row;
          const xj = poly[j].col, yj = poly[j].row;
          const intersect = ((yi > r) !== (yj > r)) && (c < (xj - xi) * (r - yi) / (yj - yi) + xi);
          if (intersect) inside = !inside;
        }
        if (inside) {
          this.selectedCells.add(`${r},${c}`);
        }
      }
    }
  }

  stepRow(delta = 1) {
    const nextRow = Math.max(0, Math.min(this.rows - 1, this.activeKnittingRow + delta));
    this.showRowStepper = true;
    this.activeKnittingRow = nextRow;

    // Keep active row visible if zoomed in
    const h = this.canvas.clientHeight || 600;
    const { cellH, originY } = this.getCellDimensions();
    const currentGridRow = this.rows - 1 - this.activeKnittingRow;
    const stepY = originY + currentGridRow * cellH;
    const padTop = this.margin.top + 8;
    const padBottom = h - this.margin.bottom - 8;

    if (stepY < padTop) {
      this.panY += (padTop - stepY);
      this._clampPan();
    } else if (stepY + cellH > padBottom) {
      this.panY -= ((stepY + cellH) - padBottom);
      this._clampPan();
    }

    this.render();
    this.onRowChange(this.activeKnittingRow);
    return this.activeKnittingRow;
  }

  setActiveRow(rowIndex) {
    const clamped = Math.max(0, Math.min(this.rows - 1, rowIndex));
    this.showRowStepper = true;
    this.activeKnittingRow = clamped;
    this.render();
    this.onRowChange(this.activeKnittingRow);
    return this.activeKnittingRow;
  }

  toggleStepper() {
    this.showRowStepper = !this.showRowStepper;
    this.render();
    return this.showRowStepper;
  }

  toggleGridContrast(forceState = undefined) {
    this.highContrastGrid = typeof forceState === 'boolean' ? forceState : !this.highContrastGrid;
    this.render();
    return this.highContrastGrid;
  }

  getPatternColorCounts() {
    const counts = new Map();
    for (let r = 0; r < this.rows; r++) {
      const row = this.grid[r];
      if (!row) continue;
      for (let c = 0; c < this.cols; c++) {
        const raw = row[c] || this.bgColor || '#FFFFFF';
        const hex = typeof raw === 'string' ? raw.trim().toUpperCase() : '#FFFFFF';
        counts.set(hex, (counts.get(hex) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([color, count]) => ({ color, count }))
      .sort((a, b) => b.count - a.count);
  }

  replaceColorInPattern(oldHex, newHex) {
    const oldNorm = typeof oldHex === 'string' ? oldHex.trim().toUpperCase() : '';
    const newNorm = typeof newHex === 'string' ? newHex.trim().toUpperCase() : '';
    if (!oldNorm || !newNorm || oldNorm === newNorm) return 0;

    this.onBeforeStroke();
    let replaced = 0;

    for (let i = 0; i < this.layers.length; i++) {
      const layer = this.layers[i];
      if (!layer || !layer.visible || !layer.grid) continue;
      for (let r = 0; r < this.rows; r++) {
        const lRow = layer.grid[r];
        if (!lRow) continue;
        for (let c = 0; c < this.cols; c++) {
          const val = lRow[c];
          if (typeof val === 'string' && val.trim().toUpperCase() === oldNorm) {
            lRow[c] = newNorm;
            replaced++;
          }
        }
      }
    }

    // If background color itself was oldNorm, also update bgColor and empty layer_bg cells
    if ((this.bgColor || '#FFFFFF').trim().toUpperCase() === oldNorm) {
      this.bgColor = newNorm;
      if (this.layers[0] && this.layers[0].grid) {
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            const v = this.layers[0].grid[r][c];
            if (!v || v === 'transparent' || v.trim().toUpperCase() === oldNorm) {
              this.layers[0].grid[r][c] = newNorm;
            }
          }
        }
      }
      replaced = Math.max(replaced, 1);
    }

    this._recomposite();
    this.render();
    this.onGridChange();
    return replaced;
  }

  stepRowUp() {
    return this.stepRow(1);
  }

  stepRowDown() {
    return this.stepRow(-1);
  }

  render() {
    this._syncBackingStore();
    const ctx = this.ctx;
    const w = this.canvas.clientWidth || 600;
    const h = this.canvas.clientHeight || 600;

    const isLight = document.body && document.body.classList.contains('light-theme');

    ctx.fillStyle = isLight ? '#f1f5f9' : '#1e1e24';
    ctx.fillRect(0, 0, w, h);

    const { cellW, cellH, originX, originY, totalW, totalH } = this.getCellDimensions();

    // 1. Shadow & Canvas Surface
    ctx.save();
    ctx.shadowColor = isLight ? 'rgba(0, 0, 0, 0.12)' : 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(originX, originY, totalW, totalH);
    ctx.restore();

    // 2. Draw Composite Layer Cells
    const dpr = window.devicePixelRatio || 1;
    const snap = (v) => Math.round(v * dpr) / dpr;

    if (this.highContrastGrid) {
      for (let r = 0; r < this.rows; r++) {
        const y1 = snap(originY + r * cellH);
        const y2 = snap(originY + (r + 1) * cellH);
        if (y2 < 0 || y1 > h) continue;
        const ch = Math.max(1 / dpr, y2 - y1);

        for (let c = 0; c < this.cols; c++) {
          const x1 = snap(originX + c * cellW);
          const x2 = snap(originX + (c + 1) * cellW);
          if (x2 < 0 || x1 > w) continue;
          const cw = Math.max(1 / dpr, x2 - x1);

          ctx.fillStyle = this.grid[r][c] || '#FFFFFF';
          ctx.fillRect(x1, y1, cw, ch);
        }
      }
    } else {
      for (let r = 0; r < this.rows; r++) {
        const y1 = Math.round(originY + r * cellH);
        const y2 = Math.round(originY + (r + 1) * cellH);
        if (y2 < 0 || y1 > h) continue;
        const ch = Math.max(1, y2 - y1);

        for (let c = 0; c < this.cols; c++) {
          const x1 = Math.round(originX + c * cellW);
          const x2 = Math.round(originX + (c + 1) * cellW);
          if (x2 < 0 || x1 > w) continue;
          const cw = Math.max(1, x2 - x1);

          ctx.fillStyle = this.grid[r][c] || '#FFFFFF';
          ctx.fillRect(x1, y1, cw, ch);
        }
      }
    }

    // 3. Draw Floating Paste Patch (If actively pasting)
    if (this.floatingPaste) {
      const { r: pr, c: pc, w: pw, h: ph, data } = this.floatingPaste;
      ctx.save();
      for (let r = 0; r < ph; r++) {
        for (let c = 0; c < pw; c++) {
          const color = data[r][c];
          if (color && color !== 'transparent') {
            const px = originX + (pc + c) * cellW;
            const py = originY + (pr + r) * cellH;
            ctx.fillStyle = color;
            ctx.fillRect(px, py, cellW, cellH);
          }
        }
      }
      // Floating box border
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -this.marchingAntsPhase;
      ctx.strokeRect(originX + pc * cellW, originY + pr * cellH, pw * cellW, ph * cellH);
      ctx.restore();
    }

    // 3.5. Draw Free Transform Box & Handles (Photoshop style)
    if (this.transformState) {
      const { r: trR, c: trC, w: trW, h: trH, sourceGrid, origW, origH } = this.transformState;
      ctx.save();
      // Draw resampled pixels
      for (let r = 0; r < trH; r++) {
        const srcR = Math.min(origH - 1, Math.floor(r * (origH / trH)));
        const py = originY + (trR + r) * cellH;
        if (py + cellH < 0 || py > h) continue;

        for (let c = 0; c < trW; c++) {
          const srcC = Math.min(origW - 1, Math.floor(c * (origW / trW)));
          const color = sourceGrid[srcR][srcC];
          if (color && color !== 'transparent') {
            const px = originX + (trC + c) * cellW;
            if (px + cellW < 0 || px > w) continue;
            ctx.fillStyle = color;
            ctx.fillRect(px, py, cellW, cellH);
          }
        }
      }

      // Draw bounding box
      const bx = originX + trC * cellW;
      const by = originY + trR * cellH;
      const bw = trW * cellW;
      const bh = trH * cellH;

      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -this.marchingAntsPhase;
      ctx.strokeRect(bx, by, bw, bh);

      // Draw 8 handle knobs
      ctx.setLineDash([]);
      const handles = this._getHandlePositions(bx, by, bw, bh);
      const handleSize = 9;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;

      for (const pos of Object.values(handles)) {
        ctx.fillRect(pos.x - handleSize / 2, pos.y - handleSize / 2, handleSize, handleSize);
        ctx.strokeRect(pos.x - handleSize / 2, pos.y - handleSize / 2, handleSize, handleSize);
      }
      ctx.restore();
    }

    // 4. Draw Selected Cells Overlay & Marching Ants
    if (this.selectedCells.size > 0 && !this.transformState) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      for (const key of this.selectedCells) {
        const [r, c] = key.split(',').map(Number);
        const x = originX + c * cellW;
        const y = originY + r * cellH;
        ctx.fillRect(x, y, cellW, cellH);
      }

      // Marching ants boundary
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -this.marchingAntsPhase;

      for (const key of this.selectedCells) {
        const [r, c] = key.split(',').map(Number);
        const x = originX + c * cellW;
        const y = originY + r * cellH;

        if (!this.selectedCells.has(`${r-1},${c}`)) { // Top border
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cellW, y); ctx.stroke();
        }
        if (!this.selectedCells.has(`${r+1},${c}`)) { // Bottom border
          ctx.beginPath(); ctx.moveTo(x, y + cellH); ctx.lineTo(x + cellW, y + cellH); ctx.stroke();
        }
        if (!this.selectedCells.has(`${r},${c-1}`)) { // Left border
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + cellH); ctx.stroke();
        }
        if (!this.selectedCells.has(`${r},${c+1}`)) { // Right border
          ctx.beginPath(); ctx.moveTo(x + cellW, y); ctx.lineTo(x + cellW, y + cellH); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 5. Draw Live Selection Drag Preview
    if (this.isSelecting && this.selectionDragStart && this.selectionCurrentCell) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);

      if (this.currentTool === 'select_rect') {
        const minR = Math.min(this.selectionDragStart.row, this.selectionCurrentCell.row);
        const maxR = Math.max(this.selectionDragStart.row, this.selectionCurrentCell.row);
        const minC = Math.min(this.selectionDragStart.col, this.selectionCurrentCell.col);
        const maxC = Math.max(this.selectionDragStart.col, this.selectionCurrentCell.col);
        ctx.strokeRect(
          originX + minC * cellW,
          originY + minR * cellH,
          (maxC - minC + 1) * cellW,
          (maxR - minR + 1) * cellH
        );
      } else if (this.currentTool === 'select_ellipse') {
        const minR = Math.min(this.selectionDragStart.row, this.selectionCurrentCell.row);
        const maxR = Math.max(this.selectionDragStart.row, this.selectionCurrentCell.row);
        const minC = Math.min(this.selectionDragStart.col, this.selectionCurrentCell.col);
        const maxC = Math.max(this.selectionDragStart.col, this.selectionCurrentCell.col);
        const cx = originX + (minC + maxC + 1) * cellW / 2;
        const cy = originY + (minR + maxR + 1) * cellH / 2;
        const rx = Math.max(1, (maxC - minC + 1) * cellW / 2);
        const ry = Math.max(1, (maxR - minR + 1) * cellH / 2);
        ctx.beginPath();
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.restore();
        ctx.stroke();
      } else if (this.currentTool === 'select_lasso' && this.lassoPath.length > 1) {
        ctx.beginPath();
        const first = this.lassoPath[0];
        ctx.moveTo(originX + (first.col + 0.5) * cellW, originY + (first.row + 0.5) * cellH);
        for (let i = 1; i < this.lassoPath.length; i++) {
          const pt = this.lassoPath[i];
          ctx.lineTo(originX + (pt.col + 0.5) * cellW, originY + (pt.row + 0.5) * cellH);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Draw live preview line/rect if dragging pen
    if (this.isDrawing && this.dragStartCell && this.linePreviewEnd) {
      ctx.fillStyle = this.activeColor;
      if (this.currentTool === 'line') {
        ctx.strokeStyle = this.activeColor;
        ctx.lineWidth = Math.max(2, cellW * 0.4);
        ctx.beginPath();
        const startX = originX + (this.dragStartCell.col + 0.5) * cellW;
        const startY = originY + (this.dragStartCell.row + 0.5) * cellH;
        const endX = originX + (this.linePreviewEnd.col + 0.5) * cellW;
        const endY = originY + (this.linePreviewEnd.row + 0.5) * cellH;
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      } else if (this.currentTool === 'rect') {
        const minR = Math.min(this.dragStartCell.row, this.linePreviewEnd.row);
        const maxR = Math.max(this.dragStartCell.row, this.linePreviewEnd.row);
        const minC = Math.min(this.dragStartCell.col, this.linePreviewEnd.col);
        const maxC = Math.max(this.dragStartCell.col, this.linePreviewEnd.col);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(
          originX + minC * cellW,
          originY + minR * cellH,
          (maxC - minC + 1) * cellW,
          (maxR - minR + 1) * cellH
        );
      }
    }

    // 7. Row Stepper Soft Highlight Tint (drawn under grid lines)
    const hasActiveStepper = this.showRowStepper && this.activeKnittingRow >= 0 && this.activeKnittingRow < this.rows;
    const activeStepperGridRow = hasActiveStepper ? (this.rows - 1 - this.activeKnittingRow) : -1;
    if (hasActiveStepper) {
      const stepY = originY + activeStepperGridRow * cellH;
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.fillRect(originX, stepY, totalW, cellH);
      ctx.restore();
    }

    // 8. Grid Lines (Classic Default vs Optional High-Contrast Tablet Clarity Mode)
    if (!this.highContrastGrid) {
      const thinGridColor = isLight ? '#cbd5e1' : '#475569';
      const thickGridColor = isLight ? '#64748b' : '#94a3b8';

      for (let c = 0; c <= this.cols; c++) {
        const x = Math.round(originX + c * cellW) + 0.5;
        if (x < -2 || x > w + 2) continue;
        const isFifth = c > 0 && c < this.cols && c % 5 === 0;
        ctx.strokeStyle = isFifth ? thickGridColor : thinGridColor;
        ctx.lineWidth = isFifth ? 1.5 : 0.8;
        ctx.beginPath();
        ctx.moveTo(x, originY);
        ctx.lineTo(x, originY + totalH);
        ctx.stroke();
      }

      for (let r = 0; r <= this.rows; r++) {
        const y = Math.round(originY + r * cellH) + 0.5;
        if (y < -2 || y > h + 2) continue;
        const rowFromBottom = this.rows - r;
        const isFifth = rowFromBottom > 0 && rowFromBottom < this.rows && rowFromBottom % 5 === 0;
        ctx.strokeStyle = isFifth ? thickGridColor : thinGridColor;
        ctx.lineWidth = isFifth ? 1.5 : 0.8;
        ctx.beginPath();
        ctx.moveTo(originX, y);
        ctx.lineTo(originX + totalW, y);
        ctx.stroke();
      }
    } else {
      const thinGridColor = '#64748b';
      const thickGridColor = '#1e293b';
      const snapLine = (v) => (Math.round(v * dpr) + 0.5) / dpr;
      const thinLineW = Math.max(1 / dpr, cellW >= 10 ? 1.0 : 0.9);
      const thickLineW = Math.max(1.5 / dpr, 1.6);

      for (let c = 0; c <= this.cols; c++) {
        const x = snapLine(originX + c * cellW);
        if (x < -2 || x > w + 2) continue;
        const isFifth = c > 0 && c < this.cols && c % 5 === 0;
        ctx.strokeStyle = isFifth ? thickGridColor : thinGridColor;
        ctx.lineWidth = isFifth ? thickLineW : thinLineW;
        ctx.beginPath();
        ctx.moveTo(x, originY);
        ctx.lineTo(x, originY + totalH);
        ctx.stroke();
      }

      for (let r = 0; r <= this.rows; r++) {
        const y = snapLine(originY + r * cellH);
        if (y < -2 || y > h + 2) continue;
        const rowFromBottom = this.rows - r;
        const isFifth = rowFromBottom > 0 && rowFromBottom < this.rows && rowFromBottom % 5 === 0;
        ctx.strokeStyle = isFifth ? thickGridColor : thinGridColor;
        ctx.lineWidth = isFifth ? thickLineW : thinLineW;
        ctx.beginPath();
        ctx.moveTo(originX, y);
        ctx.lineTo(originX + totalW, y);
        ctx.stroke();
      }

      // Crisp outer chart frame
      ctx.strokeStyle = thickGridColor;
      ctx.lineWidth = thickLineW;
      ctx.strokeRect(snap(originX), snap(originY), snap(totalW), snap(totalH));

      // Contrast-adaptive light separators between adjacent dark stitches
      if (cellW >= 4.5) {
        ctx.save();
        const darkThinW = Math.max(1 / dpr, 0.9);
        const darkThickW = Math.max(1.4 / dpr, 1.4);

        for (let r = 0; r < this.rows; r++) {
          const y1 = snap(originY + r * cellH);
          const y2 = snap(originY + (r + 1) * cellH);
          if (y2 < 0 || y1 > h) continue;
          const bottomRowFromBottom = this.rows - (r + 1);
          const isFifthRow = bottomRowFromBottom > 0 && bottomRowFromBottom < this.rows && bottomRowFromBottom % 5 === 0;

          for (let c = 0; c < this.cols; c++) {
            const colColor = this.grid[r][c];
            if (!this._isDarkColor(colColor)) continue;

            const x1 = snap(originX + c * cellW);
            const x2 = snap(originX + (c + 1) * cellW);
            if (x2 < 0 || x1 > w) continue;

            if (c + 1 < this.cols && this._isDarkColor(this.grid[r][c + 1])) {
              const isFifthCol = (c + 1) % 5 === 0;
              const lx = snapLine(originX + (c + 1) * cellW);
              ctx.strokeStyle = isFifthCol ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.34)';
              ctx.lineWidth = isFifthCol ? darkThickW : darkThinW;
              ctx.beginPath();
              ctx.moveTo(lx, y1);
              ctx.lineTo(lx, y2);
              ctx.stroke();
            }

            if (r + 1 < this.rows && this._isDarkColor(this.grid[r + 1][c])) {
              const ly = snapLine(originY + (r + 1) * cellH);
              ctx.strokeStyle = isFifthRow ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.34)';
              ctx.lineWidth = isFifthRow ? darkThickW : darkThinW;
              ctx.beginPath();
              ctx.moveTo(x1, ly);
              ctx.lineTo(x2, ly);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }
    }

    // 9. Row & Stitch Numbers in margins
    if (this.showRowNumbers) {
      ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let c = 0; c < this.cols; c++) {
        if (cellW >= 18 || (c + 1) % 5 === 0 || c === 0 || c === this.cols - 1) {
          const x = originX + (c + 0.5) * cellW;
          if (x < -20 || x > w + 20) continue;
          ctx.fillText(`${c + 1}`, x, originY + totalH + 12);
          ctx.fillText(`${c + 1}`, x, originY - 10);
        }
      }

      ctx.textAlign = 'right';
      for (let r = 0; r < this.rows; r++) {
        const knitRowNumber = this.rows - r;
        if (cellH >= 16 || knitRowNumber % 5 === 0 || knitRowNumber === 1 || knitRowNumber === this.rows) {
          const y = originY + (r + 0.5) * cellH;
          if (y < -20 || y > h + 20) continue;
          if (!(hasActiveStepper && r === activeStepperGridRow)) {
            ctx.fillText(`${knitRowNumber}`, originX - 6, y);
          }
          ctx.fillText(`${knitRowNumber}`, originX + totalW + 20, y);
        }
      }
    }

    // 10. Crisp Row Stepper Border & Draggable Left Pill Badge (drawn on top)
    if (hasActiveStepper) {
      const badge = this._getRowBadgeRect();
      if (badge) {
        const stepY = badge.stepY;
        ctx.save();
        ctx.strokeStyle = this.isDraggingRowStepper ? '#38bdf8' : '#0284c7';
        ctx.lineWidth = this.isDraggingRowStepper ? 2.6 : 2.2;
        ctx.strokeRect(originX, stepY, totalW, cellH);

        const { x: badgeX, y: badgeY, w: badgeW, h: badgeH, label } = badge;

        if (this.isDraggingRowStepper) {
          ctx.shadowColor = 'rgba(56, 189, 248, 0.65)';
          ctx.shadowBlur = 10;
        }
        ctx.fillStyle = this.isDraggingRowStepper ? '#0ea5e9' : '#0284c7';
        ctx.beginPath();
        const rad = 5;
        ctx.moveTo(badgeX + rad, badgeY);
        ctx.lineTo(badgeX + badgeW - rad, badgeY);
        ctx.quadraticCurveTo(badgeX + badgeW, badgeY, badgeX + badgeW, badgeY + rad);
        ctx.lineTo(badgeX + badgeW, badgeY + badgeH - rad);
        ctx.quadraticCurveTo(badgeX + badgeW, badgeY + badgeH, badgeX + badgeW - rad, badgeY + badgeH);
        ctx.lineTo(badgeX + rad, badgeY + badgeH);
        ctx.quadraticCurveTo(badgeX, badgeY + badgeH, badgeX, badgeY + badgeH - rad);
        ctx.lineTo(badgeX, badgeY + rad);
        ctx.quadraticCurveTo(badgeX, badgeY, badgeX + rad, badgeY);
        ctx.closePath();
        ctx.fill();

        if (this.isDraggingRowStepper || this.showRowStitchNumbers) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = this.isDraggingRowStepper ? '#ffffff' : '#bae6fd';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, badgeX + badgeW / 2, badgeY + badgeH / 2);

        // Optional inline minimal column/stitch numbers above (if bottom row) or below the stepper line
        if (this.showRowStitchNumbers) {
          const isBottomRow = activeStepperGridRow === this.rows - 1;
          const stripH = Math.max(11, Math.min(15, Math.round(cellH * 0.56)));
          const stripY = isBottomRow ? (stepY - stripH) : (stepY + cellH);
          const fontSize = Math.max(7, Math.min(10, Math.floor(cellW * 0.54)));
          const stepCol = cellW >= 11 ? 1 : (cellW >= 7 ? 2 : 5);

          ctx.fillStyle = isLight ? 'rgba(248, 250, 252, 0.90)' : 'rgba(15, 23, 42, 0.84)';
          ctx.fillRect(originX, stripY, totalW, stripH);

          ctx.strokeStyle = isLight ? 'rgba(2, 132, 199, 0.45)' : 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(originX + 0.5, stripY + 0.5, Math.max(0, totalW - 1), Math.max(0, stripH - 1));

          ctx.fillStyle = isLight ? '#0f172a' : '#e0f2fe';
          ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const textY = stripY + stripH / 2 + 0.5;
          for (let c = 0; c < this.cols; c++) {
            const num = c + 1;
            if (stepCol > 1 && num !== 1 && num !== this.cols && num % stepCol !== 0) continue;
            const cx = originX + (c + 0.5) * cellW;
            if (cx < -16 || cx > w + 16) continue;
            ctx.fillText(`${num}`, cx, textY);
          }
        }
        ctx.restore();
      }
    }
  }
}

window.CanvasEditor = CanvasEditor;
