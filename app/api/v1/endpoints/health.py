from fastapi import APIRouter
from app.config import settings

router = APIRouter()

@router.get("/health")
async def health_check():
    return {
        "status": "online",
        "api_key_configured": settings.has_valid_api_key,
        "message": "The Decision Point engine is ready."
    }
