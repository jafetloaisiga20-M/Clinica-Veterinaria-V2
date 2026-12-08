import { useEffect } from 'react';

const money = (value) => {
  const number = Number(value);
  return Number.isFinite(number)
    ? `C$ ${number.toLocaleString('es-NI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : 'C$ 0.00';
};

const dateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('es-NI', { dateStyle: 'long', timeStyle: 'short' });
};

export default function InvoiceModal({ invoice, loading, onClose }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.classList.add('invoice-open');
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('invoice-open');
    };
  }, [onClose]);

  if (!invoice && !loading) return null;

  const detalles = invoice?.detalles || [];
  const iva = Number(invoice?.iva_porcentaje ?? 15);
  const subtotal = Number(invoice?.subtotal ?? 0);
  const impuestos = Number(invoice?.impuestos ?? 0);
  const total = Number(invoice?.total_pagar ?? 0);

  return (
    <div className="invoice-overlay" role="dialog" aria-modal="true" aria-label="Factura">
      <div className="invoice-modal">
        <div className="invoice-actions no-print">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => window.print()}
            disabled={loading || !invoice}
          >
            🖨 Imprimir factura
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>
            Cerrar
          </button>
        </div>

        {loading && (
          <div className="invoice-loading">
            <div className="loading-bar" />
            <p>Cargando factura…</p>
          </div>
        )}

        {invoice && (
          <div className="invoice-print-area" id="factura-print">
            <header className="invoice-header">
              <div className="invoice-brand">
                <div className="invoice-logo">🐾</div>
                <div>
                  <h2>Salud Animal</h2>
                  <p className="invoice-branch">{invoice.nombre_sucursal || 'Clínica Veterinaria'}</p>
                  <p>Managua, Nicaragua</p>
                  <p>Tel. 2222-0000 · info@saludanimal.com</p>
                </div>
              </div>
              <div className="invoice-meta">
                <span className="invoice-meta-label">FACTURA</span>
                <strong>{invoice.numero_factura || `#${invoice.id_factura}`}</strong>
                <p>Emisión: {dateTime(invoice.fecha_emision)}</p>
                <p>Estado: {invoice.estado_factura || 'Emitida'}</p>
                <p>Método de pago: {invoice.metodo_pago || 'No especificado'}</p>
              </div>
            </header>

            <section className="invoice-parties">
              <div>
                <span>Cliente</span>
                <strong>{invoice.nombre_cliente || '—'}</strong>
              </div>
              <div>
                <span>Mascota</span>
                <strong>{invoice.nombre_paciente || '—'}</strong>
                {(invoice.especie || invoice.raza) && (
                  <small>{[invoice.especie, invoice.raza].filter(Boolean).join(' · ')}</small>
                )}
              </div>
              <div>
                <span>Veterinario</span>
                <strong>{invoice.nombre_veterinario || '—'}</strong>
              </div>
              <div>
                <span>Cita</span>
                <strong>{invoice.id_cita ? `#${invoice.id_cita}` : '—'}</strong>
                <small>{dateTime(invoice.fecha_hora_cita)}</small>
              </div>
            </section>

            <table className="invoice-table">
              <thead>
                <tr>
                  <th>Servicio</th>
                  <th>Cant.</th>
                  <th>Precio unitario</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detalles.length === 0 ? (
                  <tr>
                    <td colSpan="4">Sin detalle de servicios registrado.</td>
                  </tr>
                ) : (
                  detalles.map((detalle, index) => (
                    <tr key={`${detalle.id_servicio}-${index}`}>
                      <td>{detalle.nombre_servicio || `Servicio ${detalle.id_servicio}`}</td>
                      <td>{detalle.cantidad || 1}</td>
                      <td>{money(detalle.precio_unitario)}</td>
                      <td>{money(detalle.subtotal_linea)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="invoice-totals">
              <div>
                <span>Subtotal</span>
                <strong>{money(subtotal)}</strong>
              </div>
              <div>
                <span>IVA ({iva}%)</span>
                <strong>{money(impuestos)}</strong>
              </div>
              <div className="invoice-grand-total">
                <span>Total a pagar</span>
                <strong>{money(total)}</strong>
              </div>
            </div>

            <footer className="invoice-footer">
              <p>Gracias por confiar en Salud Animal. Este documento es un comprobante de pago.</p>
              <p>Factura generada electrónicamente · {dateTime(invoice.fecha_emision)}</p>
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}
