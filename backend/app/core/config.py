from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_env: str = "development"
    app_name: str = "PilotGram"
    api_v1_prefix: str = "/api/v1"
    frontend_url: str = "https://pilotgram.vercel.app"
    cors_origins: str = "http://localhost:3000"
    enable_embedded_worker: bool = False

    jwt_secret_key: str = "change-me-in-production-min-32-chars"
    token_encryption_key: str = "change-me-fernet-or-32-byte-base64-key"

    database_url: str = "postgresql+asyncpg://instapilot:instapilot_dev_pass@localhost:5432/instapilot"
    redis_url: str = "redis://localhost:6379/0"

    default_llm_provider: str = "gemini"
    default_llm_model: str = "gemini-3.5-flash-lite"
    gemini_api_key: str = ""
    groq_api_key: str = ""

    meta_app_id: str = ""
    meta_app_secret: str = ""
    meta_verify_token: str = ""
    meta_login_config_id: str = ""
    meta_redirect_uri: str = "http://localhost:8000/api/v1/instagram/oauth/callback"

    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "https://pilotgram-api.onrender.com/api/v1/auth/google/callback"

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_reels_bucket: str = "reels-media"

    platform_admin_emails: str = "karthiksalupala@gmail.com"

    model_config = SettingsConfigDict(
        env_file="../.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def platform_admin_email_set(self) -> set[str]:
        return {
            email.strip().lower()
            for email in self.platform_admin_emails.split(",")
            if email.strip()
        }


@lru_cache
def get_settings() -> Settings:
    return Settings()
