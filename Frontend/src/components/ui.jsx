import { useEffect, useState } from 'react';

export function Field({ label, children, className = '', hint }) {
  return (
    <div className={`field ${className}`.trim()}>
      {label && <label>{label}</label>}
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </div>
  );
}

export function StatusBadge({ estado }) {
  if (!estado) return <span className="badge badge-gray">—</span>;
  const map = {
    Activo: 'badge-green',
    Activa: 'badge-green',
    Programada: 'badge-blue',
    Confirmada: 'badge-blue',
    Atendida: 'badge-green',
    Completada: 'badge-green',
    Cancelada: 'badge-red',
    Anulada: 'badge-red',
    Inactivo: 'badge-gray',
    Inactiva: 'badge-gray',
    Nuevo: 'badge-blue',
    Leido: 'badge-green',
    Emitida: 'badge-green',
    Pagada: 'badge-green',
    Pendiente: 'badge-yellow',
  };
  return <span className={`badge ${map[estado] || 'badge-gray'}`}>{estado}</span>;
}

export function ChannelChip({ canal }) {
  const map = {
    WhatsApp: 'channel-whatsapp',
    Facebook: 'channel-facebook',
    Instagram: 'channel-instagram',
    Web: 'channel-web',
    Telefono: 'channel-telefono',
    Presencial: 'channel-web',
  };
  const cls = map[canal] || 'channel-web';
  return <span className={`channel-chip ${cls}`}>{canal || '—'}</span>;
}

export function EmptyState({ icon = '📭', title, message }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon}</span>
      {title && <strong className="empty-title">{title}</strong>}
      {message && <p>{message}</p>}
    </div>
  );
}

export function Avatar({ name, src, size = 44, className = '' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials = String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  if (src && !failed) {
    return (
      <img
        className={`ui-avatar ${className}`.trim()}
        src={src}
        alt={name || 'Avatar'}
        style={{ width: size, height: size }}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      className={`ui-avatar ui-avatar-fallback ${className}`.trim()}
      style={{ width: size, height: size, fontSize: Math.max(12, size * 0.34) }}
      aria-hidden="true"
    >
      {initials || '🐾'}
    </span>
  );
}

export function LoadingBar({ active }) {
  return active ? <div className="loading-bar" role="presentation" /> : null;
}

export function Kpi({ icon, label, value, hint }) {
  return (
    <div className="role-kpi">
      <span className="role-kpi-icon" aria-hidden="true">{icon}</span>
      <div>
        <span className="role-kpi-label">{label}</span>
        <strong className="role-kpi-value">{value}</strong>
        {hint && <span className="role-kpi-hint">{hint}</span>}
      </div>
    </div>
  );
}
