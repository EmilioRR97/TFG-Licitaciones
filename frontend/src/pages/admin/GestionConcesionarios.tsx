import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { Layout } from '@/components/common/Layout';
import { FormularioConcesionario } from '@/components/admin/FormularioConcesionario';
import type { Concesionario } from '@/types';

const VERDE = '#2eb87c';

export const GestionConcesionarios = () => {
  const queryClient = useQueryClient();
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [concesionarioEditar, setConcesionarioEditar] = useState<Concesionario | null>(null);
  const [confirmEliminar, setConfirmEliminar] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['concesionarios'],
    queryFn: () => api.get<{ concesionarios: Concesionario[] }>('/concesionarios').then(r => r.data.concesionarios),
  });

  const eliminar = useMutation({
    mutationFn: (id: number) => api.delete(`/concesionarios/${id}`).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['concesionarios'] });
      setConfirmEliminar(null);
    },
  });

  const abrirEditar = (c: Concesionario) => {
    setConcesionarioEditar(c);
    setMostrarFormulario(true);
  };

  const cerrar = () => {
    setMostrarFormulario(false);
    setConcesionarioEditar(null);
  };

  const filtrados = data?.filter(c =>
    !busqueda ||
    c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.cif.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.ciudad?.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.provincia?.toLowerCase().includes(busqueda.toLowerCase())
  ) ?? [];

  const totalConcesionarios = data?.length ?? 0;
  const totalClientes       = data?.reduce((sum, c) => sum + (c._count?.usuarios ?? 0), 0) ?? 0;
  const totalInactivos      = data?.filter(c => !c.activo).length ?? 0;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Cabecera */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Concesionarios</h1>
            <p className="text-gray-500 mt-1">Gestiona los concesionarios clientes de Licicar</p>
          </div>
          <button
            onClick={() => { setConcesionarioEditar(null); setMostrarFormulario(true); }}
            className="text-white font-semibold px-5 py-2.5 rounded-full text-sm transition"
            style={{ backgroundColor: VERDE }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#259e6a')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
          >
            + Nuevo concesionario
          </button>
        </div>

        {/* Tarjetas resumen */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { etiqueta: 'Concesionarios', valor: totalConcesionarios, color: '#1a5c35' },
            { etiqueta: 'Usuarios',       valor: totalClientes,       color: VERDE },
            { etiqueta: 'Inactivos',      valor: totalInactivos,      color: '#ef4444' },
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
          placeholder="Buscar por nombre, CIF, ciudad o provincia..."
          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
        />

        {/* Tabla */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
          {isLoading ? (
            <p className="text-center py-12 text-gray-400">Cargando...</p>
          ) : filtrados.length === 0 ? (
            <p className="text-center py-12 text-gray-400">No se encontraron concesionarios.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100" style={{ backgroundColor: '#f0fdf4' }}>
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Nombre</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">CIF</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Ciudad</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Teléfono</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Licitaciones</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Estado</th>
                  <th className="px-6 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtrados.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-800">{c.nombre}</p>
                      {c.email && <p className="text-xs text-gray-400">{c.email}</p>}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-gray-500">{c.cif}</td>
                    <td className="px-6 py-4 text-gray-500 text-sm">
                      {[c.ciudad, c.provincia].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-sm">{c.telefono ?? '—'}</td>
                    <td className="px-6 py-4 text-center text-gray-600">{c._count?.licitaciones ?? 0}</td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        c.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {c.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => abrirEditar(c)}
                          className="text-xs font-medium hover:underline"
                          style={{ color: VERDE }}
                        >
                          Editar
                        </button>
                        {confirmEliminar === c.id ? (
                          <span className="flex gap-1">
                            <button
                              onClick={() => eliminar.mutate(c.id)}
                              className="text-xs text-red-600 font-medium hover:underline"
                            >
                              Confirmar
                            </button>
                            <span className="text-gray-300">·</span>
                            <button
                              onClick={() => setConfirmEliminar(null)}
                              className="text-xs text-gray-400 hover:underline"
                            >
                              Cancelar
                            </button>
                          </span>
                        ) : (
                          <button
                            onClick={() => setConfirmEliminar(c.id)}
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
        <FormularioConcesionario concesionario={concesionarioEditar} onCerrar={cerrar} />
      )}
    </Layout>
  );
};
