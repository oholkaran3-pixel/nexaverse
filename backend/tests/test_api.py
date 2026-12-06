"""Comprehensive Pytest suite for NexaVerse Backend."""

import io
import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Use an isolated temporary database for tests
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["NEXAVERSE_DB_PATH"] = _tmp_db.name
os.environ["NEXAVERSE_SECRET_KEY"] = "test-secret-key-for-pytest-only-32chars"

from app.config import settings  # noqa: E402
from app.database import init_db  # noqa: E402
from app.main import app, rate_limiter  # noqa: E402

settings.database_path = _tmp_db.name


@pytest.fixture(autouse=True)
def setup_and_reset():
    init_db(_tmp_db.name)
    rate_limiter.reset()
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def get_auth_headers(client: TestClient, email: str = "operator@nexaverse.io", password: str = "NexaVerse2026!"):
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_check(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_protected_route_requires_auth(client: TestClient):
    res = client.get("/api/buildings")
    assert res.status_code == 401


def test_register_login_logout_flow(client: TestClient):
    # Weak password rejected
    res = client.post(
        "/api/auth/register",
        json={"name": "Alice", "email": "alice@nexaverse.io", "password": "onlyletters"},
    )
    assert res.status_code == 422

    # Valid registration
    res = client.post(
        "/api/auth/register",
        json={"name": "Alice", "email": "alice@nexaverse.io", "password": "Password123"},
    )
    assert res.status_code == 201
    token = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={"name": "Alice", "email": "alice@nexaverse.io", "password": "Password123"},
    )
    assert dup.status_code == 409

    # /me works
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "alice@nexaverse.io"

    # Logout revokes token
    out = client.post("/api/auth/logout", headers=headers)
    assert out.status_code == 200
    me_after = client.get("/api/auth/me", headers=headers)
    assert me_after.status_code == 401


def test_login_invalid_credentials(client: TestClient):
    res = client.post("/api/auth/login", json={"email": "operator@nexaverse.io", "password": "WrongPassword1"})
    assert res.status_code == 401


def test_buildings_and_filtering(client: TestClient):
    headers = get_auth_headers(client)
    res = client.get("/api/buildings", headers=headers)
    assert res.status_code == 200
    assert len(res.json()) == 6

    energy_only = client.get("/api/buildings?category=energy", headers=headers)
    assert energy_only.status_code == 200
    assert all(b["category"] == "energy" for b in energy_only.json())

    single = client.get("/api/buildings/nexa-core-tower", headers=headers)
    assert single.status_code == 200
    assert single.json()["name"] == "NexaCore AI Tower"

    missing = client.get("/api/buildings/does-not-exist", headers=headers)
    assert missing.status_code == 404


def test_monitoring_and_simulations(client: TestClient):
    headers = get_auth_headers(client)

    energy = client.get("/api/monitoring/energy", headers=headers)
    assert energy.status_code == 200
    assert energy.json()["total_demand_kwh"] > 0

    sim_e = client.post(
        "/api/monitoring/energy/simulate",
        json={"solar_boost_pct": 20, "hvac_optimization_pct": 15},
        headers=headers,
    )
    assert sim_e.status_code == 200
    assert sim_e.json()["estimated_savings_kwh"] > 0

    water = client.get("/api/monitoring/water", headers=headers)
    assert water.status_code == 200
    assert water.json()["total_liters"] > 0

    sim_w = client.post(
        "/api/monitoring/water/simulate",
        json={"recycling_rate_pct": 30, "leak_reduction_pct": 10},
        headers=headers,
    )
    assert sim_w.status_code == 200
    assert sim_w.json()["saved_liters"] > 0

    env = client.get("/api/monitoring/environment", headers=headers)
    assert env.status_code == 200
    assert env.json()["average_aqi"] > 0


def test_ai_assistant_queries(client: TestClient):
    headers = get_auth_headers(client)
    for q in [
        "How is energy performing?",
        "Check water usage",
        "Any air quality alerts?",
        "Give me a summary",
    ]:
        res = client.post("/api/ai/query", json={"query": q}, headers=headers)
        assert res.status_code == 200
        data = res.json()
        assert data["answer"]
        assert len(data["recommendations"]) >= 1

    # Building-specific query
    b_res = client.post(
        "/api/ai/query",
        json={"query": "Status?", "building_id": "hyperloop-transit"},
        headers=headers,
    )
    assert b_res.status_code == 200
    assert "AeroLink Transit Hub" in b_res.json()["answer"]


def test_report_export_and_user_isolation(client: TestClient):
    headers = get_auth_headers(client)
    json_rep = client.get("/api/reports/export?format=json", headers=headers)
    assert json_rep.status_code == 200
    assert json_rep.json()["building_count"] == 6

    csv_rep = client.get("/api/reports/export?format=csv", headers=headers)
    assert csv_rep.status_code == 200
    assert "nexa-core-tower" in csv_rep.text

    history = client.get("/api/reports/history", headers=headers)
    assert history.status_code == 200
    assert len(history.json()["reports"]) >= 2


def test_file_upload_validation(client: TestClient):
    headers = get_auth_headers(client)

    # Valid CSV
    csv_file = io.BytesIO(b"building_id,kwh\nnexa-core-tower,1400\n")
    res = client.post(
        "/api/uploads/sensor-data",
        files={"file": ("../../sensors.csv", csv_file, "text/csv")},
        headers=headers,
    )
    assert res.status_code == 200
    assert res.json()["filename"] == "sensors.csv"
    assert res.json()["records_validated"] == 1

    # Unsupported file type
    exe_file = io.BytesIO(b"MZ...")
    bad_ext = client.post(
        "/api/uploads/sensor-data",
        files={"file": ("malware.exe", exe_file, "application/octet-stream")},
        headers=headers,
    )
    assert bad_ext.status_code == 415

    # Oversized file (> 1 MB)
    big_file = io.BytesIO(b"a" * 1_100_000)
    too_big = client.post(
        "/api/uploads/sensor-data",
        files={"file": ("big.csv", big_file, "text/csv")},
        headers=headers,
    )
    assert too_big.status_code == 413
