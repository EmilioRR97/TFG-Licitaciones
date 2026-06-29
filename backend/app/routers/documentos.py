from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import Optional
import os, uuid, aiofiles
from ..database import get_db
from ..models import Documento, Licitacion, Usuario
from ..auth import get_current_user

router = APIRouter(prefix="/api/documentos", tags=["documentos"])

UPLOADS_DIR = os.path.join(os.path.dirname(__file__), "../../../uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)

EXTENSIONES_PERMITIDAS = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".jpg", ".jpeg", ".png"}


def fmt(d: Documento):
    return {
        "id": d.id, "nombre": d.nombre, "tipo": d.tipo,
        "tamanoBytes": d.tamano_bytes, "mimeType": d.mime_type, "creadoEn": d.creado_en,
        "subioPor": {
            "id": d.subio_por.id, "nombre": d.subio_por.nombre, "rol": d.subio_por.rol,
        } if d.subio_por else None,
    }


@router.get("/licitacion/{licitacion_id}")
async def listar(licitacion_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    result = await db.execute(
        select(Documento).options(selectinload(Documento.subio_por))
        .where(Documento.licitacion_id == licitacion_id)
        .order_by(Documento.creado_en.desc())
    )
    documentos = result.scalars().all()
    return {"documentos": [fmt(d) for d in documentos]}


@router.post("/licitacion/{licitacion_id}", status_code=201)
async def subir(
    licitacion_id: int,
    archivo: UploadFile = File(...),
    nombre: Optional[str] = Form(None),
    tipo: Optional[str] = Form("otro"),
    db: AsyncSession = Depends(get_db),
    current=Depends(get_current_user),
):
    ext = os.path.splitext(archivo.filename)[1].lower()
    if ext not in EXTENSIONES_PERMITIDAS:
        raise HTTPException(status_code=400, detail="Tipo de archivo no permitido")

    lic_result = await db.execute(select(Licitacion).where(Licitacion.id == licitacion_id))
    licitacion = lic_result.scalar_one_or_none()
    if not licitacion:
        raise HTTPException(status_code=404, detail="Licitación no encontrada")

    if current["rol"] == "cliente":
        usr_result = await db.execute(select(Usuario).where(Usuario.id == current["usuarioId"]))
        u = usr_result.scalar_one_or_none()
        if licitacion.concesionario_id != u.concesionario_id:
            raise HTTPException(status_code=403, detail="No tienes permiso para subir documentos a esta licitación")

    filename = f"{uuid.uuid4()}{ext}"
    ruta = os.path.join(UPLOADS_DIR, filename)

    contenido = await archivo.read()
    async with aiofiles.open(ruta, "wb") as f:
        await f.write(contenido)

    doc = Documento(
        licitacion_id=licitacion_id,
        nombre=nombre or archivo.filename,
        tipo=tipo or "otro",
        ruta_archivo=filename,
        tamano_bytes=len(contenido),
        mime_type=archivo.content_type,
        subio_por_id=current["usuarioId"],
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)

    result = await db.execute(
        select(Documento).options(selectinload(Documento.subio_por)).where(Documento.id == doc.id)
    )
    doc = result.scalar_one()
    return {"documento": fmt(doc)}


@router.get("/{id}/descargar")
async def descargar(id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_user)):
    result = await db.execute(select(Documento).where(Documento.id == id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")

    ruta = os.path.join(UPLOADS_DIR, doc.ruta_archivo)
    if not os.path.exists(ruta):
        raise HTTPException(status_code=404, detail="Archivo no encontrado en el servidor")

    disposicion = "inline" if doc.mime_type == "application/pdf" else "attachment"
    return FileResponse(
        path=ruta,
        media_type=doc.mime_type or "application/octet-stream",
        filename=doc.nombre,
        headers={"Content-Disposition": f'{disposicion}; filename="{doc.nombre}"'},
    )


@router.delete("/{id}")
async def eliminar(id: int, db: AsyncSession = Depends(get_db), current=Depends(get_current_user)):
    result = await db.execute(select(Documento).where(Documento.id == id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Documento no encontrado")

    if current["rol"] == "cliente" and doc.subio_por_id != current["usuarioId"]:
        raise HTTPException(status_code=403, detail="No tienes permiso para eliminar este documento")

    ruta = os.path.join(UPLOADS_DIR, doc.ruta_archivo)
    if os.path.exists(ruta):
        os.remove(ruta)

    await db.delete(doc)
    await db.commit()
    return {"mensaje": "Documento eliminado correctamente"}
