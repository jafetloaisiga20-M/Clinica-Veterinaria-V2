using System;
using System.Collections.Generic;
using System.Text;
using DOMAIN.Entities;

namespace APLICATION.Interfaces
{
    public interface IReservaPublicaRepository
    {
        /// <summary>
        /// Inserta cliente, mascota y cita dentro de una sola transaccion.
        /// Si cualquier paso falla, se revierte todo y no quedan registros huerfanos.
        /// </summary>
        Task<(int ID_CLIENTE, int ID_PACIENTE, int ID_CITAS)> CrearReservaAsync(ReservaPublica reserva);
    }
}
