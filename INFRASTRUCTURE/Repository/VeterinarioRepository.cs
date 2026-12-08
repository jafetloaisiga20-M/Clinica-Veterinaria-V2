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
    public class VeterinarioRepository : IVeterinarioRepository
    {
        private readonly DBconnecctionFactory _conncetionFactory;

        public VeterinarioRepository(DBconnecctionFactory conncetionFactory)
        {
            _conncetionFactory = conncetionFactory;
        }

        //listar
        public async Task<IEnumerable<Veterinario>> ListarVeterinariosAsync()
        {
            var olist = new List<Veterinario>();
            using var con = _conncetionFactory.CreateConnection();
            await con.OpenAsync();

            using (SqlCommand cmd = new SqlCommand("SP_LISTAR_VETERINARIO", con))
            {
                cmd.CommandType = CommandType.StoredProcedure;
                using (SqlDataReader dr = await cmd.ExecuteReaderAsync())
                {
                    while (await dr.ReadAsync())
                    {
                        olist.Add(MapearVeterinario(dr));
                    }
                }
                return olist;
            }
        }

        public async Task<Veterinario?> ObtenerPorUsuarioAsync(int idUsuario)
        {
            using var con = _conncetionFactory.CreateConnection();
            await con.OpenAsync();

            using var cmd = new SqlCommand("SP_OBTENER_VETERINARIO_POR_USUARIO", con);
            cmd.CommandType = CommandType.StoredProcedure;
            cmd.Parameters.Add(new SqlParameter("@ID_USUARIO", idUsuario));

            using var dr = await cmd.ExecuteReaderAsync();
            if (!await dr.ReadAsync())
                return null;

            return MapearVeterinario(dr);
        }

        //Insertar
        public Task NuevoVeterinario(Veterinario oVeterinario)
        {
            throw new NotImplementedException();
        }

        //editar
        public async Task EditarVeterinario(Veterinario oVeterinario)
        {
            using var con = _conncetionFactory.CreateConnection();
            await con.OpenAsync();

            using (SqlCommand cmd = new SqlCommand("SP_EDITAR_VETERINARIO", con))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.Add(new SqlParameter("@ID", oVeterinario.ID_VETERINARIO));
                cmd.Parameters.Add(new SqlParameter("@NOMBRE_COMPLETO", oVeterinario.NOMBRE_COMPLETO));
                cmd.Parameters.Add(new SqlParameter("@AREA", (object?)oVeterinario.AREA ?? DBNull.Value));
                cmd.Parameters.Add(new SqlParameter("@ESPECIALIDAD", oVeterinario.ESPECIALIDAD));
                cmd.Parameters.Add(new SqlParameter("@CV_DESCRIPCION", oVeterinario.CV_DESCRIPCION));
                cmd.Parameters.Add(new SqlParameter("@FOTO_URL", oVeterinario.FOTO_URL));
                cmd.Parameters.Add(new SqlParameter("@TELEFONO", oVeterinario.TELEFONO));

                await cmd.ExecuteNonQueryAsync();
            }
        }

        //ELiminar
        public async Task EliminarVeterinario(int id)
        {
            using var con = _conncetionFactory.CreateConnection();
            await con.OpenAsync();

            using (SqlCommand cmd = new SqlCommand("SP_ELIMINAR_VETERINARIO", con))
            {
                cmd.CommandType = CommandType.StoredProcedure;

                cmd.Parameters.Add(new SqlParameter("@ID", id));

                await cmd.ExecuteNonQueryAsync();
            }
        }

        private static Veterinario MapearVeterinario(SqlDataReader dr)
        {
            return new Veterinario
            {
                ID_VETERINARIO = Convert.ToInt32(dr["ID_VETERINARIO"]),
                ID_SUCURSAL = Convert.ToInt32(dr["ID_SUCURSAL"]),
                ID_USUARIO = dr["ID_USUARIO"] == DBNull.Value ? null : Convert.ToInt32(dr["ID_USUARIO"]),
                NOMBRE_COMPLETO = dr["NOMBRE_COMPLETO"].ToString(),
                AREA = dr["AREA"] == DBNull.Value ? null : dr["AREA"].ToString(),
                ESPECIALIDAD = dr["ESPECIALIDAD"] == DBNull.Value ? null : dr["ESPECIALIDAD"].ToString(),
                CV_DESCRIPCION = dr["CV_DESCRIPCION"] == DBNull.Value ? null : dr["CV_DESCRIPCION"].ToString(),
                FOTO_URL = dr["FOTO_URL"] == DBNull.Value ? null : dr["FOTO_URL"].ToString(),
                TELEFONO = dr["TELEFONO"] == DBNull.Value ? null : dr["TELEFONO"].ToString(),
                ESTADO = dr["ESTADO"].ToString(),
                NOMBRE_SUCURSAL = dr["NOMBRE_SUCURSAL"] == DBNull.Value ? null : dr["NOMBRE_SUCURSAL"].ToString()
            };
        }
    }
}
