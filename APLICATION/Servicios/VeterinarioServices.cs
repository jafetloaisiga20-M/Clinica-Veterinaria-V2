using System;
using System.Collections;
using System.Collections.Generic;
using System.Text;
using APLICATION.DTOs;
using APLICATION.Interfaces;
using DOMAIN.Entities;

namespace APLICATION.Servicios
{
    public class VeterinarioServices
    {
        private readonly IVeterinarioRepository _repository;
        private readonly ITurnoGuardiaRepository _turnoRepository;

        public VeterinarioServices(
            IVeterinarioRepository repository,
            ITurnoGuardiaRepository turnoRepository)
        {
            _repository = repository;
            _turnoRepository = turnoRepository;
        }

        //Listar ---------------------------------------------------------------------
        public async Task<IEnumerable<VeterinarioDTOs>> ListarVeterinarios()
        {
            var lista = await _repository.ListarVeterinariosAsync();
            var turnos = (await _turnoRepository.ListarTurnoAsync()).ToList();

            return lista
                .Where(p => p.ESTADO == "Activo")
                .Select(p => new VeterinarioDTOs
                {
                    ID_VETERINARIO = p.ID_VETERINARIO,
                    ID_SUCURSAL = p.ID_SUCURSAL,
                    NOMBRE_SUCURSAL = p.NOMBRE_SUCURSAL,
                    NOMBRE_COMPLETO = p.NOMBRE_COMPLETO,
                    AREA = p.AREA,
                    ESPECIALIDAD = p.ESPECIALIDAD,
                    CV_DESCRIPCION = p.CV_DESCRIPCION,
                    FOTO_URL = p.FOTO_URL,
                    TELEFONO = p.TELEFONO,
                    ESTADO = p.ESTADO,
                    TURNOS = turnos
                        .Where(t => t.ID_VETERINARIO == p.ID_VETERINARIO)
                        .Select(t => new TurnoGuardiaDTOs
                        {
                            ID_TURNO = t.ID_TURNO,
                            ID_VETERINARIO = t.ID_VETERINARIO,
                            NOMBRE_VETERINARIO = t.NOMBRE_VETERINARIO,
                            ID_SUCURSAL = t.ID_SUCURSAL,
                            NOMBRE_SUCURSAL = t.NOMBRE_SUCURSAL,
                            FECHA = t.FECHA,
                            HORA_INICIO = t.HORA_INICIO,
                            HORA_FIN = t.HORA_FIN,
                            Estado = t.Estado
                        })
                        .ToList()
                });
        }

        //insertar ---------------------------------------------------------------------
        public async Task NuevoVeterinario(VeterinarioDTOs vet)
        {
            var oVet = new Veterinario
            {
                ID_SUCURSAL = vet.ID_SUCURSAL,
                NOMBRE_COMPLETO = vet.NOMBRE_COMPLETO,
                AREA = vet.AREA,
                ESPECIALIDAD = vet.ESPECIALIDAD,
                CV_DESCRIPCION = vet.CV_DESCRIPCION,
                FOTO_URL = vet.FOTO_URL,
                TELEFONO = vet.TELEFONO,
                ESTADO = vet.ESTADO
            };
            await _repository.NuevoVeterinario(oVet);
        }

        //Editar ---------------------------------------------------------------------
        public async Task EditarVeterinario(VeterinarioDTOs vet)
        {
            var oVet = new Veterinario
            {
                ID_VETERINARIO = vet.ID_VETERINARIO,
                ID_SUCURSAL = vet.ID_SUCURSAL,
                NOMBRE_COMPLETO = vet.NOMBRE_COMPLETO,
                AREA = vet.AREA,
                ESPECIALIDAD = vet.ESPECIALIDAD,
                CV_DESCRIPCION = vet.CV_DESCRIPCION,
                FOTO_URL = vet.FOTO_URL,
                TELEFONO = vet.TELEFONO,
                ESTADO = vet.ESTADO
            };
            await _repository.EditarVeterinario(oVet);
        }

        //Eliminar ---------------------------------------------------------------------
        public async Task ELiminarVeterinario(int id)
        {
            await _repository.EliminarVeterinario(id);
        }

    }
}
