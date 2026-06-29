export type RolUsuario = 'cliente' | 'admin';

export type EstadoLicitacion = 'disponible' | 'solicitada' | 'en_proceso' | 'presentada' | 'ganada' | 'rechazada';

export type EstadoSolicitud = 'pendiente' | 'en_estudio' | 'viable' | 'no_viable';

export type TipoDocumento = 'pliego_condiciones' | 'oferta_tecnica' | 'oferta_economica' | 'documentacion_administrativa' | 'otro';

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: RolUsuario;
  activo: boolean;
  concesionario?: { id: number; nombre: string; activo: boolean };
  ultimoAcceso?: string;
  creadoEn: string;
}

export interface Concesionario {
  id: number;
  nombre: string;
  cif: string;
  direccion?: string;
  ciudad?: string;
  provincia?: string;
  codigoPostal?: string;
  telefono?: string;
  email?: string;
  activo: boolean;
  _count?: { licitaciones: number; usuarios: number };
}

export interface VehiculoLicitacion {
  id: number;
  marca: string;
  modelo: string;
  version?: string;
  cantidad: number;
  precioUnitario?: number;
}

export interface Licitacion {
  id: number;
  referencia: string;
  titulo: string;
  descripcion?: string;
  estado: EstadoLicitacion;
  presupuestoBase?: number;
  fechaPublicacion?: string;
  fechaLimite: string;
  observaciones?: string;
  concesionario: { id: number; nombre: string };
  vehiculos?: VehiculoLicitacion[];
  solicitudes?: SolicitudParticipacion[];
  documentos?: Documento[];
  _count?: { solicitudes: number; documentos: number };
  creadoEn: string;
}

export interface SolicitudParticipacion {
  id: number;
  estado: EstadoSolicitud;
  comentario?: string;
  respuesta?: string;
  usuario?: { id: number; nombre: string; email: string };
  creadoEn: string;
  actualizadoEn: string;
}

export interface Documento {
  id: number;
  nombre: string;
  tipo: TipoDocumento;
  tamanoBytes?: number;
  mimeType?: string;
  creadoEn: string;
  subioPor?: { id: number; nombre: string; rol: string } | null;
}

export interface RespuestaPaginada<T> {
  datos: T[];
  total: number;
  pagina: number;
  limite: number;
  totalPaginas: number;
}

export interface FiltrosLicitacion {
  estado?: EstadoLicitacion;
  busqueda?: string;
  pagina?: number;
  limite?: number;
}

export interface SesionUsuario {
  token: string;
  usuario: Pick<Usuario, 'id' | 'nombre' | 'email' | 'rol'>;
}
