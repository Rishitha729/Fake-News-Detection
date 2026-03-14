from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle

model = pickle.load(open("model.pkl", "rb"))
vectorizer = pickle.load(open("vectorizer.pkl", "rb"))

app = Flask(__name__)
CORS(app)

@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json()
    news_text = data["text"]

    transformed_text = vectorizer.transform([news_text])
    prediction = model.predict(transformed_text)[0]

    result = "Real News ✅" if prediction == 1 else "Fake News ❌"

    return jsonify({"prediction": result})

if __name__ == "__main__":
    app.run(port=5000, debug=True)