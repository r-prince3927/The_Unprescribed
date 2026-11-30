"""
SurgiWatch Educational ML Predictor
Reads a JSON observation from stdin and outputs predictions from
RandomForest, LogisticRegression, and DecisionTree models.
"""

import json
import os
import pickle
import sys
import numpy as np
from train_models import FEATURE_NAMES, train_and_save

BUNDLE_PATH = os.path.join(os.path.dirname(__file__), "model_bundle.pkl")


def load_bundle():
    if not os.path.exists(BUNDLE_PATH):
        return train_and_save(BUNDLE_PATH)
    with open(BUNDLE_PATH, "rb") as f:
        return pickle.load(f)


def observation_to_vector(obs):
    return np.array(
        [[
            float(obs.get("temperature", 37.0)),
            float(obs.get("heartRate", 80)),
            float(obs.get("respiratoryRate", 16)),
            float(obs.get("systolicBP", 120)),
            float(obs.get("diastolicBP", 78)),
            float(obs.get("spo2", 98)),
            float(obs.get("painScore", 2)),
            1.0 if obs.get("woundRedness") else 0.0,
            1.0 if obs.get("woundDischarge") else 0.0,
            1.0 if obs.get("woundWarmth") else 0.0,
            1.0 if obs.get("calfPain") else 0.0,
            1.0 if obs.get("unilateralLegSwelling") else 0.0,
            1.0 if obs.get("breathlessness") else 0.0,
            1.0 if obs.get("chestPain") else 0.0,
            1.0 if obs.get("abdominalPain") else 0.0,
            1.0 if obs.get("abdominalDistension") else 0.0,
            1.0 if obs.get("bowelStatus") == "Not passing" else 0.0,
        ]],
        dtype=float,
    )


def extract_top_factors(obs):
    factors = []
    if obs.get("chestPain"):
        factors.append("Chest pain reported")
    if obs.get("breathlessness"):
        factors.append("Breathlessness reported")
    spo2 = float(obs.get("spo2", 98))
    if spo2 < 94:
        factors.append(f"Lower SpO₂ ({spo2:.0f}%)")
    temp = float(obs.get("temperature", 37.0))
    if temp >= 37.8 or temp < 36.0:
        factors.append(f"Temperature {temp:.1f}°C")
    hr = float(obs.get("heartRate", 80))
    if hr > 100 or hr < 55:
        factors.append(f"Heart rate {hr:.0f} bpm")
    rr = float(obs.get("respiratoryRate", 16))
    if rr > 20 or rr < 11:
        factors.append(f"Respiratory rate {rr:.0f} /min")
    sbp = float(obs.get("systolicBP", 120))
    if sbp < 95 or sbp > 165:
        factors.append(f"Systolic BP {sbp:.0f} mmHg")
    if obs.get("woundRedness") or obs.get("woundDischarge") or obs.get("woundWarmth"):
        factors.append("Wound site findings present")
    if obs.get("calfPain") or obs.get("unilateralLegSwelling"):
        factors.append("Leg pain/swelling noted")
    if obs.get("abdominalPain") or obs.get("abdominalDistension"):
        factors.append("Abdominal symptoms noted")
    if obs.get("bowelStatus") == "Not passing":
        factors.append("Bowel status: Not passing")
    if not factors:
        factors.append("Vitals and symptom checkboxes within baseline demo range")
    return factors[:5]


def predict(obs):
    bundle = load_bundle()
    vec = observation_to_vector(obs)

    model_comparison = {}
    primary_probs = {}
    primary_label = "Good"
    primary_confidence = 0

    for name, model in bundle["models"].items():
        pred_label = str(model.predict(vec)[0])
        probs = model.predict_proba(vec)[0]
        class_labels = [str(c) for c in model.classes_]
        prob_map = {cls: round(float(p) * 100, 1) for cls, p in zip(class_labels, probs)}

        model_comparison[name] = {
            "label": pred_label,
            "confidence": prob_map.get(pred_label, 0.0),
            "accuracyOnSyntheticTest": bundle["metrics"].get(name, 0.0),
        }

        if name == "RandomForest":
            primary_label = pred_label
            primary_confidence = prob_map.get(pred_label, 0.0)
            primary_probs = prob_map

    return {
        "predictedLabel": primary_label,
        "confidence": primary_confidence,
        "probabilities": primary_probs,
        "modelComparison": model_comparison,
        "topFactors": extract_top_factors(obs),
        "featureCount": len(FEATURE_NAMES),
        "disclaimer": (
            "Educational Python scikit-learn prototype trained on synthetic data only. "
            "Not clinically validated and must never be used for diagnosis or triage."
        ),
    }


if __name__ == "__main__":
    raw = sys.stdin.read().strip()
    obs_input = json.loads(raw) if raw else {}
    print(json.dumps(predict(obs_input)))

