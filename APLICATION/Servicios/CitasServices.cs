using System;
using System.Collections.Generic;
using System.Text;
using APLICATION.DTOs;
using APLICATION.Interfaces;
using DOMAIN.Entities;

namespace APLICATION.Servicios
{
    public class CitasServices
    {
        /// <summary>
        /// Servicios (Casos de Uso): Orquestan la lógica de la aplicación. 
        /// Se encargan de inyectar las interfaces de los repositorios, ejecutar reglas de validación, procesar la información y mapear las Entidades del Dominio hacia los DTOs que se devolverán al controlador.
        /// </summary>

        private readonly ICitasRepository _repository;

        public CitasServices(ICitasRepository repository) 
        {
            _repository = repository;
        }

        //Listar ---------------------------------------------------------------------
        public async Task<IEnumerable<CitasDTOs>> ListarCitas(int? idSucursal = null, int? idVeterinario = null)
        {
            var lista = await _repository.ListarCitasAsync(idSucursal, idVeterinario);
            return lista.Select(MapearCita);
        }

        public async Task<CitasDTOs?> ObtenerCita(int id)
        {
            var cita = await _repository.ObtenerCitaAsync(id);
            return cita == null ? null : MapearCita(cita);
        }

        //insertar ---------------------------------------------------------------------
        public async Task<int> Nuevacita(CitasDTOs Cit)
        {
            ValidarFechaFutura(Cit.FECHA_HORA);
            await ValidarSucursalVeterinarioAsync(Cit.ID_SUCURSAL, Cit.ID_VETERINARIO);
            await ValidarServicioAsync(Cit.ID_SERVICIO);

            if (await _repository.ExisteChoqueHorarioAsync(Cit.ID_VETERINARIO, Cit.FECHA_HORA))
            {
                throw new InvalidOperationException(
                    "El veterinario ya tiene una cita en ese horario.");
            }

            var oCitas = new Citas
            {
                ID_PACIENTE = Cit.ID_PACIENTE,
                ID_SUCURSAL = Cit.ID_SUCURSAL,
                ID_VETERINARIO = Cit.ID_VETERINARIO,
                ID_SERVICIO = Cit.ID_SERVICIO,
                FECHA_HORA = Cit.FECHA_HORA,
                ORIGEN_CONTACTO = Cit.ORIGEN_CONTACTO,
                ESTADO_CITA = string.IsNullOrWhiteSpace(Cit.ESTADO_CITA) ? "Programada" : Cit.ESTADO_CITA
            };
            return await _repository.NuevaCita(oCitas);
        }

        //Editar ---------------------------------------------------------------------
        public async Task Editarcita(CitasDTOs Cit)
        {
            if (Cit.ID_CITAS <= 0)
                throw new ArgumentException("La cita es obligatoria.");

            if (!await _repository.ExisteCitaAsync(Cit.ID_CITAS))
                throw new KeyNotFoundException("La cita indicada no existe.");

            ValidarFechaFutura(Cit.FECHA_HORA);
            await ValidarSucursalVeterinarioAsync(Cit.ID_SUCURSAL, Cit.ID_VETERINARIO);
            await ValidarServicioAsync(Cit.ID_SERVICIO);

            if (await _repository.ExisteChoqueHorarioAsync(
                    Cit.ID_VETERINARIO, Cit.FECHA_HORA, Cit.ID_CITAS))
            {
                throw new InvalidOperationException(
                    "El veterinario ya tiene una cita en ese horario.");
            }

            var oCitas = new Citas
            {
                ID_CITAS = Cit.ID_CITAS,
                ID_PACIENTE = Cit.ID_PACIENTE,
                ID_SUCURSAL = Cit.ID_SUCURSAL,
                ID_VETERINARIO = Cit.ID_VETERINARIO,
                ID_SERVICIO = Cit.ID_SERVICIO,
                FECHA_HORA = Cit.FECHA_HORA,
                ORIGEN_CONTACTO = Cit.ORIGEN_CONTACTO,
                ESTADO_CITA = Cit.ESTADO_CITA
            };
            await _repository.EditarCitas(oCitas);
        }

        //Eliminar ---------------------------------------------------------------------
        public async Task EliminarCita(int id)
        {
            if (id <= 0)
                throw new ArgumentException("La cita es obligatoria.");

            if (!await _repository.ExisteCitaAsync(id))
                throw new KeyNotFoundException("La cita indicada no existe.");

            await _repository.EliminarCitas(id);
        }

        private static CitasDTOs MapearCita(Citas p)
        {
            return new CitasDTOs
            {
                ID_CITAS = p.ID_CITAS,
                ID_PACIENTE = p.ID_PACIENTE,
                ID_SUCURSAL = p.ID_SUCURSAL,
                ID_VETERINARIO = p.ID_VETERINARIO,
                ID_SERVICIO = p.ID_SERVICIO,
                FECHA_HORA = p.FECHA_HORA,
                ORIGEN_CONTACTO = p.ORIGEN_CONTACTO,
                ESTADO_CITA = p.ESTADO_CITA,
                NOMBRE_MASCOTA = p.NOMBRE_MASCOTA,
                ESPECIE = p.ESPECIE,
                RAZA = p.RAZA,
                ID_CLIENTE = p.ID_CLIENTE,
                NOMBRE_DUENO = p.NOMBRE_DUENO,
                NOMBRE_SUCURSAL = p.NOMBRE_SUCURSAL,
                NOMBRE_VETERINARIO = p.NOMBRE_VETERINARIO,
                NOMBRE_SERVICIO = p.NOMBRE_SERVICIO,
                PRECIO_SERVICIO = p.PRECIO_SERVICIO
            };
        }

        private static void ValidarFechaFutura(DateTime fechaHora)
        {
            if (fechaHora == default)
                throw new ArgumentException("La fecha y hora son obligatorias.");

            if (fechaHora <= DateTime.Now)
                throw new ArgumentException("La fecha y hora deben ser futuras.");
        }

        private async Task ValidarSucursalVeterinarioAsync(int idSucursal, int idVeterinario)
        {
            if (idSucursal <= 0)
                throw new ArgumentException("La sucursal es obligatoria.");

            if (idVeterinario <= 0)
                throw new ArgumentException("El veterinario es obligatorio.");

            var sucursalVeterinario = await _repository.ObtenerSucursalVeterinarioAsync(idVeterinario);
            if (sucursalVeterinario == null)
                throw new ArgumentException("El veterinario indicado no existe.");

            if (sucursalVeterinario.Value != idSucursal)
                throw new ArgumentException("El veterinario no pertenece a la sucursal seleccionada.");
        }

        private async Task ValidarServicioAsync(int idServicio)
        {
            if (idServicio <= 0)
                throw new ArgumentException("El servicio es obligatorio.");

            if (!await _repository.ExisteServicioActivoAsync(idServicio))
                throw new ArgumentException("El servicio indicado no existe o esta inactivo.");
        }
    }
}
