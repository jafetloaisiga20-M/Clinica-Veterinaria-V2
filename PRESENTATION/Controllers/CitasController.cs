using APLICATION.DTOs;
using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace PRESENTATION.Controllers
{
    [Authorize(Roles = "Administrador,Recepcion,Veterinario")]
    [Route("api/[controller]")]
    [ApiController]
    public class CitasController : ControllerBase
    {
        public readonly CitasServices _services;
        private readonly ReservaPublicaServices _reservaServices;

        public CitasController(CitasServices services, ReservaPublicaServices reservaServices)
        {
            _services = services;
            _reservaServices = reservaServices;
        }

        /// <summary>
        /// Admin y Recepcion listan todas las citas y pueden filtrar por sucursal
        /// y veterinario. Un Veterinario solo ve las citas de su ID_VETERINARIO,
        /// aunque intente enviar otro filtro.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> ListarCitas(
            [FromQuery] int? idSucursal,
            [FromQuery] int? idVeterinario)
        {
            try
            {
                if (User.IsInRole("Veterinario") &&
                    !User.IsInRole("Administrador") &&
                    !User.IsInRole("Recepcion"))
                {
                    var veterinarioId = ObtenerVeterinarioId();
                    if (veterinarioId == null)
                    {
                        return StatusCode(403, new
                        {
                            msj = "La cuenta de veterinario no esta vinculada a un perfil de veterinario."
                        });
                    }

                    idVeterinario = veterinarioId;
                    idSucursal = null;
                }

                if (idSucursal is <= 0)
                    return BadRequest(new { msj = "La sucursal debe ser mayor que cero." });

                if (idVeterinario is <= 0)
                    return BadRequest(new { msj = "El veterinario debe ser mayor que cero." });

                var li = await _services.ListarCitas(idSucursal, idVeterinario);
                return Ok(li);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        /// <summary>
        /// Agenda personal del veterinario autenticado.
        /// </summary>
        [Authorize(Roles = "Veterinario")]
        [HttpGet("MisCitas")]
        public async Task<IActionResult> MisCitas()
        {
            try
            {
                var veterinarioId = ObtenerVeterinarioId();
                if (veterinarioId == null)
                {
                    return StatusCode(403, new
                    {
                        msj = "La cuenta de veterinario no esta vinculada a un perfil de veterinario."
                    });
                }

                var li = await _services.ListarCitas(idVeterinario: veterinarioId);
                return Ok(li);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        [Authorize(Roles = "Administrador,Recepcion")]
        [HttpPost("NuevaCita")]
        public async Task<IActionResult> NuevoCitas(CitasDTOs citasDTOs)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                var id = await _services.Nuevacita(citasDTOs);
                return StatusCode(201, new { id, msj = "Cita agregada correctamente." });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number is 2601 or 2627)
            {
                return Conflict(new { msj = "El veterinario ya tiene una cita en ese horario." });
            }
            catch (SqlException ex) when (ex.Number == 50023)
            {
                return Conflict(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number >= 50000)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        [Authorize(Roles = "Administrador,Recepcion")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> EditarCita(int id, CitasDTOs citasDTOs)
        {
            citasDTOs.ID_CITAS = id;

            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                await _services.Editarcita(citasDTOs);
                return Ok(new { msj = "Cita actualizada correctamente." });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { msj = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number is 2601 or 2627)
            {
                return Conflict(new { msj = "El veterinario ya tiene una cita en ese horario." });
            }
            catch (SqlException ex) when (ex.Number == 50023)
            {
                return Conflict(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number >= 50000)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        [Authorize(Roles = "Administrador,Recepcion")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> CancelarCita(int id)
        {
            try
            {
                await _services.EliminarCita(id);
                return Ok(new { msj = "Cita cancelada correctamente." });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number >= 50000)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        /// <summary>
        /// Reserva publica anonima: crea cliente, mascota y cita en una sola
        /// transaccion. Si la cita falla, se revierte todo.
        /// </summary>
        [AllowAnonymous]
        [HttpPost("ReservaPublica")]
        public async Task<IActionResult> ReservaPublica(ReservaPublicaDTOs dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                var result = await _reservaServices.Crear(dto);
                return StatusCode(201, new
                {
                    idCliente = result.ID_CLIENTE,
                    idPaciente = result.ID_PACIENTE,
                    idCita = result.ID_CITAS,
                    msj = "Reserva registrada correctamente."
                });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number is 2601 or 2627)
            {
                return Conflict(new { msj = "El veterinario ya tiene una cita en ese horario." });
            }
            catch (SqlException ex) when (ex.Number == 50023)
            {
                return Conflict(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number >= 50000)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        private int? ObtenerVeterinarioId()
        {
            var claim = User.FindFirst("ID_VETERINARIO");
            return int.TryParse(claim?.Value, out var id) ? id : null;
        }
    }
}
