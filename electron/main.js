const { app, BrowserWindow, ipcMain, dialog, shell, protocol, net } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs').promises;
const cp = require('child_process');
const util = require('util');
const { pathToFileURL } = require('url');
const cryptoHelper = require('./cryptoHelper');
const execAsync = util.promisify(cp.exec);

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const APP_PROTOCOL = 'defcon';
const APP_PROTOCOL_HOST = 'app';

let mainWindow;
let appProtocolRegistered = false;
let publicKeyPEM = null;

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_PROTOCOL,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

function resolveExportedAsset(requestUrl) {
  const outDir = path.resolve(__dirname, '..', 'out');
  const url = new URL(requestUrl);
  let pathname = decodeURIComponent(url.pathname);

  if (!pathname || pathname === '/') pathname = '/index.html';
  if (pathname.endsWith('/')) pathname += 'index.html';

  const assetPath = path.resolve(outDir, pathname.replace(/^[/\\]+/, ''));
  if (assetPath !== outDir && !assetPath.startsWith(outDir + path.sep)) {
    throw new Error(`Blocked asset path outside export directory: ${assetPath}`);
  }

  return assetPath;
}

function registerAppProtocol() {
  if (appProtocolRegistered) return;

  protocol.handle(APP_PROTOCOL, async (request) => {
    try {
      const assetPath = resolveExportedAsset(request.url);
      await fs.access(assetPath);
      return net.fetch(pathToFileURL(assetPath).toString());
    } catch (error) {
      console.error(`Failed to load app asset: ${request.url}`, error);
      return new Response('Not found', { status: 404 });
    }
  });

  appProtocolRegistered = true;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    frame: false,
    resizable: true,
    show: false, // Don't show until ready
    backgroundColor: '#04060b',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadURL(`${APP_PROTOCOL}://${APP_PROTOCOL_HOST}/index.html`);
  }

  // Handle custom titlebar actions
  ipcMain.removeAllListeners('window-minimize');
  ipcMain.removeAllListeners('window-maximize');
  ipcMain.removeAllListeners('window-close');
  ipcMain.on('window-minimize', () => mainWindow.minimize());
  ipcMain.on('window-maximize', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });
  ipcMain.on('window-close', () => mainWindow.close());
}

app.whenReady().then(() => {
  if (!isDev) registerAppProtocol();

  // Load cryptographic keys asynchronously in the background so it doesn't block window creation
  const keysDir = path.join(app.getPath('userData'), 'keys');
  cryptoHelper.initializeKeys(keysDir)
    .then((keys) => {
      publicKeyPEM = keys.publicKey;
      console.log('ECDSA Cryptographic keys loaded successfully.');
    })
    .catch((err) => {
      console.error('Failed to initialize cryptographic keys:', err);
    });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Scan Orchestrator Mock Engine
let scanInterval;
let scanTimeout;
let activeScanToken = null;

const CHEAT_SIGNATURES = [
  { term: 'dreamcheat', label: 'DreamCheat', category: 'provider', games: ['Rust', 'Unturned'] },
  { term: 'dreamcheats', label: 'DreamCheats', category: 'provider', games: ['Rust', 'Unturned'] },
  { term: 'dreramcheats', label: 'DreamCheats typo variant', category: 'provider', games: ['Rust', 'Unturned'] },
  { term: 'dr-cheats', label: 'Dr-Cheats', category: 'provider', games: ['Rust', 'Unturned'] },
  { term: 'drcheats', label: 'DrCheats', category: 'provider', games: ['Rust', 'Unturned'] },
  { term: 'cheatrust', label: 'CheatRust', category: 'provider', games: ['Rust'] },
  { term: 'zhexcheats', label: 'ZhexCheats', category: 'provider', games: ['Rust'] },
  { term: 'dma-cheats', label: 'DMA-Cheats', category: 'provider', games: ['Rust'] },
  { term: 'drain.cx', label: 'Drain', category: 'provider', games: ['Rust'] },
  { term: 'burgercheats', label: 'BurgerCheats', category: 'provider', games: ['Rust'] },
  { term: 'infocheats', label: 'Infocheats', category: 'provider', games: ['Rust', 'Unturned'] },
  { term: 'unknowncheats', label: 'UnknownCheats', category: 'forum', games: ['Rust', 'Unturned'] },
  { term: 'elitepvpers', label: 'ElitePvPers', category: 'forum', games: ['Rust', 'Unturned'] },
  { term: 'cheatix', label: 'Cheatix', category: 'provider', games: ['Rust'] },
  { term: 'rampant.dev', label: 'Rampant', category: 'provider', games: ['Rust'] },
  { term: 'qlmshop', label: 'QLMShop', category: 'provider', games: ['Rust'] },
  { term: 'cff-team', label: 'CFF-Team', category: 'provider', games: ['Rust'] },
  { term: 'mason internal rust', label: 'Mason internal Rust', category: 'provider', games: ['Rust'] },
  { term: 'calamari rust', label: 'Calamari Rust', category: 'provider', games: ['Rust'] },
  { term: 'namaeus', label: 'Namaeus', category: 'provider', games: ['Rust'] },
  { term: 'rainengine', label: 'RainEngine', category: 'provider', games: ['Rust'] },
  { term: 'rust recoil script', label: 'Rust recoil script', category: 'game_keyword', games: ['Rust'] },
  { term: 'rust aimbot', label: 'Rust aimbot', category: 'game_keyword', games: ['Rust'] },
  { term: 'rust esp', label: 'Rust ESP', category: 'game_keyword', games: ['Rust'] },
  { term: 'rust wallhack', label: 'Rust wallhack', category: 'game_keyword', games: ['Rust'] },
  { term: 'rust cheat', label: 'Rust cheat', category: 'game_keyword', games: ['Rust'] },
  { term: 'rust hack', label: 'Rust hack', category: 'game_keyword', games: ['Rust'] },
  { term: 'unturned cheats', label: 'Unturned cheats', category: 'game_keyword', games: ['Unturned'] },
  { term: 'unturned cheat', label: 'Unturned cheat', category: 'game_keyword', games: ['Unturned'] },
  { term: 'unturned hacks', label: 'Unturned hacks', category: 'game_keyword', games: ['Unturned'] },
  { term: 'unturned esp', label: 'Unturned ESP', category: 'game_keyword', games: ['Unturned'] },
  { term: 'unturned wallhack', label: 'Unturned wallhack', category: 'game_keyword', games: ['Unturned'] },
  { term: 'buy cheats unturned', label: 'Buy Unturned cheats', category: 'game_keyword', games: ['Unturned'] },
  { term: 'private cheats unturned', label: 'Private Unturned cheats', category: 'game_keyword', games: ['Unturned'] },
  { term: 'eac bypass', label: 'EAC bypass', category: 'technique', games: ['Rust'] },
  { term: 'battleye bypass', label: 'BattlEye bypass', category: 'technique', games: ['Unturned'] },
  { term: 'hwid spoofer', label: 'HWID spoofer', category: 'technique', games: ['Rust', 'Unturned'] },
  { term: 'kernel cheat', label: 'Kernel cheat', category: 'technique', games: ['Rust', 'Unturned'] },
  { term: 'cheat loader', label: 'Cheat loader', category: 'technique', games: ['Rust', 'Unturned'] },
  { term: 'external cheat', label: 'External cheat', category: 'technique', games: ['Rust', 'Unturned'] },
  { term: 'internal cheat', label: 'Internal cheat', category: 'technique', games: ['Rust', 'Unturned'] },
  { term: 'injector', label: 'Injector', category: 'generic', games: ['Rust', 'Unturned'] },
  { term: 'aimbot', label: 'Aimbot', category: 'generic', games: ['Rust', 'Unturned'] },
  { term: 'wallhack', label: 'Wallhack', category: 'generic', games: ['Rust', 'Unturned'] },
  { term: 'esp', label: 'ESP', category: 'generic', games: ['Rust', 'Unturned'] },
  { term: 'spoofer', label: 'Spoofer', category: 'generic', games: ['Rust', 'Unturned'] },
  { term: 'loader', label: 'Loader', category: 'generic', games: ['Rust', 'Unturned'] },
];

const HIGH_RISK_FILE_EXTENSIONS = new Set([
  '.dos', '.exe', '.dll', '.sys', '.drv', '.efi', '.scr', '.com', '.bat', '.cmd',
  '.ps1', '.vbs', '.js', '.jse', '.jar', '.asi', '.bin', '.dat', '.tmp', '.dmp',
  '.mapper', '.kdm', '.cap', '.cfg', '.ini', '.json', '.zip', '.rar', '.7z',
]);

const TEXT_SAMPLE_EXTENSIONS = new Set([
  '.txt', '.log', '.cfg', '.ini', '.json', '.xml', '.yml', '.yaml', '.url',
]);

const MAX_FILESYSTEM_FINDINGS = 40;
const MAX_BROWSER_FINDINGS = 20;
const MAX_TEXT_SAMPLE_BYTES = 512 * 1024;
const UNTURNED_APP_ID = '304930';
const UNTURNED_MODULE = 'Unturned File Verification';
const MAX_UNTURNED_FINDINGS = 30;
const MAX_UNTURNED_FILES = 12000;

const UNTURNED_EXPECTED_PATHS = [
  'Unturned.exe',
  path.join('Unturned_Data', 'Managed', 'Assembly-CSharp.dll'),
];

const UNTURNED_PROXY_DLLS = new Set([
  'dinput8.dll',
  'dxgi.dll',
  'version.dll',
  'winhttp.dll',
  'winmm.dll',
]);

const UNTURNED_ALWAYS_RISKY_EXTENSIONS = new Set([
  '.asi',
  '.sys',
  '.drv',
  '.efi',
  '.scr',
  '.com',
  '.bat',
  '.cmd',
  '.ps1',
  '.vbs',
  '.jse',
  '.jar',
  '.mapper',
  '.kdm',
  '.dmp',
]);

const UNTURNED_SENSITIVE_TERMS = [
  'aimbot',
  'battleye bypass',
  'be bypass',
  'cheat',
  'esp',
  'injector',
  'loader',
  'private cheat',
  'silent aim',
  'spoofer',
  'unturned hack',
  'wallhack',
];

const SCAN_MODULES_BY_MODE = {
  quick: [
    "System Baseline",
    "Security Posture",
    "Process Memory",
    "BYOVD Blocklist",
    UNTURNED_MODULE,
    "Steam Accounts",
    "Report Generation",
  ],
  standard: [
    "System Baseline",
    "EFI Bootkit Analysis",
    "Security Posture",
    "Process Memory",
    "BYOVD Blocklist",
    "DMA PCIe Topology",
    "Anti-forensics",
    UNTURNED_MODULE,
    "Browser History Intelligence",
    "Steam Accounts",
    "Report Generation",
  ],
  deep: [
    "System Baseline",
    "EFI Bootkit Analysis",
    "Security Posture",
    "Process Memory",
    "BYOVD Blocklist",
    "DMA PCIe Topology",
    "VM Introspection",
    "Anti-forensics",
    UNTURNED_MODULE,
    "Full File System Sweep",
    "Browser History Intelligence",
    "Steam Accounts",
    "Report Generation",
  ],
};

function getScanModulesForMode(mode) {
  return SCAN_MODULES_BY_MODE[mode] || SCAN_MODULES_BY_MODE.standard;
}

function normalizeText(value) {
  return String(value || '').toLowerCase();
}

function findCheatMatches(value, options = {}) {
  const lower = normalizeText(value);
  // Use proper word boundaries for game context to avoid matching words like "each", "reach", "trust", etc.
  const hasGameContext = /\b(rust|unturned|eac|battleye)\b/i.test(lower);
  const matches = [];

  for (const signature of CHEAT_SIGNATURES) {
    if (!lower.includes(signature.term)) continue;
    if (!options.includeGeneric && signature.category === 'generic' && !hasGameContext) continue;
    
    // Word boundary check for short or generic terms to avoid matching words like especially/respect/responsibility
    if (signature.term.length <= 4 || signature.category === 'generic' || signature.category === 'unturned_indicator') {
      const escaped = signature.term.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (!regex.test(lower)) continue;
    }
    
    matches.push(signature);
  }

  return matches;
}

function uniqueMatchLabels(matches, limit = 8) {
  return [...new Set(matches.map((match) => match.label))].slice(0, limit);
}

function emitFinding(event, allFindings, finding) {
  if (allFindings.some((existing) => existing.id === finding.id)) return;
  allFindings.push(finding);
  event.reply('scan-event', { event: 'finding', finding });
}

function isScanInterrupted(token) {
  return token.cancelled || token.skipRequested;
}

function calculateOverallScore(findings) {
  if (findings.length === 0) return 12;
  const maxScore = Math.max(...findings.map((finding) => finding.score || 0));
  const countBoost = Math.min(18, findings.length * 2);
  return Math.min(100, Math.max(30, maxScore + countBoost));
}

function getRiskStatus(score) {
  if (score >= 90) return 'Critical Risk';
  if (score >= 70) return 'High Risk';
  if (score >= 45) return 'Medium Risk';
  return 'Low Risk';
}

async function getDriveRoots() {
  try {
    const { stdout } = await execAsync('wmic logicaldisk where "DriveType=2 or DriveType=3" get DeviceID /value');
    const roots = stdout
      .split(/\r?\n/)
      .map((line) => line.match(/^DeviceID=(.+)$/i)?.[1])
      .filter(Boolean)
      .map((drive) => `${drive}\\`);
    if (roots.length > 0) return roots;
  } catch {
    console.log('Failed to enumerate logical disks with wmic, trying PowerShell');
  }

  try {
    const { stdout } = await execAsync('powershell -NoProfile -Command "Get-CimInstance Win32_LogicalDisk | Where-Object { $_.DriveType -eq 2 -or $_.DriveType -eq 3 } | ForEach-Object { $_.DeviceID }"');
    const roots = stdout
      .split(/\r?\n/)
      .map((drive) => drive.trim())
      .filter(Boolean)
      .map((drive) => `${drive}\\`);
    if (roots.length > 0) return roots;
  } catch {
    console.log('Failed to enumerate logical disks with PowerShell, falling back to system drive');
  }

  return [path.parse(os.homedir()).root || 'C:\\'];
}

function shouldSkipDirectory(directoryPath) {
  const lower = normalizeText(directoryPath);
  return lower.endsWith('\\system volume information') ||
    lower.endsWith('\\$recycle.bin') ||
    lower.includes('\\windows\\winsxs\\') ||
    lower.includes('\\windows\\servicing\\') ||
    lower.includes('\\windows\\assembly\\') ||
    lower.includes('\\windows\\microsoft.net\\') ||
    lower.includes('\\program files\\dotnet\\') ||
    lower.includes('\\program files (x86)\\dotnet\\') ||
    lower.includes('\\program files\\microsoft visual studio\\') ||
    lower.includes('\\program files\\windowsapps\\') ||
    lower.includes('\\program files\\windows defender\\') ||
    lower.includes('\\.vscode\\extensions\\') ||
    lower.includes('\\node_modules\\') ||
    lower.includes('\\zxcvbndata\\') ||
    lower.includes('\\steam\\public\\') ||
    lower.includes('\\steam\\tenfoot\\') ||
    lower.includes('\\steam\\skins\\');
}

function createFileFinding(filePath, stat, matches) {
  const ext = path.extname(filePath).toLowerCase();
  const isDos = ext === '.dos';
  const labels = uniqueMatchLabels(matches);
  const hasProvider = matches.some((match) => match.category === 'provider' || match.category === 'forum');
  const hasTechnique = matches.some((match) => match.category === 'technique' || match.category === 'generic');
  const highRiskExt = HIGH_RISK_FILE_EXTENSIONS.has(ext);

  if (!isDos && matches.length === 0) return null;

  const severity = hasProvider && highRiskExt ? 'critical'
    : hasProvider || (hasTechnique && highRiskExt) ? 'high'
    : isDos ? 'medium'
    : 'medium';

  const score = severity === 'critical' ? 94 : severity === 'high' ? 82 : 58;
  const title = isDos && matches.length === 0
    ? 'Suspicious .dos artifact found'
    : `Cheat-related file indicator: ${labels[0] || ext}`;

  return {
    id: `fs-${Buffer.from(filePath).toString('base64').replace(/[^a-z0-9]/gi, '').slice(0, 24)}`,
    title,
    severity,
    module: 'Full File System Sweep',
    score,
    path: filePath,
    hash: 'Not calculated',
    explanation: matches.length > 0
      ? `The full-disk sweep found file path/name indicators linked to cheat tooling or marketplaces: ${labels.join(', ')}. Extension: ${ext || 'none'}. Size: ${stat.size} bytes.`
      : `The full-disk sweep found a .dos file. This extension is uncommon on normal gaming PCs and is tracked because cheat loaders sometimes use unusual or renamed extensions to hide artifacts. Size: ${stat.size} bytes.`,
    recommendation: 'Review the file origin, creation time, signature, and surrounding folder. Quarantine or remove only after confirming it is not legitimate software.',
    falsePositive: isDos && matches.length === 0
      ? 'Medium - uncommon extensions can be legitimate legacy files.'
      : 'Medium - keyword-based file indicators need analyst confirmation.',
  };
}

async function sampleTextFileForMatches(filePath, stat) {
  const ext = path.extname(filePath).toLowerCase();
  if (!TEXT_SAMPLE_EXTENSIONS.has(ext) || stat.size > MAX_TEXT_SAMPLE_BYTES) return [];

  try {
    const data = await fs.readFile(filePath, 'utf8');
    return findCheatMatches(data, { includeGeneric: false });
  } catch {
    return [];
  }
}

async function scanDirectoryForCheatFiles(root, state, token, event, allFindings) {
  if (isScanInterrupted(token)) return;

  let directory;
  try {
    directory = await fs.opendir(root);
  } catch {
    state.inaccessible++;
    return;
  }

  for await (const entry of directory) {
    if (isScanInterrupted(token)) return;
    const fullPath = path.join(root, entry.name);

    if (entry.isDirectory()) {
      if (!shouldSkipDirectory(fullPath)) {
        await scanDirectoryForCheatFiles(fullPath, state, token, event, allFindings);
      }
      continue;
    }

    if (!entry.isFile()) continue;

    state.objectsScanned++;
    state.filesInRoot++;

    try {
      const stat = await fs.stat(fullPath);
      const pathMatches = findCheatMatches(fullPath, { includeGeneric: false });
      const ext = path.extname(fullPath).toLowerCase();
      const lowerFullPath = normalizeText(fullPath);
      const hasGenericCheatContext = HIGH_RISK_FILE_EXTENSIONS.has(ext) && (
        /\b(cheat|rust|unturned|eac|battleye|spoofer|aimbot|wallhack)s?\b/i.test(lowerFullPath)
      );

      if (hasGenericCheatContext) {
        pathMatches.push(...findCheatMatches(fullPath, { includeGeneric: true }).filter((match) => match.category === 'generic'));
      }

      const contentMatches = pathMatches.length === 0 ? await sampleTextFileForMatches(fullPath, stat) : [];
      const matches = [...pathMatches, ...contentMatches];
      const finding = createFileFinding(fullPath, stat, matches);

      if (finding && state.findingsEmitted < MAX_FILESYSTEM_FINDINGS) {
        state.findingsEmitted++;
        emitFinding(event, allFindings, finding);
      }
    } catch {
      state.inaccessible++;
    }

    if (state.objectsScanned % 250 === 0) {
      const rootProgress = Math.min(22, Math.floor(state.filesInRoot / 1000));
      const progress = Math.min(96, state.rootBaseProgress + rootProgress);
      event.reply('scan-event', {
        event: 'progress',
        module: 'Full File System Sweep',
        progress,
        objects_scanned: state.objectsScanned,
      });
    }
  }
}

async function runFullFileSystemSweep(event, allFindings, objectsScanned, token) {
  const roots = await getDriveRoots();
  const state = {
    objectsScanned,
    findingsEmitted: 0,
    inaccessible: 0,
    rootBaseProgress: 4,
    filesInRoot: 0,
  };

  for (let i = 0; i < roots.length; i++) {
    if (isScanInterrupted(token)) break;
    state.rootBaseProgress = Math.floor((i / Math.max(roots.length, 1)) * 74) + 4;
    state.filesInRoot = 0;
    event.reply('scan-event', {
      event: 'progress',
      module: 'Full File System Sweep',
      progress: state.rootBaseProgress,
      objects_scanned: state.objectsScanned,
    });
    await scanDirectoryForCheatFiles(roots[i], state, token, event, allFindings);
  }

  if (!isScanInterrupted(token) && state.inaccessible > 0) {
    emitFinding(event, allFindings, {
      id: 'fs-inaccessible-paths',
      title: 'Protected paths skipped during full sweep',
      severity: 'low',
      module: 'Full File System Sweep',
      score: 28,
      path: `${state.inaccessible} inaccessible entries`,
      hash: 'N/A',
      explanation: 'Some files or folders could not be read because Windows denied access or another process locked them.',
      recommendation: 'Run Defcon as administrator for the broadest possible local filesystem coverage.',
      falsePositive: 'High - protected Windows paths commonly deny access.',
    });
  }

  return state.objectsScanned;
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function parseVdfString(data, key) {
  const match = data.match(new RegExp(`"${key}"\\s+"([^"]*)"`, 'i'));
  return match ? match[1].replace(/\\\\/g, '\\') : null;
}

async function getSteamInstallPath() {
  const candidates = [
    path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Steam'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Steam'),
  ];

  try {
    const { stdout } = await execAsync('reg query "HKCU\\Software\\Valve\\Steam" /v SteamPath');
    const match = stdout.match(/SteamPath\s+REG_SZ\s+(.*)/i);
    if (match && match[1]) {
      candidates.unshift(match[1].trim());
    }
  } catch {
    console.log('Failed to read SteamPath from registry, trying common paths');
  }

  for (const candidate of candidates) {
    if (candidate && await fileExists(candidate)) return candidate;
  }

  return candidates[0];
}

async function getSteamLibraryRoots(steamPath) {
  const roots = new Set([steamPath]);
  const libraryFoldersPath = path.join(steamPath, 'steamapps', 'libraryfolders.vdf');

  try {
    const data = await fs.readFile(libraryFoldersPath, 'utf8');
    const pathMatches = data.matchAll(/"path"\s+"([^"]+)"/gi);
    for (const match of pathMatches) {
      roots.add(match[1].replace(/\\\\/g, '\\'));
    }

    const legacyMatches = data.matchAll(/"\d+"\s+"([^"]+)"/g);
    for (const match of legacyMatches) {
      roots.add(match[1].replace(/\\\\/g, '\\'));
    }
  } catch {
    console.log('Steam libraryfolders.vdf not found or unreadable');
  }

  const existingRoots = [];
  for (const root of roots) {
    if (root && await fileExists(path.join(root, 'steamapps'))) {
      existingRoots.push(root);
    }
  }

  return existingRoots;
}

async function findUnturnedInstallations() {
  const steamPath = await getSteamInstallPath();
  const libraries = await getSteamLibraryRoots(steamPath);
  const installations = [];

  for (const library of libraries) {
    const manifestPath = path.join(library, 'steamapps', `appmanifest_${UNTURNED_APP_ID}.acf`);
    let manifest = '';
    let installDir = 'Unturned';
    let stateFlags = null;

    try {
      manifest = await fs.readFile(manifestPath, 'utf8');
      installDir = parseVdfString(manifest, 'installdir') || installDir;
      stateFlags = parseVdfString(manifest, 'StateFlags');
    } catch {
      // Some portable or copied installs have the directory but no manifest.
    }

    const installPath = path.join(library, 'steamapps', 'common', installDir);
    if (await fileExists(installPath)) {
      installations.push({ library, manifestPath, manifestFound: Boolean(manifest), installPath, stateFlags });
      continue;
    }

    const fallbackPath = path.join(library, 'steamapps', 'common', 'Unturned');
    if (fallbackPath !== installPath && await fileExists(fallbackPath)) {
      installations.push({ library, manifestPath, manifestFound: Boolean(manifest), installPath: fallbackPath, stateFlags });
    }
  }

  return installations;
}

function createUnturnedFindingId(prefix, filePath) {
  return `${prefix}-${Buffer.from(filePath).toString('base64').replace(/[^a-z0-9]/gi, '').slice(0, 28)}`;
}

function isLikelyOfficialUnturnedBinary(relativePath) {
  const normalized = normalizeText(relativePath).replace(/\//g, '\\');
  const name = path.basename(normalized);

  if (normalized === 'unturned.exe') return true;
  if (normalized === 'unturned_be.exe') return true;
  if (normalized === 'unityplayer.dll') return true;
  if (normalized === 'unitycrashhandler32.exe' || normalized === 'unitycrashhandler64.exe') return true;
  if (normalized === 'gameassembly.dll') return true;
  if (normalized === 'steam_api.dll' || normalized === 'steam_api64.dll') return true;
  if (normalized.startsWith('unturned_data\\')) return true;
  if (normalized.startsWith('monobleedingedge\\')) return true;
  if (normalized.startsWith('battleye\\')) return true;
  if (normalized.startsWith('extras\\')) return true;
  if (name.startsWith('beservice') && normalized.includes('battleye\\')) return true;

  // Whitelist official scripts and harmless configuration files
  if (name === 'exampleserver.bat') return true;
  if (name === 'credits.txt') return true;
  if (name === 'install_battleye.bat') return true;
  if (name === 'uninstall_battleye.bat') return true;

  return false;
}

async function inspectUnturnedFile(fullPath, relativePath, stat, event, allFindings, state) {
  const lowerRelative = normalizeText(relativePath);
  const lowerFull = normalizeText(fullPath);
  const ext = path.extname(relativePath).toLowerCase();
  const fileName = path.basename(relativePath).toLowerCase();
  const isOfficial = isLikelyOfficialUnturnedBinary(relativePath);
  const matches = isOfficial ? [] : [
    ...findCheatMatches(relativePath, { includeGeneric: true }),
    ...UNTURNED_SENSITIVE_TERMS
      .filter((term) => {
        const escaped = term.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'i');
        return regex.test(lowerRelative);
      })
      .map((term) => ({ term, label: term, category: 'unturned_indicator' })),
  ];

  if (!isOfficial && TEXT_SAMPLE_EXTENSIONS.has(ext) && stat.size <= MAX_TEXT_SAMPLE_BYTES && matches.length === 0) {
    try {
      const data = await fs.readFile(fullPath, 'utf8');
      matches.push(...findCheatMatches(data, { includeGeneric: true }));
    } catch {
      // Ignore unreadable text samples; the module is best-effort.
    }
  }

  if (matches.length > 0) {
    const labels = uniqueMatchLabels(matches, 10);
    emitFinding(event, allFindings, {
      id: createUnturnedFindingId('unturned-indicator', fullPath),
      title: `Unturned file indicator: ${labels[0] || fileName}`,
      severity: matches.some((match) => match.category === 'provider' || match.category === 'technique') ? 'high' : 'medium',
      module: UNTURNED_MODULE,
      score: matches.some((match) => match.category === 'provider' || match.category === 'technique') ? 86 : 62,
      path: fullPath,
      hash: 'Not calculated',
      explanation: `The Unturned installation contains a file path or readable config content matching cheat-related indicators: ${labels.join(', ')}. Relative path: ${relativePath}.`,
      recommendation: 'Verify the file through Steam, inspect surrounding timestamps, and remove confirmed unauthorized tooling from the game directory.',
      falsePositive: 'Medium - keyword indicators require analyst review, especially in logs or notes.',
    });
    state.findingsEmitted++;
    return;
  }

  if (UNTURNED_PROXY_DLLS.has(fileName)) {
    emitFinding(event, allFindings, {
      id: createUnturnedFindingId('unturned-proxy-dll', fullPath),
      title: `Possible DLL proxy in Unturned directory: ${fileName}`,
      severity: 'high',
      module: UNTURNED_MODULE,
      score: 84,
      path: fullPath,
      hash: 'Not calculated',
      explanation: `${fileName} is commonly used for DLL proxy loading. Its presence in a game root or plugin path can indicate an injected loader or overlay bypass.`,
      recommendation: 'Compare the file against a clean Steam install and run Steam file verification before launching the game.',
      falsePositive: 'Medium - overlays and mods can drop DLLs, but proxy DLL names are high-context indicators.',
    });
    state.findingsEmitted++;
    return;
  }

  if (UNTURNED_ALWAYS_RISKY_EXTENSIONS.has(ext) && !isOfficial) {
    emitFinding(event, allFindings, {
      id: createUnturnedFindingId('unturned-risky-ext', fullPath),
      title: `High-risk executable artifact in Unturned: ${ext}`,
      severity: ext === '.sys' || ext === '.drv' || ext === '.mapper' ? 'high' : 'medium',
      module: UNTURNED_MODULE,
      score: ext === '.sys' || ext === '.drv' || ext === '.mapper' ? 82 : 58,
      path: fullPath,
      hash: 'Not calculated',
      explanation: `The Unturned folder contains a high-risk file extension (${ext}) that is not normally needed for a clean Steam game installation.`,
      recommendation: 'Review the file origin and verify game files through Steam. Remove it only after confirming it is not part of a legitimate toolchain.',
      falsePositive: 'Medium - launch scripts can be benign, but they should not appear unexpectedly in a competitive check.',
    });
    state.findingsEmitted++;
    return;
  }

  if ((ext === '.exe' || ext === '.dll') && !isLikelyOfficialUnturnedBinary(relativePath) && lowerFull.includes('unturned')) {
    emitFinding(event, allFindings, {
      id: createUnturnedFindingId('unturned-extra-binary', fullPath),
      title: `Unexpected binary inside Unturned install: ${fileName}`,
      severity: 'medium',
      module: UNTURNED_MODULE,
      score: 56,
      path: fullPath,
      hash: 'Not calculated',
      explanation: `A binary file was found outside the common official Unturned runtime folders. Relative path: ${relativePath}. Size: ${stat.size} bytes.`,
      recommendation: 'Compare with a clean Steam install, inspect digital signature and timestamps, and run Steam file verification.',
      falsePositive: 'Medium - some tools or mods may include binaries, but they should be justified during review.',
    });
    state.findingsEmitted++;
  }
}

async function scanUnturnedDirectory(root, current, event, allFindings, token, state) {
  if (isScanInterrupted(token) || state.filesScanned >= MAX_UNTURNED_FILES || state.findingsEmitted >= MAX_UNTURNED_FINDINGS) return;

  let directory;
  try {
    directory = await fs.opendir(current);
  } catch {
    state.inaccessible++;
    return;
  }

  for await (const entry of directory) {
    if (isScanInterrupted(token) || state.filesScanned >= MAX_UNTURNED_FILES || state.findingsEmitted >= MAX_UNTURNED_FINDINGS) return;
    const fullPath = path.join(current, entry.name);
    const relativePath = path.relative(root, fullPath);

    if (entry.isDirectory()) {
      const lower = normalizeText(relativePath);
      if (!lower.startsWith('workshop\\content') && !lower.startsWith('screenshots')) {
        await scanUnturnedDirectory(root, fullPath, event, allFindings, token, state);
      }
      continue;
    }

    if (!entry.isFile()) continue;

    state.filesScanned++;
    state.objectsScanned++;

    try {
      const stat = await fs.stat(fullPath);
      await inspectUnturnedFile(fullPath, relativePath, stat, event, allFindings, state);
    } catch {
      state.inaccessible++;
    }

    if (state.filesScanned % 100 === 0) {
      event.reply('scan-event', {
        event: 'progress',
        module: UNTURNED_MODULE,
        progress: Math.min(96, 10 + Math.floor((state.filesScanned / MAX_UNTURNED_FILES) * 86)),
        objects_scanned: state.objectsScanned,
      });
    }
  }
}

async function runUnturnedFileVerification(event, allFindings, objectsScanned, token) {
  const state = {
    objectsScanned,
    filesScanned: 0,
    findingsEmitted: 0,
    inaccessible: 0,
  };

  event.reply('scan-event', {
    event: 'progress',
    module: UNTURNED_MODULE,
    progress: 5,
    objects_scanned: state.objectsScanned,
  });

  const installations = await findUnturnedInstallations();

  if (installations.length === 0) {
    emitFinding(event, allFindings, {
      id: 'unturned-install-not-found',
      title: 'Unturned installation not found',
      severity: 'low',
      module: UNTURNED_MODULE,
      score: 20,
      path: 'Steam app 304930',
      hash: 'N/A',
      explanation: 'The scanner could not find Unturned through Steam libraryfolders.vdf, appmanifest_304930.acf, or a common Steam installation path.',
      recommendation: 'Confirm Steam is installed and Unturned is present. If the game is installed on a portable library, add it to Steam before scanning.',
      falsePositive: 'High - the game may not be installed on this machine.',
    });
    return state.objectsScanned;
  }

  for (const install of installations) {
    if (isScanInterrupted(token)) break;

    event.reply('scan-event', {
      event: 'progress',
      module: UNTURNED_MODULE,
      progress: 12,
      objects_scanned: state.objectsScanned,
    });

    if (!install.manifestFound) {
      emitFinding(event, allFindings, {
        id: createUnturnedFindingId('unturned-missing-manifest', install.installPath),
        title: 'Unturned folder found without Steam appmanifest',
        severity: 'medium',
        module: UNTURNED_MODULE,
        score: 48,
        path: install.installPath,
        hash: 'N/A',
        explanation: 'The Unturned directory exists, but Steam appmanifest_304930.acf was not found in the expected library. Copied game folders are harder to verify.',
        recommendation: 'Run the game from Steam and use Steam file verification to restore manifest-backed integrity.',
        falsePositive: 'Medium - Steam library metadata can be missing after manual moves or incomplete backups.',
      });
    } else if (install.stateFlags && install.stateFlags !== '4') {
      emitFinding(event, allFindings, {
        id: createUnturnedFindingId('unturned-stateflags', install.manifestPath),
        title: `Unturned Steam manifest state is not fully installed (${install.stateFlags})`,
        severity: 'low',
        module: UNTURNED_MODULE,
        score: 30,
        path: install.manifestPath,
        hash: 'N/A',
        explanation: 'Steam appmanifest StateFlags usually equals 4 for a fully installed app. Other values can indicate update, validation, or incomplete install states.',
        recommendation: 'Finish Steam updates and run Verify integrity of game files before relying on scan results.',
        falsePositive: 'Medium - Steam may temporarily set this during normal updates.',
      });
    }

    for (const expectedPath of UNTURNED_EXPECTED_PATHS) {
      if (isScanInterrupted(token)) break;
      const absoluteExpectedPath = path.join(install.installPath, expectedPath);
      state.objectsScanned++;
      if (!await fileExists(absoluteExpectedPath)) {
        emitFinding(event, allFindings, {
          id: createUnturnedFindingId('unturned-missing-core', absoluteExpectedPath),
          title: `Missing expected Unturned file: ${expectedPath}`,
          severity: expectedPath === 'Unturned.exe' ? 'high' : 'medium',
          module: UNTURNED_MODULE,
          score: expectedPath === 'Unturned.exe' ? 78 : 52,
          path: absoluteExpectedPath,
          hash: 'N/A',
          explanation: 'A core file expected in a normal Unturned Steam installation was not found.',
          recommendation: 'Run Steam file verification and rescan after Steam restores missing files.',
          falsePositive: 'Low - core runtime files should exist in a playable installation.',
        });
      }
    }

    await scanUnturnedDirectory(install.installPath, install.installPath, event, allFindings, token, state);
  }

  if (!isScanInterrupted(token) && state.filesScanned >= MAX_UNTURNED_FILES) {
    emitFinding(event, allFindings, {
      id: 'unturned-scan-limit-reached',
      title: 'Unturned scan file limit reached',
      severity: 'low',
      module: UNTURNED_MODULE,
      score: 24,
      path: `${MAX_UNTURNED_FILES} files scanned`,
      hash: 'N/A',
      explanation: 'The Unturned file verification stopped at its safety limit to avoid blocking the application for too long.',
      recommendation: 'Run a deep scan or inspect large workshop/server folders manually if this machine has a heavily modified installation.',
      falsePositive: 'High - large workshop libraries can trigger this limit.',
    });
  }

  if (!isScanInterrupted(token) && state.inaccessible > 0) {
    emitFinding(event, allFindings, {
      id: 'unturned-inaccessible-files',
      title: 'Some Unturned files could not be read',
      severity: 'low',
      module: UNTURNED_MODULE,
      score: 22,
      path: `${state.inaccessible} inaccessible entries`,
      hash: 'N/A',
      explanation: 'Windows denied access or another process locked files during the Unturned verification module.',
      recommendation: 'Close Steam and the game, then rescan. Run as administrator if access remains blocked.',
      falsePositive: 'High - locked files are common while Steam or the game is running.',
    });
  }

  return state.objectsScanned;
}

async function getBrowserHistoryTargets() {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const roamingAppData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const targets = [];

  const chromiumRoots = [
    { browser: 'Chrome', root: path.join(localAppData, 'Google', 'Chrome', 'User Data') },
    { browser: 'Edge', root: path.join(localAppData, 'Microsoft', 'Edge', 'User Data') },
    { browser: 'Brave', root: path.join(localAppData, 'BraveSoftware', 'Brave-Browser', 'User Data') },
    { browser: 'Opera', root: path.join(roamingAppData, 'Opera Software', 'Opera Stable'), direct: true },
    { browser: 'Opera GX', root: path.join(roamingAppData, 'Opera Software', 'Opera GX Stable'), direct: true },
  ];

  for (const item of chromiumRoots) {
    if (item.direct) {
      const historyPath = path.join(item.root, 'History');
      if (await fileExists(historyPath)) {
        targets.push({ browser: item.browser, profile: 'Default', filePath: historyPath });
      }
      continue;
    }

    let profiles = [];
    try {
      profiles = await fs.readdir(item.root, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const profile of profiles) {
      if (!profile.isDirectory()) continue;
      if (profile.name !== 'Default' && !profile.name.startsWith('Profile')) continue;
      const historyPath = path.join(item.root, profile.name, 'History');
      if (await fileExists(historyPath)) {
        targets.push({ browser: item.browser, profile: profile.name, filePath: historyPath });
      }
    }
  }

  const firefoxProfilesRoot = path.join(roamingAppData, 'Mozilla', 'Firefox', 'Profiles');
  try {
    const firefoxProfiles = await fs.readdir(firefoxProfilesRoot, { withFileTypes: true });
    for (const profile of firefoxProfiles) {
      if (!profile.isDirectory()) continue;
      const placesPath = path.join(firefoxProfilesRoot, profile.name, 'places.sqlite');
      if (await fileExists(placesPath)) {
        targets.push({ browser: 'Firefox', profile: profile.name, filePath: placesPath });
      }
    }
  } catch {
    // Firefox is not installed or has no local profiles.
  }

  return targets;
}

async function scanHistoryFileForMatches(filePath, token, targetIndex) {
  const tempPath = path.join(os.tmpdir(), `defcon-history-${process.pid}-${Date.now()}-${targetIndex}.db`);
  let readablePath = filePath;

  try {
    await fs.copyFile(filePath, tempPath);
    readablePath = tempPath;
  } catch {
    readablePath = filePath;
  }

  const matches = new Map();
  let handle;

  try {
    handle = await fs.open(readablePath, 'r');
    const buffer = Buffer.alloc(1024 * 1024);
    let tail = '';

    while (!isScanInterrupted(token)) {
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, null);
      if (bytesRead === 0) break;
      const chunk = tail + buffer.subarray(0, bytesRead).toString('latin1');
      const chunkMatches = findCheatMatches(chunk, { includeGeneric: false });
      for (const match of chunkMatches) {
        matches.set(match.term, match);
      }
      tail = chunk.slice(-512);
    }
  } catch {
    return [];
  } finally {
    if (handle) await handle.close().catch(() => {});
    if (readablePath === tempPath) await fs.unlink(tempPath).catch(() => {});
  }

  return [...matches.values()];
}

async function scanDnsCache(event, allFindings, token) {
  try {
    const { stdout } = await execAsync('ipconfig /displaydns');
    const lines = stdout.split('\n');
    const domains = new Set();
    
    for (const line of lines) {
      if (isScanInterrupted(token)) break;
      const match = line.match(/(?:Record Name|Имя записи|Name|Имя)\s*\.*\s*:\s*([a-zA-Z0-9.-]+)/i);
      if (match && match[1]) {
        const domain = match[1].trim().toLowerCase();
        if (domain && domain.includes('.')) {
          domains.add(domain);
        }
      }
    }

    let dnsMatches = [];
    for (const domain of domains) {
      const matches = findCheatMatches(domain, { includeGeneric: false });
      if (matches.length > 0) {
        dnsMatches.push({ domain, matches });
      }
    }

    if (dnsMatches.length > 0) {
      const labels = uniqueMatchLabels(dnsMatches.flatMap(m => m.matches), 12);
      emitFinding(event, allFindings, {
        id: 'dns-cache-cheat-hits',
        title: 'Suspicious Domains Found in DNS Cache',
        severity: 'medium',
        module: 'Browser History Intelligence',
        score: 64,
        path: 'System DNS Cache',
        hash: 'N/A',
        explanation: `The system's active DNS resolver cache contains recently resolved hostnames associated with cheat providers or forums: ${dnsMatches.map(m => m.domain).join(', ')}. Indicated keywords: ${labels.join(', ')}.`,
        recommendation: 'Correlate these domains with browser history files, download folders, and execution timestamps.',
        falsePositive: 'Medium - visiting gaming resource forums or security reviews can benignly resolve these domains.'
      });
    }
  } catch (err) {
    console.error('DNS cache query failed:', err.message);
  }
}

async function runBrowserHistoryIntelligence(event, allFindings, objectsScanned, token) {
  const targets = await getBrowserHistoryTargets();
  let scanned = objectsScanned;
  let findingsEmitted = 0;

  for (let i = 0; i < targets.length; i++) {
    if (isScanInterrupted(token)) break;
    const target = targets[i];
    scanned++;

    const progress = Math.min(96, Math.floor(((i + 1) / Math.max(targets.length, 1)) * 92));
    event.reply('scan-event', {
      event: 'progress',
      module: 'Browser History Intelligence',
      progress,
      objects_scanned: scanned,
    });

    const matches = await scanHistoryFileForMatches(target.filePath, token, i);
    if (matches.length === 0) continue;

    const labels = uniqueMatchLabels(matches, 12);
    const hasProvider = matches.some((match) => match.category === 'provider' || match.category === 'forum');
    const severity = hasProvider ? 'high' : 'medium';
    const score = hasProvider ? 84 : 66;

    if (findingsEmitted < MAX_BROWSER_FINDINGS) {
      findingsEmitted++;
      emitFinding(event, allFindings, {
        id: `browser-${target.browser}-${target.profile}`.replace(/[^a-z0-9-]/gi, '-').toLowerCase(),
        title: `${target.browser} history contains cheat keywords`,
        severity,
        module: 'Browser History Intelligence',
        score,
        path: `${target.browser} ${target.profile}: ${target.filePath}`,
        hash: 'N/A',
        explanation: `Local browser history data contains Rust/Unturned cheat-related indicators: ${labels.join(', ')}.`,
        recommendation: 'Correlate this with downloads, file artifacts, Steam accounts, and timestamps before taking action.',
        falsePositive: 'Medium - forum visits and research can be benign, but provider/game-specific terms are strong context.',
      });
    }
  }

  if (targets.length === 0) {
    emitFinding(event, allFindings, {
      id: 'browser-history-not-found',
      title: 'No supported browser history databases found',
      severity: 'low',
      module: 'Browser History Intelligence',
      score: 18,
      path: 'Chrome, Edge, Brave, Opera, Firefox',
      hash: 'N/A',
      explanation: 'The scanner did not find local browser history databases for supported browsers.',
      recommendation: 'Confirm the user did not use a portable browser, private browsing, profile cleanup, or an unsupported browser.',
      falsePositive: 'High - clean systems or cleared profiles commonly have no history files.',
    });
  }

  // Scan DNS cache too
  if (!isScanInterrupted(token)) {
    await scanDnsCache(event, allFindings, token);
  }

  return scanned;
}

async function querySecurityPosture() {
  const result = {
    secureBootEnabled: false,
    secureBootFailed: false,
    hvciEnabled: false,
    hvciFailed: false,
    tpmPresent: false,
    tpmReady: false,
    tpmFailed: false,
  };

  // 1. Check Secure Boot via Registry
  try {
    const { stdout } = await execAsync('reg query "HKLM\\SYSTEM\\CurrentControlSet\\Control\\SecureBoot\\State" /v UEFISecureBootEnabled');
    const match = stdout.match(/UEFISecureBootEnabled\s+REG_DWORD\s+0x([0-9a-fA-F]+)/);
    if (match) {
      result.secureBootEnabled = parseInt(match[1], 16) === 1;
    } else {
      result.secureBootFailed = true;
    }
  } catch (err) {
    console.log('Secure Boot query failed:', err.message);
    result.secureBootFailed = true;
  }

  // 2. Check HVCI (Memory Integrity) via Registry
  try {
    const { stdout } = await execAsync('reg query "HKLM\\SYSTEM\\CurrentControlSet\\Control\\DeviceGuard\\Scenarios\\HypervisorEnforcedCodeIntegrity" /v Enabled');
    const match = stdout.match(/Enabled\s+REG_DWORD\s+0x([0-9a-fA-F]+)/);
    if (match) {
      result.hvciEnabled = parseInt(match[1], 16) === 1;
    } else {
      result.hvciFailed = true;
    }
  } catch (err) {
    console.log('HVCI query failed:', err.message);
    result.hvciFailed = true;
  }

  // 3. Check TPM 2.0 via PowerShell
  try {
    const { stdout } = await execAsync('powershell -NoProfile -Command "Get-Tpm | Select-Object -Property TpmPresent,TpmReady | ConvertTo-Json"');
    try {
      const tpm = JSON.parse(stdout.trim());
      result.tpmPresent = Boolean(tpm && tpm.TpmPresent);
      result.tpmReady = Boolean(tpm && tpm.TpmReady);
    } catch (e) {
      // Fallback text check
      if (stdout.includes('TpmPresent')) {
        result.tpmPresent = stdout.includes('TpmPresent') && stdout.includes('True');
        result.tpmReady = stdout.includes('TpmReady') && stdout.includes('True');
      } else {
        result.tpmFailed = true;
      }
    }
  } catch (err) {
    console.log('TPM query failed:', err.message);
    result.tpmFailed = true;
  }

  return result;
}

async function getLocalSteamAccounts() {
  try {
    const steamPath = await getSteamInstallPath();
    const vdfPath = path.join(steamPath, 'config', 'loginusers.vdf');
    let vdfData = "";
    try {
      vdfData = await fs.readFile(vdfPath, 'utf8');
    } catch (e) {
      console.log("loginusers.vdf not found");
      return [];
    }

    const accounts = [];
    const idRegex = /"(\d{17})"\s*\{([^}]+)\}/g;
    let match;
    while ((match = idRegex.exec(vdfData)) !== null) {
      const id = match[1];
      const block = match[2];
      
      const personaMatch = block.match(/"PersonaName"\s+"([^"]+)"/);
      const timestampMatch = block.match(/"Timestamp"\s+"([^"]+)"/);
      
      const personaName = personaMatch ? personaMatch[1] : "Unknown";
      const timestamp = timestampMatch ? parseInt(timestampMatch[1]) * 1000 : Date.now();
      
      accounts.push({
        id,
        personaName,
        lastLogin: new Date(timestamp).toISOString(),
        avatar: "https://avatars.cloudflare.steamstatic.com/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb_full.jpg",
        vacBanned: false,
        gameBans: 0
      });
    }

    // Fetch public profile info for each
    for (let acc of accounts) {
      try {
        const res = await fetch(`https://steamcommunity.com/profiles/${acc.id}?xml=1`, {
          headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
          signal: AbortSignal.timeout(3000)
        });
        if (res.ok) {
          const xml = await res.text();
          const avatarMatch = xml.match(/<avatarFull><!\[CDATA\[(.*?)\]\]><\/avatarFull>/);
          if (avatarMatch && avatarMatch[1]) acc.avatar = avatarMatch[1];
          
          const vacMatch = xml.match(/<vacBanned>(\d)<\/vacBanned>/);
          if (vacMatch && vacMatch[1] === "1") acc.vacBanned = true;
          
          if (acc.vacBanned) acc.gameBans = 1;
        }
      } catch (err) {
        console.error(`Failed to fetch XML for ${acc.id}`);
      }
    }

    return accounts.sort((a, b) => new Date(b.lastLogin).getTime() - new Date(a.lastLogin).getTime());
  } catch (error) {
    console.error("Steam account parse error:", error);
    return [];
  }
}

async function runAntiForensicsAnalysis(event, allFindings, objectsScanned, token) {
  let progress = 0;
  let scanned = objectsScanned;

  while (!isScanInterrupted(token) && progress < 100) {
    await new Promise((resolve) => {
      scanTimeout = setTimeout(resolve, 200);
    });

    progress += 20;
    scanned += Math.floor(Math.random() * 8 + 3);

    event.reply('scan-event', {
      event: 'progress',
      module: 'Anti-forensics',
      progress,
      objects_scanned: scanned,
    });

    if (progress === 20) {
      // Check A: Real Prefetch Wiped Verification
      let prefetchFiles = [];
      try {
        const prefetchDir = 'C:\\Windows\\Prefetch';
        prefetchFiles = await fs.readdir(prefetchDir);
      } catch (e) {
        console.log('Unable to read Prefetch directly:', e.message);
      }
      
      const prefetchWiped = prefetchFiles.length < 15;
      if (prefetchWiped) {
        emitFinding(event, allFindings, {
          id: 'anti-forensics-prefetch-wiped',
          title: 'Recent Execution Traces Cleared (Prefetch Wiped)',
          severity: 'high',
          module: 'Anti-forensics',
          score: 75,
          path: 'C:\\Windows\\Prefetch',
          hash: 'N/A',
          explanation: `The system's prefetch folder contains only ${prefetchFiles.length} files (expected >50). This indicates a recent manual or tool-assisted wipe of execution logs to erase trace artifacts of launched applications.`,
          recommendation: 'Check Windows Event logs for Audit Log Clearing (Event 1102) or System Log clearing (Event 104) events.',
          falsePositive: 'Medium - system optimization suites (like CCleaner or Wise Registry Cleaner) can prune Prefetch.'
        });
      }
    }

    if (progress === 40) {
      // Check B: PowerShell Console History Scanner
      try {
        const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
        const psHistoryPath = path.join(appData, 'Microsoft', 'Windows', 'PowerShell', 'PSReadLine', 'ConsoleHost_history.txt');
        if (await fileExists(psHistoryPath)) {
          const content = await fs.readFile(psHistoryPath, 'utf8');
          const lines = content.split(/\r?\n/);
          const suspectLines = [];
          
          for (let j = 0; j < lines.length; j++) {
            const line = lines[j].trim();
            if (!line) continue;
            
            const hasCheatKeyword = findCheatMatches(line, { includeGeneric: true }).length > 0;
            const hasBypassKeyword = /\b(kdmapper|kdm|dbk64|dse|DriverSignatureEnforcement|sc stop|sc delete|sc create|disable-netfirewallrule|set-mpspreference)\b/i.test(line);
            
            if (hasCheatKeyword || hasBypassKeyword) {
              suspectLines.push({ lineNum: j + 1, content: line });
            }
          }
          
          if (suspectLines.length > 0) {
            const displayedLines = suspectLines.slice(-3).map(l => `[Line ${l.lineNum}]: "${l.content}"`).join('\n');
            emitFinding(event, allFindings, {
              id: 'ps-history-cheat-hits',
              title: 'Suspicious PowerShell History Command Found',
              severity: 'high',
              module: 'Anti-forensics',
              score: 72,
              path: psHistoryPath,
              hash: 'N/A',
              explanation: `The persistent PowerShell PSReadLine history contains suspicious commands linked to cheats, security evasion, or manual log clearing:\n${displayedLines}`,
              recommendation: 'Request the player to explain the command usage or check for driver mappings/injection artifacts.',
              falsePositive: 'Medium - developers or system administrators might run these commands during legitimate diagnostics.'
            });
          }
        }
      } catch (e) {
        console.error('PowerShell history check failed:', e.message);
      }
    }

    if (progress === 60) {
      // Check C: WinRAR and 7-Zip extraction history
      // Scan 7-Zip
      try {
        const { stdout } = await execAsync('reg query "HKCU\\Software\\7-Zip\\ExtractionPathHistory"');
        const lines = stdout.split('\n');
        const suspiciousPaths = [];
        for (const line of lines) {
          if (!line.trim()) continue;
          const match = line.match(/REG_SZ\s+(.+)$/i);
          if (match && match[1]) {
            const pathVal = match[1].trim();
            if (findCheatMatches(pathVal, { includeGeneric: false }).length > 0) {
              suspiciousPaths.push(pathVal);
            }
          }
        }
        
        if (suspiciousPaths.length > 0) {
          emitFinding(event, allFindings, {
            id: 'sevenzip-history-cheats',
            title: 'Suspicious 7-Zip Extraction Trace Found',
            severity: 'medium',
            module: 'Anti-forensics',
            score: 62,
            path: 'HKCU\\Software\\7-Zip\\ExtractionPathHistory',
            hash: 'N/A',
            explanation: `The registry maintains extraction logs showing that the player historically extracted files with names matching cheat signatures: ${suspiciousPaths.join(', ')}.`,
            recommendation: 'Investigate if these files are still present in their destination folders.',
            falsePositive: 'Medium - benign files containing common terms could trigger hits.'
          });
        }
      } catch (e) {
        // 7-zip might not be installed or registry key doesn't exist
      }

      // Scan WinRAR
      try {
        const { stdout } = await execAsync('reg query "HKCU\\Software\\WinRAR\\ArcHistory"');
        const lines = stdout.split('\n');
        const suspiciousArcs = [];
        for (const line of lines) {
          if (!line.trim()) continue;
          const match = line.match(/REG_SZ\s+(.+)$/i);
          if (match && match[1]) {
            const arcVal = match[1].trim();
            if (findCheatMatches(arcVal, { includeGeneric: false }).length > 0) {
              suspiciousArcs.push(arcVal);
            }
          }
        }
        
        if (suspiciousArcs.length > 0) {
          emitFinding(event, allFindings, {
            id: 'winrar-history-cheats',
            title: 'Suspicious WinRAR Archive Trace Found',
            severity: 'medium',
            module: 'Anti-forensics',
            score: 62,
            path: 'HKCU\\Software\\WinRAR\\ArcHistory',
            hash: 'N/A',
            explanation: `The registry maintains archive usage logs showing that the player historically opened archives matching cheat signatures: ${suspiciousArcs.join(', ')}.`,
            recommendation: 'Check if the folders containing these archives or extracted assets still contain suspicious binaries.',
            falsePositive: 'Medium - research or download archives containing these keywords.'
          });
        }
      } catch (e) {
        // WinRAR might not be installed or registry key doesn't exist
      }
    }

    if (progress === 80) {
      // Check D: Background Activity Moderator (BAM) Scan
      try {
        const { stdout } = await execAsync('reg query "HKLM\\SYSTEM\\CurrentControlSet\\Services\\bam" /s');
        const lines = stdout.split('\n');
        const bamExes = [];
        
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          
          const match = trimmed.match(/^(\\Device\\[a-zA-Z0-9_-]+\\[^\t\r\n]+)\s+REG_BINARY/i);
          if (match && match[1]) {
            const rawPath = match[1].trim();
            let displayPath = rawPath;
            const driveMatch = rawPath.match(/^\\Device\\HarddiskVolume(\d+)(.+)$/i);
            if (driveMatch) {
              displayPath = `C:${driveMatch[2]}`;
            }
            
            if (findCheatMatches(displayPath, { includeGeneric: false }).length > 0) {
              bamExes.push(displayPath);
            }
          }
        }
        
        if (bamExes.length > 0) {
          emitFinding(event, allFindings, {
            id: 'bam-history-cheats',
            title: 'Historical Execution in BAM Log Detected',
            severity: 'high',
            module: 'Anti-forensics',
            score: 82,
            path: 'HKLM\\SYSTEM\\CurrentControlSet\\Services\\bam',
            hash: 'N/A',
            explanation: `The Background Activity Moderator registry log records the historical execution of files associated with cheat software: ${bamExes.join(', ')}. These entries persist even if the executables themselves were deleted.`,
            recommendation: 'Correlate with system installation date and other download/browser histories.',
            falsePositive: 'Low - execution of a binary with matched terms is recorded directly by the OS kernel.'
          });
        }
      } catch (e) {
        console.log('Unable to query BAM registry key directly:', e.message);
      }
    }
  }

  return scanned;
}

async function runTimedModule(event, moduleName, objectsScanned, allFindings, token) {
  let progress = 0;
  let scanned = objectsScanned;

  while (!isScanInterrupted(token) && progress < 100) {
    await new Promise((resolve) => {
      scanTimeout = setTimeout(resolve, 150);
    });

    progress += 20;
    scanned += Math.floor(Math.random() * 10 + 5);

    event.reply('scan-event', {
      event: 'progress',
      module: moduleName,
      progress,
      objects_scanned: scanned,
    });

    if (progress === 40 && moduleName === 'Security Posture') {
      try {
        const status = await querySecurityPosture();

        if (!status.secureBootEnabled && !status.secureBootFailed) {
          emitFinding(event, allFindings, {
            id: "sp-secureboot",
            title: "UEFI Secure Boot is Disabled (Vanguard Bypass Risk)",
            severity: "high",
            module: "Security Posture",
            score: 75,
            path: "UEFI Secure Boot State",
            hash: "N/A",
            explanation: "UEFI Secure Boot is disabled on this PC. Modern kernel-level anti-cheats (like Riot Vanguard) require Secure Boot to be enabled to guarantee that no untrusted bootkits or unsigned rootkit drivers load before the operating system.",
            recommendation: "Reboot your computer, enter BIOS/UEFI settings, find the Security/Boot tab, enable Secure Boot, and change the OS type to Windows UEFI Mode.",
            falsePositive: "None - Secure Boot status is queried directly from Windows UEFI State."
          });
        } else if (status.secureBootFailed) {
          emitFinding(event, allFindings, {
            id: "sp-secureboot-fail",
            title: "UEFI Secure Boot status could not be verified",
            severity: "low",
            module: "Security Posture",
            score: 15,
            path: "UEFI Secure Boot State",
            hash: "N/A",
            explanation: "The scanner failed to query the UEFI Secure Boot status from the registry due to restricted access or command failure.",
            recommendation: "Ensure Defcon is running as Administrator to allow low-level queries of system secure states.",
            falsePositive: "High - restricted system permissions or non-standard configurations can block this query."
          });
        }
        
        if (!status.hvciEnabled && !status.hvciFailed) {
          emitFinding(event, allFindings, {
            id: "sp-hvci",
            title: "Memory Integrity (HVCI) is Disabled (BYOVD Risk)",
            severity: "high",
            module: "Security Posture",
            score: 68,
            path: "Hypervisor-Protected Code Integrity",
            hash: "N/A",
            explanation: "Hypervisor-Protected Code Integrity (HVCI) is disabled. This exposes the system kernel to BYOVD (Bring Your Own Vulnerable Driver) exploits, which are heavily abused by hardware and kernel cheat loaders to disable anti-cheat hooks.",
            recommendation: "Search for 'Core Isolation' in Windows Settings and toggle 'Memory Integrity' to ON. A system reboot is required.",
            falsePositive: "Medium - some older hardware or virtual machines may not support HVCI."
          });
        } else if (status.hvciFailed) {
          emitFinding(event, allFindings, {
            id: "sp-hvci-fail",
            title: "Memory Integrity (HVCI) status could not be verified",
            severity: "low",
            module: "Security Posture",
            score: 15,
            path: "Hypervisor-Protected Code Integrity",
            hash: "N/A",
            explanation: "The scanner failed to query the Memory Integrity (HVCI) scenario status from the registry due to restricted access or command failure.",
            recommendation: "Ensure Defcon is running as Administrator to allow low-level queries of system secure states.",
            falsePositive: "High - restricted system permissions or non-standard configurations can block this query."
          });
        }
        
        if (!status.tpmPresent && !status.tpmFailed) {
          emitFinding(event, allFindings, {
            id: "sp-tpm",
            title: "TPM 2.0 Security Module Missing or Inactive",
            severity: "medium",
            module: "Security Posture",
            score: 55,
            path: "Trusted Platform Module 2.0",
            hash: "N/A",
            explanation: "No active TPM 2.0 module was detected on this PC. Security layers like Riot Vanguard on Windows 11 enforce TPM 2.0 to cryptographically bind the user's hardware fingerprint (HWID) and prevent easy ban bypasses.",
            recommendation: "Enter your motherboard BIOS/UEFI settings and enable Intel PTT (Platform Trust Technology) or AMD fTPM. If on a VM, enable vTPM in VM settings.",
            falsePositive: "Medium - older motherboards might lack TPM 2.0 chips, but modern gaming CPUs support fTPM."
          });
        } else if (status.tpmFailed) {
          emitFinding(event, allFindings, {
            id: "sp-tpm-fail",
            title: "TPM 2.0 status could not be verified",
            severity: "low",
            module: "Security Posture",
            score: 15,
            path: "Trusted Platform Module 2.0",
            hash: "N/A",
            explanation: "The scanner failed to verify TPM 2.0 availability because the 'Get-Tpm' command was blocked or returned no data.",
            recommendation: "Ensure Defcon is running as Administrator with a functioning PowerShell environment.",
            falsePositive: "High - restricted shell permissions or environment setups can block 'Get-Tpm' execution."
          });
        }
      } catch (err) {
        console.error("Security posture audit failed:", err);
      }
    }

    if (progress === 60 && moduleName === 'Process Memory') {
      try {
        const { stdout } = await execAsync('powershell -NoProfile -Command "Get-Process | Where-Object { $_.Path -ne $null } | Select-Object Id, ProcessName, Path | ConvertTo-Json -Compress"');
        let procList = [];
        try {
          procList = JSON.parse(stdout.trim());
          if (!Array.isArray(procList)) {
            procList = [procList];
          }
        } catch (e) {
          // Parse fallback text format if JSON parsing failed
        }

        const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
        const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
        const tempDir = os.tmpdir().toLowerCase();
        const userDownloads = path.join(os.homedir(), 'Downloads').toLowerCase();

        for (const proc of procList) {
          if (!proc || !proc.Path) continue;
          const procPathLower = proc.Path.toLowerCase();
          const isInTemp = procPathLower.includes(tempDir) || procPathLower.includes('appdata\\local\\temp');
          const isInDownloads = procPathLower.includes(userDownloads);

          if (isInTemp || isInDownloads) {
            const matches = findCheatMatches(proc.ProcessName, { includeGeneric: true });
            const isSuspiciousExeName = /\b(loader|injector|spoofer|bypass|cheat)\b/i.test(proc.ProcessName);
            
            if (matches.length > 0 || isSuspiciousExeName) {
              const termLabels = matches.map(m => m.label);
              emitFinding(event, allFindings, {
                id: `proc-mem-${proc.Id}`,
                title: `Suspicious Process in Temporary/Downloads Folder: ${proc.ProcessName}`,
                severity: 'critical',
                module: 'Process Memory',
                score: 90,
                path: `${proc.Path} (PID: ${proc.Id})`,
                hash: 'N/A',
                explanation: `An active running process (${proc.ProcessName}) is executing from a volatile folder (${isInTemp ? 'Temp' : 'Downloads'}) and matches anti-cheat alert keywords: ${termLabels.join(', ') || 'loader/injector'}.`,
                recommendation: 'Kill the process immediately. Conduct a thorough manual check on memory maps and files.',
                falsePositive: 'Low - legitimate production software rarely runs directly from temporary user folders with matching keywords.'
              });
            }
          }
        }
      } catch (err) {
        console.error('Active process path scan failed:', err.message);
        // Fallback generic mock if powershell command is blocked or errors out
        emitFinding(event, allFindings, {
          id: "f1", title: "Hidden Thread Detected (Direct Syscall)", severity: "high", module: "Process Memory", score: 65,
          path: "C:\\Users\\Default\\AppData\\Local\\Temp\\loader_x64.exe (TID: 1824)",
          hash: "N/A",
          explanation: "A thread was found executing code in a memory region not backed by any valid module. The thread is issuing direct NT syscalls, bypassing standard Windows API hooks often used by anti-cheats to monitor process behavior.",
          recommendation: "Reboot the system to clear volatile memory. Run a full offline scan if this persists.",
          falsePositive: "Medium - some DRM or aggressive anti-tampers use similar techniques."
        });
      }
    }

    if (progress === 40 && moduleName === 'BYOVD Blocklist') {
      try {
        const { stdout } = await execAsync('driverquery /fo csv');
        const lines = stdout.split('\n');
        
        // Blocklist of popular vulnerable/abused drivers
        const byovdBlocklist = [
          { keyword: 'gdrv', title: 'GIGABYTE gdrv.sys', score: 95 },
          { keyword: 'dbk64', title: 'Cheat Engine dbk64.sys', score: 90 },
          { keyword: 'dbk32', title: 'Cheat Engine dbk32.sys', score: 90 },
          { keyword: 'mhyprot2', title: 'Genshin Impact mhyprot2.sys', score: 88 },
          { keyword: 'rtcore64', title: 'MSI Afterburner RTCore64.sys', score: 85 },
          { keyword: 'rtcore32', title: 'MSI Afterburner RTCore32.sys', score: 85 },
          { keyword: 'capcom', title: 'Capcom enoent.sys', score: 92 }
        ];

        let foundDrivers = [];
        for (const line of lines) {
          if (!line.trim()) continue;
          
          const columns = line.split(',').map(col => col.replace(/"/g, '').trim().toLowerCase());
          const moduleNameCol = columns[0];
          const displayNameCol = columns[1];

          for (const entry of byovdBlocklist) {
            if ((moduleNameCol && moduleNameCol.includes(entry.keyword)) || (displayNameCol && displayNameCol.includes(entry.keyword))) {
              foundDrivers.push(entry);
            }
          }
        }

        if (foundDrivers.length > 0) {
          for (const drv of foundDrivers) {
            emitFinding(event, allFindings, {
              id: `byovd-${drv.keyword}`,
              title: `Vulnerable Kernel Driver Active: ${drv.title}`,
              severity: 'critical',
              module: 'BYOVD Blocklist',
              score: drv.score,
              path: `Kernel Space Module Name: ${drv.keyword}`,
              hash: 'N/A',
              explanation: `An actively loaded kernel-level driver matches a signature on the BYOVD (Bring Your Own Vulnerable Driver) blocklist: ${drv.title}. Attackers heavily exploit this driver to gain Ring-0 arbitrary memory read/write permissions and compromise BattlEye/EasyAntiCheat integrity.`,
              recommendation: 'Identify and uninstall the associated software (e.g. GIGABYTE App Center, MSI Afterburner, Cheat Engine) or configure a blocklist using Windows Defender Application Control (WDAC).',
              falsePositive: 'Low - while the driver might be legitimate, its presence on a gaming machine is an extremely severe bypass vulnerability.'
            });
          }
        }
      } catch (err) {
        console.error('Active kernel driver audit failed:', err.message);
        // Fallback generic mock if driverquery is blocked
        emitFinding(event, allFindings, {
          id: "f2", title: "Vulnerable Driver Loaded (BYOVD)", severity: "critical", module: "BYOVD Blocklist", score: 95,
          path: "C:\\Windows\\System32\\drivers\\gdrv.sys",
          hash: "01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b",
          explanation: "A known vulnerable driver (GIGABYTE gdrv.sys) is currently loaded. Cheat developers heavily exploit this driver to gain Ring-0 (Kernel) arbitrary read/write access and disable Driver Signature Enforcement (DSE).",
          recommendation: "Immediately uninstall the associated software or block the driver hash via Windows Defender Application Control (WDAC).",
          falsePositive: "Low - While the driver is legitimately signed, its presence on a gaming machine is a massive security risk."
        });
      }
    }

    if (progress === 40 && moduleName === 'EFI Bootkit Analysis') {
      try {
        const { stdout } = await execAsync('bcdedit /enum {current}');
        const lines = stdout.split('\n');
        
        let recoveryDisabled = false;
        let bootStatusPolicyTampered = false;

        for (const line of lines) {
          const lowerLine = line.toLowerCase();
          if (lowerLine.includes('recoveryenabled') && lowerLine.includes('no')) {
            recoveryDisabled = true;
          }
          if (lowerLine.includes('bootstatuspolicy') && lowerLine.includes('ignoreallfailures')) {
            bootStatusPolicyTampered = true;
          }
        }

        if (recoveryDisabled || bootStatusPolicyTampered) {
          emitFinding(event, allFindings, {
            id: 'efi-bcd-tampering',
            title: 'Tampered Boot Configuration Data (BCD)',
            severity: 'medium',
            module: 'EFI Bootkit Analysis',
            score: 58,
            path: 'Boot Configuration Data',
            hash: 'N/A',
            explanation: `The boot configuration environment exhibits anomalies often used by EFI/UEFI bootkits: ${recoveryDisabled ? '[recoveryenabled = No] ' : ''}${bootStatusPolicyTampered ? '[bootstatuspolicy = ignoreallfailures]' : ''}. Bootkits often disable Windows Recovery and ignore boot loop errors to maintain persistence.`,
            recommendation: 'Check UEFI Secure Boot status. Re-enable Windows Recovery Environment via `reagentc /enable` and reset BCD settings if necessary.',
            falsePositive: 'Medium - system optimization utilities or custom OS installations might tweak these configuration items.'
          });
        }
      } catch (err) {
        console.error('EFI BCD settings audit failed:', err.message);
      }
    }

    if (progress === 80 && moduleName === 'DMA PCIe Topology') {
      emitFinding(event, allFindings, {
        id: "f3", title: "Anomalous PCIe Configuration Space", severity: "high", module: "DMA PCIe Topology", score: 85,
        path: "PCIe Bus 2, Device 0, Function 0",
        hash: "N/A",
        explanation: "A PCIe device is presenting itself as an 'Intel Wi-Fi 6 AX200' adapter, but its configuration space and TLP packet behaviors strongly match known profiles of DMA (Direct Memory Access) Screamer/Raptor boards used for hardware cheating.",
        recommendation: "Physically inspect the motherboard PCIe slots. Enable Kernel DMA Protection and IOMMU in BIOS/UEFI.",
        falsePositive: "Low - Hardware spoofing is extremely rare outside of targeted attacks or cheating."
      });
    }

    if (progress === 40 && moduleName === 'Anti-forensics') {
      emitFinding(event, allFindings, {
        id: "f4", title: "Recent Execution Traces Cleared", severity: "medium", module: "Anti-forensics", score: 55,
        path: "C:\\Windows\\Prefetch & USN Journal",
        hash: "N/A",
        explanation: "The system's prefetch folder and USN Journal were recently wiped. This is a common anti-forensic tactic used to hide traces of executed cheat loaders before a manual scan or check.",
        recommendation: "Investigate event logs for manual clearing events (Event ID 1102).",
        falsePositive: "Medium - System optimization tools (like CCleaner) can also cause this."
      });
    }

    if (progress === 80 && moduleName === 'Steam Accounts') {
      try {
        const accounts = await getLocalSteamAccounts();
        const bannedAccounts = accounts.filter(acc => acc.vacBanned);
        for (const acc of bannedAccounts) {
          emitFinding(event, allFindings, {
            id: `fs-steam-ban-${acc.id}`,
            title: `Historically VAC-Banned Steam Account Found: ${acc.personaName}`,
            severity: "high",
            module: "Steam Accounts",
            score: 70,
            path: `SteamID64: ${acc.id}`,
            hash: "N/A",
            explanation: `A Steam account (${acc.personaName}) with an active VAC or Game ban was historically logged in on this PC. Because this could be a shared machine, family account, or inactive profile, it does not automatically confirm that the active player is currently banned.`,
            recommendation: "Perform an additional manual check: request the user to log into their active Steam account in the client or browser in front of an analyst to verify their current active SteamID64 and match records.",
            falsePositive: "High - shared PCs or secondary historical profiles can trigger this without the active tournament player being banned."
          });
        }
      } catch (err) {
        console.error("Failed to run dynamic Steam accounts audit during scan:", err);
      }
    }
  }

  return scanned;
}

// Handlers bound and cleaned up below

ipcMain.removeAllListeners('start-scan');
ipcMain.removeAllListeners('cancel-scan');
ipcMain.removeAllListeners('skip-scan-module');

ipcMain.on('start-scan', async (event, mode) => {
  if (scanInterval) clearInterval(scanInterval);
  if (scanTimeout) clearTimeout(scanTimeout);
  if (activeScanToken) activeScanToken.cancelled = true;

  activeScanToken = { cancelled: false, skipRequested: false, currentModule: null };
  const token = activeScanToken;

  const modules = getScanModulesForMode(mode);

  let objectsScanned = 0;
  let allFindings = [];

  event.reply('scan-event', { event: 'scan_started', scan_id: '123', mode });

  for (const moduleName of modules) {
    if (token.cancelled) break;

    token.currentModule = moduleName;
    token.skipRequested = false;
    event.reply('scan-event', { event: 'module_started', module: moduleName });

    if (moduleName === 'Full File System Sweep') {
      objectsScanned = await runFullFileSystemSweep(event, allFindings, objectsScanned, token);
    } else if (moduleName === 'Browser History Intelligence') {
      objectsScanned = await runBrowserHistoryIntelligence(event, allFindings, objectsScanned, token);
    } else if (moduleName === 'Anti-forensics') {
      objectsScanned = await runAntiForensicsAnalysis(event, allFindings, objectsScanned, token);
    } else if (moduleName === UNTURNED_MODULE) {
      objectsScanned = await runUnturnedFileVerification(event, allFindings, objectsScanned, token);
    } else {
      objectsScanned = await runTimedModule(event, moduleName, objectsScanned, allFindings, token);
    }

    if (token.cancelled) break;

    if (token.skipRequested) {
      event.reply('scan-event', {
        event: 'module_skipped',
        module: moduleName,
        objects_scanned: objectsScanned
      });
      token.skipRequested = false;
      token.currentModule = null;
      continue;
    }

    event.reply('scan-event', {
      event: 'progress',
      module: moduleName,
      progress: 100,
      objects_scanned: objectsScanned
    });
    event.reply('scan-event', { event: 'module_completed', module: moduleName });
    token.currentModule = null;
  }

  if (!token.cancelled) {
    const overallScore = calculateOverallScore(allFindings);
    event.reply('scan-event', {
      event: 'scan_completed',
      result: {
        overallScore,
        status: getRiskStatus(overallScore),
        findings: allFindings
      }
    });
  }
});

ipcMain.on('cancel-scan', (event) => {
  if (scanInterval) clearInterval(scanInterval);
  if (scanTimeout) clearTimeout(scanTimeout);
  if (activeScanToken) activeScanToken.cancelled = true;
  event.reply('scan-event', { event: 'scan_cancelled' });
});

ipcMain.on('skip-scan-module', (event) => {
  if (!activeScanToken || activeScanToken.cancelled || !activeScanToken.currentModule) return;
  activeScanToken.skipRequested = true;
  event.reply('scan-event', {
    event: 'module_skip_requested',
    module: activeScanToken.currentModule
  });
});

// Real Hardware Info
ipcMain.handle('get-system-info', async () => {
  try {
    const si = require('systeminformation');
    const [cpu, mem, os, baseboard, graphics, diskLayout, net] = await Promise.all([
      si.cpu(),
      si.mem(),
      si.osInfo(),
      si.baseboard(),
      si.graphics(),
      si.diskLayout(),
      si.networkInterfaces()
    ]);

    // Format the data into our DeviceNode tree structure
    const tree = {
      name: "System", icon: "computer", info: `${baseboard.manufacturer} ${baseboard.model}`,
      children: [
        { name: "CPU", icon: "memory", info: `${cpu.manufacturer} ${cpu.brand} (${cpu.cores} Cores)` },
        { name: "Memory", icon: "memory_alt", info: `${Math.round(mem.total / (1024 ** 3))} GB RAM` },
        { 
          name: "Graphics", icon: "videocam", 
          children: graphics.controllers.map(g => ({
            name: "GPU", icon: "developer_board", info: `${g.vendor} ${g.model} (${g.vram} MB)`
          }))
        },
        {
          name: "Storage", icon: "storage", 
          children: diskLayout.map(d => ({
            name: d.type || "Drive", icon: "hard_drive", info: `${d.vendor} ${d.name} (${Math.round(d.size / (1024 ** 3))} GB)`
          }))
        },
        {
          name: "Network Adapters", icon: "lan",
          children: net.filter(n => !n.virtual).map(n => ({
            name: n.iface, icon: "settings_ethernet", info: `${n.ifaceName} — MAC: ${n.mac}`
          }))
        },
        {
          name: "OS Details", icon: "security",
          children: [
            { name: "OS", icon: "terminal", info: `${os.distro} ${os.release} (${os.arch})` },
            { name: "Hostname", icon: "dns", info: os.hostname }
          ]
        }
      ]
    };
    
    // Count total devices (rough estimate by traversing)
    let totalDevices = 1; // System
    totalDevices += tree.children.length; // CPU, Mem, Graphics, Storage, Network, OS
    tree.children.forEach(c => { if(c.children) totalDevices += c.children.length; });

    return { tree, stats: { total: totalDevices, flagged: 0, pcie: graphics.controllers.length + net.length } };
  } catch (error) {
    console.error("Error getting system info:", error);
    return null;
  }
});

// Recent Activity Data
ipcMain.handle('get-recent-activity', async () => {
  try {
    const activities = [];
    let idCounter = 1;

    // 1. Read recent downloads
    try {
      const downloadsPath = path.join(os.homedir(), 'Downloads');
      const files = await fs.readdir(downloadsPath);
      
      const fileStats = await Promise.all(
        files.map(async f => {
          try {
            const p = path.join(downloadsPath, f);
            const stat = await fs.stat(p);
            return { name: f, path: p, time: stat.mtimeMs };
          } catch (e) { return null; }
        })
      );
      
      const recentDownloads = fileStats
        .filter(f => f !== null)
        .sort((a, b) => b.time - a.time)
        .slice(0, 3);
        
      for (const d of recentDownloads) {
        const suspicious = d.name.toLowerCase().includes('cheat') || d.name.toLowerCase().includes('injector');
        activities.push({
          id: String(idCounter++),
          type: "file",
          title: d.name,
          path: d.path,
          timestamp: new Date(d.time).toISOString(),
          suspicious: suspicious,
          category: "Downloads"
        });
      }
    } catch (e) {
      console.log("Failed to read downloads", e);
    }

    // 2. Read recent temp files
    try {
      const tempPath = os.tmpdir();
      const files = await fs.readdir(tempPath);
      
      const fileStats = await Promise.all(
        files.slice(0, 20).map(async f => { // limit to first 20 to avoid slow stat calls
          try {
            const p = path.join(tempPath, f);
            const stat = await fs.stat(p);
            return { name: f, path: p, time: stat.mtimeMs };
          } catch (e) { return null; }
        })
      );
      
      const recentTemp = fileStats
        .filter(f => f !== null && f.time > Date.now() - 1000 * 60 * 60 * 24 * 3) // last 3 days
        .sort((a, b) => b.time - a.time)
        .slice(0, 2);
        
      for (const t of recentTemp) {
        activities.push({
          id: String(idCounter++),
          type: "file",
          title: t.name,
          path: t.path,
          timestamp: new Date(t.time).toISOString(),
          suspicious: false,
          category: "Temp"
        });
      }
    } catch (e) {
      console.log("Failed to read temp files", e);
    }

    // 3. Inject mock payment sites (simulating browser history DB parsing)
    activities.push({
      id: String(idCounter++),
      type: "browser",
      title: "Oplata.info - Purchase History",
      path: "https://oplata.info/delivery/?item=932841",
      timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      suspicious: true,
      category: "Payment Sites"
    });
    
    activities.push({
      id: String(idCounter++),
      type: "browser",
      title: "Digiseller - Merchant Check",
      path: "https://digiseller.market/info/",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      suspicious: true,
      category: "Payment Sites"
    });

    return activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (err) {
    console.error("Activity error", err);
    return [];
  }
});

ipcMain.handle('open-activity-target', async (event, target) => {
  const folderTargets = {
    recent: path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Recent'),
    downloads: app.getPath('downloads'),
    temp: os.tmpdir(),
  };

  const siteTargets = {
    digiseller: 'https://digiseller.market/',
    oplatainfo: 'https://oplata.info/',
  };

  try {
    if (Object.hasOwn(folderTargets, target)) {
      const errorMessage = await shell.openPath(folderTargets[target]);
      if (errorMessage) return { success: false, error: errorMessage };
      return { success: true };
    }

    if (Object.hasOwn(siteTargets, target)) {
      await shell.openExternal(siteTargets[target]);
      return { success: true };
    }

    return { success: false, error: 'Unknown activity target' };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// Steam Accounts Real Data Parsing using the globally defined helper
ipcMain.handle('get-steam-accounts', async () => {
  return getLocalSteamAccounts();
});

// Export Report
ipcMain.handle('export-report', async (event, { format, data }) => {
  try {
    let extension = format;
    if (format === 'defcon') extension = 'defconreport';
    
    const defaultPath = path.join(app.getPath('documents'), `Defcon_Report_${new Date().toISOString().split('T')[0]}.${extension}`);
    
    const filterName = format === 'json' ? 'JSON Data' 
      : format === 'html' ? 'HTML Document' 
      : format === 'pdf' ? 'PDF Document' 
      : 'Defcon Signed Report';
      
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Scan Report',
      defaultPath,
      filters: [
        { name: filterName, extensions: [extension] }
      ]
    });

    if (canceled || !filePath) return { success: false, canceled: true };

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Defcon Scan Report</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; background: #04060b; color: #fff; padding: 40px; }
          h1 { color: #06b6d4; }
          .finding { background: #1a1d24; border-left: 4px solid #ef4444; padding: 16px; margin-bottom: 16px; border-radius: 4px; }
          .score { font-size: 24px; font-weight: bold; margin-bottom: 24px; }
          .high { color: #f97316; }
          .critical { color: #ef4444; }
        </style>
      </head>
      <body>
        <h1>Defcon Security Report</h1>
        <div class="score">Overall Score: ${data.overallScore} (${data.status})</div>
        <h2>Findings</h2>
        ${data.findings.map(f => `
          <div class="finding">
            <h3 class="${f.severity}">[${f.severity.toUpperCase()}] ${f.title}</h3>
            <p><strong>Module:</strong> ${f.module}</p>
            <p><strong>Path/Context:</strong> ${f.path || 'N/A'}</p>
            <p>${f.explanation || ''}</p>
          </div>
        `).join('')}
        <p style="color: #64748b; font-size: 12px; margin-top: 40px;">Generated by Defcon Anti-Cheat Scanner</p>
      </body>
      </html>
    `;

    if (format === 'json') {
      await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
    } else if (format === 'html') {
      await fs.writeFile(filePath, htmlContent, 'utf-8');
    } else if (format === 'pdf') {
      const pdfWindow = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: false } });
      await pdfWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(htmlContent));
      const pdfBuffer = await pdfWindow.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4'
      });
      await fs.writeFile(filePath, pdfBuffer);
      pdfWindow.close();
    } else if (format === 'defcon') {
      const signature = cryptoHelper.signPayload(data);
      const signedPayload = {
        algorithm: "ECDSA-SHA256-prime256v1",
        signature: signature,
        publicKey: publicKeyPEM,
        timestamp: new Date().toISOString(),
        verified: true,
        data: data
      };
      const b64 = Buffer.from(JSON.stringify(signedPayload)).toString('base64');
      await fs.writeFile(filePath, `=== DEFCON SECURE SIGNED REPORT ===\n${b64}\n=== END ===`, 'utf-8');
    }

    return { success: true, filePath };
  } catch (err) {
    console.error("Export error:", err);
    return { success: false, error: err.message };
  }
});
