/**
 * KocKnit - Yarn Color Palette Manager
 * - Fixed user-controlled color order (never auto-sorted by usage)
 * - Tracks activeIndex independently so duplicated colors can be edited separately
 * - Desktop right-click (or macOS Ctrl+Click) & Tablet long-press (380ms) open context menu (Değiştir / Kopyala / Sil)
 * - Drag-to-reorder + Trash dropzone works smoothly alongside context menu on both MacBook and Tablet
 */

class PaletteManager {
  constructor(options = {}) {
    this.palette = Array.isArray(options.initialPalette) && options.initialPalette.length > 0
      ? [...options.initialPalette]
      : [
          '#FFFFFF', // White / Ecru
          '#1D3557', // Nordic Navy
          '#E63946', // Classic Red
          '#F4A261', // Warm Amber / Mustard
          '#2A9D8F', // Forest Teal
          '#457B9D', // Denim Blue
          '#E76F51', // Terracotta
          '#264653', // Deep Petrol
          '#8338EC', // Heather Purple
          '#1A1A1A'  // Charcoal Black
        ];

    this.activeIndex = this.palette.length > 1 ? 1 : 0;
    this.activeColor = this.palette[this.activeIndex] || '#1D3557';
    this.bgColor = options.bgColor || '#FFFFFF';
    this.container = options.container || null;
    this.trashZone = options.trashZone || null;
    this.onColorSelect = options.onColorSelect || (() => {});
    this.onPaletteChange = options.onPaletteChange || (() => {});
    this.onColorRemove = options.onColorRemove || (() => {});
    this.onToast = options.onToast || (() => {});
    this.onRequestAddColor = options.onRequestAddColor || null;
    this.onSwatchContextMenu = options.onSwatchContextMenu || null;
    this.onCloseContextMenu = options.onCloseContextMenu || null;

    // Drag & menu gesture state
    this.isDragging = false;
    this.dragIndex = -1;
    this.dragColor = null;
    this.orderChanged = false;
    this.dragGhost = null;
    this._lastContextMenuAt = 0;

    this.render();
  }

  _normalizeHex(color) {
    return typeof color === 'string' ? color.trim().toUpperCase() : '';
  }

  _findColorIndex(color) {
    const target = this._normalizeHex(color);
    if (!target) return -1;
    return this.palette.findIndex(c => this._normalizeHex(c) === target);
  }

  setActiveIndex(index) {
    if (index < 0 || index >= this.palette.length) return;
    this.activeIndex = index;
    this.activeColor = this.palette[index];
    this.render();
    this.onColorSelect(this.activeColor);
  }

  setActiveColor(color) {
    if (!color) return;
    const existingIdx = this._findColorIndex(color);
    if (existingIdx !== -1) {
      this.setActiveIndex(existingIdx);
      return;
    }
    const norm = this._normalizeHex(color) || color;
    this.palette.push(norm);
    this.activeIndex = this.palette.length - 1;
    this.activeColor = norm;
    this.render();
    this.onPaletteChange([...this.palette]);
    this.onColorSelect(this.activeColor);
  }

  setPalette(newPalette, newBg = '#FFFFFF') {
    if (!Array.isArray(newPalette) || newPalette.length === 0) return;
    this.palette = [...newPalette];
    this.bgColor = newBg || '#FFFFFF';
    const existingIdx = this._findColorIndex(this.activeColor);
    if (existingIdx === -1) {
      this.activeIndex = 0;
    } else {
      this.activeIndex = existingIdx;
    }
    this.activeColor = this.palette[this.activeIndex] || '#FFFFFF';
    this.render();
    this.onColorSelect(this.activeColor);
  }

  addColor(hex) {
    if (!hex) return false;
    const norm = this._normalizeHex(hex);
    if (!norm) return false;
    const existingIdx = this._findColorIndex(norm);
    if (existingIdx !== -1) {
      this.setActiveIndex(existingIdx);
      this.onToast('ℹ️ Bu renk zaten paletinizde mevcut, seçildi');
      return false;
    }
    this.palette.push(norm);
    this.activeIndex = this.palette.length - 1;
    this.activeColor = norm;
    this.render();
    this.onPaletteChange([...this.palette]);
    this.onColorSelect(this.activeColor);
    return true;
  }

  updateColorAt(index, newHex) {
    if (index < 0 || index >= this.palette.length) return false;
    const norm = this._normalizeHex(newHex);
    if (!norm) return false;
    this.palette[index] = norm;
    this.activeIndex = index;
    this.activeColor = norm;
    this.render();
    this.onPaletteChange([...this.palette]);
    this.onColorSelect(this.activeColor);
    return true;
  }

  duplicateColorAt(index) {
    if (index < 0 || index >= this.palette.length) return -1;
    const copy = this.palette[index];
    this.palette.push(copy);
    this.activeIndex = this.palette.length - 1;
    this.activeColor = copy;
    this.render();
    this.onPaletteChange([...this.palette]);
    this.onColorSelect(this.activeColor);
    return this.activeIndex;
  }

  removeColorAt(index) {
    if (index < 0 || index >= this.palette.length) return false;
    if (this.palette.length <= 1) {
      this.onToast('⚠️ Palet tamamen boşaltılamaz, en az 1 renk kalmalıdır');
      return false;
    }
    const [removed] = this.palette.splice(index, 1);
    if (this.activeIndex === index) {
      this.activeIndex = Math.min(index, this.palette.length - 1);
    } else if (this.activeIndex > index) {
      this.activeIndex--;
    }
    this.activeColor = this.palette[this.activeIndex] || this.palette[0];
    this.render();
    this.onColorRemove(removed);
    this.onColorSelect(this.activeColor);
    this.onPaletteChange([...this.palette]);
    this.onToast('🗑️ Renk paletten kaldırıldı');
    return true;
  }

  removeColor(hex) {
    const idx = this._findColorIndex(hex);
    if (idx === -1) return false;
    return this.removeColorAt(idx);
  }

  moveColor(fromIndex, toIndex) {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 || fromIndex >= this.palette.length ||
      toIndex < 0 || toIndex >= this.palette.length
    ) {
      return false;
    }
    const [moved] = this.palette.splice(fromIndex, 1);
    this.palette.splice(toIndex, 0, moved);

    if (this.activeIndex === fromIndex) {
      this.activeIndex = toIndex;
    } else if (fromIndex < this.activeIndex && toIndex >= this.activeIndex) {
      this.activeIndex--;
    } else if (fromIndex > this.activeIndex && toIndex <= this.activeIndex) {
      this.activeIndex++;
    }
    this.activeColor = this.palette[this.activeIndex] || this.activeColor;
    return true;
  }

  _isPointOverTrash(clientX, clientY) {
    if (!this.trashZone) return false;
    const rect = this.trashZone.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    const pad = 14;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  }

  _createGhost(color, clientX, clientY, isTouch = false) {
    this._removeGhost();
    const ghost = document.createElement('div');
    ghost.className = `swatch-drag-ghost${isTouch ? ' touch-ghost' : ''}`;
    ghost.style.backgroundColor = color;
    ghost.style.left = `${clientX}px`;
    ghost.style.top = `${isTouch ? clientY - 18 : clientY}px`;
    document.body.appendChild(ghost);
    this.dragGhost = ghost;
  }

  _removeGhost() {
    if (this.dragGhost && this.dragGhost.parentNode) {
      this.dragGhost.parentNode.removeChild(this.dragGhost);
    }
    this.dragGhost = null;
  }

  _renderSwatchesOnly() {
    if (!this.container) return;
    const swatches = this.container.querySelectorAll('.color-swatch');
    if (swatches.length === this.palette.length) {
      swatches.forEach((btn, idx) => {
        const color = this.palette[idx];
        btn.dataset.index = String(idx);
        btn.dataset.color = color;
        btn.style.backgroundColor = color;
        btn.title = `İplik Rengi: ${color} (Sağ tık / basılı tut: Menü | Sürükle: Sırala)`;
        btn.classList.toggle('selected', idx === this.activeIndex);
        btn.classList.toggle('dragging-placeholder', this.isDragging && idx === this.dragIndex);
      });
    } else {
      this.render();
    }
  }

  _openContextMenuForSwatch(swatch, clientX, clientY) {
    if (typeof this.onSwatchContextMenu !== 'function') return;
    const idx = Number(swatch.dataset.index);
    if (Number.isNaN(idx) || idx < 0 || idx >= this.palette.length) return;
    this._lastContextMenuAt = Date.now();
    this.onSwatchContextMenu(idx, this.palette[idx], swatch.getBoundingClientRect(), clientX, clientY);
  }

  _bindSwatchPointerEvents(swatch) {
    // Desktop Right-Click (and macOS two-finger click)
    swatch.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.isDragging) return;
      // Avoid duplicate open right after touch long-press or Ctrl+click
      if (Date.now() - this._lastContextMenuAt < 350) return;
      this._openContextMenuForSwatch(swatch, e.clientX, e.clientY);
    });

    swatch.addEventListener('pointerdown', (e) => {
      const idx = Number(swatch.dataset.index);
      const color = this.palette[idx];
      if (color === undefined) return;

      // Desktop right-click or macOS Ctrl+Click -> open swatch context menu directly
      if (e.pointerType === 'mouse') {
        if (e.button === 2 || (e.button === 0 && e.ctrlKey)) {
          e.preventDefault();
          e.stopPropagation();
          this._openContextMenuForSwatch(swatch, e.clientX, e.clientY);
          return;
        }
        if (e.button !== 0) return;
      }

      const isTouch = e.pointerType !== 'mouse';
      const startX = e.clientX;
      const startY = e.clientY;
      const pointerId = e.pointerId;
      const downTime = Date.now();
      let lastX = startX;
      let lastY = startY;
      let movedTooFarBeforeHold = false;
      let startedDrag = false;
      let menuOpened = false;
      let capturedPointer = false;

      const startDrag = () => {
        if (startedDrag) return;
        startedDrag = true;
        if (menuOpened) {
          menuOpened = false;
          this.onCloseContextMenu?.();
        }
        this.isDragging = true;
        this.dragIndex = Number(swatch.dataset.index);
        this.dragColor = this.palette[this.dragIndex];
        this.orderChanged = false;

        try {
          swatch.setPointerCapture(pointerId);
          capturedPointer = true;
        } catch {}

        if (navigator.vibrate) {
          try { navigator.vibrate(15); } catch {}
        }

        if (this.trashZone) {
          this.trashZone.classList.add('visible');
          this.trashZone.classList.remove('drag-over');
        }

        this._createGhost(this.dragColor, lastX, lastY, isTouch);
        this._renderSwatchesOnly();
      };

      // Mouse: 200ms hold starts drag; Touch: 380ms hold opens context menu (or drag after 170ms moves)
      const holdTimer = setTimeout(() => {
        if (movedTooFarBeforeHold || startedDrag) return;
        if (!isTouch) {
          startDrag();
        } else {
          menuOpened = true;
          if (navigator.vibrate) {
            try { navigator.vibrate(20); } catch {}
          }
          this._openContextMenuForSwatch(swatch, lastX, lastY);
        }
      }, isTouch ? 380 : 200);

      const onTouchMove = (tev) => {
        if (startedDrag) {
          tev.preventDefault();
        }
      };

      const onPointerMove = (ev) => {
        if (ev.pointerId !== pointerId) return;
        lastX = ev.clientX;
        lastY = ev.clientY;
        const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);

        if (!startedDrag) {
          if (!isTouch) {
            if (dist > 7) {
              clearTimeout(holdTimer);
              startDrag();
            }
          } else {
            if (dist > 12) {
              if (!menuOpened && Date.now() - downTime < 170) {
                // Fast vertical swipe -> let palette scroll naturally
                movedTooFarBeforeHold = true;
                clearTimeout(holdTimer);
              } else {
                // Held >= 170ms or menu was open -> transition smoothly into drag-to-reorder
                clearTimeout(holdTimer);
                startDrag();
              }
            }
          }
          return;
        }

        ev.preventDefault();

        if (this.dragGhost) {
          this.dragGhost.style.left = `${ev.clientX}px`;
          this.dragGhost.style.top = `${isTouch ? ev.clientY - 18 : ev.clientY}px`;
        }

        const overTrash = this._isPointOverTrash(ev.clientX, ev.clientY);
        if (this.trashZone) {
          this.trashZone.classList.toggle('drag-over', overTrash);
        }
        if (this.dragGhost) {
          this.dragGhost.classList.toggle('over-trash', overTrash);
        }

        if (!overTrash) {
          const hit = document.elementFromPoint(ev.clientX, ev.clientY);
          const targetSwatch = hit && hit.closest ? hit.closest('.color-swatch') : null;
          if (targetSwatch && this.container && this.container.contains(targetSwatch)) {
            const targetIdx = Number(targetSwatch.dataset.index);
            if (!Number.isNaN(targetIdx) && targetIdx !== this.dragIndex) {
              if (this.moveColor(this.dragIndex, targetIdx)) {
                this.dragIndex = targetIdx;
                this.orderChanged = true;
                this._renderSwatchesOnly();
              }
            }
          }
        }
      };

      const cleanup = () => {
        clearTimeout(holdTimer);
        if (capturedPointer) {
          try { swatch.releasePointerCapture(pointerId); } catch {}
          capturedPointer = false;
        }
        window.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
      };

      const finishDrag = (ev, cancelled = false) => {
        const dropOverTrash = !cancelled && this._isPointOverTrash(ev.clientX, ev.clientY);
        const dropIdx = this.dragIndex;
        const didReorder = this.orderChanged;

        this.isDragging = false;
        this.dragIndex = -1;
        this.dragColor = null;
        this.orderChanged = false;

        this._removeGhost();
        if (this.trashZone) {
          this.trashZone.classList.remove('visible', 'drag-over');
        }

        if (dropOverTrash) {
          this.removeColorAt(dropIdx);
        } else {
          this.render();
          if (didReorder) {
            this.onPaletteChange([...this.palette]);
          }
        }
      };

      const onPointerUp = (ev) => {
        if (ev.pointerId !== pointerId) return;
        cleanup();
        if (startedDrag) {
          finishDrag(ev, false);
        } else if (menuOpened) {
          // Leave context menu open for user to tap Değiştir / Kopyala / Sil
        } else if (!movedTooFarBeforeHold) {
          const currentIdx = Number(swatch.dataset.index);
          if (!Number.isNaN(currentIdx) && currentIdx >= 0 && currentIdx < this.palette.length) {
            this.setActiveIndex(currentIdx);
          }
        }
      };

      const onPointerCancel = (ev) => {
        if (ev.pointerId !== pointerId) return;
        cleanup();
        if (startedDrag) {
          finishDrag(ev, true);
        }
      };

      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('pointermove', onPointerMove, { passive: false });
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerCancel);
    });
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    this.palette.forEach((color, idx) => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = `color-swatch${idx === this.activeIndex ? ' selected' : ''}${this.isDragging && idx === this.dragIndex ? ' dragging-placeholder' : ''}`;
      swatch.dataset.index = String(idx);
      swatch.dataset.color = color;
      swatch.style.backgroundColor = color;
      swatch.title = `İplik Rengi: ${color} (Sağ tık / basılı tut: Menü | Sürükle: Sırala)`;

      this._bindSwatchPointerEvents(swatch);
      this.container.appendChild(swatch);
    });

    // Add color button (+) always stays at the end
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'add-color-btn';
    addBtn.textContent = '+';
    addBtn.title = 'Yeni İplik Rengi Ekle';

    if (typeof this.onRequestAddColor === 'function') {
      addBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onRequestAddColor(this.activeColor || '#E63946');
      });
      this.container.appendChild(addBtn);
    } else {
      const colorInput = document.createElement('input');
      colorInput.type = 'color';
      colorInput.value = '#FF6B6B';
      colorInput.style.display = 'none';
      colorInput.addEventListener('change', (e) => {
        this.addColor(e.target.value);
      });
      addBtn.addEventListener('click', () => {
        colorInput.click();
      });
      this.container.appendChild(addBtn);
      this.container.appendChild(colorInput);
    }
  }
}

window.PaletteManager = PaletteManager;
