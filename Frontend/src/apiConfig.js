// Direccion de la API. Prioridad:
// 1. URL guardada desde el boton "Servidor" (localStorage).
// 2. VITE_API_URL, si es una URL no-local (override explicito).
// 3. En la web, el mismo host de la pagina en el puerto 5000.
// 4. localhost para desarrollo local / APK.
const LOCAL_API_BASE = 'http://localhost:5000/api';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0', '::']);

export const API_BASE_STORAGE_KEY = 'saludanimal_api_base';

export function normalizeApiBase(value) {
  let normalized = String(value || '').trim();
  if (!normalized) return '';

  if (!/^https?:\/\//i.test(normalized)) normalized = `http://${normalized}`;
  normalized = normalized.replace(/\/+$/, '');
  // Si pegaron la URL de /health, dejar solo la base.
  normalized = normalized.replace(/\/health$/i, '');
  if (!/\/api$/i.test(normalized)) normalized = `${normalized}/api`;
  return normalized;
}

function cleanHostname(value) {
  return String(value || '').trim().replace(/^\[|\]$/g, '').toLowerCase();
}

function isLocalHostname(value) {
  const host = cleanHostname(value);
  if (!host || LOCAL_HOSTS.has(host)) return true;
  return /^127\./.test(host);
}

function isLocalApiBase(value) {
  try {
    return isLocalHostname(new URL(value).hostname);
  } catch {
    return false;
  }
}

function resolveDefaultApiBase() {
  const envBase = String(import.meta.env.VITE_API_URL || '').trim();
  const pageHostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const pageIsLocal = isLocalHostname(pageHostname);

  if (envBase) {
    const normalized = normalizeApiBase(envBase);
    // Si el .env apunta a localhost pero la pagina se abrio desde otra PC,
    // se usa el host de la pagina para no depender de configuracion manual.
    if (!pageIsLocal && isLocalApiBase(normalized)) {
      return `http://${pageHostname}:5000/api`;
    }
    return normalized;
  }

  return pageIsLocal ? LOCAL_API_BASE : `http://${pageHostname}:5000/api`;
}

const DEFAULT_API_BASE = resolveDefaultApiBase();

export function getApiBase() {
  try {
    return normalizeApiBase(localStorage.getItem(API_BASE_STORAGE_KEY)) || DEFAULT_API_BASE;
  } catch {
    return DEFAULT_API_BASE;
  }
}

export function saveApiBase(value) {
  const normalized = normalizeApiBase(value);
  if (!normalized) throw new Error('Escribe la direccion del servidor.');
  localStorage.setItem(API_BASE_STORAGE_KEY, normalized);
  return normalized;
}

export function resetApiBase() {
  try { localStorage.removeItem(API_BASE_STORAGE_KEY); } catch { /* ignore */ }
}

export function getHealthUrl(apiBase = getApiBase()) {
  return `${apiBase.replace(/\/api$/i, '')}/health`;
}

export { DEFAULT_API_BASE };
