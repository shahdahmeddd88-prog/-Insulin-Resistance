from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, computed_field


Gender = Literal["Female", "Male"]
PhysicalActivity = Literal["low", "medium", "high"]

FEATURE_COLUMNS = [
    "age",
    "gender_encoded",
    "BMI",
    "fasting_glucose",
    "HbA1c",
    "insulin",
    "triglycerides",
    "blood_pressure",
    "physical_activity_encoded",
    "cholesterol_ratio",
]

GENDER_MAP = {"Female": 0, "Male": 1}
PHYSICAL_ACTIVITY_MAP = {"low": 0, "medium": 1, "high": 2}


class PredictionRequest(BaseModel):
    age: int = Field(..., ge=1, le=120)
    gender: Gender
    bmi: float = Field(..., gt=0, le=80)
    fasting_glucose: float = Field(..., gt=0, le=500)
    hba1c: float = Field(..., gt=0, le=20)
    insulin: float = Field(..., ge=0, le=500)
    triglycerides: float = Field(..., gt=0, le=1000)
    blood_pressure: float = Field(..., gt=0, le=300)
    physical_activity: PhysicalActivity
    ldl: float = Field(..., gt=0, le=500)
    hdl: float = Field(..., gt=0, le=200)

    @computed_field
    @property
    def cholesterol_ratio(self) -> float:
        return self.ldl / self.hdl


class PredictionResponse(BaseModel):
    prediction: int
    label: str
    probability: float | None
    risk_level: str
    features: dict[str, float | int]


def _model_path() -> Path:
    configured_path = os.getenv("MODEL_PATH")
    if configured_path:
        return Path(configured_path)

    return Path(__file__).resolve().parents[1] / "model" / "knn_model.pkl"


@lru_cache(maxsize=1)
def load_model():
    path = _model_path()
    if not path.exists():
        raise RuntimeError(f"Model file was not found at {path}")
    return joblib.load(path)


def build_feature_frame(payload: PredictionRequest) -> pd.DataFrame:
    feature_values = {
        "age": payload.age,
        "gender_encoded": GENDER_MAP[payload.gender],
        "BMI": payload.bmi,
        "fasting_glucose": payload.fasting_glucose,
        "HbA1c": payload.hba1c,
        "insulin": payload.insulin,
        "triglycerides": payload.triglycerides,
        "blood_pressure": payload.blood_pressure,
        "physical_activity_encoded": PHYSICAL_ACTIVITY_MAP[payload.physical_activity],
        "cholesterol_ratio": payload.cholesterol_ratio,
    }
    return pd.DataFrame([[feature_values[column] for column in FEATURE_COLUMNS]], columns=FEATURE_COLUMNS)


def risk_level(probability: float | None, prediction: int) -> str:
    if probability is None:
        return "High" if prediction == 1 else "Low"
    if probability >= 0.75:
        return "High"
    if probability >= 0.4:
        return "Moderate"
    return "Low"


app = FastAPI(
    title="Insulin Resistance Prediction API",
    version="1.0.0",
    description="FastAPI backend for the KNN insulin resistance model.",
)

allowed_origins = os.getenv("ALLOWED_ORIGINS", "*")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins.split(",")],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/predict", response_model=PredictionResponse)
def predict(payload: PredictionRequest) -> PredictionResponse:
    try:
        model = load_model()
        features = build_feature_frame(payload)
        prediction = int(model.predict(features)[0])

        probability = None
        if hasattr(model, "predict_proba"):
            classes = list(model.classes_) if hasattr(model, "classes_") else [0, 1]
            positive_index = classes.index(1) if 1 in classes else -1
            probability = float(model.predict_proba(features)[0][positive_index])

        label = "Insulin Resistance" if prediction == 1 else "No Insulin Resistance"
        return PredictionResponse(
            prediction=prediction,
            label=label,
            probability=probability,
            risk_level=risk_level(probability, prediction),
            features={column: features.iloc[0][column].item() for column in FEATURE_COLUMNS},
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
