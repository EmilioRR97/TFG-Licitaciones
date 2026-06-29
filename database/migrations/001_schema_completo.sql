-- ============================================================
-- Plataforma de Gestión de Licitaciones Públicas — Licicar
-- Esquema completo
-- ============================================================

CREATE TYPE "RolUsuario" AS ENUM ('cliente', 'admin');

CREATE TYPE "EstadoLicitacion" AS ENUM (
  'disponible',
  'solicitada',
  'en_proceso',
  'presentada',
  'ganada',
  'rechazada'
);

CREATE TYPE "EstadoSolicitud" AS ENUM (
  'pendiente',
  'en_estudio',
  'viable',
  'no_viable'
);

CREATE TYPE "TipoDocumento" AS ENUM (
  'pliego_condiciones',
  'oferta_tecnica',
  'oferta_economica',
  'documentacion_administrativa',
  'otro'
);

CREATE TABLE concesionarios (
  id             SERIAL PRIMARY KEY,
  nombre         VARCHAR(200) NOT NULL,
  cif            VARCHAR(20)  NOT NULL UNIQUE,
  direccion      VARCHAR(300),
  ciudad         VARCHAR(100),
  provincia      VARCHAR(100),
  codigo_postal  VARCHAR(10),
  telefono       VARCHAR(20),
  email          VARCHAR(150),
  activo         BOOLEAN      NOT NULL DEFAULT TRUE,
  creado_en      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE usuarios (
  id                SERIAL PRIMARY KEY,
  nombre            VARCHAR(150)  NOT NULL,
  email             VARCHAR(150)  NOT NULL UNIQUE,
  contrasena_hash   VARCHAR(255)  NOT NULL,
  rol               "RolUsuario"  NOT NULL DEFAULT 'cliente',
  activo            BOOLEAN       NOT NULL DEFAULT TRUE,
  concesionario_id  INTEGER       REFERENCES concesionarios(id) ON DELETE SET NULL,
  ultimo_acceso     TIMESTAMPTZ,
  creado_en         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  actualizado_en    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE licitaciones (
  id                SERIAL PRIMARY KEY,
  referencia        VARCHAR(100)       NOT NULL UNIQUE,
  titulo            VARCHAR(300)       NOT NULL,
  descripcion       TEXT,
  estado            "EstadoLicitacion" NOT NULL DEFAULT 'disponible',
  presupuesto_base  NUMERIC(12, 2),
  fecha_publicacion DATE,
  fecha_limite      DATE               NOT NULL,
  observaciones     TEXT,
  concesionario_id  INTEGER            NOT NULL REFERENCES concesionarios(id),
  creado_en         TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  actualizado_en    TIMESTAMPTZ        NOT NULL DEFAULT NOW()
);

CREATE TABLE vehiculos_licitacion (
  id              SERIAL PRIMARY KEY,
  licitacion_id   INTEGER       NOT NULL REFERENCES licitaciones(id) ON DELETE CASCADE,
  marca           VARCHAR(100)  NOT NULL,
  modelo          VARCHAR(100)  NOT NULL,
  version         VARCHAR(150),
  cantidad        INTEGER       NOT NULL DEFAULT 1,
  precio_unitario NUMERIC(10, 2)
);

CREATE TABLE solicitudes_participacion (
  id             SERIAL PRIMARY KEY,
  licitacion_id  INTEGER           NOT NULL REFERENCES licitaciones(id),
  usuario_id     INTEGER           NOT NULL REFERENCES usuarios(id),
  estado         "EstadoSolicitud" NOT NULL DEFAULT 'pendiente',
  comentario     TEXT,
  respuesta      TEXT,
  creado_en      TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_solicitud UNIQUE (licitacion_id, usuario_id)
);

CREATE TABLE documentos (
  id             SERIAL PRIMARY KEY,
  licitacion_id  INTEGER          NOT NULL REFERENCES licitaciones(id) ON DELETE CASCADE,
  nombre         VARCHAR(255)     NOT NULL,
  tipo           "TipoDocumento"  NOT NULL DEFAULT 'otro',
  ruta_archivo   VARCHAR(500)     NOT NULL,
  tamano_bytes   INTEGER,
  mime_type      VARCHAR(100),
  subio_por_id   INTEGER          REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_en      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);
