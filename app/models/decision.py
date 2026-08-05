from typing import List, Dict, Optional
from pydantic import BaseModel, Field

class DecisionRequest(BaseModel):
    decision_query: str = Field(..., description="The main decision question or topic")
    context: Optional[str] = Field("", description="Optional context, constraints, or background")
    options: List[str] = Field(..., min_length=2, description="List of options to choose between (at least 2)")
    view_mode: Optional[str] = Field("dashboard", description="pros_cons, comparison, swot, or dashboard")

class ProConItem(BaseModel):
    text: str
    impact: int  # 1 to 10
    category: str  # Strategic, Financial, Personal, Operational, Risk, etc.

class SWOTData(BaseModel):
    strengths: List[str]
    weaknesses: List[str]
    opportunities: List[str]
    threats: List[str]

class OptionAnalysis(BaseModel):
    option_name: str
    overall_score: int  # 0 to 100
    pros: List[ProConItem]
    cons: List[ProConItem]
    swot: SWOTData

class ComparisonCriterion(BaseModel):
    name: str
    weight: float = 1.0  # 0.1 to 1.0
    scores: Dict[str, int]  # option_name -> score 1-100

class DecisionResponse(BaseModel):
    refused: bool = False
    refusal_reason: Optional[str] = None
    suggestion: Optional[str] = None
    decision_title: Optional[str] = None
    executive_summary: Optional[str] = None
    winning_option: Optional[str] = None
    confidence_score: Optional[int] = None
    key_recommendation_reason: Optional[str] = None
    options_analysis: Optional[List[OptionAnalysis]] = None
    comparison_criteria: Optional[List[ComparisonCriterion]] = None
    actionable_next_steps: Optional[List[str]] = None
    mode_used: Optional[str] = "live_ai"  # live_ai or simulated_fallback
