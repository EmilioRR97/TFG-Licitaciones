from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..models import Usuario
from ..auth import hash_password, get_current_user, solo_admin

router = APIRouter(prefix="/api/usuarios", tags=["usuarios"])


class UsuarioBody(BaseModel):
    nombre: Optional[str] = None
    email: Optional[str] = None
    rol: Optional[str] = None
    activo: Optional[bool] = None
    concesionarioId: Optional[int] = None
    contrasena: Optional[str] = None

class PerfilBody(BaseModel):
    nombre: Optional[str] = None
    email: Optional[str] = None


def fmt(u: Usuario):
    return {
        "id": u.id, "nombre": u.nombre, "email": u.email,
        "rol": u.rol, "activo": u.activo,
        "ultimoAcceso": u.ultimo_acceso, "creadoEn": u.creado_en,
        "concesionario": {
            "id": u.concesionario.id,
            "nombre": u.concesionario.nombre,
            "activo": u.concesionario.activo,
        } if u.concesionario else None,
    }


@router.get("/")
async def listar(db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(
        select(Usuario).options(selectinload(Usuario.concesionario)).order_by(Usuario.nombre)
    )
    usuarios = result.scalars().all()
    return {"usuarios": [fmt(u) for u in usuarios]}


@router.patch("/perfil")
async def editar_perfil(body: PerfilBody, db: AsyncSession = Depends(get_db), current=Depends(get_current_user)):
    result = await db.execute(
        select(Usuario).options(selectinload(Usuario.concesionario)).where(Usuario.id == current["usuarioId"])
    )
    u = result.scalar_one_or_none()
    if not u:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if body.nombre:
        u.nombre = body.nombre.strip()
    if body.email:
        u.email = body.email.strip()

    await db.commit()
    await db.refresh(u)
    return {"usuario": fmt(u)}


@router.patch("/{id}")
async def editar(id: int, body: UsuarioBody, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(
        select(Usuario).options(selectinload(Usuario.concesionario)).where(Usuario.id == id)
    )
    u = result.scalar_one_or_none()
    if not u:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if body.nombre is not None:      u.nombre = body.nombre
    if body.email is not None:       u.email = body.email
    if body.rol is not None:         u.rol = body.rol
    if body.activo is not None:      u.activo = body.activo
    if body.concesionarioId is not None:
        u.concesionario_id = body.concesionarioId if body.concesionarioId != 0 else None
    if body.contrasena:
        u.contrasena_hash = hash_password(body.contrasena)

    await db.commit()
    await db.refresh(u)
    return {"usuario": fmt(u)}


@router.delete("/{id}")
async def eliminar(id: int, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(select(Usuario).where(Usuario.id == id))
    u = result.scalar_one_or_none()
    if not u:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    await db.delete(u)
    await db.commit()
    return {"mensaje": "Usuario eliminado"}
