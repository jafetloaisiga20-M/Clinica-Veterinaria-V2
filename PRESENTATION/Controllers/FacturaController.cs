using APLICATION.DTOs;
using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace PRESENTATION.Controllers
{
    [Authorize(Roles = "Administrador,Recepcion")]
    [Route("api/[controller]")]
    [ApiController]
    public class FacturaController : ControllerBase
    {
        private readonly FacturaServices _services;

        public FacturaController(FacturaServices services)
        {
            _services = services;
        }

        /// <summary>
        /// Historial de facturas emitidas.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> ListarFacturas()
        {
            try
            {
                var lista = await _services.ListarFactura();
                return Ok(lista);
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        /// <summary>
        /// Detalle completo de una factura, listo para imprimir.
        /// </summary>
        [HttpGet("{id:int}")]
        public async Task<IActionResult> ObtenerFactura(int id)
        {
            try
            {
                var factura = await _services.ObtenerFactura(id);
                if (factura == null)
                    return NotFound(new { msj = "La factura indicada no existe." });

                return Ok(factura);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { msj = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, "Error interno del servidor.");
            }
        }

        /// <summary>
        /// Emite la factura de una cita con el precio vigente del servicio,
        /// IVA del 15% y validacion de doble facturacion.
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> EmitirFactura(EmitirFacturaDTOs dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                var factura = await _services.EmitirFactura(dto);
                return StatusCode(201, new
                {
                    factura.ID_FACTURA,
                    factura.NUMERO_FACTURA,
                    factura.ID_CITA,
                    factura.SUBTOTAL,
                    factura.IMPUESTOS,
                    factura.TOTAL_PAGAR,
                    msj = "Factura emitida correctamente."
                });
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
            catch (SqlException ex) when (ex.Number == 50031)
            {
                return Conflict(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number == 50030)
            {
                return NotFound(new { msj = ex.Message });
            }
            catch (SqlException ex) when (ex.Number is 2601 or 2627)
            {
                return Conflict(new { msj = "La cita ya tiene una factura activa." });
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
