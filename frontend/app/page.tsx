"use client";

import { Activity, AlertCircle, CheckCircle2, Loader2, Stethoscope } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";

type Gender = "Female" | "Male";
type PhysicalActivity = "low" | "medium" | "high";

type FormState = {
  age: string;
  gender: Gender;
  bmi: string;
  fasting_glucose: string;
  hba1c: string;
  insulin: string;
  triglycerides: string;
  blood_pressure: string;
  physical_activity: PhysicalActivity;
  ldl: string;
  hdl: string;
};

type PredictionResult = {
  prediction: number;
  label: string;
  probability: number | null;
  risk_level: string;
  features: Record<string, number>;
};

const initialState: FormState = {
  age: "45",
  gender: "Female",
  bmi: "28",
  fasting_glucose: "100",
  hba1c: "5.7",
  insulin: "14",
  triglycerides: "150",
  blood_pressure: "120",
  physical_activity: "medium",
  ldl: "110",
  hdl: "45",
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

function toNumber(value: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error("Please enter valid numeric values.");
  }
  return parsed;
}

export default function Home() {
  const [form, setForm] = useState<FormState>(initialState);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const cholesterolRatio = useMemo(() => {
    const ldl = Number(form.ldl);
    const hdl = Number(form.hdl);
    if (!Number.isFinite(ldl) || !Number.isFinite(hdl) || hdl <= 0) {
      return null;
    }
    return ldl / hdl;
  }, [form.ldl, form.hdl]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submitPrediction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setIsLoading(true);

    try {
      const payload = {
        age: Math.round(toNumber(form.age)),
        gender: form.gender,
        bmi: toNumber(form.bmi),
        fasting_glucose: toNumber(form.fasting_glucose),
        hba1c: toNumber(form.hba1c),
        insulin: toNumber(form.insulin),
        triglycerides: toNumber(form.triglycerides),
        blood_pressure: toNumber(form.blood_pressure),
        physical_activity: form.physical_activity,
        ldl: toNumber(form.ldl),
        hdl: toNumber(form.hdl),
      };

      const response = await fetch(`${API_URL.replace(/\/$/, "")}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.detail ?? "Prediction request failed.");
      }

      setResult(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  const probability = result?.probability == null ? null : Math.round(result.probability * 100);
  const isPositive = result?.prediction === 1;

  return (
    <main className="page-shell">
      <section className="intro">
        <div className="intro-copy">
          <span className="eyebrow">
            <Stethoscope size={18} aria-hidden="true" />
            KNN Clinical Model Interface
          </span>
          <h1>Insulin Resistance Predictor</h1>
          <p>
            Enter patient measurements to generate a prediction from the trained KNN model.
          </p>
        </div>
        <div className="status-panel" aria-label="Model status">
          <Activity size={22} aria-hidden="true" />
          <div>
            <strong>Model</strong>
            <span>K-Nearest Neighbors, 10 input features</span>
          </div>
        </div>
      </section>

      <section className="workspace" aria-label="Prediction workspace">
        <form className="form-panel" onSubmit={submitPrediction}>
          <div className="section-heading">
            <h2>Patient Inputs</h2>
            <button type="button" onClick={() => setForm(initialState)}>
              Reset
            </button>
          </div>

          <div className="form-grid">
            <NumberField label="Age" value={form.age} onChange={(value) => updateField("age", value)} min="1" max="120" />
            <SelectField
              label="Gender"
              value={form.gender}
              onChange={(value) => updateField("gender", value as Gender)}
              options={["Female", "Male"]}
            />
            <NumberField label="BMI" value={form.bmi} onChange={(value) => updateField("bmi", value)} step="0.1" />
            <NumberField
              label="Fasting Glucose"
              value={form.fasting_glucose}
              onChange={(value) => updateField("fasting_glucose", value)}
              step="0.1"
            />
            <NumberField label="HbA1c" value={form.hba1c} onChange={(value) => updateField("hba1c", value)} step="0.1" />
            <NumberField label="Insulin" value={form.insulin} onChange={(value) => updateField("insulin", value)} step="0.1" />
            <NumberField
              label="Triglycerides"
              value={form.triglycerides}
              onChange={(value) => updateField("triglycerides", value)}
              step="0.1"
            />
            <NumberField
              label="Blood Pressure"
              value={form.blood_pressure}
              onChange={(value) => updateField("blood_pressure", value)}
              step="0.1"
            />
            <SelectField
              label="Physical Activity"
              value={form.physical_activity}
              onChange={(value) => updateField("physical_activity", value as PhysicalActivity)}
              options={["low", "medium", "high"]}
            />
            <NumberField label="LDL" value={form.ldl} onChange={(value) => updateField("ldl", value)} step="0.1" />
            <NumberField label="HDL" value={form.hdl} onChange={(value) => updateField("hdl", value)} step="0.1" />
            <div className="ratio-box">
              <span>Cholesterol Ratio</span>
              <strong>{cholesterolRatio == null ? "Invalid" : cholesterolRatio.toFixed(2)}</strong>
            </div>
          </div>

          <button className="submit-button" type="submit" disabled={isLoading}>
            {isLoading ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}
            {isLoading ? "Predicting" : "Run Prediction"}
          </button>
        </form>

        <aside className="result-panel" aria-live="polite">
          <div className="section-heading">
            <h2>Prediction Result</h2>
          </div>

          {error ? (
            <div className="message error">
              <AlertCircle size={20} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {!result && !error ? (
            <div className="empty-state">
              <Activity size={32} aria-hidden="true" />
              <p>Submit the form to view the predicted insulin resistance status.</p>
            </div>
          ) : null}

          {result ? (
            <div className={`result-card ${isPositive ? "positive" : "negative"}`}>
              <span className="result-label">{result.risk_level} Risk</span>
              <h3>{result.label}</h3>
              <div className="probability">
                <span>Positive class probability</span>
                <strong>{probability == null ? "Unavailable" : `${probability}%`}</strong>
              </div>
              <div className="feature-list">
                <span>Encoded model features</span>
                {Object.entries(result.features).map(([key, value]) => (
                  <div key={key}>
                    <span>{key}</span>
                    <strong>{Number(value).toFixed(2)}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </section>
    </main>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = "1",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  step?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(event.target.value)}
        required
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
