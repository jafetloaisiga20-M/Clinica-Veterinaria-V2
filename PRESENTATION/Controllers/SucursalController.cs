using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace PRESENTATION.Controllers
{
    [AllowAnonymous]
    [Route("api/[controller]")]
    [ApiController]
    public class SucursalController : ControllerBase
    {
        private readonly SucursalServices _services;

        public SucursalController(SucursalServices services)
        {
            _services = services;
        }

        [HttpGet]
        public async Task<IActionResult> ListarSucursales()
        {
            try
            {
                var lista = await _services.ListarSucursal();
                return Ok(lista);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }
    }
}
