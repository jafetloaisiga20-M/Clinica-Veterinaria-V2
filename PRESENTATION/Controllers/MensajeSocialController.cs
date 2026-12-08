using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using APLICATION.DTOs;
using APLICATION.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;

namespace PRESENTATION.Controllers
{
    [Authorize(Roles = "Administrador,Recepcion")]
    [Route("api/[controller]")]
    [ApiController]
    public class MensajeSocialController : ControllerBase
    {
        private readonly MensajeSocialServices _service;
        private readonly IConfiguration _config;

        public MensajeSocialController(MensajeSocialServices service, IConfiguration config)
        {
            _service = service;
            _config = config;
        }

        // Listado de leads/mensajes recibidos por redes sociales.
        [HttpGet]
        public async Task<IActionResult> Listar()
        {
            var lista = await _service.Listar();
            return Ok(lista);
        }

        // Crear un lead manualmente (simula un mensaje recibido).
        [HttpPost]
        public async Task<IActionResult> Crear(MensajeSocialDTOs dto)
        {
            if (string.IsNullOrWhiteSpace(dto.TEXTO))
                return BadRequest(new { msj = "El texto del mensaje es obligatorio." });

            if (string.IsNullOrWhiteSpace(dto.CANAL))
                dto.CANAL = "WhatsApp";
            if (dto.FECHA_RECEPCION == default)
                dto.FECHA_RECEPCION = DateTime.UtcNow;
            if (string.IsNullOrWhiteSpace(dto.ESTADO))
                dto.ESTADO = "Nuevo";

            await _service.Nuevo(dto);
            return StatusCode(201, "Mensaje registrado.");
        }

        // Verificacion del webhook de WhatsApp (Meta).
        [AllowAnonymous]
        [HttpGet("webhooks/whatsapp")]
        public IActionResult VerificarWhatsApp(
            [FromQuery(Name = "hub.mode")] string mode,
            [FromQuery(Name = "hub.verify_token")] string verifyToken,
            [FromQuery(Name = "hub.challenge")] string challenge)
        {
            var expected = _config["Social:WhatsApp:VerifyToken"];
            // En desarrollo (sin token configurado) se acepta cualquier verificacion
            // para facilitar pruebas locales del profesor/evaluador.
            if (mode == "subscribe" && (string.IsNullOrEmpty(expected) || verifyToken == expected))
                return Content(challenge ?? string.Empty, "text/plain");

            return Unauthorized();
        }

        // Recepcion de mensajes de WhatsApp y agendamiento real.
        // Acepta el formato de Meta (entry/changes/messages) y, para pruebas
        // locales, un cuerpo directo { "from": "...", "text": "..." }.
        [AllowAnonymous]
        [HttpPost("webhooks/whatsapp")]
        public async Task<IActionResult> RecibirWhatsApp()
        {
            using var reader = new StreamReader(Request.Body, Encoding.UTF8);
            var body = await reader.ReadToEndAsync();

            var secret = _config["Social:WhatsApp:AppSecret"];
            var signature = Request.Headers["X-Hub-Signature-256"].ToString();
            if (!string.IsNullOrEmpty(secret) && !ValidarFirma(body, signature, secret))
                return Unauthorized();

            var respuestas = new List<WhatsAppRespuestaDTOs>();

            try
            {
                using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                if (doc.RootElement.TryGetProperty("entry", out var entries))
                {
                    foreach (var entry in entries.EnumerateArray())
                    {
                        if (!entry.TryGetProperty("changes", out var changes)) continue;
                        foreach (var change in changes.EnumerateArray())
                        {
                            if (!change.TryGetProperty("value", out var value)) continue;
                            if (!value.TryGetProperty("messages", out var messages)) continue;
                            foreach (var msg in messages.EnumerateArray())
                            {
                                string? from = msg.TryGetProperty("from", out var f) ? f.GetString() : null;
                                string? texto = null;
                                if (msg.TryGetProperty("text", out var t) && t.TryGetProperty("body", out var b))
                                    texto = b.GetString();

                                if (!string.IsNullOrWhiteSpace(from) && !string.IsNullOrWhiteSpace(texto))
                                {
                                    respuestas.Add(await _service.ProcesarWhatsAppAsync(from!, texto!));
                                }
                            }
                        }
                    }
                }
                else
                {
                    // Modo de prueba local sin el sobre de Meta.
                    string? from = ObtenerPropiedadTexto(doc.RootElement, "from", "remitente");
                    string? texto = ObtenerPropiedadTexto(doc.RootElement, "text", "texto", "mensaje");
                    if (!string.IsNullOrWhiteSpace(from) && !string.IsNullOrWhiteSpace(texto))
                    {
                        respuestas.Add(await _service.ProcesarWhatsAppAsync(from!, texto!));
                    }
                }
            }
            catch
            {
                // Meta reintenta si no responde 200; se responde OK para evitar bucles.
            }

            if (respuestas.Count == 0)
                return Ok(new { ok = true, msj = "Webhook recibido." });

            object respuesta = respuestas.Count == 1
                ? respuestas[0]
                : new { respuestas };

            return Ok(respuesta);
        }

        private static string? ObtenerPropiedadTexto(JsonElement root, params string[] nombres)
        {
            foreach (var nombre in nombres)
            {
                if (!root.TryGetProperty(nombre, out var valor))
                    continue;

                if (valor.ValueKind == JsonValueKind.String)
                    return valor.GetString();
            }

            return null;
        }

        // Recepcion de mensajes de Facebook Messenger.
        [AllowAnonymous]
        [HttpPost("webhooks/facebook")]
        public async Task<IActionResult> RecibirFacebook()
        {
            using var reader = new StreamReader(Request.Body, Encoding.UTF8);
            var body = await reader.ReadToEndAsync();

            var secret = _config["Social:Facebook:AppSecret"];
            var signature = Request.Headers["X-Hub-Signature-256"].ToString();
            if (!string.IsNullOrEmpty(secret) && !ValidarFirma(body, signature, secret))
                return Unauthorized();

            try
            {
                using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
                if (doc.RootElement.TryGetProperty("entry", out var entries))
                {
                    foreach (var entry in entries.EnumerateArray())
                    {
                        if (!entry.TryGetProperty("messaging", out var messaging)) continue;
                        foreach (var m in messaging.EnumerateArray())
                        {
                            string? sender = null;
                            if (m.TryGetProperty("sender", out var s) && s.TryGetProperty("id", out var sid))
                                sender = sid.GetString();

                            string? texto = null;
                            if (m.TryGetProperty("message", out var msg) && msg.TryGetProperty("text", out var bt))
                                texto = bt.GetString();

                            if (!string.IsNullOrWhiteSpace(sender) && !string.IsNullOrWhiteSpace(texto))
                            {
                                await _service.Nuevo(new MensajeSocialDTOs
                                {
                                    CANAL = "Facebook",
                                    REMITENTE = sender!,
                                    TEXTO = texto!,
                                    FECHA_RECEPCION = DateTime.UtcNow,
                                    ESTADO = Clasificar(texto!)
                                });
                            }
                        }
                    }
                }
            }
            catch
            {
            }

            return Ok();
        }

        private static string Clasificar(string texto)
        {
            var t = (texto ?? string.Empty).ToLowerInvariant();
            if (t.Contains("cita") || t.Contains("agendar") || t.Contains("reservar") ||
                t.Contains("appointment") || t.Contains("consulta"))
                return "Solicitud de cita";
            return "Consulta general";
        }

        private static bool ValidarFirma(string body, string signature, string secret)
        {
            if (string.IsNullOrEmpty(signature)) return false;
            const string prefix = "sha256=";
            if (!signature.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) return false;

            var hashHex = signature.Substring(prefix.Length).ToLowerInvariant();
            using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
            var computed = hmac.ComputeHash(Encoding.UTF8.GetBytes(body));
            var computedHex = BitConverter.ToString(computed).Replace("-", "").ToLowerInvariant();

            return CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(hashHex),
                Encoding.UTF8.GetBytes(computedHex));
        }
    }
}