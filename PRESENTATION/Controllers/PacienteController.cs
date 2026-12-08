using APLICATION.DTOs;
using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace PRESENTATION.Controllers
{
    [Authorize(Roles = "Administrador,Recepcion,Veterinario")]
    [Route("api/[controller]")]
    [ApiController]
    public class PacienteController : ControllerBase
    {
        public readonly PacienteServices _services;

        public PacienteController(PacienteServices services)
        {
            _services = services;
        }

        [HttpGet]
        public async Task<IActionResult> ListarPaciente()
        {
            try
            {
                var li = await _services.ListarPaciente();
                return Ok(li);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        [Authorize(Roles = "Administrador,Recepcion")]
        [HttpPost("NuevaCita")]
        public async Task<IActionResult> NuevoPaciente(PacienteDTOs dTOs)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                var id = await _services.NuevoPaciente(dTOs);
                return StatusCode(201, new { id, msj = "Paciente agregado correctamente." });
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }
    }
}
