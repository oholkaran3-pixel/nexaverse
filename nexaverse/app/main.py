import os, sqlite3, hmac, hashlib, base64, json, time, secrets, csv, io, random, logging
from fastapi import FastAPI, Depends, HTTPException, Header
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

log = logging.getLogger("nexaverse")
SECRET = os.environ.get("NEXA_SECRET") or secrets.token_hex(32)
DB = lambda: os.environ.get("NEXA_DB", "nexaverse.db")
app = FastAPI(title="NexaVerse")
FAILS: dict = {}
BUILDINGS = [("Residential Tower", "residential"), ("Commerce Plaza", "commercial"),
             ("Industrial Works", "industrial"), ("Green Energy Center", "energy"),
             ("Water Treatment Center", "water"), ("Environment Station", "environment")]

def db():
    c = sqlite3.connect(DB()); c.row_factory = sqlite3.Row; return c

def init():
    c = db()
    c.executescript("""CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE,
      name TEXT, pw TEXT, salt TEXT, role TEXT, settings TEXT DEFAULT '{}');
      CREATE TABLE IF NOT EXISTS buildings(id INTEGER PRIMARY KEY, name TEXT, kind TEXT);
      CREATE TABLE IF NOT EXISTS readings(building_id INT, day INT, energy REAL, solar REAL,
        water REAL, aqi REAL, temp REAL, humidity REAL);
      CREATE TABLE IF NOT EXISTS chats(id INTEGER PRIMARY KEY, user_id INT, q TEXT, a TEXT);""")
    if not c.execute("SELECT 1 FROM buildings").fetchone(): seed(c)
    c.commit(); c.close()

def seed(c, s=42):
    r = random.Random(s)
    c.execute("DELETE FROM buildings"); c.execute("DELETE FROM readings")
    for i, (n, k) in enumerate(BUILDINGS, 1):
        c.execute("INSERT INTO buildings VALUES(?,?,?)", (i, n, k))
        for d in range(30):
            c.execute("INSERT INTO readings VALUES(?,?,?,?,?,?,?,?)", (i, d,
              round(r.uniform(200, 900), 1), round(r.uniform(0, 400) * (2 if k == "energy" else 1), 1),
              round(r.uniform(1000, 5000), 1), round(r.uniform(20, 120), 1),
              round(r.uniform(18, 34), 1), round(r.uniform(30, 80), 1)))

def hp(pw, salt): return hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 200_000).hex()
def sign(p): 
    b = base64.urlsafe_b64encode(json.dumps(p).encode()).decode()
    return b + "." + hmac.new(SECRET.encode(), b.encode(), hashlib.sha256).hexdigest()

def user(authorization: str = Header(default="")):
    try:
        b, sig = authorization.removeprefix("Bearer ").split(".")
        ok = hmac.compare_digest(sig, hmac.new(SECRET.encode(), b.encode(), hashlib.sha256).hexdigest())
        p = json.loads(base64.urlsafe_b64decode(b))
        if not ok or p["exp"] < time.time(): raise ValueError
    except Exception:
        raise HTTPException(401, "Not authenticated")
    c = db(); u = c.execute("SELECT * FROM users WHERE id=?", (p["id"],)).fetchone(); c.close()
    if not u: raise HTTPException(401, "Not authenticated")
    return dict(u)

def admin(u=Depends(user)):
    if u["role"] != "admin": raise HTTPException(403, "Admin only")
    return u

class Reg(BaseModel):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=120)
    name: str = Field(min_length=1, max_length=60)
    password: str = Field(min_length=8, max_length=100)
class Login(BaseModel): email: str; password: str
class Ask(BaseModel): question: str = Field(min_length=1, max_length=500)
class Settings(BaseModel): theme: str = Field(default="dark", pattern="^(dark|light)$"); notifications: bool = True; reduced_motion: bool = False

@app.on_event("startup")
def _s(): init()

@app.get("/api/health")
def health(): return {"status": "ok", "data": "simulated"}

@app.post("/api/register", status_code=201)
def register(b: Reg):
    init(); c = db(); salt = secrets.token_hex(8)
    role = "admin" if b.email.lower() == os.environ.get("ADMIN_EMAIL", "").lower() else "user"
    try: c.execute("INSERT INTO users(email,name,pw,salt,role) VALUES(?,?,?,?,?)", (b.email.lower(), b.name, hp(b.password, salt), salt, role)); c.commit()
    except sqlite3.IntegrityError: raise HTTPException(409, "Email already registered")
    finally: c.close()
    return {"ok": True}

@app.post("/api/login")
def login(b: Login):
    k = b.email.lower()
    if FAILS.get(k, 0) >= 5: raise HTTPException(429, "Too many attempts")
    c = db(); u = c.execute("SELECT * FROM users WHERE email=?", (k,)).fetchone(); c.close()
    if not u or not hmac.compare_digest(u["pw"], hp(b.password, u["salt"])):
        FAILS[k] = FAILS.get(k, 0) + 1; raise HTTPException(401, "Invalid credentials")
    FAILS.pop(k, None)
    return {"token": sign({"id": u["id"], "exp": time.time() + 3600}), "role": u["role"], "name": u["name"]}

@app.get("/api/me")
def me(u=Depends(user)): return {"email": u["email"], "name": u["name"], "role": u["role"], "settings": json.loads(u["settings"])}

@app.put("/api/me/settings")
def set_settings(s: Settings, u=Depends(user)):
    c = db(); c.execute("UPDATE users SET settings=? WHERE id=?", (s.model_dump_json(), u["id"])); c.commit(); c.close(); return s

def stats(c):
    return [dict(r) for r in c.execute("""SELECT b.id,b.name,b.kind,ROUND(AVG(energy),1) energy,ROUND(AVG(solar),1) solar,
      ROUND(AVG(water),1) water,ROUND(AVG(aqi),1) aqi,ROUND(AVG(temp),1) temp,ROUND(AVG(humidity),1) humidity
      FROM buildings b JOIN readings r ON r.building_id=b.id GROUP BY b.id""")]

@app.get("/api/buildings")
def buildings(u=Depends(user)):
    c = db(); s = stats(c); c.close(); return {"simulated": True, "buildings": s}

@app.get("/api/trend/{metric}")
def trend(metric: str, u=Depends(user)):
    if metric not in ("energy", "solar", "water", "aqi", "temp", "humidity"): raise HTTPException(404, "Unknown metric")
    c = db(); rows = c.execute(f"SELECT day, ROUND(SUM({metric}),1) v FROM readings GROUP BY day ORDER BY day").fetchall(); c.close()
    return {"simulated": True, "metric": metric, "points": [dict(r) for r in rows]}

@app.post("/api/assistant")
def assistant(b: Ask, u=Depends(user)):
    c = db(); s = stats(c); q = b.question.lower()
    top = lambda k: max(s, key=lambda x: x[k])
    if "energy" in q or "power" in q:
        t = top("energy"); a = f"{t['name']} uses the most energy (avg {t['energy']} kWh/day). Renewables supply {round(sum(x['solar'] for x in s)/sum(x['energy'] for x in s)*100,1)}% of consumption. Shift heavy loads to solar hours."
    elif "water" in q:
        t = top("water"); a = f"{t['name']} has the highest water use (avg {t['water']} L/day). Check for leaks and reuse treated water."
    elif "air" in q or "environment" in q or "aqi" in q:
        a = f"Average AQI is {round(sum(x['aqi'] for x in s)/len(s),1)}, temperature {round(sum(x['temp'] for x in s)/len(s),1)}°C, humidity {round(sum(x['humidity'] for x in s)/len(s),1)}%."
    else: a = "I can summarize energy, water, or environment data. Try asking about one of them."
    a += " (Rule-based answer on simulated data; no external AI connected.)"
    c.execute("INSERT INTO chats(user_id,q,a) VALUES(?,?,?)", (u["id"], b.question, a)); c.commit(); c.close()
    return {"answer": a}

@app.get("/api/report.csv", response_class=PlainTextResponse)
def report(u=Depends(user)):
    c = db(); out = io.StringIO(); w = csv.writer(out)
    w.writerow(["building", "kind", "avg_energy_kwh", "avg_solar_kwh", "avg_water_l", "avg_aqi", "avg_temp_c", "avg_humidity_pct", "data_source"])
    for s in stats(c): w.writerow([s["name"], s["kind"], s["energy"], s["solar"], s["water"], s["aqi"], s["temp"], s["humidity"], "SIMULATED"])
    c.close(); return out.getvalue()

@app.get("/api/admin/users")
def users(u=Depends(admin)):
    c = db(); r = [dict(x) for x in c.execute("SELECT id,email,name,role FROM users")]; c.close(); return r

@app.post("/api/admin/reseed")
def reseed(u=Depends(admin)):
    c = db(); seed(c, random.randint(1, 9999)); c.commit(); c.close(); return {"ok": True}

@app.get("/")
def index(): return FileResponse(os.path.join(os.path.dirname(__file__), "..", "static", "index.html"))
