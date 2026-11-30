"""
SurgiWatch Educational ML Trainer
Trains three basic scikit-learn classifiers (Logistic Regression, Decision Tree,
Random Forest) on synthetic post-operative observation data to predict
illustrative status categories: Good, Need Attention, Bad, Severe.

NOTE: Trained strictly on synthetic demonstration data. Not clinically validated.
"""

import json
import os
import pickle
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

CLASSES = ["Good", "Need Attention", "Bad", "Severe"]

FEATURE_NAMES = [
    "temperature",
    "heartRate",
    "respiratoryRate",
    "systolicBP",
    "diastolicBP",
    "spo2",
    "painScore",
    "woundRedness",
    "woundDischarge",
    "woundWarmth",
    "calfPain",
    "unilateralLegSwelling",
    "breathlessness",
    "chestPain",
    "abdominalPain",
    "abdominalDistension",
    "bowelNotPassing",
]


def label_synthetic_row(row):
    """Assigns an illustrative educational label based on synthetic thresholds."""
    temp, hr, rr, sbp, _dbp, spo2, pain = row[:7]
    (
        wound_red,
        wound_disc,
        wound_warm,
        calf_pain,
        leg_swell,
        breathless,
        chest_pain,
        abd_pain,
        abd_dist,
        bowel_not_passing,
    ) = row[7:]

    # Severe: acute cardiopulmonary or severe vital instability
    if chest_pain or (breathless and spo2 < 92) or spo2 < 90 or sbp < 85 or hr > 130 or rr > 28:
        return "Severe"

    # Bad: multiple concerning patterns or strong complication indicators
    bad_signals = 0
    if breathless or spo2 < 93:
        bad_signals += 1
    if temp >= 38.3 and (wound_red or wound_disc or wound_warm):
        bad_signals += 1
    if calf_pain and leg_swell:
        bad_signals += 1
    if abd_pain and abd_dist and bowel_not_passing:
        bad_signals += 1
    if hr > 115 or hr < 48 or sbp < 92 or sbp > 180 or rr > 23 or pain >= 8:
        bad_signals += 1

    if bad_signals >= 2 or (calf_pain and leg_swell and hr > 100) or (abd_pain and abd_dist and bowel_not_passing):
        return "Bad"

    # Need Attention: single localized or mild vital deviation
    if (
        bad_signals == 1
        or temp >= 37.8
        or temp < 36.0
        or wound_red
        or wound_disc
        or wound_warm
        or hr > 102
        or rr > 20
        or spo2 < 95
        or pain >= 6
        or abd_pain
        or calf_pain
    ):
        return "Need Attention"

    return "Good"


def generate_synthetic_dataset(n_samples=2400, seed=42):
    rng = np.random.default_rng(seed)
    X = []
    y = []

    for i in range(n_samples):
        # Mix normal, mild, moderate, and severe synthetic profiles
        profile = i % 4
        if profile == 0:  # Mostly Good
            temp = rng.normal(36.9, 0.3)
            hr = rng.normal(76, 8)
            rr = rng.normal(16, 2)
            sbp = rng.normal(122, 10)
            dbp = rng.normal(76, 7)
            spo2 = np.clip(rng.normal(98, 1.0), 94, 100)
            pain = rng.integers(0, 5)
            flags = [0] * 10
        elif profile == 1:  # Mostly Need Attention
            temp = rng.normal(37.9, 0.4)
            hr = rng.normal(98, 10)
            rr = rng.normal(20, 2)
            sbp = rng.normal(118, 12)
            dbp = rng.normal(74, 8)
            spo2 = np.clip(rng.normal(95.5, 1.5), 91, 99)
            pain = rng.integers(3, 8)
            flags = [int(rng.random() < 0.25) for _ in range(10)]
            flags[6] = 0  # avoid accidental chest pain
        elif profile == 2:  # Mostly Bad
            temp = rng.normal(38.4, 0.5)
            hr = rng.normal(112, 12)
            rr = rng.normal(23, 3)
            sbp = rng.normal(105, 15)
            dbp = rng.normal(68, 9)
            spo2 = np.clip(rng.normal(93, 2.0), 88, 98)
            pain = rng.integers(5, 10)
            flags = [int(rng.random() < 0.45) for _ in range(10)]
            flags[6] = 0
        else:  # Mostly Severe
            temp = rng.normal(38.1, 0.9)
            hr = rng.normal(126, 15)
            rr = rng.normal(27, 4)
            sbp = rng.normal(92, 16)
            dbp = rng.normal(58, 10)
            spo2 = np.clip(rng.normal(89, 3.0), 78, 96)
            pain = rng.integers(6, 11)
            flags = [int(rng.random() < 0.4) for _ in range(10)]
            if rng.random() < 0.5:
                flags[5] = 1  # breathlessness
            if rng.random() < 0.4:
                flags[6] = 1  # chest pain

        dbp = min(dbp, sbp - 10)
        row = [
            round(float(np.clip(temp, 34.0, 41.5)), 1),
            round(float(np.clip(hr, 35, 180)), 0),
            round(float(np.clip(rr, 8, 42)), 0),
            round(float(np.clip(sbp, 65, 210)), 0),
            round(float(np.clip(dbp, 40, 130)), 0),
            round(float(np.clip(spo2, 75, 100)), 0),
            int(np.clip(pain, 0, 10)),
            *flags,
        ]
        X.append(row)
        y.append(label_synthetic_row(row))

    return np.array(X, dtype=float), np.array(y)


def train_and_save(bundle_path=None):
    if bundle_path is None:
        bundle_path = os.path.join(os.path.dirname(__file__), "model_bundle.pkl")

    X, y = generate_synthetic_dataset()
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    lr_model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000, random_state=42))
    dt_model = DecisionTreeClassifier(max_depth=6, random_state=42)
    rf_model = RandomForestClassifier(n_estimators=60, max_depth=8, random_state=42)

    lr_model.fit(X_train, y_train)
    dt_model.fit(X_train, y_train)
    rf_model.fit(X_train, y_train)

    metrics = {
        "LogisticRegression": round(float(accuracy_score(y_test, lr_model.predict(X_test))), 3),
        "DecisionTree": round(float(accuracy_score(y_test, dt_model.predict(X_test))), 3),
        "RandomForest": round(float(accuracy_score(y_test, rf_model.predict(X_test))), 3),
    }

    bundle = {
        "classes": CLASSES,
        "feature_names": FEATURE_NAMES,
        "models": {
            "RandomForest": rf_model,
            "LogisticRegression": lr_model,
            "DecisionTree": dt_model,
        },
        "metrics": metrics,
    }

    with open(bundle_path, "wb") as f:
        pickle.dump(bundle, f)

    return bundle


if __name__ == "__main__":
    trained = train_and_save()
    print(json.dumps({"status": "trained", "metrics": trained["metrics"]}))

