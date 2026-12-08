using APLICATION.DTOs;
using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace PRESENTATION.Controllers
{
    [Authorize(Roles = "Administrador,Recepcion,Veterinario")]
    [Route("api/[controller]")]
    [ApiController]
    public class ExpedienteController : ControllerBase
    {
        private readonly ExpedienteMedicoServices _service;

        public ExpedienteController(ExpedienteMedicoServices service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<IActionResult> Listar()
        {
            try
            {
                var lista = await _service.Listar();
                return Ok(lista);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        [HttpGet("paciente/{idPaciente}")]
        public async Task<IActionResult> PorPaciente(int idPaciente)
        {
            try
            {
                var lista = await _service.Listar();
                return Ok(lista.Where(e => e.ID_PACIENTE == idPaciente));
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        [Authorize(Roles = "Administrador,Veterinario")]
        [HttpPost]
        public async Task<IActionResult> Crear(ExpedienteMedicoDTOs dto)
        {
            if (dto.ID_PACIENTE <= 0)
                return BadRequest(new { msj = "El paciente es obligatorio." });
            if (dto.ID_CITAS <= 0)
                return BadRequest(new { msj = "La cita es obligatoria." });
            if (string.IsNullOrWhiteSpace(dto.DIAGNOSTICO))
                return BadRequest(new { msj = "El diagnostico es obligatorio." });

            try
            {
                await _service.Nuevo(dto);
                return StatusCode(201, "Expediente registrado (inmutable).");
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number is 2601 or 2627)
            {
                return BadRequest(new { msj = "Ya existe un expediente para esa cita." });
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

        // No se permite editar ni eliminar: el expediente es inalterable.
    }
}
