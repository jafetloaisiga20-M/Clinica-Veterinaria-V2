import { useMemo, useState } from 'react';
import { Avatar, EmptyState, StatusBadge } from './ui';
import { dateKey, fmtDateLong, fmtShift, normalizeText, todayKey } from '../lib/format';

export default function VetProfiles({ veterinarios = [], turnos = [], sucursales = [], loading = false }) {
  const [sucursal, setSucursal] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const especialidades = useMemo(() => {
    const values = new Set();
    for (const vet of veterinarios) {
      if (vet.especialidad) values.add(vet.especialidad);
      if (vet.area) values.add(vet.area);
    }
    return [...values].sort((a, b) => a.localeCompare(b, 'es'));
  }, [veterinarios]);

  const filtrados = useMemo(() => {
    const term = normalizeText(busqueda.trim());
    return veterinarios.filter((vet) => {
      if (sucursal && String(vet.id_sucursal) !== String(sucursal)) return false;
      if (especialidad && vet.especialidad !== especialidad && vet.area !== especialidad) return false;
      if (!term) return true;
      return normalizeText(
        `${vet.nombre_completo} ${vet.especialidad || ''} ${vet.area || ''} ${vet.nombre_sucursal || ''} ${vet.cv_descripcion || ''}`,
      ).includes(term);
    });
  }, [veterinarios, sucursal, especialidad, busqueda]);

  const hoy = todayKey();

  function turnosDe(vet) {
    const origen = turnos.length ? turnos : vet.turnos || [];
    return origen
      .filter((turno) => {
        if (String(turno.id_veterinario) !== String(vet.id_veterinario)) return false;
        return dateKey(turno.fecha) >= hoy;
      })
      .sort((a, b) => {
        const left = `${dateKey(a.fecha)} ${String(a.hora_inicio || '')}`;
        const right = `${dateKey(b.fecha)} ${String(b.hora_inicio || '')}`;
        return left.localeCompare(right);
      })
      .slice(0, 4);
  }

  return (
    <section className="vet-profiles">
      <div className="card vet-profiles-head">
        <div className="card-header vet-profiles-title">
          <div>
            <span className="eyebrow">Equipo veterinario</span>
            <h2>12 profesionales, 3 clínicas y cobertura 24/7</h2>
            <div className="card-subtitle">
              Perfiles transparentes con área, especialidad, contacto, currículum y próximos turnos de guardia.
            </div>
          </div>
          <div className="vet-profile-count">
            <strong>{veterinarios.length}</strong>
            <span>veterinarios activos</span>
          </div>
        </div>

        <div className="filter-grid vet-filters">
          <label className="field">
            <span>Clínica</span>
            <select value={sucursal} onChange={(event) => setSucursal(event.target.value)}>
              <option value="">Todas las clínicas</option>
              {sucursales.map((item) => (
                <option key={item.id_sucursal} value={item.id_sucursal}>{item.nombre_sucursal}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Especialidad o área</span>
            <select value={especialidad} onChange={(event) => setEspecialidad(event.target.value)}>
              <option value="">Todas las especialidades</option>
              {especialidades.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>

          <label className="field vet-search">
            <span>Buscar</span>
            <input
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Nombre, área o clínica…"
            />
          </label>
        </div>

        <div className="vet-filter-summary">
          <span>{filtrados.length} de {veterinarios.length} perfiles visibles</span>
          {(sucursal || especialidad || busqueda) && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => { setSucursal(''); setEspecialidad(''); setBusqueda(''); }}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {loading && <div className="loading-bar" role="presentation" />}

      {!loading && filtrados.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="🩺"
            title="No encontramos perfiles"
            message="Prueba con otra clínica, especialidad o término de búsqueda."
          />
        </div>
      ) : (
        <div className="vet-grid">
          {filtrados.map((vet) => {
            const guardias = turnosDe(vet);
            return (
              <article className="vet-card" key={vet.id_veterinario}>
                <div className="vet-card-top">
                  <Avatar name={vet.nombre_completo} src={vet.foto_url} size={76} className="vet-photo" />
                  <div className="vet-card-identity">
                    <div className="vet-card-badges">
                      <span className="badge badge-blue">{vet.area || 'Veterinaria'}</span>
                      {vet.especialidad && <span className="badge badge-green">{vet.especialidad}</span>}
                    </div>
                    <h3>{vet.nombre_completo}</h3>
                    <p className="vet-clinic">🏥 {vet.nombre_sucursal}</p>
                  </div>
                </div>

                <p className="vet-cv">{vet.cv_descripcion}</p>

                <div className="vet-contact">
                  <span>📞 {vet.telefono || 'Sin teléfono'}</span>
                  <StatusBadge estado={vet.estado} />
                </div>

                <div className="vet-shifts">
                  <div className="vet-shifts-header">
                    <strong>Próximas guardias 24/7</strong>
                    <span>{guardias.length ? 'Turnos de 8 horas' : 'Sin turnos próximos'}</span>
                  </div>
                  {guardias.length === 0 ? (
                    <p className="vet-no-shifts">No hay guardias programadas en los próximos días.</p>
                  ) : (
                    <ul>
                      {guardias.map((turno) => (
                        <li key={turno.id_turno}>
                          <span className="shift-day">{fmtDateLong(turno.fecha)}</span>
                          <span className="shift-hours">{fmtShift(turno.hora_inicio, turno.hora_fin)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
