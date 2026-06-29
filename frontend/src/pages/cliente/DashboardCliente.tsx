import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/common/Layout';
import { BadgeEstado } from '@/components/common/BadgeEstado';
import { licitacionesService } from '@/services/licitaciones.service';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export const DashboardCliente = () => {
  const { usuario } = useAuth();

  const { data: disponibles } = useQuery({
    queryKey: ['licitaciones', 'disponible'],
    queryFn: () => licitacionesService.listar({ estado: 'disponible', limite: 5 }),
  });

  const { data: todas } = useQuery({
    queryKey: ['licitaciones', 'todas-cliente'],
    queryFn: () => licitacionesService.listar({ limite: 100 }),
  });

  const enProceso = todas?.datos.filter(l =>
    ['solicitada', 'en_proceso'].includes(l.estado)
  ).length ?? 0;

  const presentadas = todas?.datos.filter(l =>
    ['presentada', 'ganada'].includes(l.estado)
  ).length ?? 0;

  return (
    <Layout>
      <div className="space-y-8">
        {/* Banner bienvenida */}
        <div className="rounded-2xl p-8 text-white" style={{ backgroundColor: '#1a5c35' }}>
          <p className="text-green-300 text-sm mb-1">Bienvenido al portal</p>
          <h1 className="text-2xl font-bold">{usuario?.nombre}</h1>
          <p className="text-green-200 mt-1">{usuario?.concesionario?.nombre}</p>
        </div>

        {/* Tarjetas de resumen */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              titulo: 'Disponibles',
              valor:  disponibles?.total ?? 0,
              sub:    'Pendientes de solicitar',
              ruta:   '/cliente/licitaciones?estado=disponible',
              color:  '#2eb87c',
            },
            {
              titulo: 'En gestión',
              valor:  enProceso,
              sub:    'Tramitadas por Licicar',
              ruta:   '/cliente/licitaciones?estado=solicitada',
              color:  '#f59e0b',
            },
            {
              titulo: 'Presentadas',
              valor:  presentadas,
              sub:    'Con resultado favorable',
              ruta:   '/cliente/licitaciones?estado=presentada',
              color:  '#6366f1',
            },
            {
              titulo: 'Mis solicitudes',
              valor:  (todas?.total ?? 0),
              sub:    'Ver el estado de todas',
              ruta:   '/cliente/solicitudes',
              color:  '#1a5c35',
            },
          ].map(({ titulo, valor, sub, ruta, color }) => (
            <Link
              key={titulo}
              to={ruta}
              className="rounded-xl border p-5 bg-white hover:shadow-md transition group"
              style={{ borderTopWidth: '3px', borderTopColor: color }}
            >
              <p className="text-sm font-medium text-gray-500 group-hover:text-gray-700 transition">{titulo}</p>
              <p className="text-4xl font-bold mt-1" style={{ color }}>{valor}</p>
              <p className="text-xs text-gray-400 mt-1">{sub}</p>
            </Link>
          ))}
        </div>

        {/* Licitaciones disponibles */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Licitaciones disponibles</h2>
            <Link
              to="/cliente/licitaciones"
              className="text-sm font-medium hover:underline"
              style={{ color: '#2eb87c' }}
            >
              Ver todas →
            </Link>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 divide-y shadow-sm">
            {disponibles?.datos.length === 0 && (
              <p className="px-6 py-10 text-center text-gray-400">
                No hay licitaciones disponibles en este momento.
              </p>
            )}
            {disponibles?.datos.map(lic => (
              <Link
                key={lic.id}
                to={`/cliente/licitaciones/${lic.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-green-50 transition group"
              >
                <div>
                  <p className="font-medium text-gray-900 group-hover:text-[#2eb87c] transition">
                    {lic.titulo}
                  </p>
                  <p className="text-sm text-gray-400 mt-0.5">
                    {lic.referencia} · Plazo:{' '}
                    <span className="font-medium text-gray-600">
                      {format(new Date(lic.fechaLimite), "d 'de' MMMM yyyy", { locale: es })}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <BadgeEstado estado={lic.estado} />
                  <span className="text-gray-300 group-hover:text-[#2eb87c] transition text-lg">→</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
};
