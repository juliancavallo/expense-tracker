const PREFIX = 'gastos-ars.v1.';
// La selección no es una credencial. El borrador solo dura en esta pestaña.
export function storageAdapter(storage) {
  return {
    get(key, fallback = null) {
      try { return JSON.parse(storage.getItem(PREFIX + key)) ?? fallback; } catch { return fallback; }
    },
    set(key, value) {
      try { storage.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch { return false; }
    },
    remove(key) { try { storage.removeItem(PREFIX + key); } catch { /* navegación privada */ } },
  };
}

export function browserStorage(name) {
  try { return storageAdapter(window[name]); } catch { return storageAdapter(null); }
}
