using System;
using System.Collections.Generic;
using System.Text;

namespace APLICATION.DTOs
{
    /// <summary>
    /// Respuesta que devuelve el webhook de WhatsApp al procesar un mensaje.
    /// </summary>
    public class WhatsAppRespuestaDTOs
    {
        public bool OK { get; set; }
        public string RESPUESTA { get; set; } = string.Empty;
        public int? ID_CITA { get; set; }
        public string? NOMBRE_SUCURSAL { get; set; }
        public string? NOMBRE_VETERINARIO { get; set; }
        public DateTime? FECHA_HORA { get; set; }
        public string? ESTADO_CITA { get; set; }
    }
}
