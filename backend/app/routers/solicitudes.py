from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Optional
from ..database import get_db
from ..models import SolicitudParticipacion, Licitacion, Usuario
from ..auth import get_current_user, solo_admin

router = APIRouter(prefix="/api/solicitudes", tags=["solicitudes"])


class ActualizarSolicitudBody(BaseModel):
    estado: str
    respuesta: Optional[str] = None


MAPA_ESTADO_LICITACION = {
    "en_estudio": "en_proceso",
    "viable":     "en_proceso",
    "no_viable":  "rechazada",
}


def fmt(s: SolicitudParticipacion):
    return {
        "id": s.id, "estado": s.estado, "comentario": s.comentario,
        "respuesta": s.respuesta, "creadoEn": s.creado_en, "actualizadoEn": s.actualizado_en,
        "licitacion": {
            "id": s.licitacion.id, "referencia": s.licitacion.referencia,
            "titulo": s.licitacion.titulo, "estado": s.licitacion.estado,
            "fechaLimite": s.licitacion.fecha_limite.isoformat() if s.licitacion.fecha_limite else None,
            "presupuestoBase": float(s.licitacion.presupuesto_base) if s.licitacion.presupuesto_base else None,
        } if s.licitacion else None,
        "usuario": {
            "id": s.usuario.id, "nombre": s.usuario.nombre, "email": s.usuario.email,
            "concesionario": {
                "id": s.usuario.concesionario.id, "nombre": s.usuario.concesionario.nombre,
            } if s.usuario and s.usuario.concesionario else None,
        } if s.usuario else None,
    }


@router.get("/")
async def listar(
    estado: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current=Depends(get_current_user),
):
    query = select(SolicitudParticipacion).options(
        selectinload(SolicitudParticipacion.licitacion),
        selectinload(SolicitudParticipacion.usuario).selectinload(Usuario.concesionario),
    ).order_by(SolicitudParticipacion.creado_en.desc())

    if current["rol"] == "cliente":
        query = query.where(SolicitudParticipacion.usuario_id == current["usuarioId"])
    if estado:
        query = query.where(SolicitudParticipacion.estado == estado)

    result = await db.execute(query)
    solicitudes = result.scalars().all()
    return {"solicitudes": [fmt(s) for s in solicitudes]}


@router.patch("/{id}")
async def actualizar(id: int, body: ActualizarSolicitudBody, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(
        select(SolicitudParticipacion).options(
            selectinload(SolicitudParticipacion.licitacion),
            selectinload(SolicitudParticipacion.usuario).selectinload(Usuario.concesionario),
        ).where(SolicitudParticipacion.id == id)
    )
    s = result.scalar_one_or_none()
    if not s:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada")

    s.estado = body.estado
    s.respuesta = body.respuesta or None

    nuevo_estado_lic = MAPA_ESTADO_LICITACION.get(body.estado)
    if nuevo_estado_lic and nuevo_estado_lic != s.licitacion.estado:
        s.licitacion.estado = nuevo_estado_lic

    await db.commit()
    await db.refresh(s)
    return {"solicitud": fmt(s)}


@router.delete("/{id}/retirar")
async def retirar(id: int, db: AsyncSession = Depends(get_db), current=Depends(get_current_user)):
    result = await db.execute(select(SolicitudParticipacion).where(SolicitudParticipacion.id == id))
    s = result.scalar_one_or_none()
    if not s:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada")
    if s.usuario_id != current["usuarioId"]:
        raise HTTPException(status_code=403, detail="No tienes permiso para retirar esta solicitud")
    if s.estado not in ("pendiente", "en_estudio"):
        raise HTTPException(status_code=400, detail="No se puede retirar una solicitud que ya está siendo gestionada")

    lic_result = await db.execute(select(Licitacion).where(Licitacion.id == s.licitacion_id))
    lic = lic_result.scalar_one_or_none()
    if lic:
        lic.estado = "disponible"

    await db.delete(s)
    await db.commit()
    return {"mensaje": "Solicitud retirada correctamente"}


@router.delete("/{id}")
async def eliminar(id: int, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(select(SolicitudParticipacion).where(SolicitudParticipacion.id == id))
    s = result.scalar_one_or_none()
    if not s:
        raise HTTPException(status_code=404, detail="Solicitud no encontrada")
    await db.delete(s)
    await db.commit()
    return {"mensaje": "Solicitud eliminada"}
