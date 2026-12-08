using System;
using System.Collections.Generic;
using System.Text;
using DOMAIN.Entities;

namespace APLICATION.Interfaces
{
    public interface IFacturaRepository
    {
        Task<IEnumerable<Factura>> ListarFacturaAsync();
        Task<Factura?> ObtenerFacturaAsync(int idFactura);
        Task<Factura> EmitirFacturaAsync(int idCita, string? metodoPago);
    }
}
