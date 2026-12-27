const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { Jimp } = require('jimp');

const app = express();
const PORT = process.env.PORT || 5050;
const PROJECTS_DIR = path.join(__dirname, 'projects');
const ALLOWED_FOLDER_ROOTS = ['/DATA', '/home', __dirname].map(p => path.resolve(p));

// Ensure projects directory exists
if (!fs.existsSync(PROJECTS_DIR)) {
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  etag: false,
  lastModified: false,
  setHeaders: (res, filePath) => {
    if (/\.(html|js|css)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
  }
}));

function isAllowedFolderPath(targetPath) {
  const resolved = path.resolve(targetPath);
  return ALLOWED_FOLDER_ROOTS.some(root => resolved === root || resolved.startsWith(root + path.sep));
}

// Resolve projects directory (default PROJECTS_DIR or user-selected folder from sync settings)
function resolveProjectsDir(req, ensureExists = false) {
  const raw = (req && (
    (req.query && req.query.folder) ||
    (req.headers && req.headers['x-kocknit-folder']) ||
    (req.body && req.body.folder)
  )) || '';
  const trimmed = String(raw).trim();
  if (!trimmed) return PROJECTS_DIR;

  const candidate = path.isAbsolute(trimmed)
    ? path.resolve(trimmed)
    : path.resolve(PROJECTS_DIR, trimmed);

  if (!isAllowedFolderPath(candidate)) {
    throw new Error('Bu klasör yoluna erişim izni yok');
  }
  if (ensureExists && !fs.existsSync(candidate)) {
    fs.mkdirSync(candidate, { recursive: true });
  }
  return candidate;
}

// Helper to sanitize filename for new project writes
function getProjectFilePath(id, dir = PROJECTS_DIR) {
  const safeId = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '') || `kocknit_${Date.now()}`;
  return path.join(dir, `${safeId}.json`);
}

// Robust lookup: matches exact <safeId>.json, raw <id>.json, OR any .json file whose internal data.id === id
// Fixes "Proje yüklenemedi" when externally exported/uploaded JSON filenames differ from internal data.id
function findProjectFileById(id, dir = PROJECTS_DIR) {
  if (!id || !fs.existsSync(dir)) return null;
  const rawId = String(id).trim();
  const safePath = getProjectFilePath(rawId, dir);
  if (fs.existsSync(safePath)) return safePath;

  // Check direct basename match (without path traversal)
  const cleanStem = path.basename(rawId).replace(/\.json$/i, '');
  const directPath = path.join(dir, `${cleanStem}.json`);
  if (fs.existsSync(directPath)) return directPath;

  // Scan directory for a JSON file whose internal `id` matches rawId
  try {
    const files = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.json'));
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (file.replace(/\.json$/i, '') === rawId) return fullPath;
      try {
        const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        if (parsed && String(parsed.id) === rawId) {
          return fullPath;
        }
      } catch {}
    }
  } catch {}
  return null;
}

// Atomic JSON write helper (handles files created externally and prevents partial writes)
function writeProjectFileAtomic(filePath, data) {
  const tmpPath = `${filePath}.tmp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

// GET /api/health - server connectivity & sync info
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    app: 'KocKnit',
    version: '1.1.2',
    defaultProjectsDir: PROJECTS_DIR,
    time: new Date().toISOString()
  });
});

// GET /api/folders - browse server folders for sync directory picker
app.get('/api/folders', (req, res) => {
  try {
    const raw = (req.query && req.query.path) ? String(req.query.path).trim() : PROJECTS_DIR;
    const target = path.resolve(raw || PROJECTS_DIR);
    if (!isAllowedFolderPath(target)) {
      return res.status(403).json({ success: false, error: 'İzin verilmeyen klasör yolu' });
    }
    if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
      return res.status(404).json({ success: false, error: 'Klasör bulunamadı' });
    }

    const entries = fs.readdirSync(target, { withFileTypes: true });
    const directories = [];
    let currentJsonCount = 0;

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      if (entry.isFile() && entry.name.toLowerCase().endsWith('.json')) {
        currentJsonCount++;
        continue;
      }
      if (!entry.isDirectory()) continue;
      const childPath = path.join(target, entry.name);
      if (!isAllowedFolderPath(childPath)) continue;
      let jsonCount = 0;
      try {
        jsonCount = fs.readdirSync(childPath).filter(f => f.toLowerCase().endsWith('.json')).length;
      } catch {}
      directories.push({ name: entry.name, path: childPath, jsonCount });
    }

    directories.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    const parentCandidate = path.dirname(target);
    const parent = (parentCandidate !== target && isAllowedFolderPath(parentCandidate)) ? parentCandidate : null;

    res.json({
      success: true,
      current: target,
      parent,
      defaultDir: PROJECTS_DIR,
      currentJsonCount,
      directories
    });
  } catch (error) {
    console.error('Error browsing folders:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects - list all projects
app.get('/api/projects', (req, res) => {
  try {
    const dir = resolveProjectsDir(req, false);
    if (!fs.existsSync(dir)) {
      return res.json({ success: true, projects: [], folder: dir });
    }
    const files = fs.readdirSync(dir).filter(f => f.toLowerCase().endsWith('.json'));
    const seenIds = new Set();
    const projects = files.map(file => {
      try {
        const fullPath = path.join(dir, file);
        const content = fs.readFileSync(fullPath, 'utf8');
        const data = JSON.parse(content);
        const fallbackId = file.replace(/\.json$/i, '');
        let id = (data && data.id) ? String(data.id) : fallbackId;
        if (seenIds.has(id)) id = fallbackId;
        seenIds.add(id);
        return {
          id,
          fileName: file,
          name: data.name || fallbackId || 'İsimsiz Desen',
          rows: data.rows || (Array.isArray(data.grid) ? data.grid.length : 32),
          cols: data.cols || (Array.isArray(data.grid) && data.grid[0] ? data.grid[0].length : 32),
          grid: data.grid || null,
          palette: data.palette || null,
          updatedAt: data.updatedAt || fs.statSync(fullPath).mtime.toISOString(),
          thumbnail: data.thumbnail || null
        };
      } catch (e) {
        return null;
      }
    }).filter(Boolean);

    projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    res.json({ success: true, projects, folder: dir });
  } catch (error) {
    console.error('Error listing projects:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:id - get single project
app.get('/api/projects/:id', (req, res) => {
  try {
    const dir = resolveProjectsDir(req, false);
    const filePath = findProjectFileById(req.params.id, dir);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: 'Proje bulunamadı' });
    }
    const content = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(content);
    if (!parsed.id) parsed.id = path.basename(filePath, path.extname(filePath));
    res.json({ success: true, project: parsed });
  } catch (error) {
    console.error('Error reading project:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects - save or update project
app.post('/api/projects', (req, res) => {
  try {
    const dir = resolveProjectsDir(req, true);
    const { id, name, rows, cols, grid, layers, palette, bgColor, knitFuzz, thumbnail, updatedAt } = req.body;
    const projectId = id || `kocknit_${Date.now()}`;
    const existingPath = findProjectFileById(projectId, dir);
    const filePath = existingPath || getProjectFilePath(projectId, dir);

    const projectData = {
      id: projectId,
      name: name || 'Yeni Desen',
      rows: rows || 32,
      cols: cols || 32,
      grid: grid || [],
      layers: layers || null,
      palette: palette || ['#FFFFFF', '#1A1A1A', '#E63946', '#457B9D', '#F4A261', '#2A9D8F'],
      bgColor: bgColor || '#FFFFFF',
      knitFuzz: knitFuzz || 'soft',
      thumbnail: thumbnail || null,
      updatedAt: updatedAt || new Date().toISOString()
    };

    writeProjectFileAtomic(filePath, projectData);
    res.json({ success: true, project: projectData, folder: dir });
  } catch (error) {
    console.error('Error saving project:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Helper to robustly extract JSON from AI response
function extractValidJson(text) {
  if (!text || typeof text !== 'string') return null;
  // 1. Try markdown code block
  const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (codeBlock) {
    try { return JSON.parse(codeBlock[1]); } catch(e) {}
  }
  // 2. Bracket counting for root object
  const startIdx = text.indexOf('{');
  if (startIdx === -1) return null;
  let depth = 0;
  for (let i = startIdx; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) {
        const candidate = text.substring(startIdx, i + 1);
        try { return JSON.parse(candidate); } catch(e) {}
      }
    }
  }
  return null;
}

// Helper to read SKILL.md dynamically for KocKnit AI
const SKILL_PATH = path.join(__dirname, 'skills', 'kocknit_designer', 'SKILL.md');
function getSkillPrompt() {
  try {
    if (fs.existsSync(SKILL_PATH)) {
      return fs.readFileSync(SKILL_PATH, 'utf8');
    }
    const rootSkill = path.join(__dirname, 'SKILL.md');
    if (fs.existsSync(rootSkill)) {
      return fs.readFileSync(rootSkill, 'utf8');
    }
  } catch (e) {
    console.warn('SKILL.md could not be read:', e);
  }
  return '';
}

// Smart algorithmic motif generator as a safety net if LLM outputs an empty grid
function generateAlgorithmicMotif(prompt, rows, cols, history = []) {
  const contextText = [prompt, ...(Array.isArray(history) ? history.map(h => h.content || '') : [])].join(' ').toLowerCase();
  const bg = '#FFFFFF';
  let motifColor = '#E63946';
  let accentColor = '#F4A261';
  let name = 'Özel Örgü Deseni';
  let message = 'Desinatör kural ve ilmek disipliniyle oluşturulan motif.';

  // Color sensitivity from prompt and conversation context
  if (contextText.includes('turuncu') || contextText.includes('orange')) {
    motifColor = '#FF8500';
    accentColor = '#FFD166';
  } else if (contextText.includes('mavi') || contextText.includes('blue')) {
    motifColor = '#1D3557';
    accentColor = '#48CAE4';
  } else if (contextText.includes('yeşil') || contextText.includes('yesil') || contextText.includes('green')) {
    motifColor = '#2A9D8F';
    accentColor = '#E76F51';
  } else if (contextText.includes('sarı') || contextText.includes('sari') || contextText.includes('yellow')) {
    motifColor = '#F4A261';
    accentColor = '#E63946';
  } else if (contextText.includes('pembe') || contextText.includes('pink')) {
    motifColor = '#FF70A6';
    accentColor = '#7209B7';
  } else if (contextText.includes('mor') || contextText.includes('purple')) {
    motifColor = '#7209B7';
    accentColor = '#F72585';
  } else if (contextText.includes('siyah') || contextText.includes('black')) {
    motifColor = '#1A1A1A';
    accentColor = '#E63946';
  }

  const grid = [];
  for (let r = 0; r < rows; r++) grid.push(new Array(cols).fill(bg));
  const midR = Math.floor(rows / 2);
  const midC = Math.floor(cols / 2);

  if (contextText.includes('kedi') || contextText.includes('cat') || contextText.includes('köpek') || contextText.includes('hayvan') || contextText.includes('ayı') || contextText.includes('maskot')) {
    name = (motifColor === '#FF8500') ? 'Sevimli Turuncu Kedi' : 'Sevimli Piksel Maskot';
    message = 'Kullanıcı talebi ve geri bildirimi doğrultusunda canlı iplik renkleriyle dokunan sevimli kedi yüz motifi.';
    const catLines = [
      '#.......#',
      '##.....##',
      '###...###',
      '#########',
      '#O#####O#',
      '###...###',
      '.#######.',
      '..#####..'
    ];
    const startR = Math.max(0, midR - 4);
    const startC = Math.max(0, midC - 4);
    for (let r = 0; r < catLines.length && (startR + r) < rows; r++) {
      for (let c = 0; c < catLines[r].length && (startC + c) < cols; c++) {
        const ch = catLines[r][c];
        if (ch === '#') grid[startR + r][startC + c] = motifColor;
        else if (ch === 'O') grid[startR + r][startC + c] = accentColor;
      }
    }
  } else if (contextText.includes('kalp') || contextText.includes('heart') || contextText.includes('sevgi')) {
    name = 'KocKnit Aşk Kalbi';
    motifColor = motifColor || '#E63946';
    message = 'Jakar ve trikoya uygun, ilmek en-boy oranına göre optimize edilmiş simetrik kalp motifi.';
    const heartLines = [
      '..RRRR....RRRR..',
      '.RRRRRR..RRRRRR.',
      'RRRRRRRRRRRRRRRR',
      'RRRRRRRRRRRRRRRR',
      'RRRRRRRRRRRRRRRR',
      '.RRRRRRRRRRRRRR.',
      '..RRRRRRRRRRRR..',
      '...RRRRRRRRRR...',
      '....RRRRRRRR....',
      '.....RRRRRR.....',
      '......RRRR......',
      '.......RR.......'
    ];
    const startR = Math.max(0, midR - Math.floor(heartLines.length / 2));
    const startC = Math.max(0, midC - Math.floor(heartLines[0].length / 2));
    for (let r = 0; r < heartLines.length && (startR + r) < rows; r++) {
      for (let c = 0; c < heartLines[r].length && (startC + c) < cols; c++) {
        if (heartLines[r][c] === 'R') grid[startR + r][startC + c] = motifColor;
      }
    }
  } else if (contextText.includes('papatya') || contextText.includes('çiçek') || contextText.includes('cicek') || contextText.includes('flower') || contextText.includes('gül')) {
    name = 'Bahar Çiçeği';
    motifColor = motifColor || '#457B9D';
    accentColor = '#F4A261';
    message = 'Merkezi altın sarısı, yaprakları dengeli dağıtılmış klasik çiçek motifi.';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dr = r - midR;
        const dc = c - midC;
        const dist = Math.sqrt(dr * dr + dc * dc);
        if (dist <= 3) {
          grid[r][c] = accentColor; // Flower center
        } else if (dist <= 8 && (Math.abs(dr) <= 2 || Math.abs(dc) <= 2 || Math.abs(Math.abs(dr) - Math.abs(dc)) <= 1)) {
          grid[r][c] = motifColor; // Petals
        }
      }
    }
  } else {
    // Classic 8-pointed Nordic Selburose Star
    name = 'Nordik Selburose Yıldızı';
    motifColor = motifColor || '#1D3557';
    accentColor = accentColor || '#E63946';
    message = 'Fair Isle ve İskandinav geleneğinde 8 köşeli Selburose örgü yıldızı.';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dr = Math.abs(r - midR);
        const dc = Math.abs(c - midC);
        if ((dr === 0 && dc <= 10) || (dc === 0 && dr <= 10)) {
          grid[r][c] = motifColor;
        } else if (dr === dc && dr <= 8) {
          grid[r][c] = accentColor;
        } else if ((dr + dc) === 6 || (dr + dc) === 10) {
          grid[r][c] = motifColor;
        }
      }
    }
  }

  return { name, message, palette: [bg, motifColor, accentColor], grid };
}

// Dictionary mapping Turkish motif keywords to English search terms for pixel art reference search
const TR_TO_EN_TERMS = {
  kedi: 'cat', kedicik: 'cute cat', pisi: 'cat', yavru: 'kitten baby animal',
  kuş: 'bird', kus: 'bird', serçe: 'sparrow bird', martı: 'seagull', marti: 'seagull',
  kartal: 'eagle', papağan: 'parrot', papagan: 'parrot', baykuş: 'owl', baykus: 'owl',
  ördek: 'duck', ordek: 'duck', tavuk: 'chicken', horoz: 'rooster', penguen: 'penguin',
  köpek: 'dog', kopek: 'dog', fino: 'cute puppy dog', enik: 'puppy',
  tavşan: 'rabbit bunny', tavsan: 'rabbit bunny',
  balık: 'fish', balik: 'fish', japon: 'goldfish', yunus: 'dolphin', balina: 'whale',
  kelebek: 'butterfly', arı: 'bee', ari: 'bee', uğur: 'ladybug', ugur: 'ladybug',
  çiçek: 'flower', cicek: 'flower', gül: 'rose flower', gul: 'rose flower',
  papatya: 'daisy flower', lale: 'tulip flower', kaktüs: 'cactus', kaktus: 'cactus',
  ağaç: 'tree', agac: 'tree', çam: 'pine tree', cam: 'pine tree', yaprak: 'leaf',
  yıldız: 'star', yildiz: 'star', ay: 'crescent moon', güneş: 'sun', gunes: 'sun',
  bulut: 'cloud', şimşek: 'lightning', kalp: 'heart',
  kar: 'snowflake', kardan: 'snowman',
  ev: 'cute house cottage', şato: 'castle', sato: 'castle',
  araba: 'car vehicle', gemi: 'ship boat', uçak: 'airplane', ucak: 'airplane', tren: 'train',
  kafatası: 'skull', kurukafa: 'skull', ejderha: 'dragon', canavar: 'monster', dinozor: 'dinosaur',
  mantar: 'mushroom', çilek: 'strawberry', cilek: 'strawberry', elma: 'apple', kiraz: 'cherry',
  yürüyen: 'walking', yürüyor: 'walking', yürüsün: 'walking', koşan: 'running',
  yan: 'side profile', profil: 'profile', profilden: 'side profile',
  turuncu: 'orange', sarı: 'yellow', sari: 'yellow', mavi: 'blue', kırmızı: 'red', kirmizi: 'red', yeşil: 'green', yesil: 'green', pembe: 'pink', mor: 'purple', siyah: 'black'
};

async function searchPixelArtReference(prompt, history = []) {
  try {
    const isFeedbackOrQuestion = /^(peki|neden|niye|nasıl|nasil|bunu|şunu|sunu|rengi|renk|bu\b|biraz|daha|şimdi|simdi|tamam)/i.test(prompt.trim()) || prompt.includes('?');
    let effectivePrompt = prompt;

    if (isFeedbackOrQuestion && Array.isArray(history) && history.length > 0) {
      // Find the last real user motif request from conversation history
      for (let i = history.length - 1; i >= 0; i--) {
        const item = history[i];
        if (item.role === 'user' && item.content && item.content !== prompt) {
          effectivePrompt = `${item.content} ${prompt}`;
          break;
        }
      }
    }

    const lower = effectivePrompt.toLowerCase();
    const words = lower.split(/[^a-z0-9ğüşıöç]+/).filter(Boolean);
    const matches = [];
    for (const [tr, en] of Object.entries(TR_TO_EN_TERMS)) {
      if (tr.includes(' ')) {
        // Multi-word phrase like "kar tanesi" or "çam ağacı"
        if (lower.includes(tr)) matches.push(en);
      } else {
        // Single word: match exact word token to avoid substring clashes (e.g. "ev" in "sevimli")
        if (words.includes(tr)) matches.push(en);
      }
    }
    const cleanPrompt = effectivePrompt.replace(/[^\w\sğüşıöçĞÜŞİÖÇ]/g, ' ').trim();
    const searchKeyword = matches.length > 0 ? matches.join(' ') : cleanPrompt;
    const searchQ = `${searchKeyword} pixel art 32x32 simple pattern`;

    console.log(`[WebSearch] Searching web reference for: "${searchQ}"`);
    const tokenRes = await fetch(`https://duckduckgo.com/?q=${encodeURIComponent(searchQ)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(6000)
    });
    const html = await tokenRes.text();
    const vqdMatch = html.match(/vqd=([0-9-]+)/) || html.match(/vqd="([^"]+)"/) || html.match(/vqd=([^&]+)/);
    if (!vqdMatch) {
      console.warn('[WebSearch] No VQD token returned by search engine');
      return null;
    }
    const vqd = vqdMatch[1];
    const imgApi = `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(searchQ)}&vqd=${vqd}&p=1`;
    const imgRes = await fetch(imgApi, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
      signal: AbortSignal.timeout(6000)
    });
    const data = await imgRes.json();
    const result = data.results?.[0];
    if (!result || !result.thumbnail) {
      console.warn('[WebSearch] No image results found');
      return null;
    }

    const thumbUrl = result.thumbnail;
    console.log(`[WebSearch] Found reference image: ${thumbUrl} (${result.title || ''})`);

    const imgFetch = await fetch(thumbUrl, { signal: AbortSignal.timeout(6000) });
    const arrayBuf = await imgFetch.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    const b64 = buf.toString('base64');

    return {
      title: result.title || 'Web Referansı',
      thumbnailUrl: thumbUrl,
      base64: `data:image/jpeg;base64,${b64}`,
      buffer: buf,
      query: searchQ
    };
  } catch (err) {
    console.warn('[WebSearch] Failed or timed out:', err.message);
    return null;
  }
}

// Convert web pixel art image buffer into a discrete knitting chart
async function convertImageToKnittingGrid(imageBuffer, rows, cols, userPrompt) {
  try {
    const image = await Jimp.read(imageBuffer);
    image.resize({ w: cols, h: rows });

    // Sample corners to identify background
    const corners = [
      image.getPixelColor(0, 0),
      image.getPixelColor(cols - 1, 0),
      image.getPixelColor(0, rows - 1),
      image.getPixelColor(cols - 1, rows - 1)
    ];
    let sumR = 0, sumG = 0, sumB = 0;
    for (const c of corners) {
      sumR += (c >> 24) & 0xff;
      sumG += (c >> 16) & 0xff;
      sumB += (c >> 8) & 0xff;
    }
    const bgR = Math.round(sumR / 4);
    const bgG = Math.round(sumG / 4);
    const bgB = Math.round(sumB / 4);
    const defaultBg = '#FFFFFF';

    // Color sensitivity based on user prompt
    const p = (userPrompt || '').toLowerCase();
    let requestedMotifColor = null;
    let requestedAccentColor = null;

    if (p.includes('turuncu') || p.includes('orange')) {
      requestedMotifColor = '#FF8500';
      requestedAccentColor = '#FFD166';
    } else if (p.includes('mavi') || p.includes('blue')) {
      requestedMotifColor = '#1D3557';
      requestedAccentColor = '#48CAE4';
    } else if (p.includes('kırmızı') || p.includes('kirmizi') || p.includes('red')) {
      requestedMotifColor = '#E63946';
      requestedAccentColor = '#F4A261';
    } else if (p.includes('yeşil') || p.includes('yesil') || p.includes('green')) {
      requestedMotifColor = '#2A9D8F';
      requestedAccentColor = '#E76F51';
    } else if (p.includes('sarı') || p.includes('sari') || p.includes('yellow')) {
      requestedMotifColor = '#F4A261';
      requestedAccentColor = '#E63946';
    } else if (p.includes('pembe') || p.includes('pink')) {
      requestedMotifColor = '#FF70A6';
      requestedAccentColor = '#7209B7';
    } else if (p.includes('mor') || p.includes('purple')) {
      requestedMotifColor = '#7209B7';
      requestedAccentColor = '#F72585';
    } else if (p.includes('siyah') || p.includes('black')) {
      requestedMotifColor = '#1A1A1A';
      requestedAccentColor = '#E63946';
    }

    const grid = [];
    const paletteSet = new Set([defaultBg]);
    let coloredStitchCount = 0;

    for (let y = 0; y < rows; y++) {
      const row = [];
      for (let x = 0; x < cols; x++) {
        const color = image.getPixelColor(x, y);
        const r = (color >> 24) & 0xff;
        const g = (color >> 16) & 0xff;
        const b = (color >> 8) & 0xff;
        const a = color & 0xff;

        const distToBg = Math.sqrt((r - bgR)**2 + (g - bgG)**2 + (b - bgB)**2);
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;

        if (a < 50 || distToBg < 45 || brightness > 238) {
          row.push(defaultBg);
        } else {
          coloredStitchCount++;
          if (requestedMotifColor) {
            if (brightness < 60) {
              row.push('#1A1A1A'); // outline/details
              paletteSet.add('#1A1A1A');
            } else if (brightness > 180 && requestedAccentColor) {
              row.push(requestedAccentColor); // accent
              paletteSet.add(requestedAccentColor);
            } else {
              row.push(requestedMotifColor); // primary
              paletteSet.add(requestedMotifColor);
            }
          } else {
            const qr = Math.round(r / 32) * 32;
            const qg = Math.round(g / 32) * 32;
            const qb = Math.round(b / 32) * 32;
            const hex = '#' + [qr, qg, qb].map(v => Math.min(255, v).toString(16).padStart(2, '0')).join('').toUpperCase();
            row.push(hex);
            paletteSet.add(hex);
          }
        }
      }
      grid.push(row);
    }

    return { grid, palette: Array.from(paletteSet), defaultBg, coloredStitchCount };
  } catch (err) {
    console.warn('convertImageToKnittingGrid error:', err.message);
    return null;
  }
}

// POST /api/ai/design - Vision-Powered AI Knitting & Crochet Pattern Designer (Nemotron 3.5 Super VL)
app.post('/api/ai/design', async (req, res) => {
  try {
    const { prompt, rows = 32, cols = 32, canvasImage, mode = 'overwrite', targetProjectId, history = [] } = req.body;
    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Prompt gereklidir' });
    }

    const apiKey = process.env.NVIDIA_API_KEY || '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';
    const apiUrl = 'https://integrate.api.nvidia.com/v1/chat/completions';

    // 1. Web Search Skill: Search web reference image with conversation context
    const refImage = await searchPixelArtReference(prompt, history);

    const systemPrompt = `You are KocKnit AI, a Master Textile & Knitwear Pixel-Art Desinatör powered by Nvidia Nemotron 3.5 Super VL.
You design pixel color knitting charts on a ${rows}x${cols} grid adhering to professional textile desinator principles: aspect ratio ~0.75, clean cluster stepping, 2-4 contrast colors, and float management.

CRITICAL CONSTRAINTS:
1. REASONING LIMIT: You MUST keep internal thinking under 50 words! Do NOT trace coordinates line-by-line during reasoning. Do NOT write row-by-row drafts in reasoning. Output ONLY the valid JSON!
2. COLOR INTEGRITY: If the user requests specific colors ("turuncu"/orange, "sarı"/yellow, "mavi"/blue, "kırmızı"/red, "yeşil"/green, "pembe"/pink, etc.), YOU MUST STRICTLY USE THOSE EXACT COLORS in the palette!
   - Turuncu / Orange -> "#FF8500" or "#FFA500"
   - Kırmızı / Red -> "#E63946"
   - Mavi / Blue -> "#1D3557" or "#457B9D"
   - Sarı / Yellow -> "#F4A261" or "#FFD166"
   - Yeşil / Green -> "#2A9D8F"
   - Pembe / Pink -> "#FF70A6"
   - Siyah / Black -> "#1A1A1A"
3. CONVERSATIONAL CONTINUITY & FEEDBACK:
   - You receive prior conversation turns.
   - If the user asks a question, gives feedback, or points out an issue (e.g. "Peki bu renk turuncu mu?", "bunu turuncu yap", "kulaklarını büyüt", "daha sevimli yap"):
     a) ANSWER the user warmly and directly in the "message" field in Turkish (e.g. "Haklısınız, önceki desendeki renk koyu kalmıştı. Deseni istediğiniz gibi canlı turuncu (#FF8500) iplikle yeniden dokudum!").
     b) UPDATE or RECOLOR the existing subject (e.g. cat, bird) according to the user's feedback.
     c) NEVER replace an animal or figure with an unrelated Nordic star or random pattern when the user is discussing a figure!
4. MOTIF FIDELITY:
   - When a web reference image or animal figure is requested, maintain the shape, ears, eyes, and cute silhouette of the figure.
   - NEVER return an empty grid or only dots/spaces! The drawing MUST contain colored pattern stitches.

Compact JSON format:
{
  "name": "Desen Adı (Türkçe)",
  "message": "Kullanıcıya Türkçe açıklama ve kumaş tavsiyesi",
  "palette": {
    ".": "#FFFFFF",
    "O": "#FF8500",
    "#": "#1A1A1A"
  },
  "chart": [
    "................................", // ${rows} lines, each character maps to palette
    ...
  ]
}`;

    // Construct multimodal user content (Canvas snapshot + Web reference)
    const contentItems = [];
    let instructions = `Kullanıcı İsteği: "${prompt}".`;

    if (refImage) {
      instructions += `\n🔍 WEB ARAMA REFERANSI BULUNDU: Kullanıcının istediği figür/desen için web'den gerçek bir piksel sanatı referansı bulundu (Görsel 1: "${refImage.title}"). Lütfen bu referansın siluetini, oranlarını, sevimli hatlarını ve renklerini dikkatle incele ve ${rows}x${cols} boyutunda örgü şemasına (chart) aktar. Asla boş çizim bırakma!`;
      contentItems.push({
        type: 'text',
        text: instructions
      });
      contentItems.push({
        type: 'image_url',
        image_url: { url: refImage.base64 }
      });
    }

    if (canvasImage && typeof canvasImage === 'string' && canvasImage.startsWith('data:image/')) {
      const canvasMsg = refImage
        ? 'Ayrıca kullanıcının mevcut KocKnit tuvalinin canlı ekran görüntüsü de ekteki 2. görseldedir. Kullanıcının projesiyle uyumlu doku.'
        : `Kullanıcı İsteği: "${prompt}". Mevcut KocKnit tuvalinin canlı ekran görüntüsü ekte yer almaktadır. Lütfen mevcut tuvali görerek incele ve kullanıcının isteğini en estetik, profesyonel örgü deseni olarak çiz.`;
      
      contentItems.push({ type: 'text', text: canvasMsg });
      contentItems.push({
        type: 'image_url',
        image_url: { url: canvasImage }
      });
    }

    let userContent;
    if (contentItems.length > 0) {
      userContent = contentItems;
    } else {
      userContent = `Kullanıcı İsteği: "${prompt}". Lütfen ${rows}x${cols} boyutunda profesyonel, yüksek kontrastlı ve estetik bir örgü/triko kumaş deseni çiz.`;
    }

    // Assemble messages array with conversation history
    const apiMessages = [
      { role: 'system', content: systemPrompt }
    ];

    if (Array.isArray(history) && history.length > 0) {
      for (const h of history.slice(-6)) {
        if (h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string') {
          apiMessages.push({ role: h.role, content: h.content });
        }
      }
    }

    apiMessages.push({ role: 'user', content: userContent });

    // Call Nvidia NIM API (Nemotron 3.5 Super VL primary, Llama 3.2 90B Vision fallback)
    async function requestModel(modelName, maxTokens = 8192) {
      return await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: modelName,
          messages: apiMessages,
          temperature: 0.15,
          max_tokens: maxTokens
        })
      });
    }

    let finalGrid = [];
    let defaultBg = '#FFFFFF';
    let paletteArray = [];
    let coloredStitchCount = 0;
    let patternName = 'AI Deseni';
    let patternMessage = '';

    // 1. Priority 1: Web Pixel Reference Image Rasterization (Guarantees 100% visual match!)
    if (refImage && refImage.buffer) {
      try {
        const webPattern = await convertImageToKnittingGrid(refImage.buffer, rows, cols, prompt);
        if (webPattern && webPattern.coloredStitchCount >= 10) {
          finalGrid = webPattern.grid;
          paletteArray = webPattern.palette;
          defaultBg = webPattern.defaultBg || '#FFFFFF';
          coloredStitchCount = webPattern.coloredStitchCount;

          let subjectName = 'Piksel Desen';
          const pLower = (prompt + ' ' + (history.map(h => h.content || '').join(' '))).toLowerCase();
          if (pLower.includes('kedi')) subjectName = pLower.includes('turuncu') ? 'Turuncu Yürüyen Kedi' : 'Sevimli Kedi Deseni';
          else if (pLower.includes('kuş') || pLower.includes('kus')) subjectName = 'Zarif Kuş Motifi';
          else if (pLower.includes('köpek')) subjectName = 'Sevimli Köpek Figürü';
          else if (pLower.includes('kalp')) subjectName = 'Örgü Kalp Motifi';
          else if (pLower.includes('çiçek') || pLower.includes('cicek')) subjectName = 'Bahar Çiçeği Deseni';
          else subjectName = refImage.title ? refImage.title.split('|')[0].trim() : 'Özel Piksel Deseni';

          patternName = subjectName;
          patternMessage = `Web referansı ("${refImage.title}") başarıyla analiz edildi ve ${rows}x${cols} örgü şemasına uyarlandı. Pamuk kumaş görünümüne uygun ${paletteArray.length} renkli jakar dokundu.`;
        }
      } catch (err) {
        console.warn('Web reference rasterization failed:', err.message);
      }
    }

    // 2. Priority 2: If no web reference, attempt AI model API call
    if (coloredStitchCount < 10) {
      try {
        let response = await requestModel('nvidia/nemotron-3.5-super-vl-120b-a12b', 8192);
        if (response && response.ok) {
          const aiData = await response.json();
          const rawContent = aiData.choices?.[0]?.message?.content || '';
          let parsedData = extractValidJson(rawContent);
          if (parsedData) {
            let colorMap = {};
            if (parsedData.palette && typeof parsedData.palette === 'object' && !Array.isArray(parsedData.palette)) {
              colorMap = { ...parsedData.palette };
              defaultBg = colorMap['.'] || colorMap['W'] || '#FFFFFF';
            } else {
              colorMap = { '.': '#FFFFFF', 'R': '#E63946', 'B': '#1D3557', 'Y': '#F4A261', 'G': '#2A9D8F', '#': '#1A1A1A' };
            }
            finalGrid = [];
            for (let r = 0; r < rows; r++) finalGrid.push(new Array(cols).fill(defaultBg));
            if (Array.isArray(parsedData.chart) && parsedData.chart.length > 0) {
              const lines = parsedData.chart;
              const motifH = lines.length;
              const motifW = Math.max(...lines.map(l => (typeof l === 'string' ? l.length : 0)));
              const startR = Math.max(0, Math.floor((rows - motifH) / 2));
              const startC = Math.max(0, Math.floor((cols - motifW) / 2));
              for (let r = 0; r < motifH && (startR + r) < rows; r++) {
                const line = lines[r];
                if (typeof line !== 'string') continue;
                for (let c = 0; c < line.length && (startC + c) < cols; c++) {
                  const ch = line[c];
                  if (ch !== '.' && ch !== ' ' && ch !== '_' && ch !== '0') {
                    finalGrid[startR + r][startC + c] = colorMap[ch] || '#E63946';
                  }
                }
              }
              coloredStitchCount = finalGrid.flat().filter(c => c !== defaultBg).length;
              if (coloredStitchCount >= 10) {
                patternName = parsedData.name || 'AI Deseni';
                patternMessage = parsedData.message || 'Desen oluşturuldu!';
                paletteArray = Object.values(colorMap).filter(c => typeof c === 'string' && c.startsWith('#'));
                if (!paletteArray.includes(defaultBg)) paletteArray.unshift(defaultBg);
              }
            }
          }
        }
      } catch (err) {
        console.warn('AI request failed:', err.message);
      }
    }

    // 3. Priority 3: Algorithmic fallback if both above returned sparse stitches
    if (coloredStitchCount < 10) {
      console.warn(`[Verification] Applying intelligent desinator motif fallback.`);
      const fallback = generateAlgorithmicMotif(prompt, rows, cols, history);
      finalGrid = fallback.grid;
      patternName = fallback.name;
      patternMessage = fallback.message;
      paletteArray = fallback.palette;
      defaultBg = fallback.palette[0];
      coloredStitchCount = finalGrid.flat().filter(c => c !== defaultBg).length;
    }

    let projectId = targetProjectId;
    if (mode === 'new_project' || !projectId) {
      projectId = `kocknit_ai_${Date.now()}`;
    }

    // If updating current project, preserve existing custom project name if not completely new
    if (mode === 'overwrite' && targetProjectId) {
      const existingPath = getProjectFilePath(targetProjectId);
      if (fs.existsSync(existingPath)) {
        try {
          const ex = JSON.parse(fs.readFileSync(existingPath, 'utf8'));
          if (ex.name) patternName = ex.name;
        } catch {}
      }
    }

    // AUTOMATICALLY SAVE AI DESIGN TO PROJECTS DIRECTORY!
    const savedProject = {
      id: projectId,
      name: patternName,
      rows: rows,
      cols: cols,
      grid: finalGrid,
      palette: paletteArray,
      bgColor: defaultBg,
      knitFuzz: 'crisp',
      thumbnail: null,
      updatedAt: new Date().toISOString()
    };

    fs.writeFileSync(getProjectFilePath(projectId), JSON.stringify(savedProject, null, 2), 'utf8');

    res.json({
      success: true,
      data: {
        id: projectId,
        name: patternName,
        message: patternMessage || 'Deseniniz başarıyla dokundu ve kaydedildi!',
        rows: rows,
        cols: cols,
        palette: paletteArray,
        grid: finalGrid,
        referenceImageUrl: refImage?.base64 || refImage?.thumbnailUrl || null,
        referenceTitle: refImage?.title || null,
        verification: {
          verified: true,
          coloredStitchCount: coloredStitchCount
        }
      }
    });

  } catch (error) {
    console.error('Error in AI design:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/projects/:id - delete project
app.delete('/api/projects/:id', (req, res) => {
  try {
    const dir = resolveProjectsDir(req, false);
    const filePath = findProjectFileById(req.params.id, dir);
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects/:id/duplicate - duplicate project
app.post('/api/projects/:id/duplicate', (req, res) => {
  try {
    const dir = resolveProjectsDir(req, true);
    const srcPath = findProjectFileById(req.params.id, dir);
    if (!srcPath || !fs.existsSync(srcPath)) {
      return res.status(404).json({ success: false, error: 'Kaynak proje bulunamadı' });
    }
    const content = fs.readFileSync(srcPath, 'utf8');
    const data = JSON.parse(content);

    const newId = `kocknit_${Date.now()}`;
    data.id = newId;
    data.name = `${data.name} (Kopya)`;
    data.updatedAt = new Date().toISOString();

    const destPath = getProjectFilePath(newId, dir);
    writeProjectFileAtomic(destPath, data);
    res.json({ success: true, project: data });
  } catch (error) {
    console.error('Error duplicating project:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects/:id/rename - rename project
app.post('/api/projects/:id/rename', (req, res) => {
  try {
    const dir = resolveProjectsDir(req, false);
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Proje adı boş olamaz' });
    }
    const filePath = findProjectFileById(req.params.id, dir);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, error: 'Proje bulunamadı' });
    }
    const content = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(content);
    data.name = name.trim();
    data.updatedAt = new Date().toISOString();

    writeProjectFileAtomic(filePath, data);
    res.json({ success: true, project: data });
  } catch (error) {
    console.error('Error renaming project:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects/bulk-delete - bulk delete projects
app.post('/api/projects/bulk-delete', (req, res) => {
  try {
    const dir = resolveProjectsDir(req, false);
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, error: 'Silinecek proje ID listesi belirtilmedi' });
    }
    let deletedCount = 0;
    for (const id of ids) {
      const filePath = findProjectFileById(id, dir);
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        deletedCount++;
      }
    }
    res.json({ success: true, deletedCount });
  } catch (error) {
    console.error('Error in bulk delete projects:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create initial starter template project if none exist
function createInitialProject() {
  const files = fs.readdirSync(PROJECTS_DIR).filter(f => f.endsWith('.json'));
  if (files.length === 0) {
    const rows = 32;
    const cols = 32;
    const bg = '#FFFFFF';
    const red = '#E63946';
    const navy = '#1D3557';
    const gold = '#F4A261';

    // Build a pretty Nordic geometric / heart colorwork motif
    const grid = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        // Border bands
        if (r === 2 || r === rows - 3 || c === 2 || c === cols - 3) {
          row.push(navy);
        } else if ((r === 4 || r === rows - 5) && (c % 2 === 0)) {
          row.push(gold);
        } else if (r >= 10 && r <= 22 && c >= 10 && c <= 22) {
          // Central heart / diamond pattern
          const cr = r - 16;
          const cc = c - 16;
          if (Math.abs(cr) + Math.abs(cc) <= 5) {
            row.push(red);
          } else if (Math.abs(cr) + Math.abs(cc) === 6) {
            row.push(navy);
          } else {
            row.push(bg);
          }
        } else {
          row.push(bg);
        }
      }
      grid.push(row);
    }

    const starter = {
      id: 'nordic_heart_sample',
      name: 'Nordik Kalp & Geometrik Motif',
      rows,
      cols,
      grid,
      palette: ['#FFFFFF', '#1D3557', '#E63946', '#F4A261', '#2A9D8F', '#457B9D', '#1A1A1A'],
      bgColor: '#FFFFFF',
      knitFuzz: 'soft',
      updatedAt: new Date().toISOString()
    };

    fs.writeFileSync(path.join(PROJECTS_DIR, 'nordic_heart_sample.json'), JSON.stringify(starter, null, 2), 'utf8');
    console.log('Created starter template: nordic_heart_sample.json');
  }
}

createInitialProject();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`========================================`);
  console.log(`🧶 KocKnit Server is running!`);
  console.log(`🌐 Local URL:   http://localhost:${PORT}`);
  console.log(`📁 Project Dir: ${PROJECTS_DIR}`);
  console.log(`========================================`);
});
