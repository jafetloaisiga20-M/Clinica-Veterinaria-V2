using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using APLICATION.DTOs;
using APLICATION.Interfaces;
using DOMAIN.Entities;

namespace APLICATION.Servicios
{
    public class ExpedienteMedicoServices
    {
        private readonly IExpedienteMedicoRepository _repo;

        public ExpedienteMedicoServices(IExpedienteMedicoRepository repo)
        {
            _repo = repo;
        }

        public async Task<IEnumerable<ExpedienteMedicoDTOs>> Listar()
        {
            var lista = await _repo.ListarExpedienteAsync();
            return lista.Select(e => new ExpedienteMedicoDTOs
            {
                ID_EXPEDIENTE = e.ID_EXPEDIENTE,
                ID_PACIENTE = e.ID_PACIENTE,
                ID_CITAS = e.ID_CITAS,
                MOTIVO_VISITA = e.MOTIVO_VISITA,
                SINTOMAS = e.SINTOMAS,
                DIAGNOSTICO = e.DIAGNOSTICO,
                TRATAMIENTOS = e.TRATAMIENTOS,
                RECETA_MEDICA = e.RECETA_MEDICA,
                FECHA_REGISTRO = e.FECHA_REGISTRO
            });
        }

        public async Task Nuevo(ExpedienteMedicoDTOs dto)
        {
            if (dto.ID_PACIENTE <= 0)
                throw new ArgumentException("El paciente es obligatorio.");

            if (dto.ID_CITAS <= 0)
                throw new ArgumentException("La cita es obligatoria.");

            if (!await _repo.ExisteCitaAsync(dto.ID_CITAS))
                throw new ArgumentException("La cita indicada no existe.");

            if (!await _repo.CitaPertenecePacienteAsync(dto.ID_CITAS, dto.ID_PACIENTE))
                throw new ArgumentException("La cita no pertenece al paciente indicado.");

            if (await _repo.ExisteExpedienteParaCitaAsync(dto.ID_CITAS))
                throw new ArgumentException("Ya existe un expediente para esa cita.");

            var ent = new ExpedienteMedico
            {
                ID_PACIENTE = dto.ID_PACIENTE,
                ID_CITAS = dto.ID_CITAS,
                MOTIVO_VISITA = dto.MOTIVO_VISITA,
                SINTOMAS = dto.SINTOMAS,
                DIAGNOSTICO = dto.DIAGNOSTICO,
                TRATAMIENTOS = dto.TRATAMIENTOS,
                RECETA_MEDICA = dto.RECETA_MEDICA,
                FECHA_REGISTRO = DateTime.UtcNow
            };
            await _repo.NuevoExpediente(ent);
        }
    }
}
