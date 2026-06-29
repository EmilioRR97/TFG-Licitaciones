import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { Layout } from '@/components/common/Layout';
import { FormularioUsuario } from '@/components/admin/FormularioUsuario';
import type { Usuario } from '@/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const VERDE = '#2eb87c';

export const GestionUsuarios = () => {
  const queryClient = useQueryClient();
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [usuarioEditar, setUsuarioEditar] = useState<Usuario | null>(null);
  const [confirmEliminar, setConfirmEliminar] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['usuarios'],
    queryFn: () => api.get<{ usuarios: Usuario[] }>('/usuarios').then(r => r.data.usuarios),
  });

  const eliminar = useMutation({
    mutationFn: (id: number) => api.delete(`/usuarios/${id}`).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      setConfirmEliminar(null);
    },
  });

  const abrirEditar = (u: Usuario) => {
    setUsuarioEditar(u);
    setMostrarFormulario(true);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setUsuarioEditar(null);
  };

  const usuariosFiltrados = data?.filter(u =>
    !busqueda ||
    u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.email.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.concesionario?.nombre.toLowerCase().includes(busqueda.toLowerCase())
  ) ?? [];

  const totalAdmins   = data?.filter(u => u.rol === 'admin').length ?? 0;
  const totalClientes = data?.filter(u => u.rol === 'cliente').length ?? 0;
  const totalInactivos = data?.filter(u => !u.activo).length ?? 0;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Cabecera */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Gestión de usuarios</h1>
            <p className="text-gray-500 mt-1">Administra los accesos a la plataforma</p>
          </div>
          <button
            onClick={() => { setUsuarioEditar(null); setMostrarFormulario(true); }}
            className="text-white font-semibold px-5 py-2.5 rounded-full text-sm transition"
            style={{ backgroundColor: VERDE }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#259e6a')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
          >
            + Nuevo usuario
          </button>
        </div>

        {/* Tarjetas resumen */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { etiqueta: 'Administradores', valor: totalAdmins,   color: '#1a5c35' },
            { etiqueta: 'Usuarios',        valor: totalClientes, color: VERDE },
            { etiqueta: 'Inactivos',       valor: totalInactivos, color: '#ef4444' },
          ].map(({ etiqueta, valor, color }) => (
            <div key={etiqueta} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm"
              style={{ borderTopWidth: '3px', borderTopColor: color }}>
              <p className="text-3xl font-bold" style={{ color }}>{valor}</p>
              <p className="text-xs text-gray-500 mt-1">{etiqueta}</p>
            </div>
          ))}
        </div>

        {/* Buscador */}
        <input
          type="text"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, email o concesionario..."
          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
        />

        {/* Tabla */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
          {isLoading ? (
            <p className="text-center py-12 text-gray-400">Cargando...</p>
          ) : usuariosFiltrados.length === 0 ? (
            <p className="text-center py-12 text-gray-400">No se encontraron usuarios.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100" style={{ backgroundColor: '#f0fdf4' }}>
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Usuario</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Rol</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Concesionario</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Último acceso</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Estado</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {usuariosFiltrados.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-800">{u.nombre}</p>
                      <p className="text-xs text-gray-400">{u.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        u.rol === 'admin'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {u.rol === 'admin' ? 'Administrador' : 'Cliente'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {u.concesionario ? (
                        <div className="flex flex-col gap-0.5">
                          <span className={u.concesionario.activo ? 'text-gray-500' : 'text-gray-500'}>
                            {u.concesionario.nombre}
                          </span>
                          {!u.concesionario.activo && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 w-fit">
                              ⚠ Concesionario inactivo
                            </span>
                          )}
                        </div>
                      ) : '—'}
                    </td>
                    <td className="px-6 py-4 text-gray-400 text-xs">
                      {u.ultimoAcceso
                        ? format(new Date(u.ultimoAcceso), 'dd/MM/yyyy HH:mm', { locale: es })
                        : 'Nunca'}
                    </td>
                    <td className="px-6 py-4">
                      {u.activo && u.concesionario && !u.concesionario.activo ? (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-100 text-orange-700">
                          Restringido
                        </span>
                      ) : (
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          u.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => abrirEditar(u)}
                          className="text-xs font-medium hover:underline"
                          style={{ color: VERDE }}
                        >
                          Editar
                        </button>
                        {confirmEliminar === u.id ? (
                          <span className="flex gap-1">
                            <button
                              onClick={() => eliminar.mutate(u.id)}
                              className="text-red-600 text-xs font-medium hover:underline"
                            >
                              Confirmar
                            </button>
                            <span className="text-gray-300">·</span>
                            <button
                              onClick={() => setConfirmEliminar(null)}
                              className="text-gray-400 text-xs hover:underline"
                            >
                              Cancelar
                            </button>
                          </span>
                        ) : (
                          <button
                            onClick={() => setConfirmEliminar(u.id)}
                            className="text-xs text-red-400 hover:text-red-600 hover:underline"
                          >
                            Eliminar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {mostrarFormulario && (
        <FormularioUsuario usuario={usuarioEditar} onCerrar={cerrarFormulario} />
      )}
    </Layout>
  );
};
