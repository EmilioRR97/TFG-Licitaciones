# Licicar — Gestión de licitaciones públicas

Plataforma web desarrollada como TFG para gestionar licitaciones públicas en el sector de la automoción. Hay dos tipos de usuario: el administrador de Licicar, que gestiona todo, y los concesionarios, que consultan sus licitaciones y solicitan participar en ellas.

## Tecnologías

**Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + TanStack Query + React Router v6 + Axios

**Backend:** Python 3.11 + FastAPI + Uvicorn + SQLAlchemy (async) + PyJWT + bcrypt

**Base de datos:** PostgreSQL

## Requisitos

- Python 3.11
- Node.js 18 o superior
- PostgreSQL

## Demostración en Directo de la aplicación (video)

[Video en Youtube](https://youtu.be/mXrfo_pw3VI)

## Cómo arrancar el proyecto

**1. Base de datos**

```bash
psql -U postgres -c "CREATE DATABASE licitaciones_db;"
psql -U postgres -d licitaciones_db -f database/migrations/001_schema_completo.sql
psql -U postgres -d licitaciones_db -f database/seeds/datos_prueba.sql
```

**2. Backend**

Instala las dependencias:

```bash
pip install fastapi uvicorn sqlalchemy asyncpg python-dotenv pyjwt bcrypt
```

Crea el archivo `backend/.env`:

```env
DATABASE_URL=postgresql+asyncpg://postgres:contraseña@localhost:5432/licitaciones_db
JWT_SECRET=pon_aqui_tu_secreto
```

Arranca el servidor:

```bash
cd backend
python main.py
```

Servidor en: `http://localhost:8000`

**3. Frontend**

```bash
cd frontend
npm install
npm run dev
```

Crea el archivo `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000
```

App en: `http://localhost:5173`

## Usuarios de prueba

Todos tienen la contraseña `Prueba1234!`

| Email | Rol | Concesionario |
|---|---|---|
| admin@licicar.com | admin | — |
| carlos@autonorte.com | cliente | AutoNorte Madrid S.L. |
| ana@motorsur.com | cliente | Grupo Motor Sur S.A. |
| tomas@medcars.com | cliente | Mediterráneo Cars S.L. |
| cliente@licicar.com | cliente | Licicar S.L. |

