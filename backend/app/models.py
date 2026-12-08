"""Modelos de la base de datos."""

from datetime import datetime

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
    true,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Module(Base):
    __tablename__ = "modules"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    title: Mapped[str] = mapped_column(String(100))
    position: Mapped[int]

    lessons: Mapped[list["Lesson"]] = relationship(
        back_populates="module",
        order_by="Lesson.position",
        cascade="all, delete-orphan",
    )


class Lesson(Base):
    __tablename__ = "lessons"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    module_id: Mapped[int] = mapped_column(ForeignKey("modules.id"), index=True)
    title: Mapped[str] = mapped_column(String(150))
    position: Mapped[int]
    theory: Mapped[str | None] = mapped_column(Text)
    example_code: Mapped[str | None] = mapped_column(Text)
    exercise: Mapped[str | None] = mapped_column(Text)
    sources: Mapped[list[dict[str, str]]] = mapped_column(JSON, default=list)
    starter: Mapped[str | None] = mapped_column(Text)
    example_stdin: Mapped[str] = mapped_column(Text, default="", server_default="")
    exercise_stdin: Mapped[str] = mapped_column(Text, default="", server_default="")
    example_in_browser: Mapped[bool] = mapped_column(default=True, server_default=true())
    checks: Mapped[list[dict[str, str]]] = mapped_column(
        JSON, default=list, server_default=text("'[]'")
    )
    assistant: Mapped[dict] = mapped_column(JSON, default=dict, server_default=text("'{}'"))
    quiz: Mapped[list[dict]] = mapped_column(JSON, default=list, server_default=text("'[]'"))
    challenge: Mapped[dict] = mapped_column(JSON, default=dict, server_default=text("'{}'"))

    module: Mapped[Module] = relationship(back_populates="lessons")


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(80))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    privacy_accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Se incrementa al cambiar la contraseña: invalida todos los tokens emitidos antes
    token_version: Mapped[int] = mapped_column(default=0, server_default="0")
    # Cuándo se demostró que el email es de quien usa la cuenta (Google o enlace de recuperación).
    # El registro con contraseña no lo verifica: ver login_google (pre-secuestro de cuentas).
    email_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class LessonProgress(Base):
    """Lección completada por un usuario (como mucho una fila por pareja)."""

    __tablename__ = "lesson_progress"
    __table_args__ = (UniqueConstraint("user_id", "lesson_id", name="uq_progress_user_lesson"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"))
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class ExerciseAttempt(Base):
    """Intento de ejercicio. Los tests se ejecutan en el navegador."""

    __tablename__ = "exercise_attempts"
    __table_args__ = (Index("ix_attempts_user_lesson", "user_id", "lesson_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"))
    code: Mapped[str] = mapped_column(Text)
    passed: Mapped[bool]
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class PasswordResetToken(Base):
    """Enlace de recuperación de contraseña. Se guarda solo el hash SHA-256 del token."""

    __tablename__ = "password_reset_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class PcapState(Base):
    """Preparación del examen PCAP (simulacros, aciertos, fichas, plan).

    Un documento JSON por usuario: el navegador lo fusiona con su copia local y lo guarda entero.
    """

    __tablename__ = "pcap_states"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    data: Mapped[dict] = mapped_column(JSON)
    # Sube en cada guardado. Quien guarda dice qué versión leyó: si otra pestaña o dispositivo
    # guardó entre medias, el servidor responde 409 en vez de pisarlo (ver app/state_documents.py)
    version: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class CourseState(Base):
    """Estado de un curso de DAW (SQL, JavaScript, Java...).

    Mismo modelo que PcapState: un documento JSON por usuario y curso, que la app fusiona con su
    copia local antes de guardarlo entero.
    """

    __tablename__ = "course_states"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    course: Mapped[str] = mapped_column(String(20), primary_key=True)
    data: Mapped[dict] = mapped_column(JSON)
    # Sube en cada guardado. Quien guarda dice qué versión leyó: si otra pestaña o dispositivo
    # guardó entre medias, el servidor responde 409 en vez de pisarlo (ver app/state_documents.py)
    version: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class AccountEvent(Base):
    """Actividad de seguridad que el usuario ve en «Mi cuenta»: inicios de sesión,
    intentos fallidos, cambios de contraseña… Solo el tipo, la fecha y el dispositivo aproximado
    («Android · Chrome»), nunca la IP. Se guardan los últimos eventos de cada usuario."""

    __tablename__ = "account_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(30))
    device: Mapped[str] = mapped_column(String(60), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class RateLimitWindow(Base):
    """Contador de intentos compartido por todas las instancias de la API (#110).

    Una fila por límite (`scope`), clave y ventana fija. La clave es un HMAC con el secreto del
    servidor: nunca se guarda el email ni la IP en claro. Las ventanas viejas se borran solas."""

    __tablename__ = "rate_limits"

    scope: Mapped[str] = mapped_column(String(20), primary_key=True)
    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    window_start: Mapped[int] = mapped_column(BigInteger, primary_key=True)  # segundos Unix
    count: Mapped[int] = mapped_column(Integer)


class Entitlement(Base):
    """Derecho de acceso concedido a un usuario por una fuente comercial o administrativa."""

    __tablename__ = "entitlements"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "feature_key", "source", "source_ref", name="uq_entitlement_source"
        ),
        Index("ix_entitlements_user_feature", "user_id", "feature_key"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    feature_key: Mapped[str] = mapped_column(String(80))
    # Valores previstos: manual, stripe, academy, promotion. No se confía en ellos desde el cliente.
    source: Mapped[str] = mapped_column(String(20))
    source_ref: Mapped[str] = mapped_column(String(160), default="", server_default="")
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class VerifiedExam(Base):
    """Simulacro del PCAP elegido, cronometrado y corregido por el servidor (#109).

    El resto del progreso lo calcula el navegador y es orientativo. Este sí se puede comprobar: las
    preguntas las elige el servidor, la hora de inicio es la suya y la nota la pone él al corregir.
    Estados: `open` (en curso), `finished` (corregido), `expired` (entregado fuera de tiempo) y
    `abandoned` (se empezó otro sin entregarlo)."""

    __tablename__ = "verified_exams"
    __table_args__ = (Index("ix_verified_exams_user_started", "user_id", "started_at"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    exam_code: Mapped[str] = mapped_column(String(20))
    question_ids: Mapped[list] = mapped_column(JSON)
    status: Mapped[str] = mapped_column(String(10), default="open", server_default="open")
    answers: Mapped[dict | None] = mapped_column(JSON)
    correct: Mapped[int | None] = mapped_column(Integer)
    score: Mapped[int | None] = mapped_column(Integer)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class AiFeedback(Base):
    """Valoración «¿Te ha ayudado?» de una respuesta de Milo (fase 6 del contrato con NEXARO).

    Sin user_id a propósito: sirve para medir la calidad del tutor, no para seguir al alumno. Que
    solo valore quien recibió la respuesta, y una vez, lo garantizan el token firmado y el
    `request_id` único."""

    __tablename__ = "ai_feedback"

    id: Mapped[int] = mapped_column(primary_key=True)
    request_id: Mapped[str] = mapped_column(String(36), unique=True)
    mode: Mapped[str] = mapped_column(String(20))
    helpful: Mapped[bool] = mapped_column(Boolean)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
