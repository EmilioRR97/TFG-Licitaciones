from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
from dotenv import load_dotenv

load_dotenv()

from .routers import auth, concesionarios, usuarios, licitaciones, solicitudes, documentos

app = FastAPI(title="Licicar API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(concesionarios.router)
app.include_router(usuarios.router)
app.include_router(licitaciones.router)
app.include_router(solicitudes.router)
app.include_router(documentos.router)

UPLOADS_DIR = os.path.join(os.path.dirname(__file__), "../../uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")

@app.get("/api/health")
def health():
    return {"estado": "ok"}
