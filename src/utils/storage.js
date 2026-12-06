/**
 * Safe browser storage helpers that handle disabled/quota-exceeded storage gracefully
 * without scattering silent empty catch blocks across components.
 */

export function safeGetStorageItem(key, fallback = null) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const value = localStorage.getItem(key);
    return value !== null ? value : fallback;
  } catch (err) {
    if (typeof console !== 'undefined' && console.debug) {
      console.debug(`[storage] Failed to read key "${key}":`, err?.message || err);
    }
    return fallback;
  }
}

export function safeSetStorageItem(key, value) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    if (typeof console !== 'undefined' && console.debug) {
      console.debug(`[storage] Failed to write key "${key}":`, err?.message || err);
    }
    return false;
  }
}

export function safeRemoveStorageItem(key) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.removeItem(key);
    return true;
  } catch (err) {
    if (typeof console !== 'undefined' && console.debug) {
      console.debug(`[storage] Failed to remove key "${key}":`, err?.message || err);
    }
    return false;
  }
}

export function safeReadJsonStorage(key, fallback = null) {
  const raw = safeGetStorageItem(key, null);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch (err) {
    if (typeof console !== 'undefined' && console.debug) {
      console.debug(`[storage] Failed to parse JSON for "${key}":`, err?.message || err);
    }
    return fallback;
  }
}

export function safeWriteJsonStorage(key, data) {
  try {
    return safeSetStorageItem(key, JSON.stringify(data));
  } catch (err) {
    if (typeof console !== 'undefined' && console.debug) {
      console.debug(`[storage] Failed to serialize JSON for "${key}":`, err?.message || err);
    }
    return false;
  }
}
