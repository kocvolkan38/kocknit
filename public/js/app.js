/**
 * KocKnit - Main Application Controller
 * Professional Knitting & Crochet Pattern Design Studio with Real-time Live Preview
 */

document.addEventListener('DOMContentLoaded', () => {
  // Hydrate unified vector design-app toolbar icons
  const iconSvg = (name, cls = 'v-icon') => (window.KocKnitIcons ? window.KocKnitIcons.svg(name, cls) : '');
  window.KocKnitIcons?.hydrate(document);

  // DOM Elements: Header, Brand Menu & Toolbar Controls
  const header = document.getElementById('app-header');
  const mainWorkspace = document.getElementById('main-workspace');
  const toolbarDragHandle = document.getElementById('toolbar-drag-handle');
  const brandMenuBtn = document.getElementById('brand-menu-btn');
  const brandDropdownMenu = document.getElementById('kocknit-dropdown-menu');
  const projectNameBadge = document.getElementById('project-name-badge');
  const quickSaveBtn = document.getElementById('quick-save-btn');
  const syncStatusPill = document.getElementById('sync-status-pill');
  const syncStatusText = document.getElementById('sync-status-text');
  const dockModeBtn = document.getElementById('dock-mode-btn');
  const collapseTopbarBtn = document.getElementById('collapse-topbar-btn');
  const expandTopbarBtn = document.getElementById('expand-topbar-btn');

  // Canvas & Split Panes
  const chartCanvas = document.getElementById('chart-canvas');
  const swatchCanvas = document.getElementById('swatch-canvas');
  const splitDivider = document.getElementById('split-divider');
  const drawingPane = document.getElementById('drawing-pane');
  const previewPane = document.getElementById('preview-pane');
  const toggleRightPaneBtn = document.getElementById('toggle-right-pane-btn');
  const rightPaneInner = previewPane?.querySelector('.right-pane-inner');
  const rightPatternColorsPane = document.getElementById('right-pattern-colors-pane');
  const dividerPatternPalette = document.getElementById('divider-pattern-palette');
  const rightPalettePane = document.getElementById('right-palette-pane');
  const dividerPaletteLayers = document.getElementById('divider-palette-layers');
  const rightLayersPane = document.getElementById('right-layers-pane');
  const dividerLayersSwatch = document.getElementById('divider-layers-swatch');
  const rightSwatchPane = document.getElementById('right-swatch-pane');
  const swatchWrap = document.getElementById('swatch-wrap');

  // Pattern Colors, Palette, Layers & Swatch Slidebar Elements
  const patternColorsDragHandle = document.getElementById('pattern-colors-drag-handle');
  const dockPatternColorsBtn = document.getElementById('dock-pattern-colors-btn');
  const patternColorsScrollArea = document.getElementById('pattern-colors-scroll-area');
  const patternColorsContainer = document.getElementById('pattern-colors-container');
  const patternColorsSlidebar = document.getElementById('pattern-colors-slidebar');
  const paletteDragHandle = document.getElementById('palette-drag-handle');
  const dockPaletteBtn = document.getElementById('dock-palette-btn');
  const paletteScrollArea = document.getElementById('palette-scroll-area');
  const paletteContainer = document.getElementById('palette-container');
  const paletteTrashZone = document.getElementById('palette-trash-zone');
  const paletteSlidebar = document.getElementById('palette-slidebar');
  const layersScrollArea = document.getElementById('layers-scroll-area');
  const layersSlidebar = document.getElementById('layers-slidebar');
  const swatchSlidebar = document.getElementById('swatch-slidebar');
  const swatchZoomInBtn = document.getElementById('swatch-zoom-in-btn');
  const swatchZoomOutBtn = document.getElementById('swatch-zoom-out-btn');
  const swatchZoomLevelBtn = document.getElementById('swatch-zoom-level-btn');
  const swatchResetViewBtn = document.getElementById('swatch-reset-view-btn');
  const toastEl = document.getElementById('toast');

  // Undo / Redo, Clear, Grid Contrast, Project Transform & Zoom Buttons
  const undoBtn = document.getElementById('undo-btn');
  const redoBtn = document.getElementById('redo-btn');
  const clearCanvasBtn = document.getElementById('clear-canvas-btn');
  const toggleGridContrastBtn = document.getElementById('toggle-grid-contrast-btn');
  const rotateLeftBtn = document.getElementById('rotate-left-btn');
  const rotateRightBtn = document.getElementById('rotate-right-btn');
  const flipHorizontalBtn = document.getElementById('flip-horizontal-btn');
  const flipVerticalBtn = document.getElementById('flip-vertical-btn');
  const resetViewBtn = document.getElementById('reset-view-btn');
  const zoomInBtn = document.getElementById('zoom-in-btn');
  const zoomOutBtn = document.getElementById('zoom-out-btn');
  const zoomLevelBtn = document.getElementById('zoom-level-btn');

  // Row Stepper Elements
  const stepRowLabel = document.getElementById('step-row-label');
  const stepDownBtn = document.getElementById('step-down-btn');
  const stepUpBtn = document.getElementById('step-up-btn');
  const toggleStepperBtn = document.getElementById('toggle-stepper-btn');

  // Selection Action Bar Elements
  const selectionActionBar = document.getElementById('selection-action-bar');
  const selTransformBtn = document.getElementById('sel-transform-btn');
  const selApplyTransformBtn = document.getElementById('sel-apply-transform-btn');
  const selFillBtn = document.getElementById('sel-fill-btn');
  const selCopyBtn = document.getElementById('sel-copy-btn');
  const selPasteBtn = document.getElementById('sel-paste-btn');
  const selDeleteBtn = document.getElementById('sel-delete-btn');
  const selCancelBtn = document.getElementById('sel-cancel-btn');

  // Layer Section Elements (Docked in Right Sidebar)
  const addLayerBtn = document.getElementById('add-layer-btn');
  const layersList = document.getElementById('layers-list');

  // In-App Color Picker Modal & Swatch Context Menu Elements
  const colorPickerModal = document.getElementById('color-picker-modal');
  const cpModalTitle = document.getElementById('cp-modal-title');
  const cpSvCanvas = document.getElementById('cp-sv-canvas');
  const cpHueCanvas = document.getElementById('cp-hue-canvas');
  const cpPreviewSwatch = document.getElementById('cp-preview-swatch');
  const cpHexInput = document.getElementById('cp-hex-input');
  const cpPresetsGrid = document.getElementById('cp-presets-grid');
  const cpAddMoreBtn = document.getElementById('cp-add-more-btn');
  const cpConfirmBtn = document.getElementById('cp-confirm-btn');

  const swatchContextMenu = document.getElementById('swatch-context-menu');
  const swatchMenuDot = document.getElementById('swatch-menu-dot');
  const swatchMenuHex = document.getElementById('swatch-menu-hex');
  const swatchMenuEditBtn = document.getElementById('swatch-menu-edit-btn');
  const swatchMenuCopyBtn = document.getElementById('swatch-menu-copy-btn');
  const swatchMenuDeleteBtn = document.getElementById('swatch-menu-delete-btn');

  // Menu Actions & Modals
  const appearanceMenuBtn = document.getElementById('appearance-menu-btn');
  const appearanceSubmenuPanel = document.getElementById('appearance-submenu-panel');
  const themeModeDarkBtn = document.getElementById('theme-mode-dark-btn');
  const themeModeLightBtn = document.getElementById('theme-mode-light-btn');
  const themeStyleOptionBtns = document.querySelectorAll('.submenu-option[data-theme-style]');
  const newProjectBtn = document.getElementById('new-project-btn');
  const openProjectsBtn = document.getElementById('open-projects-btn');
  const importProjectMenuBtn = document.getElementById('import-project-menu-btn');
  const importProjectsBtn = document.getElementById('import-projects-btn');
  const importProjectFileInput = document.getElementById('import-project-file-input');
  const projectsModalTitle = document.getElementById('projects-modal-title');
  const saveProjectBtn = document.getElementById('save-project-btn');
  const saveAsProjectBtn = document.getElementById('save-as-project-btn');
  const exportBtn = document.getElementById('export-btn');
  const backupsMenuBtn = document.getElementById('backups-menu-btn');
  const aboutMenuBtn = document.getElementById('about-menu-btn');
  const modeToggleBtn = document.getElementById('mode-toggle-btn');
  const hudPalmPill = document.getElementById('hud-palm-pill');

  const projectsModal = document.getElementById('projects-modal');
  const backupsModal = document.getElementById('backups-modal');
  const aboutModal = document.getElementById('about-modal');
  const newProjectModal = document.getElementById('new-project-modal');
  const saveAsModal = document.getElementById('save-as-modal');
  const saveAsTitleInput = document.getElementById('save-as-title-input');
  const confirmSaveAsBtn = document.getElementById('confirm-save-as-btn');
  const exportModal = document.getElementById('export-modal');
  const projectsGrid = document.getElementById('projects-grid');

  // Saved Layout Preferences
  let savedFloatingPos = { x: 14, y: 14 };
  try {
    const rawPos = localStorage.getItem('kocknit_floating_pos');
    if (rawPos) {
      const parsed = JSON.parse(rawPos);
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        savedFloatingPos = parsed;
      }
    }
  } catch {}

  let savedPalettePos = { x: Math.max(16, window.innerWidth - 240), y: 60 };
  try {
    const rawPalPos = localStorage.getItem('kocknit_palette_pos');
    if (rawPalPos) {
      const parsed = JSON.parse(rawPalPos);
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        savedPalettePos = parsed;
      }
    }
  } catch {}

  let savedPatternColorsPos = { x: Math.max(16, window.innerWidth - 470), y: 60 };
  try {
    const rawPcPos = localStorage.getItem('kocknit_pattern_colors_pos');
    if (rawPcPos) {
      const parsed = JSON.parse(rawPcPos);
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        savedPatternColorsPos = parsed;
      }
    }
  } catch {}

  let savedPaneRatios = { patternColors: 0.18, palette: 0.22, layers: 0.20, swatch: 0.40 };
  try {
    const rawRatios = localStorage.getItem('kocknit_pane_ratios');
    if (rawRatios) {
      const parsed = JSON.parse(rawRatios);
      if (
        typeof parsed.palette === 'number' &&
        typeof parsed.layers === 'number' &&
        typeof parsed.swatch === 'number' &&
        parsed.palette > 0.05 && parsed.layers > 0.05 && parsed.swatch > 0.05
      ) {
        const pc = (typeof parsed.patternColors === 'number' && parsed.patternColors > 0.05) ? parsed.patternColors : 0.18;
        const sum = pc + parsed.palette + parsed.layers + parsed.swatch;
        savedPaneRatios = {
          patternColors: pc / sum,
          palette: parsed.palette / sum,
          layers: parsed.layers / sum,
          swatch: parsed.swatch / sum
        };
      }
    }
  } catch {}

  let savedPalette = null;
  try {
    const rawPal = localStorage.getItem('kocknit_palette');
    if (rawPal) {
      const parsed = JSON.parse(rawPal);
      if (Array.isArray(parsed) && parsed.length > 0) savedPalette = parsed;
    }
  } catch {}

  let savedRecentColors = [];
  try {
    const rawRecent = localStorage.getItem('kocknit_recent_colors');
    if (rawRecent) {
      const parsed = JSON.parse(rawRecent);
      if (Array.isArray(parsed)) {
        savedRecentColors = parsed.filter(c => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.trim())).map(c => c.trim().toUpperCase());
      }
    }
  } catch {}

  let savedPaneFolded = { patternColors: false, palette: false, layers: false, swatch: false };
  try {
    const rawFolded = localStorage.getItem('kocknit_pane_folded');
    if (rawFolded) {
      const parsed = JSON.parse(rawFolded);
      if (parsed && typeof parsed === 'object') {
        savedPaneFolded = {
          patternColors: !!parsed.patternColors,
          palette: !!parsed.palette,
          layers: !!parsed.layers,
          swatch: !!parsed.swatch
        };
      }
    }
  } catch {}

  // Application State
  const state = {
    currentProjectId: null,
    projectName: 'Papatya Çiçek Tığ Deseni',
    rows: 32,
    cols: 32,
    bgColor: '#FFFFFF',
    knitFuzz: 'crisp', // Cotton fabric preview only
    swatchZoom: 1.0,
    swatchPanX: 0,
    swatchPanY: 0,
    swatchMinZoom: 0.4,
    swatchMaxZoom: 6.0,
    splitRatio: parseFloat(localStorage.getItem('kocknit_split_ratio') || '0.58'),
    paneRatios: savedPaneRatios,
    paneFolded: savedPaneFolded,
    rightPaneCollapsed: localStorage.getItem('kocknit_right_collapsed') === '1',
    topbarCollapsed: localStorage.getItem('kocknit_topbar_collapsed') === '1',
    toolbarFloating: localStorage.getItem('kocknit_toolbar_floating') === '1',
    floatingPos: savedFloatingPos,
    paletteFloating: localStorage.getItem('kocknit_palette_floating') === '1',
    paletteFloatingPos: savedPalettePos,
    patternColorsFloating: localStorage.getItem('kocknit_pattern_colors_floating') === '1',
    patternColorsFloatingPos: savedPatternColorsPos,
    recentColors: savedRecentColors,
    autoSaveTimer: null,
    isDirty: false
  };

  // Toast notification helper
  function showToast(msg, duration = 2200) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => toastEl.classList.remove('show'), duration);
  }

  // Smooth layout resize tracker during CSS transitions
  let layoutAnimId = null;
  function animateLayoutTransition(durationMs = 300) {
    if (layoutAnimId) cancelAnimationFrame(layoutAnimId);
    const start = performance.now();
    const tick = (now) => {
      canvasEditor.resize();
      if (!state.rightPaneCollapsed) {
        renderActivePreview();
      }
      if (now - start < durationMs) {
        layoutAnimId = requestAnimationFrame(tick);
      } else {
        layoutAnimId = null;
        canvasEditor.resize();
        if (!state.rightPaneCollapsed) {
          renderActivePreview();
        }
      }
    };
    layoutAnimId = requestAnimationFrame(tick);
  }

  // 1. INITIALIZE SUBSYSTEMS
  const historyMgr = new HistoryManager(50);
  const knitRenderer = new KnitRenderer();
  knitRenderer.stitchMode = 'crochet';

  const paletteMgr = new PaletteManager({
    container: paletteContainer,
    trashZone: paletteTrashZone,
    initialPalette: savedPalette,
    onColorSelect: (color) => {
      if (typeof canvasEditor !== 'undefined' && canvasEditor) {
        canvasEditor.activeColor = color;
      }
      recordRecentColor(color);
      if (typeof syncPatternColorsActiveState === 'function') {
        syncPatternColorsActiveState();
      }
    },
    onColorRemove: (removedColor) => {
      recordRecentColor(removedColor);
    },
    onPaletteChange: (palette) => {
      try {
        localStorage.setItem('kocknit_palette', JSON.stringify(palette));
      } catch {}
      scheduleAutoSave();
      requestAnimationFrame(() => paletteSlidebarCtrl?.update());
    },
    onRequestAddColor: (initialHex) => {
      openColorPickerModal(initialHex || '#E63946', null);
    },
    onSwatchContextMenu: (index, color, rect, clientX, clientY) => {
      openSwatchContextMenu(index, color, rect, clientX, clientY);
    },
    onCloseContextMenu: () => {
      closeSwatchContextMenu();
    },
    onToast: (msg) => showToast(msg)
  });

  // Delegated backup listener on paletteContainer so + button always opens modal on MacBook/Safari
  paletteContainer?.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('.add-color-btn')) {
      if (!colorPickerModal?.classList.contains('open')) {
        openColorPickerModal(paletteMgr.activeColor || '#E63946', null);
      }
    }
  });

  // 1.5. DYNAMIC RIGHT-SIDE SLIDEBAR HELPER (RENKLER & KATMANLAR)
  function createDomPaneSlidebar(scrollEl, slidebarEl) {
    const thumb = slidebarEl?.querySelector('.pane-slidebar-thumb');
    const update = () => {
      if (!scrollEl || !slidebarEl || !thumb) return;
      const viewH = scrollEl.clientHeight;
      const contentH = scrollEl.scrollHeight;
      const overflows = viewH > 0 && contentH > viewH + 2;

      slidebarEl.classList.toggle('hidden', !overflows);
      scrollEl.classList.toggle('has-slidebar', overflows);

      if (!overflows) return;
      const trackH = slidebarEl.clientHeight || viewH;
      const thumbH = Math.max(24, Math.min(trackH, Math.round((viewH / contentH) * trackH)));
      const maxScroll = Math.max(1, contentH - viewH);
      const ratio = Math.max(0, Math.min(1, scrollEl.scrollTop / maxScroll));
      const thumbTop = Math.round(ratio * Math.max(0, trackH - thumbH));

      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translateY(${thumbTop}px)`;
    };

    if (scrollEl && slidebarEl && thumb) {
      scrollEl.addEventListener('scroll', update, { passive: true });

      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(update);
        ro.observe(scrollEl);
        if (scrollEl.firstElementChild) ro.observe(scrollEl.firstElementChild);
      }

      if (typeof MutationObserver !== 'undefined' && scrollEl.firstElementChild) {
        const mo = new MutationObserver(() => requestAnimationFrame(update));
        mo.observe(scrollEl.firstElementChild, { childList: true });
      }

      let isDragging = false;
      let dragPointerId = null;
      let grabOffsetY = 0;

      const applyDragY = (clientY) => {
        const rect = slidebarEl.getBoundingClientRect();
        const trackH = rect.height || 1;
        const thumbH = thumb.offsetHeight || 24;
        const usable = Math.max(1, trackH - thumbH);
        const targetTop = Math.max(0, Math.min(usable, clientY - rect.top - grabOffsetY));
        const ratio = targetTop / usable;
        const maxScroll = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
        scrollEl.scrollTop = ratio * maxScroll;
        update();
      };

      slidebarEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        isDragging = true;
        dragPointerId = e.pointerId;
        slidebarEl.classList.add('dragging-slidebar');
        try { slidebarEl.setPointerCapture(e.pointerId); } catch {}

        const thumbRect = thumb.getBoundingClientRect();
        if (e.clientY >= thumbRect.top && e.clientY <= thumbRect.bottom) {
          grabOffsetY = e.clientY - thumbRect.top;
        } else {
          grabOffsetY = thumbRect.height / 2;
          applyDragY(e.clientY);
        }
      });

      slidebarEl.addEventListener('pointermove', (e) => {
        if (!isDragging || (dragPointerId !== null && e.pointerId !== dragPointerId)) return;
        e.preventDefault();
        applyDragY(e.clientY);
      });

      const stopDrag = (e) => {
        if (!isDragging || (dragPointerId !== null && e.pointerId !== dragPointerId)) return;
        isDragging = false;
        dragPointerId = null;
        slidebarEl.classList.remove('dragging-slidebar');
        try { slidebarEl.releasePointerCapture(e.pointerId); } catch {}
      };

      slidebarEl.addEventListener('pointerup', stopDrag);
      slidebarEl.addEventListener('pointercancel', stopDrag);
    }

    return { update };
  }

  const patternColorsSlidebarCtrl = createDomPaneSlidebar(patternColorsScrollArea, patternColorsSlidebar);
  const paletteSlidebarCtrl = createDomPaneSlidebar(paletteScrollArea, paletteSlidebar);
  const layersSlidebarCtrl = createDomPaneSlidebar(layersScrollArea, layersSlidebar);

  // 1.55. RECENT COLORS HISTORY (SON KULLANILAN RENKLER)
  function recordRecentColor(hex) {
    if (!hex || typeof hex !== 'string') return;
    let norm = hex.trim().toUpperCase();
    if (/^#[0-9A-F]{3}$/.test(norm)) {
      norm = `#${norm[1]}${norm[1]}${norm[2]}${norm[2]}${norm[3]}${norm[3]}`;
    }
    if (!/^#[0-9A-F]{6}$/.test(norm)) return;

    state.recentColors = [norm, ...state.recentColors.filter(c => c.toUpperCase() !== norm)].slice(0, 24);
    try {
      localStorage.setItem('kocknit_recent_colors', JSON.stringify(state.recentColors));
    } catch {}
    if (colorPickerModal?.classList.contains('open')) {
      renderRecentColorsGrid();
    }
  }

  function renderRecentColorsGrid() {
    if (!cpPresetsGrid) return;
    cpPresetsGrid.innerHTML = '';
    if (!state.recentColors || state.recentColors.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'cp-recent-empty';
      empty.style.gridColumn = '1 / -1';
      empty.textContent = 'Henüz son kullanılan renk yok.';
      cpPresetsGrid.appendChild(empty);
      return;
    }
    state.recentColors.forEach((hex) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cp-preset-swatch';
      btn.style.backgroundColor = hex;
      btn.title = `${hex} (Seçmek için tıklayın)`;
      btn.addEventListener('click', () => {
        const parsed = hexToHsv(hex);
        if (parsed) {
          cpState.h = parsed.h;
          cpState.s = parsed.s;
          cpState.v = parsed.v;
          renderColorPickerCanvases();
        }
      });
      cpPresetsGrid.appendChild(btn);
    });
  }

  // 1.6. IN-APP COLOR PICKER MODAL (ADD, EDIT PALETTE & REPLACE PATTERN COLOR MODES)
  const cpState = { h: 355, s: 0.75, v: 0.90, editIndex: null, replacePatternColor: null };

  function hsvToHex(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function hexToHsv(hex) {
    let clean = (hex || '').trim().replace('#', '');
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    const s = max === 0 ? 0 : d / max;
    return { h, s, v: max };
  }

  function renderColorPickerCanvases() {
    if (cpSvCanvas) {
      const ctx = cpSvCanvas.getContext('2d');
      const w = cpSvCanvas.width, h = cpSvCanvas.height;
      ctx.fillStyle = `hsl(${cpState.h}, 100%, 50%)`;
      ctx.fillRect(0, 0, w, h);

      const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
      whiteGrad.addColorStop(0, 'rgba(255,255,255,1)');
      whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = whiteGrad;
      ctx.fillRect(0, 0, w, h);

      const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
      blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
      blackGrad.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.fillStyle = blackGrad;
      ctx.fillRect(0, 0, w, h);

      const cx = cpState.s * w;
      const cy = (1 - cpState.v) * h;
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    if (cpHueCanvas) {
      const ctx = cpHueCanvas.getContext('2d');
      const w = cpHueCanvas.width, h = cpHueCanvas.height;
      const hueGrad = ctx.createLinearGradient(0, 0, w, 0);
      hueGrad.addColorStop(0, '#ff0000');
      hueGrad.addColorStop(1 / 6, '#ffff00');
      hueGrad.addColorStop(2 / 6, '#00ff00');
      hueGrad.addColorStop(3 / 6, '#00ffff');
      hueGrad.addColorStop(4 / 6, '#0000ff');
      hueGrad.addColorStop(5 / 6, '#ff00ff');
      hueGrad.addColorStop(1, '#ff0000');
      ctx.fillStyle = hueGrad;
      ctx.fillRect(0, 0, w, h);

      const hx = (cpState.h / 360) * w;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.fillRect(hx - 3, 1, 6, h - 2);
      ctx.strokeRect(hx - 3, 1, 6, h - 2);
    }

    const hex = hsvToHex(cpState.h, cpState.s, cpState.v);
    if (cpPreviewSwatch) cpPreviewSwatch.style.backgroundColor = hex;
    if (cpHexInput && document.activeElement !== cpHexInput) cpHexInput.value = hex;
  }

  function openColorPickerModal(initialHex = '#E63946', editIndex = null, replacePatternColor = null) {
    closeSwatchContextMenu();
    cpState.replacePatternColor = (typeof replacePatternColor === 'string' && replacePatternColor.trim())
      ? replacePatternColor.trim().toUpperCase()
      : null;
    cpState.editIndex = (!cpState.replacePatternColor && typeof editIndex === 'number' && editIndex >= 0)
      ? editIndex
      : null;

    const isReplacePattern = cpState.replacePatternColor !== null;
    const isEdit = cpState.editIndex !== null;

    if (cpModalTitle) {
      cpModalTitle.innerHTML = isReplacePattern
        ? `<span class="inline-icon">${iconSvg('swatches')}</span> Desendeki Rengi Değiştir`
        : (isEdit
          ? `<span class="inline-icon">${iconSvg('palette')}</span> Rengi Değiştir`
          : `<span class="inline-icon">${iconSvg('palette')}</span> Yeni İplik Rengi Ekle`);
    }
    if (cpAddMoreBtn) {
      cpAddMoreBtn.style.display = (isEdit || isReplacePattern) ? 'none' : '';
    }
    if (cpConfirmBtn) {
      cpConfirmBtn.innerHTML = isReplacePattern
        ? `<span class="inline-icon">${iconSvg('check', 'v-icon v-icon-sm')}</span> Desende Değiştir`
        : (isEdit
          ? `<span class="inline-icon">${iconSvg('check', 'v-icon v-icon-sm')}</span> Kaydet`
          : `<span class="inline-icon">${iconSvg('check', 'v-icon v-icon-sm')}</span> Ekle &amp; Seç`);
    }

    const safeHex = typeof initialHex === 'string' ? initialHex.trim() : '#E63946';
    const parsed = hexToHsv(safeHex);
    if (parsed && (isEdit || isReplacePattern || safeHex.toUpperCase() !== '#FFFFFF')) {
      cpState.h = parsed.h;
      cpState.s = parsed.s;
      cpState.v = parsed.v;
    } else {
      cpState.h = 355;
      cpState.s = 0.76;
      cpState.v = 0.90;
    }
    renderRecentColorsGrid();
    colorPickerModal?.classList.add('open');
    try {
      renderColorPickerCanvases();
    } catch (err) {
      console.warn('Color picker canvas render warning:', err);
    }
  }

  if (cpSvCanvas) {
    let draggingSv = false;
    const updateSv = (e) => {
      const rect = cpSvCanvas.getBoundingClientRect();
      cpState.s = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      cpState.v = 1 - Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      renderColorPickerCanvases();
    };
    cpSvCanvas.addEventListener('pointerdown', (e) => {
      draggingSv = true;
      try { cpSvCanvas.setPointerCapture(e.pointerId); } catch {}
      updateSv(e);
    });
    cpSvCanvas.addEventListener('pointermove', (e) => { if (draggingSv) updateSv(e); });
    const endSv = (e) => {
      if (!draggingSv) return;
      draggingSv = false;
      try { cpSvCanvas.releasePointerCapture(e.pointerId); } catch {}
    };
    cpSvCanvas.addEventListener('pointerup', endSv);
    cpSvCanvas.addEventListener('pointercancel', endSv);
  }

  if (cpHueCanvas) {
    let draggingHue = false;
    const updateHue = (e) => {
      const rect = cpHueCanvas.getBoundingClientRect();
      cpState.h = Math.max(0, Math.min(359.9, ((e.clientX - rect.left) / rect.width) * 360));
      renderColorPickerCanvases();
    };
    cpHueCanvas.addEventListener('pointerdown', (e) => {
      draggingHue = true;
      try { cpHueCanvas.setPointerCapture(e.pointerId); } catch {}
      updateHue(e);
    });
    cpHueCanvas.addEventListener('pointermove', (e) => { if (draggingHue) updateHue(e); });
    const endHue = (e) => {
      if (!draggingHue) return;
      draggingHue = false;
      try { cpHueCanvas.releasePointerCapture(e.pointerId); } catch {}
    };
    cpHueCanvas.addEventListener('pointerup', endHue);
    cpHueCanvas.addEventListener('pointercancel', endHue);
  }

  cpHexInput?.addEventListener('input', () => {
    const val = cpHexInput.value.trim();
    const withHash = val.startsWith('#') ? val : `#${val}`;
    const parsed = hexToHsv(withHash);
    if (parsed) {
      cpState.h = parsed.h;
      cpState.s = parsed.s;
      cpState.v = parsed.v;
      renderColorPickerCanvases();
    }
  });

  function commitPickerColor(closeAfter) {
    const rawHex = cpHexInput?.value?.trim() || hsvToHex(cpState.h, cpState.s, cpState.v);
    const hex = rawHex.startsWith('#') ? rawHex.toUpperCase() : `#${rawHex.toUpperCase()}`;
    const valid = hexToHsv(hex) ? hex : hsvToHex(cpState.h, cpState.s, cpState.v);

    if (cpState.replacePatternColor !== null) {
      const oldHex = cpState.replacePatternColor;
      cpState.replacePatternColor = null;
      colorPickerModal?.classList.remove('open');
      if (oldHex !== valid) {
        const count = canvasEditor.replaceColorInPattern(oldHex, valid);
        if (state.bgColor.trim().toUpperCase() === oldHex) {
          state.bgColor = valid;
        }
        recordRecentColor(oldHex);
        recordRecentColor(valid);
        renderPatternColors();
        showToast(`🧵 Desendeki ${oldHex} → ${valid} olarak değiştirildi (${count} ilmek)`);
      }
      return;
    }

    if (cpState.editIndex !== null) {
      const oldColor = paletteMgr.palette[cpState.editIndex];
      const ok = paletteMgr.updateColorAt(cpState.editIndex, valid);
      if (ok) {
        recordRecentColor(oldColor);
        recordRecentColor(valid);
        showToast(`🎨 Renk ${valid} olarak güncellendi`);
      }
      cpState.editIndex = null;
      colorPickerModal?.classList.remove('open');
      requestAnimationFrame(() => paletteSlidebarCtrl.update());
      return;
    }

    const added = paletteMgr.addColor(valid);
    recordRecentColor(valid);
    if (added) {
      showToast(`🎨 ${valid} palete eklendi`);
    }
    requestAnimationFrame(() => {
      if (paletteScrollArea) {
        paletteScrollArea.scrollTop = paletteScrollArea.scrollHeight;
      }
      paletteSlidebarCtrl.update();
    });
    if (closeAfter) {
      colorPickerModal?.classList.remove('open');
    }
  }

  cpAddMoreBtn?.addEventListener('click', () => commitPickerColor(false));
  cpConfirmBtn?.addEventListener('click', () => commitPickerColor(true));
  cpHexInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitPickerColor(true);
    }
  });

  // 1.7. COLOR SWATCH CONTEXT MENU (DEĞİŞTİR / KOPYALA / SİL)
  let activeContextSwatchIndex = -1;
  let swatchMenuOpenedAt = 0;

  function closeSwatchContextMenu() {
    swatchContextMenu?.classList.add('hidden');
    activeContextSwatchIndex = -1;
  }

  function openSwatchContextMenu(index, color, anchorRect, clientX, clientY) {
    if (!swatchContextMenu) return;
    closeBrandMenu();
    activeContextSwatchIndex = index;
    swatchMenuOpenedAt = Date.now();

    if (swatchMenuDot) swatchMenuDot.style.backgroundColor = color;
    if (swatchMenuHex) swatchMenuHex.textContent = (color || '').toUpperCase();

    swatchContextMenu.classList.remove('hidden');

    const menuW = swatchContextMenu.offsetWidth || 164;
    const menuH = swatchContextMenu.offsetHeight || 168;
    let left = (anchorRect ? anchorRect.left : clientX);
    let top = (anchorRect ? anchorRect.bottom + 6 : clientY + 6);

    if (left + menuW > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - menuW - 8);
    }
    if (top + menuH > window.innerHeight - 8) {
      top = Math.max(8, (anchorRect ? anchorRect.top : clientY) - menuH - 6);
    }

    swatchContextMenu.style.left = `${Math.round(left)}px`;
    swatchContextMenu.style.top = `${Math.round(top)}px`;
  }

  document.addEventListener('pointerdown', (e) => {
    if (
      swatchContextMenu &&
      !swatchContextMenu.classList.contains('hidden') &&
      Date.now() - swatchMenuOpenedAt > 80 &&
      !swatchContextMenu.contains(e.target)
    ) {
      closeSwatchContextMenu();
    }
  });

  swatchMenuEditBtn?.addEventListener('click', () => {
    const idx = activeContextSwatchIndex;
    closeSwatchContextMenu();
    if (idx >= 0 && idx < paletteMgr.palette.length) {
      openColorPickerModal(paletteMgr.palette[idx], idx);
    }
  });

  swatchMenuCopyBtn?.addEventListener('click', () => {
    const idx = activeContextSwatchIndex;
    closeSwatchContextMenu();
    if (idx >= 0 && idx < paletteMgr.palette.length) {
      const newIdx = paletteMgr.duplicateColorAt(idx);
      if (newIdx !== -1) {
        showToast('📋 Renk paletin devamına kopyalandı');
        requestAnimationFrame(() => {
          if (paletteScrollArea) {
            paletteScrollArea.scrollTop = paletteScrollArea.scrollHeight;
          }
          paletteSlidebarCtrl.update();
        });
      }
    }
  });

  swatchMenuDeleteBtn?.addEventListener('click', () => {
    const idx = activeContextSwatchIndex;
    closeSwatchContextMenu();
    if (idx >= 0 && idx < paletteMgr.palette.length) {
      paletteMgr.removeColorAt(idx);
      requestAnimationFrame(() => paletteSlidebarCtrl.update());
    }
  });

  const canvasEditor = new CanvasEditor(chartCanvas, {
    rows: state.rows,
    cols: state.cols,
    activeColor: paletteMgr.activeColor,
    onBeforeStroke: () => {
      historyMgr.pushState(canvasEditor.layers);
      updateUndoRedoUI();
    },
    onGridChange: () => {
      updateUndoRedoUI();
      queuePreviewRender();
      renderPatternColors();
      recordRecentColor(canvasEditor.activeColor || paletteMgr.activeColor);
      scheduleAutoSave();
    },
    onColorPick: (color) => {
      paletteMgr.setActiveColor(color);
      setActiveTool('pen');
      showToast(`🧪 İplik rengi seçildi: ${color}`);
    },
    onRowChange: (row) => {
      updateRowStepperUI(row);
    },
    onSelectionChange: (hasSelection) => {
      updateSelectionActionBar(hasSelection);
    },
    onLayersChange: (layers) => {
      renderLayersList(layers);
      queuePreviewRender();
    },
    onZoomChange: (zoom) => {
      updateZoomUI(zoom);
    }
  });

  // Default canvas editor ratio to crochet (1:1 square)
  canvasEditor.useKnitRatio = false;

  // 1.8. PATTERN COLORS SECTION (DESENDEKİ RENKLER — READ-ONLY, SORTED BY PIXEL COUNT DESC)
  // Single tap/click selects color; double tap/click (desktop + tablet) opens replace-in-pattern modal
  let lastPatternColorTap = { color: null, time: 0 };

  function syncPatternColorsActiveState() {
    if (!patternColorsContainer || !canvasEditor) return;
    const activeHex = (canvasEditor.activeColor || '').trim().toUpperCase();
    patternColorsContainer.querySelectorAll('.pattern-color-swatch').forEach((el) => {
      el.classList.toggle('active', (el.dataset.color || '').toUpperCase() === activeHex);
    });
  }

  function selectPatternColor(color) {
    if (!color || !canvasEditor) return;
    const norm = color.trim().toUpperCase();
    const palIdx = paletteMgr ? paletteMgr._findColorIndex(norm) : -1;
    if (palIdx !== -1) {
      paletteMgr.setActiveIndex(palIdx);
    } else {
      canvasEditor.activeColor = norm;
    }
    recordRecentColor(norm);
    syncPatternColorsActiveState();
  }

  function renderPatternColors() {
    if (!patternColorsContainer || !canvasEditor) return;
    const list = canvasEditor.getPatternColorCounts();
    const activeHex = (canvasEditor.activeColor || '').trim().toUpperCase();
    patternColorsContainer.innerHTML = '';

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'pattern-colors-empty';
      empty.textContent = 'Desende renk bulunmuyor.';
      patternColorsContainer.appendChild(empty);
    } else {
      list.forEach(({ color, count }) => {
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = 'pattern-color-swatch';
        if (color.toUpperCase() === activeHex) {
          swatch.classList.add('active');
        }
        swatch.style.backgroundColor = color;
        swatch.dataset.color = color;
        swatch.title = `${color} — ${count} ilmek (Seçmek için tıkla, desende değiştirmek için çift tıkla)`;
        swatch.addEventListener('click', (e) => {
          e.stopPropagation();
          const now = Date.now();
          if (lastPatternColorTap.color === color && (now - lastPatternColorTap.time) <= 380) {
            lastPatternColorTap = { color: null, time: 0 };
            openColorPickerModal(color, null, color);
            return;
          }
          lastPatternColorTap = { color, time: now };
          selectPatternColor(color);
        });
        patternColorsContainer.appendChild(swatch);
      });
    }

    requestAnimationFrame(() => patternColorsSlidebarCtrl.update());
  }

  // 2. REAL-TIME COTTON KNIT SWATCH PREVIEW
  let previewAnimId = null;

  function queuePreviewRender() {
    if (previewAnimId) cancelAnimationFrame(previewAnimId);
    previewAnimId = requestAnimationFrame(() => {
      renderActivePreview();
      previewAnimId = null;
    });
  }

  function renderActivePreview() {
    try {
      if (state.rightPaneCollapsed || !swatchCanvas) return;
      clampSwatchPan();
      knitRenderer.renderSwatch(
        swatchCanvas,
        canvasEditor.grid,
        {
          fuzz: 'crisp',
          bgColor: state.bgColor,
          zoom: state.swatchZoom,
          panX: state.swatchPanX,
          panY: state.swatchPanY
        }
      );
      updateSwatchSlidebar();
    } catch (err) {
      console.error('Error rendering preview:', err);
    }
  }

  // 2.5. PREVIEW (SWATCH) ZOOM IN/OUT, PAN & DYNAMIC RIGHT-SIDE SLIDEBAR
  function updateSwatchZoomUI() {
    if (swatchZoomLevelBtn) {
      swatchZoomLevelBtn.textContent = `${Math.round(state.swatchZoom * 100)}%`;
    }
  }

  function getSwatchVerticalBounds() {
    if (!swatchCanvas || !canvasEditor.grid || canvasEditor.grid.length === 0) return null;
    const m = knitRenderer.getSwatchMetrics(swatchCanvas, canvasEditor.grid, {
      zoom: state.swatchZoom,
      panX: state.swatchPanX,
      panY: state.swatchPanY
    });
    const padV = 12;
    const virtualH = m.totalGridH + padV * 2;
    const overflowsY = m.viewportH > 0 && virtualH > m.viewportH + 2;
    const maxScrollPanY = overflowsY ? (virtualH - m.viewportH) / 2 : 0;
    return { m, virtualH, overflowsY, maxScrollPanY };
  }

  function updateSwatchSlidebar() {
    if (!swatchSlidebar || !swatchWrap) return;
    const thumb = swatchSlidebar.querySelector('.pane-slidebar-thumb');
    const b = getSwatchVerticalBounds();
    if (!b || !thumb || !b.overflowsY) {
      swatchSlidebar.classList.add('hidden');
      swatchWrap.classList.remove('has-slidebar');
      return;
    }

    swatchSlidebar.classList.remove('hidden');
    swatchWrap.classList.add('has-slidebar');

    const trackH = swatchSlidebar.clientHeight || b.m.viewportH;
    const thumbH = Math.max(24, Math.min(trackH, Math.round((b.m.viewportH / b.virtualH) * trackH)));
    const ratio = Math.max(0, Math.min(1, (b.maxScrollPanY - state.swatchPanY) / Math.max(1, 2 * b.maxScrollPanY)));
    const thumbTop = Math.round(ratio * Math.max(0, trackH - thumbH));

    thumb.style.height = `${thumbH}px`;
    thumb.style.transform = `translateY(${thumbTop}px)`;
  }

  if (swatchSlidebar) {
    const thumb = swatchSlidebar.querySelector('.pane-slidebar-thumb');
    let isDraggingSwatchBar = false;
    let swatchBarPointerId = null;
    let grabOffsetY = 0;

    const applySwatchBarY = (clientY) => {
      const b = getSwatchVerticalBounds();
      if (!b || !b.overflowsY || !thumb) return;
      const rect = swatchSlidebar.getBoundingClientRect();
      const trackH = rect.height || 1;
      const thumbH = thumb.offsetHeight || 24;
      const usable = Math.max(1, trackH - thumbH);
      const targetTop = Math.max(0, Math.min(usable, clientY - rect.top - grabOffsetY));
      const ratio = targetTop / usable;
      state.swatchPanY = b.maxScrollPanY - ratio * (2 * b.maxScrollPanY);
      queuePreviewRender();
    };

    swatchSlidebar.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      isDraggingSwatchBar = true;
      swatchBarPointerId = e.pointerId;
      swatchSlidebar.classList.add('dragging-slidebar');
      try { swatchSlidebar.setPointerCapture(e.pointerId); } catch {}
      const thumbRect = thumb.getBoundingClientRect();
      if (e.clientY >= thumbRect.top && e.clientY <= thumbRect.bottom) {
        grabOffsetY = e.clientY - thumbRect.top;
      } else {
        grabOffsetY = thumbRect.height / 2;
        applySwatchBarY(e.clientY);
      }
    });

    swatchSlidebar.addEventListener('pointermove', (e) => {
      if (!isDraggingSwatchBar || (swatchBarPointerId !== null && e.pointerId !== swatchBarPointerId)) return;
      e.preventDefault();
      applySwatchBarY(e.clientY);
    });

    const endSwatchBar = (e) => {
      if (!isDraggingSwatchBar || (swatchBarPointerId !== null && e.pointerId !== swatchBarPointerId)) return;
      isDraggingSwatchBar = false;
      swatchBarPointerId = null;
      swatchSlidebar.classList.remove('dragging-slidebar');
      try { swatchSlidebar.releasePointerCapture(e.pointerId); } catch {}
    };

    swatchSlidebar.addEventListener('pointerup', endSwatchBar);
    swatchSlidebar.addEventListener('pointercancel', endSwatchBar);
  }

  function clampSwatchPan() {
    const b = getSwatchVerticalBounds();
    if (!b) return;
    const { m, overflowsY, maxScrollPanY } = b;
    const keepVisible = 44;
    const maxPanX = Math.max(m.viewportW * 0.45, (m.totalGridW + m.viewportW) / 2 - keepVisible);
    state.swatchPanX = Math.max(-maxPanX, Math.min(maxPanX, state.swatchPanX));
    if (overflowsY) {
      state.swatchPanY = Math.max(-maxScrollPanY, Math.min(maxScrollPanY, state.swatchPanY));
    } else {
      state.swatchPanY = 0;
    }
  }

  function setSwatchZoom(targetZoom, focalX = null, focalY = null) {
    if (!swatchCanvas || !canvasEditor.grid || canvasEditor.grid.length === 0) return;
    const oldM = knitRenderer.getSwatchMetrics(swatchCanvas, canvasEditor.grid, {
      zoom: state.swatchZoom,
      panX: state.swatchPanX,
      panY: state.swatchPanY
    });
    const fx = focalX !== null ? focalX : oldM.centerX;
    const fy = focalY !== null ? focalY : oldM.centerY;

    const gridC = (fx - oldM.originX) / oldM.cellW;
    const gridR = (fy - oldM.originY) / oldM.cellH;

    const clampedZoom = Math.max(state.swatchMinZoom, Math.min(state.swatchMaxZoom, targetZoom));
    state.swatchZoom = clampedZoom;

    const newM = knitRenderer.getSwatchMetrics(swatchCanvas, canvasEditor.grid, {
      zoom: state.swatchZoom,
      panX: state.swatchPanX,
      panY: state.swatchPanY
    });
    const newOriginX = fx - gridC * newM.cellW;
    const newOriginY = fy - gridR * newM.cellH;

    state.swatchPanX = newOriginX - (newM.centerX - newM.totalGridW / 2);
    state.swatchPanY = newOriginY - (newM.centerY - newM.totalGridH / 2);

    clampSwatchPan();
    updateSwatchZoomUI();
    queuePreviewRender();
  }

  function resetSwatchView() {
    state.swatchZoom = 1.0;
    state.swatchPanX = 0;
    state.swatchPanY = 0;
    updateSwatchZoomUI();
    queuePreviewRender();
  }

  swatchZoomInBtn?.addEventListener('click', () => setSwatchZoom(state.swatchZoom * 1.25));
  swatchZoomOutBtn?.addEventListener('click', () => setSwatchZoom(state.swatchZoom / 1.25));
  swatchZoomLevelBtn?.addEventListener('click', () => {
    resetSwatchView();
    showToast('🔍 Önizleme yakınlaştırması %100 sıfırlandı');
  });
  swatchResetViewBtn?.addEventListener('click', () => {
    resetSwatchView();
    showToast('🎯 Önizleme görünümü ortalandı ve sıfırlandı');
  });

  // Top-bar Grid Contrast Toggle (defaults to OFF / classic grid)
  toggleGridContrastBtn?.addEventListener('click', () => {
    const isOn = canvasEditor.toggleGridContrast();
    toggleGridContrastBtn.classList.toggle('active', isOn);
    showToast(isOn ? '▦ Belirgin piksel / ızgara görünümü açıldı' : '▦ Standart ızgara görünümüne dönüldü');
  });

  // Top-bar Project Rotate & Mirror Controls (apply to all layers, Undo supported)
  rotateLeftBtn?.addEventListener('click', () => {
    if (canvasEditor.rotateProject('ccw')) {
      state.rows = canvasEditor.rows;
      state.cols = canvasEditor.cols;
      showToast('↺ Proje sola 90° döndürüldü');
    }
  });

  rotateRightBtn?.addEventListener('click', () => {
    if (canvasEditor.rotateProject('cw')) {
      state.rows = canvasEditor.rows;
      state.cols = canvasEditor.cols;
      showToast('↻ Proje sağa 90° döndürüldü');
    }
  });

  flipHorizontalBtn?.addEventListener('click', () => {
    if (canvasEditor.flipProject('horizontal')) {
      showToast('⇄ Yatay simetri (sol ↔ sağ) uygulandı');
    }
  });

  flipVerticalBtn?.addEventListener('click', () => {
    if (canvasEditor.flipProject('vertical')) {
      showToast('⇅ Dikey simetri (üst ↕ alt) uygulandı');
    }
  });

  if (swatchCanvas) {
    const swatchPointers = new Map();
    let isPanningSwatch = false;
    let swatchPanStartX = 0;
    let swatchPanStartY = 0;
    let swatchPrevPinchDist = 0;
    let swatchPrevPinchCenter = { x: 0, y: 0 };
    let ignoreSwatchSingleFinger = false;

    const getSwatchPoint = (e) => {
      const rect = swatchCanvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    swatchCanvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const pt = getSwatchPoint(e);
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= 300;
      const sensitivity = e.ctrlKey ? 0.01 : 0.0018;
      const factor = Math.max(0.7, Math.min(1.45, Math.exp(-delta * sensitivity)));
      setSwatchZoom(state.swatchZoom * factor, pt.x, pt.y);
    }, { passive: false });

    swatchCanvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
      try { swatchCanvas.setPointerCapture(e.pointerId); } catch {}
      const pt = getSwatchPoint(e);
      swatchPointers.set(e.pointerId, { x: pt.x, y: pt.y });

      if (swatchPointers.size === 2) {
        isPanningSwatch = false;
        ignoreSwatchSingleFinger = true;
        swatchCanvas.classList.remove('panning-swatch');
        const pts = Array.from(swatchPointers.values());
        swatchPrevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        swatchPrevPinchCenter = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        return;
      }

      if (ignoreSwatchSingleFinger) return;
      isPanningSwatch = true;
      swatchPanStartX = pt.x - state.swatchPanX;
      swatchPanStartY = pt.y - state.swatchPanY;
      swatchCanvas.classList.add('panning-swatch');
    });

    swatchCanvas.addEventListener('pointermove', (e) => {
      const pt = getSwatchPoint(e);
      if (swatchPointers.has(e.pointerId)) {
        swatchPointers.set(e.pointerId, { x: pt.x, y: pt.y });
      }

      if (swatchPointers.size === 2) {
        const pts = Array.from(swatchPointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const center = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };

        state.swatchPanX += center.x - swatchPrevPinchCenter.x;
        state.swatchPanY += center.y - swatchPrevPinchCenter.y;

        if (swatchPrevPinchDist > 5 && dist > 5) {
          setSwatchZoom(state.swatchZoom * (dist / swatchPrevPinchDist), center.x, center.y);
        } else {
          clampSwatchPan();
          queuePreviewRender();
        }

        swatchPrevPinchDist = dist;
        swatchPrevPinchCenter = center;
        return;
      }

      if (isPanningSwatch && !ignoreSwatchSingleFinger) {
        state.swatchPanX = pt.x - swatchPanStartX;
        state.swatchPanY = pt.y - swatchPanStartY;
        clampSwatchPan();
        queuePreviewRender();
      }
    });

    const endSwatchPointer = (e) => {
      try { swatchCanvas.releasePointerCapture(e.pointerId); } catch {}
      swatchPointers.delete(e.pointerId);
      if (swatchPointers.size < 2) {
        swatchPrevPinchDist = 0;
      }
      if (swatchPointers.size === 0) {
        isPanningSwatch = false;
        ignoreSwatchSingleFinger = false;
        swatchCanvas.classList.remove('panning-swatch');
      }
    };

    swatchCanvas.addEventListener('pointerup', endSwatchPointer);
    swatchCanvas.addEventListener('pointercancel', endSwatchPointer);
    swatchCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // 3. KOCKNIT BRAND DROPDOWN MENU
  function positionBrandMenu() {
    if (!brandMenuBtn || !brandDropdownMenu) return;
    const rect = brandMenuBtn.getBoundingClientRect();
    const menuW = 196;
    const menuH = 260;

    let left = rect.left;
    let top = rect.bottom + 6;

    if (state.toolbarFloating) {
      // Open cleanly beside floating toolbar if space allows, otherwise below
      if (rect.right + 8 + menuW <= window.innerWidth) {
        left = rect.right + 8;
        top = rect.top;
      } else if (rect.left - 8 - menuW >= 0) {
        left = rect.left - 8 - menuW;
        top = rect.top;
      }
    }

    if (left + menuW > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - menuW - 8);
    }
    if (top + menuH > window.innerHeight - 8) {
      top = Math.max(8, window.innerHeight - menuH - 8);
    }

    brandDropdownMenu.style.left = `${Math.round(left)}px`;
    brandDropdownMenu.style.top = `${Math.round(top)}px`;
  }

  function closeBrandMenu() {
    brandDropdownMenu?.classList.add('hidden');
    brandMenuBtn?.classList.remove('menu-open');
  }

  function toggleBrandMenu() {
    if (!brandDropdownMenu) return;
    const isHidden = brandDropdownMenu.classList.contains('hidden');
    if (isHidden) {
      positionBrandMenu();
      brandDropdownMenu.classList.remove('hidden');
      brandMenuBtn?.classList.add('menu-open');
    } else {
      closeBrandMenu();
    }
  }

  brandMenuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleBrandMenu();
  });

  document.addEventListener('pointerdown', (e) => {
    if (
      brandDropdownMenu &&
      !brandDropdownMenu.classList.contains('hidden') &&
      !brandDropdownMenu.contains(e.target) &&
      !brandMenuBtn?.contains(e.target)
    ) {
      closeBrandMenu();
    }
  });

  brandDropdownMenu?.querySelectorAll('.dropdown-item').forEach(item => {
    if (item.classList.contains('dropdown-submenu-trigger') || item.classList.contains('submenu-option')) return;
    item.addEventListener('click', () => {
      closeBrandMenu();
    });
  });

  // 4. DRAWING & SELECTION TOOLS
  const toolButtons = document.querySelectorAll('.toolbar-tools-strip .btn-tool[data-tool]');

  function setActiveTool(tool) {
    canvasEditor.setTool(tool);
    toolButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
  }

  toolButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;
      setActiveTool(tool);
      if (tool.startsWith('select_')) {
        showToast('✂️ Seçim aracı aktif: Sürükleyerek alan seçin');
      }
    });
  });

  // 5. FLOATING SELECTION ACTION BAR (DRAGGABLE ON DESKTOP + TABLET)
  let savedSelectionBarPos = null;
  try {
    const rawSelPos = localStorage.getItem('kocknit_selection_bar_pos');
    if (rawSelPos) {
      const parsed = JSON.parse(rawSelPos);
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        savedSelectionBarPos = parsed;
      }
    }
  } catch {}

  function clampSelectionBarPos(x, y) {
    if (!selectionActionBar || !drawingPane) return { x, y };
    const paneW = drawingPane.clientWidth || window.innerWidth;
    const paneH = drawingPane.clientHeight || window.innerHeight;
    const barW = selectionActionBar.offsetWidth || 320;
    const barH = selectionActionBar.offsetHeight || 42;
    const margin = 8;
    return {
      x: Math.max(margin, Math.min(Math.max(margin, paneW - barW - margin), x)),
      y: Math.max(margin, Math.min(Math.max(margin, paneH - barH - margin), y))
    };
  }

  function applySelectionBarPos() {
    if (!selectionActionBar || !savedSelectionBarPos) return;
    const clamped = clampSelectionBarPos(savedSelectionBarPos.x, savedSelectionBarPos.y);
    savedSelectionBarPos = clamped;
    selectionActionBar.classList.add('has-custom-pos');
    selectionActionBar.style.left = `${Math.round(clamped.x)}px`;
    selectionActionBar.style.top = `${Math.round(clamped.y)}px`;
  }

  function updateSelectionActionBar(hasSelection) {
    if (!selectionActionBar) return;
    if (hasSelection) {
      selectionActionBar.classList.remove('hidden');
      if (savedSelectionBarPos) {
        requestAnimationFrame(() => applySelectionBarPos());
      }
    } else {
      selectionActionBar.classList.add('hidden');
      selApplyTransformBtn?.classList.add('hidden');
    }
  }

  let isDraggingSelBar = false;
  let selBarDragPointerId = null;
  let selBarOffsetX = 0;
  let selBarOffsetY = 0;

  selectionActionBar?.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button')) return;
    if (!drawingPane) return;
    e.preventDefault();
    e.stopPropagation();

    const paneRect = drawingPane.getBoundingClientRect();
    const barRect = selectionActionBar.getBoundingClientRect();
    const curLeft = barRect.left - paneRect.left;
    const curTop = barRect.top - paneRect.top;

    selectionActionBar.classList.add('has-custom-pos', 'dragging-sel-bar');
    selectionActionBar.style.left = `${Math.round(curLeft)}px`;
    selectionActionBar.style.top = `${Math.round(curTop)}px`;

    isDraggingSelBar = true;
    selBarDragPointerId = e.pointerId;
    selBarOffsetX = e.clientX - barRect.left;
    selBarOffsetY = e.clientY - barRect.top;
    try { selectionActionBar.setPointerCapture(e.pointerId); } catch {}
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDraggingSelBar || !selectionActionBar || !drawingPane) return;
    if (selBarDragPointerId !== null && e.pointerId !== selBarDragPointerId) return;
    const paneRect = drawingPane.getBoundingClientRect();
    const rawX = e.clientX - paneRect.left - selBarOffsetX;
    const rawY = e.clientY - paneRect.top - selBarOffsetY;
    const clamped = clampSelectionBarPos(rawX, rawY);
    savedSelectionBarPos = clamped;
    selectionActionBar.style.left = `${Math.round(clamped.x)}px`;
    selectionActionBar.style.top = `${Math.round(clamped.y)}px`;
  });

  const endSelBarDrag = (e) => {
    if (!isDraggingSelBar) return;
    if (selBarDragPointerId !== null && e.pointerId !== selBarDragPointerId) return;
    isDraggingSelBar = false;
    selBarDragPointerId = null;
    selectionActionBar?.classList.remove('dragging-sel-bar');
    try { selectionActionBar?.releasePointerCapture(e.pointerId); } catch {}
    if (savedSelectionBarPos) {
      try {
        localStorage.setItem('kocknit_selection_bar_pos', JSON.stringify(savedSelectionBarPos));
      } catch {}
    }
  };

  window.addEventListener('pointerup', endSelBarDrag);
  window.addEventListener('pointercancel', endSelBarDrag);
  window.addEventListener('resize', () => {
    if (savedSelectionBarPos && selectionActionBar && !selectionActionBar.classList.contains('hidden')) {
      applySelectionBarPos();
    }
  });

  selTransformBtn?.addEventListener('click', () => {
    if (canvasEditor.selectedCells.size > 0) {
      canvasEditor.enterTransform();
      selApplyTransformBtn?.classList.remove('hidden');
      showToast('📐 Free Transform: Köşelerden çekerek boyutlandırın, ortadan taşıyın');
    }
  });

  selApplyTransformBtn?.addEventListener('click', () => {
    canvasEditor.applyTransform();
    selApplyTransformBtn?.classList.add('hidden');
    showToast('✔️ Dönüştürme uygulandı');
  });

  selFillBtn?.addEventListener('click', () => {
    canvasEditor.fillSelection(paletteMgr.activeColor);
    showToast('🎨 Seçili alan boyandı');
  });

  selCopyBtn?.addEventListener('click', () => {
    canvasEditor.copySelection();
    showToast('📋 Seçim panoya kopyalandı');
  });

  selPasteBtn?.addEventListener('click', () => {
    canvasEditor.pasteSelection();
    showToast('📌 Yapıştırıldı: Ekranda sürükleyerek istediğiniz yere taşıyın');
  });

  selDeleteBtn?.addEventListener('click', () => {
    canvasEditor.deleteSelection();
    showToast('🗑️ Seçili alan temizlendi');
  });

  selCancelBtn?.addEventListener('click', () => {
    if (canvasEditor.transformState) {
      canvasEditor.cancelTransform();
      selApplyTransformBtn?.classList.add('hidden');
      showToast('❌ Dönüştürme iptal edildi');
    } else {
      canvasEditor.clearSelection();
    }
  });

  // 6. MULTI-LAYER MANAGEMENT (DOCKED IN RIGHT SIDEBAR)
  addLayerBtn?.addEventListener('click', () => {
    canvasEditor.addLayer();
    showToast('📑 Yeni katman eklendi');
    requestAnimationFrame(() => layersSlidebarCtrl.update());
  });

  function renderLayersList(layers) {
    if (!layersList) return;
    layersList.innerHTML = '';

    for (let i = layers.length - 1; i >= 0; i--) {
      const layer = layers[i];
      const isCurrent = (canvasEditor.activeLayerIndex === i);

      const row = document.createElement('div');
      row.className = `layer-item-row ${isCurrent ? 'active' : ''}`;

      const visBtn = document.createElement('button');
      visBtn.className = `layer-btn-icon ${layer.visible ? '' : 'is-muted'}`;
      visBtn.title = layer.visible ? 'Katmanı Gizle' : 'Katmanı Göster';
      visBtn.innerHTML = iconSvg(layer.visible ? 'eye' : 'eye-off', 'v-icon v-icon-sm');
      visBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        canvasEditor.toggleLayerVisibility(i);
      });

      const lockBtn = document.createElement('button');
      lockBtn.className = `layer-btn-icon ${layer.locked ? 'is-locked' : ''}`;
      lockBtn.title = layer.locked ? 'Kilidi Aç' : 'Katmanı Kilitle';
      lockBtn.innerHTML = iconSvg(layer.locked ? 'lock' : 'unlock', 'v-icon v-icon-sm');
      lockBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        canvasEditor.toggleLayerLock(i);
      });

      const nameSpan = document.createElement('span');
      nameSpan.className = 'layer-name-label';
      nameSpan.textContent = layer.name;
      nameSpan.title = layer.name;

      const delBtn = document.createElement('button');
      delBtn.className = 'layer-btn-delete';
      delBtn.innerHTML = iconSvg('close', 'v-icon v-icon-xs');
      delBtn.title = 'Katmanı Sil';
      if (layers.length <= 1) {
        delBtn.style.display = 'none';
      }
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`"${layer.name}" katmanını silmek istediğinize emin misiniz?`)) {
          canvasEditor.deleteLayer(i);
          showToast('🗑️ Katman silindi');
        }
      });

      row.appendChild(visBtn);
      row.appendChild(lockBtn);
      row.appendChild(nameSpan);
      row.appendChild(delBtn);

      row.addEventListener('click', () => {
        canvasEditor.setActiveLayer(i);
      });

      layersList.appendChild(row);
    }
    requestAnimationFrame(() => layersSlidebarCtrl.update());
  }

  // 7. UNDO / REDO, CLEAR & ZOOM CONTROLS
  function updateUndoRedoUI() {
    if (undoBtn) undoBtn.disabled = !historyMgr.canUndo();
    if (redoBtn) redoBtn.disabled = !historyMgr.canRedo();
  }

  function applyHistoryLayers(restoredLayers) {
    const cloned = historyMgr.cloneState(restoredLayers);
    const restoredRows = cloned[0] && Array.isArray(cloned[0].grid) ? cloned[0].grid.length : canvasEditor.rows;
    const restoredCols = restoredRows > 0 && Array.isArray(cloned[0].grid[0]) ? cloned[0].grid[0].length : canvasEditor.cols;
    const dimsChanged = restoredRows !== canvasEditor.rows || restoredCols !== canvasEditor.cols;

    canvasEditor.layers = cloned;
    canvasEditor.activeLayerIndex = Math.min(canvasEditor.activeLayerIndex, canvasEditor.layers.length - 1);

    if (dimsChanged) {
      canvasEditor.rows = restoredRows;
      canvasEditor.cols = restoredCols;
      state.rows = restoredRows;
      state.cols = restoredCols;
      canvasEditor.grid = canvasEditor._createGrid(restoredRows, restoredCols, canvasEditor.bgColor);
      canvasEditor.activeKnittingRow = Math.min(canvasEditor.activeKnittingRow, Math.max(0, restoredRows - 1));
      canvasEditor.clearSelection();
      canvasEditor._recomposite();
      canvasEditor.resetView();
      canvasEditor.onRowChange(canvasEditor.activeKnittingRow);
    } else {
      canvasEditor._recomposite();
      canvasEditor.render();
    }

    canvasEditor.onLayersChange(canvasEditor.layers);
    renderPatternColors();
    queuePreviewRender();
    updateUndoRedoUI();
    markDirtyAndAutoSave();
  }

  undoBtn?.addEventListener('click', () => {
    if (!historyMgr.canUndo()) return;
    const prevLayers = historyMgr.undo(canvasEditor.layers);
    if (prevLayers) {
      applyHistoryLayers(prevLayers);
      showToast('↩️ Geri alındı');
    }
  });

  redoBtn?.addEventListener('click', () => {
    if (!historyMgr.canRedo()) return;
    const nextLayers = historyMgr.redo(canvasEditor.layers);
    if (nextLayers) {
      applyHistoryLayers(nextLayers);
      showToast('↪️ İleri alındı');
    }
  });

  clearCanvasBtn?.addEventListener('click', () => {
    if (confirm('Aktif katmandaki tüm ilmekleri temizlemek istediğinize emin misiniz?')) {
      canvasEditor.onBeforeStroke();
      const emptyColor = canvasEditor.activeLayerIndex === 0 ? state.bgColor : null;
      for (let r = 0; r < canvasEditor.rows; r++) {
        for (let c = 0; c < canvasEditor.cols; c++) {
          canvasEditor.activeLayer.grid[r][c] = emptyColor;
        }
      }
      canvasEditor._recomposite();
      canvasEditor.render();
      canvasEditor.onGridChange();
      showToast('🗑️ Katman temizlendi');
    }
  });

  function updateZoomUI(zoom) {
    if (zoomLevelBtn) {
      zoomLevelBtn.textContent = `${Math.round(zoom * 100)}%`;
    }
  }

  zoomInBtn?.addEventListener('click', () => canvasEditor.zoomIn());
  zoomOutBtn?.addEventListener('click', () => canvasEditor.zoomOut());
  zoomLevelBtn?.addEventListener('click', () => {
    canvasEditor.resetView();
    showToast('🔍 Yakınlaştırma %100 olarak sıfırlandı');
  });

  resetViewBtn?.addEventListener('click', () => {
    canvasEditor.resetView();
    showToast('🎯 Çizim alanı ortalandı');
  });

  // 8. ROW STEPPER (WITH PRESS-AND-HOLD AUTO-REPEAT FOR MOUSE & TABLET)
  function updateRowStepperUI(row) {
    if (stepRowLabel) {
      stepRowLabel.textContent = `Satır ${row + 1}`;
    }
    if (toggleStepperBtn) {
      toggleStepperBtn.classList.toggle('active', !!canvasEditor.showRowStepper);
    }
  }

  function bindHoldRepeatButton(btn, actionFn) {
    if (!btn) return;
    let holdTimeout = null;
    let repeatInterval = null;
    let ticks = 0;
    let activePointerId = null;

    const stopRepeat = () => {
      clearTimeout(holdTimeout);
      clearInterval(repeatInterval);
      holdTimeout = null;
      repeatInterval = null;
      ticks = 0;
      if (activePointerId !== null) {
        try { btn.releasePointerCapture(activePointerId); } catch {}
        activePointerId = null;
      }
    };

    btn.addEventListener('contextmenu', (e) => e.preventDefault());

    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      stopRepeat();
      activePointerId = e.pointerId;
      try { btn.setPointerCapture(e.pointerId); } catch {}

      actionFn();
      ticks = 1;

      holdTimeout = setTimeout(() => {
        repeatInterval = setInterval(() => {
          actionFn();
          ticks++;
          if (ticks === 10 && repeatInterval) {
            clearInterval(repeatInterval);
            repeatInterval = setInterval(actionFn, 55);
          }
        }, 80);
      }, 320);
    });

    btn.addEventListener('pointerup', stopRepeat);
    btn.addEventListener('pointercancel', stopRepeat);
    btn.addEventListener('lostpointercapture', stopRepeat);
    window.addEventListener('blur', stopRepeat);

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        actionFn();
      }
    });
  }

  bindHoldRepeatButton(stepDownBtn, () => canvasEditor.stepRow(-1));
  bindHoldRepeatButton(stepUpBtn, () => canvasEditor.stepRow(1));

  toggleStepperBtn?.addEventListener('click', () => {
    const isVisible = canvasEditor.toggleStepper();
    toggleStepperBtn.classList.toggle('active', isVisible);
    showToast(isVisible ? '🎯 Satır takip vurgusu açık' : '🎯 Satır takip vurgusu gizlendi');
  });

  // 9. KALEM MODU / EL MODU GEÇİŞİ
  function setDrawingInputMode(isStylusOnly) {
    canvasEditor.stylusOnly = isStylusOnly;
    localStorage.setItem('kocknit_stylus_only', isStylusOnly ? '1' : '0');

    if (modeToggleBtn) {
      modeToggleBtn.className = isStylusOnly ? 'btn-tool stylus-mode active' : 'btn-tool touch-mode active';
      modeToggleBtn.innerHTML = isStylusOnly
        ? `<span class="tool-icon">${iconSvg('stylus', 'v-icon v-icon-sm')}</span><span class="tool-label">Kalem</span>`
        : `<span class="tool-icon">${iconSvg('touch', 'v-icon v-icon-sm')}</span><span class="tool-label">El</span>`;
      modeToggleBtn.title = isStylusOnly
        ? 'Kalem Modu: Parmakla çizilmez, el ayası korunur.'
        : 'El Modu: Parmakla veya kalemle doğrudan çizim yapılabilir.';
    }

    if (hudPalmPill) {
      hudPalmPill.className = isStylusOnly ? 'hud-pill stylus' : 'hud-pill touch';
      hudPalmPill.innerHTML = isStylusOnly
        ? `<span class="inline-icon">${iconSvg('stylus', 'v-icon v-icon-sm')}</span><span>Kalem Modu (El Ayası Korumalı)</span>`
        : `<span class="inline-icon">${iconSvg('touch', 'v-icon v-icon-sm')}</span><span>El Modu (Parmakla Çizim Açık)</span>`;
    }
  }

  modeToggleBtn?.addEventListener('click', () => {
    const nextMode = !canvasEditor.stylusOnly;
    setDrawingInputMode(nextMode);
    showToast(nextMode ? '✏️ Kalem Moduna geçildi (El ayası korunur)' : '👆 El Moduna geçildi (Parmak çizer)');
  });

  hudPalmPill?.addEventListener('click', () => {
    const nextMode = !canvasEditor.stylusOnly;
    setDrawingInputMode(nextMode);
    showToast(nextMode ? '✏️ Kalem Moduna geçildi' : '👆 El Moduna geçildi');
  });

  // 10. APPEARANCE SUBMENU: THEME STYLE (KLASİK / LIQUID GLASS / KOC) + COLOR MODE (KOYU / AÇIK)
  const THEME_STYLE_LABELS = {
    classic: 'Klasik',
    'liquid-glass': 'Liquid Glass',
    koc: 'Koc'
  };

  function applyThemeStyle(style) {
    const safeStyle = (style === 'liquid-glass' || style === 'koc') ? style : 'classic';
    document.body.dataset.themeStyle = safeStyle;
    document.body.classList.toggle('theme-liquid-glass', safeStyle === 'liquid-glass');
    document.body.classList.toggle('theme-koc', safeStyle === 'koc');
    themeStyleOptionBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeStyle === safeStyle);
    });
    localStorage.setItem('kocknit_theme_style', safeStyle);
    if (canvasEditor) {
      requestAnimationFrame(() => {
        canvasEditor.resize();
        renderActivePreview();
      });
    }
  }

  function applyTheme(theme) {
    const isLight = theme === 'light';
    document.body.classList.toggle('light-theme', isLight);
    themeModeDarkBtn?.classList.toggle('active', !isLight);
    themeModeLightBtn?.classList.toggle('active', isLight);
    localStorage.setItem('kocknit_theme', isLight ? 'light' : 'dark');
    if (canvasEditor) canvasEditor.render();
    renderActivePreview();
  }

  appearanceMenuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!appearanceSubmenuPanel) return;
    const willOpen = appearanceSubmenuPanel.classList.contains('hidden');
    appearanceSubmenuPanel.classList.toggle('hidden', !willOpen);
    appearanceMenuBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  });

  themeStyleOptionBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const style = btn.dataset.themeStyle || 'classic';
      applyThemeStyle(style);
      const label = THEME_STYLE_LABELS[style] || style;
      const modeLabel = document.body.classList.contains('light-theme') ? 'Açık' : 'Koyu';
      showToast(`🎨 ${label} (${modeLabel}) teması aktif`);
    });
  });

  themeModeDarkBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    applyTheme('dark');
    const styleLabel = THEME_STYLE_LABELS[document.body.dataset.themeStyle] || 'Klasik';
    showToast(`🌙 ${styleLabel} — Koyu mod aktif`);
  });

  themeModeLightBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    applyTheme('light');
    const styleLabel = THEME_STYLE_LABELS[document.body.dataset.themeStyle] || 'Klasik';
    showToast(`☀️ ${styleLabel} — Açık mod aktif`);
  });

  // 11. TOP BAR COLLAPSE / EXPAND (▲ / ▼)
  function setTopbarCollapsed(collapsed, animate = true) {
    state.topbarCollapsed = collapsed;
    localStorage.setItem('kocknit_topbar_collapsed', collapsed ? '1' : '0');
    closeBrandMenu();

    if (state.toolbarFloating) {
      header?.classList.remove('top-collapsed');
      return;
    }

    header?.classList.toggle('top-collapsed', collapsed);
    if (animate) {
      animateLayoutTransition(280);
    } else {
      canvasEditor.resize();
      renderActivePreview();
    }
  }

  collapseTopbarBtn?.addEventListener('click', () => setTopbarCollapsed(true, true));
  expandTopbarBtn?.addEventListener('click', () => setTopbarCollapsed(false, true));

  // 12. FLOATING VERTICAL TOOLBAR MODE (PHOTOSHOP STYLE)
  function clampFloatingToolbarPos(x, y) {
    const w = header?.offsetWidth || 100;
    const h = Math.min(header?.offsetHeight || 360, window.innerHeight - 24);
    return {
      x: Math.max(4, Math.min(window.innerWidth - w - 4, x)),
      y: Math.max(4, Math.min(window.innerHeight - Math.min(h, 80) - 4, y))
    };
  }

  function applyFloatingToolbarPos() {
    if (!header || !state.toolbarFloating) return;
    const clamped = clampFloatingToolbarPos(state.floatingPos.x, state.floatingPos.y);
    state.floatingPos = clamped;
    header.style.left = `${Math.round(clamped.x)}px`;
    header.style.top = `${Math.round(clamped.y)}px`;
  }

  function setToolbarFloating(isFloating, animate = true) {
    state.toolbarFloating = isFloating;
    localStorage.setItem('kocknit_toolbar_floating', isFloating ? '1' : '0');
    closeBrandMenu();

    if (isFloating) {
      header?.classList.remove('top-collapsed');
      header?.classList.add('floating-vertical');
      applyFloatingToolbarPos();
      if (dockModeBtn) {
        dockModeBtn.innerHTML = iconSvg('dock-top');
        dockModeBtn.title = 'Sabit Üst Bara Dönüştür';
      }
    } else {
      header?.classList.remove('floating-vertical', 'dragging-toolbar');
      if (header) {
        header.style.left = '';
        header.style.top = '';
      }
      header?.classList.toggle('top-collapsed', state.topbarCollapsed);
      if (dockModeBtn) {
        dockModeBtn.innerHTML = iconSvg('float');
        dockModeBtn.title = 'Taşınabilir Dikey Araç Çubuğuna Dönüştür';
      }
    }

    if (animate) {
      animateLayoutTransition(260);
    } else {
      canvasEditor.resize();
      renderActivePreview();
    }
  }

  dockModeBtn?.addEventListener('click', () => {
    const next = !state.toolbarFloating;
    setToolbarFloating(next, true);
    showToast(next ? '🪟 Dikey taşınabilir araç çubuğuna geçildi' : '⬆️ Sabit üst bar moduna dönüldü');
  });

  // Dragging the Floating Vertical Toolbar
  let isDraggingToolbar = false;
  let toolbarDragOffsetX = 0;
  let toolbarDragOffsetY = 0;

  function startToolbarDrag(e) {
    if (!state.toolbarFloating || !header) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    isDraggingToolbar = true;
    closeBrandMenu();
    const rect = header.getBoundingClientRect();
    toolbarDragOffsetX = e.clientX - rect.left;
    toolbarDragOffsetY = e.clientY - rect.top;
    header.classList.add('dragging-toolbar');
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  }

  toolbarDragHandle?.addEventListener('pointerdown', startToolbarDrag);
  header?.addEventListener('pointerdown', (e) => {
    if (!state.toolbarFloating) return;
    if (e.target === header || e.target.classList.contains('toolbar-tools-strip')) {
      startToolbarDrag(e);
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDraggingToolbar || !state.toolbarFloating || !header) return;
    const clamped = clampFloatingToolbarPos(
      e.clientX - toolbarDragOffsetX,
      e.clientY - toolbarDragOffsetY
    );
    state.floatingPos = clamped;
    header.style.left = `${Math.round(clamped.x)}px`;
    header.style.top = `${Math.round(clamped.y)}px`;
  });

  window.addEventListener('pointerup', () => {
    if (isDraggingToolbar) {
      isDraggingToolbar = false;
      header?.classList.remove('dragging-toolbar');
      try {
        localStorage.setItem('kocknit_floating_pos', JSON.stringify(state.floatingPos));
      } catch {}
    }
  });

  // 13. LEFT/RIGHT SPLIT SCREEN RESIZING & RIGHT PANEL SLIDE COLLAPSE
  function updateSplitLayout(ratio) {
    state.splitRatio = Math.max(0.25, Math.min(0.80, ratio));
    localStorage.setItem('kocknit_split_ratio', state.splitRatio.toString());
    if (previewPane && !state.rightPaneCollapsed) {
      previewPane.style.width = `${((1 - state.splitRatio) * 100).toFixed(2)}%`;
    }
    canvasEditor.resize();
    renderActivePreview();
  }

  function setRightPaneCollapsed(collapsed, animate = true) {
    state.rightPaneCollapsed = collapsed;
    localStorage.setItem('kocknit_right_collapsed', collapsed ? '1' : '0');

    previewPane?.classList.toggle('collapsed', collapsed);
    splitDivider?.classList.toggle('hidden-divider', collapsed);
    toggleRightPaneBtn?.classList.toggle('is-collapsed', collapsed);

    if (toggleRightPaneBtn) {
      toggleRightPaneBtn.title = collapsed ? 'Sağ Paneli Göster' : 'Sağ Paneli Gizle';
    }

    if (!collapsed && previewPane) {
      previewPane.style.width = `${((1 - state.splitRatio) * 100).toFixed(2)}%`;
    }

    if (animate) {
      animateLayoutTransition(310);
    } else {
      canvasEditor.resize();
      if (!collapsed) renderActivePreview();
    }
  }

  toggleRightPaneBtn?.addEventListener('click', () => {
    setRightPaneCollapsed(!state.rightPaneCollapsed, true);
  });

  let isDraggingSplit = false;
  splitDivider?.addEventListener('pointerdown', (e) => {
    if (state.rightPaneCollapsed) return;
    isDraggingSplit = true;
    splitDivider.classList.add('dragging');
    mainWorkspace?.classList.add('is-resizing');
    try { splitDivider.setPointerCapture(e.pointerId); } catch {}
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDraggingSplit) return;
    const containerW = window.innerWidth || 1;
    const ratio = e.clientX / containerW;
    updateSplitLayout(ratio);
  });

  window.addEventListener('pointerup', (e) => {
    if (isDraggingSplit) {
      isDraggingSplit = false;
      splitDivider?.classList.remove('dragging');
      mainWorkspace?.classList.remove('is-resizing');
      try { splitDivider?.releasePointerCapture(e.pointerId); } catch {}
    }
  });

  // 14. RIGHT PANEL 4-SECTION VERTICAL SPLIT (DESENDEKİ RENKLER / RENKLER / KATMANLAR / ÖRGÜ KUMAŞI), SECTION FOLD & FLOATING PANES
  function getDockedPaneOrder() {
    const order = [];
    if (!state.patternColorsFloating) order.push('patternColors');
    if (!state.paletteFloating) order.push('palette');
    order.push('layers', 'swatch');
    return order;
  }

  // Resolve nearest open (non-folded, docked) panes above and below a horizontal divider
  // so dragging smoothly resizes past folded sections and carries their collapsed headers along.
  function getDividerResizablePair(dividerKey) {
    const docked = getDockedPaneOrder();
    let splitIdx = -1;
    if (dividerKey === 'patternPalette') {
      if (state.patternColorsFloating) return null;
      const idx = docked.indexOf('patternColors');
      if (idx === -1) return null;
      splitIdx = idx + 1;
    } else if (dividerKey === 'paletteLayers') {
      if (state.paletteFloating) return null;
      const idx = docked.indexOf('palette');
      if (idx === -1) return null;
      splitIdx = idx + 1;
    } else if (dividerKey === 'layersSwatch') {
      const idx = docked.indexOf('layers');
      if (idx === -1) return null;
      splitIdx = idx + 1;
    }
    if (splitIdx <= 0 || splitIdx >= docked.length) return null;

    let aboveKey = null;
    for (let i = splitIdx - 1; i >= 0; i--) {
      if (!state.paneFolded[docked[i]]) {
        aboveKey = docked[i];
        break;
      }
    }

    let belowKey = null;
    for (let i = splitIdx; i < docked.length; i++) {
      if (!state.paneFolded[docked[i]]) {
        belowKey = docked[i];
        break;
      }
    }

    if (!aboveKey || !belowKey) return null;
    return { aboveKey, belowKey };
  }

  function getPaneElementByKey(key) {
    if (key === 'patternColors') return rightPatternColorsPane;
    if (key === 'palette') return rightPalettePane;
    if (key === 'layers') return rightLayersPane;
    if (key === 'swatch') return rightSwatchPane;
    return null;
  }

  function applyRightPaneRatios() {
    try {
      localStorage.setItem('kocknit_pane_ratios', JSON.stringify(state.paneRatios));
      localStorage.setItem('kocknit_pane_folded', JSON.stringify(state.paneFolded));
    } catch {}

    rightPatternColorsPane?.classList.toggle('section-collapsed', !!state.paneFolded.patternColors);
    rightPalettePane?.classList.toggle('section-collapsed', !!state.paneFolded.palette);
    rightLayersPane?.classList.toggle('section-collapsed', !!state.paneFolded.layers);
    rightSwatchPane?.classList.toggle('section-collapsed', !!state.paneFolded.swatch);

    const docked = getDockedPaneOrder();
    const openDocked = docked.filter(k => !state.paneFolded[k]);
    const openSum = openDocked.reduce((acc, key) => acc + (state.paneRatios[key] || 0.2), 0) || 1;

    if (!state.patternColorsFloating && rightPatternColorsPane) {
      rightPatternColorsPane.style.flex = state.paneFolded.patternColors ? '' : `${state.paneRatios.patternColors / openSum}`;
    }
    if (!state.paletteFloating && rightPalettePane) {
      rightPalettePane.style.flex = state.paneFolded.palette ? '' : `${state.paneRatios.palette / openSum}`;
    }
    if (rightLayersPane) {
      rightLayersPane.style.flex = state.paneFolded.layers ? '' : `${state.paneRatios.layers / openSum}`;
    }
    if (rightSwatchPane) {
      rightSwatchPane.style.flex = state.paneFolded.swatch ? '' : `${state.paneRatios.swatch / openSum}`;
    }

    // Show/hide and enable/disable horizontal dividers based on whether an open pane exists on BOTH sides
    if (dividerPatternPalette) {
      dividerPatternPalette.style.display = state.patternColorsFloating ? 'none' : '';
      dividerPatternPalette.classList.toggle('divider-disabled', !getDividerResizablePair('patternPalette'));
    }
    if (dividerPaletteLayers) {
      dividerPaletteLayers.style.display = state.paletteFloating ? 'none' : '';
      dividerPaletteLayers.classList.toggle('divider-disabled', !getDividerResizablePair('paletteLayers'));
    }
    if (dividerLayersSwatch) {
      dividerLayersSwatch.classList.toggle('divider-disabled', !getDividerResizablePair('layersSwatch'));
    }

    requestAnimationFrame(() => {
      patternColorsSlidebarCtrl.update();
      paletteSlidebarCtrl.update();
      layersSlidebarCtrl.update();
    });
    queuePreviewRender();
  }

  let subPaneAnimId = null;
  function animateRightSubPanes(durationMs = 240) {
    if (subPaneAnimId) cancelAnimationFrame(subPaneAnimId);
    const start = performance.now();
    const tick = (now) => {
      patternColorsSlidebarCtrl.update();
      paletteSlidebarCtrl.update();
      layersSlidebarCtrl.update();
      if (!state.rightPaneCollapsed && !state.paneFolded.swatch) {
        renderActivePreview();
      }
      if (now - start < durationMs) {
        subPaneAnimId = requestAnimationFrame(tick);
      } else {
        subPaneAnimId = null;
        patternColorsSlidebarCtrl.update();
        paletteSlidebarCtrl.update();
        layersSlidebarCtrl.update();
        if (!state.rightPaneCollapsed && !state.paneFolded.swatch) {
          renderActivePreview();
        }
      }
    };
    subPaneAnimId = requestAnimationFrame(tick);
  }

  document.querySelectorAll('.pane-fold-btn[data-fold-pane]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = btn.dataset.foldPane;
      if (!key || !(key in state.paneFolded)) return;
      state.paneFolded[key] = !state.paneFolded[key];
      applyRightPaneRatios();
      animateRightSubPanes(250);
    });
  });

  // Floating Pattern Colors Pane (Desendeki Renkler)
  function clampFloatingPanePos(paneEl, x, y) {
    const w = paneEl?.offsetWidth || 216;
    const h = Math.min(paneEl?.offsetHeight || 220, window.innerHeight - 24);
    return {
      x: Math.max(4, Math.min(window.innerWidth - w - 4, x)),
      y: Math.max(4, Math.min(window.innerHeight - Math.min(h, 80) - 4, y))
    };
  }

  function applyFloatingPatternColorsPos() {
    if (!rightPatternColorsPane || !state.patternColorsFloating) return;
    const clamped = clampFloatingPanePos(rightPatternColorsPane, state.patternColorsFloatingPos.x, state.patternColorsFloatingPos.y);
    state.patternColorsFloatingPos = clamped;
    rightPatternColorsPane.style.left = `${Math.round(clamped.x)}px`;
    rightPatternColorsPane.style.top = `${Math.round(clamped.y)}px`;
  }

  function setPatternColorsFloating(isFloating) {
    state.patternColorsFloating = isFloating;
    localStorage.setItem('kocknit_pattern_colors_floating', isFloating ? '1' : '0');

    if (isFloating) {
      if (rightPatternColorsPane) {
        document.body.appendChild(rightPatternColorsPane);
        rightPatternColorsPane.classList.add('floating-palette');
        applyFloatingPatternColorsPos();
      }
      if (dockPatternColorsBtn) {
        dockPatternColorsBtn.innerHTML = iconSvg('pin', 'v-icon v-icon-sm');
        dockPatternColorsBtn.title = 'Desendeki Renkleri Sağ Panele Sabitle';
      }
    } else {
      if (rightPatternColorsPane) {
        rightPatternColorsPane.classList.remove('floating-palette', 'dragging-palette');
        rightPatternColorsPane.style.left = '';
        rightPatternColorsPane.style.top = '';
        if (rightPaneInner && dividerPatternPalette) {
          rightPaneInner.insertBefore(rightPatternColorsPane, dividerPatternPalette);
        }
      }
      if (dockPatternColorsBtn) {
        dockPatternColorsBtn.innerHTML = iconSvg('float', 'v-icon v-icon-sm');
        dockPatternColorsBtn.title = 'Desendeki Renkleri Taşınabilir Araç Çubuğuna Dönüştür';
      }
    }

    applyRightPaneRatios();
  }

  dockPatternColorsBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !state.patternColorsFloating;
    setPatternColorsFloating(next);
    showToast(next ? '🪟 Desendeki renkler taşınabilir moda geçti' : '📌 Desendeki renkler sağ panele sabitlendi');
  });

  // Dragging Floating Pattern Colors Pane
  let isDraggingPatternColors = false;
  let pcDragOffsetX = 0;
  let pcDragOffsetY = 0;
  let pcDragPointerId = null;

  function startPatternColorsDrag(e) {
    if (!state.patternColorsFloating || !rightPatternColorsPane) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button')) return;
    e.preventDefault();
    isDraggingPatternColors = true;
    pcDragPointerId = e.pointerId;
    const rect = rightPatternColorsPane.getBoundingClientRect();
    pcDragOffsetX = e.clientX - rect.left;
    pcDragOffsetY = e.clientY - rect.top;
    rightPatternColorsPane.classList.add('dragging-palette');
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  }

  patternColorsDragHandle?.addEventListener('pointerdown', startPatternColorsDrag);
  rightPatternColorsPane?.querySelector('.pane-sub-header')?.addEventListener('pointerdown', startPatternColorsDrag);

  window.addEventListener('pointermove', (e) => {
    if (!isDraggingPatternColors || !state.patternColorsFloating || !rightPatternColorsPane) return;
    if (pcDragPointerId !== null && e.pointerId !== pcDragPointerId) return;
    const clamped = clampFloatingPanePos(
      rightPatternColorsPane,
      e.clientX - pcDragOffsetX,
      e.clientY - pcDragOffsetY
    );
    state.patternColorsFloatingPos = clamped;
    rightPatternColorsPane.style.left = `${Math.round(clamped.x)}px`;
    rightPatternColorsPane.style.top = `${Math.round(clamped.y)}px`;
  });

  const endPatternColorsDrag = (e) => {
    if (!isDraggingPatternColors) return;
    if (pcDragPointerId !== null && e.pointerId !== pcDragPointerId) return;
    isDraggingPatternColors = false;
    pcDragPointerId = null;
    rightPatternColorsPane?.classList.remove('dragging-palette');
    try {
      localStorage.setItem('kocknit_pattern_colors_pos', JSON.stringify(state.patternColorsFloatingPos));
    } catch {}
  };

  window.addEventListener('pointerup', endPatternColorsDrag);
  window.addEventListener('pointercancel', endPatternColorsDrag);

  // Floating Palette Pane (Renkler)
  function applyFloatingPalettePos() {
    if (!rightPalettePane || !state.paletteFloating) return;
    const clamped = clampFloatingPanePos(rightPalettePane, state.paletteFloatingPos.x, state.paletteFloatingPos.y);
    state.paletteFloatingPos = clamped;
    rightPalettePane.style.left = `${Math.round(clamped.x)}px`;
    rightPalettePane.style.top = `${Math.round(clamped.y)}px`;
  }

  function setPaletteFloating(isFloating) {
    state.paletteFloating = isFloating;
    localStorage.setItem('kocknit_palette_floating', isFloating ? '1' : '0');

    if (isFloating) {
      if (rightPalettePane) {
        document.body.appendChild(rightPalettePane);
        rightPalettePane.classList.add('floating-palette');
        applyFloatingPalettePos();
      }
      if (dockPaletteBtn) {
        dockPaletteBtn.innerHTML = iconSvg('pin', 'v-icon v-icon-sm');
        dockPaletteBtn.title = 'Renk Paletini Sağ Panele Sabitle';
      }
    } else {
      if (rightPalettePane) {
        rightPalettePane.classList.remove('floating-palette', 'dragging-palette');
        rightPalettePane.style.left = '';
        rightPalettePane.style.top = '';
        if (rightPaneInner && dividerPaletteLayers) {
          rightPaneInner.insertBefore(rightPalettePane, dividerPaletteLayers);
        }
      }
      if (dockPaletteBtn) {
        dockPaletteBtn.innerHTML = iconSvg('float', 'v-icon v-icon-sm');
        dockPaletteBtn.title = 'Renk Paletini Taşınabilir Araç Çubuğuna Dönüştür';
      }
    }

    applyRightPaneRatios();
  }

  dockPaletteBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !state.paletteFloating;
    setPaletteFloating(next);
    showToast(next ? '🪟 Renk paleti taşınabilir moda geçti' : '📌 Renk paleti sağ panele sabitlendi');
  });

  // Dragging the Floating Palette (Mouse & Tablet Touch)
  let isDraggingPalette = false;
  let paletteDragOffsetX = 0;
  let paletteDragOffsetY = 0;
  let paletteDragPointerId = null;

  function startPaletteDrag(e) {
    if (!state.paletteFloating || !rightPalettePane) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button') || e.target.closest('#palette-trash-zone')) return;
    e.preventDefault();
    isDraggingPalette = true;
    paletteDragPointerId = e.pointerId;
    const rect = rightPalettePane.getBoundingClientRect();
    paletteDragOffsetX = e.clientX - rect.left;
    paletteDragOffsetY = e.clientY - rect.top;
    rightPalettePane.classList.add('dragging-palette');
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  }

  paletteDragHandle?.addEventListener('pointerdown', startPaletteDrag);
  rightPalettePane?.querySelector('.pane-sub-header')?.addEventListener('pointerdown', startPaletteDrag);

  window.addEventListener('pointermove', (e) => {
    if (!isDraggingPalette || !state.paletteFloating || !rightPalettePane) return;
    if (paletteDragPointerId !== null && e.pointerId !== paletteDragPointerId) return;
    const clamped = clampFloatingPanePos(
      rightPalettePane,
      e.clientX - paletteDragOffsetX,
      e.clientY - paletteDragOffsetY
    );
    state.paletteFloatingPos = clamped;
    rightPalettePane.style.left = `${Math.round(clamped.x)}px`;
    rightPalettePane.style.top = `${Math.round(clamped.y)}px`;
  });

  const endPaletteDrag = (e) => {
    if (!isDraggingPalette) return;
    if (paletteDragPointerId !== null && e.pointerId !== paletteDragPointerId) return;
    isDraggingPalette = false;
    paletteDragPointerId = null;
    rightPalettePane?.classList.remove('dragging-palette');
    try {
      localStorage.setItem('kocknit_palette_pos', JSON.stringify(state.paletteFloatingPos));
    } catch {}
  };

  window.addEventListener('pointerup', endPaletteDrag);
  window.addEventListener('pointercancel', endPaletteDrag);

  // Dragging All 3 Horizontal Dividers (resizes across folded sections & carries their headers along)
  let activeRightDivider = null; // { aboveKey, belowKey, el, startY, startAbove, pairSum, openSum, openFlexPx }
  const MIN_PANE_RATIO = 0.07;

  function beginRightDividerDrag(el, dividerKey, e) {
    const pair = getDividerResizablePair(dividerKey);
    if (!pair) return;
    const { aboveKey, belowKey } = pair;

    const openDocked = getDockedPaneOrder().filter(k => !state.paneFolded[k]);
    const openSum = openDocked.reduce((acc, k) => acc + (state.paneRatios[k] || 0.2), 0) || 1;
    const openFlexPx = openDocked.reduce((acc, k) => {
      const paneEl = getPaneElementByKey(k);
      return acc + (paneEl ? paneEl.offsetHeight : 0);
    }, 0) || (rightPaneInner ? rightPaneInner.clientHeight : 400);

    activeRightDivider = {
      aboveKey,
      belowKey,
      el,
      startY: e.clientY,
      startAbove: state.paneRatios[aboveKey],
      pairSum: state.paneRatios[aboveKey] + state.paneRatios[belowKey],
      openSum,
      openFlexPx
    };
    el.classList.add('dragging');
    rightPaneInner?.classList.add('dragging-sub-divider');
    try { el.setPointerCapture(e.pointerId); } catch {}
  }

  dividerPatternPalette?.addEventListener('pointerdown', (e) => {
    beginRightDividerDrag(dividerPatternPalette, 'patternPalette', e);
  });

  dividerPaletteLayers?.addEventListener('pointerdown', (e) => {
    beginRightDividerDrag(dividerPaletteLayers, 'paletteLayers', e);
  });

  dividerLayersSwatch?.addEventListener('pointerdown', (e) => {
    beginRightDividerDrag(dividerLayersSwatch, 'layersSwatch', e);
  });

  window.addEventListener('pointermove', (e) => {
    if (!activeRightDivider) return;
    const { aboveKey, belowKey, startY, startAbove, pairSum, openSum, openFlexPx } = activeRightDivider;
    const deltaY = e.clientY - startY;
    const deltaRatio = (deltaY / Math.max(1, openFlexPx)) * openSum;
    const newAbove = Math.max(MIN_PANE_RATIO, Math.min(pairSum - MIN_PANE_RATIO, startAbove + deltaRatio));
    state.paneRatios[aboveKey] = newAbove;
    state.paneRatios[belowKey] = pairSum - newAbove;
    applyRightPaneRatios();
  });

  const endRightDividerDrag = (e) => {
    if (!activeRightDivider) return;
    const { el } = activeRightDivider;
    el?.classList.remove('dragging');
    rightPaneInner?.classList.remove('dragging-sub-divider');
    try { el?.releasePointerCapture(e.pointerId); } catch {}
    activeRightDivider = null;
  };

  window.addEventListener('pointerup', endRightDividerDrag);
  window.addEventListener('pointercancel', endRightDividerDrag);

  // 15. SERVER PROJECT STORAGE, SAVE AS & MODALS
  // 15. PROJECT STORAGE (SERVER OR OFFLINE ANDROID INDEXEDDB), IMPORT/EXPORT & MODALS
  const projectStore = window.KocKnitProjectStore;
  const isOfflineApp = !!(projectStore && projectStore.isOfflineMode());

  if (isOfflineApp && projectsModalTitle) {
    projectsModalTitle.innerHTML = `<span class="inline-icon">${iconSvg('folder')}</span> Cihazdaki Örgü Projeleriniz`;
  }

  function buildCurrentProjectPayload(name) {
    return {
      id: state.currentProjectId || `kocknit_${Date.now()}`,
      name: name || state.projectName,
      rows: canvasEditor.rows,
      cols: canvasEditor.cols,
      grid: canvasEditor.grid,
      layers: canvasEditor.layers,
      palette: paletteMgr.palette,
      bgColor: state.bgColor,
      knitFuzz: 'crisp',
      updatedAt: new Date().toISOString()
    };
  }

  function applyLoadedProjectObject(p, toastMsg = null) {
    const rows = Number(p.rows) || (Array.isArray(p.grid) ? p.grid.length : 32);
    const cols = Number(p.cols) || (Array.isArray(p.grid) && p.grid[0] ? p.grid[0].length : 32);

    state.currentProjectId = p.id || `kocknit_${Date.now()}`;
    state.projectName = p.name || 'İsimsiz Desen';
    state.rows = rows;
    state.cols = cols;
    state.bgColor = p.bgColor || '#FFFFFF';

    if (projectNameBadge) projectNameBadge.textContent = state.projectName;
    if (Array.isArray(p.palette) && p.palette.length > 0) {
      paletteMgr.setPalette(p.palette, state.bgColor);
    }

    historyMgr.clear();

    if (p.layers && Array.isArray(p.layers) && p.layers.length > 0) {
      canvasEditor.setLayers(historyMgr.cloneState(p.layers), rows, cols, state.bgColor);
    } else if (p.grid && Array.isArray(p.grid) && p.grid.length > 0) {
      canvasEditor.bgColor = state.bgColor;
      canvasEditor.setGrid(p.grid, rows, cols);
    }

    updateUndoRedoUI();
    setDirtyState(false);
    resetSwatchView();
    renderPatternColors();
    showToast(toastMsg || `📂 "${state.projectName}" yüklendi`);
  }

  function setDirtyState(dirty) {
    state.isDirty = dirty;
    quickSaveBtn?.classList.toggle('is-dirty', dirty);
  }

  // --- 15-MINUTE ROLLING LOCAL BACKUP ENGINE (ACTIVE PROJECT ONLY, MAX 3 PER PROJECT) ---
  const BACKUP_INTERVAL_MS = 15 * 60 * 1000;
  let backupIntervalId = null;
  let backupWorkDirty = false;
  let backupSessionRunning = false;

  function stopRollingBackupTimer() {
    if (backupIntervalId) {
      clearInterval(backupIntervalId);
      backupIntervalId = null;
    }
    backupSessionRunning = false;
  }

  function startRollingBackupTimer() {
    if (backupIntervalId) return;
    backupSessionRunning = true;
    backupIntervalId = setInterval(async () => {
      if (document.hidden || !backupSessionRunning) {
        stopRollingBackupTimer();
        return;
      }
      if (!backupWorkDirty || !projectStore) return;
      try {
        const payload = buildCurrentProjectPayload(state.projectName);
        await projectStore.createBackup(payload, 'auto');
        backupWorkDirty = false;
        if (backupsModal?.classList.contains('open')) {
          renderBackupsModal();
        }
      } catch (err) {
        console.warn('Auto backup skipped:', err);
      }
    }, BACKUP_INTERVAL_MS);
  }

  function markActiveProjectEdited() {
    backupWorkDirty = true;
    startRollingBackupTimer();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopRollingBackupTimer();
    } else if (backupWorkDirty) {
      startRollingBackupTimer();
    }
  });
  window.addEventListener('pagehide', stopRollingBackupTimer);

  function scheduleAutoSave() {
    setDirtyState(true);
    markActiveProjectEdited();
    clearTimeout(state.autoSaveTimer);
    state.autoSaveTimer = setTimeout(() => {
      if ((state.currentProjectId || isOfflineApp) && state.isDirty) {
        saveProjectToServer(state.projectName, true);
      }
    }, 2000);
  }

  async function saveProjectToServer(name, silent = false) {
    const payload = buildCurrentProjectPayload(name);
    try {
      const data = await projectStore.saveProject(payload);
      if (data && data.success) {
        state.currentProjectId = (data.project && data.project.id) || payload.id;
        setDirtyState(false);
        if (!silent) {
          // Explicit manual save: pause redundant backups until user edits again
          backupWorkDirty = false;
          stopRollingBackupTimer();
          const msg = isOfflineApp
            ? (data.syncedToServer
                ? '💾 Proje cihaza ve sunucuya kaydedildi!'
                : (projectStore.isRemoteSyncActive()
                    ? '💾 Cihaza kaydedildi (Sunucuya erişilemiyor)'
                    : '💾 Proje cihaza kaydedildi!'))
            : '💾 Proje başarıyla kaydedildi!';
          showToast(msg);
        }
        return true;
      }
    } catch (e) {
      console.error('Save error:', e);
      if (!silent) showToast('❌ Kayıt hatası oluştu!');
    }
    return false;
  }

  async function loadProjectFromServer(id) {
    try {
      const data = await projectStore.getProject(id);
      if (data && data.success && data.project) {
        applyLoadedProjectObject(data.project);
      } else {
        throw new Error((data && data.error) || 'Proje verisi alınamadı');
      }
    } catch (e) {
      console.error('Proje yükleme hatası:', e);
      showToast('❌ Proje yüklenemedi');
    }
  }

  async function importProjectJsonTexts(entries) {
    if (!projectStore || !Array.isArray(entries) || entries.length === 0) return;
    const importedProjects = [];
    const errors = [];

    for (const entry of entries) {
      try {
        const parsedList = projectStore.parseImportedJsonText(entry.text, entry.filename || '');
        for (const proj of parsedList) {
          const savedRes = await projectStore.saveProject(proj);
          if (savedRes && savedRes.success) {
            importedProjects.push(savedRes.project || proj);
          } else {
            errors.push(entry.filename || proj.name || 'Dosya');
          }
        }
      } catch (err) {
        console.error('Import error:', entry.filename, err);
        errors.push(`${entry.filename || 'Dosya'}: ${err.message}`);
      }
    }

    if (importedProjects.length > 0) {
      const first = importedProjects[0];
      applyLoadedProjectObject(
        first,
        importedProjects.length === 1
          ? `📥 "${first.name}" içe aktarıldı ve açıldı`
          : `📥 ${importedProjects.length} proje içe aktarıldı, "${first.name}" açıldı`
      );
      if (projectsModal?.classList.contains('open')) {
        loadProjectsList();
      }
    }

    if (errors.length > 0 && importedProjects.length === 0) {
      showToast(`❌ Dosya açılamadı: ${errors[0]}`, 3600);
    } else if (errors.length > 0) {
      showToast(`⚠️ ${importedProjects.length} proje aktarıldı, ${errors.length} dosya okunamadı`, 3400);
    }
  }

  function triggerImportProjectFiles() {
    if (!importProjectFileInput) return;
    importProjectFileInput.value = '';
    importProjectFileInput.click();
  }

  importProjectMenuBtn?.addEventListener('click', triggerImportProjectFiles);
  importProjectsBtn?.addEventListener('click', triggerImportProjectFiles);

  importProjectFileInput?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const entries = [];
    for (const file of files) {
      try {
        const text = await file.text();
        entries.push({ filename: file.name, text });
      } catch (err) {
        showToast(`❌ "${file.name}" okunamadı`);
      }
    }
    importProjectFileInput.value = '';
    await importProjectJsonTexts(entries);
    if (entries.length > 0) {
      projectsModal?.classList.remove('open');
    }
  });

  // Native Android "Open With KocKnit" hook (receives base64-encoded JSON text from MainActivity)
  window.kocknitImportFromAndroid = async (filename, base64Text) => {
    try {
      const binary = atob(base64Text || '');
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const text = new TextDecoder('utf-8').decode(bytes);
      await importProjectJsonTexts([{ filename: filename || 'proje.json', text }]);
    } catch (err) {
      console.error('Android intent import error:', err);
      showToast('❌ Proje dosyası içe aktarılamadı');
    }
  };

  // Native Android Back Button hook (returns true if handled in-app, false to exit)
  window.kocknitHandleBack = () => {
    const openModal = document.querySelector('.modal-overlay.open');
    if (openModal) {
      openModal.classList.remove('open');
      return true;
    }
    if (brandDropdownMenu && !brandDropdownMenu.classList.contains('hidden')) {
      closeBrandMenu();
      return true;
    }
    if (swatchContextMenu && !swatchContextMenu.classList.contains('hidden')) {
      closeSwatchContextMenu();
      return true;
    }
    if (canvasEditor.transformState) {
      canvasEditor.cancelTransform();
      selApplyTransformBtn?.classList.add('hidden');
      return true;
    }
    if (canvasEditor.selectedCells.size > 0) {
      canvasEditor.clearSelection();
      return true;
    }
    return false;
  };

  saveProjectBtn?.addEventListener('click', () => {
    saveProjectToServer(state.projectName);
  });

  quickSaveBtn?.addEventListener('click', () => {
    saveProjectToServer(state.projectName, false);
  });

  // Save As (Farklı Kaydet)
  function openSaveAsModal() {
    if (saveAsTitleInput) {
      saveAsTitleInput.value = `${state.projectName} - Kopya`;
    }
    saveAsModal?.classList.add('open');
    setTimeout(() => {
      saveAsTitleInput?.focus();
      saveAsTitleInput?.select();
    }, 30);
  }

  async function performSaveAs() {
    const newTitle = saveAsTitleInput?.value?.trim();
    if (!newTitle) {
      showToast('⚠️ Lütfen yeni bir desen adı girin');
      return;
    }
    state.currentProjectId = `kocknit_${Date.now()}`;
    state.projectName = newTitle;
    if (projectNameBadge) projectNameBadge.textContent = newTitle;
    saveAsModal?.classList.remove('open');

    const ok = await saveProjectToServer(newTitle, true);
    if (ok) {
      showToast(`📑 "${newTitle}" olarak farklı kaydedildi!`);
    } else {
      showToast('❌ Farklı kaydetme sırasında hata oluştu!');
    }
  }

  saveAsProjectBtn?.addEventListener('click', openSaveAsModal);
  confirmSaveAsBtn?.addEventListener('click', performSaveAs);
  saveAsTitleInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      performSaveAs();
    }
  });

  // Open Projects Modal & Management
  const selectAllProjectsCb = document.getElementById('select-all-projects-cb');
  const selectedProjectsCount = document.getElementById('selected-projects-count');
  const bulkDeleteProjectsBtn = document.getElementById('bulk-delete-projects-btn');
  const refreshProjectsBtn = document.getElementById('refresh-projects-btn');
  const projectsTotalBadge = document.getElementById('projects-total-badge');
  let selectedProjectIds = new Set();

  function updateBulkSelectionUI(totalVisible) {
    if (selectedProjectsCount) {
      selectedProjectsCount.textContent = `${selectedProjectIds.size} seçildi`;
    }
    if (bulkDeleteProjectsBtn) {
      bulkDeleteProjectsBtn.disabled = selectedProjectIds.size === 0;
      bulkDeleteProjectsBtn.innerHTML = `<span class="inline-icon">${iconSvg('trash', 'v-icon v-icon-sm')}</span> Seçilenleri Sil (${selectedProjectIds.size})`;
    }
    if (selectAllProjectsCb) {
      if (totalVisible === 0) {
        selectAllProjectsCb.checked = false;
        selectAllProjectsCb.indeterminate = false;
      } else if (selectedProjectIds.size === totalVisible) {
        selectAllProjectsCb.checked = true;
        selectAllProjectsCb.indeterminate = false;
      } else if (selectedProjectIds.size > 0) {
        selectAllProjectsCb.checked = false;
        selectAllProjectsCb.indeterminate = true;
      } else {
        selectAllProjectsCb.checked = false;
        selectAllProjectsCb.indeterminate = false;
      }
    }
  }

  async function loadProjectsList() {
    if (!projectsGrid) return;
    selectedProjectIds.clear();
    updateBulkSelectionUI(0);
    projectsGrid.innerHTML = '<div style="color:var(--text-muted);padding:24px;text-align:center;grid-column:1/-1;">Projeler yükleniyor...</div>';

    try {
      const data = await projectStore.listProjects();
      if (!data.success) throw new Error(data.error);

      projectsGrid.innerHTML = '';
      const projects = data.projects || [];
      if (projectsTotalBadge) projectsTotalBadge.textContent = `${projects.length} Proje`;

      if (projects.length === 0) {
        projectsGrid.innerHTML = isOfflineApp
          ? '<div style="color:var(--text-muted);padding:30px;text-align:center;grid-column:1/-1;">Henüz cihazda kayıtlı proje yok. "Dosyadan İçe Aktar" ile sunucudan indirdiğiniz .json projelerini açabilir veya "Yeni" ile desen başlatabilirsiniz.</div>'
          : '<div style="color:var(--text-muted);padding:30px;text-align:center;grid-column:1/-1;">Henüz kayıtlı proje yok. Menüden "Yeni" seçeneğiyle ilk deseninizi başlatabilirsiniz.</div>';
        return;
      }

      projects.forEach(p => {
        const card = document.createElement('div');
        card.className = 'project-item-card';
        card.dataset.id = p.id;
        card.innerHTML = `
          <div class="project-item-thumb">
            <input type="checkbox" class="project-card-checkbox" data-id="${p.id}" title="Seç">
            <canvas class="project-thumb-canvas" width="64" height="64"></canvas>
          </div>
          <div class="project-item-name" title="${p.name}">${p.name}</div>
          <div class="project-item-meta">
            <span>${p.cols}x${p.rows} ilmek</span>
            <span>${new Date(p.updatedAt).toLocaleDateString('tr-TR')}</span>
          </div>
          <div class="project-card-actions">
            <button class="btn-card-action btn-card-download" title="Proje Dosyasını İndir (.json)">${iconSvg('download', 'v-icon v-icon-sm')}</button>
            <button class="btn-card-action btn-card-dup" title="Projeyi Kopyala">${iconSvg('copy', 'v-icon v-icon-sm')}</button>
            <button class="btn-card-action btn-card-rename" title="Yeniden Adlandır">${iconSvg('pen', 'v-icon v-icon-sm')}</button>
            <button class="btn-card-action btn-card-delete" title="Projeyi Sil">${iconSvg('trash', 'v-icon v-icon-sm')}</button>
          </div>
        `;

        const thumbCanvas = card.querySelector('.project-thumb-canvas');
        if (thumbCanvas && p.grid && p.grid.length > 0) {
          const tCtx = thumbCanvas.getContext('2d');
          const pr = p.grid.length;
          const pc = p.grid[0].length;
          const cw = 64 / pc;
          const ch = 64 / pr;
          for (let r = 0; r < pr; r++) {
            for (let c = 0; c < pc; c++) {
              tCtx.fillStyle = p.grid[r][c] || '#FFFFFF';
              tCtx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
            }
          }
        }

        const cb = card.querySelector('.project-card-checkbox');
        cb?.addEventListener('click', (e) => {
          e.stopPropagation();
          if (cb.checked) {
            selectedProjectIds.add(p.id);
            card.classList.add('selected');
          } else {
            selectedProjectIds.delete(p.id);
            card.classList.remove('selected');
          }
          updateBulkSelectionUI(projects.length);
        });

        card.querySelector('.btn-card-download')?.addEventListener('click', async (e) => {
          e.stopPropagation();
          const res = await projectStore.exportProjectById(p.id);
          if (res.ok) {
            showToast(res.via === 'android' ? `📥 İndirildi: ${res.path}` : `📥 "${p.name}.json" indirildi`);
          } else {
            showToast(`❌ İndirme başarısız: ${res.error || ''}`);
          }
        });

        card.querySelector('.btn-card-dup')?.addEventListener('click', async (e) => {
          e.stopPropagation();
          try {
            const dJson = await projectStore.duplicateProject(p.id);
            if (dJson.success) {
              showToast(`📋 "${p.name}" kopyalandı`);
              loadProjectsList();
            } else {
              showToast(`❌ Kopyalama başarısız: ${dJson.error || ''}`);
            }
          } catch {
            showToast('❌ Kopyalama hatası');
          }
        });

        card.querySelector('.btn-card-rename')?.addEventListener('click', async (e) => {
          e.stopPropagation();
          const newName = window.prompt('Proje için yeni isim girin:', p.name);
          if (newName && newName.trim() && newName.trim() !== p.name) {
            try {
              const rJson = await projectStore.renameProject(p.id, newName.trim());
              if (rJson.success) {
                if (state.currentProjectId === p.id) {
                  state.projectName = newName.trim();
                  if (projectNameBadge) projectNameBadge.textContent = state.projectName;
                }
                showToast(`✏️ Proje "${newName.trim()}" olarak adlandırıldı`);
                loadProjectsList();
              } else {
                showToast(`❌ Adlandırma başarısız: ${rJson.error || ''}`);
              }
            } catch {
              showToast('❌ Adlandırma hatası');
            }
          }
        });

        card.querySelector('.btn-card-delete')?.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (window.confirm(`"${p.name}" projesini silmek istediğinize emin misiniz?`)) {
            try {
              const dJson = await projectStore.deleteProject(p.id);
              if (dJson.success) {
                showToast(`🗑️ "${p.name}" silindi`);
                loadProjectsList();
              } else {
                showToast(`❌ Silme başarısız: ${dJson.error || ''}`);
              }
            } catch {
              showToast('❌ Silme hatası');
            }
          }
        });

        card.addEventListener('click', (e) => {
          if (e.target.closest('.project-card-actions') || e.target.closest('.project-card-checkbox')) return;
          loadProjectFromServer(p.id);
          projectsModal?.classList.remove('open');
        });

        projectsGrid.appendChild(card);
      });

      updateBulkSelectionUI(projects.length);
    } catch {
      if (projectsGrid) projectsGrid.innerHTML = '<div style="color:var(--danger);padding:24px;text-align:center;grid-column:1/-1;">Projeler listelenemedi</div>';
    }
  }

  selectAllProjectsCb?.addEventListener('change', () => {
    const isChecked = selectAllProjectsCb.checked;
    const cards = projectsGrid?.querySelectorAll('.project-item-card') || [];
    cards.forEach(card => {
      const pid = card.dataset.id;
      const cb = card.querySelector('.project-card-checkbox');
      if (cb) cb.checked = isChecked;
      if (isChecked) {
        selectedProjectIds.add(pid);
        card.classList.add('selected');
      } else {
        selectedProjectIds.delete(pid);
        card.classList.remove('selected');
      }
    });
    updateBulkSelectionUI(cards.length);
  });

  bulkDeleteProjectsBtn?.addEventListener('click', async () => {
    if (selectedProjectIds.size === 0) return;
    const count = selectedProjectIds.size;
    if (!window.confirm(`Seçilen ${count} projeyi kalıcı olarak silmek istediğinize emin misiniz?`)) return;

    try {
      const data = await projectStore.bulkDeleteProjects(Array.from(selectedProjectIds));
      if (data.success) {
        showToast(`🗑️ ${data.deletedCount} proje başarıyla silindi`);
        selectedProjectIds.clear();
        loadProjectsList();
      } else {
        showToast(`❌ Silme başarısız: ${data.error || ''}`);
      }
    } catch {
      showToast('❌ Toplu silme hatası');
    }
  });

  refreshProjectsBtn?.addEventListener('click', () => loadProjectsList());

  openProjectsBtn?.addEventListener('click', () => {
    projectsModal?.classList.add('open');
    loadProjectsList();
  });

  // New Project Modal
  newProjectBtn?.addEventListener('click', () => {
    newProjectModal?.classList.add('open');
  });

  document.getElementById('confirm-new-project-btn')?.addEventListener('click', () => {
    const title = document.getElementById('new-title-input')?.value?.trim() || 'Yeni Desen';
    const cols = parseInt(document.getElementById('new-cols-input')?.value, 10) || 32;
    const rows = parseInt(document.getElementById('new-rows-input')?.value, 10) || 32;

    state.currentProjectId = `kocknit_${Date.now()}`;
    state.projectName = title;
    state.rows = rows;
    state.cols = cols;
    if (projectNameBadge) projectNameBadge.textContent = title;

    historyMgr.clear();
    const emptyGrid = [];
    for (let r = 0; r < rows; r++) {
      emptyGrid.push(new Array(cols).fill('#FFFFFF'));
    }
    canvasEditor.setGrid(emptyGrid, rows, cols);
    updateUndoRedoUI();
    renderPatternColors();
    queuePreviewRender();
    saveProjectToServer(title);

    newProjectModal?.classList.remove('open');
    showToast(`➕ "${title}" oluşturuldu`);
  });

  projectNameBadge?.addEventListener('click', () => {
    const current = state.projectName;
    const updated = prompt('Desen İsmini Düzenle:', current);
    if (updated && updated.trim()) {
      state.projectName = updated.trim();
      if (projectNameBadge) projectNameBadge.textContent = state.projectName;
      saveProjectToServer(state.projectName);
    }
  });

  document.querySelectorAll('.btn-close-modal').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
    });
  });

  // 16. EXPORT MODAL (Project JSON, Chart PNG & Cotton Swatch PNG)
  exportBtn?.addEventListener('click', () => {
    exportModal?.classList.add('open');
  });

  document.getElementById('export-project-json-btn')?.addEventListener('click', async () => {
    const payload = buildCurrentProjectPayload(state.projectName);
    const res = await projectStore.exportProjectById(null, payload);
    exportModal?.classList.remove('open');
    if (res.ok) {
      showToast(res.via === 'android' ? `📥 Kaydedildi: ${res.path}` : `📥 "${res.path}" indirildi`);
    } else {
      showToast(`❌ Dışa aktarma başarısız: ${res.error || ''}`);
    }
  });

  document.getElementById('export-chart-png-btn')?.addEventListener('click', () => {
    const fname = `${projectStore.sanitizeFilename(state.projectName, 'kocknit')}_chart.png`;
    const res = projectStore.saveFileToDevice(fname, 'image/png', chartCanvas.toDataURL('image/png'), true);
    exportModal?.classList.remove('open');
    if (res.ok && res.via === 'android') {
      showToast(`📥 Kaydedildi: ${res.path}`);
    }
  });

  document.getElementById('export-swatch-png-btn')?.addEventListener('click', () => {
    const fname = `${projectStore.sanitizeFilename(state.projectName, 'kocknit')}_swatch.png`;
    const res = projectStore.saveFileToDevice(fname, 'image/png', swatchCanvas.toDataURL('image/png'), true);
    exportModal?.classList.remove('open');
    if (res.ok && res.via === 'android') {
      showToast(`📥 Kaydedildi: ${res.path}`);
    }
  });

  // 17. KEYBOARD SHORTCUTS
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redoBtn?.click();
      else undoBtn?.click();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redoBtn?.click();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (e.shiftKey) openSaveAsModal();
      else saveProjectToServer(state.projectName);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      canvasEditor.copySelection();
      showToast('📋 Seçim kopyalandı');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      canvasEditor.pasteSelection();
      showToast('📌 Yapıştırıldı');
    } else if (e.key === 'Enter') {
      if (canvasEditor.transformState) {
        e.preventDefault();
        canvasEditor.applyTransform();
        selApplyTransformBtn?.classList.add('hidden');
        showToast('✔️ Dönüştürme uygulandı');
      }
    } else if (e.key === 'Escape') {
      closeBrandMenu();
      closeSwatchContextMenu();
      document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
      if (canvasEditor.transformState) {
        e.preventDefault();
        canvasEditor.cancelTransform();
        selApplyTransformBtn?.classList.add('hidden');
        showToast('❌ Dönüştürme iptal edildi');
      } else {
        canvasEditor.clearSelection();
      }
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (canvasEditor.selectedCells.size > 0) {
        e.preventDefault();
        canvasEditor.deleteSelection();
        showToast('🗑️ Seçili alan silindi');
      }
    } else if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
      e.preventDefault();
      canvasEditor.zoomIn();
    } else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
      e.preventDefault();
      canvasEditor.zoomOut();
    } else if (e.key === '0' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
      e.preventDefault();
      canvasEditor.resetView();
    } else if (e.key === 'ArrowUp' && !canvasEditor.transformState) {
      e.preventDefault();
      canvasEditor.stepRow(1);
    } else if (e.key === 'ArrowDown' && !canvasEditor.transformState) {
      e.preventDefault();
      canvasEditor.stepRow(-1);
    } else if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      canvasEditor.setSpacePan(true);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      canvasEditor.setSpacePan(false);
    }
  });

  window.addEventListener('blur', () => {
    canvasEditor.setSpacePan(false);
  });

  window.addEventListener('resize', () => {
    if (state.toolbarFloating) {
      applyFloatingToolbarPos();
    }
    if (state.patternColorsFloating) {
      applyFloatingPatternColorsPos();
    }
    if (state.paletteFloating) {
      applyFloatingPalettePos();
    }
    if (brandDropdownMenu && !brandDropdownMenu.classList.contains('hidden')) {
      positionBrandMenu();
    }
    canvasEditor.resize();
    renderActivePreview();
    patternColorsSlidebarCtrl.update();
    paletteSlidebarCtrl.update();
    layersSlidebarCtrl.update();
  });

  // 18. INITIAL BOOTSTRAP
  const savedStylusPref = localStorage.getItem('kocknit_stylus_only') === '1';
  setDrawingInputMode(savedStylusPref);

  const savedThemeStyle = localStorage.getItem('kocknit_theme_style') || 'classic';
  const savedTheme = localStorage.getItem('kocknit_theme') || 'dark';
  applyThemeStyle(savedThemeStyle);
  applyTheme(savedTheme);

  setToolbarFloating(state.toolbarFloating, false);
  if (!state.toolbarFloating) {
    setTopbarCollapsed(state.topbarCollapsed, false);
  }
  updateSplitLayout(state.splitRatio);
  setPatternColorsFloating(state.patternColorsFloating);
  setPaletteFloating(state.paletteFloating);
  setRightPaneCollapsed(state.rightPaneCollapsed, false);

  renderLayersList(canvasEditor.layers);
  renderPatternColors();
  updateUndoRedoUI();
  updateRowStepperUI(canvasEditor.activeKnittingRow);
  updateZoomUI(canvasEditor.zoom);
  updateSwatchZoomUI();
  toggleGridContrastBtn?.classList.toggle('active', !!canvasEditor.highContrastGrid);
  requestAnimationFrame(() => {
    patternColorsSlidebarCtrl.update();
    paletteSlidebarCtrl.update();
    layersSlidebarCtrl.update();
  });

  // 16. CUSTOM STYLUS-HOVER & MOUSE-HOVER TOOLTIP (WORKS ON TABLET PEN HOVER + DESKTOP)
  (() => {
    const tooltipEl = document.createElement('div');
    tooltipEl.id = 'kocknit-tooltip';
    tooltipEl.className = 'kocknit-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tooltipEl);

    const TIP_SELECTOR = [
      'button[title]', 'button[data-tooltip]',
      '.project-badge[title]', '.project-badge[data-tooltip]',
      '.hud-pill[title]', '.hud-pill[data-tooltip]',
      '.palette-trash-zone[title]', '.palette-trash-zone[data-tooltip]',
      '.palette-swatch[title]', '.palette-swatch[data-tooltip]',
      '.pattern-color-swatch[title]', '.pattern-color-swatch[data-tooltip]',
      '.toolbar-drag-handle[title]', '.toolbar-drag-handle[data-tooltip]',
      '.palette-drag-handle[title]', '.palette-drag-handle[data-tooltip]'
    ].join(', ');

    let activeTipTarget = null;
    let tipShowTimer = null;

    function readTooltipText(el) {
      if (!el) return '';
      const nativeTitle = el.getAttribute('title');
      if (nativeTitle && nativeTitle.trim()) {
        el.setAttribute('data-tooltip', nativeTitle.trim());
        el.removeAttribute('title');
      }
      return (el.getAttribute('data-tooltip') || '').trim();
    }

    function positionTooltip(targetEl) {
      if (!targetEl) return;
      const rect = targetEl.getBoundingClientRect();
      const tipW = tooltipEl.offsetWidth || 120;
      const tipH = tooltipEl.offsetHeight || 28;
      const margin = 8;
      const inVerticalHeader = !!targetEl.closest('#app-header.floating-vertical');

      let left;
      let top;

      if (inVerticalHeader) {
        left = rect.right + 10;
        if (left + tipW > window.innerWidth - margin) {
          left = rect.left - tipW - 10;
        }
        top = rect.top + (rect.height - tipH) / 2;
      } else {
        left = rect.left + (rect.width - tipW) / 2;
        top = rect.bottom + 8;
        if (top + tipH > window.innerHeight - margin) {
          top = rect.top - tipH - 8;
        }
      }

      left = Math.max(margin, Math.min(window.innerWidth - tipW - margin, left));
      top = Math.max(margin, Math.min(window.innerHeight - tipH - margin, top));

      tooltipEl.style.left = `${Math.round(left)}px`;
      tooltipEl.style.top = `${Math.round(top)}px`;
    }

    function showTooltipFor(targetEl, immediate = false) {
      const text = readTooltipText(targetEl);
      if (!text) {
        hideTooltip();
        return;
      }
      clearTimeout(tipShowTimer);
      activeTipTarget = targetEl;

      const reveal = () => {
        if (activeTipTarget !== targetEl || !document.body.contains(targetEl)) return;
        const freshText = readTooltipText(targetEl);
        if (!freshText) return;
        tooltipEl.textContent = freshText;
        tooltipEl.classList.add('visible');
        tooltipEl.setAttribute('aria-hidden', 'false');
        positionTooltip(targetEl);
      };

      if (immediate || tooltipEl.classList.contains('visible')) {
        reveal();
      } else {
        tipShowTimer = setTimeout(reveal, 160);
      }
    }

    function hideTooltip() {
      clearTimeout(tipShowTimer);
      tipShowTimer = null;
      activeTipTarget = null;
      tooltipEl.classList.remove('visible');
      tooltipEl.setAttribute('aria-hidden', 'true');
    }

    function handleHoverPointer(e) {
      // Support both tablet stylus hover (pen) and desktop mouse hover; ignore pressed drag or finger touch
      if (e.pointerType !== 'pen' && e.pointerType !== 'mouse') return;
      if (e.buttons !== 0) {
        if (activeTipTarget) hideTooltip();
        return;
      }

      const rawTarget = e.target && e.target.nodeType === 1 ? e.target : null;
      const candidate = rawTarget ? rawTarget.closest(TIP_SELECTOR) : null;

      if (!candidate) {
        if (activeTipTarget) hideTooltip();
        return;
      }

      if (candidate !== activeTipTarget) {
        showTooltipFor(candidate, e.pointerType === 'pen');
      } else if (tooltipEl.classList.contains('visible')) {
        // Refresh text in case target title changed dynamically
        const fresh = readTooltipText(candidate);
        if (fresh && tooltipEl.textContent !== fresh) {
          tooltipEl.textContent = fresh;
          positionTooltip(candidate);
        }
      }
    }

    document.addEventListener('pointerover', handleHoverPointer, { passive: true });
    document.addEventListener('pointermove', handleHoverPointer, { passive: true });
    document.addEventListener('pointerout', (e) => {
      if (!activeTipTarget) return;
      if (!e.relatedTarget || !activeTipTarget.contains(e.relatedTarget)) {
        const nextCandidate = e.relatedTarget && e.relatedTarget.nodeType === 1
          ? e.relatedTarget.closest(TIP_SELECTOR)
          : null;
        if (!nextCandidate) hideTooltip();
      }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', hideTooltip, { passive: true });
    document.addEventListener('pointerdown', hideTooltip, { passive: true });
    document.addEventListener('pointercancel', hideTooltip, { passive: true });
    window.addEventListener('scroll', hideTooltip, { passive: true, capture: true });
    window.addEventListener('blur', hideTooltip);
  })();

  // 18. BACKUPS MODAL (YEDEK), ABOUT MODAL (HAKKINDA), SERVER SYNC & GITHUB UPDATER
  const APP_DEFAULT_VERSION = '1.1.2';
  const GITHUB_UPDATE_REPO = 'kocvolkan38/kocknit';
  const backupsListEl = document.getElementById('backups-list');
  const backupsCountBadge = document.getElementById('backups-count-badge');
  const backupsFilterActiveBtn = document.getElementById('backups-filter-active-btn');
  const backupsFilterAllBtn = document.getElementById('backups-filter-all-btn');
  const backupNowBtn = document.getElementById('backup-now-btn');
  let backupsFilterMode = 'active'; // 'active' | 'all'

  async function renderBackupsModal() {
    if (!backupsListEl || !projectStore) return;
    backupsFilterActiveBtn?.classList.toggle('active', backupsFilterMode === 'active');
    backupsFilterAllBtn?.classList.toggle('active', backupsFilterMode === 'all');

    const filterProjectId = backupsFilterMode === 'active' ? state.currentProjectId : null;
    try {
      const list = await projectStore.listBackups(filterProjectId);
      if (backupsCountBadge) backupsCountBadge.textContent = `${list.length} Yedek`;
      backupsListEl.innerHTML = '';

      if (list.length === 0) {
        backupsListEl.innerHTML = '<div style="color:var(--text-muted);padding:24px;text-align:center;">Henüz kayıtlı yerel yedek bulunmuyor. Aktif projede çalışırken her 15 dakikada bir otomatik yedek alınır veya "Şimdi Yedek Al" ile hemen yedek oluşturabilirsiniz.</div>';
        return;
      }

      list.forEach((bk) => {
        const row = document.createElement('div');
        row.className = 'backup-item-row';

        const dt = new Date(bk.savedAt);
        const dateStr = isNaN(dt.getTime())
          ? ''
          : `${dt.toLocaleDateString('tr-TR')} ${dt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
        const reasonLabel = bk.reason === 'manual' ? 'Manuel' : 'Otomatik (15 dk)';

        row.innerHTML = `
          <canvas class="backup-thumb-canvas" width="44" height="44"></canvas>
          <div class="backup-item-info">
            <div class="backup-item-title" title="${bk.projectName}">${bk.projectName}</div>
            <div class="backup-item-meta">
              <span>${dateStr}</span>
              <span>${bk.cols}x${bk.rows}</span>
              <span class="backup-reason-tag">${reasonLabel}</span>
            </div>
          </div>
          <div class="backup-item-actions">
            <button class="btn-action-sm btn-primary-sm btn-bk-restore" type="button" title="Bu yedeği tuvale geri yükle">Geri Yükle</button>
            <button class="btn-action-sm btn-bk-download" type="button" title="Yedeği .json olarak indir">${iconSvg('download', 'v-icon v-icon-sm')}</button>
            <button class="btn-action-sm btn-bk-delete" type="button" title="Yedeği sil">${iconSvg('trash', 'v-icon v-icon-sm')}</button>
          </div>
        `;

        const thumb = row.querySelector('.backup-thumb-canvas');
        if (thumb && Array.isArray(bk.grid) && bk.grid.length > 0) {
          const tCtx = thumb.getContext('2d');
          const pr = bk.grid.length;
          const pc = bk.grid[0].length || 1;
          const cw = 44 / pc;
          const ch = 44 / pr;
          for (let r = 0; r < pr; r++) {
            for (let c = 0; c < pc; c++) {
              tCtx.fillStyle = bk.grid[r][c] || '#FFFFFF';
              tCtx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
            }
          }
        }

        row.querySelector('.btn-bk-restore')?.addEventListener('click', () => {
          applyLoadedProjectObject({
            id: bk.projectId,
            name: bk.projectName,
            rows: bk.rows,
            cols: bk.cols,
            grid: bk.grid,
            layers: bk.layers,
            palette: bk.palette,
            bgColor: bk.bgColor,
            knitFuzz: bk.knitFuzz,
            updatedAt: bk.savedAt
          }, `🕒 "${bk.projectName}" yedeği tuvale yüklendi (Kalıcı hale getirmek için Kaydet'e basın)`);
          setDirtyState(true);
          backupsModal?.classList.remove('open');
        });

        row.querySelector('.btn-bk-download')?.addEventListener('click', async () => {
          const stamp = isNaN(dt.getTime()) ? Date.now() : dt.toISOString().slice(0, 16).replace(/[:T]/g, '-');
          const fname = `${projectStore.sanitizeFilename(bk.projectName, 'yedek')}_yedek_${stamp}.json`;
          const exportObj = {
            id: bk.projectId,
            name: bk.projectName,
            rows: bk.rows,
            cols: bk.cols,
            grid: bk.grid,
            layers: bk.layers,
            palette: bk.palette,
            bgColor: bk.bgColor,
            knitFuzz: bk.knitFuzz,
            updatedAt: bk.savedAt
          };
          const res = projectStore.saveFileToDevice(fname, 'application/json', JSON.stringify(exportObj, null, 2), false);
          if (res.ok) {
            showToast(res.via === 'android' ? `📥 Yedek kaydedildi: ${res.path}` : `📥 "${fname}" indirildi`);
          }
        });

        row.querySelector('.btn-bk-delete')?.addEventListener('click', async () => {
          await projectStore.deleteBackup(bk.backupId);
          showToast('🗑️ Yedek silindi');
          renderBackupsModal();
        });

        backupsListEl.appendChild(row);
      });
    } catch (err) {
      backupsListEl.innerHTML = '<div style="color:var(--danger);padding:20px;text-align:center;">Yedekler okunamadı</div>';
    }
  }

  backupsMenuBtn?.addEventListener('click', () => {
    backupsFilterMode = state.currentProjectId ? 'active' : 'all';
    backupsModal?.classList.add('open');
    renderBackupsModal();
  });

  backupsFilterActiveBtn?.addEventListener('click', () => {
    backupsFilterMode = 'active';
    renderBackupsModal();
  });

  backupsFilterAllBtn?.addEventListener('click', () => {
    backupsFilterMode = 'all';
    renderBackupsModal();
  });

  backupNowBtn?.addEventListener('click', async () => {
    try {
      const payload = buildCurrentProjectPayload(state.projectName);
      if (!state.currentProjectId) state.currentProjectId = payload.id;
      await projectStore.createBackup(payload, 'manual');
      backupWorkDirty = false;
      showToast('🕒 Güncel yedek alındı (En fazla 3 yedek saklanır)');
      renderBackupsModal();
    } catch {
      showToast('❌ Yedek alınamadı');
    }
  });

  // --- ABOUT MODAL, SERVER SYNC UI & GITHUB RELEASE UPDATER ---
  const aboutVersionBadge = document.getElementById('about-version-badge');
  const aboutPlatformLabel = document.getElementById('about-platform-label');
  const aboutSyncSection = document.getElementById('about-sync-section');
  const aboutSyncBadge = document.getElementById('about-sync-badge');
  const syncEnabledCb = document.getElementById('sync-enabled-cb');
  const syncServerUrlInput = document.getElementById('sync-server-url-input');
  const syncServerFolderInput = document.getElementById('sync-server-folder-input');
  const syncBrowseFolderBtn = document.getElementById('sync-browse-folder-btn');
  const syncFolderBrowser = document.getElementById('sync-folder-browser');
  const syncFolderCurrentPath = document.getElementById('sync-folder-current-path');
  const syncFolderUseBtn = document.getElementById('sync-folder-use-btn');
  const syncFolderList = document.getElementById('sync-folder-list');
  const syncSaveTestBtn = document.getElementById('sync-save-test-btn');
  const syncNowBtn = document.getElementById('sync-now-btn');

  const updateStatusBox = document.getElementById('update-status-box');
  const updateProgressWrap = document.getElementById('update-progress-wrap');
  const updateProgressLabel = document.getElementById('update-progress-label');
  const updateProgressPct = document.getElementById('update-progress-pct');
  const updateProgressFill = document.getElementById('update-progress-fill');
  const checkUpdatesBtn = document.getElementById('check-updates-btn');

  let currentAppVersion = APP_DEFAULT_VERSION;
  try {
    if (typeof window.AndroidBridge !== 'undefined' && typeof window.AndroidBridge.getAppVersion === 'function') {
      const v = String(window.AndroidBridge.getAppVersion() || '').trim();
      if (v) currentAppVersion = v;
    }
  } catch {}

  if (aboutVersionBadge) aboutVersionBadge.textContent = `v${currentAppVersion}`;
  if (aboutPlatformLabel) {
    aboutPlatformLabel.textContent = isOfflineApp
      ? 'Android Uygulaması (APK) — Çevrimdışı + Sunucu Senkronizasyonu'
      : 'Web Sürümü (Sunucu Modu)';
  }
  if (aboutSyncSection && !isOfflineApp) {
    aboutSyncSection.style.display = 'none';
  }

  let prevObservedSyncStatus = 'disabled';
  function updateSyncBadgesUI(status) {
    if (syncStatusPill && syncStatusText) {
      if (!isOfflineApp || status === 'disabled') {
        syncStatusPill.classList.add('hidden');
        syncStatusPill.classList.remove('is-online', 'is-offline');
      } else if (status === 'online') {
        syncStatusPill.classList.remove('hidden', 'is-offline');
        syncStatusPill.classList.add('is-online');
        syncStatusText.textContent = 'Sunucu Çevrimiçi';
        syncStatusPill.title = 'Sunucu çevrimiçi — şimdi eşitlemek için dokunun';
      } else if (status === 'offline') {
        syncStatusPill.classList.remove('hidden', 'is-online');
        syncStatusPill.classList.add('is-offline');
        syncStatusText.textContent = 'Sunucuya erişilemiyor';
        syncStatusPill.title = 'Sunucuya erişilemiyor — tekrar denemek için dokunun';
      } else {
        syncStatusPill.classList.remove('hidden', 'is-online', 'is-offline');
        syncStatusText.textContent = 'Bağlanıyor...';
      }
    }

    if (aboutSyncBadge) {
      aboutSyncBadge.classList.remove('status-muted', 'status-online', 'status-offline');
      if (status === 'online') {
        aboutSyncBadge.classList.add('status-online');
        aboutSyncBadge.textContent = 'Çevrimiçi';
      } else if (status === 'offline') {
        aboutSyncBadge.classList.add('status-offline');
        aboutSyncBadge.textContent = 'Sunucuya erişilemiyor';
      } else if (status === 'checking') {
        aboutSyncBadge.classList.add('status-muted');
        aboutSyncBadge.textContent = 'Kontrol ediliyor...';
      } else {
        aboutSyncBadge.classList.add('status-muted');
        aboutSyncBadge.textContent = 'Kapalı';
      }
    }
  }

  projectStore?.onSyncStatusChange((nextStatus) => {
    const wasOffline = prevObservedSyncStatus === 'offline';
    const wasOnline = prevObservedSyncStatus === 'online';
    prevObservedSyncStatus = nextStatus;
    updateSyncBadgesUI(nextStatus);

    if (nextStatus === 'offline' && wasOnline) {
      showToast('⚠️ Sunucuya erişilemiyor — çevrimdışı devam ediliyor', 3200);
    } else if (nextStatus === 'online' && wasOffline) {
      showToast('🟢 Sunucu tekrar çevrimiçi — projeler eşitleniyor...');
      runLiveSyncAndRefreshCurrent(true);
    }
  });

  async function runLiveSyncAndRefreshCurrent(silent = false) {
    if (!projectStore || !projectStore.isRemoteSyncActive()) return null;
    const res = await projectStore.syncWithServer();
    if (res && res.ok) {
      if (state.currentProjectId && !state.isDirty && Array.isArray(res.pulledIds) && res.pulledIds.includes(state.currentProjectId)) {
        await loadProjectFromServer(state.currentProjectId);
      }
      if (!silent) {
        showToast(`🔄 Eşitlendi (${res.pulled} alındı, ${res.pushed} gönderildi)`);
      }
      if (projectsModal?.classList.contains('open')) {
        loadProjectsList();
      }
    } else if (!silent) {
      showToast('⚠️ Sunucuya erişilemiyor');
    }
    return res;
  }

  syncStatusPill?.addEventListener('click', async () => {
    const cur = projectStore.getSyncStatus().status;
    if (cur === 'offline') {
      showToast('🔄 Sunucu bağlantısı deneniyor...');
      const h = await projectStore.checkServerHealth();
      if (h.ok) {
        await runLiveSyncAndRefreshCurrent(false);
      } else {
        showToast('⚠️ Sunucuya erişilemiyor');
      }
    } else {
      await runLiveSyncAndRefreshCurrent(false);
    }
  });

  // Periodic background health check on APK when server sync is enabled
  if (isOfflineApp && projectStore) {
    setInterval(async () => {
      if (document.hidden || !projectStore.isRemoteSyncActive()) return;
      const cur = projectStore.getSyncStatus().status;
      const h = await projectStore.checkServerHealth();
      if (h.ok && cur === 'offline') {
        await runLiveSyncAndRefreshCurrent(true);
      }
    }, 15000);

    window.addEventListener('online', () => {
      if (projectStore.isRemoteSyncActive()) {
        projectStore.checkServerHealth();
      }
    });
  }

  let browsedServerFolderPath = '';
  async function openServerFolderBrowser(targetPath = '') {
    const url = syncServerUrlInput?.value?.trim() || projectStore.getSyncConfig().serverUrl;
    if (!url) {
      showToast('⚠️ Önce sunucu adresini girin');
      return;
    }
    syncFolderBrowser?.classList.remove('hidden');
    if (syncFolderList) {
      syncFolderList.innerHTML = '<div style="padding:10px;font-size:12px;color:var(--text-muted);">Klasörler yükleniyor...</div>';
    }
    const data = await projectStore.browseServerFolders(url, targetPath);
    if (!data || !data.success) {
      if (syncFolderList) {
        syncFolderList.innerHTML = `<div style="padding:10px;font-size:12px;color:var(--danger);">${data?.error || 'Sunucuya erişilemiyor'}</div>`;
      }
      return;
    }

    browsedServerFolderPath = data.current;
    if (syncFolderCurrentPath) syncFolderCurrentPath.textContent = data.current;
    if (!syncFolderList) return;
    syncFolderList.innerHTML = '';

    if (data.parent) {
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'sync-folder-item';
      upBtn.innerHTML = '<span>⬆️ Üst Klasör (..)</span><span class="sync-folder-count"></span>';
      upBtn.addEventListener('click', () => openServerFolderBrowser(data.parent));
      syncFolderList.appendChild(upBtn);
    }

    if (!data.directories || data.directories.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'padding:10px;font-size:12px;color:var(--text-muted);';
      empty.textContent = `Alt klasör yok (${data.currentJsonCount || 0} proje dosyası)`;
      syncFolderList.appendChild(empty);
    } else {
      data.directories.forEach((d) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'sync-folder-item';
        item.innerHTML = `<span>📁 ${d.name}</span><span class="sync-folder-count">${d.jsonCount} proje</span>`;
        item.addEventListener('click', () => openServerFolderBrowser(d.path));
        syncFolderList.appendChild(item);
      });
    }
  }

  syncBrowseFolderBtn?.addEventListener('click', () => {
    const initialPath = syncServerFolderInput?.value?.trim() || '';
    openServerFolderBrowser(initialPath);
  });

  syncFolderUseBtn?.addEventListener('click', () => {
    if (browsedServerFolderPath && syncServerFolderInput) {
      syncServerFolderInput.value = browsedServerFolderPath;
    }
    if (syncEnabledCb) syncEnabledCb.checked = true;
    syncFolderBrowser?.classList.add('hidden');
  });

  async function saveAndConnectServerSync(forceEnable = true) {
    const rawUrl = (syncServerUrlInput?.value || '').trim();
    const shouldEnable = forceEnable ? true : !!syncEnabledCb?.checked;

    if (!shouldEnable) {
      projectStore.saveSyncConfig({
        enabled: false,
        serverUrl: rawUrl,
        folder: syncServerFolderInput?.value || ''
      });
      updateSyncBadgesUI('disabled');
      showToast('ℹ️ Sunucu senkronizasyonu kapatıldı');
      return;
    }

    if (!rawUrl) {
      if (syncEnabledCb) syncEnabledCb.checked = false;
      showToast('⚠️ Lütfen sunucu adresini girin (ör. http://sunucu-ip-adresiniz:5050)');
      syncServerUrlInput?.focus();
      return;
    }

    if (syncEnabledCb) syncEnabledCb.checked = true;
    const cfg = projectStore.saveSyncConfig({
      enabled: true,
      serverUrl: rawUrl,
      folder: syncServerFolderInput?.value || ''
    });
    if (syncServerUrlInput && cfg.serverUrl) {
      syncServerUrlInput.value = cfg.serverUrl;
    }

    updateSyncBadgesUI('checking');
    const health = await projectStore.checkServerHealth();
    if (health.ok) {
      if (!cfg.folder && health.data?.defaultProjectsDir && syncServerFolderInput) {
        syncServerFolderInput.value = health.data.defaultProjectsDir;
        projectStore.saveSyncConfig({ folder: health.data.defaultProjectsDir });
      }
      updateSyncBadgesUI('online');
      await runLiveSyncAndRefreshCurrent(false);
    } else {
      updateSyncBadgesUI('offline');
      showToast('⚠️ Sunucuya erişilemiyor — adres ve sunucu durumunu kontrol edin');
    }
  }

  syncEnabledCb?.addEventListener('change', () => {
    if (!syncEnabledCb.checked) {
      saveAndConnectServerSync(false);
    } else if ((syncServerUrlInput?.value || '').trim()) {
      saveAndConnectServerSync(true);
    }
  });

  syncSaveTestBtn?.addEventListener('click', () => {
    saveAndConnectServerSync(true);
  });

  syncNowBtn?.addEventListener('click', async () => {
    const rawUrl = (syncServerUrlInput?.value || '').trim();
    if (!rawUrl) {
      showToast('⚠️ Önce sunucu adresini girin');
      return;
    }
    if (syncEnabledCb) syncEnabledCb.checked = true;
    projectStore.saveSyncConfig({
      enabled: true,
      serverUrl: rawUrl,
      folder: syncServerFolderInput?.value || ''
    });
    await runLiveSyncAndRefreshCurrent(false);
  });

  // Single Smart Update Button: "Güncellemeleri Denetle" -> transforms into "Güncelle" if newer release exists
  let pendingUpdateInfo = null; // { version, apkUrl, apkName, isDirectApk }
  let isDownloadingUpdate = false;

  function setUpdateButtonState(mode, versionLabel = '') {
    if (!checkUpdatesBtn) return;
    if (mode === 'ready-to-install') {
      checkUpdatesBtn.disabled = false;
      checkUpdatesBtn.classList.add('btn-primary');
      checkUpdatesBtn.innerHTML = `<span class="inline-icon">${iconSvg('download', 'v-icon v-icon-sm')}</span> Güncelle${versionLabel ? ` (v${versionLabel})` : ''}`;
    } else if (mode === 'checking') {
      checkUpdatesBtn.disabled = true;
      checkUpdatesBtn.classList.remove('btn-primary');
      checkUpdatesBtn.innerHTML = `<span class="inline-icon">${iconSvg('refresh', 'v-icon v-icon-sm')}</span> Denetleniyor...`;
    } else if (mode === 'downloading') {
      checkUpdatesBtn.disabled = true;
      checkUpdatesBtn.classList.add('btn-primary');
      checkUpdatesBtn.innerHTML = `<span class="inline-icon">${iconSvg('download', 'v-icon v-icon-sm')}</span> İndiriliyor...`;
    } else {
      checkUpdatesBtn.disabled = false;
      checkUpdatesBtn.classList.remove('btn-primary');
      checkUpdatesBtn.innerHTML = `<span class="inline-icon">${iconSvg('refresh', 'v-icon v-icon-sm')}</span> Güncellemeleri Denetle`;
    }
  }

  function compareSemver(a, b) {
    const pa = String(a || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length, 3);
    for (let i = 0; i < len; i++) {
      const da = pa[i] || 0;
      const db = pb[i] || 0;
      if (da > db) return 1;
      if (da < db) return -1;
    }
    return 0;
  }

  checkUpdatesBtn?.addEventListener('click', async () => {
    if (isDownloadingUpdate) return;

    // If an update was already found, clicking the transformed "Güncelle" button installs it!
    if (pendingUpdateInfo && pendingUpdateInfo.apkUrl) {
      if (
        pendingUpdateInfo.isDirectApk &&
        typeof window.AndroidBridge !== 'undefined' &&
        typeof window.AndroidBridge.downloadAndInstallUpdate === 'function'
      ) {
        isDownloadingUpdate = true;
        updateProgressWrap?.classList.remove('hidden');
        if (updateProgressLabel) updateProgressLabel.textContent = 'Güncelleme indiriliyor...';
        if (updateProgressPct) updateProgressPct.textContent = '0%';
        if (updateProgressFill) updateProgressFill.style.width = '0%';
        setUpdateButtonState('downloading');
        window.AndroidBridge.downloadAndInstallUpdate(pendingUpdateInfo.apkUrl, pendingUpdateInfo.apkName);
      } else {
        window.open(pendingUpdateInfo.apkUrl, '_blank');
      }
      return;
    }

    pendingUpdateInfo = null;
    updateProgressWrap?.classList.add('hidden');
    setUpdateButtonState('checking');
    if (updateStatusBox) updateStatusBox.textContent = '🔄 Yeni sürüm kontrol ediliyor...';

    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_UPDATE_REPO}/releases/latest`, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (res.status === 404) {
        setUpdateButtonState('check');
        if (updateStatusBox) updateStatusBox.textContent = 'ℹ️ Henüz yayınlanmış yeni sürüm bulunmuyor.';
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rel = await res.json();
      const latestTag = String(rel.tag_name || '').trim();
      const latestVer = latestTag.replace(/^v/i, '');
      const apkAsset = Array.isArray(rel.assets)
        ? rel.assets.find(a => a && typeof a.name === 'string' && a.name.toLowerCase().endsWith('.apk'))
        : null;

      if (compareSemver(latestVer, currentAppVersion) > 0) {
        pendingUpdateInfo = {
          version: latestVer,
          apkUrl: apkAsset ? apkAsset.browser_download_url : (rel.html_url || ''),
          apkName: apkAsset ? apkAsset.name : `KocKnit-${latestVer}.apk`,
          isDirectApk: !!apkAsset
        };
        if (updateStatusBox) {
          updateStatusBox.innerHTML = `✨ <strong>Yeni sürüm mevcut: v${latestVer}</strong> (Mevcut: v${currentAppVersion})`;
        }
        setUpdateButtonState('ready-to-install', latestVer);
      } else {
        setUpdateButtonState('check');
        if (updateStatusBox) {
          updateStatusBox.textContent = `✅ Güncel sürümü kullanıyorsunuz (v${currentAppVersion}).`;
        }
      }
    } catch (err) {
      setUpdateButtonState('check');
      if (updateStatusBox) {
        updateStatusBox.textContent = `❌ Güncelleme kontrol edilemedi: ${err.message || 'Bağlantı hatası'}`;
      }
    }
  });

  // Native Android OTA APK download progress & completion callbacks
  window.kocknitUpdateProgress = (pct, downloadedBytes, totalBytes) => {
    const safePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    updateProgressWrap?.classList.remove('hidden');
    if (updateProgressPct) updateProgressPct.textContent = `${safePct}%`;
    if (updateProgressFill) updateProgressFill.style.width = `${safePct}%`;
    if (updateProgressLabel) {
      if (totalBytes > 0) {
        const dlMb = (downloadedBytes / (1024 * 1024)).toFixed(1);
        const totMb = (totalBytes / (1024 * 1024)).toFixed(1);
        updateProgressLabel.textContent = `İndiriliyor... (${dlMb} / ${totMb} MB)`;
      } else {
        updateProgressLabel.textContent = 'İndiriliyor...';
      }
    }
  };

  window.kocknitUpdateFinished = (success, message) => {
    isDownloadingUpdate = false;
    if (success) {
      if (updateProgressPct) updateProgressPct.textContent = '100%';
      if (updateProgressFill) updateProgressFill.style.width = '100%';
      if (updateProgressLabel) updateProgressLabel.textContent = 'İndirme tamamlandı, kurulum başlatılıyor...';
      if (updateStatusBox) updateStatusBox.textContent = '📦 İndirme tamamlandı, güncelleme kurulumu açılıyor...';
      setUpdateButtonState('ready-to-install', pendingUpdateInfo?.version || '');
    } else {
      setUpdateButtonState(pendingUpdateInfo ? 'ready-to-install' : 'check', pendingUpdateInfo?.version || '');
      if (updateStatusBox) updateStatusBox.textContent = `❌ Güncelleme indirilemedi: ${message || 'Bilinmeyen hata'}`;
      showToast('❌ Güncelleme indirilemedi');
    }
  };

  aboutMenuBtn?.addEventListener('click', () => {
    const cfg = projectStore.getSyncConfig();
    if (syncEnabledCb) syncEnabledCb.checked = !!cfg.enabled;
    if (syncServerUrlInput) syncServerUrlInput.value = cfg.serverUrl || '';
    if (syncServerFolderInput) syncServerFolderInput.value = cfg.folder || '';
    syncFolderBrowser?.classList.add('hidden');
    if (!isDownloadingUpdate) {
      pendingUpdateInfo = null;
      setUpdateButtonState('check');
      updateProgressWrap?.classList.add('hidden');
      if (updateStatusBox) {
        updateStatusBox.textContent = 'Güncellemeleri kontrol etmek için aşağıdaki butona dokunun.';
      }
    }
    updateSyncBadgesUI(projectStore.getSyncStatus().status);
    aboutModal?.classList.add('open');
  });

  // Load most recent project (from server or local IndexedDB in offline Android APK)
  (async () => {
    try {
      if (isOfflineApp && projectStore.isRemoteSyncActive()) {
        updateSyncBadgesUI('checking');
        await projectStore.syncWithServer();
      }
      const data = await projectStore.listProjects();
      if (data && data.success && data.projects.length > 0) {
        await loadProjectFromServer(data.projects[0].id);
      }
    } catch (e) {
      console.warn('Initial project auto-load bypassed:', e);
    }
    canvasEditor.resize();
    renderActivePreview();
  })();
});
