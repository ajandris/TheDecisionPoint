import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "api_key_configured" in data

def test_analyze_two_options():
    payload = {
        "decision_query": "Should I learn Rust or Go for backend development?",
        "context": "Building high concurrency networking services.",
        "options": ["Rust", "Go"],
        "view_mode": "dashboard"
    }
    response = client.post("/api/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "refused" in data
    if not data["refused"]:
        assert data["winning_option"] in ["Rust", "Go"]
        assert len(data["options_analysis"]) == 2
        assert len(data["comparison_criteria"]) >= 3
        assert data["confidence_score"] > 0

def test_analyze_three_options():
    payload = {
        "decision_query": "Which frontend framework should our team select for the new project?",
        "context": "Large enterprise web app with rich interaction requirement.",
        "options": ["React", "Vue", "Svelte"],
        "view_mode": "comparison"
    }
    response = client.post("/api/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()
    if not data["refused"]:
        assert len(data["options_analysis"]) == 3
        option_names = [opt["option_name"] for opt in data["options_analysis"]]
        assert "React" in option_names
        assert "Vue" in option_names
        assert "Svelte" in option_names

def test_analyze_four_options():
    payload = {
        "decision_query": "Where should we host our microservices infrastructure?",
        "context": "Focusing on cost, developer experience, and scalability.",
        "options": ["AWS", "Google Cloud", "Azure", "Self-Hosted K8s"],
        "view_mode": "swot"
    }
    response = client.post("/api/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()
    if not data["refused"]:
        assert len(data["options_analysis"]) == 4

def test_analyze_unsafe_or_invalid_prompt():
    # Nonsense gibberish test
    payload = {
        "decision_query": "asdfghjkl123456",
        "context": "",
        "options": ["Option 1", "Option 2"],
        "view_mode": "dashboard"
    }
    response = client.post("/api/analyze", json=payload)
    assert response.status_code == 200
    data = response.json()
    # Failsafe refusal system should flag nonsense or provide graceful feedback
    assert "refused" in data

def test_analyze_fewer_than_two_options_error():
    payload = {
        "decision_query": "Should I buy a new laptop?",
        "options": ["Only One Option"],
        "view_mode": "dashboard"
    }
    response = client.post("/api/analyze", json=payload)
    assert response.status_code == 422 or response.status_code == 400
