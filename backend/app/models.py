"""Pydantic request and response schemas for NexaVerse."""

from typing import Literal
from pydantic import BaseModel, EmailStr, Field, field_validator


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if not any(c.isdigit() for c in v) or not any(c.isalpha() for c in v):
            raise ValueError("Password must contain at least one letter and one number")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserPublic(BaseModel):
    id: int
    name: str
    email: str
    role: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class Building(BaseModel):
    id: str
    name: str
    category: Literal["energy", "water", "research", "residential", "transit"]
    position_x: float
    position_z: float
    height: float
    energy_kwh: float
    water_liters: float
    aqi: int
    temperature_c: float
    humidity_pct: float
    solar_generation_kw: float
    status: Literal["optimal", "moderate", "alert"]
    description: str


class EnergySimulationRequest(BaseModel):
    building_id: str | None = None
    solar_boost_pct: float = Field(default=15.0, ge=0.0, le=100.0)
    hvac_optimization_pct: float = Field(default=10.0, ge=0.0, le=50.0)


class WaterSimulationRequest(BaseModel):
    building_id: str | None = None
    recycling_rate_pct: float = Field(default=25.0, ge=0.0, le=80.0)
    leak_reduction_pct: float = Field(default=15.0, ge=0.0, le=50.0)


class AIQueryRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=500)
    building_id: str | None = None


class AIQueryResponse(BaseModel):
    answer: str
    recommendations: list[str]
    referenced_buildings: list[str]
    source: Literal["nexaverse-ai-engine", "fallback"]
