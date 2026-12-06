"""SQLite database setup, seeding, and parameterized data access."""

import sqlite3
from contextlib import contextmanager
from typing import Iterator

from .config import settings
from .security import hash_password

SEED_BUILDINGS = [
    {
        "id": "nexa-core-tower",
        "name": "NexaCore AI Tower",
        "category": "research",
        "position_x": 0.0,
        "position_z": 0.0,
        "height": 7.5,
        "energy_kwh": 1420.5,
        "water_liters": 8400.0,
        "aqi": 28,
        "temperature_c": 22.4,
        "humidity_pct": 46.0,
        "solar_generation_kw": 380.0,
        "status": "optimal",
        "description": "Central AI orchestration hub with rooftop photovoltaic array and liquid-cooled compute.",
    },
    {
        "id": "helios-grid-hub",
        "name": "Helios Solar Grid Hub",
        "category": "energy",
        "position_x": -6.0,
        "position_z": -4.0,
        "height": 4.2,
        "energy_kwh": 980.0,
        "water_liters": 3200.0,
        "aqi": 32,
        "temperature_c": 24.1,
        "humidity_pct": 42.0,
        "solar_generation_kw": 890.0,
        "status": "optimal",
        "description": "Smart microgrid substation balancing battery storage and district solar distribution.",
    },
    {
        "id": "aqua-pulse-plant",
        "name": "AquaPulse Reclamation",
        "category": "water",
        "position_x": 6.0,
        "position_z": -4.0,
        "height": 3.6,
        "energy_kwh": 1150.0,
        "water_liters": 24500.0,
        "aqi": 35,
        "temperature_c": 21.8,
        "humidity_pct": 58.0,
        "solar_generation_kw": 160.0,
        "status": "moderate",
        "description": "Closed-loop greywater recycling and atmospheric water harvesting facility.",
    },
    {
        "id": "veridian-residences",
        "name": "Veridian Eco-Residences",
        "category": "residential",
        "position_x": -5.5,
        "position_z": 5.5,
        "height": 5.8,
        "energy_kwh": 1640.0,
        "water_liters": 15200.0,
        "aqi": 41,
        "temperature_c": 23.2,
        "humidity_pct": 49.0,
        "solar_generation_kw": 290.0,
        "status": "moderate",
        "description": "Net-zero vertical residential complex with smart HVAC and automated shading.",
    },
    {
        "id": "hyperloop-transit",
        "name": "AeroLink Transit Hub",
        "category": "transit",
        "position_x": 5.5,
        "position_z": 5.5,
        "height": 3.9,
        "energy_kwh": 2180.0,
        "water_liters": 6100.0,
        "aqi": 64,
        "temperature_c": 25.6,
        "humidity_pct": 51.0,
        "solar_generation_kw": 210.0,
        "status": "alert",
        "description": "Autonomous EV and maglev transit terminal with regenerative braking capture.",
    },
    {
        "id": "biosphere-lab",
        "name": "BioSphere Climate Lab",
        "category": "research",
        "position_x": 0.0,
        "position_z": -7.5,
        "height": 4.8,
        "energy_kwh": 870.0,
        "water_liters": 5400.0,
        "aqi": 22,
        "temperature_c": 20.9,
        "humidity_pct": 54.0,
        "solar_generation_kw": 240.0,
        "status": "optimal",
        "description": "Urban carbon-capture and vertical hydroponics research dome.",
    },
]


@contextmanager
def get_connection(db_path: str | None = None) -> Iterator[sqlite3.Connection]:
    """Yield a SQLite connection with row_factory enabled."""
    conn = sqlite3.connect(db_path or settings.database_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db(db_path: str | None = None) -> None:
    """Create tables and seed initial smart-city data if empty."""
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'operator',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS buildings (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                position_x REAL NOT NULL,
                position_z REAL NOT NULL,
                height REAL NOT NULL,
                energy_kwh REAL NOT NULL,
                water_liters REAL NOT NULL,
                aqi INTEGER NOT NULL,
                temperature_c REAL NOT NULL,
                humidity_pct REAL NOT NULL,
                solar_generation_kw REAL NOT NULL,
                status TEXT NOT NULL,
                description TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS revoked_tokens (
                token TEXT PRIMARY KEY,
                revoked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS user_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                format TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
            """
        )

        existing = conn.execute("SELECT COUNT(*) AS cnt FROM buildings").fetchone()["cnt"]
        if existing == 0:
            conn.executemany(
                """
                INSERT INTO buildings (
                    id, name, category, position_x, position_z, height,
                    energy_kwh, water_liters, aqi, temperature_c, humidity_pct,
                    solar_generation_kw, status, description
                ) VALUES (
                    :id, :name, :category, :position_x, :position_z, :height,
                    :energy_kwh, :water_liters, :aqi, :temperature_c, :humidity_pct,
                    :solar_generation_kw, :status, :description
                )
                """,
                SEED_BUILDINGS,
            )

        demo_exists = conn.execute(
            "SELECT id FROM users WHERE email = ?", ("operator@nexaverse.io",)
        ).fetchone()
        if not demo_exists:
            conn.execute(
                "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
                ("Demo Operator", "operator@nexaverse.io", hash_password("NexaVerse2026!"), "operator"),
            )
