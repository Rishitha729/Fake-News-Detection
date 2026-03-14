import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import SVC
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import pickle

print("Loading dataset...")
df = pd.read_csv("weibo_dataset_en.csv", encoding='utf-8', on_bad_lines='skip')

print("Columns:", df.columns.tolist())
print("Shape:", df.shape)

# Use text_en column (English text) and label column
df = df[['text_en', 'label']].dropna()
df.columns = ['text', 'label']

print(f"Dataset size: {len(df)}")
print(f"Label distribution:\n{df['label'].value_counts()}")

# Split data
X_train, X_test, y_train, y_test = train_test_split(
    df['text'], df['label'], test_size=0.2, random_state=42
)

print("\nVectorizing text...")
vectorizer = TfidfVectorizer(max_features=10000, ngram_range=(1, 2))
X_train_vec = vectorizer.fit_transform(X_train)
X_test_vec = vectorizer.transform(X_test)

print("Training SVM model...")
model = SVC(kernel='linear', random_state=42)
model.fit(X_train_vec, y_train)

print("Evaluating...")
y_pred = model.predict(X_test_vec)
print(f"\nAccuracy: {accuracy_score(y_test, y_pred):.4f}")
print(classification_report(y_test, y_pred, target_names=['fake', 'real']))

# Save models
pickle.dump(model, open("model.pkl", "wb"))
pickle.dump(vectorizer, open("vectorizer.pkl", "wb"))

print("\n✅ model.pkl and vectorizer.pkl saved successfully!")
