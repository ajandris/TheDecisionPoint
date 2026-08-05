"""
Main Application Entrypoint
Exposes 'app' from app.main for Uvicorn / ASGI servers.
"""
from app.main import app

__all__ = ["app"]
