using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text;

namespace APLICATION.DTOs
{
    /// <summary>
    /// Reserva publica: cliente, mascota y cita en una sola peticion.
    /// El controlador la procesa en una transaccion para evitar registros huerfanos.
    /// </summary>
    public class ReservaPublicaDTOs : IValidatableObject
    {
        [Required(ErrorMessage = "El nombre del propietario es obligatorio.")]
        public string? NOMBRE_COMPLETO { get; set; }

        [Required(ErrorMessage = "El telefono es obligatorio.")]
        public string? TELEFONO { get; set; }

        public string? WHATSAPP { get; set; }

        [EmailAddress(ErrorMessage = "El correo no es valido.")]
        public string? EMAIL { get; set; }

        public string? DIRECCION { get; set; }

        [Required(ErrorMessage = "El nombre de la mascota es obligatorio.")]
        public string? NOMBRE_MASCOTA { get; set; }

        public string? ESPECIE { get; set; }
        public string? RAZA { get; set; }
        public string? SEXO { get; set; }
        public DateTime? FECHA_NACIMIENTO { get; set; }
        public decimal? PESO_ACTUAL { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "La sucursal es obligatoria.")]
        public int ID_SUCURSAL { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "El veterinario es obligatorio.")]
        public int ID_VETERINARIO { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "El servicio es obligatorio.")]
        public int ID_SERVICIO { get; set; }

        public DateTime FECHA_HORA { get; set; }

        public string? ORIGEN_CONTACTO { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            if (FECHA_HORA == default)
            {
                yield return new ValidationResult(
                    "La fecha y hora son obligatorias.",
                    new[] { nameof(FECHA_HORA) });
            }
            else if (FECHA_HORA <= DateTime.Now)
            {
                yield return new ValidationResult(
                    "La fecha y hora deben ser futuras.",
                    new[] { nameof(FECHA_HORA) });
            }
        }
    }
}
