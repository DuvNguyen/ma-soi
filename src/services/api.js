// API service communicating with Neon DB backend with built-in idempotency & double-submit protection

// In-flight request tracker to prevent duplicate concurrent API calls
const inFlightRequests = new Map();

/**
 * Deduplicates concurrent identical requests by returning the existing active Promise.
 * Generates and attaches an X-Idempotency-Key header for server-side verification.
 */
async function fetchWithIdempotency(key, url, options = {}) {
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const idempotencyKey = options.idempotencyKey || `${key}-${Date.now()}`;
  const headers = {
    ...(options.headers || {}),
    'X-Idempotency-Key': idempotencyKey,
    'Idempotency-Key': idempotencyKey
  };

  const promise = (async () => {
    try {
      const res = await fetch(url, { ...options, headers });
      const contentType = res.headers?.get ? (res.headers.get('content-type') || '') : '';
      let data = null;
      if (typeof res.json === 'function' && (contentType.includes('application/json') || !contentType)) {
        data = await res.json().catch(() => null);
      }
      if (!data && typeof res.text === 'function') {
        const text = await res.text().catch(() => '');
        data = res.ok ? { ok: true, text } : { ok: false, error: text ? text.slice(0, 150) : `HTTP ${res.status}` };
      }
      if (!data) {
        data = { ok: Boolean(res.ok) };
      }
      if (!res.ok || data.ok === false) {
        throw new Error(data.error || `Yêu cầu thất bại (${res.status || 'lỗi máy chủ'})`);
      }
      return data;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

export async function checkNeonConnection() {
  try {
    const res = await fetch('/api/db-check');
    const data = await res.json();
    return data;
  } catch (err) {
    console.error('Failed to check Neon connection:', err);
    return { ok: false, error: err.message };
  }
}

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày
const TEMPLATES_CACHE_KEY = 'werewolf_templates_cache';
const ROSTERS_CACHE_KEY = 'werewolf_rosters_cache';
const memoryCache = new Map();

function readCacheEntry(key) {
  const mem = memoryCache.get(key);
  if (mem) return mem;
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { data: parsed, cachedAt: 0 };
    }
    if (parsed && Array.isArray(parsed.data)) {
      memoryCache.set(key, parsed);
      return parsed;
    }
  } catch (err) {
    console.warn(`Failed to read cache ${key}:`, err);
  }
  return null;
}

function writeCacheEntry(key, data) {
  const entry = { data, cachedAt: Date.now() };
  memoryCache.set(key, entry);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, JSON.stringify(entry));
    } catch (err) {
      console.warn(`Failed to write cache ${key}:`, err);
    }
  }
}

export function clearCacheKey(key) {
  memoryCache.delete(key);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key);
    } catch (err) {}
  }
}

export function clearCloudDataCache() {
  clearCacheKey(TEMPLATES_CACHE_KEY);
  clearCacheKey(ROSTERS_CACHE_KEY);
}

export async function fetchTemplates({ forceRefresh = false } = {}) {
  const cached = readCacheEntry(TEMPLATES_CACHE_KEY);
  if (!forceRefresh && cached && (Date.now() - cached.cachedAt < CACHE_TTL_MS)) {
    return cached.data;
  }

  try {
    const res = await fetch('/api/templates', { cache: 'no-store' });
    const data = await res.json();
    if (data.ok && data.templates) {
      writeCacheEntry(TEMPLATES_CACHE_KEY, data.templates);
      return data.templates;
    }
  } catch (err) {
    console.error('Failed to fetch templates from Neon DB:', err);
  }
  return cached ? cached.data : [];
}

export async function saveTemplateApi(template) {
  const key = `template:save:${template?.id || template?.name || 'unknown'}`;
  const res = await fetchWithIdempotency(key, '/api/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(template)
  });
  if (res?.ok !== false) clearCacheKey(TEMPLATES_CACHE_KEY);
  return res;
}

export async function setDefaultTemplateApi(id) {
  const key = `template:default:${id}`;
  const res = await fetchWithIdempotency(key, `/api/templates/${id}/default`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (res?.ok !== false) clearCacheKey(TEMPLATES_CACHE_KEY);
  return res;
}

export async function deleteTemplateApi(id) {
  const key = `template:delete:${id}`;
  const res = await fetchWithIdempotency(key, `/api/templates/${id}`, {
    method: 'DELETE'
  });
  if (res?.ok !== false) clearCacheKey(TEMPLATES_CACHE_KEY);
  return res;
}

export async function fetchRosters({ forceRefresh = false } = {}) {
  const cached = readCacheEntry(ROSTERS_CACHE_KEY);
  if (!forceRefresh && cached && (Date.now() - cached.cachedAt < CACHE_TTL_MS)) {
    return cached.data;
  }

  try {
    const res = await fetch('/api/rosters', { cache: 'no-store' });
    const data = await res.json();
    if (data.ok && data.rosters) {
      writeCacheEntry(ROSTERS_CACHE_KEY, data.rosters);
      return data.rosters;
    }
  } catch (err) {
    console.warn('Using cached rosters due to network:', err);
  }
  return cached ? cached.data : [];
}

export async function saveRosterApi(roster) {
  const key = `roster:save:${roster?.id || roster?.name || 'unknown'}`;
  const res = await fetchWithIdempotency(key, '/api/rosters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(roster)
  });
  if (res?.ok !== false) clearCacheKey(ROSTERS_CACHE_KEY);
  return res;
}

export async function deleteRosterApi(id) {
  const key = `roster:delete:${id}`;
  const res = await fetchWithIdempotency(key, `/api/rosters/${id}`, {
    method: 'DELETE'
  });
  if (res?.ok !== false) clearCacheKey(ROSTERS_CACHE_KEY);
  return res;
}

// State sync queue to debounce rapid writes and prevent concurrent sync spamming
let syncTimeout = null;
let pendingStateToSync = null;
let isSyncing = false;

export async function syncGameStateApi(state) {
  pendingStateToSync = state;
  if (syncTimeout) {
    clearTimeout(syncTimeout);
  }

  return new Promise((resolve) => {
    syncTimeout = setTimeout(async () => {
      syncTimeout = null;
      if (isSyncing || !pendingStateToSync) {
        resolve({ ok: true, debounced: true });
        return;
      }

      while (pendingStateToSync) {
        const stateToExecute = pendingStateToSync;
        pendingStateToSync = null;
        isSyncing = true;
        try {
          const res = await fetch('/api/game-state', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Idempotency-Key': `sync-game-state-${Date.now()}`
            },
            body: JSON.stringify(stateToExecute)
          });
          const data = await res.json().catch(() => ({ ok: res.ok }));
          resolve(data);
        } catch (err) {
          console.warn('Game state sync skipped:', err);
          resolve({ ok: false, error: err.message });
        } finally {
          isSyncing = false;
        }
      }
    }, 400);
  });
}

export async function loadGameStateApi() {
  try {
    const res = await fetch('/api/game-state');
    const data = await res.json();
    if (data.ok && data.state) {
      return data.state;
    }
  } catch (err) {
    console.warn('Failed to load cloud game state:', err);
  }
  return null;
}

export async function saveMatchRecordApi(matchData) {
  const key = `match:save:${matchData?.id || 'unknown'}`;
  return fetchWithIdempotency(key, '/api/matches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(matchData)
  });
}

export async function deleteMatchRecordApi(id) {
  const key = `match:delete:${id}`;
  return fetchWithIdempotency(key, `/api/matches/${id}`, {
    method: 'DELETE'
  });
}

export async function fetchMatchRecordsApi() {
  try {
    const res = await fetch('/api/matches');
    const data = await res.json();
    if (data.ok && data.matches) {
      return data.matches;
    }
  } catch (err) {
    console.error('Failed to fetch match records from Neon:', err);
  }
  return [];
}

export async function fetchMatchDetailApi(id) {
  try {
    const res = await fetch(`/api/matches/${id}`);
    const data = await res.json();
    if (data.ok && data.match) {
      return data.match;
    }
  } catch (err) {
    console.error('Failed to fetch match detail from Neon:', err);
  }
  return null;
}
