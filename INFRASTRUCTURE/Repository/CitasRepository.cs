using System;
using System.Collections.Generic;
using System.Text;
using APLICATION.Interfaces;
using DOMAIN.Entities;
using INFRASTRUCTURE.DataBase;
using Microsoft.Data.SqlClient;
using System.Data;

namespace INFRASTRUCTURE.Repository
{
    public class CitasRepository : ICitasRepository
    {

        /// <summary>
        /// Repositorio: Implementación concreta de las interfaces de acceso a datos definidas en la capa de Aplicación o Dominio. 
        /// Aquí reside el código directo de ADO.NET (consultas SQL, ejecución de procedimientos almacenados y mapeo de SqlDataReader a Entidades).
        /// </summary>

        private DBconnecctionFactory _dBconnecttionFactory;

        public CitasRepository(DBconnecctionFactory dbconnecttionFactory)
        {
            _dBconnecttionFactory = dbconnecttionFactory;
        }

        public async Task<IEnumerable<Citas>> ListarCitasAsync(int? idSucursal = null, int? idVeterinario = null)
        {
            var olist = new List<Citas>();
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();

            using (SqlCommand cmd = new SqlCommand("SP_LISTAR_CITAS", con))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                cmd.Parameters.Add(new SqlParameter("@ID_VETERINARIO", (object?)idVeterinario ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@ID_SUCURSAL", (object?)idSucursal ?? DBNull.Value));

                using (SqlDataReader dr = await cmd.ExecuteReaderAsync())
                {
                    while (await dr.ReadAsync())
                    {
                        olist.Add(MapearCita(dr));
                    }
                }
                return olist;
            }
        }

        public async Task<Citas?> ObtenerCitaAsync(int idCita)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();

            using var cmd = new SqlCommand("SP_OBTENER_CITA", con);
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@ID", idCita));

            using var dr = await cmd.ExecuteReaderAsync();
            if (!await dr.ReadAsync())
                return null;

            return MapearCita(dr);
        }

        public async Task<bool> ExisteChoqueHorarioAsync(int idVeterinario, DateTime fechaHora, int? excluirIdCita = null)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();
            using (SqlCommand cmd = new SqlCommand(
                "SELECT COUNT(*) FROM dbo.CITA " +
                "WHERE ID_VETERINARIO = @ID_VETERINARIO " +
                "AND ESTADO_CITA <> N'Cancelada' " +
                "AND FECHA_HORA > DATEADD(MINUTE, -30, @FECHA_HORA) " +
                "AND FECHA_HORA < DATEADD(MINUTE, 30, @FECHA_HORA) " +
                "AND (@EXCLUIR IS NULL OR ID_CITAS <> @EXCLUIR)", con))
            {
                cmd.Parameters.Add(new SqlParameter("@ID_VETERINARIO", idVeterinario));
                cmd.Parameters.Add(new SqlParameter("@FECHA_HORA", fechaHora));
                cmd.Parameters.Add(new SqlParameter("@EXCLUIR", (object?)excluirIdCita ?? DBNull.Value));
                var result = await cmd.ExecuteScalarAsync();
                return Convert.ToInt32(result) > 0;
            }
        }

        public async Task<int?> ObtenerSucursalVeterinarioAsync(int idVeterinario)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();
            using var cmd = new SqlCommand(
                "SELECT ID_SUCURSAL FROM dbo.VETERINARIO WHERE ID_VETERINARIO = @ID_VETERINARIO", con);
            cmd.Parameters.Add(new SqlParameter("@ID_VETERINARIO", idVeterinario));
            var result = await cmd.ExecuteScalarAsync();
            return result == null || result == DBNull.Value ? null : Convert.ToInt32(result);
        }

        public async Task<bool> ExisteServicioActivoAsync(int idServicio)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();
            using var cmd = new SqlCommand(
                "SELECT COUNT(*) FROM dbo.SERVICIO WHERE ID_SERVICIO = @ID_SERVICIO AND ESTADO = N'Activo'", con);
            cmd.Parameters.Add(new SqlParameter("@ID_SERVICIO", idServicio));
            var result = await cmd.ExecuteScalarAsync();
            return Convert.ToInt32(result) > 0;
        }

        public async Task<bool> ExisteCitaAsync(int idCita)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();
            using var cmd = new SqlCommand(
                "SELECT COUNT(*) FROM dbo.CITA WHERE ID_CITAS = @ID_CITAS", con);
            cmd.Parameters.Add(new SqlParameter("@ID_CITAS", idCita));
            var result = await cmd.ExecuteScalarAsync();
            return Convert.ToInt32(result) > 0;
        }

        public async Task<int> NuevaCita(Citas oCitas)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();

                using (SqlCommand cmd = new SqlCommand("SP_NUEVA_CITA", con))
                {
                    cmd.CommandType = CommandType.StoredProcedure;

                    cmd.Parameters.Add(new SqlParameter("@ID_PACIENTE", oCitas.ID_PACIENTE));
                    cmd.Parameters.Add(new SqlParameter("@ID_SUCURSAL",oCitas.ID_SUCURSAL));
                    cmd.Parameters.Add(new SqlParameter("@ID_VETERINARIO", oCitas.ID_VETERINARIO));
                    cmd.Parameters.Add(new SqlParameter("@ID_SERVICIO", oCitas.ID_SERVICIO));
                    cmd.Parameters.Add(new SqlParameter("@FECHA_HORA", oCitas.FECHA_HORA));
                    cmd.Parameters.Add(new SqlParameter("@ORIGEN_CONTACTO", (object?)oCitas.ORIGEN_CONTACTO ?? DBNull.Value));

                    var result = await cmd.ExecuteScalarAsync();
                    return result == null || result == DBNull.Value ? 0 : Convert.ToInt32(result);
                }
        }
        public  async Task EditarCitas(Citas oCitas)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();

            using (SqlCommand cmd = new SqlCommand("SP_EDITAR_CITA", con))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.Add(new SqlParameter("@ID", oCitas.ID_CITAS));
                cmd.Parameters.Add(new SqlParameter("@ID_PACIENTE", oCitas.ID_PACIENTE));
                cmd.Parameters.Add(new SqlParameter("@ID_SUCURSAL", oCitas.ID_SUCURSAL));
                cmd.Parameters.Add(new SqlParameter("@ID_VETERINARIO", oCitas.ID_VETERINARIO));
                cmd.Parameters.Add(new SqlParameter("@ID_SERVICIO", oCitas.ID_SERVICIO));
                cmd.Parameters.Add(new SqlParameter("@FECHA_HORA", oCitas.FECHA_HORA));
                cmd.Parameters.Add(new SqlParameter("@ORIGEN_CONTACTO", (object?)oCitas.ORIGEN_CONTACTO ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@ESTADO_CITA", (object?)oCitas.ESTADO_CITA ?? DBNull.Value));

                await cmd.ExecuteNonQueryAsync();
            }
        }

        public async Task EliminarCitas(int id)
        {
            using var con = _dBconnecttionFactory.CreateConnection();
            await con.OpenAsync();

            using (SqlCommand cmd = new SqlCommand("SP_CANCELAR_CITA", con))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.Add(new SqlParameter("@ID", id));

                await cmd.ExecuteNonQueryAsync();
            }
        }

        private static Citas MapearCita(SqlDataReader dr)
        {
            return new Citas
            {
                ID_CITAS = Convert.ToInt32(dr["ID_CITAS"]),
                ID_PACIENTE = Convert.ToInt32(dr["ID_PACIENTE"]),
                ID_SUCURSAL = Convert.ToInt32(dr["ID_SUCURSAL"]),
                ID_VETERINARIO = Convert.ToInt32(dr["ID_VETERINARIO"]),
                ID_SERVICIO = Convert.ToInt32(dr["ID_SERVICIO"]),
                FECHA_HORA = Convert.ToDateTime(dr["FECHA_HORA"]),
                ORIGEN_CONTACTO = dr["ORIGEN_CONTACTO"] == DBNull.Value ? null : dr["ORIGEN_CONTACTO"].ToString(),
                ESTADO_CITA = dr["ESTADO_CITA"] == DBNull.Value ? null : dr["ESTADO_CITA"].ToString(),
                NOMBRE_MASCOTA = dr["NOMBRE_MASCOTA"].ToString(),
                ESPECIE = dr["ESPECIE"] == DBNull.Value ? null : dr["ESPECIE"].ToString(),
                RAZA = dr["RAZA"] == DBNull.Value ? null : dr["RAZA"].ToString(),
                ID_CLIENTE = Convert.ToInt32(dr["ID_CLIENTE"]),
                NOMBRE_DUENO = dr["NOMBRE_DUENO"].ToString(),
                NOMBRE_SUCURSAL = dr["NOMBRE_SUCURSAL"].ToString(),
                NOMBRE_VETERINARIO = dr["NOMBRE_VETERINARIO"].ToString(),
                NOMBRE_SERVICIO = dr["NOMBRE_SERVICIO"].ToString(),
                PRECIO_SERVICIO = Convert.ToDecimal(dr["PRECIO_SERVICIO"])
            };
        }
    }
}
