using System;
using System.Collections.Generic;
using System.Text;

namespace DOMAIN.Entities
{
    public class Citas
    {

        public int ID_CITAS { get; set; }
        public int ID_PACIENTE { get; set; }
        public int ID_SUCURSAL { get; set; }
        public int ID_VETERINARIO { get; set; }
        public int ID_SERVICIO { get; set; }
        public DateTime FECHA_HORA { get; set; }
        public string? ORIGEN_CONTACTO { get; set; }
        public string? ESTADO_CITA { get; set; }

        // Datos de apoyo para agendas y comprobantes (no son columnas de CITA).
        public string? NOMBRE_MASCOTA { get; set; }
        public string? ESPECIE { get; set; }
        public string? RAZA { get; set; }
        public int? ID_CLIENTE { get; set; }
        public string? NOMBRE_DUENO { get; set; }
        public string? NOMBRE_SUCURSAL { get; set; }
        public string? NOMBRE_VETERINARIO { get; set; }
        public string? NOMBRE_SERVICIO { get; set; }
        public decimal? PRECIO_SERVICIO { get; set; }
    }
}
