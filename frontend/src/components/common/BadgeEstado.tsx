import type { EstadoLicitacion, EstadoSolicitud } from '@/types';

const coloresLicitacion: Record<EstadoLicitacion, string> = {
  disponible:  'bg-emerald-100 text-emerald-700 border border-emerald-200',
  solicitada:  'bg-blue-100 text-blue-700 border border-blue-200',
  en_proceso:  'bg-amber-100 text-amber-700 border border-amber-200',
  presentada:  'bg-purple-100 text-purple-700 border border-purple-200',
  ganada:    'bg-green-100 text-green-800 border border-green-200',
  rechazada:   'bg-red-100 text-red-700 border border-red-200',
};

const coloresSolicitud: Record<EstadoSolicitud, string> = {
  pendiente:   'bg-gray-100 text-gray-600 border border-gray-200',
  en_estudio:  'bg-amber-100 text-amber-700 border border-amber-200',
  viable:      'bg-emerald-100 text-emerald-700 border border-emerald-200',
  no_viable:   'bg-red-100 text-red-700 border border-red-200',
};

const etiquetas: Record<string, string> = {
  disponible: 'Disponible',
  solicitada: 'Solicitada',
  en_proceso: 'En proceso',
  presentada: 'Presentada',
  ganada:   'Ganada',
  rechazada:  'Rechazada',
  pendiente:  'Pendiente',
  en_estudio: 'En estudio',
  viable:     'Viable',
  no_viable:  'No viable',
};

interface Props {
  estado: EstadoLicitacion | EstadoSolicitud;
  tipo?: 'licitacion' | 'solicitud';
}

export const BadgeEstado = ({ estado, tipo = 'licitacion' }: Props) => {
  const colores = tipo === 'licitacion'
    ? coloresLicitacion[estado as EstadoLicitacion]
    : coloresSolicitud[estado as EstadoSolicitud];

  return (
    <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${colores}`}>
      {etiquetas[estado] ?? estado}
    </span>
  );
};
