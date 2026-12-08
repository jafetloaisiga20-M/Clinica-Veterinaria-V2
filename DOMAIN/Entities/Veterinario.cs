using System;
using System.Collections.Generic;
using System.Text;

namespace DOMAIN.Entities
{
    public class Veterinario
    {
        public int ID_VETERINARIO { get; set; }
        public int ID_SUCURSAL { get; set; }
        public int? ID_USUARIO { get; set; }
        public string? NOMBRE_COMPLETO { get; set; }
        public string? AREA { get; set; }
        public string? ESPECIALIDAD { get; set; }
        public string? CV_DESCRIPCION { get; set; }
        public string? FOTO_URL { get; set; }
        public string? TELEFONO { get; set; }
        public string? ESTADO { get; set; }
        public string? NOMBRE_SUCURSAL { get; set; }
    }
}
