// Utilidades compartidas por el sitio publico y los paneles internos.
// La API responde con claves PascalCase; canon() las normaliza a minusculas
// de forma recursiva para que todos los componentes usen el mismo contrato.

export function canon(value) {
  if (Array.isArray(value)) return value.map(canon);
  if (!value || typeof value !== 'object') return value;

  const out = {};
  for (const key of Object.keys(value)) {
    out[key.toLowerCase()] = canon(value[key]);
  }
  return out;
}

export const canonList = (value) => (Array.isArray(value) ? value.map(canon) : []);

export function money(value) {
  const number = Number(value);
  return Number.isFinite(number)
    ? `C$ ${number.toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : 'C$ 0.00';
}

export function fmtDate(value) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}/.test(raw)
    ? new Date(`${raw.slice(0, 10)}T12:00:00`)
    : new Date(raw);
  return Number.isNaN(date.getTime())
    ? raw
    : date.toLocaleDateString('es-NI', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDateLong(value) {
  if (!value) return '—';
  const raw = String(value);
  const date = /^\d{4}-\d{2}-\d{2}/.test(raw)
    ? new Date(`${raw.slice(0, 10)}T12:00:00`)
    : new Date(raw);
  return Number.isNaN(date.getTime())
    ? raw
    : date.toLocaleDateString('es-NI', { weekday: 'short', day: '2-digit', month: 'short' });
}

export function fmtDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('es-NI', { dateStyle: 'medium', timeStyle: 'short' });
}

export function fmtTime(value) {
  return String(value || '').slice(0, 5);
}

export function fmtShift(inicio, fin) {
  return `${fmtTime(inicio)}–${fmtTime(fin)}`;
}

export function dateKey(value) {
  if (!value) return '';
  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayKey() {
  return dateKey(new Date());
}

export function addDaysKey(days) {
  const date = new Date();
  date.setDate(date.getDate() + Number(days || 0));
  return dateKey(date);
}

export function toDateTimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function errorMessage(body, fallback = 'Ocurrió un error inesperado.') {
  if (!body) return fallback;
  if (typeof body === 'string') return body;
  if (body.msj) return body.msj;
  if (body.message) return body.message;
  if (body.title) return body.title;
  if (body.errors && typeof body.errors === 'object') {
    const messages = Object.values(body.errors).flat().filter(Boolean);
    if (messages.length) return messages.join(' ');
  }
  return fallback;
}
