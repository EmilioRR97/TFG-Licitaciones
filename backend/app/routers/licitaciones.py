from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Optional, List
from datetime import date
import math
from ..database import get_db
from ..models import Licitacion, VehiculoLicitacion, SolicitudParticipacion, Documento, Usuario, Concesionario
from ..auth import get_current_user, solo_admin

router = APIRouter(prefix="/api/licitaciones", tags=["licitaciones"])


class VehiculoBody(BaseModel):
    id: Optional[int] = None
    marca: str
    modelo: str
    version: Optional[str] = None
    cantidad: int = 1
    precioUnitario: Optional[float] = None

class LicitacionBody(BaseModel):
    titulo: str
    referencia: str
    descripcion: Optional[str] = None
    estado: Optional[str] = "disponible"
    concesionarioId: Optional[int] = None
    fechaLimite: str
    fechaPublicacion: Optional[str] = None
    presupuestoBase: Optional[float] = None
    observaciones: Optional[str] = None
    vehiculos: Optional[List[VehiculoBody]] = []

class LicitacionLoteBody(BaseModel):
    titulo: str
    referencia: str
    descripcion: Optional[str] = None
    estado: Optional[str] = "disponible"
    concesionarioIds: List[int]
    fechaLimite: str
    fechaPublicacion: Optional[str] = None
    presupuestoBase: Optional[float] = None
    observaciones: Optional[str] = None
    vehiculos: Optional[List[VehiculoBody]] = []

class ActualizarLicitacionBody(BaseModel):
    titulo: Optional[str] = None
    referencia: Optional[str] = None
    descripcion: Optional[str] = None
    estado: Optional[str] = None
    concesionarioId: Optional[int] = None
    fechaLimite: Optional[str] = None
    fechaPublicacion: Optional[str] = None
    presupuestoBase: Optional[float] = None
    observaciones: Optional[str] = None
    vehiculos: Optional[List[VehiculoBody]] = None

class SolicitarBody(BaseModel):
    comentario: Optional[str] = None


def fmt_licitacion(l: Licitacion, include_relations=True):
    d = {
        "id": l.id, "referencia": l.referencia, "titulo": l.titulo,
        "descripcion": l.descripcion, "estado": l.estado,
        "presupuestoBase": float(l.presupuesto_base) if l.presupuesto_base else None,
        "fechaPublicacion": l.fecha_publicacion.isoformat() if l.fecha_publicacion else None,
        "fechaLimite": l.fecha_limite.isoformat() if l.fecha_limite else None,
        "observaciones": l.observaciones,
        "creadoEn": l.creado_en,
        "concesionario": {"id": l.concesionario.id, "nombre": l.concesionario.nombre} if l.concesionario else None,
    }
    if include_relations:
        d["vehiculos"] = [fmt_vehiculo(v) for v in (l.vehiculos or [])]
        d["solicitudes"] = [fmt_solicitud(s) for s in (l.solicitudes or [])]
        d["documentos"] = [fmt_documento(doc) for doc in (l.documentos or [])]
    return d

def fmt_vehiculo(v):
    return {
        "id": v.id, "marca": v.marca, "modelo": v.modelo, "version": v.version,
        "cantidad": v.cantidad,
        "precioUnitario": float(v.precio_unitario) if v.precio_unitario else None,
    }

def fmt_solicitud(s):
    return {
        "id": s.id, "estado": s.estado, "comentario": s.comentario,
        "respuesta": s.respuesta, "creadoEn": s.creado_en,
        "usuario": {"id": s.usuario.id, "nombre": s.usuario.nombre, "email": s.usuario.email} if s.usuario else None,
    }

def fmt_documento(doc):
    return {
        "id": doc.id, "nombre": doc.nombre, "tipo": doc.tipo,
        "tamanoBytes": doc.tamano_bytes, "mimeType": doc.mime_type, "creadoEn": doc.creado_en,
        "subioPor": {
            "id": doc.subio_por.id, "nombre": doc.subio_por.nombre, "rol": doc.subio_por.rol
        } if doc.subio_por else None,
    }

def parse_date(s):
    if not s:
        return None
    return date.fromisoformat(s[:10])


@router.get("/")
async def listar(
    estado: Optional[str] = Query(None),
    busqueda: Optional[str] = Query(None),
    pagina: int = Query(1),
    limite: int = Query(10),
    db: AsyncSession = Depends(get_db),
    current=Depends(get_current_user),
):
    from ..models import Usuario
    query = select(Licitacion).options(
        selectinload(Licitacion.concesionario),
        selectinload(Licitacion.solicitudes),
        selectinload(Licitacion.documentos),
    )

    if current["rol"] == "cliente":
        res = await db.execute(select(Usuario).where(Usuario.id == current["usuarioId"]))
        u = res.scalar_one_or_none()
        if u and u.concesionario_id:
            query = query.where(Licitacion.concesionario_id == u.concesionario_id)

    if estado:
        query = query.where(Licitacion.estado == estado)

    if busqueda:
        query = query.join(Concesionario, Licitacion.concesionario_id == Concesionario.id).where(
            or_(
                Licitacion.titulo.ilike(f"%{busqueda}%"),
                Licitacion.descripcion.ilike(f"%{busqueda}%"),
                Licitacion.referencia.ilike(f"%{busqueda}%"),
                Concesionario.nombre.ilike(f"%{busqueda}%"),
            )
        )

    count_q = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_q)).scalar()

    query = query.order_by(Licitacion.creado_en.desc()).offset((pagina - 1) * limite).limit(limite)
    result = await db.execute(query)
    licitaciones = result.scalars().all()

    datos = []
    for l in licitaciones:
        d = fmt_licitacion(l, include_relations=False)
        d["_count"] = {
            "solicitudes": len(l.solicitudes),
            "documentos": len(l.documentos),
        }
        datos.append(d)

    return {
        "datos": datos, "total": total, "pagina": pagina,
        "limite": limite, "totalPaginas": math.ceil(total / limite) if total else 1,
    }


@router.post("/lote", status_code=201)
async def crear_lote(body: LicitacionLoteBody, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    if not body.concesionarioIds:
        raise HTTPException(status_code=400, detail="Debes indicar al menos un concesionario")

    vehiculos_data = [
        {"marca": v.marca, "modelo": v.modelo, "version": v.version,
         "cantidad": v.cantidad, "precio_unitario": v.precioUnitario}
        for v in (body.vehiculos or [])
    ]

    licitaciones = []
    for idx, cid in enumerate(body.concesionarioIds):
        ref = f"{body.referencia}-{str(idx+1).zfill(2)}" if len(body.concesionarioIds) > 1 else body.referencia
        l = Licitacion(
            titulo=body.titulo, descripcion=body.descripcion, referencia=ref,
            observaciones=body.observaciones, concesionario_id=cid,
            fecha_publicacion=parse_date(body.fechaPublicacion),
            fecha_limite=parse_date(body.fechaLimite),
            presupuesto_base=body.presupuestoBase,
            estado=body.estado or "disponible",
        )
        db.add(l)
        await db.flush()
        for vd in vehiculos_data:
            db.add(VehiculoLicitacion(licitacion_id=l.id, **vd))
        licitaciones.append(l)

    await db.commit()
    return {"licitaciones": [{"id": l.id, "referencia": l.referencia} for l in licitaciones], "total": len(licitaciones)}


@router.get("/{id}")
async def obtener(id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    result = await db.execute(
        select(Licitacion).options(
            selectinload(Licitacion.concesionario),
            selectinload(Licitacion.vehiculos),
            selectinload(Licitacion.solicitudes).selectinload(SolicitudParticipacion.usuario),
            selectinload(Licitacion.documentos).selectinload(Documento.subio_por),
        ).where(Licitacion.id == id)
    )
    l = result.scalar_one_or_none()
    if not l:
        raise HTTPException(status_code=404, detail="Licitación no encontrada")
    return {"licitacion": fmt_licitacion(l)}


@router.post("/", status_code=201)
async def crear(body: LicitacionBody, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    l = Licitacion(
        titulo=body.titulo, referencia=body.referencia, descripcion=body.descripcion,
        observaciones=body.observaciones, concesionario_id=body.concesionarioId,
        fecha_publicacion=parse_date(body.fechaPublicacion),
        fecha_limite=parse_date(body.fechaLimite),
        presupuesto_base=body.presupuestoBase,
        estado=body.estado or "disponible",
    )
    db.add(l)
    await db.flush()

    for v in (body.vehiculos or []):
        db.add(VehiculoLicitacion(
            licitacion_id=l.id, marca=v.marca, modelo=v.modelo,
            version=v.version, cantidad=v.cantidad, precio_unitario=v.precioUnitario,
        ))

    await db.commit()
    await db.refresh(l)
    return {"licitacion": {"id": l.id, "referencia": l.referencia}}


@router.patch("/{id}")
async def actualizar(id: int, body: ActualizarLicitacionBody, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(
        select(Licitacion).options(
            selectinload(Licitacion.concesionario),
            selectinload(Licitacion.vehiculos),
            selectinload(Licitacion.solicitudes).selectinload(SolicitudParticipacion.usuario),
            selectinload(Licitacion.documentos).selectinload(Documento.subio_por),
        ).where(Licitacion.id == id)
    )
    l = result.scalar_one_or_none()
    if not l:
        raise HTTPException(status_code=404, detail="Licitación no encontrada")

    if body.titulo is not None:        l.titulo = body.titulo
    if body.referencia is not None:    l.referencia = body.referencia
    if body.descripcion is not None:   l.descripcion = body.descripcion
    if body.estado is not None:        l.estado = body.estado
    if body.observaciones is not None: l.observaciones = body.observaciones
    if body.concesionarioId is not None: l.concesionario_id = body.concesionarioId
    if body.fechaLimite is not None:   l.fecha_limite = parse_date(body.fechaLimite)
    if body.fechaPublicacion is not None: l.fecha_publicacion = parse_date(body.fechaPublicacion)
    if body.presupuestoBase is not None: l.presupuesto_base = body.presupuestoBase

    if body.vehiculos is not None:
        for v in l.vehiculos:
            await db.delete(v)
        await db.flush()
        for v in body.vehiculos:
            db.add(VehiculoLicitacion(
                licitacion_id=l.id, marca=v.marca, modelo=v.modelo,
                version=v.version, cantidad=v.cantidad, precio_unitario=v.precioUnitario,
            ))

    await db.commit()
    await db.refresh(l)
    return {"licitacion": fmt_licitacion(l)}


@router.delete("/{id}")
async def eliminar(id: int, db: AsyncSession = Depends(get_db), _=Depends(solo_admin)):
    result = await db.execute(
        select(Licitacion).options(
            selectinload(Licitacion.solicitudes),
            selectinload(Licitacion.documentos),
            selectinload(Licitacion.vehiculos),
        ).where(Licitacion.id == id)
    )
    l = result.scalar_one_or_none()
    if not l:
        raise HTTPException(status_code=404, detail="Licitación no encontrada")
    await db.delete(l)
    await db.commit()
    return {"mensaje": "Licitación eliminada correctamente"}


@router.get("/{id}/mi-solicitud")
async def mi_solicitud(id: int, db: AsyncSession = Depends(get_db), current=Depends(get_current_user)):
    result = await db.execute(
        select(SolicitudParticipacion).where(
            SolicitudParticipacion.licitacion_id == id,
            SolicitudParticipacion.usuario_id == current["usuarioId"],
        )
    )
    s = result.scalar_one_or_none()
    if not s:
        return {"solicitud": None}
    return {"solicitud": {
        "id": s.id, "estado": s.estado, "comentario": s.comentario,
        "respuesta": s.respuesta, "creadoEn": s.creado_en, "actualizadoEn": s.actualizado_en,
    }}


@router.post("/{id}/solicitar", status_code=201)
async def solicitar(id: int, body: SolicitarBody, db: AsyncSession = Depends(get_db), current=Depends(get_current_user)):
    result = await db.execute(select(Licitacion).where(Licitacion.id == id))
    l = result.scalar_one_or_none()
    if not l:
        raise HTTPException(status_code=404, detail="Licitación no encontrada")
    if l.estado != "disponible":
        raise HTTPException(status_code=400, detail="Solo se puede solicitar en licitaciones disponibles")

    existente = await db.execute(
        select(SolicitudParticipacion).where(
            SolicitudParticipacion.licitacion_id == id,
            SolicitudParticipacion.usuario_id == current["usuarioId"],
        )
    )
    if existente.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Ya tienes una solicitud para esta licitación")

    solicitud = SolicitudParticipacion(
        licitacion_id=id, usuario_id=current["usuarioId"],
        comentario=body.comentario, estado="pendiente",
    )
    db.add(solicitud)
    l.estado = "solicitada"
    await db.commit()
    await db.refresh(solicitud)

    return {"solicitud": {"id": solicitud.id, "estado": solicitud.estado}}
