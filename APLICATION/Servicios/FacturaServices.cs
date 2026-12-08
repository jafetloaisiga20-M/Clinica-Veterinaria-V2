using System;
using System.Collections.Generic;
using System.Text;
using APLICATION.DTOs;
using APLICATION.Interfaces;
using DOMAIN.Entities;

namespace APLICATION.Servicios
{
    public class FacturaServices
    {
        /// <summary>
        /// Servicios (Casos de Uso): Orquestan la lógica de la aplicación. 
        /// Se encargan de inyectar las interfaces de los repositorios, ejecutar reglas de validación, procesar la información y mapear las Entidades del Dominio hacia los DTOs que se devolverán al controlador.
        /// </summary>

        private readonly IFacturaRepository _repository;
        private readonly IDetalleFacturaRepository _detalleRepository;

        public FacturaServices(
            IFacturaRepository repository,
            IDetalleFacturaRepository detalleRepository)
        {
            _repository = repository;
            _detalleRepository = detalleRepository;
        }

        //Listar ---------------------------------------------------------------------
        public async Task<IEnumerable<FacturaDTOs>> ListarFactura()
        {
            var lista = await _repository.ListarFacturaAsync();
            return lista.Select(p => MapearFactura(p, new List<DetalleFacturaDTOs>()));
        }

        //Detalle completo listo para imprimir ---------------------------------------
        public async Task<FacturaDTOs?> ObtenerFactura(int id)
        {
            if (id <= 0)
                throw new ArgumentException("La factura es obligatoria.");

            var factura = await _repository.ObtenerFacturaAsync(id);
            if (factura == null)
                return null;

            var detalles = await _detalleRepository.ListarDetallePorFacturaAsync(id);
            var detallesDto = detalles.Select(d => new DetalleFacturaDTOs
            {
                ID_FACTURA = d.ID_FACTURA,
                FECHA_EMISION = d.FECHA_EMISION,
                NOMBRE_COMPLETO = d.NOMBRE_COMPLETO,
                ID_SERVICIO = d.ID_SERVICIO,
                NOMBRE_SERVICIO = d.NOMBRE_SERVICIO,
                CANTIDAD = d.CANTIDAD,
                PRECIO_UNITARIO = d.PRECIO_UNITARIO,
                SUBTOTAL_LINEA = d.SUBTOTAL_LINEA,
                ESTADO_FACTURA = d.ESTADO_FACTURA
            }).ToList();

            return MapearFactura(factura, detallesDto);
        }

        //Emitir ---------------------------------------------------------------------
        public async Task<FacturaDTOs> EmitirFactura(EmitirFacturaDTOs dto)
        {
            if (dto.ID_CITA <= 0)
                throw new ArgumentException("La cita es obligatoria.");

            var metodoPago = string.IsNullOrWhiteSpace(dto.METODO_PAGO)
                ? null
                : dto.METODO_PAGO.Trim();

            var factura = await _repository.EmitirFacturaAsync(dto.ID_CITA, metodoPago);

            var detalles = await _detalleRepository.ListarDetallePorFacturaAsync(factura.ID_FACTURA);
            var detallesDto = detalles.Select(d => new DetalleFacturaDTOs
            {
                ID_FACTURA = d.ID_FACTURA,
                FECHA_EMISION = d.FECHA_EMISION,
                NOMBRE_COMPLETO = d.NOMBRE_COMPLETO,
                ID_SERVICIO = d.ID_SERVICIO,
                NOMBRE_SERVICIO = d.NOMBRE_SERVICIO,
                CANTIDAD = d.CANTIDAD,
                PRECIO_UNITARIO = d.PRECIO_UNITARIO,
                SUBTOTAL_LINEA = d.SUBTOTAL_LINEA,
                ESTADO_FACTURA = d.ESTADO_FACTURA
            }).ToList();

            return MapearFactura(factura, detallesDto);
        }

        private static FacturaDTOs MapearFactura(Factura p, List<DetalleFacturaDTOs> detalles)
        {
            return new FacturaDTOs
            {
                ID_FACTURA = p.ID_FACTURA,
                ID_CITA = p.ID_CITA,
                ID_CLIENTE = p.ID_CLIENTE,
                ID_SUCURSAL = p.ID_SUCURSAL,
                ID_PACIENTE = p.ID_PACIENTE,
                NUMERO_FACTURA = p.NUMERO_FACTURA,
                TICKET_IMPRESO = p.TICKET_IMPRESO,
                FECHA_EMISION = p.FECHA_EMISION,
                SUBTOTAL = p.SUBTOTAL,
                IMPUESTOS = p.IMPUESTOS,
                TOTAL_PAGAR = p.TOTAL_PAGAR,
                METODO_PAGO = p.METODO_PAGO,
                ESTADO_FACTURA = p.ESTADO_FACTURA,
                IVA_PORCENTAJE = 15m,
                NOMBRE_CLIENTE = p.NOMBRE_CLIENTE,
                NOMBRE_SUCURSAL = p.NOMBRE_SUCURSAL,
                NOMBRE_PACIENTE = p.NOMBRE_PACIENTE,
                ESPECIE = p.ESPECIE,
                RAZA = p.RAZA,
                NOMBRE_VETERINARIO = p.NOMBRE_VETERINARIO,
                FECHA_HORA_CITA = p.FECHA_HORA_CITA,
                DETALLES = detalles
            };
        }
    }
}
