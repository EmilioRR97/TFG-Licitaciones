from datetime import datetime, timedelta, timezone
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import bcrypt
from dotenv import load_dotenv
import os

load_dotenv()

JWT_SECRET       = os.getenv("JWT_SECRET")
JWT_EXPIRES_DAYS = int(os.getenv("JWT_EXPIRES_DAYS", "7"))
ALGORITHM        = "HS256"

bearer = HTTPBearer()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def crear_token(usuario_id: int, rol: str, email: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRES_DAYS)
    return jwt.encode(
        {"usuarioId": usuario_id, "rol": rol, "email": email, "exp": expire},
        JWT_SECRET,
        algorithm=ALGORITHM,
    )

def decodificar_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")


# Dependencia: usuario autenticado
def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer)) -> dict:
    return decodificar_token(credentials.credentials)

# Dependencia: solo admin
def solo_admin(current: dict = Depends(get_current_user)) -> dict:
    if current.get("rol") != "admin":
        raise HTTPException(status_code=403, detail="Acceso restringido a administradores")
    return current
