using System;
using System.Collections.Generic;
using System.Text;
using DOMAIN.Entities;

namespace APLICATION.Interfaces
{
    public interface ICitasRepository
    {
        Task<IEnumerable<Citas>> ListarCitasAsync(int? idSucursal = null, int? idVeterinario = null);
        Task<Citas?> ObtenerCitaAsync(int idCita);
        Task<bool> ExisteChoqueHorarioAsync(int idVeterinario, DateTime fechaHora, int? excluirIdCita = null);
        Task<int?> ObtenerSucursalVeterinarioAsync(int idVeterinario);
        Task<bool> ExisteServicioActivoAsync(int idServicio);
        Task<bool> ExisteCitaAsync(int idCita);
        Task<int> NuevaCita(Citas oCitas);
        Task EditarCitas(Citas oCitas);
        Task EliminarCitas(int id);

        /// <summary>
        /// Interfaces: Definen los contratos que deben cumplir las demás capas (Inversión de Dependencias). 
        /// Aquí se declaran los métodos que los Repositorios y Servicios deben implementar, garantizando que la capa de Aplicación no dependa de implementaciones concretas.
        /// </summary>
    }
}
