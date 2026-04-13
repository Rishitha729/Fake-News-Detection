import pickle
import sys
import json

# Load model & vectorizer
model = pickle.load(open("ml_model/model.pkl", "rb"))
vectorizer = pickle.load(open("ml_model/vectorizer.pkl", "rb"))

# Get input from Node.js
input_data = sys.stdin.read()
data = json.loads(input_data)

text = data["text"]

# Transform & predict
vec = vectorizer.transform([text])
prediction = model.predict(vec)[0]

result = "Fake" if prediction == 0 else "Real"

print(json.dumps({"prediction": result}))