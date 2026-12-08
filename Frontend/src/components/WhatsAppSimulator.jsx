import { useEffect, useState } from 'react';
import { getApiBase } from '../apiConfig';

const pad = (value) => String(value).padStart(2, '0');

function toLocalInput(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toApiDate(value) {
  return (value || '').replace('T', ' ');
}

function tomorrowAtTen() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return toLocalInput(date);
}

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('es-NI', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function WhatsAppSimulator({ sucursales, veterinarios, servicios }) {
  const [nombre, setNombre] = useState('María Fernández');
  const [telefono, setTelefono] = useState('8888-7788');
  const [mascota, setMascota] = useState('Toby');
  const [especie, setEspecie] = useState('Perro');
  const [raza, setRaza] = useState('Mestizo');
  const [sucursal, setSucursal] = useState('');
  const [veterinario, setVeterinario] = useState('');
  const [servicio, setServicio] = useState('');
  const [fechaHora, setFechaHora] = useState(tomorrowAtTen);
  const [sending, setSending] = useState(false);
  const [respuesta, setRespuesta] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sucursal && sucursales.length) setSucursal(String(sucursales[0].id_sucursal));
  }, [sucursales, sucursal]);

  useEffect(() => {
    if (!servicio && servicios.length) setServicio(String(servicios[0].id_servicio));
  }, [servicios, servicio]);

  const vetsSucursal = veterinarios.filter((v) => String(v.id_sucursal) === String(sucursal));

  useEffect(() => {
    if (!vetsSucursal.length) {
      setVeterinario('');
      return;
    }
    if (!vetsSucursal.some((v) => String(v.id_veterinario) === String(veterinario))) {
      setVeterinario(String(vetsSucursal[0].id_veterinario));
    }
  }, [sucursal, veterinarios, veterinario, vetsSucursal]);

  const comando = `AGENDAR|${nombre}|${telefono}|${mascota}|${especie}|${raza}|${sucursal}|${veterinario}|${servicio}|${toApiDate(fechaHora)}`;

  async function enviar(texto, etiqueta) {
    setSending(true);
    setError('');
    setRespuesta(null);
    try {
      const response = await fetch(`${getApiBase()}/MensajeSocial/webhooks/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: telefono || '50588880000', text: texto }),
      });
      if (!response.ok) throw new Error(`El webhook respondió ${response.status}.`);
      const data = await response.json();
      setRespuesta({ ...data, _etiqueta: etiqueta });
    } catch (err) {
      setError(err instanceof TypeError
        ? 'No se pudo conectar con la API. Verifica que el servidor esté en ejecución.'
        : err.message || 'No se pudo procesar el mensaje.');
    } finally {
      setSending(false);
    }
  }

  function enviarAgenda(e) {
    e.preventDefault();
    if (!nombre.trim() || !mascota.trim() || !fechaHora) {
      setError('Completa el nombre del propietario, la mascota y la fecha/hora.');
      return;
    }
    if (!veterinario || !servicio || !sucursal) {
      setError('Selecciona sucursal, veterinario y servicio.');
      return;
    }
    enviar(comando, 'Comando AGENDAR');
  }

  function simularConsulta() {
    enviar('Hola, quiero información para agendar una cita', 'Mensaje genérico');
  }

  const ok = Boolean(respuesta?.OK ?? respuesta?.ok);

  return (
    <section className="card wa-simulator">
      <div className="card-header">
        <div>
          <h2>Simulador de WhatsApp</h2>
          <div className="card-subtitle">
            Envía el comando real al webhook y observa la confirmación del agendamiento.
          </div>
        </div>
        <button type="button" className="btn btn-sm btn-ghost" onClick={simularConsulta} disabled={sending}>
          Probar mensaje genérico
        </button>
      </div>

      <div className="wa-layout">
        <form onSubmit={enviarAgenda} className="wa-form">
          <div className="form-section">
            <div className="field">
              <label>Propietario *</label>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            </div>
            <div className="field">
              <label>Teléfono *</label>
              <input value={telefono} onChange={(e) => setTelefono(e.target.value)} required />
            </div>
            <div className="field">
              <label>Mascota *</label>
              <input value={mascota} onChange={(e) => setMascota(e.target.value)} required />
            </div>
            <div className="field">
              <label>Especie</label>
              <input value={especie} onChange={(e) => setEspecie(e.target.value)} />
            </div>
            <div className="field">
              <label>Raza</label>
              <input value={raza} onChange={(e) => setRaza(e.target.value)} />
            </div>
            <div className="field">
              <label>Sucursal</label>
              <select value={sucursal} onChange={(e) => setSucursal(e.target.value)}>
                {sucursales.map((s) => (
                  <option key={s.id_sucursal} value={s.id_sucursal}>{s.nombre_sucursal}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Veterinario</label>
              <select value={veterinario} onChange={(e) => setVeterinario(e.target.value)}>
                {vetsSucursal.map((v) => (
                  <option key={v.id_veterinario} value={v.id_veterinario}>
                    {v.nombre_completo} · {v.especialidad}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Servicio</label>
              <select value={servicio} onChange={(e) => setServicio(e.target.value)}>
                {servicios.map((s) => (
                  <option key={s.id_servicio} value={s.id_servicio}>
                    {s.nombre_servicio} · C$ {Number(s.precio).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Fecha y hora *</label>
              <input type="datetime-local" value={fechaHora} onChange={(e) => setFechaHora(e.target.value)} required />
            </div>
          </div>

          <div className="wa-command-block">
            <div className="wa-command-label">Comando que se enviará</div>
            <textarea className="wa-command" rows="4" readOnly value={comando} aria-label="Comando AGENDAR" />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn" disabled={sending}>
              {sending ? '⏳ Enviando…' : '💬 Enviar AGENDAR al webhook'}
            </button>
          </div>
        </form>

        <aside className="wa-chat" aria-live="polite">
          <div className="wa-chat-header">
            <span className="wa-chat-avatar">💬</span>
            <div>
              <strong>WhatsApp Business</strong>
              <span>Webhook local · respuesta en vivo</span>
            </div>
          </div>

          <div className="wa-chat-body">
            <div className="wa-bubble wa-bubble-user">
              {respuesta?._etiqueta === 'Mensaje genérico'
                ? 'Hola, quiero información para agendar una cita'
                : comando}
            </div>

            {!respuesta && !error && (
              <div className="wa-chat-empty">
                Elige los datos y envía el comando. La confirmación aparecerá aquí.
              </div>
            )}

            {error && <div className="wa-bubble wa-bubble-error">⚠ {error}</div>}

            {respuesta && (
              <div className={`wa-bubble ${ok ? 'wa-bubble-ok' : 'wa-bubble-error'}`}>
                <strong>{ok ? '✅ Cita confirmada' : '⚠ No se pudo agendar'}</strong>
                <p>{respuesta.RESPUESTA || respuesta.respuesta || 'El webhook no devolvió texto.'}</p>
                {ok && (
                  <dl className="wa-confirmation">
                    <div><dt>Cita</dt><dd>#{respuesta.ID_CITA || respuesta.id_cita}</dd></div>
                    <div><dt>Sucursal</dt><dd>{respuesta.NOMBRE_SUCURSAL || respuesta.nombre_sucursal || '—'}</dd></div>
                    <div><dt>Veterinario</dt><dd>{respuesta.NOMBRE_VETERINARIO || respuesta.nombre_veterinario || '—'}</dd></div>
                    <div><dt>Fecha</dt><dd>{formatDateTime(respuesta.FECHA_HORA || respuesta.fecha_hora)}</dd></div>
                    <div><dt>Estado</dt><dd>{respuesta.ESTADO_CITA || respuesta.estado_cita || 'Programada'}</dd></div>
                  </dl>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
