using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text;

namespace APLICATION.DTOs
{
    public class ServicioDTOs
    {
       public int ID_SERVICIO { get; set; }

       [Required(ErrorMessage = "El nombre del servicio es obligatorio.")]
       public string? NOMBRE_SERVICIO { get; set; }

       public string? CATEGORIA { get; set; }
       public string? DESCRIPCION_DE_SERVICIO { get; set; }

       [Range(0, 99999999.99, ErrorMessage = "El precio no puede ser negativo.")]
       public decimal PRECIO { get; set; }

       public string? ESTADO { get; set; } 

    }
}
