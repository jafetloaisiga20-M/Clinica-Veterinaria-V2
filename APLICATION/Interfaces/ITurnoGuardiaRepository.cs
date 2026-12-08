using System;
using System.Collections.Generic;
using System.Text;
using DOMAIN.Entities;

namespace APLICATION.Interfaces
{
    public interface ITurnoGuardiaRepository
    {
        Task<IEnumerable<TurnoGuardia>> ListarTurnoAsync(int? idSucursal = null);
        Task NuevoTurno(TurnoGuardia oTurno);
        Task EditarTurno(TurnoGuardia oTurno);
        Task EliminarTurno(int id);
    }
}
