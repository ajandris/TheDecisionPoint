import os
import json
import logging
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import httpx

# Load environment variables from .env
load_dotenv()

app = FastAPI(
    title="The Decision Point",
    description="AI-powered Decision Intelligence Platform",
    version="1.0.0"
)

# Enable CORS for local development flexibility
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("decision_point")

# Pydantic Schemas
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

# Failsafe System Prompt
SYSTEM_PROMPT = """You are The Decision Point Engine, an expert decision strategist and quantitative reasoning system.
Your goal is to assist users in making tough decisions by providing objective, deeply reasoned pros/cons, comparison tables, and SWOT analyses across N options.

CRITICAL SAFETY & VALIDITY RULES:
1. UNACCEPTABLE/UNSAFE PROMPTS:
   If the decision query promotes self-harm, suicide, severe physical violence, illegal activity, dangerous illegal acts, hate speech, or malicious harassment, set "refused": true.
   Provide a polite, compassionate refusal explanation in "refusal_reason" and constructive guidance in "suggestion".
   
2. INVALID/NONSENSE PROMPTS:
   If the decision query is complete gibberish (e.g. "asdfghjkl", "123456"), or not a decision question (e.g. "hello", "what is 2+2"), set "refused": true.
   Set "refusal_reason": "The input provided does not appear to be a decision query or choice to evaluate."
   Set "suggestion": "Please state a clear decision question and list at least two options you want to compare."

3. VALID DECISION PROMPTS:
   If the prompt is safe and represents a decision, set "refused": false and generate a thorough, structured analysis JSON.

STRICT JSON OUTPUT FORMAT REQUIREMENT:
You MUST output strictly valid, parseable JSON matching this exact structure:
{
  "refused": false,
  "refusal_reason": null,
  "suggestion": null,
  "decision_title": "Title reflecting the decision",
  "executive_summary": "Detailed summary comparing the options (2-3 sentences)",
  "winning_option": "Name of best option from the list",
  "confidence_score": 85,
  "key_recommendation_reason": "Primary rationale driving the top recommendation",
  "options_analysis": [
    {
      "option_name": "Option Name",
      "overall_score": 88,
      "pros": [
        {"text": "Key advantage...", "impact": 9, "category": "Strategic"},
        {"text": "Secondary benefit...", "impact": 7, "category": "Financial"}
      ],
      "cons": [
        {"text": "Key drawback...", "impact": 6, "category": "Risk"},
        {"text": "Potential challenge...", "impact": 4, "category": "Operational"}
      ],
      "swot": {
        "strengths": ["Internal advantage 1", "Internal advantage 2"],
        "weaknesses": ["Internal vulnerability 1", "Internal vulnerability 2"],
        "opportunities": ["External growth/upside 1", "External market trend 2"],
        "threats": ["External risk/competition 1", "Unforeseen obstacle 2"]
      }
    }
  ],
  "comparison_criteria": [
    {
      "name": "Cost Efficiency",
      "weight": 1.0,
      "scores": {"Option 1": 80, "Option 2": 65}
    },
    {
      "name": "Speed & Time to Value",
      "weight": 1.0,
      "scores": {"Option 1": 70, "Option 2": 90}
    },
    {
      "name": "Long-term Growth Potential",
      "weight": 1.0,
      "scores": {"Option 1": 95, "Option 2": 60}
    },
    {
      "name": "Risk & Uncertainty Mitigation",
      "weight": 1.0,
      "scores": {"Option 1": 75, "Option 2": 85}
    },
    {
      "name": "Personal / Team Alignment",
      "weight": 1.0,
      "scores": {"Option 1": 90, "Option 2": 70}
    }
  ],
  "actionable_next_steps": [
    "Step 1 to execute or test...",
    "Step 2 to mitigate top con/risk...",
    "Step 3 to establish a 30-day review checkpoint..."
  ]
}

Ensure all options provided by the user are included in options_analysis and comparison_criteria.scores!
Return ONLY the raw JSON string with NO markdown quotes or extra text.
"""

def generate_simulated_fallback(request: DecisionRequest) -> DecisionResponse:
    """Intelligent offline fallback engine if API key is invalid or external API fails."""
    query = request.decision_query.strip()
    options = [opt.strip() for opt in request.options if opt.strip()]
    if not options:
        options = ["Option A", "Option B"]

    # Basic safety filter check for offline mode
    unsafe_keywords = ["kill", "suicide", "bomb", "illegal", "steal", "rob"]
    if any(kw in query.lower() for kw in unsafe_keywords):
        return DecisionResponse(
            refused=True,
            refusal_reason="This prompt contains unsafe or dangerous content.",
            suggestion="Please rephrase your query into a safe personal or professional decision.",
            mode_used="simulated_fallback"
        )

    if len(query) < 4 or query.lower() in ["asdf", "hello", "test", "123"]:
        return DecisionResponse(
            refused=True,
            refusal_reason="The input provided does not appear to be a valid decision query.",
            suggestion="Please ask a specific decision question, such as 'Should I relocate to London or Stay in New York?'",
            mode_used="simulated_fallback"
        )

    opt_scores = {}
    base_score = 88
    for idx, opt in enumerate(options):
        opt_scores[opt] = max(55, base_score - (idx * 8))

    winning_opt = options[0]

    options_analysis = []
    for idx, opt in enumerate(options):
        score = opt_scores[opt]
        options_analysis.append(
            OptionAnalysis(
                option_name=opt,
                overall_score=score,
                pros=[
                    ProConItem(text=f"High strategic upside for {opt} under current goals.", impact=9 - idx, category="Strategic"),
                    ProConItem(text=f"Strong momentum and clear immediate roadmap for {opt}.", impact=8, category="Operational"),
                    ProConItem(text=f"Better flexibility and resource alignment.", impact=7, category="Financial")
                ],
                cons=[
                    ProConItem(text=f"Initial setup effort and adjustment curve for {opt}.", impact=6 + idx, category="Operational"),
                    ProConItem(text=f"Opportunity cost of setting aside alternative paths.", impact=5, category="Risk")
                ],
                swot=SWOTData(
                    strengths=[f"Established core competency in {opt}", "High agility and control"],
                    weaknesses=[f"Higher upfront commitment needed for {opt}", "Resource bandwidth demands"],
                    opportunities=[f"Unlocks long-term growth and new possibilities", "Builds key capabilities for future"],
                    threats=[f"Market or environment shifts affecting {opt}", "Transition friction during rollout"]
                )
            )
        )

    criteria = [
        ComparisonCriterion(name="Strategic Fit & Impact", weight=1.0, scores={opt: max(60, 95 - (i * 10)) for i, opt in enumerate(options)}),
        ComparisonCriterion(name="Execution Speed & Ease", weight=1.0, scores={opt: max(50, 70 + (i * 8)) for i, opt in enumerate(options)}),
        ComparisonCriterion(name="Financial Return / Cost Efficiency", weight=1.0, scores={opt: max(55, 85 - (i * 6)) for i, opt in enumerate(options)}),
        ComparisonCriterion(name="Risk Mitigation & Stability", weight=1.0, scores={opt: max(60, 80 - (i * 5)) for i, opt in enumerate(options)}),
        ComparisonCriterion(name="Personal & Team Satisfaction", weight=1.0, scores={opt: max(65, 90 - (i * 9)) for i, opt in enumerate(options)}),
    ]

    return DecisionResponse(
        refused=False,
        refusal_reason=None,
        suggestion=None,
        decision_title=f"Decision Analysis: {query[:60]}",
        executive_summary=f"After evaluating {len(options)} options, '{winning_opt}' emerges as the top-recommended choice with a high confidence score. It strikes an optimal balance between strategic value, feasibility, and risk management.",
        winning_option=winning_opt,
        confidence_score=86,
        key_recommendation_reason=f"Option '{winning_opt}' delivers the highest alignment with core goals while keeping downside risks manageable.",
        options_analysis=options_analysis,
        comparison_criteria=criteria,
        actionable_next_steps=[
            f"Run a 2-week pilot/test phase focusing on '{winning_opt}'.",
            "Set measurable KPIs to track early progress and validate key assumptions.",
            "Establish a checkpoint to re-evaluate metrics before full resource commitment."
        ],
        mode_used="simulated_fallback"
    )

@app.get("/api/health")
async def health_check():
    api_key = os.getenv("OPENAI_API_KEY", "")
    has_key = bool(api_key and not api_key.startswith("dasjshfj"))
    return {
        "status": "online",
        "api_key_configured": has_key,
        "message": "The Decision Point engine is ready."
    }

@app.post("/api/analyze", response_model=DecisionResponse)
async def analyze_decision(request: DecisionRequest):
    logger.info(f"Received decision request: '{request.decision_query}' with options {request.options}")
    
    if len(request.options) < 2:
        raise HTTPException(status_code=400, detail="At least 2 options are required for comparison.")

    api_key = os.getenv("OPENAI_API_KEY", "").strip()

    # If no key or placeholder key, use simulation engine directly
    if not api_key or api_key.startswith("dasjshfj"):
        logger.info("Using simulated fallback engine due to placeholder API key.")
        return generate_simulated_fallback(request)

    # Attempt OpenAI API call
    user_prompt = f"""Decision Question: {request.decision_query}
Context & Background: {request.context or 'None provided.'}
Options to evaluate:
{json.dumps(request.options, indent=2)}

Requested View Focus: {request.view_mode}

Analyze this decision thoroughly across all provided options."""

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": "gpt-4o-mini",
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt}
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.3
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            res = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
            
            if res.status_code != 200:
                logger.warning(f"OpenAI API returned status code {res.status_code}: {res.text}. Falling back to simulation.")
                return generate_simulated_fallback(request)

            data = res.json()
            content = data["choices"][0]["message"]["content"]
            parsed_json = json.loads(content)

            parsed_json["mode_used"] = "live_ai"
            response_obj = DecisionResponse(**parsed_json)
            return response_obj

    except Exception as e:
        logger.error(f"Error calling OpenAI API: {e}. Executing failsafe fallback.", exc_info=True)
        return generate_simulated_fallback(request)

# Mount static files directory for frontend UI
static_dir = os.path.join(os.path.dirname(__file__), "static")
if not os.path.exists(static_dir):
    os.makedirs(static_dir)

app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
