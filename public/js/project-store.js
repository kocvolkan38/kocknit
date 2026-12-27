/**
 * KocKnit - Unified Project Storage, Bidirectional Server Sync & Rolling Local Backup Engine
 * - Online Web Mode: talks directly to the hosting Express `/api/projects`
 * - Android APK Mode: stores all projects locally in IndexedDB AND optionally syncs
 *   bidirectionally with the user's configured KocKnit LAN server + selected folder
 * - Rolling Local Backup Engine: stores up to 3 separate snapshots per active project
 *   in a dedicated IndexedDB `backups` object store (never mixed with real project files)
 */

(function () {
  'use strict';

  const DB_NAME = 'kocknit_offline_db';
  const DB_VERSION = 2;
  const STORE_PROJECTS = 'projects';
  const STORE_BACKUPS = 'backups';
  const MAX_BACKUPS_PER_PROJECT = 3;
  const SYNC_CONFIG_KEY = 'kocknit_sync_config';

  function isOfflineMode() {
    try {
      if (typeof window.AndroidBridge !== 'undefined') return true;
      if (window.location.hostname === 'appassets.androidplatform.net') return true;
      if (window.location.protocol === 'file:') return true;
    } catch {}
    return false;
  }

  function normalizeServerUrl(raw) {
    const trimmed = String(raw || '').trim().replace(/\/+$/, '');
    if (!trimmed) return '';
    if (!/^https?:\/\//i.test(trimmed)) {
      return `http://${trimmed}`;
    }
    return trimmed;
  }

  function loadSyncConfig() {
    const defaults = {
      enabled: false,
      serverUrl: '',
      folder: '',
      githubRepo: 'kocvolkan38/kocknit'
    };
    try {
      const raw = localStorage.getItem(SYNC_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            enabled: !!parsed.enabled,
            serverUrl: typeof parsed.serverUrl === 'string' && parsed.serverUrl.trim()
              ? normalizeServerUrl(parsed.serverUrl)
              : defaults.serverUrl,
            folder: typeof parsed.folder === 'string' ? parsed.folder.trim() : '',
            githubRepo: typeof parsed.githubRepo === 'string' && parsed.githubRepo.trim()
              ? parsed.githubRepo.trim()
              : defaults.githubRepo
          };
        }
      }
    } catch {}
    return defaults;
  }

  let syncConfig = loadSyncConfig();
  let syncStatus = syncConfig.enabled ? 'checking' : 'disabled'; // 'disabled' | 'checking' | 'online' | 'offline'
  let lastSyncError = '';
  const syncStatusListeners = new Set();

  function setSyncStatus(nextStatus, detail = '') {
    const changed = syncStatus !== nextStatus || lastSyncError !== detail;
    syncStatus = nextStatus;
    lastSyncError = detail || '';
    if (changed) {
      syncStatusListeners.forEach((fn) => {
        try { fn(syncStatus, lastSyncError); } catch {}
      });
    }
  }

  function onSyncStatusChange(fn) {
    if (typeof fn === 'function') syncStatusListeners.add(fn);
    return () => syncStatusListeners.delete(fn);
  }

  function getSyncConfig() {
    return { ...syncConfig };
  }

  function getSyncStatus() {
    return { status: syncStatus, detail: lastSyncError };
  }

  function saveSyncConfig(partial) {
    syncConfig = {
      ...syncConfig,
      ...partial,
      serverUrl: partial.serverUrl !== undefined ? normalizeServerUrl(partial.serverUrl) : syncConfig.serverUrl,
      folder: (partial.folder !== undefined ? String(partial.folder) : syncConfig.folder).trim(),
      githubRepo: (partial.githubRepo !== undefined ? String(partial.githubRepo) : syncConfig.githubRepo).trim()
    };
    try {
      localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(syncConfig));
    } catch {}
    if (!syncConfig.enabled) {
      setSyncStatus('disabled', '');
    }
    return getSyncConfig();
  }

  function isRemoteSyncActive() {
    return isOfflineMode() && syncConfig.enabled && !!syncConfig.serverUrl;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const merged = controller ? { ...options, signal: controller.signal } : options;
      return await fetch(url, merged);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function buildRemoteHeaders(extra = {}) {
    return { ...extra };
  }

  function buildRemoteUrl(pathSuffix, baseUrlOverride = null, folderOverride = null) {
    const base = (baseUrlOverride || syncConfig.serverUrl || '').replace(/\/+$/, '');
    const folder = folderOverride !== null ? folderOverride : syncConfig.folder;
    const sep = pathSuffix.includes('?') ? '&' : '?';
    return folder
      ? `${base}${pathSuffix}${sep}folder=${encodeURIComponent(folder)}`
      : `${base}${pathSuffix}`;
  }

  // --- INDEXEDDB (PROJECTS + SEPARATE BACKUPS STORE) ---
  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB kullanılamıyor'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
          const backupStore = db.createObjectStore(STORE_BACKUPS, { keyPath: 'backupId' });
          backupStore.createIndex('projectId', 'projectId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB açılamadı'));
    });
    return dbPromise;
  }

  async function idbGetAll(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(storeName, record) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbDelete(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  // --- NORMALIZATION & IMPORT/EXPORT HELPERS ---
  function sanitizeFilename(name, fallback = 'kocknit_desen') {
    const cleaned = String(name || '')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .replace(/\s+/g, '_')
      .slice(0, 80);
    return cleaned || fallback;
  }

  function recompositeFromLayers(layers, rows, cols, bgColor) {
    const bg = bgColor || '#FFFFFF';
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(bg));
    if (!Array.isArray(layers)) return grid;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let color = bg;
        for (let i = 0; i < layers.length; i++) {
          const l = layers[i];
          if (!l || l.visible === false || !Array.isArray(l.grid)) continue;
          const val = l.grid[r] && l.grid[r][c];
          if (val && val !== 'transparent') color = val;
        }
        grid[r][c] = color;
      }
    }
    return grid;
  }

  function normalizeProjectRecord(raw, fallbackFilename = '') {
    if (!raw || typeof raw !== 'object') {
      throw new Error('Geçersiz proje JSON formatı');
    }

    const hasLayers = Array.isArray(raw.layers) && raw.layers.length > 0 && Array.isArray(raw.layers[0]?.grid);
    const hasGrid = Array.isArray(raw.grid) && raw.grid.length > 0 && Array.isArray(raw.grid[0]);
    if (!hasLayers && !hasGrid) {
      throw new Error('Dosyada geçerli desen verisi (grid/layers) bulunamadı');
    }

    const inferredRows = hasGrid ? raw.grid.length : raw.layers[0].grid.length;
    const inferredCols = hasGrid ? (raw.grid[0]?.length || 32) : (raw.layers[0].grid[0]?.length || 32);
    const rows = Math.max(1, Number(raw.rows) || inferredRows || 32);
    const cols = Math.max(1, Number(raw.cols) || inferredCols || 32);
    const bgColor = (typeof raw.bgColor === 'string' && raw.bgColor.trim()) ? raw.bgColor.trim() : '#FFFFFF';

    const cleanFallbackName = fallbackFilename
      ? fallbackFilename.replace(/\.(kocknit|json)$/i, '').replace(/[_-]+/g, ' ').trim()
      : '';
    const name = (typeof raw.name === 'string' && raw.name.trim())
      ? raw.name.trim()
      : (cleanFallbackName || 'İçe Aktarılan Desen');

    const safeId = (typeof raw.id === 'string' && raw.id.trim())
      ? raw.id.trim().replace(/[^a-zA-Z0-9_-]/g, '')
      : `kocknit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const grid = hasGrid
      ? raw.grid
      : recompositeFromLayers(raw.layers, rows, cols, bgColor);

    const palette = Array.isArray(raw.palette) && raw.palette.length > 0
      ? raw.palette.filter(c => typeof c === 'string' && c.trim())
      : ['#FFFFFF', '#1A1A1A', '#E63946', '#457B9D', '#F4A261', '#2A9D8F'];

    return {
      id: safeId || `kocknit_${Date.now()}`,
      name,
      rows,
      cols,
      grid,
      layers: hasLayers ? raw.layers : null,
      palette,
      bgColor,
      knitFuzz: raw.knitFuzz || 'crisp',
      thumbnail: raw.thumbnail || null,
      updatedAt: raw.updatedAt || new Date().toISOString()
    };
  }

  function parseImportedJsonText(text, fallbackFilename = '') {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('JSON dosyası okunamadı');
    }

    if (Array.isArray(parsed)) {
      return parsed.map((item, idx) => normalizeProjectRecord(item, `${fallbackFilename}_${idx + 1}`));
    }
    if (parsed && Array.isArray(parsed.projects)) {
      return parsed.projects.map((item, idx) => normalizeProjectRecord(item, `${fallbackFilename}_${idx + 1}`));
    }
    if (parsed && parsed.project && typeof parsed.project === 'object') {
      return [normalizeProjectRecord(parsed.project, fallbackFilename)];
    }
    return [normalizeProjectRecord(parsed, fallbackFilename)];
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function saveFileToDevice(filename, mimeType, content, isDataUrl = false) {
    const safeName = filename || 'kocknit_export';

    if (typeof window.AndroidBridge !== 'undefined' && typeof window.AndroidBridge.saveFile === 'function') {
      try {
        let base64 = '';
        if (isDataUrl) {
          const commaIdx = content.indexOf(',');
          base64 = commaIdx !== -1 ? content.slice(commaIdx + 1) : content;
        } else {
          base64 = utf8ToBase64(content);
        }
        const rawRes = window.AndroidBridge.saveFile(safeName, mimeType || 'application/octet-stream', base64);
        let parsed = null;
        try { parsed = JSON.parse(rawRes); } catch {}
        if (parsed && parsed.success) {
          return { ok: true, via: 'android', path: parsed.path || `Download/KocKnit/${safeName}` };
        }
        return { ok: false, via: 'android', error: (parsed && parsed.error) || 'Dosya kaydedilemedi' };
      } catch (err) {
        console.error('AndroidBridge.saveFile error:', err);
        return { ok: false, via: 'android', error: err.message };
      }
    }

    try {
      const link = document.createElement('a');
      link.download = safeName;
      if (isDataUrl) {
        link.href = content;
        link.click();
      } else {
        const blob = new Blob([content], { type: mimeType || 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      return { ok: true, via: 'browser', path: safeName };
    } catch (err) {
      return { ok: false, via: 'browser', error: err.message };
    }
  }

  // --- SERVER HEALTH, FOLDER BROWSER & BIDIRECTIONAL SYNC ---
  async function checkServerHealth(overrideUrl = null) {
    const url = normalizeServerUrl(overrideUrl || syncConfig.serverUrl || '');
    if (!url) {
      setSyncStatus('offline', 'Sunucu adresi boş');
      return { ok: false, error: 'Sunucu adresi boş' };
    }
    try {
      const res = await fetchWithTimeout(`${url}/api/health`, { method: 'GET' }, 4000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !data.success) throw new Error('Geçersiz sunucu yanıtı');
      if (!overrideUrl && syncConfig.enabled) {
        setSyncStatus('online', data.defaultProjectsDir || '');
      }
      return { ok: true, data };
    } catch (err) {
      const msg = 'Sunucuya erişilemiyor';
      if (!overrideUrl && syncConfig.enabled) {
        setSyncStatus('offline', msg);
      }
      return { ok: false, error: msg };
    }
  }

  async function browseServerFolders(serverUrl, targetPath = '') {
    const base = normalizeServerUrl(serverUrl || syncConfig.serverUrl || '');
    if (!base) return { success: false, error: 'Sunucu adresi girilmedi' };
    try {
      const q = targetPath ? `?path=${encodeURIComponent(targetPath)}` : '';
      const res = await fetchWithTimeout(`${base}/api/folders${q}`, { method: 'GET' }, 5000);
      const data = await res.json();
      return data;
    } catch (err) {
      return { success: false, error: 'Sunucuya erişilemiyor' };
    }
  }

  let syncInFlight = null;

  async function syncWithServer() {
    if (!isRemoteSyncActive()) {
      return { ok: false, skipped: true };
    }
    if (syncInFlight) return syncInFlight;

    syncInFlight = (async () => {
      try {
        const listRes = await fetchWithTimeout(
          buildRemoteUrl('/api/projects'),
          { method: 'GET', headers: buildRemoteHeaders() },
          5000
        );
        if (!listRes.ok) throw new Error(`HTTP ${listRes.status}`);
        const listData = await listRes.json();
        if (!listData || !listData.success) throw new Error(listData?.error || 'Liste alınamadı');

        setSyncStatus('online', listData.folder || syncConfig.folder || '');

        const remoteList = listData.projects || [];
        const localList = await idbGetAll(STORE_PROJECTS);

        const remoteMap = new Map(remoteList.map(p => [p.id, p]));
        const localMap = new Map(localList.map(p => [p.id, p]));

        let pulled = 0;
        let pushed = 0;
        const pulledIds = [];

        // 1. Pull new or newer remote projects into local IndexedDB
        for (const remoteMeta of remoteList) {
          const localProj = localMap.get(remoteMeta.id);
          const remoteTime = new Date(remoteMeta.updatedAt || 0).getTime();
          const localTime = localProj ? new Date(localProj.updatedAt || 0).getTime() : 0;

          if (!localProj || (remoteTime > localTime + 500 && !localProj._pendingSync)) {
            try {
              const fullRes = await fetchWithTimeout(
                buildRemoteUrl(`/api/projects/${encodeURIComponent(remoteMeta.id)}`),
                { method: 'GET', headers: buildRemoteHeaders() },
                6000
              );
              const fullData = await fullRes.json();
              if (fullData && fullData.success && fullData.project) {
                const norm = normalizeProjectRecord(fullData.project);
                norm._pendingSync = false;
                await idbPut(STORE_PROJECTS, norm);
                localMap.set(norm.id, norm);
                pulled++;
                pulledIds.push(norm.id);
              }
            } catch {}
          }
        }

        // 2. Push pending or newer local projects to the server
        for (const localProj of localList) {
          const remoteMeta = remoteMap.get(localProj.id);
          const remoteTime = remoteMeta ? new Date(remoteMeta.updatedAt || 0).getTime() : 0;
          const localTime = new Date(localProj.updatedAt || 0).getTime();

          if (!remoteMeta || localProj._pendingSync || localTime > remoteTime + 500) {
            try {
              const cleanPayload = { ...localProj };
              delete cleanPayload._pendingSync;
              const pushRes = await fetchWithTimeout(
                buildRemoteUrl('/api/projects'),
                {
                  method: 'POST',
                  headers: buildRemoteHeaders({ 'Content-Type': 'application/json' }),
                  body: JSON.stringify(cleanPayload)
                },
                8000
              );
              const pushData = await pushRes.json();
              if (pushData && pushData.success) {
                localProj._pendingSync = false;
                await idbPut(STORE_PROJECTS, localProj);
                pushed++;
              }
            } catch {}
          }
        }

        return { ok: true, pulled, pushed, pulledIds };
      } catch (err) {
        setSyncStatus('offline', 'Sunucuya erişilemiyor');
        return { ok: false, offline: true, error: 'Sunucuya erişilemiyor' };
      } finally {
        syncInFlight = null;
      }
    })();

    return syncInFlight;
  }

  // --- PROJECT CRUD (SERVER / OFFLINE / HYBRID SYNC) ---
  async function listProjects() {
    if (!isOfflineMode()) {
      const res = await fetch('/api/projects');
      return await res.json();
    }

    if (isRemoteSyncActive()) {
      await syncWithServer();
    }

    const all = await idbGetAll(STORE_PROJECTS);
    all.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    return {
      success: true,
      projects: all.map(p => ({
        id: p.id,
        name: p.name || 'İsimsiz Desen',
        rows: p.rows || 32,
        cols: p.cols || 32,
        grid: p.grid || null,
        palette: p.palette || null,
        updatedAt: p.updatedAt || new Date().toISOString(),
        thumbnail: p.thumbnail || null,
        pendingSync: !!p._pendingSync
      }))
    };
  }

  async function getProject(id) {
    if (!isOfflineMode()) {
      const res = await fetch(`/api/projects/${encodeURIComponent(id)}`);
      return await res.json();
    }

    let localProj = await idbGet(STORE_PROJECTS, id);

    if (isRemoteSyncActive()) {
      try {
        const res = await fetchWithTimeout(
          buildRemoteUrl(`/api/projects/${encodeURIComponent(id)}`),
          { method: 'GET', headers: buildRemoteHeaders() },
          4500
        );
        if (res.ok) {
          const data = await res.json();
          if (data && data.success && data.project) {
            setSyncStatus('online', syncConfig.folder || '');
            const remoteTime = new Date(data.project.updatedAt || 0).getTime();
            const localTime = localProj ? new Date(localProj.updatedAt || 0).getTime() : 0;
            if (!localProj || (remoteTime >= localTime && !localProj._pendingSync)) {
              const norm = normalizeProjectRecord(data.project);
              norm._pendingSync = false;
              await idbPut(STORE_PROJECTS, norm);
              return { success: true, project: norm };
            }
          }
        }
      } catch {
        setSyncStatus('offline', 'Sunucuya erişilemiyor');
      }
    }

    if (!localProj) {
      return { success: false, error: 'Proje cihazda bulunamadı' };
    }
    return { success: true, project: localProj };
  }

  async function saveProject(payload) {
    const normalized = normalizeProjectRecord(payload);
    normalized.updatedAt = new Date().toISOString();

    if (!isOfflineMode()) {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalized)
      });
      return await res.json();
    }

    // Always save to local IndexedDB first so work is never lost
    if (isRemoteSyncActive()) {
      normalized._pendingSync = true;
    }
    await idbPut(STORE_PROJECTS, normalized);

    let syncedToServer = false;
    if (isRemoteSyncActive()) {
      try {
        const cleanPayload = { ...normalized };
        delete cleanPayload._pendingSync;
        const res = await fetchWithTimeout(
          buildRemoteUrl('/api/projects'),
          {
            method: 'POST',
            headers: buildRemoteHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify(cleanPayload)
          },
          5500
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data && data.success) {
          normalized._pendingSync = false;
          await idbPut(STORE_PROJECTS, normalized);
          syncedToServer = true;
          setSyncStatus('online', data.folder || syncConfig.folder || '');
        }
      } catch {
        setSyncStatus('offline', 'Sunucuya erişilemiyor');
      }
    }

    return { success: true, project: normalized, syncedToServer };
  }

  async function duplicateProject(id) {
    if (!isOfflineMode()) {
      const res = await fetch(`/api/projects/${encodeURIComponent(id)}/duplicate`, { method: 'POST' });
      return await res.json();
    }
    const orig = await idbGet(STORE_PROJECTS, id);
    if (!orig) return { success: false, error: 'Proje bulunamadı' };
    const copy = JSON.parse(JSON.stringify(orig));
    copy.id = `kocknit_${Date.now()}`;
    copy.name = `${orig.name || 'Desen'} (Kopya)`;
    copy.updatedAt = new Date().toISOString();
    return await saveProject(copy);
  }

  async function renameProject(id, newName) {
    if (!isOfflineMode()) {
      const res = await fetch(`/api/projects/${encodeURIComponent(id)}/rename`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName })
      });
      return await res.json();
    }
    const proj = await idbGet(STORE_PROJECTS, id);
    if (!proj) return { success: false, error: 'Proje bulunamadı' };
    proj.name = newName;
    proj.updatedAt = new Date().toISOString();
    return await saveProject(proj);
  }

  async function deleteProject(id) {
    if (!isOfflineMode()) {
      const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
      return await res.json();
    }
    await idbDelete(STORE_PROJECTS, id);
    if (isRemoteSyncActive()) {
      try {
        await fetchWithTimeout(
          buildRemoteUrl(`/api/projects/${encodeURIComponent(id)}`),
          { method: 'DELETE', headers: buildRemoteHeaders() },
          4500
        );
        setSyncStatus('online', syncConfig.folder || '');
      } catch {
        setSyncStatus('offline', 'Sunucuya erişilemiyor');
      }
    }
    return { success: true };
  }

  async function bulkDeleteProjects(ids) {
    if (!isOfflineMode()) {
      const res = await fetch('/api/projects/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids })
      });
      return await res.json();
    }
    let deletedCount = 0;
    for (const id of ids) {
      await idbDelete(STORE_PROJECTS, id);
      deletedCount++;
    }
    if (isRemoteSyncActive() && ids.length > 0) {
      try {
        await fetchWithTimeout(
          buildRemoteUrl('/api/projects/bulk-delete'),
          {
            method: 'POST',
            headers: buildRemoteHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ ids })
          },
          5000
        );
        setSyncStatus('online', syncConfig.folder || '');
      } catch {
        setSyncStatus('offline', 'Sunucuya erişilemiyor');
      }
    }
    return { success: true, deletedCount };
  }

  async function exportProjectById(id, fallbackProject = null) {
    let project = fallbackProject;
    if (!project && id) {
      const res = await getProject(id);
      if (res && res.success && res.project) {
        project = res.project;
      }
    }
    if (!project) {
      return { ok: false, error: 'Proje verisi alınamadı' };
    }
    const clean = { ...project };
    delete clean._pendingSync;
    const filename = `${sanitizeFilename(clean.name, clean.id || 'kocknit_desen')}.json`;
    const jsonText = JSON.stringify(clean, null, 2);
    return saveFileToDevice(filename, 'application/json', jsonText, false);
  }

  // --- ROLLING LOCAL BACKUPS (SEPARATE FROM MAIN PROJECT FILES, MAX 3 PER PROJECT) ---
  async function createBackup(projectPayload, reason = 'auto') {
    const norm = normalizeProjectRecord(projectPayload);
    const nowIso = new Date().toISOString();
    const backupRecord = {
      backupId: `bk_${norm.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      projectId: norm.id,
      projectName: norm.name,
      rows: norm.rows,
      cols: norm.cols,
      grid: norm.grid,
      layers: norm.layers,
      palette: norm.palette,
      bgColor: norm.bgColor,
      knitFuzz: norm.knitFuzz,
      savedAt: nowIso,
      reason: reason || 'auto'
    };

    await idbPut(STORE_BACKUPS, backupRecord);

    // Keep at most MAX_BACKUPS_PER_PROJECT (3) newest backups for this project; prune older ones
    const allBackups = await idbGetAll(STORE_BACKUPS);
    const sameProject = allBackups
      .filter(b => b.projectId === norm.id)
      .sort((a, b) => new Date(b.savedAt || 0) - new Date(a.savedAt || 0));

    if (sameProject.length > MAX_BACKUPS_PER_PROJECT) {
      const toDelete = sameProject.slice(MAX_BACKUPS_PER_PROJECT);
      for (const old of toDelete) {
        await idbDelete(STORE_BACKUPS, old.backupId);
      }
    }

    return backupRecord;
  }

  async function listBackups(projectId = null) {
    const all = await idbGetAll(STORE_BACKUPS);
    const filtered = projectId ? all.filter(b => b.projectId === projectId) : all;
    filtered.sort((a, b) => new Date(b.savedAt || 0) - new Date(a.savedAt || 0));
    return filtered;
  }

  async function getBackup(backupId) {
    return await idbGet(STORE_BACKUPS, backupId);
  }

  async function deleteBackup(backupId) {
    await idbDelete(STORE_BACKUPS, backupId);
    return true;
  }

  window.KocKnitProjectStore = {
    isOfflineMode,
    isRemoteSyncActive,
    getSyncConfig,
    saveSyncConfig,
    getSyncStatus,
    onSyncStatusChange,
    checkServerHealth,
    browseServerFolders,
    syncWithServer,
    listProjects,
    getProject,
    saveProject,
    duplicateProject,
    renameProject,
    deleteProject,
    bulkDeleteProjects,
    parseImportedJsonText,
    normalizeProjectRecord,
    saveFileToDevice,
    exportProjectById,
    sanitizeFilename,
    createBackup,
    listBackups,
    getBackup,
    deleteBackup,
    MAX_BACKUPS_PER_PROJECT
  };
})();
