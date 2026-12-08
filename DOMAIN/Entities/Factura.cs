using System;
using System.Collections.Generic;
using System.Text;

namespace DOMAIN.Entities
{
    public class Factura
    {
        public int ID_FACTURA { get; set; }
        public int ID_CITA { get; set; }
        public int ID_CLIENTE { get; set; }
        public int ID_SUCURSAL { get; set; }
        public int ID_PACIENTE { get; set; }
        public string? NUMERO_FACTURA { get; set; }
        public Boolean TICKET_IMPRESO { get; set; }
        public DateTime FECHA_EMISION { get; set; }
        public decimal SUBTOTAL { get; set; }
        public decimal IMPUESTOS { get; set; }
        public decimal TOTAL_PAGAR { get; set; }
        public string? METODO_PAGO { get; set; }
        public string? ESTADO_FACTURA { get; set; }

        // Datos de apoyo para historial y detalle imprimible.
        public string? NOMBRE_CLIENTE { get; set; }
        public string? NOMBRE_SUCURSAL { get; set; }
        public string? NOMBRE_PACIENTE { get; set; }
        public string? ESPECIE { get; set; }
        public string? RAZA { get; set; }
        public string? NOMBRE_VETERINARIO { get; set; }
        public DateTime? FECHA_HORA_CITA { get; set; }
    }
}
