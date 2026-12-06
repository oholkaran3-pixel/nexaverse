"""NexaVerse FastAPI application."""

import csv
import io
import json
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, File, HTTPException, Query, Request, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .ai_engine import generate_ai_response
from .config import settings
from .database import get_connection, init_db
from .models import (
    AIQueryRequest,
    AIQueryResponse,
    AuthResponse,
    Building,
    EnergySimulationRequest,
    LoginRequest,
    RegisterRequest,
    UserPublic,
    WaterSimulationRequest,
)
from .security import (
    RateLimiter,
    create_access_token,
    decode_access_token,
    hash_password,
    sanitize_filename,
    sanitize_text,
    verify_password,
)

rate_limiter = RateLimiter(settings.rate_limit_requests, settings.rate_limit_window_seconds)
bearer_scheme = HTTPBearer(auto_error=False)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def security_headers_and_rate_limit(request: Request, call_next):
    client_ip = request.client.host if request.client else "unknown"
    if not rate_limiter.is_allowed(client_ip):
        return Response(
            content=json.dumps({"detail": "Rate limit exceeded. Please try again later."}),
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            media_type="application/json",
        )
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> UserPublic:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

    with get_connection() as conn:
        revoked = conn.execute("SELECT 1 FROM revoked_tokens WHERE token = ?", (token,)).fetchone()
        if revoked:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token has been revoked")

        row = conn.execute(
            "SELECT id, name, email, role FROM users WHERE email = ?", (payload["sub"],)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    return UserPublic(id=row["id"], name=row["name"], email=row["email"], role=row["role"])


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": settings.app_name, "version": settings.app_version}


@app.post("/api/auth/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest):
    clean_name = sanitize_text(req.name, max_length=80)
    email = req.email.lower().strip()
    pw_hash = hash_password(req.password)

    with get_connection() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")
        cur = conn.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'operator')",
            (clean_name, email, pw_hash),
        )
        user_id = cur.lastrowid

    token = create_access_token(subject=email, role="operator")
    return AuthResponse(
        access_token=token,
        user=UserPublic(id=user_id, name=clean_name, email=email, role="operator"),
    )


@app.post("/api/auth/login", response_model=AuthResponse)
def login(req: LoginRequest):
    email = req.email.lower().strip()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, name, email, password_hash, role FROM users WHERE email = ?", (email,)
        ).fetchone()

    if not row or not verify_password(req.password, row["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    token = create_access_token(subject=row["email"], role=row["role"])
    return AuthResponse(
        access_token=token,
        user=UserPublic(id=row["id"], name=row["name"], email=row["email"], role=row["role"]),
    )


@app.post("/api/auth/logout")
def logout(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    _: UserPublic = Depends(get_current_user),
):
    if credentials:
        with get_connection() as conn:
            conn.execute("INSERT OR IGNORE INTO revoked_tokens (token) VALUES (?)", (credentials.credentials,))
    return {"message": "Logged out successfully"}


@app.get("/api/auth/me", response_model=UserPublic)
def me(current_user: UserPublic = Depends(get_current_user)):
    return current_user


@app.get("/api/buildings", response_model=list[Building])
def list_buildings(
    category: str | None = Query(default=None),
    _: UserPublic = Depends(get_current_user),
):
    with get_connection() as conn:
        if category and category != "all":
            rows = conn.execute("SELECT * FROM buildings WHERE category = ?", (category,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM buildings").fetchall()
    return [Building(**dict(r)) for r in rows]


@app.get("/api/buildings/{building_id}", response_model=Building)
def get_building(building_id: str, _: UserPublic = Depends(get_current_user)):
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM buildings WHERE id = ?", (building_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Building not found")
    return Building(**dict(row))


@app.get("/api/monitoring/energy")
def get_energy_monitoring(
    category: str | None = Query(default=None),
    _: UserPublic = Depends(get_current_user),
):
    with get_connection() as conn:
        if category and category != "all":
            rows = conn.execute("SELECT * FROM buildings WHERE category = ?", (category,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM buildings").fetchall()
    buildings = [dict(r) for r in rows]
    total_demand = round(sum(b["energy_kwh"] for b in buildings), 2)
    total_solar = round(sum(b["solar_generation_kw"] for b in buildings), 2)
    return {
        "total_demand_kwh": total_demand,
        "total_solar_kw": total_solar,
        "net_grid_kwh": round(max(0.0, total_demand - total_solar), 2),
        "buildings": [
            {
                "id": b["id"],
                "name": b["name"],
                "category": b["category"],
                "energy_kwh": b["energy_kwh"],
                "solar_generation_kw": b["solar_generation_kw"],
            }
            for b in buildings
        ],
    }


@app.post("/api/monitoring/energy/simulate")
def simulate_energy(req: EnergySimulationRequest, _: UserPublic = Depends(get_current_user)):
    with get_connection() as conn:
        if req.building_id:
            rows = conn.execute("SELECT * FROM buildings WHERE id = ?", (req.building_id,)).fetchall()
            if not rows:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Building not found")
        else:
            rows = conn.execute("SELECT * FROM buildings").fetchall()

    buildings = [dict(r) for r in rows]
    baseline_demand = sum(b["energy_kwh"] for b in buildings)
    baseline_solar = sum(b["solar_generation_kw"] for b in buildings)
    projected_demand = round(baseline_demand * (1 - req.hvac_optimization_pct / 100.0), 2)
    projected_solar = round(baseline_solar * (1 + req.solar_boost_pct / 100.0), 2)
    savings_kwh = round((baseline_demand - projected_demand) + (projected_solar - baseline_solar), 2)
    return {
        "baseline_demand_kwh": round(baseline_demand, 2),
        "projected_demand_kwh": projected_demand,
        "baseline_solar_kw": round(baseline_solar, 2),
        "projected_solar_kw": projected_solar,
        "estimated_savings_kwh": savings_kwh,
    }


@app.get("/api/monitoring/water")
def get_water_monitoring(
    category: str | None = Query(default=None),
    _: UserPublic = Depends(get_current_user),
):
    with get_connection() as conn:
        if category and category != "all":
            rows = conn.execute("SELECT * FROM buildings WHERE category = ?", (category,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM buildings").fetchall()
    buildings = [dict(r) for r in rows]
    total_liters = round(sum(b["water_liters"] for b in buildings), 2)
    alerts = [
        {"building_id": b["id"], "building_name": b["name"], "water_liters": b["water_liters"]}
        for b in buildings
        if b["water_liters"] > 15000
    ]
    return {
        "total_liters": total_liters,
        "high_usage_alerts": alerts,
        "buildings": [
            {
                "id": b["id"],
                "name": b["name"],
                "category": b["category"],
                "water_liters": b["water_liters"],
            }
            for b in buildings
        ],
    }


@app.post("/api/monitoring/water/simulate")
def simulate_water(req: WaterSimulationRequest, _: UserPublic = Depends(get_current_user)):
    with get_connection() as conn:
        if req.building_id:
            rows = conn.execute("SELECT * FROM buildings WHERE id = ?", (req.building_id,)).fetchall()
            if not rows:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Building not found")
        else:
            rows = conn.execute("SELECT * FROM buildings").fetchall()

    baseline_liters = sum(dict(r)["water_liters"] for r in rows)
    reduction_factor = (req.recycling_rate_pct * 0.5 + req.leak_reduction_pct) / 100.0
    projected_liters = round(baseline_liters * max(0.1, 1 - reduction_factor), 2)
    return {
        "baseline_liters": round(baseline_liters, 2),
        "projected_liters": projected_liters,
        "saved_liters": round(baseline_liters - projected_liters, 2),
    }


@app.get("/api/monitoring/environment")
def get_environment_monitoring(_: UserPublic = Depends(get_current_user)):
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM buildings").fetchall()
    buildings = [dict(r) for r in rows]
    avg_aqi = round(sum(b["aqi"] for b in buildings) / len(buildings), 1) if buildings else 0.0
    avg_temp = round(sum(b["temperature_c"] for b in buildings) / len(buildings), 1) if buildings else 0.0
    return {
        "average_aqi": avg_aqi,
        "average_temperature_c": avg_temp,
        "buildings": [
            {
                "id": b["id"],
                "name": b["name"],
                "aqi": b["aqi"],
                "temperature_c": b["temperature_c"],
                "humidity_pct": b["humidity_pct"],
                "status": b["status"],
            }
            for b in buildings
        ],
    }


@app.post("/api/ai/query", response_model=AIQueryResponse)
def query_ai(req: AIQueryRequest, _: UserPublic = Depends(get_current_user)):
    clean_query = sanitize_text(req.query, max_length=500)
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM buildings").fetchall()
    buildings = [dict(r) for r in rows]
    result = generate_ai_response(clean_query, buildings, req.building_id)
    return AIQueryResponse(**result)


@app.get("/api/reports/export")
def export_report(
    format: Literal["json", "csv"] = Query(default="json"),
    current_user: UserPublic = Depends(get_current_user),
):
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM buildings").fetchall()
        conn.execute(
            "INSERT INTO user_reports (user_id, title, format) VALUES (?, ?, ?)",
            (current_user.id, "NexaVerse Ecosystem Telemetry Report", format),
        )
    buildings = [dict(r) for r in rows]

    if format == "csv":
        output = io.StringIO()
        fieldnames = [
            "id",
            "name",
            "category",
            "energy_kwh",
            "water_liters",
            "aqi",
            "temperature_c",
            "humidity_pct",
            "solar_generation_kw",
            "status",
        ]
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        for b in buildings:
            writer.writerow({k: b[k] for k in fieldnames})
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="nexaverse-report.csv"'},
        )

    payload = {
        "generated_for": current_user.email,
        "building_count": len(buildings),
        "buildings": buildings,
    }
    return Response(
        content=json.dumps(payload, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="nexaverse-report.json"'},
    )


@app.get("/api/reports/history")
def report_history(current_user: UserPublic = Depends(get_current_user)):
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT id, title, format, created_at FROM user_reports WHERE user_id = ? ORDER BY id DESC LIMIT 20",
            (current_user.id,),
        ).fetchall()
    return {"reports": [dict(r) for r in rows]}


@app.post("/api/uploads/sensor-data")
async def upload_sensor_data(
    file: UploadFile = File(...),
    _: UserPublic = Depends(get_current_user),
):
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required")

    try:
        safe_name = sanitize_filename(file.filename)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid filename")

    ext = Path(safe_name).suffix.lower()
    if ext not in settings.allowed_upload_extensions:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only .csv and .json sensor files are supported",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty")
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds 1 MB maximum size",
        )

    if ext == ".json":
        try:
            parsed = json.loads(content.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid JSON payload")
        record_count = len(parsed) if isinstance(parsed, list) else 1
    else:
        try:
            text = content.decode("utf-8")
            reader = list(csv.reader(io.StringIO(text)))
        except UnicodeDecodeError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid UTF-8 CSV file")
        record_count = max(0, len(reader) - 1)

    return {"filename": safe_name, "bytes": len(content), "records_validated": record_count}
