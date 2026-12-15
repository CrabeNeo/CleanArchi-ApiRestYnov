"""Composition root du serveur HTTP : avec facade.py (pour le banc d'essai), le seul module
qui instancie les adapters concrets et les injecte dans les cas d'utilisation.

Lancement : uvicorn booking_service.main:app --app-dir services --port 3003 --reload
"""

from pydantic_settings import BaseSettings

from booking_service.infrastructure.http.app import build_app


class Settings(BaseSettings):  # la configuration est une entrée : on la valide
    port: int = 3003


settings = Settings()
app = build_app()
