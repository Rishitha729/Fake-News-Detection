from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import os
import torch
import numpy as np
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    pipeline
)

app = Flask(__name__)
CORS(app)

BASE = os.path.dirname(os.path.abspath(__file__))

# ── 1. SVM Load ────────────────────────────────────────────────────────
print("Loading SVM model...")
svm_model  = pickle.load(open(os.path.join(BASE, "model.pkl"),      "rb"))
vectorizer = pickle.load(open(os.path.join(BASE, "vectorizer.pkl"), "rb"))
print("✅ SVM loaded")

# ── 2. DistilBERT Load ────────────────────────────────────────────────
print("Loading DistilBERT...")
DISTILBERT_NAME = "distilbert-base-uncased-finetuned-sst-2-english"
distilbert_pipe = pipeline(
    "text-classification",
    model=DISTILBERT_NAME,
    device=0 if torch.cuda.is_available() else -1,
    truncation=True,
    max_length=512
)
print("✅ DistilBERT loaded")

# ── 3. RoBERTa Load ───────────────────────────────────────────────────
print("Loading XLM-RoBERTa...")
ROBERTA_PATH = os.path.join(BASE, "roberta_finetuned")

# Fine-tuned model unte load cheyyi, lekunte base model vadutaam
if os.path.exists(ROBERTA_PATH):
    roberta_tokenizer = AutoTokenizer.from_pretrained(ROBERTA_PATH)
    roberta_model     = AutoModelForSequenceClassification.from_pretrained(ROBERTA_PATH)
    print("✅ RoBERTa (fine-tuned on Weibo) loaded")
else:
    roberta_tokenizer = AutoTokenizer.from_pretrained("xlm-roberta-base")
    roberta_model     = AutoModelForSequenceClassification.from_pretrained(
        "xlm-roberta-base", num_labels=2
    )
    print("⚠️  RoBERTa base loaded (not fine-tuned yet — run train_ml.py to fine-tune)")

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
roberta_model.to(DEVICE).eval()


# ── SVM predict helper ────────────────────────────────────────────────
def svm_predict(text):
    vec   = vectorizer.transform([text])
    pred  = svm_model.predict(vec)[0]
    proba = svm_model.predict_proba(vec)[0]
    conf  = round(float(max(proba)) * 100)

    # Mee dataset: 0=fake, 1=real — confirm cheyyi
    verdict = "FAKE" if pred == 0 else "REAL"
    return {
        "verdict":    verdict,
        "confidence": conf,
        "reason":     f"SVM detected {'suspicious word patterns and high-frequency fake keywords' if verdict == 'FAKE' else 'neutral language with credible news patterns'} ({conf}% confidence)"
    }


# ── DistilBERT predict helper ─────────────────────────────────────────
def distilbert_predict(text):
    # Pipeline max 512 tokens handle chestundi
    result = distilbert_pipe(text[:1000])[0]
    label  = result['label']   # "POSITIVE" or "NEGATIVE"
    score  = result['score']
    conf   = round(score * 100)

    # SST-2: NEGATIVE = fake news tone, POSITIVE = real/neutral tone
    verdict = "FAKE" if label == "NEGATIVE" else "REAL"
    return {
        "verdict":    verdict,
        "confidence": conf,
        "reason":     f"DistilBERT analyzed semantic context — {'detected emotionally manipulative language' if verdict == 'FAKE' else 'found factual, neutral reporting style'} ({conf}% confidence)"
    }


# ── RoBERTa predict helper ────────────────────────────────────────────
def roberta_predict(text):
    inputs = roberta_tokenizer(
        text,
        return_tensors="pt",
        truncation=True,
        max_length=512,
        padding=True
    ).to(DEVICE)

    with torch.no_grad():
        outputs = roberta_model(**inputs)
        probs   = torch.softmax(outputs.logits, dim=1).cpu().numpy()[0]

    # label 0=real, 1=fake (fine-tuned model ki)
    # Base model aithe random — fine-tune cheyyadam important
    fake_prob = float(probs[1])
    real_prob = float(probs[0])
    verdict   = "FAKE" if fake_prob > 0.5 else "REAL"
    conf      = round(max(fake_prob, real_prob) * 100)

    has_chinese = any('\u4e00' <= c <= '\u9fff' for c in text)
    lang = "Chinese+English mixed" if has_chinese else "English"

    return {
        "verdict":    verdict,
        "confidence": conf,
        "reason":     f"XLM-RoBERTa analyzed {lang} content — {'cross-lingual fake patterns detected' if verdict == 'FAKE' else 'credible multilingual content verified'} ({conf}% confidence)"
    }


# ── Weighted Ensemble ─────────────────────────────────────────────────
def ensemble_predict(svm_r, distilbert_r, roberta_r):
    # Weights: SVM=0.25, DistilBERT=0.35, RoBERTa=0.40
    def fake_prob(r):
        c = r['confidence'] / 100
        return c if r['verdict'] == 'FAKE' else 1 - c

    weighted = (
        0.25 * fake_prob(svm_r) +
        0.35 * fake_prob(distilbert_r) +
        0.40 * fake_prob(roberta_r)
    )

    verdict = "FAKE" if weighted > 0.5 else "REAL"
    conf    = round(max(weighted, 1 - weighted) * 100)

    agree = len(set([svm_r['verdict'], distilbert_r['verdict'], roberta_r['verdict']])) == 1

    return {
        "verdict":    verdict,
        "confidence": conf,
        "agreement":  "All 3 models agree" if agree else "Models partially disagree"
    }


# ── Main endpoint ─────────────────────────────────────────────────────
@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json()
    text = data.get("text", "").strip()

    if not text:
        return jsonify({"error": "No text provided"}), 400
    if len(text) < 10:
        return jsonify({"error": "Text too short"}), 400

    try:
        svm_r        = svm_predict(text)
        distilbert_r = distilbert_predict(text)
        roberta_r    = roberta_predict(text)
        ensemble_r   = ensemble_predict(svm_r, distilbert_r, roberta_r)

        return jsonify({
            "svm":        svm_r,
            "distilbert": distilbert_r,
            "roberta":    roberta_r,       # ← new
            "ensemble":   ensemble_r
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/", methods=["GET"])
def health():
    return jsonify({
        "status":  "ok",
        "message": "FND Backend running",
        "models":  ["SVM", "DistilBERT", "XLM-RoBERTa"]
    })


if __name__ == "__main__":
    print("\n✅ FND Backend running on http://localhost:5003")
    print("   Models: SVM + DistilBERT + XLM-RoBERTa\n")
    app.run(host="0.0.0.0", port=5003, debug=False)