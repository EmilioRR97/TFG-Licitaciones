import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Layout } from '@/components/common/Layout';
import { BadgeEstado } from '@/components/common/BadgeEstado';
import { SeccionDocumentos } from '@/components/common/SeccionDocumentos';
import { FormularioLicitacion } from '@/components/admin/FormularioLicitacion';
import { licitacionesService } from '@/services/licitaciones.service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const VERDE = '#2eb87c';

export const DetalleLicitacionAdmin = () => {
  const { id } = useParams<{ id: string }>();
  const [editando, setEditando] = useState(false);

  const { data: licitacion, isLoading } = useQuery({
    queryKey: ['licitacion-admin', id],
    queryFn: () => licitacionesService.obtener(Number(id)),
  });

  if (isLoading) return <Layout><p className="text-center py-20 text-gray-400">Cargando...</p></Layout>;
  if (!licitacion) return <Layout><p className="text-center py-20 text-gray-400">Licitación no encontrada.</p></Layout>;

  const fmt = (fecha: string) => format(new Date(fecha), "d 'de' MMMM yyyy", { locale: es });
  const fmtEuro = (n: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Cabecera */}
        <div>
          <Link to="/admin/licitaciones" className="text-sm hover:underline" style={{ color: VERDE }}>
            ← Volver a licitaciones
          </Link>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-gray-400 mb-1">{licitacion.referencia}</p>
              <h1 className="text-2xl font-bold text-gray-900">{licitacion.titulo}</h1>
              <p className="text-sm text-gray-500 mt-1">{licitacion.concesionario.nombre}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <BadgeEstado estado={licitacion.estado} />
              <button
                onClick={() => setEditando(true)}
                className="text-white font-semibold px-4 py-2 rounded-full text-sm transition"
                style={{ backgroundColor: VERDE }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#259e6a')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
              >
                Editar
              </button>
            </div>
          </div>
        </div>

        {/* Datos principales */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 grid grid-cols-2 gap-4 text-sm shadow-sm">
          <Dato etiqueta="Fecha límite"      valor={fmt(licitacion.fechaLimite)} />
          {licitacion.fechaPublicacion && <Dato etiqueta="Publicada el" valor={fmt(licitacion.fechaPublicacion)} />}
          {licitacion.presupuestoBase  && <Dato etiqueta="Presupuesto base" valor={fmtEuro(licitacion.presupuestoBase)} />}
          <Dato etiqueta="Solicitudes" valor={`${licitacion._count?.solicitudes ?? 0} recibidas`} />
        </div>

        {/* Descripción */}
        {licitacion.descripcion && (
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-2">Descripción</h2>
            <p className="text-sm text-gray-600 whitespace-pre-line">{licitacion.descripcion}</p>
          </div>
        )}

        {/* Observaciones internas */}
        {licitacion.observaciones && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="font-semibold text-amber-800 mb-2">Observaciones internas</h2>
            <p className="text-sm text-amber-700 whitespace-pre-line">{licitacion.observaciones}</p>
          </div>
        )}

        {/* Vehículos */}
        {licitacion.vehiculos && licitacion.vehiculos.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-4">Vehículos requeridos</h2>
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr className="text-left text-gray-500">
                  <th className="pb-2 pr-4">Marca / Modelo</th>
                  <th className="pb-2 pr-4">Versión</th>
                  <th className="pb-2 pr-4 text-right">Cantidad</th>
                  <th className="pb-2 text-right">P. unitario</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {licitacion.vehiculos.map(v => (
                  <tr key={v.id}>
                    <td className="py-2 pr-4 font-medium">{v.marca} {v.modelo}</td>
                    <td className="py-2 pr-4 text-gray-500">{v.version ?? '—'}</td>
                    <td className="py-2 pr-4 text-right">{v.cantidad}</td>
                    <td className="py-2 text-right">{v.precioUnitario ? fmtEuro(v.precioUnitario) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Solicitudes recibidas */}
        {licitacion.solicitudes && licitacion.solicitudes.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-semibold text-gray-800 mb-4">Solicitudes recibidas</h2>
            <div className="space-y-3">
              {licitacion.solicitudes.map(s => (
                <div key={s.id} className="flex items-center justify-between border border-gray-100 rounded-lg px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{s.usuario?.nombre}</p>
                    <p className="text-xs text-gray-400">{s.usuario?.email}</p>
                  </div>
                  <BadgeEstado estado={s.estado} tipo="solicitud" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Documentos */}
        <SeccionDocumentos licitacionId={licitacion.id} />
      </div>

      {editando && (
        <FormularioLicitacion
          licitacion={licitacion}
          onCerrar={() => setEditando(false)}
        />
      )}
    </Layout>
  );
};

const Dato = ({ etiqueta, valor }: { etiqueta: string; valor: string }) => (
  <div>
    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-0.5">{etiqueta}</p>
    <p className="text-gray-800 font-semibold">{valor}</p>
  </div>
);
