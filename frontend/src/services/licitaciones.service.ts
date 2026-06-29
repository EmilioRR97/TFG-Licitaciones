import api from './api';
import type { RespuestaPaginada, FiltrosLicitacion, Licitacion } from '@/types';

export const licitacionesService = {
  listar: (filtros?: FiltrosLicitacion) =>
    api.get<RespuestaPaginada<Licitacion>>('/licitaciones', { params: filtros }).then(r => r.data),

  obtener: (id: number) =>
    api.get<{ licitacion: Licitacion }>(`/licitaciones/${id}`).then(r => r.data.licitacion),

  eliminar: (id: number) =>
    api.delete(`/licitaciones/${id}`).then(r => r.data),

  solicitarParticipacion: (id: number, comentario?: string) =>
    api.post(`/licitaciones/${id}/solicitar`, { comentario }).then(r => r.data),
};
