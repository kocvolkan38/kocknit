/**
 * KocKnit - Unified Vector Design App Toolbar Icon Set
 * Minimalist, high-clarity monochrome vector icons (24x24, 1.85px stroke)
 * Automatically adapts to Light & Dark themes via CSS `currentColor`.
 */

(function () {
  const ICONS = {
    // File & Project Actions
    save: '<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 4v5h7V4" fill="currentColor" fill-opacity="0.14"/><rect x="8" y="13" width="8" height="7" rx="0.8"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4.2l2 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" fill="currentColor" fill-opacity="0.12"/>',
    'file-plus': '<path d="M6 3h8l4 4v14H6V3z"/><path d="M14 3v4h4"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2" fill="currentColor" fill-opacity="0.12"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    export: '<path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    download: '<path d="M12 4v11"/><path d="M8 11l4 4 4-4"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    import: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M12 11v6"/><path d="M9 14l3 3 3-3"/>',
    backup: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3.5 2"/>',
    server: '<rect x="3" y="4" width="18" height="6" rx="1.8" fill="currentColor" fill-opacity="0.12"/><rect x="3" y="14" width="18" height="6" rx="1.8" fill="currentColor" fill-opacity="0.12"/><circle cx="7" cy="7" r="0.9" fill="currentColor"/><circle cx="7" cy="17" r="0.9" fill="currentColor"/>',
    'cloud-off': '<path d="M2 2l20 20"/><path d="M18.6 18.6H7a4.5 4.5 0 0 1-.8-8.9A6 6 0 0 1 11 5.2"/><path d="M15.4 6.4A5.5 5.5 0 0 1 20 11.8a3.8 3.8 0 0 1 1 6.2"/>',
    refresh: '<path d="M20 11a8 8 0 1 0 2 5.3"/><path d="M20 4v7h-7"/>',

    // Input Mode (Stylus / Touch)
    stylus: '<path d="M16.5 3.5l4 4L8 20H4v-4L16.5 3.5z" fill="currentColor" fill-opacity="0.14"/><line x1="13.5" y1="6.5" x2="17.5" y2="10.5"/><line x1="4" y1="20" x2="7" y2="17"/>',
    touch: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10"/><path d="M12 9.5a1.5 1.5 0 0 1 3 0V11"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a5.5 5.5 0 0 1-4.7-2.7L4.2 14a1.4 1.4 0 0 1 2.2-1.7L9 14.5" fill="currentColor" fill-opacity="0.12"/>',

    // Drawing Tools (Vector Design App Toolbar)
    pen: '<path d="M17 3a2.83 2.83 0 0 1 4 4L8.5 19.5 3 21l1.5-5.5L17 3z" fill="currentColor" fill-opacity="0.14"/><path d="M15 5l4 4"/>',
    eraser: '<path d="M7 20h13"/><path d="M14.5 4.5l5 5-8.5 8.5H6.5l-2.5-2.5a2 2 0 0 1 0-2.8l8.2-8.2a1.6 1.6 0 0 1 2.3 0z" fill="currentColor" fill-opacity="0.14"/><line x1="9.5" y1="9.5" x2="14.5" y2="14.5"/>',
    bucket: '<path d="M11 4L3.5 11.5a1.5 1.5 0 0 0 0 2.1l5.9 5.9a1.5 1.5 0 0 0 2.1 0L19 12 11 4z" fill="currentColor" fill-opacity="0.14"/><path d="M7 2l4 4"/><path d="M19.5 15.5c1.2 1.6 1.8 2.6 1.8 3.5a1.8 1.8 0 1 1-3.6 0c0-.9.6-1.9 1.8-3.5z" fill="currentColor" fill-opacity="0.35"/>',
    line: '<line x1="6" y1="18" x2="18" y2="6"/><circle cx="5" cy="19" r="2" fill="currentColor" fill-opacity="0.25"/><circle cx="19" cy="5" r="2" fill="currentColor" fill-opacity="0.25"/>',
    rect: '<rect x="4" y="5" width="16" height="14" rx="1.5" fill="currentColor" fill-opacity="0.12"/><circle cx="4" cy="5" r="1.2" fill="currentColor"/><circle cx="20" cy="5" r="1.2" fill="currentColor"/><circle cx="4" cy="19" r="1.2" fill="currentColor"/><circle cx="20" cy="19" r="1.2" fill="currentColor"/>',
    picker: '<path d="M18.5 3.5a2.1 2.1 0 0 1 3 3l-3.2 3.2 1.2 1.2-1.4 1.4-1.2-1.2-7.4 7.4L5 20l1.5-4.5 7.4-7.4-1.2-1.2 1.4-1.4 1.2 1.2 3.2-3.2z" fill="currentColor" fill-opacity="0.14"/><line x1="4" y1="20" x2="6.5" y2="17.5"/>',
    pan: '<path d="M18 11V6a1.5 1.5 0 0 0-3 0v4"/><path d="M15 9V4.5a1.5 1.5 0 0 0-3 0V10"/><path d="M12 9.5V5.5a1.5 1.5 0 0 0-3 0V12"/><path d="M9 12.5l-1.9-1.9a1.5 1.5 0 0 0-2.1 2.1l4.1 5.6A4.5 4.5 0 0 0 12.8 20H15a5 5 0 0 0 5-5v-4a1.5 1.5 0 0 0-2-1.4" fill="currentColor" fill-opacity="0.12"/>',

    // Selection Tools
    'select-rect': '<rect x="4" y="5" width="16" height="14" rx="1.2" stroke-dasharray="3 2.5"/>',
    'select-ellipse': '<ellipse cx="12" cy="12" rx="8.5" ry="6.5" stroke-dasharray="3 2.5"/>',
    'select-lasso': '<path d="M12 4.5c4.7 0 8.5 2.7 8.5 6s-3.8 6-8.5 6-8.5-2.7-8.5-6 3.8-6 8.5-6z" fill="currentColor" fill-opacity="0.10"/><circle cx="8" cy="16.2" r="1.6" fill="currentColor" fill-opacity="0.3"/><path d="M8 17.8c0 1.6-1.2 2.7-3 2.7"/>',

    // History, Clear, Grid
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    trash: '<polyline points="4 6 20 6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 6l1 14a1.5 1.5 0 0 0 1.5 1.4h7A1.5 1.5 0 0 0 17 20l1-14" fill="currentColor" fill-opacity="0.12"/><line x1="10" y1="10.5" x2="10" y2="16.5"/><line x1="14" y1="10.5" x2="14" y2="16.5"/>',
    grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><line x1="9.2" y1="3.5" x2="9.2" y2="20.5"/><line x1="14.8" y1="3.5" x2="14.8" y2="20.5"/><line x1="3.5" y1="9.2" x2="20.5" y2="9.2"/><line x1="3.5" y1="14.8" x2="20.5" y2="14.8"/>',

    // Project Transforms (Rotate & Mirror)
    'rotate-left': '<path d="M3.5 12a8.5 8.5 0 1 0 2.7-6.2L3.5 8.2"/><path d="M3.5 3.5v4.7h4.7"/>',
    'rotate-right': '<path d="M20.5 12a8.5 8.5 0 1 1-2.7-6.2l2.7 2.4"/><path d="M20.5 3.5v4.7h-4.7"/>',
    'flip-h': '<line x1="12" y1="3" x2="12" y2="21" stroke-dasharray="2.5 2.5"/><polygon points="9 6 3 12 9 18 9 6" fill="currentColor" fill-opacity="0.22"/><polygon points="15 6 21 12 15 18 15 6"/>',
    'flip-v': '<line x1="3" y1="12" x2="21" y2="12" stroke-dasharray="2.5 2.5"/><polygon points="6 9 12 3 18 9 6 9" fill="currentColor" fill-opacity="0.22"/><polygon points="6 15 12 21 18 15 6 15"/>',

    // Row Stepper, Target & View
    target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><line x1="12" y1="2.5" x2="12" y2="5.5"/><line x1="12" y1="18.5" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="5.5" y2="12"/><line x1="18.5" y1="12" x2="21.5" y2="12"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    'chevron-up': '<polyline points="6 15 12 9 18 15"/>',
    'chevron-down': '<polyline points="6 9 12 15 18 9"/>',
    'chevron-right': '<polyline points="9 6 15 12 9 18"/>',
    'chevron-left': '<polyline points="15 6 9 12 15 18"/>',
    check: '<polyline points="4.5 12.5 9.5 17.5 19.5 6.5"/>',
    close: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',

    // Dock / Float / Pin / Drag
    float: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><line x1="3.5" y1="9" x2="20.5" y2="9"/><path d="M13 13l4 4m0-4v4h-4"/>',
    'dock-top': '<rect x="3.5" y="4" width="17" height="16" rx="2"/><line x1="3.5" y1="9" x2="20.5" y2="9" fill="currentColor"/><path d="M12 17v-5m-3 2.5L12 12l3 2.5"/>',
    pin: '<path d="M15 4l5 5-2 2-2-.5-3.5 3.5.5 3-1.5 1.5-3.5-3.5L4 19l4-4-3.5-3.5L6 10l3 .5L12.5 7 12 5l3-1z" fill="currentColor" fill-opacity="0.16"/>',

    // Theme
    sun: '<circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity="0.18"/><line x1="12" y1="2.5" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21.5"/><line x1="4.9" y1="4.9" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.1" y2="19.1"/><line x1="2.5" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21.5" y2="12"/><line x1="4.9" y1="19.1" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.1" y2="4.9"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.4 6.4 0 0 0 10.5 10.5z" fill="currentColor" fill-opacity="0.18"/>',

    // Panels, Colors, Layers, Fabric
    swatches: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.4" fill="currentColor" fill-opacity="0.28"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4" fill="currentColor" fill-opacity="0.14"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4" fill="currentColor" fill-opacity="0.14"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17h1.3a2.2 2.2 0 0 0 1.6-3.7 1.8 1.8 0 0 1 1.3-3h1.6a2.7 2.7 0 0 0 2.7-2.7C20.5 6.8 16.7 3.5 12 3.5z" fill="currentColor" fill-opacity="0.12"/><circle cx="7.8" cy="10.5" r="1.1" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1.1" fill="currentColor"/><circle cx="14.5" cy="7.5" r="1.1" fill="currentColor"/>',
    layers: '<polygon points="12 3.5 3.5 8 12 12.5 20.5 8 12 3.5" fill="currentColor" fill-opacity="0.16"/><polyline points="3.5 12.5 12 17 20.5 12.5"/><polyline points="3.5 16.5 12 21 20.5 16.5"/>',
    fabric: '<path d="M5 6l3.5 4L12 6l3.5 4L19 6"/><path d="M5 12l3.5 4L12 12l3.5 4L19 12"/><path d="M5 18l3.5 2.5L12 18l3.5 2.5L19 18"/>',

    // Layer Controls
    eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="currentColor" fill-opacity="0.10"/><circle cx="12" cy="12" r="2.6" fill="currentColor" fill-opacity="0.28"/>',
    'eye-off': '<path d="M3 3l18 18"/><path d="M10.6 10.6a2.5 2.5 0 0 0 3.4 3.4"/><path d="M9.4 6.3A10 10 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-3.1 3.9"/><path d="M6.3 8.1A15.4 15.4 0 0 0 2.5 12s3.5 6 9.5 6a9.8 9.8 0 0 0 3.7-.7"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" fill-opacity="0.16"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    unlock: '<rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" fill-opacity="0.10"/><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7"/>',

    // Selection Action Bar & Misc
    scissors: '<circle cx="6.5" cy="6.5" r="2.5"/><circle cx="6.5" cy="17.5" r="2.5"/><line x1="8.7" y1="8.2" x2="19.5" y2="17.5"/><line x1="8.7" y1="15.8" x2="19.5" y2="6.5"/>',
    transform: '<rect x="6" y="6" width="12" height="12" rx="1" stroke-dasharray="2.5 2"/><rect x="3.5" y="3.5" width="3.5" height="3.5" fill="currentColor"/><rect x="17" y="3.5" width="3.5" height="3.5" fill="currentColor"/><rect x="3.5" y="17" width="3.5" height="3.5" fill="currentColor"/><rect x="17" y="17" width="3.5" height="3.5" fill="currentColor"/>',
    paste: '<rect x="5" y="5" width="14" height="16" rx="2" fill="currentColor" fill-opacity="0.10"/><path d="M9 5V3.8A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8V5H9z" fill="currentColor" fill-opacity="0.22"/><line x1="9" y1="11" x2="15" y2="11"/><line x1="9" y1="15" x2="13" y2="15"/>',
    info: '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.10"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r="0.8" fill="currentColor"/>'
  };

  function svg(name, className = 'v-icon') {
    const body = ICONS[name];
    if (!body) return '';
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function hydrate(root = document) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      if (!name || !ICONS[name]) return;
      const cls = el.getAttribute('data-icon-class') || 'v-icon';
      el.innerHTML = svg(name, cls);
    });
  }

  window.KocKnitIcons = { ICONS, svg, hydrate };
})();
