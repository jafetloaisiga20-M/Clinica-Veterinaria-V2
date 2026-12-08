using System;
using System.Data;
using APLICATION.Interfaces;
using DOMAIN.Entities;
using INFRASTRUCTURE.DataBase;
using Microsoft.Data.SqlClient;

namespace INFRASTRUCTURE.Repository
{
    /// <summary>
    /// Reserva publica transaccional: cliente, mascota y cita se insertan
    /// en la misma conexion y transaccion. Si la cita falla (choque, fecha,
    /// sucursal, servicio) se revierte el cliente y la mascota.
    /// </summary>
    public class ReservaPublicaRepository : IReservaPublicaRepository
    {
        private readonly DBconnecctionFactory _dBconnecttionFactory;

        public ReservaPublicaRepository(DBconnecctionFactory dbconnecttionFactory)
        {
            _dBconnecttionFactory = dbconnecttionFactory;
        }

        public async Task<(int ID_CLIENTE, int ID_PACIENTE, int ID_CITAS)> CrearReservaAsync(ReservaPublica reserva)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();
            using var tx = con.BeginTransaction();

            try
            {
                var idCliente = await InsertarClienteAsync(con, tx, reserva);
                var idPaciente = await InsertarPacienteAsync(con, tx, idCliente, reserva);
                var idCita = await InsertarCitaAsync(con, tx, idPaciente, reserva);

                tx.Commit();
                return (idCliente, idPaciente, idCita);
            }
            catch
            {
                try { tx.Rollback(); } catch { /* la conexion ya pudo haberse cerrado */ }
                throw;
            }
        }

        private static async Task<int> InsertarClienteAsync(
            SqlConnection con, SqlTransaction tx, ReservaPublica reserva)
        {
            using var cmd = new SqlCommand("SP_NUEVO_CLIENTE", con, tx)
            {
                CommandType = CommandType.StoredProcedure
            };

            cmd.Parameters.Add(new SqlParameter("@NOMBRE_COMPLETO", reserva.NOMBRE_COMPLETO));
            cmd.Parameters.Add(new SqlParameter("@TELEFONO", (object?)reserva.TELEFONO ?? DBNull.Value));
            cmd.Parameters.Add(new SqlParameter("@WHATSAPP", (object?)reserva.WHATSAPP ?? DBNull.Value));
            cmd.Parameters.Add(new SqlParameter("@EMAIL", (object?)reserva.EMAIL ?? DBNull.Value));
            cmd.Parameters.Add(new SqlParameter("@DIRECCION", (object?)reserva.DIRECCION ?? DBNull.Value));

            var result = await cmd.ExecuteScalarAsync();
            return result == null || result == DBNull.Value ? 0 : Convert.ToInt32(result);
        }

        private static async Task<int> InsertarPacienteAsync(
            SqlConnection con, SqlTransaction tx, int idCliente, ReservaPublica reserva)
        {
            using var cmd = new SqlCommand("SP_NUEVO_PACIENTE", con, tx)
            {
                CommandType = CommandType.StoredProcedure
            };

            cmd.Parameters.Add(new SqlParameter("@ID_CLIENTE", idCliente));
            cmd.Parameters.Add(new SqlParameter("@NOMBRE", reserva.NOMBRE_MASCOTA));
            cmd.Parameters.Add(new SqlParameter("@ESPECIE", (object?)reserva.ESPECIE ?? DBNull.Value));
            cmd.Parameters.Add(new SqlParameter("@RAZA", (object?)reserva.RAZA ?? DBNull.Value));
            cmd.Parameters.Add(new SqlParameter("@SEXO", (object?)reserva.SEXO ?? DBNull.Value));
            cmd.Parameters.Add(new SqlParameter("@FECHA_NACIMIENTO", (object?)reserva.FECHA_NACIMIENTO ?? DBNull.Value));
            cmd.Parameters.Add(new SqlParameter("@PESO_ACTUAL", (object?)reserva.PESO_ACTUAL ?? DBNull.Value));

            var result = await cmd.ExecuteScalarAsync();
            return result == null || result == DBNull.Value ? 0 : Convert.ToInt32(result);
        }

        private static async Task<int> InsertarCitaAsync(
            SqlConnection con, SqlTransaction tx, int idPaciente, ReservaPublica reserva)
        {
            using var cmd = new SqlCommand("SP_NUEVA_CITA", con, tx)
            {
                CommandType = CommandType.StoredProcedure
            };

            cmd.Parameters.Add(new SqlParameter("@ID_PACIENTE", idPaciente));
            cmd.Parameters.Add(new SqlParameter("@ID_SUCURSAL", reserva.ID_SUCURSAL));
            cmd.Parameters.Add(new SqlParameter("@ID_VETERINARIO", reserva.ID_VETERINARIO));
            cmd.Parameters.Add(new SqlParameter("@ID_SERVICIO", reserva.ID_SERVICIO));
            cmd.Parameters.Add(new SqlParameter("@FECHA_HORA", reserva.FECHA_HORA));
            cmd.Parameters.Add(new SqlParameter("@ORIGEN_CONTACTO", (object?)reserva.ORIGEN_CONTACTO ?? DBNull.Value));

            var result = await cmd.ExecuteScalarAsync();
            return result == null || result == DBNull.Value ? 0 : Convert.ToInt32(result);
        }
    }
}
