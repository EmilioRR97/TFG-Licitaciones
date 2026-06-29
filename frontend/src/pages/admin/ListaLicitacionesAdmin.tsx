import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { useLocation, useSearchParams, Link } from 'react-router-dom';
import { Layout } from '@/components/common/Layout';
import { BadgeEstado } from '@/components/common/BadgeEstado';
import { FormularioLicitacion } from '@/components/admin/FormularioLicitacion';
import { licitacionesService } from '@/services/licitaciones.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { EstadoLicitacion, Licitacion } from '@/types';

const VERDE = '#2eb87c';

const ESTADOS: { valor: EstadoLicitacion | ''; etiqueta: string }[] = [
  { valor: '',            etiqueta: 'Todos' },
  { valor: 'disponible',  etiqueta: 'Disponible' },
  { valor: 'solicitada',  etiqueta: 'Solicitada' },
  { valor: 'en_proceso',  etiqueta: 'En proceso' },
  { valor: 'presentada',  etiqueta: 'Presentada' },
  { valor: 'ganada',    etiqueta: 'Ganada' },
  { valor: 'rechazada',   etiqueta: 'Rechazada' },
];

export const ListaLicitacionesAdmin = () => {
  const [searchParams] = useSearchParams();
  const [busqueda, setBusqueda]             = useState('');
  const [estado, setEstado]                 = useState<EstadoLicitacion | ''>((searchParams.get('estado') as EstadoLicitacion) || '');
  const [pagina, setPagina]                 = useState(1);
  const [confirmEliminar, setConfirmEliminar] = useState<number | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [licitacionEditar, setLicitacionEditar]   = useState<Licitacion | null>(null);
  const queryClient = useQueryClient();
  const location = useLocation();

  // Si venimos del dashboard con abrirFormulario=true, abrimos el modal directamente
  useEffect(() => {
    if ((location.state as { abrirFormulario?: boolean })?.abrirFormulario) {
      setLicitacionEditar(null);
      setMostrarFormulario(true);
      // Limpiamos el state para que no se reabra al navegar
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['licitaciones-admin', estado, busqueda, pagina],
    queryFn: () => licitacionesService.listar({
      estado: estado || undefined,
      busqueda: busqueda || undefined,
      pagina,
      limite: 15,
    }),
    placeholderData: keepPreviousData,
  });

  const eliminar = useMutation({
    mutationFn: (id: number) => licitacionesService.eliminar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licitaciones-admin'] });
      setConfirmEliminar(null);
    },
    onError: () => {
      alert('No se pudo eliminar la licitación. Inténtalo de nuevo.');
      setConfirmEliminar(null);
    },
  });

  const abrirEditar = (lic: Licitacion) => {
    setLicitacionEditar(lic);
    setMostrarFormulario(true);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setLicitacionEditar(null);
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Cabecera */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Gestión de licitaciones</h1>
          <button
            onClick={() => { setLicitacionEditar(null); setMostrarFormulario(true); }}
            className="text-white font-semibold px-5 py-2.5 rounded-full text-sm transition"
            style={{ backgroundColor: VERDE }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#259e6a')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
          >
            + Nueva licitación
          </button>
        </div>

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={busqueda}
            onChange={e => { setBusqueda(e.target.value); setPagina(1); }}
            placeholder="Buscar por título, referencia..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
          />
          <select
            value={estado}
            onChange={e => { setEstado(e.target.value as EstadoLicitacion | ''); setPagina(1); }}
            className="border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
          >
            {ESTADOS.map(e => <option key={e.valor} value={e.valor}>{e.etiqueta}</option>)}
          </select>
        </div>

        {/* Tabla */}
        <div className={`bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm transition-opacity ${isFetching && !isLoading ? 'opacity-60' : ''}`}>
          {isLoading ? (
            <p className="text-center py-12 text-gray-400">Cargando...</p>
          ) : data?.datos.length === 0 ? (
            <p className="text-center py-12 text-gray-400">No se encontraron licitaciones.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100" style={{ backgroundColor: '#f0fdf4' }}>
                <tr>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Referencia</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Título</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Concesionario</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Estado</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Fecha límite</th>
                  <th className="text-center px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Solicitudes</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data?.datos.map(lic => (
                  <tr key={lic.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3 font-mono text-xs text-gray-400">{lic.referencia}</td>
                    <td className="px-5 py-3 max-w-xs truncate">
                      <Link
                        to={`/admin/licitaciones/${lic.id}`}
                        className="font-medium hover:underline"
                        style={{ color: '#1a1a1a' }}
                        onMouseEnter={e => (e.currentTarget.style.color = '#2eb87c')}
                        onMouseLeave={e => (e.currentTarget.style.color = '#1a1a1a')}
                      >
                        {lic.titulo}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs">{lic.concesionario.nombre}</td>
                    <td className="px-5 py-3"><BadgeEstado estado={lic.estado} /></td>
                    <td className="px-5 py-3 text-gray-500 text-xs">
                      {format(new Date(lic.fechaLimite), 'dd/MM/yyyy', { locale: es })}
                    </td>
                    <td className="px-5 py-3 text-center text-gray-500">{lic._count?.solicitudes ?? 0}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => abrirEditar(lic)}
                          className="text-xs font-medium hover:underline"
                          style={{ color: VERDE }}
                        >
                          Editar
                        </button>
                        {confirmEliminar === lic.id ? (
                          <span className="flex gap-1">
                            <button
                              onClick={() => eliminar.mutate(lic.id)}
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
                            onClick={() => setConfirmEliminar(lic.id)}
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

        {/* Paginación */}
        {data && data.totalPaginas > 1 && (
          <div className="flex justify-center gap-2">
            <button
              disabled={pagina === 1}
              onClick={() => setPagina(p => p - 1)}
              className="px-4 py-2 border rounded-lg text-sm disabled:opacity-40 hover:bg-gray-100"
            >
              Anterior
            </button>
            <span className="px-4 py-2 text-sm text-gray-600">
              Página {pagina} de {data.totalPaginas}
            </span>
            <button
              disabled={pagina === data.totalPaginas}
              onClick={() => setPagina(p => p + 1)}
              className="px-4 py-2 border rounded-lg text-sm disabled:opacity-40 hover:bg-gray-100"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>

      {/* Modal formulario */}
      {mostrarFormulario && (
        <FormularioLicitacion
          licitacion={licitacionEditar}
          onCerrar={cerrarFormulario}
        />
      )}
    </Layout>
  );
};
