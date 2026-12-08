using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace PRESENTATION.Controllers
{
    [AllowAnonymous]
    [Route("api/[controller]")]
    [ApiController]
    public class TurnoGuardiaController : ControllerBase
    {
        private readonly TurnoGuardioServices _services;

        public TurnoGuardiaController(TurnoGuardioServices services)
        {
            _services = services;
        }

        /// <summary>
        /// Guardias publicas. Permite filtrar por sucursal con idSucursal.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> ListarTurnos([FromQuery] int? idSucursal)
        {
            if (idSucursal is <= 0)
                return BadRequest(new { msj = "La sucursal debe ser mayor que cero." });

            try
            {
                var lista = await _services.ListarTurnoGuardia(idSucursal);
                return Ok(lista);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }
    }
}
