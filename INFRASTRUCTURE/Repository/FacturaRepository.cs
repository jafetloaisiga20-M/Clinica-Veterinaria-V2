using APLICATION.Interfaces;
using DOMAIN.Entities;
using INFRASTRUCTURE.DataBase;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Data;
using System.Text;

namespace INFRASTRUCTURE.Repository
{
    public class FacturaRepository:IFacturaRepository
    {

        /// <summary>
        /// Repositorio: Implementación concreta de las interfaces de acceso a datos definidas en la capa de Aplicación o Dominio. 
        /// Aquí reside el código directo de ADO.NET (consultas SQL, ejecución de procedimientos almacenados y mapeo de SqlDataReader a Entidades).
        /// </summary>


        private DBconnecctionFactory _dBconnecttionFactory;

        public FacturaRepository(DBconnecctionFactory bconnecttionFactory)
        {
            _dBconnecttionFactory = bconnecttionFactory;
        }

        public async Task<IEnumerable<Factura>> ListarFacturaAsync()
        {
            var olist = new List<Factura>();
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();

            using (SqlCommand cmd = new SqlCommand("SP_LISTAR_FACTURA", con))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                using (SqlDataReader dr = await cmd.ExecuteReaderAsync())
                {
                    while (await dr.ReadAsync())
                    {
                        olist.Add(MapearFactura(dr));
                    }
                }
                return olist;
            }
        }

        public async Task<Factura?> ObtenerFacturaAsync(int idFactura)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();

            using var cmd = new SqlCommand("SP_OBTENER_FACTURA", con);
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@ID", idFactura));

            using var dr = await cmd.ExecuteReaderAsync();
            if (!await dr.ReadAsync())
                return null;

            return MapearFactura(dr);
        }

        public async Task<Factura> EmitirFacturaAsync(int idCita, string? metodoPago)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();

            using var cmd = new SqlCommand("SP_EMITIR_FACTURA", con);
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@ID_CITA", idCita));
            cmd.Parameters.Add(new SqlParameter("@METODO_PAGO", (object?)metodoPago ?? DBNull.Value));

            using var dr = await cmd.ExecuteReaderAsync();
            if (!await dr.ReadAsync())
                throw new InvalidOperationException("No se pudo emitir la factura.");

            return MapearFactura(dr);
        }

        private static Factura MapearFactura(SqlDataReader dr)
        {
            return new Factura
            {
                ID_FACTURA = Convert.ToInt32(dr["ID_FACTURA"]),
                ID_CITA = Convert.ToInt32(dr["ID_CITA"]),
                ID_CLIENTE = Convert.ToInt32(dr["ID_CLIENTE"]),
                ID_SUCURSAL = Convert.ToInt32(dr["ID_SUCURSAL"]),
                ID_PACIENTE = Convert.ToInt32(dr["ID_PACIENTE"]),
                NUMERO_FACTURA = dr["NUMERO_FACTURA"] == DBNull.Value ? null : dr["NUMERO_FACTURA"].ToString(),
                TICKET_IMPRESO = Convert.ToBoolean(dr["TICKET_IMPRESO"]),
                FECHA_EMISION = Convert.ToDateTime(dr["FECHA_EMISION"]),
                SUBTOTAL = Convert.ToDecimal(dr["SUBTOTAL"]),
                IMPUESTOS = Convert.ToDecimal(dr["IMPUESTOS"]),
                TOTAL_PAGAR = Convert.ToDecimal(dr["TOTAL_PAGAR"]),
                METODO_PAGO = dr["METODO_PAGO"] == DBNull.Value ? null : dr["METODO_PAGO"].ToString(),
                ESTADO_FACTURA = dr["ESTADO_FACTURA"].ToString(),
                NOMBRE_CLIENTE = dr["NOMBRE_CLIENTE"].ToString(),
                NOMBRE_SUCURSAL = dr["NOMBRE_SUCURSAL"].ToString(),
                NOMBRE_PACIENTE = dr["NOMBRE_PACIENTE"].ToString(),
                ESPECIE = dr["ESPECIE"] == DBNull.Value ? null : dr["ESPECIE"].ToString(),
                RAZA = dr["RAZA"] == DBNull.Value ? null : dr["RAZA"].ToString(),
                NOMBRE_VETERINARIO = dr["NOMBRE_VETERINARIO"].ToString(),
                FECHA_HORA_CITA = Convert.ToDateTime(dr["FECHA_HORA_CITA"])
            };
        }
    }
}
