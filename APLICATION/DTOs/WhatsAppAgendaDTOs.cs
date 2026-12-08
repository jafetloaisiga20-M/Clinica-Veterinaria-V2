using System;
using System.Collections.Generic;
using System.Text;

namespace APLICATION.DTOs
{
    /// <summary>
    /// Datos estructurados que llegan por WhatsApp para agendar una cita.
    /// </summary>
    public class WhatsAppAgendaDTOs
    {
        public string? NOMBRE_COMPLETO { get; set; }
        public string? TELEFONO { get; set; }
        public string? NOMBRE_MASCOTA { get; set; }
        public string? ESPECIE { get; set; }
        public string? RAZA { get; set; }
        public int ID_SUCURSAL { get; set; }
        public int ID_VETERINARIO { get; set; }
        public int ID_SERVICIO { get; set; }
        public DateTime FECHA_HORA { get; set; }
        public string? ORIGEN_CONTACTO { get; set; }
    }
}
