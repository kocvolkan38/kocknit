/**
 * KocKnit - History Manager (Undo / Redo Stack)
 * Supports full layer stack state preservation and deep cloning
 */

class HistoryManager {
  constructor(maxSteps = 50) {
    this.maxSteps = maxSteps;
    this.undoStack = [];
    this.redoStack = [];
  }

  // Deep clone layers and their 2D grid arrays
  cloneState(layers) {
    if (!Array.isArray(layers)) return [];
    return layers.map(layer => ({
      id: layer.id,
      name: layer.name,
      visible: layer.visible !== false,
      locked: !!layer.locked,
      opacity: layer.opacity !== undefined ? layer.opacity : 1.0,
      grid: layer.grid.map(row => [...row])
    }));
  }

  pushState(layers) {
    this.undoStack.push(this.cloneState(layers));
    if (this.undoStack.length > this.maxSteps) {
      this.undoStack.shift();
    }
    // New action invalidates redo stack
    this.redoStack = [];
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  undo(currentLayers) {
    if (!this.canUndo()) return null;
    this.redoStack.push(this.cloneState(currentLayers));
    return this.undoStack.pop();
  }

  redo(currentLayers) {
    if (!this.canRedo()) return null;
    this.undoStack.push(this.cloneState(currentLayers));
    return this.redoStack.pop();
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
  }
}

window.HistoryManager = HistoryManager;
