from sqlalchemy import Column, Integer, String, Boolean, Numeric, Date, DateTime, Text, ForeignKey, Enum as SAEnum, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from .database import Base


class RolUsuario(str, enum.Enum):
    cliente = "cliente"
    admin = "admin"

class EstadoLicitacion(str, enum.Enum):
    disponible = "disponible"
    solicitada = "solicitada"
    en_proceso = "en_proceso"
    presentada = "presentada"
    ganada = "ganada"
    rechazada = "rechazada"

class EstadoSolicitud(str, enum.Enum):
    pendiente = "pendiente"
    en_estudio = "en_estudio"
    viable = "viable"
    no_viable = "no_viable"

class TipoDocumento(str, enum.Enum):
    pliego_condiciones = "pliego_condiciones"
    oferta_tecnica = "oferta_tecnica"
    oferta_economica = "oferta_economica"
    documentacion_administrativa = "documentacion_administrativa"
    otro = "otro"


class Concesionario(Base):
    __tablename__ = "concesionarios"

    id             = Column(Integer, primary_key=True)
    nombre         = Column(String(200), nullable=False)
    cif            = Column(String(20), nullable=False, unique=True)
    direccion      = Column(String(300))
    ciudad         = Column(String(100))
    provincia      = Column(String(100))
    codigo_postal  = Column(String(10), name="codigo_postal")
    telefono       = Column(String(20))
    email          = Column(String(150))
    activo         = Column(Boolean, nullable=False, default=True)
    creado_en      = Column(DateTime(timezone=True), server_default=func.now(), name="creado_en")
    actualizado_en = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), name="actualizado_en")

    usuarios     = relationship("Usuario", back_populates="concesionario")
    licitaciones = relationship("Licitacion", back_populates="concesionario")


class Usuario(Base):
    __tablename__ = "usuarios"

    id               = Column(Integer, primary_key=True)
    nombre           = Column(String(150), nullable=False)
    email            = Column(String(150), nullable=False, unique=True)
    contrasena_hash  = Column(String(255), nullable=False, name="contrasena_hash")
    rol              = Column(SAEnum(RolUsuario, name="RolUsuario"), nullable=False, default=RolUsuario.cliente)
    activo           = Column(Boolean, nullable=False, default=True)
    concesionario_id = Column(Integer, ForeignKey("concesionarios.id", ondelete="SET NULL"), name="concesionario_id")
    ultimo_acceso    = Column(DateTime(timezone=True), name="ultimo_acceso")
    creado_en        = Column(DateTime(timezone=True), server_default=func.now(), name="creado_en")
    actualizado_en   = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), name="actualizado_en")

    concesionario = relationship("Concesionario", back_populates="usuarios")
    solicitudes   = relationship("SolicitudParticipacion", back_populates="usuario")
    documentos    = relationship("Documento", back_populates="subio_por")


class Licitacion(Base):
    __tablename__ = "licitaciones"

    id                = Column(Integer, primary_key=True)
    referencia        = Column(String(100), nullable=False, unique=True)
    titulo            = Column(String(300), nullable=False)
    descripcion       = Column(Text)
    estado            = Column(SAEnum(EstadoLicitacion, name="EstadoLicitacion"), nullable=False, default=EstadoLicitacion.disponible)
    presupuesto_base  = Column(Numeric(12, 2), name="presupuesto_base")
    fecha_publicacion = Column(Date, name="fecha_publicacion")
    fecha_limite      = Column(Date, nullable=False, name="fecha_limite")
    observaciones     = Column(Text)
    concesionario_id  = Column(Integer, ForeignKey("concesionarios.id"), nullable=False, name="concesionario_id")
    creado_en         = Column(DateTime(timezone=True), server_default=func.now(), name="creado_en")
    actualizado_en    = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), name="actualizado_en")

    concesionario = relationship("Concesionario", back_populates="licitaciones")
    solicitudes   = relationship("SolicitudParticipacion", back_populates="licitacion", cascade="all, delete-orphan")
    documentos    = relationship("Documento", back_populates="licitacion", cascade="all, delete-orphan")
    vehiculos     = relationship("VehiculoLicitacion", back_populates="licitacion", cascade="all, delete-orphan")


class VehiculoLicitacion(Base):
    __tablename__ = "vehiculos_licitacion"

    id               = Column(Integer, primary_key=True)
    licitacion_id    = Column(Integer, ForeignKey("licitaciones.id", ondelete="CASCADE"), nullable=False, name="licitacion_id")
    marca            = Column(String(100), nullable=False)
    modelo           = Column(String(100), nullable=False)
    version          = Column(String(150))
    cantidad         = Column(Integer, nullable=False, default=1)
    precio_unitario  = Column(Numeric(10, 2), name="precio_unitario")

    licitacion = relationship("Licitacion", back_populates="vehiculos")


class SolicitudParticipacion(Base):
    __tablename__ = "solicitudes_participacion"

    id             = Column(Integer, primary_key=True)
    licitacion_id  = Column(Integer, ForeignKey("licitaciones.id"), nullable=False, name="licitacion_id")
    usuario_id     = Column(Integer, ForeignKey("usuarios.id"), nullable=False, name="usuario_id")
    estado         = Column(SAEnum(EstadoSolicitud, name="EstadoSolicitud"), nullable=False, default=EstadoSolicitud.pendiente)
    comentario     = Column(Text)
    respuesta      = Column(Text)
    creado_en      = Column(DateTime(timezone=True), server_default=func.now(), name="creado_en")
    actualizado_en = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), name="actualizado_en")

    __table_args__ = (UniqueConstraint("licitacion_id", "usuario_id", name="uq_solicitud"),)

    licitacion = relationship("Licitacion", back_populates="solicitudes")
    usuario    = relationship("Usuario", back_populates="solicitudes")


class Documento(Base):
    __tablename__ = "documentos"

    id             = Column(Integer, primary_key=True)
    licitacion_id  = Column(Integer, ForeignKey("licitaciones.id", ondelete="CASCADE"), nullable=False, name="licitacion_id")
    nombre         = Column(String(255), nullable=False)
    tipo           = Column(SAEnum(TipoDocumento, name="TipoDocumento"), nullable=False, default=TipoDocumento.otro)
    ruta_archivo   = Column(String(500), nullable=False, name="ruta_archivo")
    tamano_bytes   = Column(Integer, name="tamano_bytes")
    mime_type      = Column(String(100), name="mime_type")
    subio_por_id   = Column(Integer, ForeignKey("usuarios.id", ondelete="SET NULL"), name="subio_por_id")
    creado_en      = Column(DateTime(timezone=True), server_default=func.now(), name="creado_en")

    licitacion = relationship("Licitacion", back_populates="documentos")
    subio_por  = relationship("Usuario", back_populates="documentos")
