using APLICATION.DTOs;
using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace PRESENTATION.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ServicioController : ControllerBase
    {
        private readonly ServiciosServices _services;

        public ServicioController(ServiciosServices services)
        {
            _services = services;
        }

        /// <summary>
        /// Catalogo publico de servicios y precios.
        /// </summary>
        [AllowAnonymous]
        [HttpGet]
        public async Task<IActionResult> ListarServicios()
        {
            try
            {
                var lista = await _services.ListarServicios();
                return Ok(lista);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        /// <summary>
        /// Solo Administrador puede crear servicios.
        /// </summary>
        [Authorize(Roles = "Administrador")]
        [HttpPost]
        public async Task<IActionResult> NuevoServicio(ServicioDTOs dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                var id = await _services.NuevaServicio(dto);
                return StatusCode(201, new { id, msj = "Servicio agregado correctamente." });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { msj = ex.Message });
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
        /// Solo Administrador puede editar servicios y precios.
        /// </summary>
        [Authorize(Roles = "Administrador")]
        [HttpPut]
        public async Task<IActionResult> EditarServicio(ServicioDTOs dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                await _services.EditarServicio(dto);
                return Ok(new { msj = "Servicio actualizado correctamente." });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number == 50027)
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
    }
}
