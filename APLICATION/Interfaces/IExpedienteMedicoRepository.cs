using System;
using System.Collections.Generic;
using System.Text;
using DOMAIN.Entities;

namespace APLICATION.Interfaces
{
    public interface IExpedienteMedicoRepository
    {
        Task<IEnumerable<ExpedienteMedico>> ListarExpedienteAsync();
        Task<bool> ExisteCitaAsync(int idCita);
        Task<bool> CitaPertenecePacienteAsync(int idCita, int idPaciente);
        Task<bool> ExisteExpedienteParaCitaAsync(int idCita);
        Task NuevoExpediente(ExpedienteMedico oExpediente);
        Task EditarExpediente(ExpedienteMedico oExpediente);
        Task EliminarExpediente(int id);

        /// <summary>
        /// Interfaces: Definen los contratos que deben cumplir las demás capas (Inversión de Dependencias). 
        /// Aquí se declaran los métodos que los Repositorios y Servicios deben implementar, garantizando que la capa de Aplicación no dependa de implementaciones concretas.
        /// </summary>
    }
}
