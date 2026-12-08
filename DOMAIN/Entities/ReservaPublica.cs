using System;
using System.Collections.Generic;
using System.Text;

namespace DOMAIN.Entities
{
    /// <summary>
    /// Datos completos de una reserva publica (cliente + mascota + cita).
    /// Se usan en una sola transaccion para no dejar registros huerfanos.
    /// </summary>
    public class ReservaPublica
    {
        public string NOMBRE_COMPLETO { get; set; } = string.Empty;
        public string? TELEFONO { get; set; }
        public string? WHATSAPP { get; set; }
        public string? EMAIL { get; set; }
        public string? DIRECCION { get; set; }

        public string NOMBRE_MASCOTA { get; set; } = string.Empty;
        public string? ESPECIE { get; set; }
        public string? RAZA { get; set; }
        public string? SEXO { get; set; }
        public DateTime? FECHA_NACIMIENTO { get; set; }
        public decimal? PESO_ACTUAL { get; set; }

        public int ID_SUCURSAL { get; set; }
        public int ID_VETERINARIO { get; set; }
        public int ID_SERVICIO { get; set; }
        public DateTime FECHA_HORA { get; set; }
        public string? ORIGEN_CONTACTO { get; set; }
    }
}
