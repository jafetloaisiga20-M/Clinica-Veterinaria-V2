import { useEffect, useMemo, useState } from 'react';
import Dashboard from './components/Dashboard';
import LoginView from './components/LoginView';
import ServerConfigModal from './components/ServerConfigModal';
import VetProfiles from './components/VetProfiles';
import WhatsAppSimulator from './components/WhatsAppSimulator';
import { EmptyState, LoadingBar } from './components/ui';
import { API_BASE_STORAGE_KEY, getApiBase } from './apiConfig';
import {
  canon,
  canonList,
  errorMessage,
  fmtDate,
  fmtDateTime,
  money,
  toDateTimeLocal,
} from './lib/format';
import './App.css';

const WA_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '50500000000';
const YEAR = new Date().getFullYear();

const TOKEN_KEY = 'saludanimal_token';
const ROLE_KEY = 'saludanimal_role';
const SERVER_PROMPTED_KEY = 'saludanimal_server_prompted';

const CATEGORY_VISUALS = {
  consulta: { icon: '🩺', color: '#dbeafe' },
  preventivo: { icon: '💉', color: '#dcfce7' },
  estetica: { icon: '✂️', color: '#fce7f3' },
  cirugia: { icon: '🔬', color: '#fef3c7' },
  diagnostico: { icon: '📡', color: '#f3e8ff' },
  emergencia: { icon: '🚑', color: '#fee2e2' },
  laboratorio: { icon: '🧪', color: '#e0f2fe' },
  hospitalizacion: { icon: '🏥', color: '#ede9fe' },
};

function serviceVisual(categoria, nombre) {
  const text = String(`${categoria || ''} ${nombre || ''}`).toLowerCase();
  const key = Object.keys(CATEGORY_VISUALS).find((item) => text.includes(item));
  return CATEGORY_VISUALS[key] || { icon: '🐾', color: '#ccfbf1' };
}

function parseJwtSession(jwtToken) {
  if (!jwtToken || typeof jwtToken !== 'string') return null;
  try {
    const parts = jwtToken.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(decodeURIComponent(
      atob(padded).split('').map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`).join(''),
    ));
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return {
      username: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name']
        || payload.unique_name
        || payload.name
        || '',
      role: payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
        || payload.role
        || '',
      sucursal: payload.sucursal || '',
      usuario: payload.usuario || '',
      idVeterinario: payload.ID_VETERINARIO || '',
      exp: payload.exp || 0,
    };
  } catch {
    return null;
  }
}

function getInitialToken() {
  const stored = localStorage.getItem(TOKEN_KEY) || '';
  if (!stored) return '';
  if (!parseJwtSession(stored)) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    return '';
  }
  return stored;
}

async function readResponse(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return canon(JSON.parse(text));
  } catch {
    return text;
  }
}

const EMPTY_BOOKING = {
  nombre: '',
  telefono: '',
  email: '',
  direccion: '',
  mascota: '',
  especie: '',
  raza: '',
  sexo: 'Macho',
  fechaNacimiento: '',
  peso: '',
  servicio: '',
  sucursal: '',
  veterinario: '',
  fechaHora: '',
};

export default function App() {
  const [page, setPage] = useState('home');
  const [serverConfigOpen, setServerConfigOpen] = useState(() => {
    try {
      return Boolean(window.Capacitor?.isNativePlatform?.())
        && !localStorage.getItem(API_BASE_STORAGE_KEY)
        && !localStorage.getItem(SERVER_PROMPTED_KEY);
    } catch {
      return false;
    }
  });

  const [token, setToken] = useState(getInitialToken);
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_KEY) || '');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [sucursales, setSucursales] = useState([]);
  const [veterinarios, setVeterinarios] = useState([]);
  const [turnos, setTurnos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [clientes, setClientes] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [citas, setCitas] = useState([]);
  const [mensajes, setMensajes] = useState([]);
  const [facturas, setFacturas] = useState([]);
  const [misCitas, setMisCitas] = useState([]);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState('');
  const [toasts, setToasts] = useState([]);

  const [bookingForm, setBookingForm] = useState(EMPTY_BOOKING);
  const [booking, setBooking] = useState(false);
  const [bookingConfirmation, setBookingConfirmation] = useState(null);

  const session = parseJwtSession(token);
  const activeRole = session?.role || role;
  const activeUser = session?.username || '';
  const activeSucursalId = session?.sucursal || '';
  const activeVetId = session?.idVeterinario || '';

  const activeServices = useMemo(
    () => servicios.filter((servicio) => !servicio.estado || servicio.estado === 'Activo'),
    [servicios],
  );
  const activeVets = useMemo(
    () => veterinarios.filter((vet) => !vet.estado || vet.estado === 'Activo'),
    [veterinarios],
  );
  const bookingVets = useMemo(
    () => activeVets.filter((vet) => String(vet.id_sucursal) === String(bookingForm.sucursal)),
    [activeVets, bookingForm.sucursal],
  );
  const selectedBranch = sucursales.find(
    (item) => String(item.id_sucursal) === String(bookingForm.sucursal),
  );

  useEffect(() => {
    if (!serverConfigOpen) return;
    try {
      localStorage.setItem(SERVER_PROMPTED_KEY, '1');
    } catch {
      /* almacenamiento no disponible */
    }
  }, [serverConfigOpen]);

  useEffect(() => {
    loadPublic();
    // Los catálogos públicos se cargan una sola vez al iniciar la aplicación.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!sucursales.length && !veterinarios.length && !servicios.length) return;
    setBookingForm((prev) => {
      const next = { ...prev };
      let changed = false;

      if (!next.sucursal || !sucursales.some((item) => String(item.id_sucursal) === String(next.sucursal))) {
        next.sucursal = sucursales[0] ? String(sucursales[0].id_sucursal) : '';
        changed = true;
      }

      const branchVets = veterinarios.filter(
        (vet) => String(vet.id_sucursal) === String(next.sucursal) && (!vet.estado || vet.estado === 'Activo'),
      );
      if (!next.veterinario || !branchVets.some((vet) => String(vet.id_veterinario) === String(next.veterinario))) {
        next.veterinario = branchVets[0] ? String(branchVets[0].id_veterinario) : '';
        changed = true;
      }

      if (!next.servicio || !servicios.some((servicio) => String(servicio.id_servicio) === String(next.servicio))) {
        next.servicio = servicios[0] ? String(servicios[0].id_servicio) : '';
        changed = true;
      }

      return changed ? next : prev;
    });
  }, [sucursales, veterinarios, servicios]);

  function showToast(message, type = 'success') {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  }

  function go(nextPage) {
    setPage(nextPage);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function clearInternalData() {
    setClientes([]);
    setPacientes([]);
    setCitas([]);
    setMensajes([]);
    setFacturas([]);
    setMisCitas([]);
  }

  function logout(reason = '') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    setToken('');
    setRole('');
    clearInternalData();
    if (reason) {
      setLoginError(reason);
      setPage('admin');
    }
  }

  function handleServerChanged() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    setToken('');
    setRole('');
    setServerConfigOpen(false);
    window.location.reload();
  }

  async function api(path, options = {}) {
    const headers = {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };
    const response = await fetch(`${getApiBase()}${path}`, { ...options, headers });
    const body = await readResponse(response);

    if (response.status === 401) {
      logout('Tu sesión expiró. Inicia sesión nuevamente.');
      const expired = new Error('Tu sesión expiró. Inicia sesión nuevamente.');
      expired.status = 401;
      throw expired;
    }

    if (!response.ok) {
      const failure = new Error(errorMessage(body, `No se pudo completar la operación (código ${response.status}).`));
      failure.status = response.status;
      failure.body = body;
      throw failure;
    }

    return body;
  }

  async function publicGet(path) {
    const response = await fetch(`${getApiBase()}${path}`);
    const body = await readResponse(response);
    if (!response.ok) {
      throw new Error(errorMessage(body, `No se pudo cargar la información (código ${response.status}).`));
    }
    return body;
  }

  async function loadPublic({ silent = false } = {}) {
    if (!silent) setCatalogLoading(true);
    try {
      const results = await Promise.allSettled([
        publicGet('/Sucursal'),
        publicGet('/Veterinario'),
        publicGet('/TurnoGuardia'),
        publicGet('/Servicio'),
      ]);

      if (results[0].status === 'fulfilled') setSucursales(canonList(results[0].value));
      if (results[1].status === 'fulfilled') setVeterinarios(canonList(results[1].value));
      if (results[2].status === 'fulfilled') setTurnos(canonList(results[2].value));
      if (results[3].status === 'fulfilled') setServicios(canonList(results[3].value));

      const failed = results.find((result) => result.status === 'rejected');
      if (failed) {
        setError((prev) => prev || `No se pudieron cargar todos los catálogos: ${failed.reason?.message || 'error de conexión'}`);
      }
    } finally {
      if (!silent) setCatalogLoading(false);
    }
  }

  useEffect(() => {
    if (!token) {
      clearInternalData();
      return undefined;
    }

    let cancelled = false;
    const roleName = session?.role || role;

    async function loadInternal() {
      setLoading(true);
      setError('');
      const tasks = [
        { path: '/Cliente', apply: setClientes },
        { path: '/Paciente', apply: setPacientes },
      ];

      if (roleName === 'Veterinario') {
        tasks.push({ path: '/Citas/MisCitas', apply: setMisCitas });
      } else {
        tasks.push({ path: '/Citas', apply: setCitas });
        tasks.push({ path: '/Factura', apply: setFacturas });
        if (roleName === 'Administrador' || roleName === 'Recepcion') {
          tasks.push({ path: '/MensajeSocial', apply: setMensajes });
        }
      }

      const results = await Promise.allSettled(tasks.map((task) => api(task.path)));
      if (cancelled) return;

      const failures = [];
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          tasks[index].apply(canonList(result.value));
        } else if (result.reason?.status !== 401) {
          failures.push(result.reason?.message || `No se pudo cargar ${tasks[index].path}`);
        }
      });

      if (failures.length) setError(failures[0]);
      if (!cancelled) setLoading(false);
    }

    loadInternal();
    return () => {
      cancelled = true;
    };
    // La sesión (token) es la que define qué datos internos se solicitan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function refreshClientes() {
    try {
      setClientes(canonList(await api('/Cliente')));
    } catch (err) {
      setError(`No se pudieron cargar los clientes: ${err.message}`);
    }
  }

  async function refreshPacientes() {
    try {
      setPacientes(canonList(await api('/Paciente')));
    } catch (err) {
      setError(`No se pudieron cargar las mascotas: ${err.message}`);
    }
  }

  async function refreshCitas() {
    try {
      setCitas(canonList(await api('/Citas')));
    } catch (err) {
      setError(`No se pudieron cargar las citas: ${err.message}`);
    }
  }

  async function refreshMensajes() {
    try {
      setMensajes(canonList(await api('/MensajeSocial')));
    } catch (err) {
      setError(`No se pudieron cargar los mensajes: ${err.message}`);
    }
  }

  async function refreshFacturas() {
    try {
      setFacturas(canonList(await api('/Factura')));
    } catch (err) {
      setError(`No se pudieron cargar las facturas: ${err.message}`);
    }
  }

  async function refreshMisCitas() {
    try {
      setMisCitas(canonList(await api('/Citas/MisCitas')));
    } catch (err) {
      setError(`No se pudo cargar tu agenda: ${err.message}`);
    }
  }

  async function refreshCatalog() {
    await loadPublic({ silent: true });
  }

  async function login({ username, password }) {
    setLoggingIn(true);
    setLoginError('');
    try {
      const response = await fetch(`${getApiBase()}/Auth/Login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Username: username, Password: password }),
      });
      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(response.status === 401
          ? 'Usuario o contraseña incorrectos. Verifica tus datos e intenta de nuevo.'
          : errorMessage(data, `No se pudo iniciar sesión (código ${response.status}).`));
      }

      const newToken = data?.token || data?.Token;
      if (!newToken) throw new Error('El servidor no devolvió un token de sesión válido.');

      const parsed = parseJwtSession(newToken);
      const roleName = parsed?.role || '';
      localStorage.setItem(TOKEN_KEY, newToken);
      localStorage.setItem(ROLE_KEY, roleName);
      setRole(roleName);
      setToken(newToken);
      setPage('admin');
      setLoginError('');
      showToast(`Bienvenido, ${parsed?.username || username}${roleName ? ` · ${roleName}` : ''}`);
    } catch (err) {
      setLoginError(err instanceof TypeError
        ? 'No se pudo conectar con el servidor. Verifica que la API esté en ejecución.'
        : err.message || 'Error al iniciar sesión.');
    } finally {
      setLoggingIn(false);
    }
  }

  function changeBooking(field, value) {
    setBookingForm((prev) => {
      if (field === 'sucursal') {
        const branchVets = activeVets.filter((vet) => String(vet.id_sucursal) === String(value));
        return {
          ...prev,
          sucursal: value,
          veterinario: branchVets[0] ? String(branchVets[0].id_veterinario) : '',
        };
      }
      return { ...prev, [field]: value };
    });
  }

  async function reservarCita(event) {
    event.preventDefault();
    setError('');
    setBookingConfirmation(null);

    if (!bookingForm.sucursal || !bookingForm.veterinario || !bookingForm.servicio) {
      setError('Selecciona la clínica, el veterinario y el servicio.');
      return;
    }

    const fecha = new Date(bookingForm.fechaHora);
    if (!bookingForm.fechaHora || Number.isNaN(fecha.getTime()) || fecha <= new Date()) {
      setError('Selecciona una fecha y hora futuras para la cita.');
      return;
    }

    setBooking(true);
    try {
      const response = await fetch(`${getApiBase()}/Citas/ReservaPublica`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          NOMBRE_COMPLETO: bookingForm.nombre,
          TELEFONO: bookingForm.telefono,
          EMAIL: bookingForm.email || null,
          DIRECCION: bookingForm.direccion || null,
          NOMBRE_MASCOTA: bookingForm.mascota,
          ESPECIE: bookingForm.especie,
          RAZA: bookingForm.raza || null,
          SEXO: bookingForm.sexo,
          FECHA_NACIMIENTO: bookingForm.fechaNacimiento || null,
          PESO_ACTUAL: bookingForm.peso ? Number(bookingForm.peso) : null,
          ID_SUCURSAL: Number(bookingForm.sucursal),
          ID_VETERINARIO: Number(bookingForm.veterinario),
          ID_SERVICIO: Number(bookingForm.servicio),
          FECHA_HORA: bookingForm.fechaHora,
          ORIGEN_CONTACTO: 'Web',
        }),
      });
      const body = await readResponse(response);

      if (!response.ok) {
        throw new Error(errorMessage(body, `No se pudo agendar la cita (código ${response.status}).`));
      }

      const cita = canon(body);
      const servicio = servicios.find(
        (item) => String(item.id_servicio) === String(bookingForm.servicio),
      );
      const veterinario = veterinarios.find(
        (item) => String(item.id_veterinario) === String(bookingForm.veterinario),
      );

      setBookingConfirmation({
        id: cita?.idcita || cita?.id_cita || cita?.id_citas,
        sucursal: selectedBranch?.nombre_sucursal || 'Clínica seleccionada',
        veterinario: veterinario?.nombre_completo || 'Veterinario asignado',
        servicio: servicio?.nombre_servicio || 'Servicio seleccionado',
        fechaHora: cita?.fechahora || cita?.fecha_hora || bookingForm.fechaHora,
      });
      showToast('✓ Cita agendada. Te contactaremos para confirmar.');
      setBookingForm((prev) => ({
        ...prev,
        mascota: '',
        especie: '',
        raza: '',
        fechaNacimiento: '',
        peso: '',
        fechaHora: '',
      }));
    } catch (err) {
      setError(`No se pudo reservar la cita: ${err.message}`);
    } finally {
      setBooking(false);
    }
  }

  const todayStats = [
    { value: sucursales.length || '3', label: 'clínicas en Managua' },
    { value: activeVets.length || '12', label: 'veterinarios activos' },
    { value: '24/7', label: 'guardias de 8 horas' },
    { value: activeServices.length || '8', label: 'servicios disponibles' },
  ];

  return (
    <div className="app">
      <div className="toast-fixed" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type === 'error' ? 'error-toast' : 'success'}`}>
            {toast.message}
          </div>
        ))}
      </div>

      <header className="app-header">
        <div className="brand" onClick={() => go('home')} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter') go('home'); }}>
          <div className="logo">🐾</div>
          <div>
            <h1>Salud Animal</h1>
            <p>3 clínicas veterinarias · Managua</p>
          </div>
        </div>
        <nav className="tabs" aria-label="Navegación principal">
          <button className={page === 'home' ? 'active' : ''} onClick={() => go('home')}>Inicio</button>
          <button className={page === 'servicios' ? 'active' : ''} onClick={() => go('servicios')}>Servicios</button>
          <button className={page === 'agendar' ? 'active' : ''} onClick={() => go('agendar')}>Agendar cita</button>
          <button className={page === 'equipo' ? 'active' : ''} onClick={() => go('equipo')}>Equipo</button>
          <button className={page === 'whatsapp' ? 'active' : ''} onClick={() => go('whatsapp')}>WhatsApp</button>
          <button className={page === 'contacto' ? 'active' : ''} onClick={() => go('contacto')}>Contacto</button>
          <button
            className={`nav-admin-btn ${page === 'admin' ? 'active' : ''}`}
            onClick={() => go('admin')}
          >
            {token ? `⚙ ${activeUser || 'Panel'}` : '🔐 Acceso interno'}
          </button>
        </nav>
      </header>

      <main className="app-main">
        <LoadingBar active={catalogLoading || loading} />

        {error && (
          <div className="alert error" role="alert">
            <span>⚠ {error}</span>
            <button
              type="button"
              className="alert-close"
              onClick={() => setError('')}
              aria-label="Cerrar aviso"
            >
              ×
            </button>
          </div>
        )}

        {page === 'home' && (
          <>
            <section className="hero">
              <div className="hero-deco">🐾</div>
              <div className="hero-eyebrow">
                <span className="dot" />
                Clínica veterinaria en Managua, Nicaragua
              </div>
              <div className="hero-content">
                <h2>Cuidamos la salud de tu <em>mascota</em> con amor y profesionalismo</h2>
                <p>
                  Consultas, vacunación, cirugía y diagnóstico por imagen en nuestras 3 clínicas.
                  Agenda en línea y recibe atención de un equipo disponible 24/7.
                </p>
                <div className="hero-actions">
                  <button className="btn" onClick={() => go('agendar')}>📅 Agendar cita ahora</button>
                  <button className="btn btn-outline" onClick={() => go('equipo')}>👩‍⚕️ Conocer al equipo</button>
                  <a
                    className="btn btn-outline"
                    href={`https://wa.me/${WA_NUMBER}?text=Hola,%20necesito%20informacion`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    💬 WhatsApp
                  </a>
                </div>
              </div>
              <div className="hero-stats">
                {todayStats.map((stat) => (
                  <div className="hero-stat" key={stat.label}>
                    <strong>{stat.value}</strong>
                    <span>{stat.label}</span>
                  </div>
                ))}
              </div>
            </section>

            <div className="card">
              <div className="card-header">
                <div>
                  <span className="eyebrow">Catálogo vigente</span>
                  <h2>Nuestros servicios</h2>
                  <div className="card-subtitle">
                    Precios y descripciones administrados desde el panel interno.
                  </div>
                </div>
                <button className="btn btn-sm btn-ghost" onClick={() => go('servicios')}>Ver todos →</button>
              </div>
              {activeServices.length === 0 ? (
                <EmptyState icon="🏷️" title="Catálogo en actualización" message="Muy pronto publicaremos nuestros servicios." />
              ) : (
                <div className="services-grid">
                  {activeServices.slice(0, 6).map((servicio) => {
                    const visual = serviceVisual(servicio.categoria, servicio.nombre_servicio);
                    return (
                      <div key={servicio.id_servicio} className="service-card">
                        <div className="service-icon" style={{ background: visual.color }}>{visual.icon}</div>
                        <div className="service-cat">{servicio.categoria || 'Servicio'}</div>
                        <h3>{servicio.nombre_servicio}</h3>
                        <p>{servicio.descripcion_de_servicio || 'Atención profesional para tu mascota.'}</p>
                        <div className="service-price">{money(servicio.precio)}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <span className="eyebrow">Cobertura real</span>
                  <h2>¿Por qué elegirnos?</h2>
                  <div className="card-subtitle">Comprometidos con la salud y el bienestar animal.</div>
                </div>
                <button className="btn btn-sm btn-ghost" onClick={() => go('equipo')}>Ver perfiles →</button>
              </div>
              <div className="features">
                {[
                  { icon: '🩺', title: 'Equipo profesional', desc: '12 veterinarios con área, especialidad, currículum y contacto público.' },
                  { icon: '🕐', title: 'Atención 24/7', desc: 'Guardias de 8 horas rotadas en las 3 clínicas, todos los días de la semana.' },
                  { icon: '📋', title: 'Expediente digital', desc: 'Historial clínico inmutable por mascota, con enmiendas anexas y trazables.' },
                  { icon: '💬', title: 'Canales digitales', desc: 'Agenda por web, teléfono o WhatsApp. El simulador usa el webhook real.' },
                ].map((feature) => (
                  <div key={feature.title} className="feature">
                    <div className="feature-icon-wrap">{feature.icon}</div>
                    <h4>{feature.title}</h4>
                    <p>{feature.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <section className="card home-team-cta">
              <div>
                <span className="eyebrow">Transparencia</span>
                <h2>Conoce a los 12 veterinarios y sus guardias</h2>
                <p>
                  Perfiles filtrables por clínica, área y especialidad, con sus próximos turnos
                  de guardia de 00:00–08:00, 08:00–16:00 y 16:00–23:59.
                </p>
              </div>
              <button className="btn" onClick={() => go('equipo')}>Ver equipo veterinario</button>
            </section>
          </>
        )}

        {page === 'servicios' && (
          <div className="card">
            <div className="card-header">
              <div>
                <span className="eyebrow">Catálogo dinámico</span>
                <h2>Servicios y precios</h2>
                <div className="card-subtitle">
                  Los precios se consultan en vivo desde <code>/api/Servicio</code>.
                </div>
              </div>
              <button className="btn" onClick={() => go('agendar')}>📅 Agendar cita</button>
            </div>
            {activeServices.length === 0 ? (
              <EmptyState icon="🏷️" title="Sin servicios activos" message="El administrador puede agregar servicios desde el panel interno." />
            ) : (
              <div className="servicios-grid">
                {activeServices.map((servicio) => {
                  const visual = serviceVisual(servicio.categoria, servicio.nombre_servicio);
                  return (
                    <div key={servicio.id_servicio} className="servicio-row">
                      <div className="servicio-row-icon" style={{ background: visual.color }}>{visual.icon}</div>
                      <div className="servicio-row-info">
                        <strong>{servicio.nombre_servicio}</strong>
                        <span>{servicio.descripcion_de_servicio || servicio.categoria || 'Servicio veterinario'}</span>
                      </div>
                      <div className="servicio-row-price">{money(servicio.precio)}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {page === 'agendar' && (
          <>
            {bookingConfirmation ? (
              <div className="card">
                <div className="booking-success">
                  <span className="success-icon">✅</span>
                  <h2>¡Cita agendada con éxito!</h2>
                  <p>La reserva quedó registrada. Te contactaremos para confirmar los detalles.</p>
                  <div className="booking-confirmation-grid">
                    {bookingConfirmation.id && (
                      <div><span>Cita</span><strong>#{bookingConfirmation.id}</strong></div>
                    )}
                    <div><span>Clínica</span><strong>{bookingConfirmation.sucursal}</strong></div>
                    <div><span>Veterinario</span><strong>{bookingConfirmation.veterinario}</strong></div>
                    <div><span>Servicio</span><strong>{bookingConfirmation.servicio}</strong></div>
                    <div><span>Fecha y hora</span><strong>{fmtDateTime(bookingConfirmation.fechaHora)}</strong></div>
                  </div>
                  <div className="form-actions booking-confirmation-actions">
                    <button className="btn btn-ghost" onClick={() => setBookingConfirmation(null)}>Agendar otra cita</button>
                    <button className="btn" onClick={() => { setBookingConfirmation(null); go('home'); }}>← Volver al inicio</button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="card-header">
                  <div>
                    <span className="eyebrow">Reserva pública</span>
                    <h2>Agendar cita en línea</h2>
                    <div className="card-subtitle">
                      El formulario envía <code>ID_SERVICIO</code> a <code>POST /api/Citas/ReservaPublica</code> y
                      filtra los veterinarios por la clínica seleccionada.
                    </div>
                  </div>
                </div>

                <div className="booking-steps">
                  <div className="booking-step done"><span className="step-num">1</span> Propietario</div>
                  <span className="booking-step-sep">›</span>
                  <div className="booking-step done"><span className="step-num">2</span> Mascota</div>
                  <span className="booking-step-sep">›</span>
                  <div className="booking-step done"><span className="step-num">3</span> Cita</div>
                </div>

                <form onSubmit={reservarCita}>
                  <div className="section-title">
                    <div className="section-icon">👤</div>
                    Datos del propietario
                  </div>
                  <div className="form-section" style={{ marginBottom: '1.75rem' }}>
                    <label className="field">
                      <span>Nombre completo *</span>
                      <input required placeholder="Ej. Juan Pérez García" value={bookingForm.nombre} onChange={(event) => changeBooking('nombre', event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Teléfono *</span>
                      <input required placeholder="Ej. 8888-0000" value={bookingForm.telefono} onChange={(event) => changeBooking('telefono', event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Correo electrónico</span>
                      <input type="email" placeholder="correo@ejemplo.com" value={bookingForm.email} onChange={(event) => changeBooking('email', event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Dirección</span>
                      <input placeholder="Barrio, ciudad…" value={bookingForm.direccion} onChange={(event) => changeBooking('direccion', event.target.value)} />
                    </label>
                  </div>

                  <div className="section-title">
                    <div className="section-icon">🐾</div>
                    Datos de la mascota
                  </div>
                  <div className="form-section" style={{ marginBottom: '1.75rem' }}>
                    <label className="field">
                      <span>Nombre de la mascota *</span>
                      <input required placeholder="Ej. Max, Luna…" value={bookingForm.mascota} onChange={(event) => changeBooking('mascota', event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Especie *</span>
                      <input required placeholder="Perro, Gato, Ave…" value={bookingForm.especie} onChange={(event) => changeBooking('especie', event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Raza</span>
                      <input placeholder="Labrador, Siamés…" value={bookingForm.raza} onChange={(event) => changeBooking('raza', event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Sexo</span>
                      <select value={bookingForm.sexo} onChange={(event) => changeBooking('sexo', event.target.value)}>
                        <option>Macho</option>
                        <option>Hembra</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Fecha de nacimiento *</span>
                      <input required type="date" value={bookingForm.fechaNacimiento} onChange={(event) => changeBooking('fechaNacimiento', event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Peso (kg)</span>
                      <input type="number" min="0" step="0.1" placeholder="Ej. 5.2" value={bookingForm.peso} onChange={(event) => changeBooking('peso', event.target.value)} />
                    </label>
                  </div>

                  <div className="section-title">
                    <div className="section-icon">📅</div>
                    Detalles de la cita
                  </div>
                  <div className="form-section" style={{ marginBottom: '1.75rem' }}>
                    <label className="field">
                      <span>Servicio solicitado *</span>
                      <select required value={bookingForm.servicio} onChange={(event) => changeBooking('servicio', event.target.value)}>
                        {activeServices.map((servicio) => (
                          <option key={servicio.id_servicio} value={servicio.id_servicio}>
                            {servicio.nombre_servicio} · {money(servicio.precio)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Clínica *</span>
                      <select required value={bookingForm.sucursal} onChange={(event) => changeBooking('sucursal', event.target.value)}>
                        {sucursales.map((sucursal) => (
                          <option key={sucursal.id_sucursal} value={sucursal.id_sucursal}>
                            {sucursal.nombre_sucursal}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Veterinario *</span>
                      <select required value={bookingForm.veterinario} onChange={(event) => changeBooking('veterinario', event.target.value)}>
                        <option value="">— Seleccionar veterinario —</option>
                        {bookingVets.map((vet) => (
                          <option key={vet.id_veterinario} value={vet.id_veterinario}>
                            {vet.nombre_completo} · {vet.area || vet.especialidad || 'Veterinario'}
                          </option>
                        ))}
                      </select>
                      {bookingForm.sucursal && bookingVets.length === 0 && (
                        <small className="field-hint">Esta clínica no tiene veterinarios activos disponibles.</small>
                      )}
                    </label>
                    <label className="field">
                      <span>Fecha y hora *</span>
                      <input
                        required
                        type="datetime-local"
                        min={toDateTimeLocal(new Date())}
                        value={bookingForm.fechaHora}
                        onChange={(event) => changeBooking('fechaHora', event.target.value)}
                      />
                    </label>
                    <div className="field">
                      <span>Canal de origen</span>
                      <div className="booking-channel-note">🌐 Sitio web público · reserva en línea</div>
                    </div>
                  </div>

                  <div className="form-actions">
                    <button className="btn btn-ghost" type="button" onClick={() => go('home')}>Cancelar</button>
                    <button className="btn" type="submit" disabled={booking || !bookingVets.length}>
                      {booking ? '⏳ Reservando…' : '✓ Confirmar cita'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}

        {page === 'equipo' && (
          <VetProfiles
            veterinarios={activeVets}
            turnos={turnos}
            sucursales={sucursales}
            loading={catalogLoading}
          />
        )}

        {page === 'whatsapp' && (
          <>
            <section className="card wa-intro">
              <div>
                <span className="eyebrow">Agendamiento automático</span>
                <h2>Reserva por WhatsApp con el webhook real</h2>
                <p>
                  El simulador construye el comando <code>AGENDAR|…</code>, lo envía a
                  <code>POST /api/MensajeSocial/webhooks/whatsapp</code> y muestra la confirmación
                  con cita, clínica, veterinario y horario. También puedes probar un mensaje genérico.
                </p>
              </div>
              <a className="btn" href={`https://wa.me/${WA_NUMBER}?text=Hola,%20quiero%20agendar%20una%20cita`} target="_blank" rel="noreferrer">
                💬 Abrir WhatsApp
              </a>
            </section>
            <WhatsAppSimulator
              sucursales={sucursales}
              veterinarios={activeVets}
              servicios={activeServices}
            />
          </>
        )}

        {page === 'contacto' && (
          <>
            <div className="card">
              <div className="card-header">
                <div>
                  <span className="eyebrow">Estamos cerca</span>
                  <h2>Contacto y clínicas</h2>
                  <div className="card-subtitle">Direcciones y teléfonos consultados desde el catálogo de sucursales.</div>
                </div>
              </div>
              <div className="contact-grid">
                {sucursales.map((sucursal) => (
                  <div key={sucursal.id_sucursal} className="contact-item">
                    <div className="contact-item-icon">🏥</div>
                    <div>
                      <strong>{sucursal.nombre_sucursal}</strong>
                      <p>📍 {sucursal.direccion || 'Dirección no registrada'}</p>
                      <p>☎ {sucursal.telefono || 'Teléfono no registrado'}</p>
                      <p>🕐 Guardias 24/7 · 3 turnos de 8 horas</p>
                    </div>
                  </div>
                ))}
                <div className="contact-item">
                  <div className="contact-item-icon">✉️</div>
                  <div>
                    <strong>Correo y WhatsApp</strong>
                    <p>✉️ info@saludanimal.com</p>
                    <p>💬 +{WA_NUMBER}</p>
                    <p>🕐 Lun–Sáb 8:00–18:00 · Emergencias 24/7</p>
                  </div>
                </div>
              </div>
              <div className="contact-actions">
                <a className="btn btn-whatsapp" href={`https://wa.me/${WA_NUMBER}?text=Hola,%20necesito%20informacion`} target="_blank" rel="noreferrer">
                  💬 Escribir por WhatsApp
                </a>
                <button className="btn btn-ghost" onClick={() => go('agendar')}>📅 Agendar en línea</button>
              </div>
            </div>

            <section className="card">
              <div className="card-header">
                <div>
                  <span className="eyebrow">Cobertura</span>
                  <h2>Guardias de las próximas 24 horas</h2>
                  <div className="card-subtitle">Turnos vigentes por clínica según el catálogo de guardias.</div>
                </div>
              </div>
              <div className="contact-shifts">
                {sucursales.map((sucursal) => {
                  const branchShifts = turnos
                    .filter((turno) => String(turno.id_sucursal) === String(sucursal.id_sucursal))
                    .slice(0, 3);
                  return (
                    <div key={sucursal.id_sucursal} className="contact-shift-card">
                      <strong>{sucursal.nombre_sucursal}</strong>
                      {branchShifts.length === 0 ? (
                        <span className="muted">Sin guardias registradas.</span>
                      ) : (
                        branchShifts.map((turno) => (
                          <span key={turno.id_turno}>
                            {fmtDate(turno.fecha)} · {turno.nombre_veterinario} · {String(turno.hora_inicio).slice(0, 5)}–{String(turno.hora_fin).slice(0, 5)}
                          </span>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {page === 'admin' && !token && (
          <LoginView
            onLogin={login}
            onBack={() => go('home')}
            loggingIn={loggingIn}
            loginError={loginError}
            onClearError={() => setLoginError('')}
          />
        )}

        {page === 'admin' && token && (
          <Dashboard
            role={activeRole}
            username={activeUser}
            sucursalId={activeSucursalId}
            vetId={activeVetId}
            sucursales={sucursales}
            veterinarios={veterinarios}
            servicios={servicios}
            turnos={turnos}
            clientes={clientes}
            pacientes={pacientes}
            citas={citas}
            mensajes={mensajes}
            facturas={facturas}
            misCitas={misCitas}
            loading={loading}
            api={api}
            showToast={showToast}
            onLogout={() => logout()}
            onRefreshCatalog={refreshCatalog}
            onRefreshClientes={refreshClientes}
            onRefreshPacientes={refreshPacientes}
            onRefreshCitas={refreshCitas}
            onRefreshMensajes={refreshMensajes}
            onRefreshFacturas={refreshFacturas}
            onRefreshMisCitas={refreshMisCitas}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <div className="footer-brand-row">
              <div className="footer-logo">🐾</div>
              <span className="footer-name">Salud Animal</span>
            </div>
            <p className="footer-desc">
              Clínica veterinaria en Managua, Nicaragua. Tres clínicas, 12 veterinarios y
              cobertura de guardias 24/7 para el bienestar de tu mascota.
            </p>
          </div>
          <div className="footer-links">
            <div className="footer-link-group">
              <span>Clínicas</span>
              {sucursales.map((sucursal) => (
                <div className="footer-info-item" key={sucursal.id_sucursal}>
                  🏥 {sucursal.nombre_sucursal} · {sucursal.telefono || 'sin teléfono'}
                </div>
              ))}
            </div>
            <div className="footer-link-group">
              <span>Contacto</span>
              <div className="footer-info-item">📍 Managua, Nicaragua</div>
              <div className="footer-info-item">✉️ info@saludanimal.com</div>
              <div className="footer-info-item">🕐 Emergencias 24/7</div>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-copy">© {YEAR} Clínica Veterinaria Salud Animal · Managua</span>
          <div className="footer-badges">
            <span className="footer-badge">🩺 Veterinaria</span>
            <span className="footer-badge">📋 Expediente digital</span>
            <span className="footer-badge">🔒 Datos seguros</span>
          </div>
        </div>
      </footer>

      <button
        type="button"
        className="server-config-fab"
        onClick={() => setServerConfigOpen(true)}
        title="Configurar servidor"
        aria-label="Configurar servidor"
      >
        ⚙ Servidor
      </button>

      {serverConfigOpen && (
        <ServerConfigModal
          onClose={() => setServerConfigOpen(false)}
          onSaved={handleServerChanged}
        />
      )}
    </div>
  );
}
