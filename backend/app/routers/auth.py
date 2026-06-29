from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from pydantic import BaseModel
from datetime import datetime, timezone
from typing import Optional
from ..database import get_db
from sqlalchemy.orm import selectinload
from ..models import Usuario, Concesionario
from ..auth import hash_password, verify_password, crear_token, get_current_user, solo_admin

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginBody(BaseModel):
    email: str
    contrasena: str

class RegistroBody(BaseModel):
    nombre: str
    email: str
    contrasena: str
    rol: str = "cliente"
    concesionarioId: Optional[int] = None

class CambiarContrasenaBody(BaseModel):
    contrasenaActual: str
    nuevaContrasena: str


@router.post("/login")
async def login(body: LoginBody, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Usuario).where(Usuario.email == body.email)
    )
    usuario = result.scalar_one_or_none()

    if not usuario or not verify_password(body.contrasena, usuario.contrasena_hash):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")

    if not usuario.activo:
        raise HTTPException(status_code=403, detail="Tu cuenta está desactivada. Contacta con Licicar.")

    if usuario.rol == "cliente" and usuario.concesionario_id:
        res = await db.execute(select(Concesionario).where(Concesionario.id == usuario.concesionario_id))
        conc = res.scalar_one_or_none()
        if conc and not conc.activo:
            raise HTTPException(status_code=403, detail="Tu concesionario está desactivado. Contacta con Licicar.")

    token = crear_token(usuario.id, usuario.rol, usuario.email)

    await db.execute(
        update(Usuario).where(Usuario.id == usuario.id).values(ultimo_acceso=datetime.now(timezone.utc))
    )
    await db.commit()

    return {
        "token": token,
        "usuario": {"id": usuario.id, "nombre": usuario.nombre, "email": usuario.email, "rol": usuario.rol},
    }


@router.post("/registro", status_code=201)
async def registro(body: RegistroBody, db: AsyncSession = Depends(get_db), _admin=Depends(solo_admin)):
    existe = await db.execute(select(Usuario).where(Usuario.email == body.email))
    if existe.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="El email ya está registrado")

    usuario = Usuario(
        nombre=body.nombre,
        email=body.email,
        contrasena_hash=hash_password(body.contrasena),
        rol=body.rol,
        concesionario_id=body.concesionarioId,
    )
    db.add(usuario)
    await db.commit()
    await db.refresh(usuario)

    return {"usuario": {"id": usuario.id, "nombre": usuario.nombre, "email": usuario.email, "rol": usuario.rol}}


@router.get("/perfil")
async def perfil(db: AsyncSession = Depends(get_db), current=Depends(get_current_user)):
    result = await db.execute(
        select(Usuario).options(selectinload(Usuario.concesionario)).where(Usuario.id == current["usuarioId"])
    )
    u = result.scalar_one_or_none()
    if not u:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    return {"usuario": {
        "id": u.id, "nombre": u.nombre, "email": u.email, "rol": u.rol,
        "ultimoAcceso": u.ultimo_acceso,
        "creadoEn": u.creado_en,
        "concesionario": {"id": u.concesionario.id, "nombre": u.concesionario.nombre} if u.concesionario else None,
    }}


@router.patch("/cambiar-contrasena")
async def cambiar_contrasena(body: CambiarContrasenaBody, db: AsyncSession = Depends(get_db), current=Depends(get_current_user)):
    result = await db.execute(select(Usuario).where(Usuario.id == current["usuarioId"]))
    u = result.scalar_one_or_none()
    if not u:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if not verify_password(body.contrasenaActual, u.contrasena_hash):
        raise HTTPException(status_code=401, detail="Contraseña actual incorrecta")

    u.contrasena_hash = hash_password(body.nuevaContrasena)
    await db.commit()

    return {"mensaje": "Contraseña actualizada correctamente"}
