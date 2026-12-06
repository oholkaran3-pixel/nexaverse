"""Centralized application configuration for NexaVerse."""

import os
import secrets
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "NexaVerse – 3D AI Smart Ecosystem API"
    app_version: str = "1.0.0"
    environment: str = "development"
    secret_key: str = os.environ.get("NEXAVERSE_SECRET_KEY", secrets.token_urlsafe(32))
    token_expire_minutes: int = 120
    database_path: str = os.environ.get("NEXAVERSE_DB_PATH", "nexaverse.db")
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ]
    max_upload_bytes: int = 1_048_576  # 1 MB
    allowed_upload_extensions: set[str] = {".csv", ".json"}
    rate_limit_requests: int = 120
    rate_limit_window_seconds: int = 60

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
