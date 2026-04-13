from flask import Flask, request, jsonify
from flask_cors import CORS
from transformers import pipeline
import pickle
import os
import sys

app = Flask(__name__)
CORS(app)

print("Loading models... please wait...")

# ── SVM Model ──────────────────────────────────────────────────────────
svm_model_path = os.path.join(os.path.dirname(__file__), "../../ml_model/model.pkl")
svm_vec_path   = os.path.join(os.path.dirname(__file__), "../../ml_model/vectorizer.pkl")

svm_model      = pickle.load(open(svm_model_path, "rb"))
svm_vectorizer = pickle.load(open(svm_vec_path,   "rb"))
print("SVM Model loaded! ✅")

# ── DistilBERT Model ───────────────────────────────────────────────────
distilbert = pipeline(
    "text-classification",
    model="distilbert-base-uncased-finetuned-sst-2-english",
    device=-1  # CPU
)
print("DistilBERT loaded! ✅")

print("All models ready!")

# ── SVM Predict ────────────────────────────────────────────────────────
def predict_svm(text):
    vec = svm_vectorizer.transform([text])
    prediction = svm_model.predict(vec)[0]
    proba = svm_model.predict_proba(vec)[0]
    confidence = round(float(max(proba)) * 100, 2)
    verdict = "FAKE" if prediction == 0 else "REAL"
    return {"verdict": verdict, "confidence": confidence}

# ── DistilBERT Predict ─────────────────────────────────────────────────
def predict_distilbert(text):
    result = distilbert(text[:512])[0]
    label  = result["label"]
    score  = round(result["score"] * 100, 2)
    verdict = "REAL" if label == "POSITIVE" else "FAKE"
    return {"verdict": verdict, "confidence": score}

# ── Routes ─────────────────────────────────────────────────────────────
@app.route("/predict", methods=["POST"])
def predict():
    data = request.json
    text = data.get("text", "")

    if len(text) < 20:
        return jsonify({"error": "Text too short"}), 400

    svm    = predict_svm(text)
    bert   = predict_distilbert(text)

    # Ensemble — average confidence
    avg_conf = round((svm["confidence"] + bert["confidence"]) / 2, 2)
    # Majority vote
    verdicts = [svm["verdict"], bert["verdict"]]
    final_verdict = "FAKE" if verdicts.count("FAKE") >= 1 else "REAL"

    return jsonify({
        "svm": svm,
        "distilbert": bert,
        "ensemble": {
            "verdict": final_verdict,
            "confidence": avg_conf
        }
    })

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "models": ["SVM", "DistilBERT"]})

if __name__ == "__main__":
    app.run(port=5003, debug=True)