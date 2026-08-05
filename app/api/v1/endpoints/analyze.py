from fastapi import APIRouter, HTTPException
from app.models.decision import DecisionRequest, DecisionResponse
from app.services.decision_engine import analyze_decision_service

router = APIRouter()

@router.post("/analyze", response_model=DecisionResponse)
async def analyze_decision(request: DecisionRequest):
    if len(request.options) < 2:
        raise HTTPException(status_code=400, detail="At least 2 options are required for comparison.")
    return await analyze_decision_service(request)
