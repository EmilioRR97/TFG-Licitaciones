from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..models import Concesionario, Licitacion, Usuario
from ..auth import get_current_user, solo_admin

router = APIRouter(prefix="/api/concesionarios", tags=["concesionarios"])


class ConcesionarioBody(BaseModel):
    nombre: Optional[str] = None
    cif: Optional[str] = None
    direccion: Optional[str] = None
    ciudad: Optional[str] = None
    provincia: Optional[str] = None
    codigoPostal: Optional[str] = None
    telefono: Optional[str] = None
    email: Optional[str] = None
    activo: Optional[bool] = None


def fmt(c: Concesionario, licitaciones_count=0, usuarios_count=0):
    return {
        "id": c.id, "nombre": c.nombre, "cif": c.cif,
        "direccion": c.direccion, "ciudad": c.ciudad, "provincia": c.provincia,
        "codigoPostal": c.codigo_postal, "telefono": c.telefono, "email": c.email,
        "activo": c.activo, "creadoEn": c.creado_en,
        "_count": {"licitaciones": licitaciones_count, "usuarios": usuarios_count},
    }


@router.get("/")
async def listar(db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(select(Concesionario).order_by(Concesionario.nombre))
    concesionarios = result.scalars().all()

    # Contar licitaciones y usuarios por concesionario
    lic_counts = await db.execute(
        select(Licitacion.concesionario_id, func.count()).group_by(Licitacion.concesionario_id)
    )
    usr_counts = await db.execute(
        select(Usuario.concesionario_id, func.count()).group_by(Usuario.concesionario_id)
    )
    lic_map = {r[0]: r[1] for r in lic_counts}
    usr_map = {r[0]: r[1] for r in usr_counts}

    return {"concesionarios": [fmt(c, lic_map.get(c.id, 0), usr_map.get(c.id, 0)) for c in concesionarios]}


@router.get("/{id}")
async def obtener(id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    result = await db.execute(
        select(Concesionario).options(
            selectinload(Concesionario.usuarios),
            selectinload(Concesionario.licitaciones),
        ).where(Concesionario.id == id)
    )
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="Concesionario no encontrado")
    return {"concesionario": fmt(c)}


@router.post("/", status_code=201)
async def crear(body: ConcesionarioBody, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    c = Concesionario(
        nombre=body.nombre, cif=body.cif, direccion=body.direccion,
        ciudad=body.ciudad, provincia=body.provincia, codigo_postal=body.codigoPostal,
        telefono=body.telefono, email=body.email,
    )
    db.add(c)
    await db.commit()
    await db.refresh(c)
    return {"concesionario": fmt(c)}


@router.patch("/{id}")
async def actualizar(id: int, body: ConcesionarioBody, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(select(Concesionario).where(Concesionario.id == id))
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="Concesionario no encontrado")

    datos = body.model_dump(exclude_none=True)
    if "codigoPostal" in datos:
        datos["codigo_postal"] = datos.pop("codigoPostal")
    for k, v in datos.items():
        setattr(c, k, v)

    await db.commit()
    await db.refresh(c)
    return {"concesionario": fmt(c)}


@router.delete("/{id}")
async def eliminar(id: int, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(select(Concesionario).where(Concesionario.id == id))
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="Concesionario no encontrado")
    await db.delete(c)
    await db.commit()
    return {"mensaje": "Concesionario eliminado"}
