import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Layout } from '@/components/common/Layout';
import { BadgeEstado } from '@/components/common/BadgeEstado';
import { licitacionesService } from '@/services/licitaciones.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { EstadoLicitacion } from '@/types';

const ESTADOS: { valor: EstadoLicitacion | ''; etiqueta: string }[] = [
  { valor: '',            etiqueta: 'Todos los estados' },
  { valor: 'disponible',  etiqueta: 'Disponible' },
  { valor: 'solicitada',  etiqueta: 'Solicitada' },
  { valor: 'en_proceso',  etiqueta: 'En proceso' },
  { valor: 'presentada',  etiqueta: 'Presentada' },
  { valor: 'ganada',    etiqueta: 'Ganada' },
  { valor: 'rechazada',   etiqueta: 'Rechazada' },
];

export const ListaLicitacionesCliente = () => {
  const [searchParams] = useSearchParams();
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState<EstadoLicitacion | ''>((searchParams.get('estado') as EstadoLicitacion) || '');
  const [pagina, setPagina] = useState(1);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['licitaciones', estado, busqueda, pagina],
    queryFn: () => licitacionesService.listar({
      estado: estado || undefined,
      busqueda: busqueda || undefined,
      pagina,
      limite: 10,
    }),
    placeholderData: keepPreviousData,
  });

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Licitaciones</h1>

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={busqueda}
            onChange={e => { setBusqueda(e.target.value); setPagina(1); }}
            placeholder="Buscar por título o referencia..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={estado}
            onChange={e => { setEstado(e.target.value as EstadoLicitacion | ''); setPagina(1); }}
            className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {ESTADOS.map(e => <option key={e.valor} value={e.valor}>{e.etiqueta}</option>)}
          </select>
        </div>

        {/* Tabla */}
        <div className={`bg-white rounded-xl border overflow-hidden transition-opacity ${isFetching && !isLoading ? 'opacity-60' : ''}`}>
          {isLoading ? (
            <p className="text-center py-12 text-gray-400">Cargando licitaciones...</p>
          ) : data?.datos.length === 0 ? (
            <p className="text-center py-12 text-gray-400">No se encontraron licitaciones.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-600">Referencia</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-600">Título</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-600">Estado</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-600">Fecha límite</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-600">Presupuesto</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.datos.map(lic => (
                  <tr key={lic.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-mono text-xs text-gray-500">{lic.referencia}</td>
                    <td className="px-6 py-4">
                      <Link to={`/cliente/licitaciones/${lic.id}`} className="text-blue-700 hover:underline font-medium">
                        {lic.titulo}
                      </Link>
                    </td>
                    <td className="px-6 py-4"><BadgeEstado estado={lic.estado} /></td>
                    <td className="px-6 py-4 text-gray-600">
                      {format(new Date(lic.fechaLimite), 'dd/MM/yyyy', { locale: es })}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {lic.presupuestoBase
                        ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(lic.presupuestoBase)
                        : '—'}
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
    </Layout>
  );
};
