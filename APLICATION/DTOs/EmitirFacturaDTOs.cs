using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text;

namespace APLICATION.DTOs
{
    /// <summary>
    /// Peticion para emitir la factura de una cita. El precio y los totales
    /// se calculan en el SP con el precio vigente de SERVICIO.
    /// </summary>
    public class EmitirFacturaDTOs
    {
        [Range(1, int.MaxValue, ErrorMessage = "La cita es obligatoria.")]
        public int ID_CITA { get; set; }

        public string? METODO_PAGO { get; set; }
    }
}
