using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace PRESENTATION.Controllers
{
    [AllowAnonymous]
    [Route("api/[controller]")]
    [ApiController]
    public class VeterinarioController : ControllerBase
    {
        private readonly VeterinarioServices _services;

        public VeterinarioController(VeterinarioServices services)
        {
            _services = services;
        }

        /// <summary>
        /// Catalogo publico con el perfil del veterinario y sus guardias.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> ListarVeterinarios()
        {
            try
            {
                var lista = await _services.ListarVeterinarios();
                return Ok(lista);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }
    }
}
