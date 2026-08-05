# The Decision Point ⚖️

> **AI-Powered Decision Intelligence Platform**  
> Compare options, evaluate weighted pros & cons, build multi-criteria matrices, and generate SWOT breakdowns with AI precision.  
> *This is a Google AI Professional course example's The Tiebreaker adaptation.*

---

## ✨ Features

- **🎯 AI Decision Engine**: Powered by OpenAI (`gpt-4o-mini`) using strict JSON schema enforcement for reliable analytical breakdowns.
- **🛡️ Input Safety & Validation Shield**: Automatically evaluates decision prompts for safety and validity. Unsafe or nonsensical queries receive helpful, polite refusal guidance.
- **🔀 Dynamic Multi-Option Support**: Compare 2 to 6+ choices simultaneously (e.g. Option A vs Option B vs Option C).
- **📊 Interactive Dashboard Views**:
  - **🏆 Executive Winner Banner**: AI Top Recommendation, confidence score (0-100%), executive summary, and primary rationale.
  - **⚖️ Pros & Cons Grid**: Side-by-side green (+ advantage) and red (- drawback) impact cards per option.
  - **📑 Multi-Criteria Comparison Matrix**: N-column responsive table comparing options against custom dimensions (Cost, Speed, Risk, Strategic Fit) with score heatmaps.
  - **🧩 SWOT Quadrants**: Interactive 2x2 grid (Strengths, Weaknesses, Opportunities, Threats) tailored per choice.
  - **🚀 Actionable Next Steps**: Step-by-step roadmap for testing and implementing your decision.
- **🎛️ Live Sensitivity Weight Tuner**: Adjust criteria weights (0.1x to 2.0x) live to see option scores recalculate instantly in real time.
- **⚡ Failsafe Offline Simulation Engine**: Includes a fallback decision generator so the application functions seamlessly even without an active API key.
- **📂 Saved History & Export Options**: Save past decisions in browser `localStorage`, export as formatted Markdown reports, download raw JSON data, or print clean PDF summaries.

---

## 📁 Project Structure

Built using the official, modular **FastAPI** application layout:

```text
the_decision_point/
├── app/
│   ├── __init__.py           # Application package marker
│   ├── main.py               # FastAPI app instance, CORS middleware & static file mounting
│   ├── config.py             # Settings class loading environment variables from .env
│   ├── models/               # Pydantic data schemas
│   │   ├── __init__.py
│   │   └── decision.py       # Request & response models
│   ├── services/             # Core business logic & AI engines
│   │   ├── __init__.py
│   │   └── decision_engine.py# System prompt, OpenAI API integration & fallback engine
│   └── api/                  # API routers
│       └── v1/
│           ├── router.py     # Aggregated v1 API router
│           └── endpoints/
│               ├── health.py  # GET /api/health
│               └── analyze.py # POST /api/analyze
├── static/                   # Web UI frontend
│   ├── index.html            # Main HTML layout
│   ├── css/styles.css        # Glassmorphism design system & styles
│   └── js/app.js             # Interactive client-side application logic
├── tests/                    # Automated test suite
│   └── test_api.py           # Pytest unit & integration tests
├── .env                      # Environment configuration
├── main.py                   # Root entrypoint re-exporting app for uvicorn
└── requirements.txt          # Python dependency manifest
```

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- **Python 3.10+**
- **pip**

### 2. Installation
Clone the repository and set up a virtual environment:

```bash
# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Environment Setup
Create or edit the `.env` file in the project root:

```env
OPENAI_API_KEY=your_actual_openai_api_key_here
```
*(Note: If no API key is provided, the engine will run in Smart Simulation Mode).*

### 4. Running the Web Server
Launch the FastAPI application with Uvicorn:

```bash
uvicorn main:app --reload --port 8000
```

Open your browser and navigate to:  
👉 **[http://localhost:8000](http://localhost:8000)**

---

## 🧪 Running Tests

Execute the automated pytest test suite in the `./tests/` directory:

```bash
pytest tests/
```

All 6 endpoints and fallback validation tests will run automatically.

---

## 📜 License
MIT License. Created & developed for **The Decision Point**.
