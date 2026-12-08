import { useEffect, useMemo, useState } from 'react';
import InvoiceModal from './InvoiceModal';
import WhatsAppSimulator from './WhatsAppSimulator';
import {
  Avatar,
  ChannelChip,
  EmptyState,
  Field,
  Kpi,
  LoadingBar,
  StatusBadge,
} from './ui';
import {
  addDaysKey,
  dateKey,
  fmtDate,
  fmtDateTime,
  fmtShift,
  fmtTime,
  money,
  normalizeText,
  toDateTimeLocal,
  todayKey,
} from '../lib/format';

const ROLE_COPY = {
  Administrador: {
    eyebrow: 'Administración general',
    title: 'Centro de control de las 3 clínicas',
    subtitle:
      'Gestiona catálogo y precios, supervisa la cobertura 24/7, filtra citas por clínica o veterinario y controla la facturación.',
  },
  Recepcion: {
    eyebrow: 'Recepción y atención al cliente',
    title: 'Agenda, clientes, WhatsApp y facturación',
    subtitle:
      'Agenda, edita y cancela citas en las tres clínicas, registra propietarios y mascotas, atiende la bandeja de WhatsApp y emite facturas.',
  },
  Veterinario: {
    eyebrow: 'Consulta veterinaria',
    title: 'Mi agenda y expediente clínico',
    subtitle:
      'Solo ves las citas asignadas a tu perfil. Crea expedientes inmutables y agrega enmiendas sin modificar el registro original.',
  },
};

function defaultTab(role) {
  if (role === 'Administrador') return 'catalogo';
  if (role === 'Recepcion') return 'citas';
  return 'agenda';
}

function errorText(error) {
  return error?.message || 'No se pudo completar la operación.';
}

export default function Dashboard({
  role,
  username,
  sucursalId,
  vetId,
  sucursales,
  veterinarios,
  servicios,
  turnos,
  clientes,
  pacientes,
  citas,
  mensajes,
  facturas,
  misCitas,
  loading,
  api,
  showToast,
  onLogout,
  onRefreshCatalog,
  onRefreshClientes,
  onRefreshPacientes,
  onRefreshCitas,
  onRefreshMensajes,
  onRefreshFacturas,
  onRefreshMisCitas,
}) {
  const isAdmin = role === 'Administrador';
  const isReception = role === 'Recepcion';
  const isVet = role === 'Veterinario';

  const [tab, setTab] = useState(() => defaultTab(role));
  const [error, setError] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  useEffect(() => {
    setTab(defaultTab(role));
    setError('');
  }, [role]);

  const vet = veterinarios.find((item) => String(item.id_veterinario) === String(vetId));
  const displayName = isVet
    ? vet?.nombre_completo || username || 'Veterinario'
    : username || role || 'Personal';
  const branchName = isVet
    ? vet?.nombre_sucursal
    : sucursales.find((item) => String(item.id_sucursal) === String(sucursalId))?.nombre_sucursal;

  const totalCoverage = turnos.length;
  const citasHoy = (isVet ? misCitas : citas).filter((cita) => dateKey(cita.fecha_hora) === todayKey()).length;
  const pacientesVet = new Set(misCitas.map((cita) => cita.id_paciente)).size;
  const roleInfo = ROLE_COPY[role] || ROLE_COPY.Recepcion;

  const tabs = [];
  if (isAdmin) {
    tabs.push(
      { key: 'catalogo', icon: '🏷️', label: 'Catálogo y precios', count: servicios.length, refresh: onRefreshCatalog },
      { key: 'clientes', icon: '👥', label: 'Clientes y mascotas', count: clientes.length, refresh: () => { onRefreshClientes(); onRefreshPacientes(); } },
      { key: 'citas', icon: '📅', label: 'Citas', count: citas.length, refresh: () => { onRefreshCitas(); onRefreshFacturas(); } },
      { key: 'turnos', icon: '🕐', label: 'Turnos 24/7', count: totalCoverage, refresh: onRefreshCatalog },
      { key: 'facturas', icon: '🧾', label: 'Facturas', count: facturas.length, refresh: onRefreshFacturas },
    );
  } else if (isReception) {
    tabs.push(
      { key: 'citas', icon: '📅', label: 'Citas', count: citas.length, refresh: () => { onRefreshCitas(); onRefreshFacturas(); } },
      { key: 'clientes', icon: '👥', label: 'Clientes y mascotas', count: clientes.length, refresh: () => { onRefreshClientes(); onRefreshPacientes(); } },
      { key: 'mensajes', icon: '💬', label: 'WhatsApp', count: mensajes.length, refresh: onRefreshMensajes },
      { key: 'facturas', icon: '🧾', label: 'Facturas', count: facturas.length, refresh: onRefreshFacturas },
    );
  } else {
    tabs.push(
      { key: 'agenda', icon: '📅', label: 'Mi agenda', count: misCitas.length, refresh: onRefreshMisCitas },
      { key: 'guardias', icon: '🕐', label: 'Mis guardias', count: turnos.filter((turno) => String(turno.id_veterinario) === String(vetId)).length, refresh: onRefreshCatalog },
    );
  }

  function refreshAll() {
    if (isVet) {
      onRefreshMisCitas?.();
      onRefreshCatalog?.();
      return;
    }
    onRefreshCatalog?.();
    onRefreshClientes?.();
    onRefreshPacientes?.();
    onRefreshCitas?.();
    onRefreshFacturas?.();
    if (isReception) onRefreshMensajes?.();
  }

  function selectTab(nextTab) {
    setTab(nextTab);
    setError('');
    const item = tabs.find((entry) => entry.key === nextTab);
    item?.refresh?.();
  }

  async function openInvoice(id) {
    setInvoiceLoading(true);
    setError('');
    try {
      const data = await api(`/Factura/${id}`);
      setInvoice(data);
    } catch (err) {
      setError(`No se pudo cargar la factura: ${errorText(err)}`);
      setInvoice(null);
    } finally {
      setInvoiceLoading(false);
    }
  }

  async function emitirFactura(cita, metodoPago) {
    setError('');
    try {
      const data = await api('/Factura', {
        method: 'POST',
        body: JSON.stringify({ ID_CITA: cita.id_citas, METODO_PAGO: metodoPago || 'Efectivo' }),
      });
      showToast(`✓ Factura ${data.numero_factura || `#${data.id_factura}`} emitida`);
      await Promise.resolve(onRefreshFacturas?.());
      await openInvoice(data.id_factura);
    } catch (err) {
      if (err?.status === 409) {
        setError(`La cita #${cita.id_citas} ya tiene una factura activa. Puedes consultarla y reimprimirla desde el historial de facturas.`);
        showToast('Esa cita ya fue facturada.', 'error');
      } else {
        setError(`No se pudo emitir la factura: ${errorText(err)}`);
        showToast('No se pudo emitir la factura.', 'error');
      }
    }
  }

  return (
    <>
      <div className="session-bar">
        <div className="session-info">
          <div className="session-avatar">{(displayName || role || 'U').slice(0, 1).toUpperCase()}</div>
          <div>
            <div className="session-name">{displayName}</div>
            <div className="session-meta">
              <span className="session-role-pill">{role || 'Usuario'}</span>
              {branchName && <span className="session-sucursal">· {branchName}</span>}
            </div>
          </div>
        </div>
        <div className="session-actions">
          <button type="button" className="btn btn-sm session-refresh-btn" onClick={refreshAll}>
            ↻ Actualizar datos
          </button>
          <button type="button" className="btn session-logout-btn" onClick={onLogout}>Cerrar sesión</button>
        </div>
      </div>

      <section className="role-hero">
        <div>
          <span className="eyebrow">{roleInfo.eyebrow}</span>
          <h2>{roleInfo.title}</h2>
          <p>{roleInfo.subtitle}</p>
        </div>
        <div className="role-hero-badges">
          <span className="role-hero-badge">🔒 Acceso por rol</span>
          <span className="role-hero-badge">🏥 3 clínicas</span>
          <span className="role-hero-badge">🕐 24/7</span>
        </div>
      </section>

      <div className="role-kpis">
        {isAdmin && (
          <>
            <Kpi icon="🏷️" label="Servicios activos" value={servicios.filter((s) => s.estado === 'Activo').length} hint={`${servicios.length} en catálogo`} />
            <Kpi icon="📅" label="Citas registradas" value={citas.length} hint={`${citasHoy} para hoy`} />
            <Kpi icon="👨‍⚕️" label="Veterinarios" value={veterinarios.length} hint="4 por clínica" />
            <Kpi icon="🕐" label="Bloques de guardia" value={totalCoverage} hint="Cobertura semanal 24/7" />
          </>
        )}
        {isReception && (
          <>
            <Kpi icon="📅" label="Citas registradas" value={citas.length} hint={`${citasHoy} para hoy`} />
            <Kpi icon="👥" label="Clientes" value={clientes.length} hint={`${pacientes.length} mascotas`} />
            <Kpi icon="💬" label="Mensajes" value={mensajes.length} hint="Bandeja multicanal" />
            <Kpi icon="🧾" label="Facturas" value={facturas.length} hint="Historial y reimpresión" />
          </>
        )}
        {isVet && (
          <>
            <Kpi icon="📅" label="Mis citas" value={misCitas.length} hint={`${citasHoy} para hoy`} />
            <Kpi icon="🐾" label="Pacientes" value={pacientesVet} hint="Solo mi agenda" />
            <Kpi icon="🕐" label="Mis guardias" value={turnos.filter((turno) => String(turno.id_veterinario) === String(vetId)).length} hint="Turnos de 8 horas" />
            <Kpi icon="📋" label="Expedientes" value="Inmutables" hint="Con enmiendas anexas" />
          </>
        )}
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Secciones del panel">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`admin-tab-btn ${tab === item.key ? 'active' : ''}`}
            onClick={() => selectTab(item.key)}
          >
            <span className="admin-tab-icon">{item.icon}</span>
            {item.label}
            {item.count > 0 && <span className="admin-tab-count">{item.count}</span>}
          </button>
        ))}
      </div>

      <LoadingBar active={loading} />

      {error && (
        <div className="alert error" role="alert">
          <span>⚠ {error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="alert-close"
            aria-label="Cerrar aviso"
          >
            ×
          </button>
        </div>
      )}

      {isAdmin && tab === 'catalogo' && (
        <ServicesPanel
          servicios={servicios}
          api={api}
          showToast={showToast}
          onRefreshCatalog={onRefreshCatalog}
          setError={setError}
        />
      )}

      {isAdmin && tab === 'clientes' && (
        <ClientsPetsPanel
          clientes={clientes}
          pacientes={pacientes}
          api={api}
          showToast={showToast}
          onRefreshClientes={onRefreshClientes}
          onRefreshPacientes={onRefreshPacientes}
          setError={setError}
        />
      )}

      {isAdmin && tab === 'citas' && (
        <AppointmentsPanel
          citas={citas}
          pacientes={pacientes}
          clientes={clientes}
          veterinarios={veterinarios}
          sucursales={sucursales}
          servicios={servicios}
          facturas={facturas}
          api={api}
          showToast={showToast}
          onRefreshCitas={onRefreshCitas}
          onRefreshFacturas={onRefreshFacturas}
          onEmitInvoice={emitirFactura}
          onOpenInvoice={openInvoice}
          setError={setError}
        />
      )}

      {isAdmin && tab === 'turnos' && (
        <ShiftsPanel
          sucursales={sucursales}
          veterinarios={veterinarios}
          turnos={turnos}
          onRefreshCatalog={onRefreshCatalog}
        />
      )}

      {isAdmin && tab === 'facturas' && (
        <InvoicesPanel
          facturas={facturas}
          sucursales={sucursales}
          onOpenInvoice={openInvoice}
          onRefreshFacturas={onRefreshFacturas}
        />
      )}

      {isReception && tab === 'citas' && (
        <AppointmentsPanel
          citas={citas}
          pacientes={pacientes}
          clientes={clientes}
          veterinarios={veterinarios}
          sucursales={sucursales}
          servicios={servicios}
          facturas={facturas}
          api={api}
          showToast={showToast}
          onRefreshCitas={onRefreshCitas}
          onRefreshFacturas={onRefreshFacturas}
          onEmitInvoice={emitirFactura}
          onOpenInvoice={openInvoice}
          setError={setError}
        />
      )}

      {isReception && tab === 'clientes' && (
        <ClientsPetsPanel
          clientes={clientes}
          pacientes={pacientes}
          api={api}
          showToast={showToast}
          onRefreshClientes={onRefreshClientes}
          onRefreshPacientes={onRefreshPacientes}
          setError={setError}
        />
      )}

      {isReception && tab === 'mensajes' && (
        <MessagesPanel
          mensajes={mensajes}
          api={api}
          showToast={showToast}
          onRefreshMensajes={onRefreshMensajes}
          sucursales={sucursales}
          veterinarios={veterinarios}
          servicios={servicios}
          setError={setError}
        />
      )}

      {isReception && tab === 'facturas' && (
        <InvoicesPanel
          facturas={facturas}
          sucursales={sucursales}
          onOpenInvoice={openInvoice}
          onRefreshFacturas={onRefreshFacturas}
        />
      )}

      {isVet && tab === 'agenda' && (
        <VetAgendaPanel
          misCitas={misCitas}
          vet={vet}
          vetId={vetId}
          api={api}
          showToast={showToast}
          onRefreshMisCitas={onRefreshMisCitas}
          setError={setError}
        />
      )}

      {isVet && tab === 'guardias' && (
        <VetShiftsPanel vet={vet} vetId={vetId} turnos={turnos} onRefreshCatalog={onRefreshCatalog} />
      )}

      <InvoiceModal
        invoice={invoice}
        loading={invoiceLoading}
        onClose={() => { setInvoice(null); setInvoiceLoading(false); }}
      />
    </>
  );
}

/* ============================================================
   Catálogo y precios (Administrador)
   ============================================================ */
function ServicesPanel({ servicios, api, showToast, onRefreshCatalog, setError }) {
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [nuevo, setNuevo] = useState({ nombre: '', categoria: '', descripcion: '', precio: '' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setDrafts(
      Object.fromEntries(
        servicios.map((servicio) => [
          servicio.id_servicio,
          {
            precio: String(servicio.precio ?? ''),
            estado: servicio.estado || 'Activo',
          },
        ]),
      ),
    );
  }, [servicios]);

  const categorias = [...new Set(servicios.map((servicio) => servicio.categoria).filter(Boolean))];

  async function guardar(servicio) {
    const draft = drafts[servicio.id_servicio] || {};
    setSavingId(servicio.id_servicio);
    setError('');
    try {
      await api('/Servicio', {
        method: 'PUT',
        body: JSON.stringify({
          ID_SERVICIO: servicio.id_servicio,
          NOMBRE_SERVICIO: servicio.nombre_servicio,
          CATEGORIA: servicio.categoria,
          DESCRIPCION_DE_SERVICIO: servicio.descripcion_de_servicio,
          PRECIO: Number(draft.precio),
          ESTADO: draft.estado || 'Activo',
        }),
      });
      showToast(`✓ Precio de ${servicio.nombre_servicio} actualizado`);
      await Promise.resolve(onRefreshCatalog?.());
    } catch (err) {
      setError(`No se pudo actualizar el servicio: ${errorText(err)}`);
    } finally {
      setSavingId(null);
    }
  }

  async function crear(e) {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      await api('/Servicio', {
        method: 'POST',
        body: JSON.stringify({
          NOMBRE_SERVICIO: nuevo.nombre,
          CATEGORIA: nuevo.categoria || null,
          DESCRIPCION_DE_SERVICIO: nuevo.descripcion || null,
          PRECIO: Number(nuevo.precio),
          ESTADO: 'Activo',
        }),
      });
      showToast('✓ Servicio agregado al catálogo');
      setNuevo({ nombre: '', categoria: '', descripcion: '', precio: '' });
      await Promise.resolve(onRefreshCatalog?.());
    } catch (err) {
      setError(`No se pudo crear el servicio: ${errorText(err)}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Catálogo de servicios y precios</h2>
            <div className="card-subtitle">
              Los cambios de precio se aplican a las nuevas citas y facturas. Solo Administración puede editar este catálogo.
            </div>
          </div>
          <span className="badge badge-blue">{servicios.length} servicios</span>
        </div>

        {servicios.length === 0 ? (
          <EmptyState icon="🏷️" title="Sin servicios" message="Agrega el primer servicio para comenzar." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Servicio</th>
                  <th>Categoría</th>
                  <th>Descripción</th>
                  <th>Precio (C$)</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {servicios.map((servicio) => {
                  const draft = drafts[servicio.id_servicio] || { precio: servicio.precio, estado: servicio.estado };
                  return (
                    <tr key={servicio.id_servicio}>
                      <td><strong>{servicio.nombre_servicio}</strong></td>
                      <td>{servicio.categoria || '—'}</td>
                      <td className="cell-wrap">{servicio.descripcion_de_servicio || '—'}</td>
                      <td>
                        <input
                          className="inline-input"
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft.precio}
                          onChange={(event) => setDrafts((prev) => ({
                            ...prev,
                            [servicio.id_servicio]: { ...draft, precio: event.target.value },
                          }))}
                          aria-label={`Precio de ${servicio.nombre_servicio}`}
                        />
                      </td>
                      <td>
                        <select
                          className="inline-input"
                          value={draft.estado}
                          onChange={(event) => setDrafts((prev) => ({
                            ...prev,
                            [servicio.id_servicio]: { ...draft, estado: event.target.value },
                          }))}
                          aria-label={`Estado de ${servicio.nombre_servicio}`}
                        >
                          <option value="Activo">Activo</option>
                          <option value="Inactivo">Inactivo</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={savingId === servicio.id_servicio}
                          onClick={() => guardar(servicio)}
                        >
                          {savingId === servicio.id_servicio ? 'Guardando…' : 'Guardar'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Agregar servicio</h2>
            <div className="card-subtitle">El nuevo servicio queda disponible de inmediato en el sitio público.</div>
          </div>
        </div>
        <form onSubmit={crear}>
          <div className="form-section">
            <Field label="Nombre *">
              <input required value={nuevo.nombre} onChange={(event) => setNuevo({ ...nuevo, nombre: event.target.value })} placeholder="Ej. Consulta general" />
            </Field>
            <Field label="Categoría">
              <input list="categorias-servicio" value={nuevo.categoria} onChange={(event) => setNuevo({ ...nuevo, categoria: event.target.value })} placeholder="Consulta, Preventivo…" />
              <datalist id="categorias-servicio">
                {categorias.map((categoria) => <option key={categoria} value={categoria} />)}
              </datalist>
            </Field>
            <Field label="Precio C$ *">
              <input required type="number" min="0" step="0.01" value={nuevo.precio} onChange={(event) => setNuevo({ ...nuevo, precio: event.target.value })} placeholder="0.00" />
            </Field>
            <Field label="Descripción" className="full-width">
              <input value={nuevo.descripcion} onChange={(event) => setNuevo({ ...nuevo, descripcion: event.target.value })} placeholder="Descripción breve del servicio" />
            </Field>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn" disabled={creating}>
              {creating ? 'Guardando…' : '✓ Agregar al catálogo'}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}

/* ============================================================
   Clientes y mascotas (Administrador / Recepción)
   ============================================================ */
function ClientsPetsPanel({
  clientes,
  pacientes,
  api,
  showToast,
  onRefreshClientes,
  onRefreshPacientes,
  setError,
}) {
  const [cliente, setCliente] = useState({ nombre: '', telefono: '', email: '', direccion: '' });
  const [paciente, setPaciente] = useState({
    cliente: '',
    nombre: '',
    especie: '',
    raza: '',
    sexo: 'Macho',
    fecha: '',
    peso: '',
  });
  const [savingCliente, setSavingCliente] = useState(false);
  const [savingPaciente, setSavingPaciente] = useState(false);

  useEffect(() => {
    if (!paciente.cliente && clientes.length) {
      setPaciente((prev) => ({ ...prev, cliente: String(clientes[0].id_cliente) }));
    }
  }, [clientes, paciente.cliente]);

  async function crearCliente(e) {
    e.preventDefault();
    setSavingCliente(true);
    setError('');
    try {
      await api('/Cliente/NuevoCliente', {
        method: 'POST',
        body: JSON.stringify({
          NOMBRE_COMPLETO: cliente.nombre,
          TELEFONO: cliente.telefono,
          EMAIL: cliente.email || null,
          DIRECCION: cliente.direccion || null,
        }),
      });
      showToast('✓ Cliente registrado');
      setCliente({ nombre: '', telefono: '', email: '', direccion: '' });
      await Promise.resolve(onRefreshClientes?.());
    } catch (err) {
      setError(`No se pudo registrar el cliente: ${errorText(err)}`);
    } finally {
      setSavingCliente(false);
    }
  }

  async function crearPaciente(e) {
    e.preventDefault();
    if (!paciente.cliente) {
      setError('Selecciona un propietario para la mascota.');
      return;
    }
    setSavingPaciente(true);
    setError('');
    try {
      await api('/Paciente/NuevaCita', {
        method: 'POST',
        body: JSON.stringify({
          ID_CLIENTE: Number(paciente.cliente),
          NOMBRE: paciente.nombre,
          ESPECIE: paciente.especie,
          RAZA: paciente.raza || null,
          SEXO: paciente.sexo,
          FECHA_NACIMIENTO: paciente.fecha,
          PESO_ACTUAL: Number(paciente.peso || 0),
        }),
      });
      showToast('✓ Mascota registrada');
      setPaciente((prev) => ({
        ...prev,
        nombre: '',
        especie: '',
        raza: '',
        fecha: '',
        peso: '',
      }));
      await Promise.resolve(onRefreshPacientes?.());
    } catch (err) {
      setError(`No se pudo registrar la mascota: ${errorText(err)}`);
    } finally {
      setSavingPaciente(false);
    }
  }

  return (
    <div className="panel-two-col">
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Registrar cliente</h2>
            <div className="card-subtitle">Propietarios de las mascotas atendidas en las 3 clínicas.</div>
          </div>
          <span className="badge badge-blue">{clientes.length}</span>
        </div>
        <form onSubmit={crearCliente}>
          <div className="form-section">
            <Field label="Nombre completo *">
              <input required value={cliente.nombre} onChange={(event) => setCliente({ ...cliente, nombre: event.target.value })} placeholder="Juan Pérez" />
            </Field>
            <Field label="Teléfono *">
              <input required value={cliente.telefono} onChange={(event) => setCliente({ ...cliente, telefono: event.target.value })} placeholder="8888-0000" />
            </Field>
            <Field label="Correo">
              <input type="email" value={cliente.email} onChange={(event) => setCliente({ ...cliente, email: event.target.value })} placeholder="correo@ejemplo.com" />
            </Field>
            <Field label="Dirección">
              <input value={cliente.direccion} onChange={(event) => setCliente({ ...cliente, direccion: event.target.value })} placeholder="Barrio, ciudad…" />
            </Field>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn" disabled={savingCliente}>
              {savingCliente ? 'Guardando…' : '✓ Guardar cliente'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Registrar mascota</h2>
            <div className="card-subtitle">Asocia la mascota a un propietario existente.</div>
          </div>
          <span className="badge badge-blue">{pacientes.length}</span>
        </div>
        <form onSubmit={crearPaciente}>
          <div className="form-section">
            <Field label="Propietario *">
              <select required value={paciente.cliente} onChange={(event) => setPaciente({ ...paciente, cliente: event.target.value })}>
                <option value="">— Seleccionar propietario —</option>
                {clientes.map((item) => (
                  <option key={item.id_cliente} value={item.id_cliente}>{item.nombre_completo}</option>
                ))}
              </select>
            </Field>
            <Field label="Nombre de la mascota *">
              <input required value={paciente.nombre} onChange={(event) => setPaciente({ ...paciente, nombre: event.target.value })} placeholder="Max, Luna…" />
            </Field>
            <Field label="Especie *">
              <input required value={paciente.especie} onChange={(event) => setPaciente({ ...paciente, especie: event.target.value })} placeholder="Perro, Gato…" />
            </Field>
            <Field label="Raza">
              <input value={paciente.raza} onChange={(event) => setPaciente({ ...paciente, raza: event.target.value })} placeholder="Labrador, Siamés…" />
            </Field>
            <Field label="Sexo">
              <select value={paciente.sexo} onChange={(event) => setPaciente({ ...paciente, sexo: event.target.value })}>
                <option>Macho</option>
                <option>Hembra</option>
              </select>
            </Field>
            <Field label="Fecha de nacimiento *">
              <input required type="date" value={paciente.fecha} onChange={(event) => setPaciente({ ...paciente, fecha: event.target.value })} />
            </Field>
            <Field label="Peso (kg)">
              <input type="number" min="0" step="0.1" value={paciente.peso} onChange={(event) => setPaciente({ ...paciente, peso: event.target.value })} placeholder="5.2" />
            </Field>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn" disabled={savingPaciente || clientes.length === 0}>
              {savingPaciente ? 'Guardando…' : '✓ Guardar mascota'}
            </button>
          </div>
        </form>
      </section>

      <section className="card full-span">
        <div className="card-header">
          <div>
            <h2>Clientes registrados</h2>
            <div className="card-subtitle">Datos de contacto de los propietarios.</div>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onRefreshClientes}>↻ Actualizar</button>
        </div>
        {clientes.length === 0 ? (
          <EmptyState icon="👥" title="Sin clientes" message="Registra el primer cliente para comenzar." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Nombre</th><th>Teléfono</th><th>Correo</th><th>Dirección</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {clientes.map((item) => (
                  <tr key={item.id_cliente}>
                    <td><span className="badge badge-gray">#{item.id_cliente}</span></td>
                    <td><strong>{item.nombre_completo}</strong></td>
                    <td>{item.telefono || '—'}</td>
                    <td>{item.email || '—'}</td>
                    <td>{item.direccion || '—'}</td>
                    <td><StatusBadge estado={item.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card full-span">
        <div className="card-header">
          <div>
            <h2>Mascotas registradas</h2>
            <div className="card-subtitle">Pacientes vinculados a su propietario.</div>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onRefreshPacientes}>↻ Actualizar</button>
        </div>
        {pacientes.length === 0 ? (
          <EmptyState icon="🐾" title="Sin mascotas" message="Registra la primera mascota para comenzar." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Nombre</th><th>Especie</th><th>Raza</th><th>Sexo</th><th>Nacimiento</th><th>Peso</th><th>Propietario</th><th>Estado</th></tr>
              </thead>
              <tbody>
                {pacientes.map((item) => (
                  <tr key={item.id_paciente}>
                    <td><span className="badge badge-gray">#{item.id_paciente}</span></td>
                    <td><strong>{item.nombre}</strong></td>
                    <td>{item.especie || '—'}</td>
                    <td>{item.raza || '—'}</td>
                    <td>{item.sexo || '—'}</td>
                    <td>{item.fecha_nacimiento ? fmtDate(item.fecha_nacimiento) : '—'}</td>
                    <td>{item.peso_actual ? `${item.peso_actual} kg` : '—'}</td>
                    <td>{clientes.find((clienteItem) => clienteItem.id_cliente === item.id_cliente)?.nombre_completo || `ID ${item.id_cliente}`}</td>
                    <td><StatusBadge estado={item.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/* ============================================================
   Citas (Administrador / Recepción)
   ============================================================ */
function AppointmentsPanel({
  citas,
  pacientes,
  clientes,
  veterinarios,
  sucursales,
  servicios,
  facturas,
  api,
  showToast,
  onRefreshCitas,
  onRefreshFacturas,
  onEmitInvoice,
  onOpenInvoice,
  setError,
}) {
  const emptyForm = {
    paciente: '',
    sucursal: '',
    veterinario: '',
    servicio: '',
    fechaHora: '',
    origen: 'Telefono',
    estado: 'Programada',
  };
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [filterSucursal, setFilterSucursal] = useState('');
  const [filterVet, setFilterVet] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!form.sucursal && sucursales.length) {
      const firstBranch = String(sucursales[0].id_sucursal);
      const firstVet = veterinarios.find((item) => String(item.id_sucursal) === firstBranch);
      setForm((prev) => ({
        ...prev,
        sucursal: firstBranch,
        veterinario: firstVet ? String(firstVet.id_veterinario) : '',
        servicio: prev.servicio || (servicios[0] ? String(servicios[0].id_servicio) : ''),
      }));
    }
  }, [sucursales, veterinarios, servicios, form.sucursal]);

  const vetsForm = veterinarios.filter((item) => String(item.id_sucursal) === String(form.sucursal));

  useEffect(() => {
    if (!form.sucursal) return;
    const available = veterinarios.filter((item) => String(item.id_sucursal) === String(form.sucursal));
    if (available.length && !available.some((item) => String(item.id_veterinario) === String(form.veterinario))) {
      setForm((prev) => ({ ...prev, veterinario: String(available[0].id_veterinario) }));
    }
  }, [form.sucursal, form.veterinario, veterinarios]);

  const vetsFiltro = veterinarios.filter((item) => !filterSucursal || String(item.id_sucursal) === String(filterSucursal));

  useEffect(() => {
    if (filterVet && !vetsFiltro.some((item) => String(item.id_veterinario) === String(filterVet))) {
      setFilterVet('');
    }
  }, [filterSucursal, filterVet, vetsFiltro]);

  const filtered = useMemo(() => {
    const term = normalizeText(search.trim());
    return citas.filter((cita) => {
      if (filterSucursal && String(cita.id_sucursal) !== String(filterSucursal)) return false;
      if (filterVet && String(cita.id_veterinario) !== String(filterVet)) return false;
      if (filterEstado && cita.estado_cita !== filterEstado) return false;
      if (!term) return true;
      return normalizeText(
        `${cita.nombre_mascota} ${cita.nombre_dueno} ${cita.nombre_veterinario} ${cita.nombre_servicio} ${cita.nombre_sucursal}`,
      ).includes(term);
    });
  }, [citas, filterSucursal, filterVet, filterEstado, search]);

  function resetForm() {
    const firstBranch = sucursales[0] ? String(sucursales[0].id_sucursal) : '';
    const firstVet = veterinarios.find((item) => String(item.id_sucursal) === firstBranch);
    setEditing(null);
    setForm({
      ...emptyForm,
      sucursal: firstBranch,
      veterinario: firstVet ? String(firstVet.id_veterinario) : '',
      servicio: servicios[0] ? String(servicios[0].id_servicio) : '',
    });
  }

  function cambiarSucursal(value) {
    const firstVet = veterinarios.find((item) => String(item.id_sucursal) === String(value));
    setForm((prev) => ({
      ...prev,
      sucursal: value,
      veterinario: firstVet ? String(firstVet.id_veterinario) : '',
    }));
  }

  function editar(cita) {
    setEditing(cita.id_citas);
    setForm({
      paciente: String(cita.id_paciente),
      sucursal: String(cita.id_sucursal),
      veterinario: String(cita.id_veterinario),
      servicio: String(cita.id_servicio),
      fechaHora: toDateTimeLocal(cita.fecha_hora),
      origen: cita.origen_contacto || 'Telefono',
      estado: cita.estado_cita || 'Programada',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function guardar(e) {
    e.preventDefault();
    if (!form.paciente) {
      setError('Selecciona la mascota de la cita.');
      return;
    }
    if (!form.fechaHora) {
      setError('Indica la fecha y hora de la cita.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = {
        ID_PACIENTE: Number(form.paciente),
        ID_SUCURSAL: Number(form.sucursal),
        ID_VETERINARIO: Number(form.veterinario),
        ID_SERVICIO: Number(form.servicio),
        FECHA_HORA: form.fechaHora,
        ORIGEN_CONTACTO: form.origen,
        ESTADO_CITA: form.estado || 'Programada',
      };
      await api(editing ? `/Citas/${editing}` : '/Citas/NuevaCita', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      showToast(editing ? '✓ Cita actualizada' : '✓ Cita agendada');
      resetForm();
      await Promise.resolve(onRefreshCitas?.());
    } catch (err) {
      setError(`${editing ? 'No se pudo actualizar' : 'No se pudo agendar'} la cita: ${errorText(err)}`);
    } finally {
      setSaving(false);
    }
  }

  async function cancelar(cita) {
    if (!window.confirm(`¿Cancelar la cita #${cita.id_citas} de ${cita.nombre_mascota}?`)) return;
    setError('');
    try {
      await api(`/Citas/${cita.id_citas}`, { method: 'DELETE' });
      showToast('✓ Cita cancelada');
      await Promise.resolve(onRefreshCitas?.());
    } catch (err) {
      setError(`No se pudo cancelar la cita: ${errorText(err)}`);
    }
  }

  async function facturar(cita) {
    await onEmitInvoice(cita, metodoPago);
    await Promise.resolve(onRefreshFacturas?.());
  }

  function verFacturaDeCita(cita) {
    const factura = (facturas || []).find(
      (item) => String(item.id_cita) === String(cita.id_citas),
    );
    if (!factura) {
      setError(`La cita #${cita.id_citas} aún no tiene factura emitida. Usa “Generar factura” para crearla.`);
      return;
    }
    onOpenInvoice(factura.id_factura);
  }

  return (
    <>
      <section className="card">
        <div className="card-header">
          <div>
            <h2>{editing ? `Editar cita #${editing}` : 'Agendar nueva cita'}</h2>
            <div className="card-subtitle">
              Las citas se pueden agendar en cualquiera de las 3 clínicas. El veterinario debe pertenecer a la clínica seleccionada.
            </div>
          </div>
          {editing && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={resetForm}>Cancelar edición</button>
          )}
        </div>

        <form onSubmit={guardar}>
          <div className="form-section">
            <Field label="Mascota *">
              <select required value={form.paciente} onChange={(event) => setForm({ ...form, paciente: event.target.value })}>
                <option value="">— Seleccionar mascota —</option>
                {pacientes.map((item) => (
                  <option key={item.id_paciente} value={item.id_paciente}>
                    {item.nombre} · {item.especie} · {clientes.find((cli) => cli.id_cliente === item.id_cliente)?.nombre_completo || `ID ${item.id_cliente}`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Servicio *">
              <select required value={form.servicio} onChange={(event) => setForm({ ...form, servicio: event.target.value })}>
                {servicios.map((item) => (
                  <option key={item.id_servicio} value={item.id_servicio}>
                    {item.nombre_servicio} · {money(item.precio)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Clínica *">
              <select required value={form.sucursal} onChange={(event) => cambiarSucursal(event.target.value)}>
                {sucursales.map((item) => (
                  <option key={item.id_sucursal} value={item.id_sucursal}>{item.nombre_sucursal}</option>
                ))}
              </select>
            </Field>
            <Field label="Veterinario *">
              <select required value={form.veterinario} onChange={(event) => setForm({ ...form, veterinario: event.target.value })}>
                <option value="">— Seleccionar veterinario —</option>
                {vetsForm.map((item) => (
                  <option key={item.id_veterinario} value={item.id_veterinario}>
                    {item.nombre_completo} · {item.especialidad || item.area}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Fecha y hora *">
              <input required type="datetime-local" value={form.fechaHora} onChange={(event) => setForm({ ...form, fechaHora: event.target.value })} />
            </Field>
            <Field label="Canal de origen">
              <select value={form.origen} onChange={(event) => setForm({ ...form, origen: event.target.value })}>
                <option>Telefono</option>
                <option>WhatsApp</option>
                <option>Facebook</option>
                <option>Instagram</option>
                <option>Web</option>
                <option>Presencial</option>
              </select>
            </Field>
            <Field label="Estado">
              <select value={form.estado} onChange={(event) => setForm({ ...form, estado: event.target.value })}>
                <option>Programada</option>
                <option>Confirmada</option>
                <option>Atendida</option>
                <option>Cancelada</option>
              </select>
            </Field>
            <Field label="Método de pago para facturar">
              <select value={metodoPago} onChange={(event) => setMetodoPago(event.target.value)}>
                <option>Efectivo</option>
                <option>Tarjeta</option>
                <option>Transferencia</option>
                <option>Sinpe Móvil</option>
              </select>
            </Field>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={resetForm}>Limpiar</button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Guardando…' : editing ? '✓ Guardar cambios' : '📅 Agendar cita'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Citas registradas</h2>
            <div className="card-subtitle">Filtra por clínica, veterinario, estado o texto libre.</div>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onRefreshCitas}>↻ Actualizar</button>
        </div>

        <div className="filter-grid appointment-filters">
          <label className="field">
            <span>Clínica</span>
            <select value={filterSucursal} onChange={(event) => setFilterSucursal(event.target.value)}>
              <option value="">Todas las clínicas</option>
              {sucursales.map((item) => (
                <option key={item.id_sucursal} value={item.id_sucursal}>{item.nombre_sucursal}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Veterinario</span>
            <select value={filterVet} onChange={(event) => setFilterVet(event.target.value)}>
              <option value="">Todos los veterinarios</option>
              {vetsFiltro.map((item) => (
                <option key={item.id_veterinario} value={item.id_veterinario}>{item.nombre_completo}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Estado</span>
            <select value={filterEstado} onChange={(event) => setFilterEstado(event.target.value)}>
              <option value="">Todos los estados</option>
              <option>Programada</option>
              <option>Confirmada</option>
              <option>Atendida</option>
              <option>Cancelada</option>
            </select>
          </label>
          <label className="field">
            <span>Buscar</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Mascota, dueño, servicio…" />
          </label>
        </div>

        <div className="table-summary">
          <span>{filtered.length} de {citas.length} citas</span>
          <span className="muted">El precio de la factura se toma del servicio al momento de facturar.</span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon="📅" title="Sin citas para mostrar" message="Cambia los filtros o agenda una nueva cita." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Fecha y hora</th>
                  <th>Mascota / dueño</th>
                  <th>Servicio</th>
                  <th>Clínica</th>
                  <th>Veterinario</th>
                  <th>Origen</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cita) => (
                  <tr key={cita.id_citas}>
                    <td><span className="badge badge-gray">#{cita.id_citas}</span></td>
                    <td>{fmtDateTime(cita.fecha_hora)}</td>
                    <td>
                      <strong>{cita.nombre_mascota}</strong>
                      <span className="cell-sub">{cita.nombre_dueno}</span>
                    </td>
                    <td>{cita.nombre_servicio}</td>
                    <td>{cita.nombre_sucursal}</td>
                    <td>{cita.nombre_veterinario}</td>
                    <td><ChannelChip canal={cita.origen_contacto} /></td>
                    <td><StatusBadge estado={cita.estado_cita} /></td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-sm btn-ghost" onClick={() => editar(cita)}>Editar</button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          disabled={cita.estado_cita === 'Cancelada'}
                          onClick={() => cancelar(cita)}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={cita.estado_cita === 'Cancelada'}
                          onClick={() => facturar(cita)}
                        >
                          Generar factura
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost"
                          onClick={() => verFacturaDeCita(cita)}
                          title="Abrir la factura asociada a esta cita"
                        >
                          Ver factura
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

/* ============================================================
   Turnos 24/7 (Administrador)
   ============================================================ */
function ShiftsPanel({ sucursales, veterinarios, turnos, onRefreshCatalog }) {
  const days = Array.from({ length: 7 }, (_, index) => addDaysKey(index));
  const slots = [
    { key: '00:00', label: '00:00–08:00', hint: 'Madrugada' },
    { key: '08:00', label: '08:00–16:00', hint: 'Mañana' },
    { key: '16:00', label: '16:00–23:59', hint: 'Tarde / noche' },
  ];

  const totalSlots = sucursales.length * days.length * slots.length;
  let coveredSlots = 0;
  for (const sucursal of sucursales) {
    for (const day of days) {
      for (const slot of slots) {
        if (turnos.some((turno) => (
          String(turno.id_sucursal) === String(sucursal.id_sucursal)
          && dateKey(turno.fecha) === day
          && fmtTime(turno.hora_inicio) === slot.key
        ))) {
          coveredSlots += 1;
        }
      }
    }
  }
  const coverage = totalSlots ? Math.round((coveredSlots / totalSlots) * 100) : 0;

  return (
    <>
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Supervisión de clínicas y guardias 24/7</h2>
            <div className="card-subtitle">
              Cada clínica tiene 4 veterinarios. Los turnos de 8 horas se rotan para cubrir las 24 horas durante los próximos 7 días.
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onRefreshCatalog}>↻ Actualizar</button>
        </div>

        <div className="coverage-summary">
          <div>
            <span className="coverage-number">{coverage}%</span>
            <span>Cobertura de los próximos 7 días</span>
          </div>
          <div>
            <strong>{coveredSlots}/{totalSlots}</strong>
            <span>bloques con titular</span>
          </div>
          <div>
            <strong>{veterinarios.length}</strong>
            <span>veterinarios activos</span>
          </div>
          <div>
            <strong>{sucursales.length}</strong>
            <span>clínicas supervisadas</span>
          </div>
        </div>
      </section>

      {sucursales.map((sucursal) => {
        const vets = veterinarios.filter((item) => String(item.id_sucursal) === String(sucursal.id_sucursal));
        return (
          <section className="card" key={sucursal.id_sucursal}>
            <div className="card-header branch-header">
              <div>
                <span className="eyebrow">{sucursal.ciudad || 'Managua'}</span>
                <h2>{sucursal.nombre_sucursal}</h2>
                <div className="card-subtitle">
                  📍 {sucursal.direccion || 'Dirección no registrada'} · ☎ {sucursal.telefono || 'Sin teléfono'}
                </div>
              </div>
              <div className="branch-vets">
                {vets.map((item) => (
                  <span className="branch-vet-chip" key={item.id_veterinario}>
                    {item.nombre_completo} · {item.area || item.especialidad}
                  </span>
                ))}
              </div>
            </div>

            <div className="table-wrap">
              <table className="shift-table">
                <thead>
                  <tr>
                    <th>Día</th>
                    {slots.map((slot) => (
                      <th key={slot.key}>
                        {slot.label}
                        <span className="th-sub">{slot.hint}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {days.map((day) => (
                    <tr key={day}>
                      <td><strong>{fmtDate(day)}</strong></td>
                      {slots.map((slot) => {
                        const turno = turnos.find((item) => (
                          String(item.id_sucursal) === String(sucursal.id_sucursal)
                          && dateKey(item.fecha) === day
                          && fmtTime(item.hora_inicio) === slot.key
                        ));
                        return (
                          <td key={slot.key}>
                            {turno ? (
                              <span className="shift-cover">
                                <strong>{turno.nombre_veterinario}</strong>
                                <small>{fmtShift(turno.hora_inicio, turno.hora_fin)}</small>
                              </span>
                            ) : (
                              <span className="shift-missing">⚠ Sin titular</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );
}

/* ============================================================
   Facturas (Administrador / Recepción)
   ============================================================ */
function InvoicesPanel({ facturas, sucursales, onOpenInvoice, onRefreshFacturas }) {
  const [search, setSearch] = useState('');
  const [filterSucursal, setFilterSucursal] = useState('');
  const [filterEstado, setFilterEstado] = useState('');

  const filtered = useMemo(() => {
    const term = normalizeText(search.trim());
    return facturas.filter((factura) => {
      if (filterSucursal && String(factura.id_sucursal) !== String(filterSucursal)) return false;
      if (filterEstado && factura.estado_factura !== filterEstado) return false;
      if (!term) return true;
      return normalizeText(
        `${factura.numero_factura} ${factura.nombre_cliente} ${factura.nombre_paciente} ${factura.nombre_sucursal} ${factura.nombre_veterinario}`,
      ).includes(term);
    });
  }, [facturas, search, filterSucursal, filterEstado]);

  const totalFacturado = filtered.reduce((sum, factura) => sum + Number(factura.total_pagar || 0), 0);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Historial de facturas</h2>
          <div className="card-subtitle">
            Consulta y reimprime cualquier factura emitida. El detalle incluye IVA del 15% y datos completos de la cita.
          </div>
        </div>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onRefreshFacturas}>↻ Actualizar</button>
      </div>

      <div className="filter-grid invoice-filters">
        <label className="field">
          <span>Clínica</span>
          <select value={filterSucursal} onChange={(event) => setFilterSucursal(event.target.value)}>
            <option value="">Todas las clínicas</option>
            {sucursales.map((item) => (
              <option key={item.id_sucursal} value={item.id_sucursal}>{item.nombre_sucursal}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Estado</span>
          <select value={filterEstado} onChange={(event) => setFilterEstado(event.target.value)}>
            <option value="">Todos los estados</option>
            <option>Emitida</option>
            <option>Pagada</option>
            <option>Anulada</option>
          </select>
        </label>
        <label className="field">
          <span>Buscar</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Folio, cliente, mascota…" />
        </label>
      </div>

      <div className="table-summary">
        <span>{filtered.length} de {facturas.length} facturas</span>
        <strong>Total filtrado: {money(totalFacturado)}</strong>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="🧾" title="Sin facturas para mostrar" message="Emite una factura desde una cita para verla aquí." />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Folio</th>
                <th>Emisión</th>
                <th>Cliente</th>
                <th>Mascota</th>
                <th>Clínica</th>
                <th>Veterinario</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((factura) => (
                <tr key={factura.id_factura}>
                  <td><strong>{factura.numero_factura || `#${factura.id_factura}`}</strong><span className="cell-sub">Cita #{factura.id_cita}</span></td>
                  <td>{fmtDateTime(factura.fecha_emision)}</td>
                  <td>{factura.nombre_cliente || '—'}</td>
                  <td>{factura.nombre_paciente || '—'}</td>
                  <td>{factura.nombre_sucursal || '—'}</td>
                  <td>{factura.nombre_veterinario || '—'}</td>
                  <td><strong>{money(factura.total_pagar)}</strong></td>
                  <td><StatusBadge estado={factura.estado_factura} /></td>
                  <td>
                    <button type="button" className="btn btn-sm" onClick={() => onOpenInvoice(factura.id_factura)}>
                      Ver / Imprimir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ============================================================
   WhatsApp / mensajes (Recepción)
   ============================================================ */
function MessagesPanel({
  mensajes,
  api,
  showToast,
  onRefreshMensajes,
  sucursales,
  veterinarios,
  servicios,
  setError,
}) {
  const [canal, setCanal] = useState('WhatsApp');
  const [remitente, setRemitente] = useState('');
  const [texto, setTexto] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterCanal, setFilterCanal] = useState('');
  const [filterEstado, setFilterEstado] = useState('');

  const filtered = useMemo(() => {
    return mensajes.filter((mensaje) => {
      if (filterCanal && mensaje.canal !== filterCanal) return false;
      if (filterEstado && mensaje.estado !== filterEstado) return false;
      return true;
    });
  }, [mensajes, filterCanal, filterEstado]);

  async function registrar(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api('/MensajeSocial', {
        method: 'POST',
        body: JSON.stringify({ CANAL: canal, REMITENTE: remitente, TEXTO: texto, ESTADO: 'Nuevo' }),
      });
      showToast('✓ Mensaje registrado');
      setRemitente('');
      setTexto('');
      await Promise.resolve(onRefreshMensajes?.());
    } catch (err) {
      setError(`No se pudo registrar el mensaje: ${errorText(err)}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Bandeja de WhatsApp y redes sociales</h2>
            <div className="card-subtitle">
              Registra mensajes entrantes y usa el simulador para probar el agendamiento automático por WhatsApp.
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onRefreshMensajes}>↻ Actualizar</button>
        </div>

        <form onSubmit={registrar}>
          <div className="form-section">
            <Field label="Canal">
              <select value={canal} onChange={(event) => setCanal(event.target.value)}>
                <option>WhatsApp</option>
                <option>Facebook</option>
                <option>Instagram</option>
                <option>Web</option>
                <option>Telefono</option>
              </select>
            </Field>
            <Field label="Remitente *">
              <input required value={remitente} onChange={(event) => setRemitente(event.target.value)} placeholder="Teléfono o ID del remitente" />
            </Field>
            <Field label="Mensaje *" className="full-width">
              <input required value={texto} onChange={(event) => setTexto(event.target.value)} placeholder="Texto del mensaje recibido" />
            </Field>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Guardando…' : '✓ Registrar mensaje'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Mensajes recibidos</h2>
            <div className="card-subtitle">Los mensajes con cita asociada fueron agendados por el webhook.</div>
          </div>
        </div>

        <div className="filter-grid message-filters">
          <label className="field">
            <span>Canal</span>
            <select value={filterCanal} onChange={(event) => setFilterCanal(event.target.value)}>
              <option value="">Todos los canales</option>
              <option>WhatsApp</option>
              <option>Facebook</option>
              <option>Instagram</option>
              <option>Web</option>
              <option>Telefono</option>
            </select>
          </label>
          <label className="field">
            <span>Estado</span>
            <select value={filterEstado} onChange={(event) => setFilterEstado(event.target.value)}>
              <option value="">Todos los estados</option>
              <option>Nuevo</option>
              <option>Atendido</option>
            </select>
          </label>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon="💬" title="Sin mensajes" message="Los mensajes entrantes aparecerán aquí." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Canal</th><th>Remitente</th><th>Mensaje</th><th>Fecha</th><th>Estado</th><th>Cita</th></tr>
              </thead>
              <tbody>
                {filtered.map((mensaje) => (
                  <tr key={mensaje.id_mensaje}>
                    <td><span className="badge badge-gray">#{mensaje.id_mensaje}</span></td>
                    <td><ChannelChip canal={mensaje.canal} /></td>
                    <td><strong>{mensaje.remitente}</strong></td>
                    <td className="cell-wrap">{mensaje.texto}</td>
                    <td>{fmtDateTime(mensaje.fecha_recepcion)}</td>
                    <td><StatusBadge estado={mensaje.estado} /></td>
                    <td>{mensaje.id_cita ? <span className="badge badge-blue">#{mensaje.id_cita}</span> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <WhatsAppSimulator
        sucursales={sucursales}
        veterinarios={veterinarios}
        servicios={servicios}
      />
    </>
  );
}

/* ============================================================
   Agenda y expediente clínico (Veterinario)
   ============================================================ */
function VetAgendaPanel({
  misCitas,
  vet,
  vetId,
  api,
  showToast,
  onRefreshMisCitas,
  setError,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [expedientes, setExpedientes] = useState([]);
  const [enmiendas, setEnmiendas] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [form, setForm] = useState({
    motivo: '',
    sintomas: '',
    diagnostico: '',
    tratamientos: '',
    receta: '',
  });
  const [nota, setNota] = useState('');
  const [savingExpediente, setSavingExpediente] = useState(false);
  const [savingEnmienda, setSavingEnmienda] = useState(false);

  const selectedCita = misCitas.find((cita) => String(cita.id_citas) === String(selectedId)) || null;
  const pacienteExpedientes = selectedCita
    ? expedientes.filter((expediente) => expediente.id_paciente === selectedCita.id_paciente)
    : [];
  const expedienteCita = selectedCita
    ? pacienteExpedientes.find((expediente) => expediente.id_citas === selectedCita.id_citas)
    : null;
  const otrosExpedientes = selectedCita
    ? pacienteExpedientes.filter((expediente) => expediente.id_citas !== selectedCita.id_citas)
    : [];

  const citasOrdenadas = [...misCitas].sort((a, b) => String(a.fecha_hora).localeCompare(String(b.fecha_hora)));

  async function cargarHistorial(cita) {
    if (!cita) return;
    setHistoryLoading(true);
    setError('');
    try {
      const [listaExpedientes, listaEnmiendas] = await Promise.all([
        api(`/Expediente/paciente/${cita.id_paciente}`),
        api('/Enmienda'),
      ]);
      setExpedientes(Array.isArray(listaExpedientes) ? listaExpedientes : []);
      setEnmiendas(Array.isArray(listaEnmiendas) ? listaEnmiendas : []);
    } catch (err) {
      setError(`No se pudo cargar el expediente clínico: ${errorText(err)}`);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function abrirHistorial(cita) {
    setSelectedId(cita.id_citas);
    setForm({ motivo: '', sintomas: '', diagnostico: '', tratamientos: '', receta: '' });
    setNota('');
    await cargarHistorial(cita);
  }

  async function crearExpediente(e) {
    e.preventDefault();
    if (!selectedCita) return;
    if (!form.diagnostico.trim()) {
      setError('El diagnóstico es obligatorio para crear el expediente.');
      return;
    }
    setSavingExpediente(true);
    setError('');
    try {
      await api('/Expediente', {
        method: 'POST',
        body: JSON.stringify({
          ID_PACIENTE: selectedCita.id_paciente,
          ID_CITAS: selectedCita.id_citas,
          MOTIVO_VISITA: form.motivo || null,
          SINTOMAS: form.sintomas || null,
          DIAGNOSTICO: form.diagnostico,
          TRATAMIENTOS: form.tratamientos || null,
          RECETA_MEDICA: form.receta || null,
        }),
      });
      showToast('✓ Expediente registrado (inmutable)');
      setForm({ motivo: '', sintomas: '', diagnostico: '', tratamientos: '', receta: '' });
      await cargarHistorial(selectedCita);
    } catch (err) {
      setError(`No se pudo crear el expediente: ${errorText(err)}`);
    } finally {
      setSavingExpediente(false);
    }
  }

  async function agregarEnmienda(e) {
    e.preventDefault();
    if (!expedienteCita) return;
    if (!nota.trim()) {
      setError('Escribe la nota de la enmienda.');
      return;
    }
    if (!vetId) {
      setError('Tu cuenta no está vinculada a un perfil de veterinario.');
      return;
    }
    setSavingEnmienda(true);
    setError('');
    try {
      await api('/Enmienda', {
        method: 'POST',
        body: JSON.stringify({
          ID_EXPEDIENTE: expedienteCita.id_expediente,
          ID_VETERINARIO: Number(vetId),
          NOTA_ADICIONAL: nota,
        }),
      });
      showToast('✓ Enmienda agregada (no editable)');
      setNota('');
      await cargarHistorial(selectedCita);
    } catch (err) {
      setError(`No se pudo agregar la enmienda: ${errorText(err)}`);
    } finally {
      setSavingEnmienda(false);
    }
  }

  return (
    <>
      <section className="card vet-profile-banner">
        <div className="vet-profile-banner-top">
          <Avatar
            name={vet?.nombre_completo || 'Veterinario'}
            src={vet?.foto_url}
            size={88}
            className="vet-profile-photo"
          />
          <div>
            <span className="eyebrow">Mi perfil profesional</span>
            <h2>{vet?.nombre_completo || 'Perfil veterinario'}</h2>
            <p>
              {vet?.nombre_sucursal || 'Clínica asignada'} · {vet?.area || 'Área no registrada'} · {vet?.especialidad || 'Especialidad no registrada'}
            </p>
            <div className="vet-profile-contact">
              <span>📞 {vet?.telefono || 'Sin teléfono'}</span>
              {vet?.estado && <StatusBadge estado={vet.estado} />}
            </div>
          </div>
        </div>
        <p className="vet-profile-cv">{vet?.cv_descripcion || 'El perfil completo se administra desde el catálogo público de veterinarios.'}</p>
        <div className="vet-profile-note">
          <strong>🔒 Aislamiento por rol:</strong> este panel usa <code>GET /api/Citas/MisCitas</code>. Solo se muestran las citas asignadas a tu ID de veterinario.
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Mi agenda</h2>
            <div className="card-subtitle">Selecciona una cita para consultar el expediente del paciente.</div>
          </div>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onRefreshMisCitas}>↻ Actualizar</button>
        </div>

        {citasOrdenadas.length === 0 ? (
          <EmptyState icon="📅" title="Sin citas asignadas" message="Cuando recepción te asigne una cita aparecerá aquí." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Fecha y hora</th>
                  <th>Mascota / dueño</th>
                  <th>Servicio</th>
                  <th>Clínica</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {citasOrdenadas.map((cita) => (
                  <tr key={cita.id_citas} className={String(selectedId) === String(cita.id_citas) ? 'row-selected' : ''}>
                    <td><span className="badge badge-gray">#{cita.id_citas}</span></td>
                    <td>{fmtDateTime(cita.fecha_hora)}</td>
                    <td>
                      <strong>{cita.nombre_mascota}</strong>
                      <span className="cell-sub">{cita.nombre_dueno}</span>
                    </td>
                    <td>{cita.nombre_servicio}</td>
                    <td>{cita.nombre_sucursal}</td>
                    <td><StatusBadge estado={cita.estado_cita} /></td>
                    <td>
                      <button type="button" className="btn btn-sm" onClick={() => abrirHistorial(cita)}>
                        Historial clínico
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedCita && (
        <section className="card clinical-panel">
          <div className="card-header">
            <div>
              <span className="eyebrow">Expediente clínico inmutable</span>
              <h2>{selectedCita.nombre_mascota} · {selectedCita.nombre_dueno}</h2>
              <div className="card-subtitle">
                Cita #{selectedCita.id_citas} · {fmtDateTime(selectedCita.fecha_hora)} · {selectedCita.nombre_servicio} · {selectedCita.nombre_sucursal}
              </div>
            </div>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSelectedId(null)}>Cerrar</button>
          </div>

          <LoadingBar active={historyLoading} />

          {!historyLoading && !expedienteCita && (
            <div className="clinical-create">
              <div className="immutability-note">
                📋 Este expediente se registrará una sola vez. No se puede editar ni eliminar; cualquier corrección se agrega como enmienda.
              </div>
              <form onSubmit={crearExpediente}>
                <div className="form-section">
                  <Field label="Motivo de visita">
                    <input value={form.motivo} onChange={(event) => setForm({ ...form, motivo: event.target.value })} placeholder="Ej. Control anual" />
                  </Field>
                  <Field label="Síntomas">
                    <input value={form.sintomas} onChange={(event) => setForm({ ...form, sintomas: event.target.value })} placeholder="Ej. Decaimiento, falta de apetito" />
                  </Field>
                  <Field label="Diagnóstico *" className="full-width">
                    <textarea rows="2" required value={form.diagnostico} onChange={(event) => setForm({ ...form, diagnostico: event.target.value })} placeholder="Diagnóstico clínico" />
                  </Field>
                  <Field label="Tratamientos" className="full-width">
                    <textarea rows="2" value={form.tratamientos} onChange={(event) => setForm({ ...form, tratamientos: event.target.value })} placeholder="Tratamiento indicado" />
                  </Field>
                  <Field label="Receta médica" className="full-width">
                    <textarea rows="2" value={form.receta} onChange={(event) => setForm({ ...form, receta: event.target.value })} placeholder="Medicamentos y dosis" />
                  </Field>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn" disabled={savingExpediente}>
                    {savingExpediente ? 'Guardando…' : '✓ Crear expediente inmutable'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {!historyLoading && expedienteCita && (
            <div className="clinical-record">
              <div className="immutability-note">
                🔒 Registro inmutable desde {fmtDateTime(expedienteCita.fecha_registro)}. No existe edición ni eliminación; las correcciones se agregan como enmiendas.
              </div>

              <div className="clinical-grid">
                <div><span>Motivo</span><strong>{expedienteCita.motivo_visita || '—'}</strong></div>
                <div><span>Síntomas</span><strong>{expedienteCita.sintomas || '—'}</strong></div>
                <div className="full-width"><span>Diagnóstico</span><strong>{expedienteCita.diagnostico || '—'}</strong></div>
                <div className="full-width"><span>Tratamientos</span><strong>{expedienteCita.tratamientos || '—'}</strong></div>
                <div className="full-width"><span>Receta médica</span><strong>{expedienteCita.receta_medica || '—'}</strong></div>
              </div>

              <div className="amendments">
                <h3>Enmiendas del expediente</h3>
                {enmiendas.filter((enmienda) => enmienda.id_expediente === expedienteCita.id_expediente).length === 0 ? (
                  <p className="muted">Aún no hay enmiendas para este expediente.</p>
                ) : (
                  <ul className="amendment-list">
                    {enmiendas
                      .filter((enmienda) => enmienda.id_expediente === expedienteCita.id_expediente)
                      .map((enmienda) => (
                        <li key={enmienda.id_enmienda}>
                          <span>{fmtDateTime(enmienda.fecha_enmienda)}</span>
                          <p>{enmienda.nota_adicional}</p>
                        </li>
                      ))}
                  </ul>
                )}

                <form onSubmit={agregarEnmienda} className="amendment-form">
                  <Field label="Nueva enmienda (no editable)">
                    <textarea
                      rows="2"
                      value={nota}
                      onChange={(event) => setNota(event.target.value)}
                      placeholder="Corrección o aclaración que se anexa al expediente original"
                    />
                  </Field>
                  <button type="submit" className="btn" disabled={savingEnmienda}>
                    {savingEnmienda ? 'Guardando…' : '✓ Agregar enmienda'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {!historyLoading && otrosExpedientes.length > 0 && (
            <div className="previous-records">
              <h3>Historial previo del paciente</h3>
              {otrosExpedientes.map((expediente) => (
                <article key={expediente.id_expediente} className="previous-record">
                  <div>
                    <strong>Expediente #{expediente.id_expediente}</strong>
                    <span>{fmtDateTime(expediente.fecha_registro)} · Cita #{expediente.id_citas}</span>
                  </div>
                  <p><strong>Diagnóstico:</strong> {expediente.diagnostico || '—'}</p>
                  {enmiendas.filter((enmienda) => enmienda.id_expediente === expediente.id_expediente).length > 0 && (
                    <ul>
                      {enmiendas
                        .filter((enmienda) => enmienda.id_expediente === expediente.id_expediente)
                        .map((enmienda) => (
                          <li key={enmienda.id_enmienda}>{enmienda.nota_adicional}</li>
                        ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}

        </section>
      )}
    </>
  );
}

/* ============================================================
   Guardias del veterinario
   ============================================================ */
function VetShiftsPanel({ vet, vetId, turnos, onRefreshCatalog }) {
  const hoy = todayKey();
  const propias = turnos
    .filter((turno) => String(turno.id_veterinario) === String(vetId) && dateKey(turno.fecha) >= hoy)
    .sort((a, b) => `${dateKey(a.fecha)} ${String(a.hora_inicio)}`.localeCompare(`${dateKey(b.fecha)} ${String(b.hora_inicio)}`));

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <span className="eyebrow">Cobertura 24/7</span>
          <h2>Mis guardias · {vet?.nombre_sucursal || 'Mi clínica'}</h2>
          <div className="card-subtitle">
            Turnos de 8 horas asignados a tu perfil. La rotación cubre madrugada, mañana y tarde/noche durante los 7 días.
          </div>
        </div>
        <button type="button" className="btn btn-sm btn-ghost" onClick={onRefreshCatalog}>↻ Actualizar</button>
      </div>

      {propias.length === 0 ? (
        <EmptyState icon="🕐" title="Sin guardias próximas" message="No tienes turnos de guardia registrados para los próximos días." />
      ) : (
        <div className="shift-cards">
          {propias.map((turno) => (
            <article className="shift-card" key={turno.id_turno}>
              <span className="shift-card-day">{fmtDate(turno.fecha)}</span>
              <strong>{fmtShift(turno.hora_inicio, turno.hora_fin)}</strong>
              <span>{turno.nombre_sucursal}</span>
              <StatusBadge estado={turno.estado} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
