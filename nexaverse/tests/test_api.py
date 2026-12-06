import os, pytest
from fastapi.testclient import TestClient
os.environ["ADMIN_EMAIL"] = "admin@x.io"
@pytest.fixture()
def c(tmp_path, monkeypatch):
    monkeypatch.setenv("NEXA_DB", str(tmp_path / "t.db"))
    from app import main; main.FAILS.clear()
    with TestClient(main.app) as cl: yield cl
def tok(c, email="u@x.io", pw="password1"):
    c.post("/api/register", json={"email": email, "name": "U", "password": pw})
    return {"Authorization": "Bearer " + c.post("/api/login", json={"email": email, "password": pw}).json()["token"]}
def test_health(c): assert c.get("/api/health").json()["status"] == "ok"
def test_register_validation(c):
    assert c.post("/api/register", json={"email": "bad", "name": "U", "password": "password1"}).status_code == 422
    assert c.post("/api/register", json={"email": "a@b.co", "name": "U", "password": "short"}).status_code == 422
def test_duplicate(c):
    tok(c); assert c.post("/api/register", json={"email": "u@x.io", "name": "U", "password": "password1"}).status_code == 409
def test_unauth(c):
    for p in ("/api/me", "/api/buildings", "/api/report.csv"): assert c.get(p).status_code == 401
    assert c.get("/api/me", headers={"Authorization": "Bearer x.y"}).status_code == 401
def test_login_bad_and_ratelimit(c):
    tok(c)
    for _ in range(5): assert c.post("/api/login", json={"email": "u@x.io", "password": "nope"}).status_code == 401
    assert c.post("/api/login", json={"email": "u@x.io", "password": "password1"}).status_code == 429
def test_data_and_assistant(c):
    h = tok(c); b = c.get("/api/buildings", headers=h).json()
    assert b["simulated"] and len(b["buildings"]) == 6
    assert len(c.get("/api/trend/energy", headers=h).json()["points"]) == 30
    assert c.get("/api/trend/evil", headers=h).status_code == 404
    assert "energy" in c.post("/api/assistant", json={"question": "energy?"}, headers=h).json()["answer"]
    assert c.post("/api/assistant", json={"question": ""}, headers=h).status_code == 422
def test_report(c):
    r = c.get("/api/report.csv", headers=tok(c)); assert "SIMULATED" in r.text
def test_settings(c):
    h = tok(c); assert c.put("/api/me/settings", json={"theme": "light"}, headers=h).status_code == 200
    assert c.get("/api/me", headers=h).json()["settings"]["theme"] == "light"
    assert c.put("/api/me/settings", json={"theme": "x"}, headers=h).status_code == 422
def test_admin_authz(c):
    assert c.get("/api/admin/users", headers=tok(c)).status_code == 403
    assert c.post("/api/admin/reseed", headers=tok(c, "u2@x.io")).status_code == 403
    a = tok(c, "admin@x.io"); assert c.get("/api/admin/users", headers=a).status_code == 200
    assert c.post("/api/admin/reseed", headers=a).status_code == 200
