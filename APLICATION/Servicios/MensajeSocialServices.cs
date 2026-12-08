using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using APLICATION.DTOs;
using APLICATION.Interfaces;
using DOMAIN.Entities;

namespace APLICATION.Servicios
{
    public class MensajeSocialServices
    {
        private readonly IMensajeSocialRepository _repo;
        private readonly ReservaPublicaServices _reservaServices;
        private readonly ICitasRepository _citasRepository;
        private readonly ISucursalRepository _sucursalRepository;
        private readonly IVeterinarioRepository _veterinarioRepository;
        private readonly IServicioRepository _servicioRepository;

        public MensajeSocialServices(
            IMensajeSocialRepository repo,
            ReservaPublicaServices reservaServices,
            ICitasRepository citasRepository,
            ISucursalRepository sucursalRepository,
            IVeterinarioRepository veterinarioRepository,
            IServicioRepository servicioRepository)
        {
            _repo = repo;
            _reservaServices = reservaServices;
            _citasRepository = citasRepository;
            _sucursalRepository = sucursalRepository;
            _veterinarioRepository = veterinarioRepository;
            _servicioRepository = servicioRepository;
        }

        public async Task<IEnumerable<MensajeSocialDTOs>> Listar()
        {
            var lista = await _repo.ListarAsync();
            return lista.Select(m => new MensajeSocialDTOs
            {
                ID_MENSAJE = m.ID_MENSAJE,
                CANAL = m.CANAL,
                REMITENTE = m.REMITENTE,
                TEXTO = m.TEXTO,
                FECHA_RECEPCION = m.FECHA_RECEPCION,
                ESTADO = m.ESTADO,
                ID_CITA = m.ID_CITA
            });
        }

        public async Task Nuevo(MensajeSocialDTOs dto)
        {
            var m = new MensajeSocial
            {
                CANAL = dto.CANAL,
                REMITENTE = dto.REMITENTE,
                TEXTO = dto.TEXTO,
                FECHA_RECEPCION = dto.FECHA_RECEPCION == default ? DateTime.UtcNow : dto.FECHA_RECEPCION,
                ESTADO = string.IsNullOrWhiteSpace(dto.ESTADO) ? "Nuevo" : dto.ESTADO,
                ID_CITA = dto.ID_CITA
            };
            await _repo.NuevoAsync(m);
        }

        public async Task MarcarAtendido(int id, int? idCita)
        {
            await _repo.MarcarAtendidoAsync(id, idCita);
        }

        /// <summary>
        /// Procesa un mensaje de WhatsApp. Si el texto contiene un comando AGENDAR
        /// (formato de tuberias o JSON), valida disponibilidad con las reglas de la
        /// Fase 2, crea cliente/mascota/cita en una transaccion y devuelve la
        /// confirmacion con sucursal, veterinario y horario. Cualquier otro texto
        /// recibe el menu de agendamiento.
        /// </summary>
        public async Task<WhatsAppRespuestaDTOs> ProcesarWhatsAppAsync(string remitente, string texto)
        {
            var mensaje = (texto ?? string.Empty).Trim();
            var esAgendar = EsComandoAgendar(mensaje);

            if (!esAgendar)
            {
                await _repo.NuevoAsync(new MensajeSocial
                {
                    CANAL = "WhatsApp",
                    REMITENTE = remitente,
                    TEXTO = mensaje,
                    FECHA_RECEPCION = DateTime.UtcNow,
                    ESTADO = Clasificar(mensaje),
                    ID_CITA = null
                });

                return new WhatsAppRespuestaDTOs
                {
                    OK = false,
                    RESPUESTA = await ConstruirAyudaAsync("Escribe el comando AGENDAR para reservar una cita.")
                };
            }

            try
            {
                var agenda = ParsearAgenda(mensaje, remitente);

                var reserva = new ReservaPublicaDTOs
                {
                    NOMBRE_COMPLETO = agenda.NOMBRE_COMPLETO,
                    TELEFONO = agenda.TELEFONO,
                    WHATSAPP = string.IsNullOrWhiteSpace(remitente) ? agenda.TELEFONO : remitente,
                    NOMBRE_MASCOTA = agenda.NOMBRE_MASCOTA,
                    ESPECIE = agenda.ESPECIE,
                    RAZA = agenda.RAZA,
                    ID_SUCURSAL = agenda.ID_SUCURSAL,
                    ID_VETERINARIO = agenda.ID_VETERINARIO,
                    ID_SERVICIO = agenda.ID_SERVICIO,
                    FECHA_HORA = agenda.FECHA_HORA,
                    ORIGEN_CONTACTO = "WhatsApp"
                };

                var result = await _reservaServices.Crear(reserva);
                var cita = await _citasRepository.ObtenerCitaAsync(result.ID_CITAS);

                await _repo.NuevoAsync(new MensajeSocial
                {
                    CANAL = "WhatsApp",
                    REMITENTE = remitente,
                    TEXTO = mensaje,
                    FECHA_RECEPCION = DateTime.UtcNow,
                    ESTADO = "Cita agendada",
                    ID_CITA = result.ID_CITAS
                });

                var sucursal = cita?.NOMBRE_SUCURSAL ?? "Sucursal asignada";
                var veterinario = cita?.NOMBRE_VETERINARIO ?? "Veterinario asignado";
                var servicio = cita?.NOMBRE_SERVICIO ?? "Servicio asignado";
                var fecha = (cita?.FECHA_HORA ?? agenda.FECHA_HORA)
                    .ToString("dd/MM/yyyy HH:mm", CultureInfo.InvariantCulture);
                var precio = cita?.PRECIO_SERVICIO is decimal precioServicio
                    ? $" Precio del servicio: C${precioServicio:0.00}."
                    : string.Empty;

                return new WhatsAppRespuestaDTOs
                {
                    OK = true,
                    RESPUESTA = $"Cita confirmada #{result.ID_CITAS}. Sucursal: {sucursal}. " +
                                $"Veterinario: {veterinario}. Fecha y hora: {fecha}. " +
                                $"Servicio: {servicio}.{precio} Te esperamos.",
                    ID_CITA = result.ID_CITAS,
                    NOMBRE_SUCURSAL = sucursal,
                    NOMBRE_VETERINARIO = veterinario,
                    FECHA_HORA = cita?.FECHA_HORA ?? agenda.FECHA_HORA,
                    ESTADO_CITA = cita?.ESTADO_CITA ?? "Programada"
                };
            }
            catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
            {
                await _repo.NuevoAsync(new MensajeSocial
                {
                    CANAL = "WhatsApp",
                    REMITENTE = remitente,
                    TEXTO = mensaje,
                    FECHA_RECEPCION = DateTime.UtcNow,
                    ESTADO = "Solicitud de cita",
                    ID_CITA = null
                });

                return new WhatsAppRespuestaDTOs
                {
                    OK = false,
                    RESPUESTA = await ConstruirAyudaAsync("No se pudo agendar: " + ex.Message)
                };
            }
        }

        private static bool EsComandoAgendar(string texto)
        {
            if (string.IsNullOrWhiteSpace(texto))
                return false;

            if (texto.StartsWith("AGENDAR", StringComparison.OrdinalIgnoreCase))
                return true;

            return texto.StartsWith("{", StringComparison.Ordinal) &&
                   texto.Contains("mascota", StringComparison.OrdinalIgnoreCase);
        }

        private static WhatsAppAgendaDTOs ParsearAgenda(string texto, string remitente)
        {
            var agenda = texto.StartsWith("{", StringComparison.Ordinal)
                ? ParsearJson(texto)
                : ParsearTuberias(texto);

            if (string.IsNullOrWhiteSpace(agenda.NOMBRE_COMPLETO))
                throw new ArgumentException("Falta el nombre del propietario.");

            if (string.IsNullOrWhiteSpace(agenda.TELEFONO))
                agenda.TELEFONO = remitente;

            if (string.IsNullOrWhiteSpace(agenda.NOMBRE_MASCOTA))
                throw new ArgumentException("Falta el nombre de la mascota.");

            if (agenda.ID_SUCURSAL <= 0)
                throw new ArgumentException("Falta el ID de la sucursal.");

            if (agenda.ID_VETERINARIO <= 0)
                throw new ArgumentException("Falta el ID del veterinario.");

            if (agenda.ID_SERVICIO <= 0)
                throw new ArgumentException("Falta el ID del servicio.");

            if (agenda.FECHA_HORA == default)
                throw new ArgumentException("Falta la fecha y hora (AAAA-MM-DD HH:mm).");

            agenda.ORIGEN_CONTACTO = "WhatsApp";
            return agenda;
        }

        private static WhatsAppAgendaDTOs ParsearTuberias(string texto)
        {
            var partes = texto.Split('|');
            if (partes.Length < 10)
            {
                throw new ArgumentException(
                    "Formato esperado: AGENDAR|Nombre|Telefono|Mascota|Especie|Raza|ID_SUCURSAL|ID_VETERINARIO|ID_SERVICIO|AAAA-MM-DD HH:mm");
            }

            return new WhatsAppAgendaDTOs
            {
                NOMBRE_COMPLETO = Limpiar(partes[1]),
                TELEFONO = Limpiar(partes[2]),
                NOMBRE_MASCOTA = Limpiar(partes[3]),
                ESPECIE = Limpiar(partes[4]),
                RAZA = Limpiar(partes[5]),
                ID_SUCURSAL = ParsearEntero(partes[6], "sucursal"),
                ID_VETERINARIO = ParsearEntero(partes[7], "veterinario"),
                ID_SERVICIO = ParsearEntero(partes[8], "servicio"),
                FECHA_HORA = ParsearFecha(partes[9])
            };
        }

        private static WhatsAppAgendaDTOs ParsearJson(string texto)
        {
            using var doc = JsonDocument.Parse(texto);
            var root = doc.RootElement;

            return new WhatsAppAgendaDTOs
            {
                NOMBRE_COMPLETO = ObtenerTexto(root, "nombre", "NOMBRE_COMPLETO", "nombreCompleto"),
                TELEFONO = ObtenerTexto(root, "telefono", "TELEFONO"),
                NOMBRE_MASCOTA = ObtenerTexto(root, "mascota", "NOMBRE_MASCOTA", "nombreMascota"),
                ESPECIE = ObtenerTexto(root, "especie", "ESPECIE"),
                RAZA = ObtenerTexto(root, "raza", "RAZA"),
                ID_SUCURSAL = ObtenerEntero(root, "idSucursal", "ID_SUCURSAL"),
                ID_VETERINARIO = ObtenerEntero(root, "idVeterinario", "ID_VETERINARIO"),
                ID_SERVICIO = ObtenerEntero(root, "idServicio", "ID_SERVICIO"),
                FECHA_HORA = ParsearFecha(ObtenerTexto(root, "fechaHora", "FECHA_HORA", "fecha") ?? "")
            };
        }

        private static string? ObtenerTexto(JsonElement root, params string[] nombres)
        {
            foreach (var nombre in nombres)
            {
                if (root.TryGetProperty(nombre, out var valor))
                {
                    if (valor.ValueKind == JsonValueKind.String)
                        return valor.GetString();
                    if (valor.ValueKind == JsonValueKind.Number)
                        return valor.ToString();
                }
            }
            return null;
        }

        private static int ObtenerEntero(JsonElement root, params string[] nombres)
        {
            var texto = ObtenerTexto(root, nombres);
            return int.TryParse(texto, NumberStyles.Integer, CultureInfo.InvariantCulture, out var valor)
                ? valor
                : 0;
        }

        private static int ParsearEntero(string valor, string campo)
        {
            if (!int.TryParse(valor.Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var numero) || numero <= 0)
                throw new ArgumentException($"El ID de {campo} no es valido.");

            return numero;
        }

        private static DateTime ParsearFecha(string valor)
        {
            var formatos = new[]
            {
                "yyyy-MM-dd HH:mm",
                "yyyy-MM-dd HH:mm:ss",
                "yyyy-MM-ddTHH:mm",
                "yyyy-MM-ddTHH:mm:ss",
                "dd/MM/yyyy HH:mm",
                "dd/MM/yyyy HH:mm:ss"
            };

            if (DateTime.TryParseExact(valor.Trim(), formatos, CultureInfo.InvariantCulture,
                    DateTimeStyles.None, out var fecha))
            {
                return fecha;
            }

            if (DateTime.TryParse(valor, CultureInfo.InvariantCulture, DateTimeStyles.None, out fecha))
                return fecha;

            throw new ArgumentException("La fecha y hora no tienen un formato valido.");
        }

        private static string Limpiar(string valor) => (valor ?? string.Empty).Trim();

        private async Task<string> ConstruirAyudaAsync(string encabezado)
        {
            var sucursales = (await _sucursalRepository.ListarSucursalAsync())
                .Where(s => s.ESTADO == "Activa")
                .Select(s => $"{s.ID_SUCURSAL}={s.NOMBRE_SUCURSAL}");
            var veterinarios = (await _veterinarioRepository.ListarVeterinariosAsync())
                .Where(v => v.ESTADO == "Activo")
                .Select(v => $"{v.ID_VETERINARIO}={v.NOMBRE_COMPLETO} ({v.NOMBRE_SUCURSAL})");
            var servicios = (await _servicioRepository.ListarServicioAsync())
                .Where(s => s.ESTADO == "Activo")
                .Select(s => $"{s.ID_SERVICIO}={s.NOMBRE_SERVICIO} (C${s.PRECIO:0.00})");

            return encabezado + "\n\n" +
                   "AGENDAR|Nombre|Telefono|Mascota|Especie|Raza|ID_SUCURSAL|ID_VETERINARIO|ID_SERVICIO|AAAA-MM-DD HH:mm\n\n" +
                   "Sucursales: " + string.Join(", ", sucursales) + "\n" +
                   "Veterinarios: " + string.Join(", ", veterinarios) + "\n" +
                   "Servicios: " + string.Join(", ", servicios);
        }

        private static string Clasificar(string texto)
        {
            var t = (texto ?? string.Empty).ToLowerInvariant();
            if (t.Contains("cita") || t.Contains("agendar") || t.Contains("reservar") ||
                t.Contains("appointment") || t.Contains("consulta"))
                return "Solicitud de cita";
            return "Consulta general";
        }
    }
}
