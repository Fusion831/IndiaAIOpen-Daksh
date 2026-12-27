import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.db.models import AppUser, UserSession
from app.db.session import get_db

router = APIRouter(prefix="/api/auth", tags=["auth"])

UserRole = Literal["judge", "ops_lead", "customer"]

DEMO_USER_EMAIL = "judge@dellivery.in"
DEMO_USER_PASSWORD = "Dellivery2026!"
DEMO_USER_NAME = "Judge Reviewer"
SESSION_TTL_DAYS = 7


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=16384,
        r=8,
        p=1,
        dklen=32,
    )
    return f"scrypt${salt.hex()}${digest.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    parts = stored_hash.split("$")
    if len(parts) != 3 or parts[0] != "scrypt":
        return False
    try:
        salt = bytes.fromhex(parts[1])
        expected = bytes.fromhex(parts[2])
    except ValueError:
        return False
    actual = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=16384,
        r=8,
        p=1,
        dklen=len(expected),
    )
    return hmac.compare_digest(actual, expected)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _extract_bearer(authorization: str | None) -> str | None:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


class AuthUserItem(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    created_at: datetime
    last_login_at: datetime | None = None


class AuthResponse(BaseModel):
    token: str
    user: AuthUserItem


class MeResponse(BaseModel):
    user: AuthUserItem


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=6, max_length=128)
    full_name: str = Field(min_length=1, max_length=120)
    role: UserRole = "judge"


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=1, max_length=128)


def _to_user_item(user: AppUser) -> AuthUserItem:
    return AuthUserItem(
        id=str(user.id),
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        created_at=user.created_at,
        last_login_at=user.last_login_at,
    )


def ensure_demo_user(db: Session) -> None:
    stmt = (
        pg_insert(AppUser)
        .values(
            email=DEMO_USER_EMAIL,
            full_name=DEMO_USER_NAME,
            role="judge",
            password_hash=_hash_password(DEMO_USER_PASSWORD),
        )
        .on_conflict_do_nothing(index_elements=[AppUser.email])
    )
    res = db.execute(stmt)
    if res.rowcount:
        db.commit()


def _create_session(db: Session, user: AppUser) -> str:
    token = secrets.token_urlsafe(32)
    session = UserSession(
        user_id=user.id,
        token_hash=_hash_token(token),
        expires_at=datetime.now(UTC) + timedelta(days=SESSION_TTL_DAYS),
    )
    db.add(session)
    db.commit()
    db.refresh(user)
    return token


@router.post("/register", response_model=AuthResponse)
def register_user(
    payload: RegisterRequest,
    db: Annotated[Session, Depends(get_db)],
) -> AuthResponse:
    ensure_demo_user(db)
    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=422, detail="Enter a valid email address")
    existing = db.scalar(select(AppUser.id).where(AppUser.email == email))
    if existing is not None:
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    now = datetime.now(UTC)
    user = AppUser(
        email=email,
        full_name=payload.full_name.strip(),
        role=payload.role,
        password_hash=_hash_password(payload.password),
        last_login_at=now,
    )
    db.add(user)
    db.flush()
    token = _create_session(db, user)
    return AuthResponse(token=token, user=_to_user_item(user))


@router.post("/login", response_model=AuthResponse)
def login_user(
    payload: LoginRequest,
    db: Annotated[Session, Depends(get_db)],
) -> AuthResponse:
    ensure_demo_user(db)
    email = payload.email.strip().lower()
    user = db.scalar(select(AppUser).where(AppUser.email == email))
    if user is None or not _verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    user.last_login_at = datetime.now(UTC)
    token = _create_session(db, user)
    return AuthResponse(token=token, user=_to_user_item(user))


@router.get("/me", response_model=MeResponse)
def get_current_user(
    db: Annotated[Session, Depends(get_db)],
    authorization: Annotated[str | None, Header()] = None,
) -> MeResponse:
    token = _extract_bearer(authorization)
    if not token:
        raise HTTPException(status_code=401, detail="Missing session token")
    token_hash = _hash_token(token)
    row = db.execute(
        select(UserSession, AppUser)
        .join(AppUser, UserSession.user_id == AppUser.id)
        .where(UserSession.token_hash == token_hash)
    ).first()
    if row is None:
        raise HTTPException(status_code=401, detail="Invalid session token")
    session, user = row
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if expires_at < datetime.now(UTC):
        db.delete(session)
        db.commit()
        raise HTTPException(status_code=401, detail="Session expired")
    return MeResponse(user=_to_user_item(user))


@router.post("/logout")
def logout_user(
    db: Annotated[Session, Depends(get_db)],
    authorization: Annotated[str | None, Header()] = None,
) -> dict[str, bool]:
    token = _extract_bearer(authorization)
    if token:
        token_hash = _hash_token(token)
        db.execute(delete(UserSession).where(UserSession.token_hash == token_hash))
        db.commit()
    return {"ok": True}
