using System;
using System.Collections.Generic;
using System.Text;
using APLICATION.DTOs;
using APLICATION.Interfaces;
using DOMAIN.Entities;

namespace APLICATION.Servicios
{
    /// <summary>
    /// Caso de uso de reserva publica: valida las reglas de negocio y delega
    /// la insercion transaccional de cliente + mascota + cita al repositorio.
    /// </summary>
    public class ReservaPublicaServices
    {
        private readonly IReservaPublicaRepository _reservaRepository;
        private readonly ICitasRepository _citasRepository;

        public ReservaPublicaServices(
            IReservaPublicaRepository reservaRepository,
            ICitasRepository citasRepository)
        {
            _reservaRepository = reservaRepository;
            _citasRepository = citasRepository;
        }

        public async Task<(int ID_CLIENTE, int ID_PACIENTE, int ID_CITAS)> Crear(ReservaPublicaDTOs dto)
        {
            if (string.IsNullOrWhiteSpace(dto.NOMBRE_COMPLETO))
                throw new ArgumentException("El nombre del propietario es obligatorio.");

            if (string.IsNullOrWhiteSpace(dto.TELEFONO))
                throw new ArgumentException("El telefono es obligatorio.");

            if (string.IsNullOrWhiteSpace(dto.NOMBRE_MASCOTA))
                throw new ArgumentException("El nombre de la mascota es obligatorio.");

            if (dto.FECHA_HORA == default)
                throw new ArgumentException("La fecha y hora son obligatorias.");

            if (dto.FECHA_HORA <= DateTime.Now)
                throw new ArgumentException("La fecha y hora deben ser futuras.");

            if (dto.ID_SUCURSAL <= 0)
                throw new ArgumentException("La sucursal es obligatoria.");

            if (dto.ID_VETERINARIO <= 0)
                throw new ArgumentException("El veterinario es obligatorio.");

            if (dto.ID_SERVICIO <= 0)
                throw new ArgumentException("El servicio es obligatorio.");

            var sucursalVeterinario = await _citasRepository.ObtenerSucursalVeterinarioAsync(dto.ID_VETERINARIO);
            if (sucursalVeterinario == null)
                throw new ArgumentException("El veterinario indicado no existe.");

            if (sucursalVeterinario.Value != dto.ID_SUCURSAL)
                throw new ArgumentException("El veterinario no pertenece a la sucursal seleccionada.");

            if (!await _citasRepository.ExisteServicioActivoAsync(dto.ID_SERVICIO))
                throw new ArgumentException("El servicio indicado no existe o esta inactivo.");

            if (await _citasRepository.ExisteChoqueHorarioAsync(dto.ID_VETERINARIO, dto.FECHA_HORA))
                throw new InvalidOperationException("El veterinario ya tiene una cita en ese horario.");

            var reserva = new ReservaPublica
            {
                NOMBRE_COMPLETO = dto.NOMBRE_COMPLETO.Trim(),
                TELEFONO = string.IsNullOrWhiteSpace(dto.TELEFONO) ? null : dto.TELEFONO.Trim(),
                WHATSAPP = string.IsNullOrWhiteSpace(dto.WHATSAPP) ? dto.TELEFONO.Trim() : dto.WHATSAPP.Trim(),
                EMAIL = string.IsNullOrWhiteSpace(dto.EMAIL) ? null : dto.EMAIL.Trim(),
                DIRECCION = string.IsNullOrWhiteSpace(dto.DIRECCION) ? null : dto.DIRECCION.Trim(),
                NOMBRE_MASCOTA = dto.NOMBRE_MASCOTA.Trim(),
                ESPECIE = string.IsNullOrWhiteSpace(dto.ESPECIE) ? null : dto.ESPECIE.Trim(),
                RAZA = string.IsNullOrWhiteSpace(dto.RAZA) ? null : dto.RAZA.Trim(),
                SEXO = string.IsNullOrWhiteSpace(dto.SEXO) ? null : dto.SEXO.Trim(),
                FECHA_NACIMIENTO = dto.FECHA_NACIMIENTO,
                PESO_ACTUAL = dto.PESO_ACTUAL,
                ID_SUCURSAL = dto.ID_SUCURSAL,
                ID_VETERINARIO = dto.ID_VETERINARIO,
                ID_SERVICIO = dto.ID_SERVICIO,
                FECHA_HORA = dto.FECHA_HORA,
                ORIGEN_CONTACTO = string.IsNullOrWhiteSpace(dto.ORIGEN_CONTACTO)
                    ? "Web"
                    : dto.ORIGEN_CONTACTO.Trim()
            };

            return await _reservaRepository.CrearReservaAsync(reserva);
        }
    }
}
