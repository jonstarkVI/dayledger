'use strict';

const nativeRequests = new Map();
let nativeId = 0;
const android = window.DayLedgerNative;
const androidBridgeVersion = android ? Number(/\bDayLedgerAndroid\/(\d+)\b/.exec(navigator.userAgent)?.[1]) || 0 : 0;
if (android) android.onmessage = event => {
  const response = JSON.parse(event.data);
  nativeRequests.get(response.id)?.(response);
};

function nativeCall(action, args = {}) {
  return new Promise((resolve, reject) => {
    if (!android) { reject(new Error('Open Day Ledger in the Android app.')); return; }
    const id = ++nativeId;
    const timeout = setTimeout(() => finish({error: 'Android did not respond. Try again.'}), 120000);
    function finish(response) {
      clearTimeout(timeout);
      nativeRequests.delete(id);
      if (response.error) reject(new Error(response.error));
      else resolve(response.value);
    }
    nativeRequests.set(id, finish);
    try { android.postMessage(JSON.stringify({id, action, ...args})); }
    catch (error) { finish({error: error.message}); }
  });
}

const drive = {
  token: null, owner: null, email: '', ready: false, busy: false, message: 'Connect Google Drive to save entries.',
  cache: new Map(), uncertain: null, deleted: new Set(), tracks: new Map(), lastRead: 0
};
const driveApi = 'https://www.googleapis.com/drive/v3';
const uploadApi = 'https://www.googleapis.com/upload/drive/v3/files';
const journalPrefix = 'dayledger-android-op-';
const androidOwnerKey = 'dl_android_drive_owner';
let lastReconnect = 0;

function savedDriveOwner() {
  if (!android) return webSession()?.owner;
  if (androidBridgeVersion < 4) return null;
  try { return localStorage.getItem(androidOwnerKey); } catch { return null; }
}

function rememberAndroidOwner(owner) {
  if (androidBridgeVersion < 4) return;
  try {
    if (owner) localStorage.setItem(androidOwnerKey,owner);
    else localStorage.removeItem(androidOwnerKey);
  } catch { /* storage may be unavailable */ }
}

async function driveRequest(url, options = {}) {
  if (!drive.token) throw new Error('Connect Google Drive first.');
  const timer = new AbortController();
  const timeout = setTimeout(() => timer.abort(), 20000);
  try {
    const response = await fetch(url, {
      ...options, signal: timer.signal, cache: 'no-store', redirect: 'error', credentials: 'omit',
      headers: {...options.headers, Authorization: 'Bearer ' + drive.token}
    });
    if (response.status === 401) {
      if (!android) storeWebSession(null);
      drive.token = null;
      throw new Error('Drive access expired. Reconnect in Settings.');
    }
    if (!response.ok) {
      const error = new Error('Google Drive returned an error (' + response.status + ').');
      error.status = response.status;
      throw error;
    }
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError' || error instanceof TypeError) {
      throw new Error('Could not reach Google Drive. Check your connection.');
    }
    throw error;
  } finally { clearTimeout(timeout); }
}

async function driveFiles(query) {
  const files = [];
  const params = new URLSearchParams({
    spaces: 'appDataFolder', q: 'trashed=false and (' + query + ')',
    fields: 'nextPageToken,files(id,name,createdTime,appProperties)', pageSize: '1000'
  });
  do {
    const page = await driveRequest(driveApi + '/files?' + params);
    files.push(...(page.files || []));
    if (!page.nextPageToken) break;
    params.set('pageToken', page.nextPageToken);
  } while (true);
  return files.sort((a, b) => a.createdTime.localeCompare(b.createdTime) || a.id.localeCompare(b.id));
}

const readDriveFile = id => driveRequest(driveApi + '/files/' + encodeURIComponent(id) + '?alt=media');

// Store short changes in private Drive metadata so list pages can carry the journal
// in bulk. Larger changes use the file body, which is also the fallback for earlier files.
function operationProperties(json) {
  const bytes = new TextEncoder().encode(json);
  if (bytes.length > 2400) return {};
  const chunks = btoa(String.fromCharCode(...bytes)).match(/.{1,112}/g);
  return Object.fromEntries(chunks.map((chunk, i) => ['op' + String(i).padStart(2, '0'), chunk]));
}

async function readOperation(file) {
  if (file.appProperties?.op00) {
    const encoded = Object.keys(file.appProperties).filter(key => /^op\d\d$/.test(key)).sort()
      .map(key => file.appProperties[key]).join('');
    try {
      return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0))));
    } catch (error) { /* fall back to the authoritative file body */ }
  }
  return readDriveFile(file.id);
}
const plainObject = value => value && typeof value === 'object' && !Array.isArray(value);
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && key(pk(value)) === value;
const validId = value => typeof value === 'string' && /^[\w-]{1,128}$/.test(value);

function cleanEntry(entry) {
  if (!plainObject(entry) || !validId(entry.id) || !validDate(entry.d)
      || !Number.isInteger(entry.s) || !Number.isInteger(entry.e)
      || entry.s < 0 || entry.e > 1440 || entry.e <= entry.s) return null;
  return {id: entry.id, d: entry.d, s: entry.s, e: entry.e,
    c: cleanName(entry.c ?? '') || 'Other', n: String(entry.n ?? '').slice(0, 120)};
}

function cleanUsage(data) {
  if (!plainObject(data) || !Array.isArray(data.apps)) return null;
  const apps = data.apps.filter(app => plainObject(app) && typeof app.n === 'string'
    && Number.isInteger(app.m) && app.m > 0 && app.m <= 1500)
    .map(app => ({n: app.n.slice(0, 100), m: app.m, s: app.s === true}));
  return {t: Number.isInteger(data.t) && data.t >= 0 && data.t <= 1500 ? data.t : 0, apps};
}

function applyOperation(state, op) {
  if (!plainObject(op) || op.version !== 1 || !validId(op.id)) {
    throw new Error('A Day Ledger Android Drive record has an unsupported format.');
  }
  if (op.type === 'entry') {
    const entry = cleanEntry(op.entry);
    if (!entry) throw new Error('An Android Drive entry is invalid.');
    if (!state.deleted.has(entry.id)) state.entries.set(entry.id, entry);
  } else if (op.type === 'delete' && validId(op.entryId)) {
    state.entries.delete(op.entryId);
    state.deleted.add(op.entryId);
  } else if (op.type === 'category' && cleanName(op.name ?? '') === op.name && op.name
      && op.name.toLowerCase() !== 'other' && hexOk(op.color)) {
    state.cats.set(op.name.toLowerCase(), {n: op.name, c: op.color});
  } else if (op.type === 'remove-category' && typeof op.name === 'string' && op.name.toLowerCase() !== 'other') {
    const name = op.name.toLowerCase();
    state.cats.delete(name);
    for (const entry of state.entries.values()) {
      if (entry.c.toLowerCase() === name) entry.c = 'Other';
    }
  } else if (op.type === 'usage' && validDate(op.date) && cleanUsage(op.usage)) {
    state.phone[op.date] = cleanUsage(op.usage);
  } else if (op.type === 'usage-track' && validDate(op.date)) {
    const track = cleanTrack(op.track);
    if (!track) throw new Error('An Android usage timeline is invalid.');
    let devices = state.tracks.get(op.date);
    if (!devices) state.tracks.set(op.date, devices = new Map());
    devices.set(track.device, track);
  } else if (op.type === 'import' && Array.isArray(op.data?.entries)) {
    const imported = legacyState(op.data);
    for (const [id, entry] of imported.entries) {
      if (!state.entries.has(id) && !state.deleted.has(id)) state.entries.set(id, entry);
    }
    for (const [name, category] of imported.cats) {
      if (!state.cats.has(name)) state.cats.set(name, category);
    }
    for (const [date, usage] of Object.entries(imported.phone)) {
      if (!Object.hasOwn(state.phone, date)) state.phone[date] = usage;
    }
  } else throw new Error('An Android Drive change is invalid.');
}

function legacyState(legacy) {
  if (legacy && (!plainObject(legacy) || !Array.isArray(legacy.entries))) {
    throw new Error('The existing website backup could not be read.');
  }
  const sourceCats = Array.isArray(legacy?.cats) ? sanitizeCats(legacy.cats) : Object.keys(PAL.dark).map(n => ({n}));
  const state = {entries: new Map(), cats: new Map(sourceCats.map(c => [c.n.toLowerCase(), c])),
    phone: {}, deleted: new Set(), tracks: new Map()};
  for (const value of legacy?.entries || []) {
    const entry = cleanEntry(value);
    if (entry && !state.entries.has(entry.id)) state.entries.set(entry.id, entry);
  }
  for (const [date, raw] of Object.entries(legacy?.phone || {})) {
    const usage = cleanUsage(raw);
    if (validDate(date) && usage) state.phone[date] = usage;
  }
  if (plainObject(legacy?.tomb)) {
    for (const [id, at] of Object.entries(legacy.tomb)) {
      if (validId(id) && Number.isFinite(at) && !state.entries.has(id)) state.deleted.add(id);
    }
  }
  return state;
}

function takeState(state) {
  state.cats.set('other', {n: 'Other'});
  for (const entry of state.entries.values()) {
    const category = entry.c.toLowerCase();
    if (!state.cats.has(category)) state.cats.set(category, {n: entry.c});
    entry.c = state.cats.get(category).n;
  }
  entries = [...state.entries.values()];
  cats = [...state.cats.values()];
  phone = state.phone;
  drive.deleted = state.deleted;
  drive.tracks = state.tracks;
  if (editId && !state.entries.has(editId)) editId = null;
  rebuildCats();
}

async function loadDrive() {
  const files = await driveFiles("name='dayledger.json' or name contains '" + journalPrefix + "'");
  const legacyFile = files.find(file => file.name === 'dayledger.json');
  const state = legacyState(legacyFile ? await readDriveFile(legacyFile.id) : null);
  const changes = files.filter(file => file.name.startsWith(journalPrefix));
  const seen = new Set();
  for (let i = 0; i < changes.length; i += 8) {
    const batch = await Promise.all(changes.slice(i, i + 8).map(async file => {
      if (!drive.cache.has(file.id)) drive.cache.set(file.id, await readOperation(file));
      return drive.cache.get(file.id);
    }));
    for (const op of batch) {
      if (seen.has(op?.id)) continue;
      applyOperation(state, op);
      seen.add(op.id);
    }
  }
  takeState(state);
  if (seen.has(drive.uncertain?.id)) drive.uncertain = null;
  drive.ready = true;
  drive.lastRead = Date.now();
  render();
}

function setDriveStatus(message) {
  drive.message = message;
  setSync();
  renderSettings();
}

function acctHTML() {
  const active = !!(drive.owner || savedDriveOwner());
  const button = (action, label) => '<button class="srow" data-acct="' + action + '"' +
    (drive.busy ? ' disabled' : '') + '>' + label + '</button>';
  return '<div class="sgh">Google Drive</div><div class="shint" aria-live="polite">' +
    esc(drive.message) + (drive.email ? '<br>' + esc(drive.email) : '') + '</div><div class="slist">' +
    (drive.token ? button('refresh', 'Refresh from Drive') : button('connect', 'Connect Google Drive')) +
    (active ? button('disconnect', 'Disconnect') : '') + '</div>';
}

async function acctAction(action) {
  if (drive.busy) return;
  if (action === 'disconnect') { if (android) rememberAndroidOwner(null); else storeWebSession(null); location.reload(); return; }
  const reconnect = action === 'reconnect';
  const authorizing = action === 'connect' || reconnect;
  const expectedOwner = drive.owner || savedDriveOwner();
  drive.busy = true;
  setDriveStatus(reconnect ? 'Reconnecting Google Drive…' : 'Loading your Drive…');
  try {
    if (authorizing) {
      const grant = android ? null : (reconnect ? webSession() : await websiteToken());
      drive.token = android ? await nativeCall('authorize',{silent:reconnect}) : grant?.token;
      if (!drive.token) throw new Error('Drive access expired. Reconnect in Settings.');
      const {user} = await driveRequest(driveApi + '/about?fields=user(permissionId,emailAddress)');
      if (!user?.permissionId) throw new Error('Could not identify your Drive account.');
      if (expectedOwner && expectedOwner !== user.permissionId) {
        if (!android) storeWebSession(null);
        throw new Error('A different account was selected. Disconnect before switching accounts.');
      }
      drive.owner = user.permissionId;
      drive.email = user.emailAddress || '';
      if (android) rememberAndroidOwner(user.permissionId);
      else if (grant.expiresAt > Date.now()) storeWebSession({...grant,owner:user.permissionId});
    }
    await loadDrive();
    setDriveStatus(drive.uncertain ? 'Previous save was not found in Drive. Retry the change.' : 'Connected to Google Drive');
  } catch (error) {
    if (authorizing) drive.token = null;
    setDriveStatus(error.message);
  } finally {
    drive.busy = false;
    renderSettings();
  }
  if (action === 'connect' && drive.ready && drive.token && android) {
    await autoSyncUsage({force:true});
  }
}

let backupDraft = null;
let backupNotice = '';

function browserBackup() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.hidden = true;
    document.body.append(input);
    input.addEventListener('cancel', () => { input.remove(); reject(new Error('File selection cancelled.')); }, {once:true});
    input.addEventListener('change', async () => {
      const file = input.files[0];
      input.remove();
      try {
        if (!file || file.size > 2 * 1024 * 1024) throw new Error('Select a Day Ledger JSON file under 2 MB.');
        resolve(await file.text());
      } catch (error) { reject(error); }
    }, {once:true});
    input.click();
  });
}

function locallySavedBackup() {
  const read = name => JSON.parse(localStorage.getItem(name) || 'null');
  try {
    return {app:'dayledger', entries:read('daytracker') || [], cats:read('dl_cats') || [], phone:read('daytracker_phone') || {}};
  } catch (error) { throw new Error('This browser’s previous data could not be read. Try importing a JSON backup.'); }
}

function hasLocalBackup() {
  if (android) return false;
  try {
    return ['daytracker','daytracker_phone','dl_cats'].some(name => localStorage.getItem(name));
  } catch { return false; }
}

async function restoreBackup(action) {
  const status = $('import-status');
  if (drive.busy || !drive.ready || !drive.token) {
    status.textContent = 'Connect Google Drive before importing.';return;
  }
  try {
    if (action === 'pick' || action === 'local') {
      backupDraft = null;
      const raw = action === 'pick' ? await (android ? nativeCall('backup') : browserBackup()) : null;
      const backup = action === 'local' ? locallySavedBackup() : JSON.parse(raw.replace(/^\uFEFF/, ''));
      if (backup?.app !== 'dayledger' || !Array.isArray(backup.entries)) throw new Error('Select a Day Ledger JSON backup.');
      const source = legacyState(backup), have = new Set(entries.map(entry => entry.id));
      const fresh = [...source.entries.values()].filter(entry => !have.has(entry.id) && !drive.deleted.has(entry.id));
      const newCats = [...source.cats.values()].filter(from => !cats.some(to => to.n.toLowerCase() === from.n.toLowerCase()));
      const newUsage = Object.fromEntries(Object.entries(source.phone).filter(([date]) => !Object.hasOwn(phone, date)));
      const ignored = backup.entries.length - fresh.length;
      if (fresh.length || newCats.length || Object.keys(newUsage).length) {
        backupDraft = {entries: fresh, cats: newCats, phone: newUsage};
      }
      backupNotice = fresh.length + ' new entries, ' + ignored + ' duplicate, deleted or invalid entries skipped.';
      renderSettings();
    } else if (action === 'save' && backupDraft) {
      await commitDrive({type: 'import', data: backupDraft});
      backupDraft = null;backupNotice = 'Backup entries were imported to Drive.';render();renderSettings();
    }
  } catch (error) { if ($('import-status')) $('import-status').textContent = error.message; }
}

async function commitDrive(change) {
  if (drive.busy) throw new Error('Wait for the current Drive operation.');
  if (!drive.ready || !drive.token) throw new Error('Connect Google Drive in Settings first.');
  drive.busy = true;
  setDriveStatus('Saving to Google Drive…');
  try {
    const previous = drive.uncertain;
    const sameChange = previous && Object.keys(change).every(name => JSON.stringify(change[name]) === JSON.stringify(previous[name]));
    if (sameChange) {
      const matching = await driveFiles("name='" + journalPrefix + previous.id + ".json'");
      if (matching.length) {
        await loadDrive();
        setDriveStatus('Saved to Google Drive');
        return;
      }
    } else if (previous) {
      await loadDrive();
      // A failed usage poll can be recollected. It must not block a manual entry.
      if (drive.uncertain?.type === 'usage-track') drive.uncertain = null;
      if (drive.uncertain) throw new Error('Retry the previous change first, or disconnect to clear the unsent draft.');
    }
    const op = sameChange ? previous : {version: 1, id: crypto.randomUUID(), ...change};
    const state = {
      entries: new Map(entries.map(entry => [entry.id, {...entry}])),
      cats: new Map(cats.map(category => [category.n.toLowerCase(), category])),
      phone: {...phone}, deleted: new Set(drive.deleted),
      tracks: new Map([...drive.tracks].map(([date, devices]) => [date, new Map(devices)]))
    };
    if (op.type === 'entry' && state.deleted.has(op.entry.id)) {
      throw new Error('This entry was deleted. Create a new entry to log it again.');
    }
    applyOperation(state, op);
    const boundary = 'dayledger-' + op.id;
    const json = JSON.stringify(op);
    const metadata = {name: journalPrefix + op.id + '.json', parents: ['appDataFolder'],
      mimeType: 'application/json', appProperties: operationProperties(json)};
    const body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) + '\r\n--' + boundary + '\r\nContent-Type: application/json\r\n\r\n' +
      json + '\r\n--' + boundary + '--\r\n';
    drive.uncertain = op;
    const created = await driveRequest(uploadApi + '?uploadType=multipart&fields=id', {
      method: 'POST', headers: {'Content-Type': 'multipart/related; boundary=' + boundary}, body
    });
    if (!created.id) throw new Error('Drive did not confirm the save. Retry to check.');
    drive.cache.set(created.id, op);
    drive.uncertain = null;
    takeState(state);
    setDriveStatus('Saved to Google Drive');
  } catch (error) {
    if (error.status >= 400 && error.status < 500 && ![408, 429].includes(error.status)) drive.uncertain = null;
    setDriveStatus(error.message);
    throw error;
  } finally {
    drive.busy = false;
    renderSettings();
  }
}

async function syncForeground(forceUsage=false) {
  if (drive.busy || document.hidden) return;
  const editing = $('st') || $('tp') || $('cs') || $('cds') || $('fso') || hasEntryDraft();
  if (!editing && !drive.token && savedDriveOwner() && navigator.onLine !== false
      && (forceUsage || Date.now()-lastReconnect>60000)) {
    lastReconnect=Date.now();
    await acctAction('reconnect');
  }
  if (!editing && drive.ready && drive.token && Date.now() - drive.lastRead > 45000) {
    await acctAction('refresh');
    if (android && !drive.token && savedDriveOwner()) await acctAction('reconnect');
  }
  await autoSyncUsage({force:forceUsage});
}
window.addEventListener('dayledger-resume', () => { void syncForeground(true); });
document.addEventListener('visibilitychange', () => { if(!document.hidden)void syncForeground(); });
window.addEventListener('online', () => { void syncForeground(true); });
window.setInterval(()=>syncForeground(), 60000);
